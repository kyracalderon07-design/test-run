/**
 * Central type definitions for the A321neo Automated Fuel System Simulator.
 *
 * These types are intentionally shaped to mirror the JSON message protocol
 * exchanged with the future ESP32 hardware controller (see hardware/hardwareAdapter.ts),
 * so the same structures flow through both the local simulation and the real rig.
 */

/** Operating mode of the simulator. */
export type SimulatorMode = 'AUTO' | 'MANUAL' | 'REFILL' | 'FAULT';

/** Where the live state currently comes from. */
export type SourceMode = 'SIMULATION' | 'HARDWARE';

/** Severity level for an ECAM message. */
export type MessageLevel = 'GREEN' | 'AMBER' | 'RED';

/** Fuel quantities, in kilograms (water mass in the physical rig). */
export interface FuelQuantities {
  left: number;
  center: number;
  right: number;
  /** Hidden catch / sump tank that collects "burned" water. */
  sump: number;
}

/** Relay / actuator states. Mirrors the ESP32 relay board. */
export interface RelayStates {
  leftPump: boolean;
  rightPump: boolean;
  leftTransferValve: boolean;
  rightTransferValve: boolean;
  crossfeedValve: boolean;
  refillPump: boolean;
}

/** Derived sensor readings. On hardware these come from float/level sensors. */
export interface SensorStates {
  leftLow: boolean;
  rightLow: boolean;
  centerEmpty: boolean;
  sumpHigh: boolean;
}

/** Injected / detected fault states. */
export interface FaultStates {
  sensorFault: boolean;
  leftPumpFault: boolean;
  rightPumpFault: boolean;
  valveFault: boolean;
}

/** Adjustable simulation rates, in kg per simulation second. */
export interface SimulationRates {
  burnRate: number;
  transferRate: number;
}

/** A single ECAM memo / caution / fault line. */
export interface EcamMessage {
  id: string;
  level: MessageLevel;
  text: string;
}

/** The complete simulator state tree. */
export interface SimulatorState {
  mode: SimulatorMode;
  fuel: FuelQuantities;
  relays: RelayStates;
  sensors: SensorStates;
  faults: FaultStates;
  rates: SimulationRates;
  messages: EcamMessage[];
  /** True when a sump & flush refill cycle is currently running. */
  refillActive: boolean;
  hardwareConnected: boolean;
  sourceMode: SourceMode;
}

/** Maximum capacities per tank, in kg. */
export interface TankCapacities {
  left: number;
  center: number;
  right: number;
  sump: number;
}

/** Keys for the relays that the user can toggle. */
export type RelayKey = keyof RelayStates;

/** Keys for the faults that the user can inject. */
export type FaultKey = keyof FaultStates;

/** Keys for adjustable rates. */
export type RateKey = keyof SimulationRates;

// ---------------------------------------------------------------------------
// Hardware message protocol (ESP32 <-> dashboard)
// ---------------------------------------------------------------------------

/** State frame pushed from the ESP32 to the dashboard. */
export interface HardwareStateMessage {
  type: 'state';
  mode: SimulatorMode;
  fuel: FuelQuantities;
  relays: RelayStates;
  sensors: SensorStates;
  faults: FaultStates;
}

/** Command frame sent from the dashboard to the ESP32. */
export interface HardwareCommandMessage {
  type: 'command';
  command: string;
  value: boolean | number | string;
}

export type HardwareMessage = HardwareStateMessage | HardwareCommandMessage;
