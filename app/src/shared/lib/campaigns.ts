import { z } from "zod";

const campaignSummary = z.object({
  id: z.uuid(),
  title: z.string(),
  school: z.object({ id: z.uuid(), name: z.string(), region: z.string() }),
  goalMinor: z.string().regex(/^[1-9][0-9]*$/),
  creditedMinor: z.string().regex(/^[0-9]+$/),
  currency: z.literal("USD"),
  status: z.enum(["OPEN", "FUNDED", "PURCHASED", "DELIVERED", "REPORTED"]),
  demo: z.boolean(),
});

const campaignDetail = campaignSummary.extend({
  description: z.string(),
  timeline: z.array(z.object({
    type: z.enum(["OPENED", "FUNDED", "PURCHASED", "DELIVERED", "REPORTED"]),
    at: z.iso.datetime(),
  })),
});

export type CampaignSummary = z.infer<typeof campaignSummary>;

export const campaignStatusLabels = {
  OPEN: "Campaña abierta",
  FUNDED: "Meta alcanzada",
  PURCHASED: "Compra registrada",
  DELIVERED: "Entrega confirmada",
  REPORTED: "Rendición publicada",
} satisfies Record<CampaignSummary["status"], string>;

async function fetchCampaigns(path: string) {
  const baseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api/v1").replace(/\/+$/, "");
  return fetch(`${baseUrl}/campaigns${path}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
}

export async function listCampaigns() {
  const response = await fetchCampaigns("");
  if (!response.ok) throw new Error(`Campaign API returned ${response.status}`);
  return z.array(campaignSummary).parse(await response.json());
}

export async function getCampaign(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const response = await fetchCampaigns(`/${id.toLowerCase()}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Campaign API returned ${response.status}`);
  return campaignDetail.parse(await response.json());
}
