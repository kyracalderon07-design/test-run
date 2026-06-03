/**
 * FuelTank — an SVG tank gauge rendered inside the ECAM screen.
 *
 * Draws an outlined tank whose fill bar rises/falls with the live quantity and
 * shows the value in kg. Turns amber when the tank is low.
 */
interface FuelTankProps {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  value: number;
  capacity: number;
  /** Render the low/caution colour (amber) when true. */
  low?: boolean;
}

export function FuelTank({
  x,
  y,
  width,
  height,
  label,
  value,
  capacity,
  low = false,
}: FuelTankProps) {
  const fraction = capacity > 0 ? Math.max(0, Math.min(1, value / capacity)) : 0;
  const fillHeight = height * fraction;
  const fillY = y + height - fillHeight;
  const fillColor = low ? 'var(--amber)' : 'var(--green)';

  return (
    <g className="fuel-tank">
      {/* Tank body */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={4}
        className="tank-body"
      />
      {/* Fuel fill */}
      <rect
        x={x}
        y={fillY}
        width={width}
        height={fillHeight}
        rx={2}
        fill={fillColor}
        opacity={0.35}
        style={{ transition: 'height 0.6s ease, y 0.6s ease' }}
      />
      {/* Liquid surface line */}
      <line
        x1={x}
        y1={fillY}
        x2={x + width}
        y2={fillY}
        stroke={fillColor}
        strokeWidth={2}
        style={{ transition: 'y 0.6s ease' }}
      />
      {/* Label */}
      <text x={x + width / 2} y={y - 10} className="tank-label" textAnchor="middle">
        {label}
      </text>
      {/* Quantity readout */}
      <text
        x={x + width / 2}
        y={y + height + 22}
        className={`tank-value ${low ? 'value-amber' : ''}`}
        textAnchor="middle"
      >
        {Math.round(value)} kg
      </text>
    </g>
  );
}
