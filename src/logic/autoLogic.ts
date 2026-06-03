import type { SimulatorState } from '../types/simulatorTypes';
import { WING_LOW_THRESHOLD } from '../data/initialState';

/**
 * AUTO-mode actuator logic (motive-flow-inspired transfer).
 *
 * On the real A321 the center tank feeds the wings via motive-flow jet pumps.
 * Here we approximate that behaviour with simple level-driven valve scheduling:
 *
 *  - If a wing tank drops below WING_LOW_THRESHOLD and the center tank still
 *    holds fuel, open that wing's transfer valve.
 *  - If the center tank is empty, close both transfer valves.
 *
 * Returns the transfer-valve states AUTO mode wants. The caller decides whether
 * to apply them (it will not while AUTO logic is frozen by a sensor fault).
 */
export interface AutoValveDecision {
  leftTransferValve: boolean;
  rightTransferValve: boolean;
}

export function computeAutoTransferValves(
  state: SimulatorState,
): AutoValveDecision {
  const centerHasFuel = state.fuel.center > 0;

  if (!centerHasFuel) {
    return { leftTransferValve: false, rightTransferValve: false };
  }

  return {
    leftTransferValve: state.fuel.left < WING_LOW_THRESHOLD,
    rightTransferValve: state.fuel.right < WING_LOW_THRESHOLD,
  };
}
