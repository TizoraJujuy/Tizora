import { z } from "zod";

export const publicationStatus = z.enum(["DRAFT", "PENDING_REVIEW", "CHANGES_REQUESTED", "PUBLISHED"]);
export const publicationLabels = {
  DRAFT: "Borrador",
  PENDING_REVIEW: "En revisión",
  CHANGES_REQUESTED: "Cambios solicitados",
  PUBLISHED: "Publicada",
};

export const imageSlot = z.enum(["BANNER", "DESCRIPTION", "GALLERY", "CLOSING"]);
export const imageLabels = {
  BANNER: "Banner",
  DESCRIPTION: "Foto de la descripción",
  GALLERY: "Galería",
  CLOSING: "Foto de cierre",
};
const minor = z.string().regex(/^\d+$/);
export const storyImage = z.object({
  id: z.uuid(), slot: imageSlot, sortOrder: z.number(), altText: z.string(), caption: z.string().nullable(), url: z.string(),
});
export const storyResource = z.object({
  id: z.uuid(), name: z.string(), description: z.string().nullable(), quantity: z.number().int(),
  unitLabel: z.string(), unitCostMinor: minor, subtotalMinor: minor, sortOrder: z.number().int(),
});
export const storySummary = z.object({
  id: z.uuid(), title: z.string(), publicationStatus, goalMinor: minor,
});
export const storyDetail = storySummary.extend({
  templateKey: z.literal("STORY"), description: z.string().nullable(), summary: z.string().nullable(),
  expectedImpact: z.string().nullable(), closingMessage: z.string().nullable(), rowVersion: z.number().int(),
  reviewNote: z.string().nullable(), resources: z.array(storyResource), images: z.array(storyImage),
});
export type Story = z.infer<typeof storyDetail>;
export type StorySummary = z.infer<typeof storySummary>;
export type StoryImage = z.infer<typeof storyImage>;
export type StoryResource = z.infer<typeof storyResource>;
export type ImageSlot = z.infer<typeof imageSlot>;

export function publicStoryImageUrl(image: StoryImage) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api/v1";
  return new URL(image.url, base).toString();
}
