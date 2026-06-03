/**
 * ValveIndicator — ECAM-style valve symbol.
 *
 * A circle with an internal bar: vertical (aligned with the pipe) = OPEN/green,
 * horizontal (across the pipe) = CLOSED/grey, amber = faulted.
 */
interface ValveIndicatorProps {
  x: number;
  y: number;
  label: string;
  open: boolean;
  fault?: boolean;
  /** Pipe orientation the valve sits on; controls the open-bar direction. */
  orientation?: 'horizontal' | 'vertical';
}

export function ValveIndicator({
  x,
  y,
  label,
  open,
  fault = false,
  orientation = 'horizontal',
}: ValveIndicatorProps) {
  const r = 14;
  const color = fault ? 'var(--amber)' : open ? 'var(--green)' : 'var(--dim)';

  // When open, the bar aligns with the pipe (flow passes). When closed it sits
  // across the pipe (flow blocked).
  let barAngle: number;
  if (orientation === 'horizontal') {
    barAngle = open ? 0 : 90;
  } else {
    barAngle = open ? 90 : 0;
  }

  return (
    <g className="valve-indicator">
      <circle cx={x} cy={y} r={r} className="valve-body" stroke={color} />
      <line
        x1={x - r}
        y1={y}
        x2={x + r}
        y2={y}
        stroke={color}
        strokeWidth={3}
        transform={`rotate(${barAngle} ${x} ${y})`}
        style={{ transition: 'transform 0.3s ease' }}
      />
      <text x={x} y={y + r + 14} className="symbol-label" textAnchor="middle">
        {label}
      </text>
    </g>
  );
}
