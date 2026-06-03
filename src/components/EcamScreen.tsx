import type { SimulatorState } from '../types/simulatorTypes';
import { TANK_CAPACITIES } from '../data/initialState';
import { flowActive } from '../logic/simulationEngine';
import { getDisplayMode, getDisplayTotal } from '../logic/messageLogic';
import { FuelTank } from './FuelTank';
import { FuelFlowPath } from './FuelFlowPath';
import { PumpIndicator } from './PumpIndicator';
import { ValveIndicator } from './ValveIndicator';
import { EngineIndicator } from './EngineIndicator';

/**
 * EcamScreen — the dark, ECAM-inspired fuel-system synoptic.
 *
 * Pure SVG schematic: three display tanks, a hidden sump readout, two engines,
 * pumps, transfer/crossfeed valves and animated flow pipes. Every animated flow
 * is gated on the matching `flowActive` predicate so a frozen pump/valve shows
 * no movement.
 *
 * NOTE: This is an ECAM-*inspired* educational layout — it does not reproduce
 * any copyrighted Airbus display.
 */
interface EcamScreenProps {
  state: SimulatorState;
}

// --- Static pipe geometry (kept here so flows + valves stay in sync) ---------
const LEFT_FEED = 'M188,260 L188,430';
const RIGHT_FEED = 'M732,260 L732,430';
const LEFT_BURN = 'M188,476 L188,540 L400,540';
const RIGHT_BURN = 'M732,476 L732,540 L520,540';
const LEFT_TRANSFER = 'M412,205 L236,205';
const RIGHT_TRANSFER = 'M508,205 L684,205';
const CROSSFEED = 'M188,345 L732,345';
const REFILL_RISER = 'M460,505 L460,92';
const REFILL_HEADER = 'M188,92 L732,92';
const REFILL_DROP_L = 'M188,92 L188,110';
const REFILL_DROP_R = 'M732,92 L732,110';

export function EcamScreen({ state }: EcamScreenProps) {
  const mode = getDisplayMode(state);
  const total = getDisplayTotal(state);
  const refill = flowActive.refill(state);

  return (
    <div className="ecam-screen">
      {/* Header */}
      <div className="ecam-header">
        <span className="ecam-title">FUEL</span>
        <span className={`ecam-mode mode-${mode.toLowerCase()}`}>{mode}</span>
        <span className="ecam-total">
          FOB <strong>{Math.round(total)}</strong> KG
        </span>
      </div>

      <svg
        className="ecam-svg"
        viewBox="0 0 920 600"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Fuel system synoptic"
      >
        {/* ---- Flow pipes (drawn first, under symbols) ---- */}
        <FuelFlowPath d={LEFT_TRANSFER} active={flowActive.leftTransfer(state)} />
        <FuelFlowPath d={RIGHT_TRANSFER} active={flowActive.rightTransfer(state)} />
        <FuelFlowPath d={LEFT_FEED} active={flowActive.engine1(state)} />
        <FuelFlowPath d={RIGHT_FEED} active={flowActive.engine2(state)} />
        <FuelFlowPath d={LEFT_BURN} active={flowActive.engine1(state)} />
        <FuelFlowPath d={RIGHT_BURN} active={flowActive.engine2(state)} />
        <FuelFlowPath d={CROSSFEED} active={flowActive.crossfeed(state)} />
        <FuelFlowPath d={REFILL_RISER} active={refill} reverse />
        <FuelFlowPath d={REFILL_HEADER} active={refill} />
        <FuelFlowPath d={REFILL_DROP_L} active={refill} />
        <FuelFlowPath d={REFILL_DROP_R} active={refill} />

        {/* ---- Tanks ---- */}
        <FuelTank
          x={140}
          y={110}
          width={96}
          height={150}
          label="LEFT WING"
          value={state.fuel.left}
          capacity={TANK_CAPACITIES.left}
          low={state.sensors.leftLow}
        />
        <FuelTank
          x={412}
          y={110}
          width={96}
          height={150}
          label="CENTER"
          value={state.fuel.center}
          capacity={TANK_CAPACITIES.center}
          low={state.sensors.centerEmpty}
        />
        <FuelTank
          x={684}
          y={110}
          width={96}
          height={150}
          label="RIGHT WING"
          value={state.fuel.right}
          capacity={TANK_CAPACITIES.right}
          low={state.sensors.rightLow}
        />

        {/* ---- Valves ---- */}
        <ValveIndicator
          x={324}
          y={205}
          label="XFR L"
          open={state.relays.leftTransferValve}
          fault={state.faults.valveFault}
        />
        <ValveIndicator
          x={596}
          y={205}
          label="XFR R"
          open={state.relays.rightTransferValve}
          fault={state.faults.valveFault}
        />
        <ValveIndicator
          x={460}
          y={345}
          label="CROSSFEED"
          open={state.relays.crossfeedValve}
        />

        {/* ---- Pumps ---- */}
        <PumpIndicator
          x={188}
          y={300}
          label="L PUMP"
          on={state.relays.leftPump}
          fault={state.faults.leftPumpFault}
        />
        <PumpIndicator
          x={732}
          y={300}
          label="R PUMP"
          on={state.relays.rightPump}
          fault={state.faults.rightPumpFault}
        />
        <PumpIndicator
          x={460}
          y={470}
          label="REFILL"
          on={state.relays.refillPump}
        />

        {/* ---- Engines ---- */}
        <EngineIndicator
          x={153}
          y={430}
          label="ENG 1"
          running={flowActive.engine1(state)}
          fault={state.faults.leftPumpFault}
        />
        <EngineIndicator
          x={697}
          y={430}
          label="ENG 2"
          running={flowActive.engine2(state)}
          fault={state.faults.rightPumpFault}
        />

        {/* ---- Hidden sump / catch tank readout ---- */}
        <g className="sump-readout">
          <rect x={400} y={505} width={120} height={70} rx={6} className="sump-body" />
          <text x={460} y={528} className="sump-label" textAnchor="middle">
            SUMP (HIDDEN)
          </text>
          <text x={460} y={552} className="sump-value" textAnchor="middle">
            {Math.round(state.fuel.sump)} kg
          </text>
          <text x={460} y={568} className="sump-cap" textAnchor="middle">
            max {TANK_CAPACITIES.sump} kg
          </text>
        </g>
      </svg>
    </div>
  );
}
