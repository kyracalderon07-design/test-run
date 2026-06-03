/**
 * FuelFlowPath — an animated SVG flow line.
 *
 * Renders a static green pipe; when `active` is true an animated cyan dashed
 * overlay flows along it. When inactive the animation is removed entirely, so
 * the path freezes — flow is only ever shown when the responsible pump/valve is
 * actually moving fuel (see flowActive in simulationEngine.ts).
 */
interface FuelFlowPathProps {
  /** SVG path data ("M x y L x y ..."). */
  d: string;
  active: boolean;
  /** Reverse the animated flow direction (e.g. sump → tanks). */
  reverse?: boolean;
}

export function FuelFlowPath({ d, active, reverse = false }: FuelFlowPathProps) {
  return (
    <g className="flow-path-group">
      {/* Static pipe */}
      <path d={d} className="flow-pipe" />
      {/* Animated flow overlay (only when active) */}
      {active && (
        <path
          d={d}
          className={`flow-stream ${reverse ? 'flow-reverse' : ''}`}
        />
      )}
    </g>
  );
}
