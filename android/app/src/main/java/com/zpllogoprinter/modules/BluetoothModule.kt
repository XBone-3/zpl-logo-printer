package com.zpllogoprinter.modules

import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothSocket
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import android.util.Base64
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import java.io.IOException
import java.util.UUID
import java.util.concurrent.Executors

/**
 * Bluetooth Classic (SPP) discovery, pairing and byte transport for
 * NativeBluetoothBridge (see src/types/NativeBridge.ts). Unlike the Zebra
 * SDK bridge in PrinterServiceModule.kt, this talks directly to Android's
 * platform Bluetooth APIs, so it works today without any proprietary SDK -
 * Zebra printers accept raw ZPL over a standard RFCOMM socket.
 */
class BluetoothModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext),
  ActivityEventListener {

  private val adapter: BluetoothAdapter? = BluetoothAdapter.getDefaultAdapter()
  private val executor = Executors.newSingleThreadExecutor()
  private val mainHandler = Handler(Looper.getMainLooper())

  private var activeSocket: BluetoothSocket? = null
  private var enableRequestPromise: Promise? = null
  private var discoveryReceiver: BroadcastReceiver? = null

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName(): String = NAME

  @ReactMethod
  fun isEnabled(promise: Promise) {
    promise.resolve(adapter?.isEnabled == true)
  }

  @ReactMethod
  fun requestEnable(promise: Promise) {
    val currentAdapter = adapter
    if (currentAdapter == null) {
      promise.resolve(false)
      return
    }
    if (currentAdapter.isEnabled) {
      promise.resolve(true)
      return
    }
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject(ERROR_NO_ACTIVITY, "No active Activity to request Bluetooth enable.")
      return
    }
    enableRequestPromise = promise
    activity.startActivityForResult(
      Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE),
      REQUEST_ENABLE_BT,
    )
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != REQUEST_ENABLE_BT) {
      return
    }
    val promise = enableRequestPromise
    enableRequestPromise = null
    promise?.resolve(resultCode == Activity.RESULT_OK)
  }

  override fun onNewIntent(intent: Intent) {
    // No-op: Bluetooth enable requests don't deliver a new Intent.
  }

  @ReactMethod
  fun scan(timeoutMs: Double, promise: Promise) {
    val currentAdapter = adapter
    if (currentAdapter == null) {
      promise.reject(ERROR_NO_ADAPTER, "This device has no Bluetooth adapter.")
      return
    }
    if (!hasScanPermission()) {
      promise.reject(ERROR_PERMISSION_DENIED, "BLUETOOTH_SCAN permission not granted.")
      return
    }

    val results = LinkedHashMap<String, WritableMap>()
    if (hasConnectPermission()) {
      try {
        currentAdapter.bondedDevices?.forEach { device ->
          results[device.address] = deviceToMap(device, paired = true, rssi = null)
        }
      } catch (e: SecurityException) {
        // Permission was revoked between the check above and this call; skip seeding.
      }
    }

    val receiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context?, intent: Intent?) {
        if (intent?.action != BluetoothDevice.ACTION_FOUND) {
          return
        }
        val device: BluetoothDevice =
          intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE) ?: return
        val rssi = intent.getShortExtra(BluetoothDevice.EXTRA_RSSI, Short.MIN_VALUE)
        results[device.address] = deviceToMap(
          device,
          paired = device.bondState == BluetoothDevice.BOND_BONDED,
          rssi = if (rssi != Short.MIN_VALUE) rssi.toInt() else null,
        )
      }
    }
    discoveryReceiver = receiver
    reactContext.registerReceiver(receiver, IntentFilter(BluetoothDevice.ACTION_FOUND))

    try {
      currentAdapter.startDiscovery()
    } catch (e: SecurityException) {
      unregisterDiscoveryReceiver()
      promise.reject(ERROR_PERMISSION_DENIED, "BLUETOOTH_SCAN permission not granted.")
      return
    }

    mainHandler.postDelayed({
      try {
        currentAdapter.cancelDiscovery()
      } catch (e: SecurityException) {
        // Already stopping; ignore.
      }
      unregisterDiscoveryReceiver()
      val array: WritableArray = Arguments.createArray()
      results.values.forEach { array.pushMap(it) }
      promise.resolve(array)
    }, timeoutMs.toLong())
  }

  @ReactMethod
  fun stopScan(promise: Promise) {
    try {
      adapter?.cancelDiscovery()
    } catch (e: SecurityException) {
      promise.reject(ERROR_PERMISSION_DENIED, "BLUETOOTH_SCAN permission not granted.")
      return
    }
    unregisterDiscoveryReceiver()
    promise.resolve(null)
  }

  @ReactMethod
  fun pair(address: String, promise: Promise) {
    if (!hasConnectPermission()) {
      promise.reject(ERROR_PERMISSION_DENIED, "BLUETOOTH_CONNECT permission not granted.")
      return
    }
    val device = remoteDevice(address, promise) ?: return

    if (device.bondState == BluetoothDevice.BOND_BONDED) {
      promise.resolve(null)
      return
    }

    val filter = IntentFilter(BluetoothDevice.ACTION_BOND_STATE_CHANGED)
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context?, intent: Intent?) {
        if (intent?.action != BluetoothDevice.ACTION_BOND_STATE_CHANGED) {
          return
        }
        val updatedDevice: BluetoothDevice =
          intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE) ?: return
        if (updatedDevice.address != address) {
          return
        }
        when (intent.getIntExtra(BluetoothDevice.EXTRA_BOND_STATE, BluetoothDevice.ERROR)) {
          BluetoothDevice.BOND_BONDED -> {
            reactContext.unregisterReceiver(this)
            promise.resolve(null)
          }
          BluetoothDevice.BOND_NONE -> {
            reactContext.unregisterReceiver(this)
            promise.reject(ERROR_PAIRING_FAILED, "Pairing with $address failed or was rejected.")
          }
          // BOND_BONDING: pairing still in progress, keep waiting.
        }
      }
    }
    reactContext.registerReceiver(receiver, filter)

    val started = try {
      device.createBond()
    } catch (e: SecurityException) {
      reactContext.unregisterReceiver(receiver)
      promise.reject(ERROR_PERMISSION_DENIED, "BLUETOOTH_CONNECT permission not granted.")
      return
    }
    if (!started) {
      reactContext.unregisterReceiver(receiver)
      promise.reject(ERROR_PAIRING_FAILED, "Unable to start pairing with $address.")
    }
  }

  @ReactMethod
  fun connect(address: String, promise: Promise) {
    if (!hasConnectPermission()) {
      promise.reject(ERROR_PERMISSION_DENIED, "BLUETOOTH_CONNECT permission not granted.")
      return
    }
    executor.execute {
      try {
        val device = adapter?.getRemoteDevice(address)
          ?: throw IOException("This device has no Bluetooth adapter.")
        adapter.cancelDiscovery()
        val socket = device.createRfcommSocketToServiceRecord(SPP_UUID)
        socket.connect()
        activeSocket = socket
        promise.resolve(null)
      } catch (e: IOException) {
        promise.reject(ERROR_CONNECT_FAILED, e.message ?: "Unable to connect to $address.", e)
      } catch (e: SecurityException) {
        promise.reject(ERROR_PERMISSION_DENIED, "BLUETOOTH_CONNECT permission not granted.")
      }
    }
  }

  @ReactMethod
  fun disconnect(promise: Promise) {
    executor.execute {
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
      promise.reject(ERROR_NOT_CONNECTED, "No active Bluetooth connection.")
      return
    }
    executor.execute {
      try {
        val bytes = Base64.decode(base64Data, Base64.NO_WRAP)
        socket.outputStream.write(bytes)
        socket.outputStream.flush()
        promise.resolve(null)
      } catch (e: IOException) {
        promise.reject(ERROR_WRITE_FAILED, e.message ?: "Unable to write to the Bluetooth socket.", e)
      }
    }
  }

  /** Writes `base64Data` then waits up to `timeoutMs` for a reply, used for
   * status queries (e.g. the ZPL ~HS command). Resolves with an empty
   * string if nothing arrives in time - BluetoothSocket has no built-in
   * read timeout, so this polls InputStream.available() rather than
   * blocking on read(), which would be uninterruptible without closing
   * the connection. */
  @ReactMethod
  fun writeAndRead(base64Data: String, timeoutMs: Double, promise: Promise) {
    val socket = activeSocket
    if (socket == null) {
      promise.reject(ERROR_NOT_CONNECTED, "No active Bluetooth connection.")
      return
    }
    executor.execute {
      try {
        val bytes = Base64.decode(base64Data, Base64.NO_WRAP)
        socket.outputStream.write(bytes)
        socket.outputStream.flush()

        val response = readAvailableWithTimeout(socket.inputStream, timeoutMs.toLong())
        promise.resolve(Base64.encodeToString(response, Base64.NO_WRAP))
      } catch (e: IOException) {
        promise.reject(ERROR_WRITE_FAILED, e.message ?: "Unable to write to the Bluetooth socket.", e)
      }
    }
  }

  private fun readAvailableWithTimeout(input: java.io.InputStream, timeoutMs: Long): ByteArray {
    val deadline = System.currentTimeMillis() + timeoutMs
    while (System.currentTimeMillis() < deadline) {
      if (input.available() > 0) {
        val buffer = ByteArray(READ_BUFFER_SIZE)
        val read = input.read(buffer)
        return if (read > 0) buffer.copyOf(read) else ByteArray(0)
      }
      Thread.sleep(READ_POLL_INTERVAL_MS)
    }
    return ByteArray(0)
  }

  private fun remoteDevice(address: String, promise: Promise): BluetoothDevice? {
    val currentAdapter = adapter
    if (currentAdapter == null) {
      promise.reject(ERROR_NO_ADAPTER, "This device has no Bluetooth adapter.")
      return null
    }
    return try {
      currentAdapter.getRemoteDevice(address)
    } catch (e: IllegalArgumentException) {
      promise.reject(ERROR_INVALID_ADDRESS, "Invalid Bluetooth address: $address")
      null
    }
  }

  private fun unregisterDiscoveryReceiver() {
    val receiver = discoveryReceiver ?: return
    discoveryReceiver = null
    try {
      reactContext.unregisterReceiver(receiver)
    } catch (e: IllegalArgumentException) {
      // Already unregistered.
    }
  }

  private fun deviceToMap(device: BluetoothDevice, paired: Boolean, rssi: Int?): WritableMap {
    val map = Arguments.createMap()
    map.putString("id", device.address)
    map.putString("address", device.address)
    val name = if (hasConnectPermission()) {
      try {
        device.name
      } catch (e: SecurityException) {
        null
      }
    } else {
      null
    }
    map.putString("name", name ?: device.address)
    map.putBoolean("paired", paired)
    if (rssi != null) {
      map.putInt("rssi", rssi)
    } else {
      map.putNull("rssi")
    }
    return map
  }

  private fun hasScanPermission(): Boolean =
    ContextCompat.checkSelfPermission(
      reactContext,
      android.Manifest.permission.BLUETOOTH_SCAN,
    ) == PackageManager.PERMISSION_GRANTED

  private fun hasConnectPermission(): Boolean =
    ContextCompat.checkSelfPermission(
      reactContext,
      android.Manifest.permission.BLUETOOTH_CONNECT,
    ) == PackageManager.PERMISSION_GRANTED

  companion object {
    const val NAME = "BluetoothModule"
    private val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
    private const val REQUEST_ENABLE_BT = 9001

    private const val ERROR_NO_ADAPTER = "E_NO_ADAPTER"
    private const val ERROR_NO_ACTIVITY = "E_NO_ACTIVITY"
    private const val ERROR_PERMISSION_DENIED = "E_PERMISSION_DENIED"
    private const val ERROR_INVALID_ADDRESS = "E_INVALID_ADDRESS"
    private const val ERROR_PAIRING_FAILED = "E_PAIRING_FAILED"
    private const val ERROR_CONNECT_FAILED = "E_CONNECT_FAILED"
    private const val ERROR_NOT_CONNECTED = "E_NOT_CONNECTED"
    private const val ERROR_WRITE_FAILED = "E_WRITE_FAILED"
    private const val READ_BUFFER_SIZE = 4096
    private const val READ_POLL_INTERVAL_MS = 50L
  }
}
