import { useState } from "react";
import { createRoot } from "react-dom/client";
import { presets } from "./data/presets";
import { simulate } from "./utils/simulation";
import type { Snapshot } from "./types/funnel";
import TopBar from "./components/TopBar";
import ControlPanel from "./components/ControlPanel";
import SankeyFlowCanvas from "./components/SankeyFlowCanvas";
import MetricsPanel from "./components/MetricsPanel";
import "./style.css";
const initial = presets[0].params;
const reference = simulate(initial);
function App() {
  const [p, set] = useState(initial),
    [base, save] = useState<Snapshot>();
  const result = simulate(p);
  const preset = presets.findIndex((x) => x.params === p);
  const against = base?.result ?? reference;
  const simpson =
    result.channels.every(
      (c, i) =>
        c.users &&
        against.channels[i].users &&
        c.d1 >= against.channels[i].d1 - 1e-10,
    ) && result.blendedD1 < against.blendedD1 - 1e-8;
  const warning =
    p.monetizationPressure > 1.05 &&
    result.blendedLTV30d <
      simulate({ ...p, monetizationPressure: 1.05 }).blendedLTV30d;
  const insight = simpson
    ? "相比" +
      (base ? "方案 A" : "均衡增长") +
      (result.channels.every((c, i) => c.d1 > against.channels[i].d1)
        ? "，三个渠道次留都上升，混合次留却因渠道配比下降。"
        : "，各渠道次留均未降，渠道配比变化却拉低了混合次留。")
    : warning
      ? "付费引导过强，留存损失已让 30 天 LTV 低于引导强度 1.05 时的水平。"
      : "";
  return (
    <>
      <TopBar
        {...{ preset, base }}
        choose={(i) => set(presets[i].params)}
        freeze={() => save(base ? undefined : { params: p, result })}
        reset={() => {
          set(initial);
          save(undefined);
        }}
      />
      <main>
        <SankeyFlowCanvas result={result} />
        <ControlPanel {...{ p, set }} />
        <MetricsPanel r={result} a={base?.result} insight={insight} />
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
