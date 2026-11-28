import { z } from "zod";
import { ApiError, requestApi } from "./api";
import { publishedReport } from "./reports";

export const campaignStatus = z.enum(["OPEN", "FUNDED", "PURCHASED", "DELIVERED", "REPORTED"]);

const campaignSummary = z.object({
  id: z.uuid(),
  title: z.string(),
  school: z.object({ id: z.uuid(), name: z.string(), region: z.string() }),
  goalMinor: z.string().regex(/^[1-9][0-9]*$/),
  creditedMinor: z.string().regex(/^[0-9]+$/),
  currency: z.literal("USD"),
  status: campaignStatus,
  demo: z.boolean(),
});

export const campaignDetail = campaignSummary.extend({
  description: z.string(),
  report: publishedReport.nullable().optional(),
  timeline: z.array(z.object({
    type: z.enum(["OPENED", "FUNDED", "PURCHASED", "DELIVERED", "REPORTED"]),
    at: z.iso.datetime(),
  })),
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

export async function listCampaigns() {
  const response = await requestApi("/campaigns");
  return z.array(campaignSummary).parse(await response.json());
}

export async function getCampaign(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  try {
    const response = await requestApi(`/campaigns/${id.toLowerCase()}`);
    return campaignDetail.parse(await response.json());
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
