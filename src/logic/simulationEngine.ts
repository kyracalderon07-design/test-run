import type {
  FuelQuantities,
  RelayStates,
  SimulatorState,
} from '../types/simulatorTypes';
import {
  REFILL_NEAR_FULL_FRACTION,
  REFILL_RATE,
  REFILL_TRIGGER_TOTAL,
  TANK_CAPACITIES,
} from '../data/initialState';
import { computeAutoTransferValves } from './autoLogic';
import { computeSensors, isAutoLogicFrozen } from './faultLogic';
import { buildMessages, getDisplayTotal } from './messageLogic';

/**
 * The simulation engine. `tick()` advances the simulated rig by one second and
 * returns a brand-new state object (pure / immutable so React re-renders cleanly).
 *
 * Order of operations each tick:
 *   1. AUTO logic schedules transfer valves (unless frozen by a sensor fault).
 *   2. Fuel flows are applied: engine burn, center→wing transfer, crossfeed
 *      balancing, and the sump→tanks refill cycle.
 *   3. Sensors are re-derived and ECAM messages rebuilt.
 *
 * On the physical rig the ESP32 owns steps 1–2 (driving real relays) and the
 * dashboard only consumes the resulting state frames; this engine is the
 * stand-in for that controller during local development.
 */

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Engine burn: a running, healthy pump moves fuel from its wing to the sump. */
function applyBurn(
  fuel: FuelQuantities,
  relays: RelayStates,
  leftPumpFault: boolean,
  rightPumpFault: boolean,
  burnRate: number,
): void {
  if (relays.leftPump && !leftPumpFault && fuel.left > 0) {
    const burned = Math.min(burnRate, fuel.left);
    fuel.left -= burned;
    fuel.sump += burned;
  }
  if (relays.rightPump && !rightPumpFault && fuel.right > 0) {
    const burned = Math.min(burnRate, fuel.right);
    fuel.right -= burned;
    fuel.sump += burned;
  }
}

/** Center→wing transfer through whichever transfer valves are open. */
function applyTransfer(
  fuel: FuelQuantities,
  relays: RelayStates,
  valveFault: boolean,
  transferRate: number,
): void {
  if (valveFault) return; // jammed valves pass no flow

  if (relays.leftTransferValve && fuel.center > 0) {
    const room = TANK_CAPACITIES.left - fuel.left;
    const moved = Math.min(transferRate, fuel.center, room);
    fuel.center -= moved;
    fuel.left += moved;
  }
  if (relays.rightTransferValve && fuel.center > 0) {
    const room = TANK_CAPACITIES.right - fuel.right;
    const moved = Math.min(transferRate, fuel.center, room);
    fuel.center -= moved;
    fuel.right += moved;
  }
}

/**
 * Crossfeed balancing. With the crossfeed valve open the wing manifolds are
 * connected, so fuel migrates from the heavier wing toward the lighter one.
 * Flow only happens when there is an imbalance to resolve.
 */
function applyCrossfeed(fuel: FuelQuantities, relays: RelayStates): void {
  if (!relays.crossfeedValve) return;
  const diff = fuel.left - fuel.right;
  if (Math.abs(diff) < 1) return;
  // Limited balancing rate; move half the difference, capped.
  const flow = clamp(Math.abs(diff) / 2, 0, 60);
  if (diff > 0) {
    fuel.left -= flow;
    fuel.right += flow;
  } else {
    fuel.right -= flow;
    fuel.left += flow;
  }
}

/**
 * Sump & flush refill cycle: the refill pump returns water from the hidden sump
 * into the display tanks, distributed proportionally to the free space in each.
 */
function applyRefill(fuel: FuelQuantities): void {
  if (fuel.sump <= 0) return;

  const roomLeft = Math.max(0, TANK_CAPACITIES.left - fuel.left);
  const roomCenter = Math.max(0, TANK_CAPACITIES.center - fuel.center);
  const roomRight = Math.max(0, TANK_CAPACITIES.right - fuel.right);
  const totalRoom = roomLeft + roomCenter + roomRight;
  if (totalRoom <= 0) return;

  const available = Math.min(REFILL_RATE, fuel.sump, totalRoom);
  fuel.left += (available * roomLeft) / totalRoom;
  fuel.center += (available * roomCenter) / totalRoom;
  fuel.right += (available * roomRight) / totalRoom;
  fuel.sump -= available;
}

/** Have the display tanks been topped up enough to end a refill cycle? */
function tanksNearFull(fuel: FuelQuantities): boolean {
  return (
    fuel.left >= TANK_CAPACITIES.left * REFILL_NEAR_FULL_FRACTION &&
    fuel.center >= TANK_CAPACITIES.center * REFILL_NEAR_FULL_FRACTION &&
    fuel.right >= TANK_CAPACITIES.right * REFILL_NEAR_FULL_FRACTION
  );
}

/** Advance the simulation by one second and return the next immutable state. */
export function tick(state: SimulatorState): SimulatorState {
  const fuel: FuelQuantities = { ...state.fuel };
  const relays: RelayStates = { ...state.relays };
  const frozen = isAutoLogicFrozen(state.faults.sensorFault);

  let refillActive = state.refillActive;

  // --- 1. AUTO scheduling (transfer valves + refill cycle) ------------------
  if (state.mode === 'AUTO' && !frozen) {
    const decision = computeAutoTransferValves(state);
    relays.leftTransferValve = decision.leftTransferValve;
    relays.rightTransferValve = decision.rightTransferValve;

    // Engage refill once the displayed total drops below the trigger.
    if (!refillActive && getDisplayTotal(state) < REFILL_TRIGGER_TOTAL) {
      refillActive = true;
    }
  }

  // The refill pump relay tracks the active refill cycle.
  if (refillActive) {
    relays.refillPump = true;
  }

  // --- 2. Apply fuel flows --------------------------------------------------
  applyBurn(
    fuel,
    relays,
    state.faults.leftPumpFault,
    state.faults.rightPumpFault,
    state.rates.burnRate,
  );
  applyTransfer(fuel, relays, state.faults.valveFault, state.rates.transferRate);
  applyCrossfeed(fuel, relays);

  if (relays.refillPump || refillActive) {
    applyRefill(fuel);
  }

  // Stop the refill cycle when tanks are near full or the sump runs dry.
  if (refillActive && (tanksNearFull(fuel) || fuel.sump <= 0)) {
    refillActive = false;
    relays.refillPump = false;
  }

  // --- 3. Re-derive sensors + messages --------------------------------------
  // Clamp everything to safe ranges to avoid tiny floating-point drift.
  fuel.left = clamp(fuel.left, 0, TANK_CAPACITIES.left);
  fuel.center = clamp(fuel.center, 0, TANK_CAPACITIES.center);
  fuel.right = clamp(fuel.right, 0, TANK_CAPACITIES.right);
  fuel.sump = clamp(fuel.sump, 0, TANK_CAPACITIES.sump);

  const sensors = computeSensors(fuel);

  const next: SimulatorState = {
    ...state,
    fuel,
    relays,
    sensors,
    refillActive,
  };
  next.messages = buildMessages(next);
  return next;
}

/**
 * Whether an animated flow path should be shown for a given segment. Flow only
 * animates when the responsible actuator is ON *and* fuel can actually move —
 * a valve open against an empty source shows no flow.
 */
export const flowActive = {
  engine1: (s: SimulatorState): boolean =>
    s.relays.leftPump && !s.faults.leftPumpFault && s.fuel.left > 0,
  engine2: (s: SimulatorState): boolean =>
    s.relays.rightPump && !s.faults.rightPumpFault && s.fuel.right > 0,
  leftTransfer: (s: SimulatorState): boolean =>
    s.relays.leftTransferValve && !s.faults.valveFault && s.fuel.center > 0,
  rightTransfer: (s: SimulatorState): boolean =>
    s.relays.rightTransferValve && !s.faults.valveFault && s.fuel.center > 0,
  crossfeed: (s: SimulatorState): boolean =>
    s.relays.crossfeedValve && Math.abs(s.fuel.left - s.fuel.right) >= 1,
  refill: (s: SimulatorState): boolean =>
    (s.relays.refillPump || s.refillActive) && s.fuel.sump > 0,
};
