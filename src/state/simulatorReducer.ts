import type {
  FaultKey,
  RateKey,
  RelayKey,
  SimulatorState,
  HardwareStateMessage,
} from '../types/simulatorTypes';
import { INITIAL_STATE } from '../data/initialState';
import { tick } from '../logic/simulationEngine';
import { buildMessages } from '../logic/messageLogic';

/**
 * Centralised, immutable state model driven by a reducer (requirement 10).
 * Every UI control dispatches an action; the simulation loop dispatches TICK.
 */
export type SimulatorAction =
  | { type: 'TICK' }
  | { type: 'SET_MODE'; mode: 'AUTO' | 'MANUAL' }
  | { type: 'TOGGLE_RELAY'; relay: RelayKey }
  | { type: 'SET_RELAY'; relay: RelayKey; value: boolean }
  | { type: 'SET_RATE'; rate: RateKey; value: number }
  | { type: 'TOGGLE_FAULT'; fault: FaultKey }
  | { type: 'START_REFILL' }
  | { type: 'RESET' }
  | { type: 'HARDWARE_STATE'; payload: HardwareStateMessage }
  | { type: 'SET_HARDWARE'; connected: boolean };

/** Recompute the derived ECAM message list after a manual state change. */
function withMessages(state: SimulatorState): SimulatorState {
  return { ...state, messages: buildMessages(state) };
}

export function simulatorReducer(
  state: SimulatorState,
  action: SimulatorAction,
): SimulatorState {
  switch (action.type) {
    case 'TICK':
      return tick(state);

    case 'SET_MODE':
      return withMessages({ ...state, mode: action.mode });

    case 'TOGGLE_RELAY':
      return withMessages({
        ...state,
        relays: {
          ...state.relays,
          [action.relay]: !state.relays[action.relay],
        },
      });

    case 'SET_RELAY':
      return withMessages({
        ...state,
        relays: { ...state.relays, [action.relay]: action.value },
      });

    case 'SET_RATE':
      return {
        ...state,
        rates: { ...state.rates, [action.rate]: action.value },
      };

    case 'TOGGLE_FAULT':
      return withMessages({
        ...state,
        faults: {
          ...state.faults,
          [action.fault]: !state.faults[action.fault],
        },
      });

    case 'START_REFILL':
      return withMessages({
        ...state,
        refillActive: true,
        relays: { ...state.relays, refillPump: true },
      });

    case 'RESET':
      return withMessages({
        ...INITIAL_STATE,
        // Preserve the user's connection context across a sim reset.
        hardwareConnected: state.hardwareConnected,
        sourceMode: state.sourceMode,
        rates: state.rates,
      });

    // Apply an inbound state frame from the ESP32 (HARDWARE mode). The hardware
    // is the source of truth; we still derive ECAM messages locally.
    case 'HARDWARE_STATE': {
      const p = action.payload;
      return withMessages({
        ...state,
        mode: p.mode === 'MANUAL' ? 'MANUAL' : 'AUTO',
        fuel: p.fuel,
        relays: p.relays,
        sensors: p.sensors,
        faults: p.faults,
        refillActive: p.relays.refillPump,
      });
    }

    case 'SET_HARDWARE':
      return {
        ...state,
        hardwareConnected: action.connected,
        sourceMode: action.connected ? 'HARDWARE' : 'SIMULATION',
      };

    default:
      return state;
  }
}
