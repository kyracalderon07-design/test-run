import type { EcamMessage } from '../types/simulatorTypes';

/**
 * MessagePanel — the ECAM memo / caution / warning list.
 * Green = normal memo, Amber = caution, Red = fault.
 */
interface MessagePanelProps {
  messages: EcamMessage[];
}

export function MessagePanel({ messages }: MessagePanelProps) {
  return (
    <div className="message-panel">
      <div className="message-panel-title">E C A M&nbsp;&nbsp;M E S S A G E S</div>
      <ul className="message-list">
        {messages.length === 0 && (
          <li className="message-line level-green">— NO MESSAGES —</li>
        )}
        {messages.map((m) => (
          <li key={m.id} className={`message-line level-${m.level.toLowerCase()}`}>
            {m.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
