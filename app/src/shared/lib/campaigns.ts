import { z } from "zod";
import { ApiError, requestApi } from "./api";
import { publishedReport } from "./reports";
import { publicationStatus, storyImage, storyResource } from "./stories";

export const campaignStatus = z.enum(["OPEN", "FUNDED", "PURCHASED", "DELIVERED", "REPORTED"]);

const campaignSummary = z.object({
  id: z.uuid(),
  title: z.string(),
  school: z.object({ id: z.uuid(), name: z.string(), region: z.string() }),
  goalMinor: z.string().regex(/^[1-9][0-9]*$/),
  creditedMinor: z.string().regex(/^[0-9]+$/),
  currency: z.literal("USD"),
  status: campaignStatus,
  publicationStatus: publicationStatus.optional(),
  demo: z.boolean(),
});

export const donorRankingEntry = z.object({
  rank: z.number().int().positive(),
  donorName: z.string(),
  totalMinor: z.string().regex(/^[0-9]+$/),
  donatedAt: z.iso.datetime(),
});

export type DonorRankingEntry = z.infer<typeof donorRankingEntry>;

export const campaignDetail = campaignSummary.extend({
  description: z.string().nullable().transform((value) => value ?? ""),
  templateKey: z.literal("STORY").optional(),
  summary: z.string().nullable().optional(),
  expectedImpact: z.string().nullable().optional(),
  closingMessage: z.string().nullable().optional(),
  resources: z.array(storyResource).optional(),
  images: z.array(storyImage).optional().catch(undefined),
  report: publishedReport.nullable().optional(),
  timeline: z.array(z.object({
    type: z.enum(["OPENED", "FUNDED", "PURCHASED", "DELIVERED", "REPORTED"]),
    at: z.iso.datetime(),
  })),
  donorRanking: z.array(donorRankingEntry).optional(),
});

export type CampaignSummary = z.infer<typeof campaignSummary>;
export type CampaignDetail = z.infer<typeof campaignDetail>;

export const campaignStatusLabels = {
  OPEN: "Campaña abierta",
  FUNDED: "Meta alcanzada",
  PURCHASED: "Compra registrada",
  DELIVERED: "Entrega confirmada",
  REPORTED: "Rendición publicada",
} satisfies Record<CampaignSummary["status"], string>;

export type CampaignFilters = { q?: string; status?: CampaignSummary["status"] };

export async function listCampaigns({ q, status }: CampaignFilters = {}, signal?: AbortSignal) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  const query = params.size ? `?${params}` : "";
  const response = await requestApi(`/campaigns${query}`, { signal });
  return z.array(campaignSummary).parse(await response.json());
}

export async function getCampaign(id: string, signal?: AbortSignal) {
  if (!z.uuid().safeParse(id).success) return null;
  try {
    const response = await requestApi(`/campaigns/${id.toLowerCase()}`, { signal });
    return campaignDetail.parse(await response.json());
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
