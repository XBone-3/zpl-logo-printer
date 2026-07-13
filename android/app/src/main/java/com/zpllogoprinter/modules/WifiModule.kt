package com.zpllogoprinter.modules

import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import java.io.IOException
import java.net.Inet4Address
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.Socket
import java.util.concurrent.ConcurrentLinkedQueue
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/**
 * Raw TCP transport and local-subnet discovery for NativeWifiBridge (see
 * src/types/NativeBridge.ts). Zebra network printers accept ZPL directly on
 * a raw socket (commonly port 9100), so this needs no proprietary SDK.
 */
class WifiModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val ioExecutor = Executors.newSingleThreadExecutor()
  private var activeSocket: Socket? = null

  override fun getName(): String = NAME

  @ReactMethod
  fun discover(timeoutMs: Double, port: Double, promise: Promise) {
    ioExecutor.execute {
      try {
        val subnetPrefix = localSubnetPrefix()
        if (subnetPrefix == null) {
          promise.resolve(Arguments.createArray())
          return@execute
        }

        val found = ConcurrentLinkedQueue<Pair<String, Int>>()
        val scanExecutor = Executors.newFixedThreadPool(SCAN_CONCURRENCY)
        val tasks = (1..254).map { host ->
          scanExecutor.submit {
            val ip = "$subnetPrefix.$host"
            try {
              Socket().use { socket ->
                socket.connect(InetSocketAddress(ip, port.toInt()), PER_HOST_TIMEOUT_MS)
                found.add(ip to port.toInt())
              }
            } catch (e: IOException) {
              // Host not reachable on this port; not a printer (or not on).
            }
          }
        }

        val deadline = System.currentTimeMillis() + timeoutMs.toLong()
        tasks.forEach { task ->
          val remaining = deadline - System.currentTimeMillis()
          try {
            task.get(maxOf(remaining, 0L), TimeUnit.MILLISECONDS)
          } catch (e: Exception) {
            // Timed out or failed; move on to collecting whatever we have.
          }
        }
        scanExecutor.shutdownNow()

        val results = Arguments.createArray()
        found.forEach { (ip, resolvedPort) -> results.pushMap(targetToMap(ip, resolvedPort)) }
        promise.resolve(results)
      } catch (e: Exception) {
        promise.reject(ERROR_DISCOVERY_FAILED, e.message ?: "Network discovery failed.", e)
      }
    }
  }

  @ReactMethod
  fun connect(ipAddress: String, port: Double, timeoutMs: Double, promise: Promise) {
    ioExecutor.execute {
      try {
        val socket = Socket()
        socket.connect(InetSocketAddress(ipAddress, port.toInt()), timeoutMs.toInt())
        activeSocket = socket
        promise.resolve(null)
      } catch (e: IOException) {
        promise.reject(
          ERROR_CONNECT_FAILED,
          e.message ?: "Unable to connect to $ipAddress:${port.toInt()}.",
          e,
        )
      }
    }
  }

  @ReactMethod
  fun disconnect(promise: Promise) {
    ioExecutor.execute {
      try {
        activeSocket?.close()
      } catch (e: IOException) {
        // Already closed or never opened; nothing to clean up.
      } finally {
        activeSocket = null
      }
      promise.resolve(null)
    }
  }

  @ReactMethod
  fun write(base64Data: String, promise: Promise) {
    val socket = activeSocket
    if (socket == null) {
      promise.reject(ERROR_NOT_CONNECTED, "No active WiFi connection.")
      return
    }
    ioExecutor.execute {
      try {
        val bytes = Base64.decode(base64Data, Base64.NO_WRAP)
        socket.getOutputStream().write(bytes)
        socket.getOutputStream().flush()
        promise.resolve(null)
      } catch (e: IOException) {
        promise.reject(ERROR_WRITE_FAILED, e.message ?: "Unable to write to the socket.", e)
      }
    }
  }

  /** Writes `base64Data` then waits up to `timeoutMs` for a reply, used for
   * status queries (e.g. the ZPL ~HS command). Resolves with an empty
   * string if nothing arrives in time. */
  @ReactMethod
  fun writeAndRead(base64Data: String, timeoutMs: Double, promise: Promise) {
    val socket = activeSocket
    if (socket == null) {
      promise.reject(ERROR_NOT_CONNECTED, "No active WiFi connection.")
      return
    }
    ioExecutor.execute {
      val originalTimeout = try {
        socket.soTimeout
      } catch (e: IOException) {
        0
      }
      try {
        val bytes = Base64.decode(base64Data, Base64.NO_WRAP)
        socket.getOutputStream().write(bytes)
        socket.getOutputStream().flush()

        socket.soTimeout = timeoutMs.toInt()
        val buffer = ByteArray(READ_BUFFER_SIZE)
        val response = try {
          val read = socket.getInputStream().read(buffer)
          if (read > 0) buffer.copyOf(read) else ByteArray(0)
        } catch (e: java.net.SocketTimeoutException) {
          ByteArray(0)
        }
        promise.resolve(Base64.encodeToString(response, Base64.NO_WRAP))
      } catch (e: IOException) {
        promise.reject(ERROR_WRITE_FAILED, e.message ?: "Unable to write to the socket.", e)
      } finally {
        try {
          socket.soTimeout = originalTimeout
        } catch (e: IOException) {
          // Socket likely closed; nothing to restore.
        }
      }
    }
  }

  /** Derives the device's own /24 subnet prefix (e.g. "192.168.1") from its
   * active WiFi interface, to scan for printers without needing the
   * location-gated WifiManager APIs. */
  private fun localSubnetPrefix(): String? {
    val interfaces = NetworkInterface.getNetworkInterfaces() ?: return null
    for (iface in interfaces) {
      if (!iface.isUp || iface.isLoopback) {
        continue
      }
      for (address in iface.inetAddresses) {
        if (address is Inet4Address) {
          val parts = address.hostAddress?.split(".") ?: continue
          if (parts.size == 4) {
            return "${parts[0]}.${parts[1]}.${parts[2]}"
          }
        }
      }
    }
    return null
  }

  private fun targetToMap(ipAddress: String, port: Int): WritableMap {
    val map = Arguments.createMap()
    map.putString("ipAddress", ipAddress)
    map.putInt("port", port)
    return map
  }

  companion object {
    const val NAME = "WifiModule"
    private const val SCAN_CONCURRENCY = 32
    private const val PER_HOST_TIMEOUT_MS = 250
    private const val ERROR_DISCOVERY_FAILED = "E_DISCOVERY_FAILED"
    private const val ERROR_CONNECT_FAILED = "E_CONNECT_FAILED"
    private const val ERROR_NOT_CONNECTED = "E_NOT_CONNECTED"
    private const val ERROR_WRITE_FAILED = "E_WRITE_FAILED"
    private const val READ_BUFFER_SIZE = 4096
  }
}
