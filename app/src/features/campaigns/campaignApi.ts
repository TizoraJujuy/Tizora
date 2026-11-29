import { z } from "zod";
import type { ApiRequest } from "@/shared/lib/api";
import { campaignDetail } from "@/shared/lib/campaigns";

export const schoolSummary = z.object({
  id: z.uuid(),
  name: z.string(),
  region: z.string(),
  verificationStatus: z.string(),
});

export type CampaignPayload = {
  title: string;
  description: string;
  goalMinor?: string;
};

export async function listSchools(request: ApiRequest, signal?: AbortSignal) {
  const response = await request("/schools", { signal });
  return z.array(schoolSummary).parse(await response.json());
}

export async function saveCampaign(request: ApiRequest, payload: CampaignPayload, id?: string) {
  const response = await request(id ? `/campaigns/${id}` : "/campaigns", {
    method: id ? "PATCH" : "POST",
    body: JSON.stringify(payload),
  });
  return campaignDetail.parse(await response.json());
}

export async function deleteCampaign(request: ApiRequest, id: string) {
  await request(`/campaigns/${id}`, { method: "DELETE" });
}
