import type {
  EcamMessage,
  SimulatorMode,
  SimulatorState,
} from '../types/simulatorTypes';
import {
  BINGO_FUEL,
  IMBALANCE_THRESHOLD,
  REFILL_TRIGGER_TOTAL,
} from '../data/initialState';

/**
 * Derives the displayed mode (header) from the base mode plus runtime overrides.
 * A sensor fault always shows FAULT; an active refill cycle shows REFILL.
 */
export function getDisplayMode(state: SimulatorState): SimulatorMode {
  if (state.faults.sensorFault) return 'FAULT';
  if (state.refillActive) return 'REFILL';
  return state.mode;
}

/** Total fuel currently shown in the display tanks (excludes hidden sump). */
export function getDisplayTotal(state: SimulatorState): number {
  return state.fuel.left + state.fuel.center + state.fuel.right;
}

/**
 * Builds the ECAM message list (memos / cautions / faults) for the current
 * state. Pure function — recomputed every tick so messages always reflect now.
 */
export function buildMessages(state: SimulatorState): EcamMessage[] {
  const messages: EcamMessage[] = [];
  const { fuel, relays, faults, refillActive } = state;
  const total = getDisplayTotal(state);

  // --- Red faults (most severe first) ---------------------------------------
  if (faults.sensorFault) {
    messages.push({
      id: 'sensor-fault',
      level: 'RED',
      text: 'SENSOR FAULT - AUTO LOGIC FROZEN',
    });
  }
  if (faults.leftPumpFault || faults.rightPumpFault) {
    const side = faults.leftPumpFault && faults.rightPumpFault
      ? 'L+R'
      : faults.leftPumpFault
        ? 'L'
        : 'R';
    messages.push({
      id: 'pump-fault',
      level: 'RED',
      text: `${side} PUMP FAULT - FLOW STOPPED`,
    });
  }
  if (faults.valveFault) {
    messages.push({
      id: 'valve-fault',
      level: 'AMBER',
      text: 'TRANSFER VALVE FAULT',
    });
  }

  // --- Refill cycle ---------------------------------------------------------
  if (refillActive) {
    messages.push({
      id: 'refill-active',
      level: 'GREEN',
      text: 'SUMP & FLUSH CYCLE ACTIVE',
    });
  }

  // --- Fuel cautions --------------------------------------------------------
  if (total < REFILL_TRIGGER_TOTAL && !refillActive) {
    messages.push({
      id: 'bingo',
      level: 'AMBER',
      text: 'BINGO FUEL - REFILL REQUIRED',
    });
  } else if (fuel.left < BINGO_FUEL || fuel.right < BINGO_FUEL) {
    messages.push({ id: 'low-fuel', level: 'AMBER', text: 'LOW FUEL' });
  }

  if (fuel.center <= 0) {
    messages.push({ id: 'center-empty', level: 'AMBER', text: 'CENTER TANK LOW' });
  }

  if (Math.abs(fuel.left - fuel.right) > IMBALANCE_THRESHOLD) {
    messages.push({ id: 'imbalance', level: 'AMBER', text: 'FUEL IMBALANCE' });
  }

  // Transfer valve commanded open but the center tank cannot supply any flow.
  if (
    (relays.leftTransferValve || relays.rightTransferValve) &&
    fuel.center <= 0
  ) {
    messages.push({
      id: 'valve-no-flow',
      level: 'AMBER',
      text: 'TRANSFER VALVE OPEN - NO FLOW',
    });
  }

  // Pump running against an empty tank.
  if (
    (relays.leftPump && fuel.left <= 0) ||
    (relays.rightPump && fuel.right <= 0)
  ) {
    messages.push({
      id: 'pump-dry',
      level: 'AMBER',
      text: 'PUMP ON - TANK EMPTY',
    });
  }

  // --- Crossfeed memo -------------------------------------------------------
  if (relays.crossfeedValve) {
    messages.push({ id: 'crossfeed', level: 'GREEN', text: 'CROSSFEED ACTIVE' });
  }

  // --- Normal-operation memo (only if nothing more important is showing) -----
  const hasCautionOrFault = messages.some(
    (m) => m.level === 'AMBER' || m.level === 'RED',
  );
  if (!hasCautionOrFault) {
    if (state.mode === 'MANUAL') {
      messages.unshift({
        id: 'manual',
        level: 'GREEN',
        text: 'MANUAL CONTROL ACTIVE',
      });
    } else if (!refillActive) {
      messages.unshift({
        id: 'normal',
        level: 'GREEN',
        text: 'NORMAL AUTO OPERATION',
      });
    }
  }

  return messages;
}
