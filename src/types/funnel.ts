export type ChannelId = "organic" | "social_ads" | "kol";
export type UserTier = "free" | "light_payer" | "whale";

export interface SimulationParams {
  cohortSize: number; // 默认 10000
  // 渠道预算/流量配比（自动归一化为 100%）
  channelShare: Record<ChannelId, number>;
  // 各渠道单客获取成本 CAC（元）
  channelCAC: Record<ChannelId, number>;
  // 产品与体验杠杆
  onboardingQuality: number; // 0.5 ~ 1.5（影响次留与 7 留）
  monetizationPressure: number; // 0.5 ~ 1.5（提高付费率，但过度逼氪会压低免费/小R留存！）
  arppuMultiplier: number; // 0.6 ~ 1.6（客单价系数）
}
export interface ChannelResult {
  id: ChannelId;
  name: string;
  users: number;
  cac: number;
  d1: number;
  d7: number;
  d30: number;
  payRate: number;
  revenue30d: number;
  ltv30d: number;
  roi: number;
  tierCounts: Record<UserTier, number>;
}
export interface SimulationResult {
  totalUsers: number;
  totalSpend: number;
  blendedD1: number;
  blendedD7: number;
  blendedD30: number;
  blendedPayRate: number;
  blendedCAC: number;
  totalRevenue30d: number;
  blendedLTV30d: number;
  blendedROI: number;
  paybackDays: number | null; // null 表示 30 天内未回本
  channels: ChannelResult[];
  // 桑基图四层节点与有向连边流量
  sankeyLinks: Array<{
    from: string;
    to: string;
    value: number;
    revenue: number;
    tier?: UserTier;
    isChurn?: boolean;
  }>;
  retentionCurve: Array<{
    day: number;
    blended: number;
    organic: number;
    social_ads: number;
    kol: number;
  }>;
}
export type Snapshot = { params: SimulationParams; result: SimulationResult };
