package com.zpllogoprinter.modules

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Bridges NativePrinterBridge (see src/types/NativeBridge.ts) to the Zebra
 * Link-OS Android SDK.
 *
 * The Link-OS SDK is a proprietary binary distributed from Zebra's developer
 * portal and is not yet vendored into this project. Every method below is
 * wired up and callable from JavaScript today, but rejects with
 * ERROR_SDK_NOT_CONFIGURED until ZSDK_ANDROID_API.jar is added to
 * android/app/libs (see the commented dependency in android/app/build.gradle)
 * and the TODOs in this file are replaced with real com.zebra.sdk.* calls.
 */
class PrinterServiceModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun discoverPrinters(timeoutMs: Double, promise: Promise) {
    // TODO(zebra-sdk): use com.zebra.sdk.comm.BluetoothDiscoverer /
    // NetworkDiscoverer to scan for printers within timeoutMs.
    promise.reject(ERROR_SDK_NOT_CONFIGURED, SDK_NOT_CONFIGURED_MESSAGE)
  }

  @ReactMethod
  fun connect(address: String, timeoutMs: Double, promise: Promise) {
    // TODO(zebra-sdk): open a com.zebra.sdk.comm.Connection (Bluetooth or
    // TCP) for `address` and hold it for subsequent calls below.
    promise.reject(ERROR_SDK_NOT_CONFIGURED, SDK_NOT_CONFIGURED_MESSAGE)
  }

  @ReactMethod
  fun disconnect(promise: Promise) {
    // TODO(zebra-sdk): close the active Connection, if any.
    promise.reject(ERROR_SDK_NOT_CONFIGURED, SDK_NOT_CONFIGURED_MESSAGE)
  }

  @ReactMethod
  fun print(zplBase64: String, promise: Promise) {
    // TODO(zebra-sdk): base64-decode zplBase64 and send it through the
    // active Connection (Connection.write) or ZebraPrinter API.
    promise.reject(ERROR_SDK_NOT_CONFIGURED, SDK_NOT_CONFIGURED_MESSAGE)
  }

  @ReactMethod
  fun getStatus(promise: Promise) {
    // TODO(zebra-sdk): query ZebraPrinter.currentStatus and map it onto
    // the NativeStatusPayload shape (state/isReadyToPrint/batteryLevel/temperature).
    promise.reject(ERROR_SDK_NOT_CONFIGURED, SDK_NOT_CONFIGURED_MESSAGE)
  }

  @ReactMethod
  fun cancel(promise: Promise) {
    // TODO(zebra-sdk): cancel the active print job on the connected printer.
    promise.reject(ERROR_SDK_NOT_CONFIGURED, SDK_NOT_CONFIGURED_MESSAGE)
  }

  @ReactMethod
  fun pause(promise: Promise) {
    // TODO(zebra-sdk): pause the print queue on the connected printer.
    promise.reject(ERROR_SDK_NOT_CONFIGURED, SDK_NOT_CONFIGURED_MESSAGE)
  }

  @ReactMethod
  fun resume(promise: Promise) {
    // TODO(zebra-sdk): resume the print queue on the connected printer.
    promise.reject(ERROR_SDK_NOT_CONFIGURED, SDK_NOT_CONFIGURED_MESSAGE)
  }

  companion object {
    const val NAME = "PrinterServiceModule"
    private const val ERROR_SDK_NOT_CONFIGURED = "E_SDK_NOT_CONFIGURED"
    private const val SDK_NOT_CONFIGURED_MESSAGE =
      "Zebra Link-OS SDK is not yet integrated. Add ZSDK_ANDROID_API.jar to " +
        "android/app/libs, uncomment the dependency in android/app/build.gradle, " +
        "and implement the TODOs in PrinterServiceModule.kt."
  }
}
