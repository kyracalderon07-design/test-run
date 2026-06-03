# A321neo Automated Fuel System Simulator

An educational, **water-based** physical-rig dashboard inspired by the Airbus
A321neo fuel system. It demonstrates fuel-tank logic, pump/valve states,
motive-flow-inspired transfer, engine-burn simulation, sensor-based automation,
fault conditions, and an automated sump & flush refill cycle.

> ⚠️ **Not an aircraft-certified training device.** This is a teaching/demo
> simulator that uses water (not fuel) in the physical rig. All numbers,
> thresholds and logic are illustrative.

The app is built with **React + TypeScript + Vite**, renders the ECAM-style
synoptic in **SVG**, and ships with a **hardware communication layer** ready to
connect to an **ESP32 over WebSocket** later. It runs entirely in the browser
in simulation mode today — no backend required.

---

## What the simulator does

- Live **ECAM-inspired synoptic** with left/center/right tanks, a hidden sump
  (catch) tank, two engines, three pumps, two transfer valves and a crossfeed
  valve.
- **1 Hz simulation engine** that burns fuel, transfers fuel from the center
  tank to the wings, balances via crossfeed, and refills from the sump.
- **AUTO / MANUAL / REFILL / FAULT** modes with an overhead-panel switch bank.
- **Animated cyan flow paths** that only move when the responsible pump/valve is
  actually passing fuel.
- **ECAM message panel** with green memos, amber cautions and red faults.
- **Fault injection** (sensor / pump faults) and a one-click **reset**.
- Adjustable **burn-rate** and **transfer-rate** sliders.

---

## Run with zero setup (standalone HTML)

The fastest way to use the simulator: open the prebuilt single file

```
a321neo-fuel-simulator.html
```

**Double-click it** (or drag it into any modern browser). That's it — no npm, no
build, no server, no internet connection. Everything (React, all logic, styles)
is inlined into that one file, and it runs directly from the `file://` protocol.

Regenerate it from source any time with:

```bash
npm install
npm run build:standalone   # -> a321neo-fuel-simulator.html
```

---

## Install & run locally (dev mode)

For live editing / hot reload. Requires **Node.js 18+**.

```bash
npm install
npm run dev
```

Vite prints a local URL (default <http://localhost:5173>). Open it in a browser.

Other scripts:

```bash
npm run build     # type-check + production build into dist/
npm run preview   # preview the production build
npm run lint      # tsc --noEmit type check
```

---

## How simulation mode works

On load the app starts in `SIMULATION` source mode and runs a tick every second
(see `src/state/useSimulator.ts`). Each tick calls `tick()` in
`src/logic/simulationEngine.ts`, which:

1. **AUTO scheduling** (`autoLogic.ts`): if a wing tank drops below 5000 kg and
   the center tank has fuel, the corresponding transfer valve opens; if the
   center tank is empty, both close. Refill engages when displayed total drops
   below 2500 kg.
2. **Fuel flows**: running pumps burn their wing's fuel into the hidden sump;
   open transfer valves move center fuel into the wings; an open crossfeed valve
   balances the wings; the refill pump returns sump water into the tanks,
   distributed proportionally to free space.
3. **Sensors + messages** (`faultLogic.ts`, `messageLogic.ts`) are re-derived.

Default starting quantities: Left 6000, Center 4000, Right 6000, Sump 0 kg.
Capacities: Left/Right 7000, Center 5000, Sump 16000 kg.

In **MANUAL** mode all pumps and valves are user-controlled. Injecting a
**sensor fault** freezes the AUTO logic (manual control still works) and raises a
red ECAM fault.

---

## Future ESP32 / WebSocket integration

The dashboard never talks to hardware directly — it goes through
`src/hardware/hardwareAdapter.ts`, which exposes:

```ts
connectToHardware(url?)        // open WebSocket (omit url to stay in simulation)
disconnectFromHardware()
sendCommand(name, value)       // dashboard -> ESP32
onHardwareStateUpdate(cb)      // ESP32 state frames -> dashboard
parseHardwareMessage(json)
buildCommandMessage(name, value)
```

To go live later:

1. Flash the ESP32 to host a WebSocket server that drives the relays and reads
   the level sensors.
2. Call `hardwareAdapter.connectToHardware('ws://<esp32-ip>:81')`.
3. The ESP32 becomes the source of truth: it pushes `state` frames (consumed by
   `HARDWARE_STATE` in the reducer), and the local 1 Hz engine pauses while in
   `HARDWARE` source mode.
4. Every UI control already mirrors its action through `sendCommand(...)`, so the
   same switches drive the real relays.

### JSON message protocol

**ESP32 → dashboard** (state frame, pushed continuously):

```json
{
  "type": "state",
  "mode": "AUTO",
  "fuel":    { "left": 5200, "center": 2400, "right": 5100, "sump": 3200 },
  "relays":  { "leftPump": true, "rightPump": true, "leftTransferValve": true,
               "rightTransferValve": false, "crossfeedValve": false, "refillPump": false },
  "sensors": { "leftLow": false, "rightLow": false, "centerEmpty": false, "sumpHigh": true },
  "faults":  { "sensorFault": false, "leftPumpFault": false, "rightPumpFault": false, "valveFault": false }
}
```

**Dashboard → ESP32** (command frame):

```json
{ "type": "command", "command": "leftPump", "value": true }
```

`command` is one of the relay keys (`leftPump`, `rightPump`,
`leftTransferValve`, `rightTransferValve`, `crossfeedValve`, `refillPump`),
`mode`, a rate key (`burnRate`, `transferRate`), a fault key, or `reset`.

---

## Project structure

```
src/
  App.tsx                  Top-level layout
  main.tsx                 React entry point
  styles.css               Cockpit / ECAM theme
  types/
    simulatorTypes.ts      All shared TypeScript types + protocol types
  data/
    initialState.ts        Defaults, capacities and thresholds
  logic/
    simulationEngine.ts    1 Hz tick orchestrator + flow-active predicates
    autoLogic.ts           AUTO-mode transfer-valve scheduling
    faultLogic.ts          Sensor derivation + auto-freeze rule
    messageLogic.ts        ECAM message + display-mode derivation
  hardware/
    hardwareAdapter.ts     Simulation / WebSocket transport for the ESP32
  state/
    simulatorReducer.ts    Immutable reducer (state model)
    useSimulator.ts        Hook: tick loop, hardware wiring, action dispatchers
  components/
    EcamScreen.tsx         SVG synoptic composition
    FuelTank.tsx           Animated tank gauge
    FuelFlowPath.tsx       Animated flow pipe
    PumpIndicator.tsx      Pump symbol
    ValveIndicator.tsx     Valve symbol
    EngineIndicator.tsx    Engine box
    MessagePanel.tsx       ECAM message list
    OverheadPanel.tsx      Switch bank
    ReadoutPanel.tsx       Live numeric readout
    SliderControls.tsx     Burn / transfer rate sliders
```

---

## Hardware safety note (physical rig)

When you build the physical rig, treat it as a wet electrical project:

- **Water only** — never real fuel or flammable liquids.
- **12 V DC** low-voltage supply for pumps and valves; no mains near water.
- **Fused outputs** on every pump/valve channel, sized to the actuator.
- **Emergency stop** that cuts power to all pumps and valves independently of
  the controller.
- **Physically separate** the electronics (ESP32, relay board, PSU) from the
  fluid lines and tanks; mount them above and away from any spill path, and use
  drip loops and sealed enclosures (IP-rated) where appropriate.
- Verify relay logic with the actuators **disconnected** before running with
  water.

---

## License / attribution

ECAM-*inspired* only — this project does not reproduce any copyrighted Airbus
display, artwork or data. For education and demonstration purposes.
