import { useCallback, useEffect, useMemo, useState } from 'react';
import { bluetoothService, wifiService } from '../../services/transports';
import { DEFAULT_WIFI_PORT } from '../../services/NetworkWifiService';
import { useBluetoothPermission } from '../../hooks/usePermissions';
import {
  getLastUsedPrinterId,
  getSavedPrinters,
  savePrinter,
  setLastUsedPrinterId,
} from '../../services/SavedPrinterStore';
import type { BluetoothDevice, Printer, WifiPrinterTarget } from '../../types/Printer';

function toBluetoothDevice(printer: Printer): BluetoothDevice {
  return {
    id: printer.id,
    name: printer.name,
    address: printer.address,
    paired: false,
  };
}

/** `Printer.address` stores WiFi targets as "host:port" (see src/types/Printer.ts). */
function toWifiTarget(printer: Printer): WifiPrinterTarget {
  const [ipAddress, portString] = printer.address.split(':');
  return { ipAddress, port: Number(portString) };
}

function wifiTargetToPrinter(target: WifiPrinterTarget): Printer {
  return {
    id: `${target.ipAddress}:${target.port}`,
    name: `Printer at ${target.ipAddress}`,
    connectionType: 'wifi',
    address: `${target.ipAddress}:${target.port}`,
  };
}

export function usePrinterDiscovery() {
  const { requestBluetoothPermissions } = useBluetoothPermission();
  const [bluetoothEnabled, setBluetoothEnabled] = useState<boolean | null>(null);
  const [discovered, setDiscovered] = useState<Printer[]>([]);
  const [savedPrinters, setSavedPrinters] = useState<Printer[]>([]);
  const [connectedPrinterId, setConnectedPrinterId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshSavedPrinters = useCallback(async () => {
    setSavedPrinters(await getSavedPrinters());
  }, []);

  const connectToPrinter = useCallback(
    async (printer: Printer) => {
      setError(null);
      setConnectingId(printer.id);
      try {
        if (printer.connectionType === 'bluetooth') {
          const granted = await requestBluetoothPermissions();
          if (!granted) {
            throw new Error('Bluetooth permission was denied.');
          }
          const device = toBluetoothDevice(printer);
          await bluetoothService.pair(device);
          await bluetoothService.connect(device);
        } else {
          await wifiService.connect(toWifiTarget(printer));
        }
        setConnectedPrinterId(printer.id);
        await savePrinter(printer);
        await setLastUsedPrinterId(printer.id);
        await refreshSavedPrinters();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to connect to printer.',
        );
      } finally {
        setConnectingId(null);
      }
    },
    [requestBluetoothPermissions, refreshSavedPrinters],
  );

  const connectManualWifi = useCallback(
    async (ipAddress: string, port: number = DEFAULT_WIFI_PORT) => {
      await connectToPrinter(wifiTargetToPrinter({ ipAddress, port }));
    },
    [connectToPrinter],
  );

  const scanWifi = useCallback(async () => {
    setError(null);
    setScanning(true);
    try {
      const targets = await wifiService.discover();
      const wifiPrinters = targets.map(wifiTargetToPrinter);
      setDiscovered(prev => [
        ...prev.filter(printer => printer.connectionType !== 'wifi'),
        ...wifiPrinters,
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to scan the network.',
      );
    } finally {
      setScanning(false);
    }
  }, []);

  const scanBluetooth = useCallback(async () => {
    setError(null);
    setScanning(true);
    try {
      const granted = await requestBluetoothPermissions();
      if (!granted) {
        throw new Error('Bluetooth permission was denied.');
      }
      let enabled = await bluetoothService.isEnabled();
      setBluetoothEnabled(enabled);
      if (!enabled) {
        enabled = await bluetoothService.requestEnable();
        setBluetoothEnabled(enabled);
        if (!enabled) {
          throw new Error('Bluetooth is turned off.');
        }
      }
      const devices = await bluetoothService.scan();
      const bluetoothPrinters = devices.map(device => ({
        id: device.address,
        name: device.name,
        connectionType: 'bluetooth' as const,
        address: device.address,
        signalStrength: device.rssi,
      }));
      setDiscovered(prev => [
        ...prev.filter(printer => printer.connectionType !== 'bluetooth'),
        ...bluetoothPrinters,
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to scan for printers.',
      );
    } finally {
      setScanning(false);
    }
  }, [requestBluetoothPermissions]);

  useEffect(() => {
    refreshSavedPrinters();

    (async () => {
      const lastUsedId = await getLastUsedPrinterId();
      if (!lastUsedId) {
        return;
      }
      const saved = await getSavedPrinters();
      const printer = saved.find(p => p.id === lastUsedId);
      if (printer) {
        await connectToPrinter(printer);
      }
    })();
    // Auto-reconnect and the initial saved-printers load only need to run
    // once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connectedPrinter = useMemo(() => {
    if (!connectedPrinterId) {
      return null;
    }
    return (
      [...discovered, ...savedPrinters].find(
        printer => printer.id === connectedPrinterId,
      ) ?? null
    );
  }, [connectedPrinterId, discovered, savedPrinters]);

  return {
    bluetoothEnabled,
    discovered,
    savedPrinters,
    connectedPrinterId,
    connectedPrinter,
    connectingId,
    scanning,
    error,
    scanBluetooth,
    scanWifi,
    connectToPrinter,
    connectManualWifi,
  };
}
