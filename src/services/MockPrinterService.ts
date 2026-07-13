import type { PrinterService } from './PrinterService';
import {
  PrinterState,
  type PrintResult,
  type Printer,
  type PrinterStatus,
} from '../types/Printer';

const MOCK_DISCOVERED_PRINTERS: Printer[] = [
  {
    id: 'mock-bt-zebra-zd420',
    name: 'Zebra ZD420 (Mock)',
    connectionType: 'bluetooth',
    address: '00:11:22:33:44:55',
    signalStrength: -52,
  },
  {
    id: 'mock-wifi-zebra-zt411',
    name: 'Zebra ZT411 (Mock)',
    connectionType: 'wifi',
    address: '192.168.1.50:6101',
  },
];

type MockState = 'disconnected' | 'ready' | 'printing' | 'paused';

/** In-memory PrinterService double used for development and unit tests
 * before the Phase 5 native Zebra SDK bridge exists. */
export class MockPrinterService implements PrinterService {
  private state: MockState = 'disconnected';
  private connectedPrinter: Printer | null = null;
  private jobCounter = 0;

  async discoverPrinters(): Promise<Printer[]> {
    return MOCK_DISCOVERED_PRINTERS;
  }

  async connect(printer: Printer): Promise<void> {
    this.connectedPrinter = printer;
    this.state = 'ready';
  }

  async disconnect(): Promise<void> {
    this.connectedPrinter = null;
    this.state = 'disconnected';
  }

  async print(data: Uint8Array): Promise<PrintResult> {
    if (this.state === 'disconnected') {
      throw new Error('Cannot print: no printer connected.');
    }
    if (data.length === 0) {
      throw new Error('Cannot print: data is empty.');
    }

    this.jobCounter += 1;
    const jobId = `mock-job-${this.jobCounter}`;
    this.state = 'printing';
    return { success: true, jobId };
  }

  async getStatus(): Promise<PrinterStatus> {
    return {
      state: this.toPrinterState(),
      isReadyToPrint: this.state === 'ready',
    };
  }

  async cancel(): Promise<void> {
    if (this.state !== 'printing' && this.state !== 'paused') {
      throw new Error('Cannot cancel: no print job in progress.');
    }
    this.state = 'ready';
  }

  async pause(): Promise<void> {
    if (this.state !== 'printing') {
      throw new Error('Cannot pause: no print job in progress.');
    }
    this.state = 'paused';
  }

  async resume(): Promise<void> {
    if (this.state !== 'paused') {
      throw new Error('Cannot resume: no print job is paused.');
    }
    this.state = 'printing';
  }

  private toPrinterState(): PrinterState {
    switch (this.state) {
      case 'disconnected':
        return PrinterState.Offline;
      case 'printing':
        return PrinterState.Printing;
      case 'paused':
        return PrinterState.Paused;
      case 'ready':
      default:
        return PrinterState.Ready;
    }
  }
}
