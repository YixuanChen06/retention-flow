import { Waves, BookmarkPlus, RotateCcw, X } from "lucide-react";
import { presets } from "../data/presets";
import type { Snapshot } from "../types/funnel";
export default function TopBar({
  preset,
  choose,
  base,
  freeze,
  reset,
}: {
  preset: number;
  choose: (i: number) => void;
  base?: Snapshot;
  freeze: () => void;
  reset: () => void;
}) {
  return (
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <i className="logo">
          <Waves size={22} />
        </i>
        <h1>用户水流模拟器</h1>
        <small>演示模型 · 10,000 人队列</small>
      </div>
      <nav className="flex">
        {presets.map(({ name }, i) => (
          <button
            key={name}
            onClick={() => choose(i)}
            aria-pressed={preset === i}
          >
            {name}
          </button>
        ))}
      </nav>
      <div className="flex gap-2">
        <button className="outlineBtn" onClick={freeze}>
          {base ? (
            <>
              <X />
              清除对比
            </>
          ) : (
            <>
              <BookmarkPlus />
              设为方案 A 基准
            </>
          )}
        </button>
        <button onClick={reset}>
          <RotateCcw />
          重置
        </button>
      </div>
    </header>
  );
}
