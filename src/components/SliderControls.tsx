import type { RateKey, SimulationRates } from '../types/simulatorTypes';
import {
  BURN_RATE_MAX,
  BURN_RATE_MIN,
  TRANSFER_RATE_MAX,
  TRANSFER_RATE_MIN,
} from '../data/initialState';

/**
 * SliderControls — adjustable burn-rate and transfer-rate sliders
 * (kg per simulation second).
 */
interface SliderControlsProps {
  rates: SimulationRates;
  onSetRate: (rate: RateKey, value: number) => void;
}

function RateSlider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="rate-slider">
      <div className="rate-header">
        <span className="rate-label">{label}</span>
        <span className="rate-value">{value} kg/s</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className="rate-bounds">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

export function SliderControls({ rates, onSetRate }: SliderControlsProps) {
  return (
    <div className="slider-controls">
      <h2 className="panel-title">SIMULATION RATES</h2>
      <RateSlider
        label="ENGINE BURN RATE"
        value={rates.burnRate}
        min={BURN_RATE_MIN}
        max={BURN_RATE_MAX}
        onChange={(v) => onSetRate('burnRate', v)}
      />
      <RateSlider
        label="CENTER TRANSFER RATE"
        value={rates.transferRate}
        min={TRANSFER_RATE_MIN}
        max={TRANSFER_RATE_MAX}
        onChange={(v) => onSetRate('transferRate', v)}
      />
    </div>
  );
}
