import {
  SlidersHorizontal,
  RotateCcw,
  Search,
  Megaphone,
  Users,
  Compass,
  Coins,
  Wallet,
} from "lucide-react";
import { ids, names, redistribute } from "../utils/simulation";
import { presets } from "../data/presets";
import type { SimulationParams } from "../types/funnel";
const levers = [
  "onboardingQuality",
  "monetizationPressure",
  "arppuMultiplier",
] as const;
const icons = [Search, Megaphone, Users, Compass, Coins, Wallet];
export default function ControlPanel({
  p,
  set,
}: {
  p: SimulationParams;
  set: (p: SimulationParams) => void;
}) {
  function slider(
    label: string,
    value: number,
    i: number,
    change: (v: number) => void,
    min = 0,
    max = 100,
  ) {
    const Icon = icons[i],
      color = [
        "#52c7fa",
        "#968bff",
        "#f8b34c",
        "#52c7fa",
        "#f6ab39",
        "#31d3a2",
      ][i];
    return (
      <label key={label}>
        <span className="flex items-center gap-2">
          <Icon size={16} color={color} />
          {label}
          <b style={{ color }}>
            {i < 3 ? value + "%" : value.toFixed(2) + "×"}
          </b>
        </span>
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={i < 3 ? 1 : 0.01}
          value={value}
          style={{
            color,
            background:
              "linear-gradient(to right,currentColor " +
              (100 * (value - min)) / (max - min) +
              "%,#29354a 0)",
          }}
          onChange={(e) => change(+e.target.value)}
        />
      </label>
    );
  }
  return (
    <section className="controls">
      <div className="heading">
        <SlidersHorizontal />
        实验参数
        <button className="ml-auto" onClick={() => set(presets[0].params)}>
          <RotateCcw />
          恢复默认
        </button>
      </div>
      <div className="sliders">
        {ids.map((id, i) =>
          slider(names[id] + "占比", p.channelShare[id], i, (v) =>
            set(redistribute(p, id, v)),
          ),
        )}
        {levers.map((k, i) =>
          slider(
            ["首日体验质量", "付费引导强度", "客单价系数"][i],
            p[k],
            i + 3,
            (v) => set({ ...p, [k]: v }),
            i === 2 ? 0.6 : 0.5,
            i === 2 ? 1.6 : 1.5,
          ),
        )}
      </div>
    </section>
  );
}
