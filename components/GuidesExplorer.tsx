'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { SearchIntent, SeoPageRecord } from '@/lib/seo-types';

interface GuidesExplorerProps {
  pages: SeoPageRecord[];
}

export default function GuidesExplorer({ pages }: GuidesExplorerProps) {
  const [intentFilter, setIntentFilter] = useState<'all' | SearchIntent>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const cities = useMemo(() => {
    const set = new Set(pages.map((p) => p.city));
    return ['all', ...Array.from(set).sort()];
  }, [pages]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pages.filter((page) => {
      if (intentFilter !== 'all' && page.intent !== intentFilter) return false;
      if (cityFilter !== 'all' && page.city !== cityFilter) return false;
      if (!q) return true;
      return (
        page.h1.toLowerCase().includes(q) ||
        page.primaryKeyword.toLowerCase().includes(q) ||
        page.city.toLowerCase().includes(q) ||
        page.slug.toLowerCase().includes(q) ||
        page.relatedKeywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [pages, intentFilter, cityFilter, query]);

  return (
    <div className="space-y-8">
      {/* Interactive Filter Toolbar */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              ['all', 'All Guides'],
              ['locality', 'Locality Buying'],
              ['navigational', 'BrickLedger Desks'],
              ['informational', 'Legal & RERA'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setIntentFilter(val)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                intentFilter === val
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            aria-label="Filter by City"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All Cities & Regions' : c}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search locality, RERA, or keyword..."
              className="w-full sm:w-64 rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Results Count */}
      <p className="text-xs font-medium text-slate-500 tabular-nums">
        Showing {filtered.length} of {pages.length} live indexable guides
      </p>

      {/* Guide Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900">No guides match your current filter</p>
          <p className="text-xs text-slate-500">
            Clear the search query or switch back to All Cities & Regions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((page) => (
            <article
              key={page.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
            >
              <Link href={`/${page.slug}`} className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                <Image
                  src={page.heroImage}
                  alt={page.heroImageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  referrerPolicy="no-referrer"
                />
              </Link>

              <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                <div className="space-y-2">
                  {/* Zero-pill unboxed metadata */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
                    <span>{page.city}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{page.intent}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(page.updatedAt).toLocaleDateString('en-IN', {
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold tracking-tight text-slate-900 group-hover:text-teal-700 transition-colors">
                    <Link href={`/${page.slug}`}>{page.h1}</Link>
                  </h2>

                  <p className="text-sm leading-relaxed text-slate-600 line-clamp-3">
                    {page.directAnswer}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs font-mono text-slate-500 truncate max-w-[190px]">
                    /{page.slug}
                  </span>
                  <Link
                    href={`/${page.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
                  >
                    <span>Read Guide</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
