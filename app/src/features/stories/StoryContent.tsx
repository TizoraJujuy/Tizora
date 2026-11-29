import Image from "next/image";
import type { ReactNode } from "react";
import { Card } from "@/shared/components/ui/Card";
import { imageLabels, publicStoryImageUrl, type Story, type StoryImage } from "@/shared/lib/stories";
import { formatUsdMinor } from "@/shared/lib/usd";

export function StoryPhoto({ image, src }: { image: StoryImage; src: string }) {
  return (
    <figure className="space-y-1.5">
      <Image unoptimized src={src} width={960} height={540} alt={image.altText}
        className="h-auto max-h-96 w-full rounded-field object-contain" />
      {image.caption && <figcaption className="text-sm text-muted-foreground">{image.caption}</figcaption>}
    </figure>
  );
}

type Content = Pick<Story, "description" | "expectedImpact" | "closingMessage" | "resources" | "images" | "goalMinor">;

export function StoryContent({ story, photo = (image) => <StoryPhoto image={image} src={publicStoryImageUrl(image)} /> }:
  { story: Content; photo?: (image: StoryImage) => ReactNode }) {
  const description = story.images.find((image) => image.slot === "DESCRIPTION");
  const closing = story.images.find((image) => image.slot === "CLOSING");
  const gallery = story.images.filter((image) => image.slot === "GALLERY");

  return (
    <>
      {(story.description || description) && <Card title="Historia de la campaña" className="space-y-3">
        <p className="whitespace-pre-line">{story.description}</p>
        {description && photo(description)}
      </Card>}
      {story.resources.length > 0 && <Card title="Recursos y presupuesto" className="space-y-3">
        <ul className="divide-y divide-border">
          {story.resources.map((resource) => (
            <li key={resource.id} className="flex flex-wrap justify-between gap-2 py-3">
              <div>
                <p className="font-medium">{resource.name}</p>
                {resource.description && <p className="text-sm text-muted-foreground">{resource.description}</p>}
                <p className="text-sm text-muted-foreground">
                  {resource.quantity} × {resource.unitLabel} · {formatUsdMinor(resource.unitCostMinor)} por unidad
                </p>
              </div>
              <span className="font-semibold">{formatUsdMinor(resource.subtotalMinor)}</span>
            </li>
          ))}
        </ul>
        <p className="font-semibold">Presupuesto estimado · {formatUsdMinor(story.goalMinor)}</p>
      </Card>}
      {story.expectedImpact && <Card title="Impacto esperado"><p className="whitespace-pre-line">{story.expectedImpact}</p></Card>}
      {gallery.length > 0 && <Card title={imageLabels.GALLERY} className="grid gap-3 sm:grid-cols-2">
        {gallery.map((image) => <div key={image.id}>{photo(image)}</div>)}
      </Card>}
      {(story.closingMessage || closing) && <Card title="Mensaje de cierre" className="space-y-3">
        {story.closingMessage && <p className="whitespace-pre-line">{story.closingMessage}</p>}
        {closing && photo(closing)}
      </Card>}
    </>
  );
}
