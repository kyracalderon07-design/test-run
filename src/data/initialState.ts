import type { SimulatorState, TankCapacities } from '../types/simulatorTypes';

/**
 * Maximum tank capacities (kg of water). Used for bar scaling and refill logic.
 */
export const TANK_CAPACITIES: TankCapacities = {
  left: 7000,
  center: 5000,
  right: 7000,
  sump: 16000,
};

/** Wing-tank low threshold that triggers AUTO transfer from the center tank. */
export const WING_LOW_THRESHOLD = 5000;

/** Total displayed fuel below which the automated refill cycle engages. */
export const REFILL_TRIGGER_TOTAL = 2500;

/** "BINGO" fuel level (per wing) used for the low-fuel caution. */
export const BINGO_FUEL = 1500;

/** Imbalance (|left - right|) above which a caution is raised. */
export const IMBALANCE_THRESHOLD = 1500;

/** A wing tank is considered "near full" for refill stop at this fraction. */
export const REFILL_NEAR_FULL_FRACTION = 0.98;

/** Default adjustable rate values (kg / simulation second). */
export const DEFAULT_BURN_RATE = 70;
export const DEFAULT_TRANSFER_RATE = 130;

/** Bounds for the burn-rate slider. */
export const BURN_RATE_MIN = 0;
export const BURN_RATE_MAX = 200;

/** Bounds for the transfer-rate slider. */
export const TRANSFER_RATE_MIN = 0;
export const TRANSFER_RATE_MAX = 300;

/** Refill pump throughput from the sump back into the display tanks. */
export const REFILL_RATE = 250;

/**
 * The pristine starting state for the simulator. Used on first load and on
 * every "Reset Simulation" action.
 */
export const INITIAL_STATE: SimulatorState = {
  mode: 'AUTO',
  fuel: {
    left: 6000,
    center: 4000,
    right: 6000,
    sump: 0,
  },
  relays: {
    leftPump: true,
    rightPump: true,
    leftTransferValve: false,
    rightTransferValve: false,
    crossfeedValve: false,
    refillPump: false,
  },
  sensors: {
    leftLow: false,
    rightLow: false,
    centerEmpty: false,
    sumpHigh: false,
  },
  faults: {
    sensorFault: false,
    leftPumpFault: false,
    rightPumpFault: false,
    valveFault: false,
  },
  rates: {
    burnRate: DEFAULT_BURN_RATE,
    transferRate: DEFAULT_TRANSFER_RATE,
  },
  messages: [],
  refillActive: false,
  hardwareConnected: false,
  sourceMode: 'SIMULATION',
};
