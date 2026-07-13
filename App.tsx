/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import { useCallback, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, View, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ImageSelector } from './src/features/ImagePicker/ImageSelector';
import { ImageProcessorPanel } from './src/features/ImageProcessor/ImageProcessorPanel';
import { PrinterList } from './src/features/PrinterDiscovery/PrinterList';
import { usePrinterDiscovery } from './src/features/PrinterDiscovery/usePrinterDiscovery';
import { PrinterStatusBadge } from './src/features/PrinterStatus/PrinterStatusBadge';
import { PrintQueue } from './src/features/Printing/PrintQueue';
import { PrintHistory } from './src/features/Printing/PrintHistory';
import { SettingsScreen } from './src/features/Settings/SettingsScreen';
import { AppTabBar } from './src/navigation/AppTabBar';
import type { AppTab } from './src/navigation/types';
import type { PickedImage, ProcessedImage } from './src/types/Image';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [activeTab, setActiveTab] = useState<AppTab>('print');
  const [pickedImage, setPickedImage] = useState<PickedImage | null>(null);
  const [processedImage, setProcessedImage] = useState<ProcessedImage | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [historyRefreshSignal, setHistoryRefreshSignal] = useState(0);
  const bumpHistoryRefresh = useCallback(() => {
    setHistoryRefreshSignal(value => value + 1);
  }, []);
  // Lifted above PrinterList (rather than owned by it) so auto-reconnect
  // fires on launch regardless of the active tab, and scan results survive
  // switching away from the Printers tab and back.
  const discovery = usePrinterDiscovery();
  const reprintFromHistory = useCallback((image: ProcessedImage) => {
    setProcessedImage(image);
    setActiveTab('print');
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <View style={styles.root}>
        {/* All four pages stay mounted and are toggled via `display` rather
         * than conditional rendering, for two reasons: (1) unmounting and
         * remounting ImageProcessorPanel on every tab switch re-fires its
         * mount-time "sync processed image to parent" effect with a fresh
         * null, clobbering a Reprint that just set processedImage; and (2)
         * it preserves each page's own local/internal state (e.g. Printer
         * Discovery scan results, History search text) across tab switches. */}
        <View style={[styles.page, activeTab !== 'print' && styles.hiddenPage]}>
          <ScrollView contentContainerStyle={styles.container}>
            <ImageSelector onImageChange={setPickedImage} />
            <ImageProcessorPanel image={pickedImage} onProcessed={setProcessedImage} />
            <PrinterStatusBadge
              connectedPrinter={discovery.connectedPrinter}
              isPrinting={isPrinting}
            />
            <PrintQueue
              image={processedImage}
              connectedPrinter={discovery.connectedPrinter}
              onIsPrintingChange={setIsPrinting}
              onPrintFinished={bumpHistoryRefresh}
            />
          </ScrollView>
        </View>
        <View style={[styles.page, activeTab !== 'printers' && styles.hiddenPage]}>
          <ScrollView contentContainerStyle={styles.container}>
            <PrinterList
              bluetoothEnabled={discovery.bluetoothEnabled}
              discovered={discovery.discovered}
              savedPrinters={discovery.savedPrinters}
              connectedPrinterId={discovery.connectedPrinterId}
              connectingId={discovery.connectingId}
              scanning={discovery.scanning}
              error={discovery.error}
              scanBluetooth={discovery.scanBluetooth}
              scanWifi={discovery.scanWifi}
              connectToPrinter={discovery.connectToPrinter}
              connectManualWifi={discovery.connectManualWifi}
            />
          </ScrollView>
        </View>
        <View style={[styles.page, activeTab !== 'history' && styles.hiddenPage]}>
          <ScrollView contentContainerStyle={styles.container}>
            <PrintHistory refreshSignal={historyRefreshSignal} onReprint={reprintFromHistory} />
          </ScrollView>
        </View>
        <View style={[styles.page, activeTab !== 'settings' && styles.hiddenPage]}>
          <ScrollView contentContainerStyle={styles.container}>
            <SettingsScreen />
          </ScrollView>
        </View>
      </View>
      <AppTabBar activeTab={activeTab} onTabChange={setActiveTab} />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  hiddenPage: {
    display: 'none',
  },
  container: {
    flexGrow: 1,
  },
});

export default App;
