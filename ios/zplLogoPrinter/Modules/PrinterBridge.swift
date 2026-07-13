import Foundation
import React

/// Bridges NativePrinterBridge (see src/types/NativeBridge.ts) to the Zebra
/// Link-OS iOS SDK.
///
/// The Link-OS SDK is a proprietary framework distributed from Zebra's
/// developer portal and is not yet vendored into this project. Every method
/// below is wired up and callable from JavaScript today, but rejects with
/// E_SDK_NOT_CONFIGURED until the Zebra SDK framework is added to the Xcode
/// project and the TODOs in this file are replaced with real ZSDK_API calls.
@objc(PrinterServiceModule)
class PrinterBridge: NSObject {

  private static let errorCode = "E_SDK_NOT_CONFIGURED"
  private static let errorMessage =
    "Zebra Link-OS SDK is not yet integrated. Add the Link-OS iOS " +
    "framework to the Xcode project and implement the TODOs in " +
    "PrinterBridge.swift."

  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }

  @objc(discoverPrinters:resolver:rejecter:)
  func discoverPrinters(
    timeoutMs: NSNumber,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // TODO(zebra-sdk): use MfiBtPrinterConnection / NetworkDiscoverer
    // discovery to scan for printers within timeoutMs.
    reject(Self.errorCode, Self.errorMessage, nil)
  }

  @objc(connect:timeoutMs:resolver:rejecter:)
  func connect(
    address: String,
    timeoutMs: NSNumber,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // TODO(zebra-sdk): open a ZebraPrinterConnection for `address` and
    // hold it for subsequent calls below.
    reject(Self.errorCode, Self.errorMessage, nil)
  }

  @objc(disconnect:rejecter:)
  func disconnect(
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // TODO(zebra-sdk): close the active connection, if any.
    reject(Self.errorCode, Self.errorMessage, nil)
  }

  @objc(print:resolver:rejecter:)
  func print(
    zplBase64: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // TODO(zebra-sdk): base64-decode zplBase64 and send it through the
    // active ZebraPrinterConnection's write(_:) method.
    reject(Self.errorCode, Self.errorMessage, nil)
  }

  @objc(getStatus:rejecter:)
  func getStatus(
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // TODO(zebra-sdk): query ZebraPrinter.currentStatus and map it onto
    // the NativeStatusPayload shape (state/isReadyToPrint/batteryLevel/temperature).
    reject(Self.errorCode, Self.errorMessage, nil)
  }

  @objc(cancel:rejecter:)
  func cancel(
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // TODO(zebra-sdk): cancel the active print job on the connected printer.
    reject(Self.errorCode, Self.errorMessage, nil)
  }

  @objc(pause:rejecter:)
  func pause(
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // TODO(zebra-sdk): pause the print queue on the connected printer.
    reject(Self.errorCode, Self.errorMessage, nil)
  }

  @objc(resume:rejecter:)
  func resume(
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // TODO(zebra-sdk): resume the print queue on the connected printer.
    reject(Self.errorCode, Self.errorMessage, nil)
  }
}
