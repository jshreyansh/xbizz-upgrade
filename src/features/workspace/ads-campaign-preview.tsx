"use client";

import { useSettingsStore } from "@/features/settings/settings-store";
import { useWorkspaceStore, type AdCampaignSnapshot } from "@/features/workspace/workspace-store";
import { useAdSubject } from "@/features/workspace/ad-subject";
import { AdsPreviewGallery, GalleryFilm, GalleryPager, type GalleryGroup } from "@/features/workspace/ads-preview-gallery";
import { SearchAdCard, SearchLines } from "@/features/workspace/search-ad-preview";
import { adClaims, brandAdFacts, closingLine, defaultNextStep, leadMessages } from "@/features/workspace/ad-options";
import {
  buildAdOutputs,
  buildAdStory,
  buildCarousel,
  buildDocumentAd,
  buildImageAd,
  conditionFor,
  majorStatement,
  buildSearchAd,
  searchCombination,
  HEADLINE_MAX,
  DESCRIPTION_MAX,
  type SearchAdPlan,
} from "@/features/workspace/ad-campaign";
import { CAROUSEL_TEMPLATES, DOCUMENT_TEMPLATES, IMAGE_TEMPLATES } from "@/features/workspace/ad-templates";
import {
  AdCard,
  AdDocPage,
  AdStill,
  AdVideoFrame,
  BANNER_SIZES,
  CARD_SIZE,
  DOC_SIZE,
  STILL_SIZE,
  Scaled,
  VIDEO_SIZE,
  type FrameEditing,
  type LogoCorner,
  type StillSize,
  type VideoShape,
} from "@/features/workspace/ad-frames";

/**
 * The campaign, rebuilt from what the plan settled, and every ad in it as
 * Preview and Publish shows them.
 *
 * Shared by the Ads editor and the clone's "Cloned from" pop-up, so the
 * gallery there is the same gallery, ad for ad.
 */
export function useAdCampaignBuild() {
  const audience = useWorkspaceStore((s) => s.audience);
  const adKind = useWorkspaceStore((s) => s.adKind);
  const adType = useWorkspaceStore((s) => s.adType);
  const adPlacements = useWorkspaceStore((s) => s.adPlacements);
  const adFormats = useWorkspaceStore((s) => s.adFormats);
  const adBanners = useWorkspaceStore((s) => s.adBanners);
  const adCampaign = useWorkspaceStore((s) => s.adCampaign);
  const { brandName, brandId, condition } = useAdSubject();
  const allClaims = adClaims(brandId);
  const who = audience === "HCP" ? "HCP" : "Patient";
  /* Opened without going through the plan (a reload, a dev shortcut): the plan's own defaults. */
  const campaign: AdCampaignSnapshot = adCampaign ?? {
    leadMessage: leadMessages(adType, brandName, allClaims, condition)[0] ?? brandName,
    claimIds: allClaims.slice(0, 2).map((c) => c.id),
    closing: closingLine(defaultNextStep(adKind, who), adType, brandName),
    keptIds: buildAdOutputs(adPlacements, adType, adFormats, adBanners).map((o) => o.id),
    look: { mode: "template" },
  };
  const claims = allClaims.filter((c) => campaign.claimIds.includes(c.id));
  const words = { brandId, brand: brandName, adType, claims, leadMessage: campaign.leadMessage, closing: campaign.closing, condition };
  const outputs = buildAdOutputs(adPlacements, adType, adFormats, adBanners).filter((o) => campaign.keptIds.includes(o.id));
  const story = buildAdStory(words);
  const imagePlan = buildImageAd(words);
  const cards = buildCarousel(words);
  const pages = buildDocumentAd({ ...words, condition: condition ?? conditionFor(brandId) });
  const safetyText = majorStatement(brandId, brandName);
  const number = claims.map((c) => c.text.match(/\d+%/)?.[0]).find(Boolean);
  const copy = { headline: imagePlan.headline, support: imagePlan.support, riskLine: imagePlan.riskLine, number, packshot: imagePlan.packshot };

  const kitColors = useSettingsStore((s) => s.brandKit.colors);
  const palette = adType === "unbranded" ? { primary: "#3f4a5a", callout: "#eef1f4" } : { primary: kitColors.primary, callout: kitColors.callout };

  const videoShapes = outputs.filter((o) => o.format === "video").map((o) => o.shape as VideoShape);
  const stillShapes = outputs.filter((o) => o.format === "image").map((o) => o.shape as StillSize);
  const hasBanners = outputs.some((o) => o.format === "banner");
  const imageSizes: StillSize[] = [...stillShapes, ...(hasBanners ? BANNER_SIZES : [])];
  const hasVideo = videoShapes.length > 0;
  const hasImage = imageSizes.length > 0;
  const hasCarousel = outputs.some((o) => o.format === "carousel");
  const hasSearch = outputs.some((o) => o.format === "text");
  const hasDocument = outputs.some((o) => o.format === "document");
  const searchBase = hasSearch ? buildSearchAd({ ...words, boxedWarning: brandAdFacts(brandId).boxedWarning }) : null;
  const sizeCount = videoShapes.length + stillShapes.length + (hasBanners ? BANNER_SIZES.length : 0) + (hasCarousel ? 1 : 0) + (hasDocument ? 1 : 0) + (hasSearch ? 1 : 0);
  const adCount = Number(hasVideo) + Number(hasImage) + Number(hasCarousel) + Number(hasDocument) + Number(hasSearch);

  const imageTemplate = IMAGE_TEMPLATES.find((t) => t.id === campaign.look.image);
  const carouselTemplate =
    CAROUSEL_TEMPLATES.find((t) => t.id === campaign.look.carousel) ??
    CAROUSEL_TEMPLATES.find((t) => t.layout === imageTemplate?.layout);
  const imageLayout = imageTemplate?.layout ?? "photo";
  const carouselLayout = carouselTemplate?.layout ?? "split";
  /* The document's own template; opened without one, the image ad's family. */
  const documentTemplate =
    DOCUMENT_TEMPLATES.find((t) => t.id === campaign.look.document) ??
    DOCUMENT_TEMPLATES.find((t) => t.layout === imageTemplate?.layout);
  const documentLayout = documentTemplate?.layout ?? "split";
  const lookNote =
    campaign.look.mode === "references" ? "Following your references" : campaign.look.mode === "fresh" ? "Designed by SwishX" : null;

  return { adType, brandName, brandId, condition, allClaims, who, campaign, claims, words, outputs, story, imagePlan, cards, pages, safetyText, number, copy, palette, videoShapes, stillShapes, hasBanners, imageSizes, hasVideo, hasImage, hasCarousel, hasSearch, hasDocument, searchBase, sizeCount, adCount, imageTemplate, carouselTemplate, imageLayout, carouselLayout, documentTemplate, documentLayout, lookNote };
}

/** "16:9, 1:1 and 9:16" */
export const sizeWords = (sizes: string[]) =>
  sizes.length <= 1 ? sizes.join("") : `${sizes.slice(0, -1).join(", ")} and ${sizes[sizes.length - 1]}`;

export type AdCampaignBuild = ReturnType<typeof useAdCampaignBuild>;

/** Every ad as a tile, and each one opened large. The editor passes its edits; elsewhere the ads show as made. */
export function buildAdsGallery(
  b: AdCampaignBuild,
  { still, logoCorner, searchPlan }: { still: (size?: string) => FrameEditing; logoCorner: Record<string, LogoCorner>; searchPlan: SearchAdPlan | null }
): GalleryGroup[] {
  const { adType, brandName, story, cards, pages, copy, palette, number, safetyText, outputs, videoShapes, imageSizes, hasVideo, hasImage, hasCarousel, hasDocument, imageLayout, carouselLayout, documentLayout } = b;
  const railThumbShape: VideoShape = videoShapes.includes("16:9") ? "16:9" : videoShapes[0] ?? "16:9";
  const filmLength = story.reduce((t, s) => t + s.duration, 0);
  return [
    ...(hasVideo
      ? [
          {
            title: `Video story · ${filmLength} sec`,
            items: [
              {
                key: "video",
                label: "Video Story",
                sub: `${story.length} scenes · ${sizeWords(videoShapes)}`,
                thumb: (
                  <Scaled w={VIDEO_SIZE[railThumbShape].w} h={VIDEO_SIZE[railThumbShape].h} width={railThumbShape === "16:9" ? 220 : 110}>
                    <AdVideoFrame scene={story[0]} shape={railThumbShape} brandName={brandName} adType={adType} logoCorner={logoCorner[railThumbShape]} prefix="gallery" edit={still(railThumbShape)} />
                  </Scaled>
                ),
                full: <GalleryFilm story={story} shapes={videoShapes} brandName={brandName} adType={adType} logoCorner={logoCorner} edit={(sz) => still(sz)} width={520} />,
              },
            ],
          },
        ]
      : []),
    ...(hasImage
      ? [
          {
            title: "Image Ad",
            items: imageSizes.map((size) => {
              const box = STILL_SIZE[size];
              const ratio = box.w / box.h;
              return {
                key: `image:${size}`,
                label: size,
                sub: BANNER_SIZES.includes(size) ? "Display banner" : outputs.find((o) => o.shape === size && o.format === "image")?.placements.map((p) => p.split(" · ")[1]).join(" · ") ?? "",
                thumb: (
                  <Scaled w={box.w} h={box.h} width={ratio > 2 ? Math.min(box.w * 0.5, 240) : Math.round(ratio * 130)}>
                    <AdStill size={size} layout={imageLayout} copy={copy} palette={palette} brandName={brandName} adType={adType} prefix={`gallery:${size}`} edit={still(size)} />
                  </Scaled>
                ),
                full: (
                  <div className="flex justify-center">
                    <div className="overflow-hidden rounded-chip shadow-float">
                      <Scaled w={box.w} h={box.h} width={ratio > 2 ? Math.min(box.w, 600) : Math.round(Math.min(440, 420 * ratio))}>
                        <AdStill size={size} layout={imageLayout} copy={copy} palette={palette} brandName={brandName} adType={adType} prefix={`gallery-full:${size}`} edit={still(size)} />
                      </Scaled>
                    </div>
                  </div>
                ),
              };
            }),
          },
        ]
      : []),
    ...(hasCarousel
      ? [
          {
            title: `Carousel · ${cards.length} cards`,
            items: [
              {
                key: "carousel",
                label: "Carousel",
                sub: `${cards.length} cards · 1:1`,
                thumb: (
                  <Scaled w={CARD_SIZE.w} h={CARD_SIZE.h} width={130}>
                    <AdCard card={cards[0]} index={0} layout={carouselLayout} palette={palette} brandName={brandName} adType={adType} riskLine={copy.riskLine} safetyText={safetyText} number={number} edit={still()} />
                  </Scaled>
                ),
                full: (
                  <GalleryPager
                    width={400}
                    label={(i) => `Card ${i + 1} · ${cards[i]?.role}`}
                    pages={cards.map((c, i) => (
                      <Scaled key={i} w={CARD_SIZE.w} h={CARD_SIZE.h} width={400}>
                        <AdCard card={c} index={i} layout={carouselLayout} palette={palette} brandName={brandName} adType={adType} riskLine={copy.riskLine} safetyText={safetyText} number={number} edit={still()} />
                      </Scaled>
                    ))}
                  />
                ),
              },
            ],
          },
        ]
      : []),
    ...(hasDocument
      ? [
          {
            title: `Document · ${pages.length} pages`,
            items: [
              {
                key: "document",
                label: "Document",
                sub: `${pages.length} pages · 4:5 PDF`,
                thumb: (
                  <Scaled w={DOC_SIZE.w} h={DOC_SIZE.h} width={110}>
                    <AdDocPage page={pages[0]} index={0} total={pages.length} layout={documentLayout} number={number} palette={palette} brandName={brandName} adType={adType} riskLine={copy.riskLine} edit={still()} />
                  </Scaled>
                ),
                full: (
                  <GalleryPager
                    width={340}
                    label={(i) => `Page ${i + 1} · ${pages[i]?.role}`}
                    pages={pages.map((pg, i) => (
                      <Scaled key={i} w={DOC_SIZE.w} h={DOC_SIZE.h} width={340}>
                        <AdDocPage page={pg} index={i} total={pages.length} layout={documentLayout} number={number} palette={palette} brandName={brandName} adType={adType} riskLine={copy.riskLine} edit={still()} />
                      </Scaled>
                    ))}
                  />
                ),
              },
            ],
          },
        ]
      : []),
    ...(searchPlan
      ? [
          {
            title: "Search Ad · Google",
            items: [
              {
                key: "search",
                label: "Search Ad",
                sub: `${searchPlan.headlines.length} headlines · ${searchPlan.descriptions.length} descriptions`,
                thumb: (
                  <span className="block w-[300px] p-2">
                    <SearchAdCard plan={searchPlan} combo={searchCombination(searchPlan, 0)} />
                  </span>
                ),
                full: (
                  <div className="mx-auto max-w-[620px] space-y-4">
                    <SearchAdCard plan={searchPlan} combo={searchCombination(searchPlan, 0)} />
                    <SearchLines title="Headlines" lines={searchPlan.headlines} max={HEADLINE_MAX} limit={15} idPrefix="gallery.h" />
                    <SearchLines title="Descriptions" lines={searchPlan.descriptions} max={DESCRIPTION_MAX} limit={4} idPrefix="gallery.d" />
                  </div>
                ),
              },
            ],
          },
        ]
      : []),
  ];
}

const AS_MADE: FrameEditing = { styleOf: () => undefined, textOf: (_id, fallback) => fallback };

/** The campaign's ads, as made, outside the editor. */
export function AdCampaignGallery() {
  const b = useAdCampaignBuild();
  return <AdsPreviewGallery groups={buildAdsGallery(b, { still: () => AS_MADE, logoCorner: {}, searchPlan: b.searchBase })} />;
}
