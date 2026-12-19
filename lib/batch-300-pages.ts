import { buildBatchSeoRecords, CompactTopicSpec } from './batch-100-builder';
import { ALL_BATCH_100_SPECS, BASE_LIVE_INDEXABLE_SLUGS } from './batch-100-pages';
import { ALL_BATCH2_100_SPECS } from './batch-200-pages';
import { B3_GUIDES_30 } from './batch3-guides-30';
import { B3_LOCALITIES_40 } from './batch3-localities-40';
import { B3_SEGMENTS_30 } from './batch3-segments-30';
import { SeoPageRecord } from './seo-types';

export const ALL_BATCH3_100_SPECS: CompactTopicSpec[] = [
  ...B3_LOCALITIES_40,
  ...B3_SEGMENTS_30,
  ...B3_GUIDES_30,
];

const ALL_KNOWN_LIVE_SLUGS = new Map<string, { keyword: string; city: string }>([
  ...BASE_LIVE_INDEXABLE_SLUGS,
  ...ALL_BATCH_100_SPECS.map(
    (s): [string, { keyword: string; city: string }] => [
      s.slug,
      { keyword: s.primaryKeyword, city: s.city },
    ]
  ),
  ...ALL_BATCH2_100_SPECS.map(
    (s): [string, { keyword: string; city: string }] => [
      s.slug,
      { keyword: s.primaryKeyword, city: s.city },
    ]
  ),
  ...ALL_BATCH3_100_SPECS.map(
    (s): [string, { keyword: string; city: string }] => [
      s.slug,
      { keyword: s.primaryKeyword, city: s.city },
    ]
  ),
]);

export const BATCH3_100_SEO_PAGES: SeoPageRecord[] = buildBatchSeoRecords(
  ALL_BATCH3_100_SPECS,
  ALL_KNOWN_LIVE_SLUGS,
  'page-b3'
);
