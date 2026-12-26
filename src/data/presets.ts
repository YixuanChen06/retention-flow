import type { SimulationParams } from "../types/funnel.ts";
function preset(
  name: string,
  organic: number,
  social_ads: number,
  onboardingQuality = 1,
  monetizationPressure = 1,
  arppuMultiplier = 1,
): { name: string; params: SimulationParams } {
  return {
    name,
    params: {
      cohortSize: 10000,
      channelShare: { organic, social_ads, kol: 100 - organic - social_ads },
      channelCAC: { organic: 6, social_ads: 22, kol: 48 },
      onboardingQuality,
      monetizationPressure,
      arppuMultiplier,
    },
  };
}
export const presets = [
  preset("均衡增长", 40, 40),
  preset("大水漫灌买量", 5, 75, 1, 1, 1.45),
  preset("过度逼氪变现", 40, 40, 1, 1.5),
  preset("辛普森悖论反转", 10, 80, 1.1),
];
