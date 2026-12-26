import { useState } from "react";
import {
  Activity,
  ChartNoAxesColumn,
  ChartSpline,
  Lightbulb,
  Users,
  CalendarDays,
  Wallet,
  Coins,
  Target,
  TrendingUp,
} from "lucide-react";
import type { SimulationResult as Result } from "../types/funnel";
import { ids, pct, names } from "../utils/simulation";
const money = (v: number) => "¥" + v.toFixed(2);
const cards = [
  ["混合次留 D1", "blendedD1", Users],
  ["7 日留存 D7", "blendedD7", CalendarDays],
  ["整体付费率", "blendedPayRate", Wallet],
  ["30 天 LTV", "blendedLTV30d", Coins],
  ["综合 CAC", "blendedCAC", Target],
  ["投资回报率 ROI", "blendedROI", TrendingUp],
] as const;
const colors = ["#50e1c3", "#50bffc", "#a093fe", "#f8b34c", "#a0adbe"];
function Curve({ r, a }: { r: Result; a?: Result }) {
  const [day, hover] = useState<number>();
  const lines = ["blended", ...ids, ...(a ? ["A" as const] : [])] as const;
  const label = (k: (typeof lines)[number]) =>
    k === "A" ? "方案 A" : names[k] || "混合";
  const value = (k: (typeof lines)[number], d: number) =>
    k === "A" ? a!.retentionCurve[d].blended : r.retentionCurve[d][k];
  const x = (d: number) => 36 + d * 11.6,
    y = (v: number) => 10 + 128 * (1 - v);
  return (
    <div className="curve">
      <div className="heading">
        <ChartSpline />
        30 天留存衰减
      </div>
      <div className="legend">
        {lines.map((k, i) => (
          <span key={k}>
            <i
              style={{
                borderColor: colors[i],
                borderStyle: i ? "dashed" : "solid",
              }}
            />
            {label(k)}
          </span>
        ))}
      </div>
      <div className="relative min-h-0 grow">
        <svg
          className="w-full h-full"
          viewBox="0 0 394 164"
          preserveAspectRatio="none"
          onPointerLeave={() => hover(undefined)}
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            hover(
              Math.min(
                30,
                Math.max(
                  0,
                  Math.round(
                    (((e.clientX - b.left) / b.width) * 394 - 36) / 11.6,
                  ),
                ),
              ),
            );
          }}
        >
          <defs>
            <linearGradient id="area" x2="0" y2="1">
              <stop stopColor={colors[0]} stopOpacity=".18" />
              <stop offset="1" stopColor={colors[0]} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[1, 0.75, 0.5, 0.25, 0].map((v) => (
            <g key={v}>
              <text x="29" y={y(v) + 4} textAnchor="end">
                {v * 100}%
              </text>
              <path
                d={"M36 " + y(v) + "h348"}
                stroke="#2a3548"
                strokeDasharray="3 4"
              />
            </g>
          ))}
          {[0, 5, 10, 15, 20, 25, 30].map((d) => (
            <text key={d} x={x(d)} y="158" textAnchor="middle">
              D{d}
            </text>
          ))}
          {lines.map((k, i) => {
            const path = r.retentionCurve
              .map(
                ({ day: d }) => (d ? "L" : "M") + x(d) + " " + y(value(k, d)),
              )
              .join(" ");
            return (
              <g key={k}>
                {!i && <path d={path + " V138 H36 Z"} fill="url(#area)" />}
                <path
                  d={path}
                  stroke={colors[i]}
                  strokeWidth={i ? 1.45 : 2.6}
                  strokeDasharray={i ? "5 4" : ""}
                  fill="none"
                  style={{ filter: i ? "" : "drop-shadow(0 0 4px #50e1c366)" }}
                />
                {day !== undefined && (
                  <circle
                    r="3"
                    cx={x(day)}
                    cy={y(value(k, day))}
                    fill={colors[i]}
                  />
                )}
              </g>
            );
          })}
          {day !== undefined && (
            <path d={"M" + x(day) + " 10v128"} stroke="#ffffff60" />
          )}
        </svg>
        {day !== undefined && (
          <div
            className="tip"
            style={{ top: 0, [day > 14 ? "left" : "right"]: 25 }}
          >
            第 {day} 天
            {lines.map((k, i) => (
              <div style={{ color: colors[i] }} key={k}>
                {label(k)}　{pct(value(k, day))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
export default function MetricsPanel({
  r,
  a,
  insight,
}: {
  r: Result;
  a?: Result;
  insight: string;
}) {
  return (
    <aside>
      <section className="diagnosis">
        <div className="heading">
          <Activity />
          实时诊断
          <span className="ml-auto live">{a ? "方案 B − A" : "实时计算"}</span>
        </div>
        <div className="kpis">
          {cards.map(([label, key, Icon], i) => {
            const cash = i === 3 || i === 4,
              v = r[key],
              diff = v - (a?.[key] ?? v);
            return (
              <div className="card" key={key}>
                <div className="flex items-center gap-2">
                  <Icon size={15} />
                  {label}
                </div>
                <strong
                  style={{
                    color:
                      i === 5
                        ? v >= 0
                          ? "#39dfb0"
                          : "#fb7185"
                        : i === 3
                          ? "#51dcbf"
                          : undefined,
                  }}
                >
                  {cash ? money(v) : pct(v)}
                </strong>
                {i === 5 && (
                  <small>
                    {r.paybackDays ? r.paybackDays + " 天回本" : "未回本"}
                  </small>
                )}
                {a && (
                  <em
                    style={{
                      color: !diff
                        ? "#9daaba"
                        : diff * (i === 4 ? -1 : 1) > 0
                          ? "#43e5b4"
                          : "#fb7185",
                    }}
                  >
                    {diff > 0 ? "+" : diff < 0 ? "−" : ""}
                    {cash
                      ? money(Math.abs(diff))
                      : (Math.abs(diff) * 100).toFixed(1) + " pp"}
                  </em>
                )}
              </div>
            );
          })}
        </div>
        {insight && (
          <div className="insight">
            <Lightbulb size={16} />
            {insight}
          </div>
        )}
      </section>
      <section className="graphs">
        <div className="heading">
          <ChartNoAxesColumn />
          渠道表现对比
        </div>
        <div className="tableGrid">
          <span>渠道</span>
          <span>D1 留存</span>
          <span>30 天 LTV</span>
          <span>ROI</span>
          {r.channels.map((c, i) => (
            <div className="contents" key={c.id}>
              <b>
                <i style={{ background: colors[i + 1] }} />
                {c.name}
              </b>
              {(["d1", "ltv30d", "roi"] as const).map((k) => {
                const v = c[k],
                  color =
                    k === "roi"
                      ? v < 0
                        ? "#fb7185"
                        : "#30d7aa"
                      : k === "ltv30d"
                        ? "#a694ff"
                        : "#48bcf6";
                return (
                  <div key={k}>
                    {c.users ? (k === "ltv30d" ? money(v) : pct(v)) : "—"}
                    <svg width="100%" height="4">
                      <rect width="100%" height="4" rx="2" fill="#273349" />
                      <rect
                        width={
                          c.users
                            ? pct(
                                Math.abs(v) /
                                  Math.max(
                                    k === "d1" ? 1 : 0.01,
                                    ...r.channels.map((j) => Math.abs(j[k])),
                                  ),
                              )
                            : 0
                        }
                        height="4"
                        rx="2"
                        fill={color}
                      />
                    </svg>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <Curve {...{ r, a }} />
      </section>
    </aside>
  );
}
