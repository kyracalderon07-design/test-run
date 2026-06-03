import type {
  HardwareCommandMessage,
  HardwareMessage,
  HardwareStateMessage,
} from '../types/simulatorTypes';

/**
 * Hardware communication layer.
 *
 * The dashboard is hardware-agnostic: it speaks a small JSON protocol over a
 * transport. Today the transport is either:
 *
 *   - 'SIMULATION' : no socket; the local simulationEngine drives the state.
 *   - 'HARDWARE'   : a WebSocket to an ESP32 controller (future).
 *
 * Protocol (see also src/types/simulatorTypes.ts):
 *
 *   ESP32 -> dashboard (state frame):
 *     { "type":"state", "mode":"AUTO",
 *       "fuel":{...}, "relays":{...}, "sensors":{...}, "faults":{...} }
 *
 *   dashboard -> ESP32 (command frame):
 *     { "type":"command", "command":"leftPump", "value":true }
 */

export type ConnectionMode = 'SIMULATION' | 'HARDWARE';

export type HardwareStateCallback = (state: HardwareStateMessage) => void;

interface HardwareAdapter {
  /** Open the transport. For HARDWARE this connects the WebSocket. */
  connectToHardware(url?: string): Promise<void>;
  /** Close the transport. */
  disconnectFromHardware(): void;
  /** Send a single command to the controller. */
  sendCommand(commandName: string, value: boolean | number | string): void;
  /** Register a callback invoked on every inbound state frame. */
  onHardwareStateUpdate(callback: HardwareStateCallback): () => void;
  /** Parse raw JSON text from the wire into a typed message (or null). */
  parseHardwareMessage(json: string): HardwareMessage | null;
  /** Build a command frame ready to JSON.stringify and send. */
  buildCommandMessage(
    commandName: string,
    value: boolean | number | string,
  ): HardwareCommandMessage;
  /** Whether the underlying transport is currently open. */
  isConnected(): boolean;
  /** The active connection mode. */
  getMode(): ConnectionMode;
}

class WebSocketHardwareAdapter implements HardwareAdapter {
  private socket: WebSocket | null = null;
  private mode: ConnectionMode = 'SIMULATION';
  private callbacks = new Set<HardwareStateCallback>();

  getMode(): ConnectionMode {
    return this.mode;
  }

  isConnected(): boolean {
    return this.mode === 'HARDWARE' && this.socket?.readyState === WebSocket.OPEN;
  }

  /**
   * Connect to the ESP32 over WebSocket. Pass no URL to stay in SIMULATION mode
   * (the local engine keeps driving state). When a URL is supplied we attempt a
   * real connection; inbound frames are forwarded to registered callbacks.
   */
  connectToHardware(url?: string): Promise<void> {
    if (!url) {
      this.mode = 'SIMULATION';
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      try {
        const socket = new WebSocket(url);
        this.socket = socket;

        socket.onopen = () => {
          this.mode = 'HARDWARE';
          resolve();
        };
        socket.onmessage = (event) => {
          const message = this.parseHardwareMessage(String(event.data));
          if (message && message.type === 'state') {
            this.callbacks.forEach((cb) => cb(message));
          }
        };
        socket.onerror = () => {
          // Surface the failure to the caller; App can fall back to SIMULATION.
          reject(new Error(`WebSocket error connecting to ${url}`));
        };
        socket.onclose = () => {
          this.mode = 'SIMULATION';
          this.socket = null;
        };
      } catch (err) {
        reject(err as Error);
      }
    });
  }

  disconnectFromHardware(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.mode = 'SIMULATION';
  }

  sendCommand(commandName: string, value: boolean | number | string): void {
    const message = this.buildCommandMessage(commandName, value);
    if (this.isConnected() && this.socket) {
      this.socket.send(JSON.stringify(message));
    }
    // In SIMULATION mode commands are applied locally by the reducer instead;
    // this method becomes the single write path once hardware is attached.
  }

  onHardwareStateUpdate(callback: HardwareStateCallback): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  parseHardwareMessage(json: string): HardwareMessage | null {
    try {
      const parsed = JSON.parse(json) as HardwareMessage;
      if (parsed && (parsed.type === 'state' || parsed.type === 'command')) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  buildCommandMessage(
    commandName: string,
    value: boolean | number | string,
  ): HardwareCommandMessage {
    return { type: 'command', command: commandName, value };
  }
}

/** Shared singleton adapter used throughout the app. */
export const hardwareAdapter: HardwareAdapter = new WebSocketHardwareAdapter();
