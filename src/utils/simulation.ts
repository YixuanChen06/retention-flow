import type {
  SimulationParams,
  SimulationResult,
  ChannelId,
} from "../types/funnel.ts";
export const ids = ["organic", "social_ads", "kol"] as const;
export const tiers = ["free", "light_payer", "whale"] as const;
export const names: Record<string, string> = {
  organic: "自然搜索",
  social_ads: "信息流买量",
  kol: "KOL 合作",
  free: "免费用户",
  light_payer: "轻度付费",
  whale: "重度付费",
  d1: "D1 留存",
  lost: "首日流失",
  week: "D7 留存",
  month: "D30 复购留存",
  later: "后续流失",
};
export const pct = (v: number) => (100 * v).toFixed(1) + "%";
export const num = (v: number) => v.toLocaleString("zh-CN");
const profiles = [
  // 免费次留、周存活、月存活、首周付费、大R条件占比
  [0.51, 0.57, 0.52, 0.115, 0.135],
  [0.215, 0.34, 0.31, 0.062, 0.085],
  [0.46, 0.54, 0.55, 0.235, 0.265],
];
export function redistribute(p: SimulationParams, id: ChannelId, v: number) {
  const [a, b] = ids.filter((x) => x !== id),
    s = p.channelShare;
  const left = Math.round(
    (100 - v) * (s[a] + s[b] ? s[a] / (s[a] + s[b]) : 0.5),
  );
  return {
    ...p,
    channelShare: { ...s, [id]: v, [a]: left, [b]: 100 - v - left },
  };
}
export function simulate(p: SimulationParams): SimulationResult {
  const n = p.cohortSize,
    q = p.onboardingQuality - 1,
    m = p.monetizationPressure;
  const stress = (Math.max(0, m - 1.05) / 0.45) ** 1.5;
  const total = ids.reduce((s, k) => s + p.channelShare[k], 0);
  const links: SimulationResult["sankeyLinks"] = [];
  const income = Array(31).fill(0) as number[];
  let remaining = n,
    paid = 0,
    cost = 0;
  const channels = ids.map((id, i) => {
    const [base, week, month, rate, heavy] = profiles[i];
    const users =
      i === 2
        ? remaining
        : Math.min(
            remaining,
            Math.round(n * (total ? p.channelShare[id] / total : 1 / 3)),
          );
    remaining -= users;
    const payRate = rate * m ** 1.22 * (1 + 0.18 * q),
      payers = Math.round(users * payRate),
      whales = Math.round(payers * heavy);
    const tierCounts = {
      free: users - payers,
      light_payer: payers - whales,
      whale: whales,
    };
    paid += payers;
    const cac =
      p.channelCAC[id] *
      (id === "organic" ? 1 + 6 * Math.max(0, users / n - 0.4) ** 2 : 1);
    cost += users * cac;
    let revenue30d = 0,
      d1 = 0,
      d7 = 0,
      d30 = 0;
    tiers.forEach((tier, j) => {
      const count = tierCounts[tier],
        penalty = stress * [0.72, 0.68, 0.12][j];
      const r1 =
        Math.min(0.98, base + [0, 0.19, 0.32][j] + 0.22 * q) * (1 - penalty);
      const r7 = r1 * (week + 0.105 * j + 0.18 * q) * (1 - penalty);
      const r30 = r7 * (month + 0.11 * j) * (1 - 0.8 * stress);
      const a = Math.round(count * r1),
        b = Math.round(count * r7),
        c = Math.round(count * r30);
      const weight = [1 - payRate, payRate * (1 - heavy), payRate * heavy][j];
      d1 += users ? a / users : r1 * weight;
      d7 += users ? b / users : r7 * weight;
      d30 += users ? c / users : r30 * weight;
      // 首购与留存触发的后续消费分开计入累计收入
      const price = [0, 214, 1536][j] * p.arppuMultiplier;
      const rev = price * (0.07 * count + 0.13 * a + 0.3 * b + 0.5 * c);
      revenue30d += rev;
      for (let day = 1; day <= 30; day++)
        income[day] +=
          price *
          (0.07 * count +
            0.13 * a * Math.min(day / 7, 1) +
            0.3 * b * Math.min(day / 14, 1) +
            0.5 * c * (day / 30) ** 1.35);
      function link(
        from: string,
        to: string,
        value: number,
        revenue: number,
        isChurn = false,
      ) {
        const old = links.find(
          (l) => l.from === from && l.to === to && l.tier === tier,
        );
        if (old) {
          old.value += value;
          old.revenue += revenue;
        } else links.push({ from, to, value, revenue, tier, isChurn });
      }
      link(id, tier, count, rev);
      link(tier, "d1", a, rev - price * 0.07 * (count - a));
      link(tier, "lost", count - a, price * 0.07 * (count - a), true);
      link("d1", "month", c, c * price);
      link("d1", "week", b - c, (b - c) * price * 0.5);
      link("d1", "later", a - b, (a - b) * price * 0.2, true);
    });
    const ltv30d = users ? revenue30d / users : 0;
    return {
      id,
      name: names[id],
      users,
      cac,
      d1,
      d7,
      d30,
      payRate: users ? payers / users : payRate,
      revenue30d,
      ltv30d,
      roi: users ? ltv30d / cac - 1 : 0,
      tierCounts,
    };
  });
  const retentionCurve = income.map((_, day) => {
    const row = { day, blended: 0, organic: 0, social_ads: 0, kol: 0 };
    for (const ch of channels) {
      const { d1, d7, d30 } = ch;
      row[ch.id] =
        day === 0
          ? 1
          : day <= 7
            ? d1 + ((d7 - d1) * Math.log(day)) / Math.log(7)
            : d7 + ((d30 - d7) * Math.log(day / 7)) / Math.log(30 / 7);
      row.blended += (row[ch.id] * ch.users) / n;
    }
    return row;
  });
  const totalRevenue30d = channels.reduce((s, c) => s + c.revenue30d, 0);
  const day = income.findIndex((v) => v >= cost - 1e-8);
  return {
    channels,
    sankeyLinks: links,
    totalUsers: n,
    totalSpend: cost,
    totalRevenue30d,
    blendedD1: retentionCurve[1].blended,
    blendedD7: retentionCurve[7].blended,
    blendedD30: retentionCurve[30].blended,
    blendedPayRate: paid / n,
    blendedCAC: cost / n,
    blendedLTV30d: totalRevenue30d / n,
    blendedROI: totalRevenue30d / cost - 1,
    paybackDays: day < 0 ? null : day,
    retentionCurve,
  };
}
