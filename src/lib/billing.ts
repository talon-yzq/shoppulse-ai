export const CREDIT_PACK_IDS = ["starter_50", "growth_200", "scale_600"] as const;

export type CreditPackId = (typeof CREDIT_PACK_IDS)[number];

export interface CreditPack {
  id: CreditPackId;
  credits: number;
  amountCents: number;
  currency: "usd";
  popular?: boolean;
}

export const CREDIT_PACKS: readonly CreditPack[] = [
  {
    id: "starter_50",
    credits: 50,
    amountCents: 500,
    currency: "usd",
  },
  {
    id: "growth_200",
    credits: 200,
    amountCents: 1500,
    currency: "usd",
    popular: true,
  },
  {
    id: "scale_600",
    credits: 600,
    amountCents: 3900,
    currency: "usd",
  },
] as const;

export function getCreditPackById(packId: string): CreditPack | undefined {
  return CREDIT_PACKS.find((pack) => pack.id === packId);
}

export function formatUsdFromCents(amountCents: number): string {
  return `$${(amountCents / 100).toFixed(amountCents % 100 === 0 ? 0 : 2)}`;
}
