import assert from "node:assert/strict";
import { simulate, redistribute, ids, tiers } from "./src/utils/simulation.ts";
import { presets } from "./src/data/presets.ts";
const [a, b, c, d] = presets.map((p) => simulate(p.params));
assert(a.blendedROI > 0 && a.paybackDays);
assert(
  b.totalRevenue30d > a.totalRevenue30d &&
    b.blendedROI < a.blendedROI &&
    b.blendedD1 < a.blendedD1,
);
assert(
  c.blendedPayRate > a.blendedPayRate &&
    c.blendedD7 < a.blendedD7 &&
    c.blendedLTV30d < a.blendedLTV30d,
);
assert(
  d.blendedD1 < a.blendedD1 &&
    d.channels.every((x, i) => x.d1 > a.channels[i].d1),
);
let tests = 0;
for (const id of ids)
  for (const share of [0, 1, 25, 50, 99, 100])
    for (const onboardingQuality of [0.5, 1, 1.5])
      for (const monetizationPressure of [0.5, 1.05, 1.3, 1.5])
        for (const arppuMultiplier of [0.6, 1.6]) {
          const p = {
            ...redistribute(presets[0].params, id, share),
            onboardingQuality,
            monetizationPressure,
            arppuMultiplier,
          };
          assert.equal(
            Object.values(p.channelShare).reduce((a, b) => a + b),
            100,
          );
          const r = simulate(p);
          assert.equal(
            r.channels.reduce((s, c) => s + c.users, 0),
            10000,
          );
          assert(
            r.retentionCurve.every(
              (v, i, arr) =>
                v.blended >= 0 &&
                (!i || v.blended <= arr[i - 1].blended + 1e-9),
            ),
          );
          assert.equal(r.paybackDays === null, r.blendedROI < 0);
          for (const key of [...tiers, "d1"])
            for (const field of ["value", "revenue"]) {
              const sum = (side) =>
                r.sankeyLinks.reduce(
                  (s, l) => s + (l[side] === key ? l[field] : 0),
                  0,
                );
              assert(Math.abs(sum("from") - sum("to")) < 1e-6);
            }
          tests++;
        }
console.log("四个剧本及 " + tests + " 组边界测试通过");
