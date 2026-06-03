import type { SimulatorState } from '../types/simulatorTypes';
import { TANK_CAPACITIES } from '../data/initialState';
import { getDisplayTotal } from '../logic/messageLogic';

/**
 * ReadoutPanel — live numeric readout of quantities, sensors and source mode.
 */
interface ReadoutPanelProps {
  state: SimulatorState;
}

function Indicator({ label, on, onText = 'ON', offText = 'OFF' }: {
  label: string;
  on: boolean;
  onText?: string;
  offText?: string;
}) {
  return (
    <div className="indicator">
      <span className="indicator-label">{label}</span>
      <span className={`indicator-dot ${on ? 'dot-on' : 'dot-off'}`} />
      <span className="indicator-text">{on ? onText : offText}</span>
    </div>
  );
}

export function ReadoutPanel({ state }: ReadoutPanelProps) {
  const { fuel, relays, sensors } = state;
  const total = getDisplayTotal(state);

  return (
    <div className="readout-panel">
      <h2 className="panel-title">LIVE READOUT</h2>

      <div className="readout-grid">
        <div className="readout-cell">
          <span className="readout-name">LEFT</span>
          <span className="readout-num">{Math.round(fuel.left)}</span>
          <span className="readout-cap">/ {TANK_CAPACITIES.left} kg</span>
        </div>
        <div className="readout-cell">
          <span className="readout-name">CENTER</span>
          <span className="readout-num">{Math.round(fuel.center)}</span>
          <span className="readout-cap">/ {TANK_CAPACITIES.center} kg</span>
        </div>
        <div className="readout-cell">
          <span className="readout-name">RIGHT</span>
          <span className="readout-num">{Math.round(fuel.right)}</span>
          <span className="readout-cap">/ {TANK_CAPACITIES.right} kg</span>
        </div>
        <div className="readout-cell">
          <span className="readout-name">SUMP</span>
          <span className="readout-num">{Math.round(fuel.sump)}</span>
          <span className="readout-cap">/ {TANK_CAPACITIES.sump} kg</span>
        </div>
        <div className="readout-cell total">
          <span className="readout-name">TOTAL (FOB)</span>
          <span className="readout-num">{Math.round(total)}</span>
          <span className="readout-cap">kg</span>
        </div>
      </div>

      <div className="indicator-block">
        <div className="indicator-col">
          <Indicator label="L PUMP" on={relays.leftPump} />
          <Indicator label="R PUMP" on={relays.rightPump} />
          <Indicator label="REFILL PUMP" on={relays.refillPump} />
          <Indicator label="CROSSFEED" on={relays.crossfeedValve} onText="OPEN" offText="CLOSED" />
        </div>
        <div className="indicator-col">
          <Indicator label="L XFR VALVE" on={relays.leftTransferValve} onText="OPEN" offText="CLOSED" />
          <Indicator label="R XFR VALVE" on={relays.rightTransferValve} onText="OPEN" offText="CLOSED" />
          <Indicator label="L LOW" on={sensors.leftLow} onText="LOW" offText="OK" />
          <Indicator label="R LOW" on={sensors.rightLow} onText="LOW" offText="OK" />
        </div>
        <div className="indicator-col">
          <Indicator label="CTR EMPTY" on={sensors.centerEmpty} onText="EMPTY" offText="OK" />
          <Indicator label="SUMP HIGH" on={sensors.sumpHigh} onText="HIGH" offText="OK" />
          <Indicator
            label="HARDWARE"
            on={state.hardwareConnected}
            onText="CONNECTED"
            offText="SIM"
          />
          <Indicator
            label="SOURCE"
            on={state.sourceMode === 'HARDWARE'}
            onText="HW"
            offText="SIM"
          />
        </div>
      </div>
    </div>
  );
}
