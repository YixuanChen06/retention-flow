import { useEffect, useRef, useState } from "react";
import { GitFork, Pause, Play, Maximize, Minimize } from "lucide-react";
import type { SimulationResult } from "../types/funnel";
import { ids, tiers, names, num, pct } from "../utils/simulation";
const palette: Record<string, string> = {
  free: "#38BDF8",
  light_payer: "#F59E0B",
  whale: "#10B981",
  lost: "#8492a8",
  later: "#8492a8",
  organic: "#52c7fa",
  social_ads: "#968bff",
  kol: "#f8b34c",
  d1: "#56e1cc",
  week: "#66caff",
  month: "#37dab1",
};
const columns = [ids, tiers, ["d1", "lost"], ["month", "week", "later"]];
type Link = SimulationResult["sankeyLinks"][number];
type NodeBox = {
  x: number;
  y: number;
  h: number;
  left: number;
  right: number;
  value: number;
  revenue: number;
};
type Tip = {
  x: number;
  y: number;
  title: string;
  value: number;
  revenue: number;
  note?: string;
};
export default function SankeyFlowCanvas({
  result,
}: {
  result: SimulationResult;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    current = useRef(result),
    pointer = useRef<{ x: number; y: number } | null>(null);
  const [tip, show] = useState<Tip>(),
    [paused, pause] = useState(false),
    [full, expand] = useState(false);
  const stop = useRef(false);
  current.current = result;
  stop.current = paused;
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d")!;
    let frame = 0,
      last = 0,
      time = 0,
      w = 0,
      h = 0,
      oldTip = "",
      previous: SimulationResult | undefined,
      prevPos = pointer.current,
      ratio = 0;
    const sizes = current.current.sankeyLinks.map((l) => l.value);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    window.addEventListener("keydown", escape);
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      const dt = Math.min(50, now - last);
      last = now;
      const r = current.current,
        links = r.sankeyLinks,
        pos = pointer.current,
        dpr = window.devicePixelRatio || 1;
      const resize =
        w !== el.clientWidth || h !== el.clientHeight || ratio !== dpr;
      if (
        stop.current &&
        !resize &&
        previous === r &&
        prevPos === pos &&
        sizes.every((s, i) => s === links[i].value)
      )
        return;
      previous = r;
      prevPos = pos;
      if (!stop.current) time += dt / 1000;
      if (resize) {
        w = el.clientWidth;
        h = el.clientHeight;
        ratio = dpr;
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      ctx.clearRect(0, 0, w, h);
      const nodes: Record<string, NodeBox> = {};
      const scale = (h - 156) / r.totalUsers;
      links.forEach((l, i) => {
        sizes[i] += (l.value - sizes[i]) * (1 - Math.exp(-dt / 115));
        if (Math.abs(l.value - sizes[i]) < 0.05) sizes[i] = l.value;
      });
      columns.forEach((col, j) => {
        const pad = w < 590 ? 14 : 24;
        const x = pad + ((w - pad * 2) * j) / 3;
        const boxes = col.map((key) => {
          const box = (nodes[key] = {
            x,
            y: 0,
            h: 0,
            left: 0,
            right: 0,
            value: 0,
            revenue: 0,
          });
          links.forEach((l, i) => {
            if ((j ? l.to : l.from) === key) {
              box.h += sizes[i] * scale;
              box.value += l.value;
              box.revenue += l.revenue;
            }
          });
          return box;
        });
        const extra =
          h - 12 - boxes.reduce((s, b) => s + b.h, 0) - 44 * col.length;
        let y = 44 + (j === 3 ? extra * 0.11 : 0);
        boxes.forEach((box) => {
          box.y = y;
          y += box.h + 44 + extra * (j === 3 ? 0.37 : 1 / (col.length - 1));
        });
      });
      let hovered = "",
        hit: Link | undefined;
      const paths = links.map((l, i) => {
        const a = nodes[l.from],
          b = nodes[l.to],
          x = a.x,
          u = b.x,
          y = a.y + a.right,
          v = b.y + b.left,
          t = sizes[i] * scale,
          mid = (x + u) / 2;
        a.right += t;
        b.left += t;
        const path = new Path2D();
        path.moveTo(x, y);
        path.bezierCurveTo(mid, y, mid, v, u, v);
        path.lineTo(u, v + t);
        path.bezierCurveTo(mid, v + t, mid, y + t, x, y + t);
        path.closePath();
        if (
          pos &&
          t > 0.01 &&
          ctx.isPointInPath(path, pos.x * dpr, pos.y * dpr)
        )
          hit = l;
        return { x, u, y, v, t, path, l, i };
      });
      if (pos)
        for (const [key, b] of Object.entries(nodes)) {
          const dx = pos.x - b.x,
            dy = pos.y - b.y;
          if (
            (Math.abs(dx) < 10 && dy >= 0 && dy <= b.h + 3) ||
            (dy >= -38 &&
              dy < 0 &&
              dx > (b.x > w - 40 ? -Math.min(100, w / 4) : -8) &&
              dx < (b.x > w - 40 ? 8 : Math.min(96, w / 4)))
          ) {
            hovered = key;
            hit = undefined;
          }
        }
      const focus = hit;
      function related(l: Link) {
        if (!hovered && !focus) return true;
        if (focus)
          return (
            l === focus ||
            (l.tier === focus.tier &&
              (focus.to === l.from ||
                l.to === focus.from ||
                (focus.to === "d1" && l.from === "d1") ||
                (l.to === "d1" && focus.from === "d1") ||
                (focus.from === "d1" && ids.some((k) => k === l.from)) ||
                (l.from === "d1" && ids.some((k) => k === focus.from))))
          );
        if (l.from === hovered || l.to === hovered || l.tier === hovered)
          return true;
        if (ids.some((k) => k === hovered))
          return !ids.some((k) => k === l.from);
        if (hovered === "lost") return ids.some((k) => k === l.from);
        return l.to !== "lost" && l.from !== "d1";
      }
      for (const { x, u, y, v, t, path, l, i } of paths) {
        if (t <= 0.001) continue;
        const color = palette[l.tier!],
          active = related(l);
        ctx.globalAlpha = active ? 1 : 0.1;
        const gradient = ctx.createLinearGradient(x, 0, u, 0);
        gradient.addColorStop(0, color + (l.isChurn ? "42" : "83"));
        gradient.addColorStop(0.56, l.isChurn ? "#64748B55" : color + "48");
        gradient.addColorStop(1, l.isChurn ? "#ac607339" : color + "91");
        ctx.fillStyle = gradient;
        ctx.fill(path);
        ctx.strokeStyle = l.isChurn ? "#aa8c9c44" : color + "77";
        ctx.lineWidth = 0.75;
        ctx.stroke(path);
        const count = (161 * sizes[i]) / r.totalUsers + 3 * Math.min(1, t);
        for (let k = 0; k < count; k++) {
          const seed = (i + 1) * 137.29 + k * 67.23;
          const s = (seed * 0.618 + time * (0.19 + 0.055 * Math.sin(seed))) % 1;
          const px = x + (u - x) * (1.5 * s - 1.5 * s * s + s * s * s),
            py =
              y +
              (v - y) * s * s * (3 - 2 * s) +
              t * (0.5 + 0.47 * Math.sin(seed * 6.8));
          ctx.globalAlpha =
            (active ? 1 : 0.065) *
            Math.min(1, count - k) *
            (l.isChurn ? 1 - 0.85 * s : 1) *
            (0.7 + 0.3 * Math.cos(seed));
          ctx.fillStyle = l.isChurn && s > 0.45 ? "#ea8792" : color;
          const radius = 1.13 + 0.43 * Math.cos(seed * 4);
          ctx.beginPath();
          ctx.arc(px, py, radius + 1.75, 0, Math.PI * 2);
          ctx.globalAlpha *= 0.24;
          ctx.fill();
          ctx.globalAlpha /= 0.24;
          ctx.fillStyle =
            l.isChurn && s > 0.45
              ? "#ffc1bf"
              : l.tier === "free"
                ? "#9ce9ff"
                : l.tier === "whale"
                  ? "#83ffcf"
                  : "#ffe29d";
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      for (const [key, b] of Object.entries(nodes)) {
        const end = b.x > w - 40,
          x = b.x + (end ? 3 : -3);
        ctx.shadowColor = palette[key];
        ctx.shadowBlur = hovered === key ? 16 : 7;
        ctx.fillStyle = palette[key];
        ctx.beginPath();
        ctx.roundRect(b.x - 3, b.y, 6, Math.max(2, b.h), 3);
        ctx.fill();
        ctx.shadowColor = "#080f19";
        ctx.shadowBlur = 5;
        ctx.textAlign = end ? "right" : "left";
        ctx.font = w < 500 ? "500 10px system-ui" : "500 12px system-ui";
        ctx.fillStyle = "#c4d2e6";
        ctx.fillText(
          (w < 500 && key === "month" ? "D30 留存" : names[key]) +
            (key === "week" ? "¹" : ""),
          x,
          b.y - 24,
        );
        ctx.font = w < 500 ? "600 13px system-ui" : "600 16px system-ui";
        ctx.fillStyle = "#f4f8ff";
        ctx.fillText(num(b.value), x, b.y - 6);
        ctx.shadowBlur = 0;
      }
      const item = hovered ? nodes[hovered] : focus;
      const title = hovered
        ? names[hovered]
        : focus
          ? names[focus.from] +
            " → " +
            names[focus.to] +
            (focus.from === "d1" ? " · " + names[focus.tier!] : "")
          : "";
      const signature =
        title + pos?.x + "," + pos?.y + item?.value + item?.revenue;
      if (signature !== oldTip) {
        oldTip = signature;
        show(
          item && pos
            ? {
                x: Math.max(4, Math.min(w - 242, pos.x + 14)),
                y: Math.max(0, Math.min(h - 125, pos.y + 16)),
                title,
                value: item.value,
                revenue: item.revenue,
                note:
                  hovered === "week"
                    ? "含 D30 共 " +
                      num(nodes.week.value + nodes.month.value) +
                      " 人"
                    : undefined,
              }
            : undefined,
        );
      }
    }
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <section className={"stage " + (full ? "fullscreen" : "")}>
      <div className="heading">
        <GitFork className="rotate-90" />
        用户流向
        <div className="legend">
          {[...tiers, "lost"].map((k) => (
            <span key={k}>
              <i style={{ background: palette[k] }} />
              {k === "lost" ? "流失" : names[k]}
            </span>
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          <button
            title={paused ? "播放" : "暂停"}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <button
            title={full ? "退出全屏" : "全屏"}
            onClick={() => expand(!full)}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </div>
      <div className="flowScroll">
        <div className="flow">
          <div className="steps">
            {["获客渠道", "用户分层", "次留分流", "长期去向"].map((s, i) => (
              <span key={s}>
                <b>0{i + 1}</b>
                {s}
              </span>
            ))}
          </div>
          <div className="relative min-h-0 grow">
            <canvas
              ref={canvas}
              className="absolute w-full h-full"
              aria-label="用户留存桑基图"
              onPointerMove={(e) => {
                const b = e.currentTarget.getBoundingClientRect();
                pointer.current = {
                  x: e.clientX - b.left,
                  y: e.clientY - b.top,
                };
              }}
              onPointerLeave={() => (pointer.current = null)}
            />
            {tip && (
              <div className="tip" style={{ left: tip.x, top: tip.y }}>
                <b>{tip.title}</b>
                <div>
                  {num(tip.value)} 人 · 全队列{" "}
                  {pct(tip.value / result.totalUsers)}
                </div>
                人均 30 日贡献　
                {tip.value ? "¥" + (tip.revenue / tip.value).toFixed(2) : "—"}
                <div>{tip.note}</div>
              </div>
            )}
          </div>
        </div>
      </div>
      <footer>
        ¹ D7 留存分支已扣除 D30 留存用户
        <span>
          30 天总营收 <b>¥{num(Math.round(result.totalRevenue30d))}</b>
        </span>
      </footer>
    </section>
  );
}
