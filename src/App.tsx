import { useSimulator } from './state/useSimulator';
import { EcamScreen } from './components/EcamScreen';
import { MessagePanel } from './components/MessagePanel';
import { OverheadPanel } from './components/OverheadPanel';
import { ReadoutPanel } from './components/ReadoutPanel';
import { SliderControls } from './components/SliderControls';

/**
 * App — top-level layout.
 *
 *  ┌─────────────────────────────┬──────────────────┐
 *  │  ECAM synoptic              │  Overhead panel  │
 *  │                             │  Sliders         │
 *  ├─────────────────────────────┤  Readout         │
 *  │  ECAM message panel         │                  │
 *  └─────────────────────────────┴──────────────────┘
 *
 * Responsive: the two columns stack vertically on narrow / tablet screens.
 */
export default function App() {
  const { state, actions } = useSimulator();

  return (
    <div className="app">
      <header className="app-header">
        <h1>A321neo Automated Fuel System Simulator</h1>
        <p className="subtitle">
          Educational water-based rig — ECAM-inspired synoptic. Not an
          aircraft-certified training device.
        </p>
      </header>

      <main className="app-main">
        <section className="left-column">
          <EcamScreen state={state} />
          <MessagePanel messages={state.messages} />
        </section>

        <aside className="right-column">
          <OverheadPanel
            state={state}
            onSetMode={actions.setMode}
            onToggleRelay={actions.toggleRelay}
            onToggleFault={actions.toggleFault}
            onStartRefill={actions.startRefill}
            onReset={actions.reset}
          />
          <SliderControls rates={state.rates} onSetRate={actions.setRate} />
          <ReadoutPanel state={state} />
        </aside>
      </main>

      <footer className="app-footer">
        SAFETY: water only · 12&nbsp;V DC · fused outputs · emergency stop ·
        keep electronics separated from fluid lines.
      </footer>
    </div>
  );
}
