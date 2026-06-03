import type {
  FuelQuantities,
  SensorStates,
  TankCapacities,
} from '../types/simulatorTypes';
import { TANK_CAPACITIES, WING_LOW_THRESHOLD } from '../data/initialState';

/**
 * Sensor derivation.
 *
 * In the local simulation these "sensors" are computed directly from the fuel
 * quantities. On the physical rig these same booleans will instead be reported
 * by float / level switches wired to the ESP32 — the dashboard consumes them
 * identically in either case (see hardware/hardwareAdapter.ts).
 */

/** Fraction of sump capacity above which the high-level sensor trips. */
const SUMP_HIGH_FRACTION = 0.85;

/** Compute the sensor booleans from the current fuel quantities. */
export function computeSensors(
  fuel: FuelQuantities,
  capacities: TankCapacities = TANK_CAPACITIES,
): SensorStates {
  return {
    leftLow: fuel.left < WING_LOW_THRESHOLD,
    rightLow: fuel.right < WING_LOW_THRESHOLD,
    centerEmpty: fuel.center <= 0,
    sumpHigh: fuel.sump >= capacities.sump * SUMP_HIGH_FRACTION,
  };
}

/**
 * A sensor fault makes the AUTO logic untrustworthy. When true, the simulation
 * engine freezes automatic transfer/refill decisions (manual control still
 * works) and the ECAM raises a red fault. This mirrors how a real controller
 * would inhibit automation on loss of a level signal.
 */
export function isAutoLogicFrozen(sensorFault: boolean): boolean {
  return sensorFault;
}
