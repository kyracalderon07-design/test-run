/**
 * PumpIndicator — ECAM-style pump symbol.
 *
 * A running, healthy pump shows a green circle with an up-arrow and a spinning
 * rotor; a faulted pump is amber with an "X"; an off pump is dim grey.
 */
interface PumpIndicatorProps {
  x: number;
  y: number;
  label: string;
  on: boolean;
  fault?: boolean;
}

export function PumpIndicator({
  x,
  y,
  label,
  on,
  fault = false,
}: PumpIndicatorProps) {
  const r = 16;
  const status = fault ? 'fault' : on ? 'on' : 'off';
  const color =
    status === 'fault'
      ? 'var(--amber)'
      : status === 'on'
        ? 'var(--green)'
        : 'var(--dim)';

  return (
    <g className="pump-indicator">
      <circle cx={x} cy={y} r={r} className="pump-body" stroke={color} />
      {status === 'fault' ? (
        // Fault: red/amber cross
        <g stroke={color} strokeWidth={2.5}>
          <line x1={x - 7} y1={y - 7} x2={x + 7} y2={y + 7} />
          <line x1={x + 7} y1={y - 7} x2={x - 7} y2={y + 7} />
        </g>
      ) : (
        // Up-arrow indicating feed direction
        <path
          d={`M ${x} ${y + 8} L ${x} ${y - 8} M ${x - 5} ${y - 3} L ${x} ${y - 8} L ${x + 5} ${y - 3}`}
          stroke={color}
          strokeWidth={2.5}
          fill="none"
          className={status === 'on' ? 'pump-running' : ''}
          style={{ transformOrigin: `${x}px ${y}px` }}
        />
      )}
      <text x={x} y={y + r + 14} className="symbol-label" textAnchor="middle">
        {label}
      </text>
    </g>
  );
}
