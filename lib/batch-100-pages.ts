import { buildBatchSeoRecords, CompactTopicSpec } from './batch-100-builder';
import { GUIDES_40 } from './batch-guides-40';
import { LOCALITIES_PART1 } from './batch-localities-part1';
import { SEGMENTS_20 } from './batch-segments-20';
import { SeoPageRecord } from './seo-types';

export const BASE_LIVE_INDEXABLE_SLUGS: Array<[string, { keyword: string; city: string }]> = [
  ['2-bhk-flats-dombivli-east', { keyword: '2 BHK Flats in Dombivli East', city: 'Dombivli' }],
  ['1-bhk-flats-thane-west', { keyword: '1 BHK Flats in Thane West', city: 'Thane' }],
  ['ready-to-move-flats-kharghar', { keyword: 'Ready to Move Flats in Kharghar', city: 'Navi Mumbai' }],
  ['3-bhk-flats-baner-pune', { keyword: '3 BHK Flats in Baner Pune', city: 'Pune' }],
  ['2-bhk-flats-mira-road-east', { keyword: '2 BHK Flats in Mira Road East', city: 'Mira-Bhayandar' }],
  ['na-plots-panvel-navi-mumbai', { keyword: 'NA Plots in Panvel Navi Mumbai', city: 'Panvel' }],
  ['maharera-registration-check-guide', { keyword: 'MahaRERA Registration Check', city: 'Maharashtra' }],
  ['stamp-duty-registration-mumbai-guide', { keyword: 'Stamp Duty in Mumbai Maharashtra', city: 'Mumbai' }],
  ['brickledger-dombivli-advisory-desk', { keyword: 'BrickLedger Dombivli Desk', city: 'Dombivli' }],
  ['brickledger-rera-title-audit', { keyword: 'BrickLedger RERA Title Audit', city: 'MMR & Pune' }],
];

export const ALL_BATCH_100_SPECS: CompactTopicSpec[] = [
  ...LOCALITIES_PART1,
  ...SEGMENTS_20,
  ...GUIDES_40,
];

const KNOWN_SLUG_MAP = new Map<string, { keyword: string; city: string }>([
  ...BASE_LIVE_INDEXABLE_SLUGS,
  ...ALL_BATCH_100_SPECS.map(
    (s): [string, { keyword: string; city: string }] => [
      s.slug,
      { keyword: s.primaryKeyword, city: s.city },
    ]
  ),
]);

export const BATCH_100_SEO_PAGES: SeoPageRecord[] = buildBatchSeoRecords(
  ALL_BATCH_100_SPECS,
  KNOWN_SLUG_MAP
);
