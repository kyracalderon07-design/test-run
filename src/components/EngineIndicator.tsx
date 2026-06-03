/**
 * EngineIndicator — ECAM-style engine box (ENG 1 / ENG 2).
 *
 * Shows green and "running" when its feeding pump is delivering fuel; otherwise
 * dim. Amber when the associated pump has faulted.
 */
interface EngineIndicatorProps {
  x: number;
  y: number;
  label: string;
  running: boolean;
  fault?: boolean;
}

export function EngineIndicator({
  x,
  y,
  label,
  running,
  fault = false,
}: EngineIndicatorProps) {
  const w = 70;
  const h = 46;
  const color = fault ? 'var(--amber)' : running ? 'var(--green)' : 'var(--dim)';

  return (
    <g className="engine-indicator">
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={6}
        className="engine-body"
        stroke={color}
      />
      <text
        x={x + w / 2}
        y={y + 20}
        className="engine-label"
        textAnchor="middle"
        fill={color}
      >
        {label}
      </text>
      <text
        x={x + w / 2}
        y={y + 37}
        className="engine-status"
        textAnchor="middle"
        fill={color}
      >
        {fault ? 'FAULT' : running ? 'RUN' : 'OFF'}
      </text>
    </g>
  );
}
