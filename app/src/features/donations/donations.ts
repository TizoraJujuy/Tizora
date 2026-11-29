import { z } from "zod";
import { bearer } from "@/features/auth/auth";
import { requestApi } from "@/shared/lib/api";
import { campaignStatus } from "@/shared/lib/campaigns";

const minor = z.string().regex(/^\d+$/);
const donationQuote = z.object({
  netUsdMinor: minor,
  fiatCurrency: z.literal("USD"),
  netFiatMinor: minor,
  platformFeeMinor: minor,
  processingFeeMinor: minor,
  totalMinor: minor,
  quoteRate: z.string(),
  mode: z.literal("SIMULATED"),
});
const donationResult = z.object({
  id: z.uuid(),
  status: z.literal("CREDITED_DEMO"),
  creditedMinor: minor,
  campaignStatus,
  quote: donationQuote,
});

export type DonationQuote = z.infer<typeof donationQuote>;
export const pendingDonation = z.object({ key: z.uuid(), quote: donationQuote });

export async function quoteDonation(campaignId: string, netUsdMinor: string) {
  const response = await requestApi(`/campaigns/${campaignId}/donations/quote`, {
    method: "POST",
    body: JSON.stringify({ netUsdMinor, fiatCurrency: "USD" }),
  });
  const quote = donationQuote.parse(await response.json());
  if (quote.netUsdMinor !== netUsdMinor) throw new Error("La cotización no coincide con el aporte.");
  return quote;
}

export async function confirmDonation(campaignId: string, quote: DonationQuote, key: string, token?: string) {
  const headers: Record<string, string> = { "Idempotency-Key": key };
  if (token) {
    Object.assign(headers, bearer(token));
  }
  const response = await requestApi(`/campaigns/${campaignId}/donations`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      netUsdMinor: quote.netUsdMinor,
      fiatCurrency: quote.fiatCurrency,
      acceptedTotalMinor: quote.totalMinor,
    }),
  });
  const result = donationResult.parse(await response.json());
  if (result.quote.netUsdMinor !== quote.netUsdMinor || result.quote.totalMinor !== quote.totalMinor) {
    throw new Error("La confirmación no coincide con la cotización aceptada.");
  }
  return result;
}
