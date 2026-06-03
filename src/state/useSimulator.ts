import { useCallback, useEffect, useReducer } from 'react';
import type {
  FaultKey,
  RateKey,
  RelayKey,
  SimulatorState,
} from '../types/simulatorTypes';
import { INITIAL_STATE } from '../data/initialState';
import { simulatorReducer } from './simulatorReducer';
import { hardwareAdapter } from '../hardware/hardwareAdapter';
import { buildMessages } from '../logic/messageLogic';

/** Simulation tick period in milliseconds (one "simulation second"). */
const TICK_MS = 1000;

/**
 * Top-level hook that owns the simulator state, runs the 1 Hz simulation loop
 * while in SIMULATION mode, and wires inbound hardware state frames while in
 * HARDWARE mode. Returns the state plus a tidy set of action dispatchers.
 */
export function useSimulator() {
  const [state, dispatch] = useReducer(
    simulatorReducer,
    INITIAL_STATE,
    (s): SimulatorState => ({ ...s, messages: buildMessages(s) }),
  );

  // 1 Hz simulation loop — only runs when the local engine is the source.
  useEffect(() => {
    if (state.sourceMode !== 'SIMULATION') return;
    const id = window.setInterval(() => dispatch({ type: 'TICK' }), TICK_MS);
    return () => window.clearInterval(id);
  }, [state.sourceMode]);

  // Forward inbound ESP32 state frames into the reducer (HARDWARE mode).
  useEffect(() => {
    const unsubscribe = hardwareAdapter.onHardwareStateUpdate((frame) => {
      dispatch({ type: 'HARDWARE_STATE', payload: frame });
    });
    return unsubscribe;
  }, []);

  // --- Action dispatchers -----------------------------------------------------
  // Each also mirrors the command to the hardware adapter. In SIMULATION mode
  // sendCommand is a no-op; once an ESP32 is connected these become the write
  // path to the real relays.

  const setMode = useCallback((mode: 'AUTO' | 'MANUAL') => {
    hardwareAdapter.sendCommand('mode', mode);
    dispatch({ type: 'SET_MODE', mode });
  }, []);

  const toggleRelay = useCallback(
    (relay: RelayKey, current: boolean) => {
      hardwareAdapter.sendCommand(relay, !current);
      dispatch({ type: 'TOGGLE_RELAY', relay });
    },
    [],
  );

  const setRate = useCallback((rate: RateKey, value: number) => {
    hardwareAdapter.sendCommand(rate, value);
    dispatch({ type: 'SET_RATE', rate, value });
  }, []);

  const toggleFault = useCallback((fault: FaultKey) => {
    hardwareAdapter.sendCommand(fault, true);
    dispatch({ type: 'TOGGLE_FAULT', fault });
  }, []);

  const startRefill = useCallback(() => {
    hardwareAdapter.sendCommand('refillPump', true);
    dispatch({ type: 'START_REFILL' });
  }, []);

  const reset = useCallback(() => {
    hardwareAdapter.sendCommand('reset', true);
    dispatch({ type: 'RESET' });
  }, []);

  return {
    state,
    actions: { setMode, toggleRelay, setRate, toggleFault, startRefill, reset },
  };
}
