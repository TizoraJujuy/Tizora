import { z } from "zod";

const metadata = z.object({
  campaignId: z.uuid(),
  version: z.number().int().min(1).max(0xffffffff),
  hashHex: z.string().regex(/^[a-f0-9]{64}$/),
  cluster: z.literal("devnet"),
  createdAt: z.iso.datetime(),
});

export const publishedReport = metadata.extend({
  status: z.literal("PUBLISHED"),
  pda: z.string(),
  signature: z.string(),
  programId: z.string(),
});

export const reportMetadata = z.discriminatedUnion("status", [
  publishedReport,
  metadata.extend({
    status: z.literal("PENDING_CHAIN"),
    pda: z.string().nullable(),
    signature: z.string().nullable(),
    programId: z.string().nullable(),
  }),
]);

export type ReportMetadata = z.infer<typeof reportMetadata>;
