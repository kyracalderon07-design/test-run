import type { SimulatorState, RelayKey, FaultKey } from '../types/simulatorTypes';

/**
 * OverheadPanel — cockpit-overhead-style switch bank.
 *
 * Mode toggle, pump/valve switches, fault injectors and reset. In AUTO mode the
 * transfer valves are scheduled automatically, so their switches are shown as
 * read-only status; everything is user-controllable in MANUAL.
 */
interface OverheadPanelProps {
  state: SimulatorState;
  onSetMode: (mode: 'AUTO' | 'MANUAL') => void;
  onToggleRelay: (relay: RelayKey, current: boolean) => void;
  onToggleFault: (fault: FaultKey) => void;
  onStartRefill: () => void;
  onReset: () => void;
}

/** A two-state rocker switch. */
function Switch({
  label,
  on,
  onLabel = 'ON',
  offLabel = 'OFF',
  disabled = false,
  variant = 'normal',
  onClick,
}: {
  label: string;
  on: boolean;
  onLabel?: string;
  offLabel?: string;
  disabled?: boolean;
  variant?: 'normal' | 'fault';
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`switch ${on ? 'switch-on' : 'switch-off'} switch-${variant} ${
        disabled ? 'switch-disabled' : ''
      }`}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="switch-label">{label}</span>
      <span className="switch-state">{on ? onLabel : offLabel}</span>
    </button>
  );
}

export function OverheadPanel({
  state,
  onSetMode,
  onToggleRelay,
  onToggleFault,
  onStartRefill,
  onReset,
}: OverheadPanelProps) {
  const { relays, faults, mode } = state;
  const isAuto = mode === 'AUTO';

  return (
    <div className="overhead-panel">
      <h2 className="panel-title">OVERHEAD PANEL</h2>

      {/* Mode */}
      <div className="switch-group">
        <div className="group-label">MODE</div>
        <div className="mode-toggle">
          <button
            type="button"
            className={`mode-btn ${isAuto ? 'active' : ''}`}
            onClick={() => onSetMode('AUTO')}
          >
            AUTO
          </button>
          <button
            type="button"
            className={`mode-btn ${!isAuto ? 'active' : ''}`}
            onClick={() => onSetMode('MANUAL')}
          >
            MANUAL
          </button>
        </div>
      </div>

      {/* Pumps */}
      <div className="switch-group">
        <div className="group-label">PUMPS</div>
        <div className="switch-row">
          <Switch
            label="L PUMP"
            on={relays.leftPump}
            onClick={() => onToggleRelay('leftPump', relays.leftPump)}
          />
          <Switch
            label="R PUMP"
            on={relays.rightPump}
            onClick={() => onToggleRelay('rightPump', relays.rightPump)}
          />
          <Switch
            label="REFILL PUMP"
            on={relays.refillPump}
            onClick={() => onToggleRelay('refillPump', relays.refillPump)}
          />
        </div>
      </div>

      {/* Valves */}
      <div className="switch-group">
        <div className="group-label">VALVES</div>
        <div className="switch-row">
          <Switch
            label="L XFR VALVE"
            on={relays.leftTransferValve}
            onLabel="OPEN"
            offLabel="CLOSED"
            disabled={isAuto}
            onClick={() =>
              onToggleRelay('leftTransferValve', relays.leftTransferValve)
            }
          />
          <Switch
            label="R XFR VALVE"
            on={relays.rightTransferValve}
            onLabel="OPEN"
            offLabel="CLOSED"
            disabled={isAuto}
            onClick={() =>
              onToggleRelay('rightTransferValve', relays.rightTransferValve)
            }
          />
          <Switch
            label="CROSSFEED"
            on={relays.crossfeedValve}
            onLabel="OPEN"
            offLabel="CLOSED"
            onClick={() => onToggleRelay('crossfeedValve', relays.crossfeedValve)}
          />
        </div>
        {isAuto && (
          <p className="hint">Transfer valves are AUTO-controlled. Switch to MANUAL to override.</p>
        )}
      </div>

      {/* Faults */}
      <div className="switch-group">
        <div className="group-label">FAULT INJECTION</div>
        <div className="switch-row">
          <Switch
            label="SENSOR FAULT"
            on={faults.sensorFault}
            onLabel="INJ"
            offLabel="OK"
            variant="fault"
            onClick={() => onToggleFault('sensorFault')}
          />
          <Switch
            label="L PUMP FAULT"
            on={faults.leftPumpFault}
            onLabel="INJ"
            offLabel="OK"
            variant="fault"
            onClick={() => onToggleFault('leftPumpFault')}
          />
          <Switch
            label="R PUMP FAULT"
            on={faults.rightPumpFault}
            onLabel="INJ"
            offLabel="OK"
            variant="fault"
            onClick={() => onToggleFault('rightPumpFault')}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="switch-group">
        <div className="group-label">ACTIONS</div>
        <div className="switch-row">
          <button type="button" className="action-btn refill" onClick={onStartRefill}>
            REFILL
          </button>
          <button type="button" className="action-btn reset" onClick={onReset}>
            RESET SIM
          </button>
        </div>
      </div>
    </div>
  );
}
