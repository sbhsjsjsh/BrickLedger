import {
  InternalLinkRef,
  PageFaq,
  PriceBandRow,
  ProjectHighlight,
  SearchIntent,
  SeoPageRecord,
} from './seo-types';

export interface CompactTopicSpec {
  slug: string;
  city: string;
  intent: SearchIntent;
  primaryKeyword: string;
  relatedKeywords: [string, string, string, string];
  titleHook: string;
  descSummary: string;
  descCta: string;
  h1: string;
  directAnswer: string;
  heroImage: string;
  heroImageAlt: string;
  priceIntro: string;
  priceBands: PriceBandRow[];
  projectsIntro: string;
  topProjects: ProjectHighlight[];
  connectivityIntro: string;
  connectivityPoints: string[];
  amenitiesIntro: string;
  amenitiesList: string[];
  reraSummary: string;
  reraChecklist: string[];
  faqs: PageFaq[];
  relatedSlugs: [string, string, string];
  ctaHeadline: string;
  ctaCopy: string;
}

const BRAND = 'BrickLedger';

export function formatMetaTitle50to60(primaryKeyword: string, titleHook: string): string {
  const suffix = ` | ${BRAND}`; // 14 chars -> target prefix 36..46 chars
  const candidates = [
    `${primaryKeyword}: ${titleHook}`,
    `${primaryKeyword} ${titleHook}`,
    primaryKeyword,
  ];

  for (const cand of candidates) {
    const clean = cand.trim();
    if (clean.length >= 36 && clean.length <= 46) {
      return `${clean}${suffix}`;
    }
  }

  let base = candidates[0].trim();
  if (base.length > 46) {
    // Trim cleanly at word boundary without breaking primaryKeyword if possible
    const words = base.split(/\s+/);
    while (words.join(' ').length > 46 && words.length > 2) {
      words.pop();
    }
    base = words.join(' ').replace(/[:,\-–&]+$/, '').trim();
    if (base.length > 46) {
      base = base.slice(0, 46).trim();
    }
  }

  const pads = ['Guide', 'Rates', '2026', 'Prices', 'Checklist', 'Review'];
  let idx = 0;
  while (base.length < 36 && idx < pads.length) {
    const pad = pads[idx++];
    if (!base.toLowerCase().includes(pad.toLowerCase()) && base.length + pad.length + 1 <= 46) {
      base = `${base} ${pad}`;
    }
  }

  return `${base}${suffix}`;
}

export function formatMetaDesc140to160(
  primaryKeyword: string,
  descSummary: string,
  descCta: string
): string {
  const cleanSummary = descSummary.trim().replace(/\.+$/, '');
  const cleanCta = descCta.trim().replace(/\.+$/, '');
  let full = `${cleanSummary}. ${cleanCta}.`;

  if (!full.toLowerCase().includes(primaryKeyword.toLowerCase())) {
    full = `${primaryKeyword}: ${full}`;
  }

  if (full.length > 160) {
    const maxBody = 160 - cleanCta.length - 2;
    const trimmedSummary =
      cleanSummary.length > maxBody
        ? `${cleanSummary.slice(0, Math.max(40, maxBody - 3)).replace(/\s+\S*$/, '')}`
        : cleanSummary;
    full = `${trimmedSummary}. ${cleanCta}.`;
    if (full.length > 160) {
      full = `${full.slice(0, 157).replace(/\s+\S*$/, '')}...`;
    }
  }

  while (full.length < 140) {
    const extra = ' Compare verified options with BrickLedger.';
    if (full.length + extra.length <= 160) {
      full = `${full}${extra}`;
    } else {
      full = `${full} Book a free BrickLedger site visit today.`.slice(0, 160);
      break;
    }
  }

  return full;
}

export function buildBatchSeoRecords(
  specs: CompactTopicSpec[],
  allKnownSlugs: Map<string, { keyword: string; city: string }>,
  idPrefix = 'page-batch'
): SeoPageRecord[] {
  return specs.map((spec, index) => {
    const dayOffset = (index % 25) + 1;
    const isoDate = `2026-12-${String(Math.min(18, Math.max(1, (index % 17) + 1))).padStart(
      2,
      '0'
    )}T${String(8 + (index % 11)).padStart(2, '0')}:${String((index * 7) % 60).padStart(
      2,
      '0'
    )}:00.000Z`;
    const createdIso = `2026-11-${String(dayOffset).padStart(2, '0')}T09:00:00.000Z`;

    const internalLinks: InternalLinkRef[] = spec.relatedSlugs
      .filter((s) => s !== spec.slug && allKnownSlugs.has(s))
      .map((targetSlug) => {
        const meta = allKnownSlugs.get(targetSlug)!;
        return {
          slug: targetSlug,
          anchorText: `${meta.keyword} guide`,
          context: `Explore verified ${meta.city} insights, pricing benchmarks, and checklists.`,
        };
      });

    return {
      id: `${idPrefix}-${String(index + 1).padStart(3, '0')}-${spec.slug.slice(0, 28)}`,
      pageName: spec.h1,
      slug: spec.slug,
      city: spec.city,
      intent: spec.intent,
      primaryKeyword: spec.primaryKeyword,
      relatedKeywords: spec.relatedKeywords,
      metaTitle: formatMetaTitle50to60(spec.primaryKeyword, spec.titleHook),
      metaDescription: formatMetaDesc140to160(
        spec.primaryKeyword,
        spec.descSummary,
        spec.descCta
      ),
      h1: spec.h1,
      directAnswer: spec.directAnswer,
      heroImage: spec.heroImage,
      heroImageAlt: spec.heroImageAlt,
      priceIntro: spec.priceIntro,
      priceBands: spec.priceBands,
      projectsIntro: spec.projectsIntro,
      topProjects: spec.topProjects,
      connectivityIntro: spec.connectivityIntro,
      connectivityPoints: spec.connectivityPoints,
      amenitiesIntro: spec.amenitiesIntro,
      amenitiesList: spec.amenitiesList,
      reraSummary: spec.reraSummary,
      reraChecklist: spec.reraChecklist,
      faqs: spec.faqs,
      internalLinks,
      ctaHeadline: spec.ctaHeadline,
      ctaCopy: spec.ctaCopy,
      status: 'live',
      indexing: 'index',
      updatedAt: isoDate,
      createdAt: createdIso,
    };
  });
}
