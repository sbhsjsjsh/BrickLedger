'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Eye,
  FilePlus2,
  Globe,
  Layers,
  Lock,
  LogOut,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  EnquiryRecord,
  IndexingStatus,
  PageStatus,
  SearchIntent,
  SeoPageRecord,
  SiteConfig,
} from '@/lib/seo-types';

interface DashboardPayload {
  activeDomain: string;
  config: SiteConfig;
  stats: {
    totalPages: number;
    livePages: number;
    draftPages: number;
    indexablePages: number;
    noindexPages: number;
    totalEnquiries: number;
  };
  pages: SeoPageRecord[];
  enquiries: EnquiryRecord[];
}

type AdminTab = 'pages' | 'editor' | 'bulk' | 'enquiries' | 'settings';

export default function AdminDashboardClient() {
  const [token, setToken] = useState<string>('');
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [bannerMessage, setBannerMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('pages');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PageStatus>('all');
  const [indexingFilter, setIndexingFilter] = useState<'all' | IndexingStatus>('all');
  const [inspectingPage, setInspectingPage] = useState<SeoPageRecord | null>(null);

  // Single Page Editor State
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [pageName, setPageName] = useState('');
  const [slug, setSlug] = useState('');
  const [city, setCity] = useState('Dombivli');
  const [intent, setIntent] = useState<SearchIntent>('locality');
  const [primaryKeyword, setPrimaryKeyword] = useState('');
  const [relatedKeywordsInput, setRelatedKeywordsInput] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [h1, setH1] = useState('');
  const [directAnswer, setDirectAnswer] = useState('');
  const [pageStatus, setPageStatus] = useState<PageStatus>('live');
  const [pageIndexing, setPageIndexing] = useState<IndexingStatus>('index');
  const [savingPage, setSavingPage] = useState(false);

  // Bulk Generator State
  const [bulkInput, setBulkInput] = useState('');
  const [bulkStatus, setBulkStatus] = useState<PageStatus>('live');
  const [bulkRunning, setBulkRunning] = useState(false);

  // Domain Settings State
  const [customDomain, setCustomDomain] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/auth', { cache: 'no-store' })
      .then((res) => res.json())
      .then((json: { needsSetup: boolean; envConfigured: boolean }) => {
        if (cancelled) return;
        setNeedsSetup(Boolean(json.needsSetup));
        setEnvConfigured(Boolean(json.envConfigured));
      })
      .catch(() => {
        if (!cancelled) {
          setAuthError('Unable to reach authentication server.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingAuth(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loadDashboard = useCallback(async (authToken: string) => {
    setLoadingData(true);
    setErrorMessage('');
    try {
      const res = await fetch('/api/admin/pages', {
        headers: { Authorization: `Bearer ${authToken}` },
        cache: 'no-store',
      });
      if (res.status === 401) {
        setToken('');
        return;
      }
      const payload = (await res.json()) as DashboardPayload;
      setData(payload);
      setCustomDomain(payload.config.customDomain || '');
      setContactPhone(payload.config.contactPhone || '');
      setContactEmail(payload.config.contactEmail || '');
    } catch {
      setErrorMessage('Failed to load SEO dashboard data.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: needsSetup ? 'setup' : 'login',
          password,
          ...(needsSetup ? { confirmPassword } : {}),
        }),
      });
      const json = (await res.json()) as { token?: string; error?: string; needsSetup?: boolean };
      if (!res.ok || !json.token) {
        setAuthError(json.error || 'Authentication failed.');
        if (json.needsSetup) setNeedsSetup(true);
      } else {
        setNeedsSetup(false);
        setPassword('');
        setConfirmPassword('');
        setToken(json.token);
        await loadDashboard(json.token);
      }
    } catch {
      setAuthError('Network error during authentication.');
    } finally {
      setAuthLoading(false);
    }
  }

  function resetEditor() {
    setEditingId(undefined);
    setPageName('');
    setSlug('');
    setCity('Dombivli');
    setIntent('locality');
    setPrimaryKeyword('');
    setRelatedKeywordsInput('');
    setMetaTitle('');
    setMetaDescription('');
    setH1('');
    setDirectAnswer('');
    setPageStatus('live');
    setPageIndexing('index');
  }

  function startEditPage(p: SeoPageRecord) {
    setEditingId(p.id);
    setPageName(p.pageName);
    setSlug(p.slug);
    setCity(p.city);
    setIntent(p.intent);
    setPrimaryKeyword(p.primaryKeyword);
    setRelatedKeywordsInput(p.relatedKeywords.join(', '));
    setMetaTitle(p.metaTitle);
    setMetaDescription(p.metaDescription);
    setH1(p.h1);
    setDirectAnswer(p.directAnswer);
    setPageStatus(p.status);
    setPageIndexing(p.indexing);
    setActiveTab('editor');
  }

  async function handleSavePage(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSavingPage(true);
    setErrorMessage('');
    setBannerMessage('');

    try {
      const related = relatedKeywordsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/admin/pages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: editingId,
          pageName: pageName || h1 || primaryKeyword,
          slug,
          city,
          intent,
          primaryKeyword,
          relatedKeywords: related,
          metaTitle,
          metaDescription,
          h1: h1 || primaryKeyword,
          directAnswer,
          status: pageStatus,
          indexing: pageIndexing,
        }),
      });
      const json = (await res.json()) as { page?: SeoPageRecord; error?: string };
      if (!res.ok || !json.page) {
        setErrorMessage(json.error || 'Could not save SEO page.');
      } else {
        setBannerMessage(
          `Saved "/${json.page.slug}" (${json.page.status}, ${json.page.indexing}). Sitemap synchronized.`
        );
        resetEditor();
        setActiveTab('pages');
        await loadDashboard(token);
      }
    } catch {
      setErrorMessage('Network error saving page.');
    } finally {
      setSavingPage(false);
    }
  }

  async function handleQuickToggle(
    page: SeoPageRecord,
    patch: { status?: PageStatus; indexing?: IndexingStatus }
  ) {
    if (!token) return;
    setErrorMessage('');
    setBannerMessage('');
    try {
      const res = await fetch('/api/admin/pages', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id: page.id, ...patch }),
      });
      const json = (await res.json()) as { page?: SeoPageRecord; error?: string };
      if (!res.ok || !json.page) {
        setErrorMessage(json.error || 'Failed to update page status.');
      } else {
        setBannerMessage(
          `Updated "/${json.page.slug}" -> ${json.page.status} / ${json.page.indexing}. Sitemap refreshed.`
        );
        await loadDashboard(token);
      }
    } catch {
      setErrorMessage('Network error updating status.');
    }
  }

  async function handleDeletePage(page: SeoPageRecord) {
    if (!token) return;
    setErrorMessage('');
    setBannerMessage('');
    try {
      const res = await fetch(`/api/admin/pages?id=${encodeURIComponent(page.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        setErrorMessage(json.error || 'Failed to delete page.');
      } else {
        setBannerMessage(`Deleted "/${page.slug}" and removed it from sitemap.xml.`);
        await loadDashboard(token);
      }
    } catch {
      setErrorMessage('Network error deleting page.');
    }
  }

  async function handleBulkGenerate(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setBulkRunning(true);
    setErrorMessage('');
    setBannerMessage('');

    try {
      const lines = bulkInput
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const items = lines.map((line) => {
        const [kw, cityPart, intentPart] = line.split('|').map((s) => s.trim());
        const validIntent: SearchIntent | undefined =
          intentPart === 'locality' || intentPart === 'navigational' || intentPart === 'informational'
            ? intentPart
            : undefined;
        return {
          keyword: kw,
          ...(cityPart ? { city: cityPart } : {}),
          ...(validIntent ? { intent: validIntent } : {}),
          status: bulkStatus,
        };
      });

      const res = await fetch('/api/admin/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items }),
      });
      const json = (await res.json()) as {
        createdCount?: number;
        skippedCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(json.error || 'Bulk generation failed.');
      } else {
        setBannerMessage(
          `Published ${json.createdCount ?? 0} unique SEO pages (${json.skippedCount ?? 0} skipped as duplicates). Sitemap updated.`
        );
        setBulkInput('');
        setActiveTab('pages');
        await loadDashboard(token);
      }
    } catch {
      setErrorMessage('Network error during bulk generation.');
    } finally {
      setBulkRunning(false);
    }
  }

  async function handleSaveConfig(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSavingConfig(true);
    setErrorMessage('');
    setBannerMessage('');
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customDomain,
          contactPhone,
          contactEmail,
        }),
      });
      const json = (await res.json()) as { activeDomain?: string; error?: string };
      if (!res.ok) {
        setErrorMessage(json.error || 'Failed to update domain settings.');
      } else {
        setBannerMessage(
          `Domain configuration saved. Active canonical origin: ${json.activeDomain}`
        );
        await loadDashboard(token);
      }
    } catch {
      setErrorMessage('Network error saving settings.');
    } finally {
      setSavingConfig(false);
    }
  }

  const filteredPages = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.pages.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (indexingFilter !== 'all' && p.indexing !== indexingFilter) return false;
      if (!q) return true;
      return (
        p.pageName.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.primaryKeyword.toLowerCase().includes(q) ||
        p.metaTitle.toLowerCase().includes(q)
      );
    });
  }, [data, searchQuery, statusFilter, indexingFilter]);

  // Auth Screen
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <Link href="/" className="text-base font-bold tracking-tight text-slate-900">
              BrickLedger
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Lock className="h-3.5 w-3.5 text-teal-700" />
              <span>Private Admin</span>
            </span>
          </div>

          {checkingAuth ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Verifying server authentication state...
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {needsSetup ? 'Initialize Admin Passcode' : 'Sign In to SEO Admin'}
                </h1>
                <p className="text-xs leading-relaxed text-slate-600">
                  {needsSetup
                    ? 'Set your private admin passcode for this environment. It is hashed with scrypt on the server and never stored in plain text.'
                    : envConfigured
                      ? 'Enter the server-configured admin passcode to manage pages, sitemap indexing, and domain settings.'
                      : 'Enter your private admin passcode to manage pages, sitemap indexing, and enquiries.'}
                </p>
              </div>

              <div>
                <label htmlFor="admin-pass" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Admin Passcode
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  required
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin passcode"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              {needsSetup && (
                <div>
                  <label
                    htmlFor="admin-pass-confirm"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Confirm Admin Passcode
                  </label>
                  <input
                    id="admin-pass-confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter admin passcode"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              )}

              {authError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors"
              >
                {authLoading
                  ? 'Verifying...'
                  : needsSetup
                    ? 'Save Passcode & Open Console'
                    : 'Unlock SEO Console'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Authenticated Dashboard
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 text-sm">
            <Link href="/" className="font-bold tracking-tight text-slate-900">
              BrickLedger
            </Link>
            <span className="text-slate-300">/</span>
            <span className="font-medium text-slate-600">SEO Admin Console</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/sitemap.xml"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span>sitemap.xml</span>
            </Link>
            <Link
              href="/robots.txt"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span>robots.txt</span>
            </Link>
            <button
              type="button"
              onClick={() => loadDashboard(token)}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setToken('');
                setData(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        {/* Domain Info & Feedback Banners */}
        {data && (
          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Globe className="h-4 w-4 text-teal-700 shrink-0" />
              <span>Active Canonical Domain:</span>
              <span className="font-mono font-semibold text-slate-900">{data.activeDomain}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 text-left sm:text-right"
            >
              Configure Custom Domain
            </button>
          </div>
        )}

        {bannerMessage && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />
              <span>{bannerMessage}</span>
            </div>
            <button type="button" onClick={() => setBannerMessage('')} aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
            <span>{errorMessage}</span>
            <button type="button" onClick={() => setErrorMessage('')} aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* KPI Metrics Strip */}
        {data && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ['Total Pages', data.stats.totalPages],
              ['Live Pages', data.stats.livePages],
              ['Draft Pages', data.stats.draftPages],
              ['Indexable', data.stats.indexablePages],
              ['Noindex', data.stats.noindexPages],
              ['Enquiries', data.stats.totalEnquiries],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {val}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 w-fit">
          {(
            [
              ['pages', 'All Pages Table', Layers],
              ['editor', editingId ? 'Edit Page' : 'New SEO Page', FilePlus2],
              ['bulk', 'Bulk Publish (100+ Slugs)', Globe],
              ['enquiries', 'Site Visit Enquiries', Eye],
              ['settings', 'Domain & Contact', Globe],
            ] as const
          ).map(([tabKey, label, Icon]) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => {
                if (tabKey === 'editor' && activeTab !== 'editor' && !editingId) {
                  resetEditor();
                }
                setActiveTab(tabKey);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tabKey
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: Pages Table */}
        {activeTab === 'pages' && data && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by page, slug, or keyword..."
                  className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by Live or Draft status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | PageStatus)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                  <option value="all">All Status</option>
                  <option value="live">Live Only</option>
                  <option value="draft">Draft Only</option>
                </select>
                <select
                  aria-label="Filter by Indexing status"
                  value={indexingFilter}
                  onChange={(e) => setIndexingFilter(e.target.value as 'all' | IndexingStatus)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                  <option value="all">All Indexing</option>
                  <option value="index">Indexable</option>
                  <option value="noindex">Noindex</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    resetEditor();
                    setActiveTab('editor');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  <span>Add Page</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Page Name &amp; Slug</th>
                    <th className="px-4 py-3">Primary &amp; Related Keywords</th>
                    <th className="px-4 py-3">Meta Title &amp; Description</th>
                    <th className="px-4 py-3">Indexing</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPages.map((p) => (
                    <tr key={p.id} className="align-top hover:bg-slate-50/70">
                      <td className="px-4 py-3 min-w-[200px]">
                        <p className="font-semibold text-slate-900">{p.pageName}</p>
                        {p.status === 'live' ? (
                          <Link
                            href={`/${p.slug}`}
                            className="mt-0.5 inline-block font-mono text-[11px] text-teal-700 hover:underline"
                          >
                            /{p.slug}
                          </Link>
                        ) : (
                          <span className="mt-0.5 inline-block font-mono text-[11px] text-slate-400">
                            /{p.slug}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 min-w-[210px]">
                        <p className="font-medium text-slate-900">{p.primaryKeyword}</p>
                        <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                          {p.relatedKeywords.join(' · ')}
                        </p>
                      </td>

                      <td className="px-4 py-3 min-w-[260px] max-w-xs">
                        <p className="font-medium text-slate-900">
                          {p.metaTitle}{' '}
                          <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                            ({p.metaTitle.length}c)
                          </span>
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600 line-clamp-2">
                          {p.metaDescription}{' '}
                          <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                            ({p.metaDescription.length}c)
                          </span>
                        </p>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickToggle(p, {
                              indexing: p.indexing === 'index' ? 'noindex' : 'index',
                            })
                          }
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            p.indexing === 'index'
                              ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                              : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          {p.indexing}
                        </button>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickToggle(p, {
                              status: p.status === 'live' ? 'draft' : 'live',
                            })
                          }
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            p.status === 'live'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {p.status}
                        </button>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectingPage(p)}
                            title="View Full Content"
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditPage(p)}
                            title="Edit Page"
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePage(p)}
                            title="Delete Page"
                            className="rounded-md border border-slate-200 p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Single SEO Page Editor */}
        {activeTab === 'editor' && (
          <form
            onSubmit={handleSavePage}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? `Edit SEO Page: /${slug}` : 'Publish New Keyword Page'}
                </h2>
                <p className="text-xs text-slate-500">
                  Enforces unique metadata ending in | BrickLedger and automatically updates
                  sitemap.xml when published live &amp; indexable.
                </p>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetEditor}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Primary Keyword *
                </label>
                <input
                  type="text"
                  required
                  value={primaryKeyword}
                  onChange={(e) => setPrimaryKeyword(e.target.value)}
                  placeholder="e.g. 2 BHK Flats in Kalyan West"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Short Lowercase Slug *
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. 2-bhk-flats-kalyan-west"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Page Name / H1 Heading *
                </label>
                <input
                  type="text"
                  required
                  value={h1}
                  onChange={(e) => {
                    setH1(e.target.value);
                    if (!editingId) setPageName(e.target.value);
                  }}
                  placeholder="e.g. 2 BHK Flats in Kalyan West"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  City / Micro-Region
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Kalyan"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Search Intent
                </label>
                <select
                  value={intent}
                  onChange={(e) => setIntent(e.target.value as SearchIntent)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="locality">Locality Buying</option>
                  <option value="navigational">Navigational Brand Desk</option>
                  <option value="informational">Informational / Legal Guide</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Publish Status
                  </label>
                  <select
                    value={pageStatus}
                    onChange={(e) => setPageStatus(e.target.value as PageStatus)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="live">Live</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Robots Indexing
                  </label>
                  <select
                    value={pageIndexing}
                    onChange={(e) => setPageIndexing(e.target.value as IndexingStatus)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="index">index</option>
                    <option value="noindex">noindex</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  3–5 Related Keywords (comma separated)
                </label>
                <input
                  type="text"
                  value={relatedKeywordsInput}
                  onChange={(e) => setRelatedKeywordsInput(e.target.value)}
                  placeholder="2 BHK price Kalyan West, Khadakpada 2 BHK flats, Kalyan station property"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">
                    Meta Title (50–60 chars, ends with | BrickLedger)
                  </label>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {metaTitle.length} chars
                  </span>
                </div>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="2 BHK Flats in Kalyan West: Price Guide | BrickLedger"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">
                    Meta Description (140–160 chars, includes primary keyword + CTA)
                  </label>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {metaDescription.length} chars
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Compare 2 BHK flats in Kalyan West with verified Khadakpada rates, RERA IDs, and station access. Book a free site visit today."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Direct Answer Opening (First 2–3 lines immediately answering buyer intent)
                </label>
                <textarea
                  rows={3}
                  value={directAnswer}
                  onChange={(e) => setDirectAnswer(e.target.value)}
                  placeholder="Leave blank to auto-generate structured local overview, or enter custom 2–3 line direct answer."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={savingPage}
                className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {savingPage
                  ? 'Saving & Syncing Sitemap...'
                  : editingId
                    ? 'Update Page & Sync Sitemap'
                    : 'Publish Page & Update Sitemap'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: Bulk Publish 100+ Slugs */}
        {activeTab === 'bulk' && (
          <form
            onSubmit={handleBulkGenerate}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Bulk Unique Slug Publisher (Up to 150 Pages per Batch)
              </h2>
              <p className="text-xs text-slate-600">
                Enter one target keyword per line (optionally{' '}
                <span className="font-mono">keyword | city | locality/navigational/informational</span>
                ). Every generated page receives a unique slug, unique metadata, local price
                table, RERA checklist, FAQs, internal links, and automatic sitemap sync.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Keywords List (1 per line)
              </label>
              <textarea
                rows={10}
                required
                value={bulkInput}
                onChange={(e) => setBulkInput(e.target.value)}
                placeholder={`2 BHK Flats in Kalyan West | Kalyan | locality\n1 BHK Flats in Vashi Navi Mumbai | Navi Mumbai | locality\nBrickLedger Thane Property Desk | Thane | navigational`}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-xs font-mono"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-700">Initial Status:</label>
                <select
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as PageStatus)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                >
                  <option value="live">Publish Live &amp; Index</option>
                  <option value="draft">Save as Draft</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={bulkRunning}
                className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {bulkRunning ? 'Generating Pages...' : 'Generate Unique Pages & Update Sitemap'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 4: Enquiries */}
        {activeTab === 'enquiries' && data && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {data.enquiries.length === 0 ? (
              <div className="p-10 text-center space-y-1">
                <p className="text-sm font-semibold text-slate-900">No enquiries recorded yet</p>
                <p className="text-xs text-slate-500">
                  Site-visit bookings submitted on public guide pages appear here automatically.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Buyer</th>
                    <th className="px-4 py-3">Phone &amp; Email</th>
                    <th className="px-4 py-3">Locality &amp; Budget</th>
                    <th className="px-4 py-3">Source Page</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.enquiries.map((enq) => (
                    <tr key={enq.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{enq.name}</td>
                      <td className="px-4 py-3">
                        <p className="font-mono">{enq.phone}</p>
                        {enq.email && <p className="text-slate-500">{enq.email}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{enq.preferredLocality}</p>
                        <p className="text-slate-500">{enq.budgetRange}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-teal-700">{enq.sourceSlug}</td>
                      <td className="px-4 py-3 tabular-nums text-slate-500">
                        {new Date(enq.createdAt).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB 5: Domain & Contact Config */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveConfig}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 max-w-2xl"
          >
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Canonical Domain &amp; Advisory Contact
              </h2>
              <p className="text-xs text-slate-600">
                Set your production domain (e.g. https://brickledger.in) to update canonical tags,
                robots.txt Sitemap pointer, and all sitemap.xml URLs immediately. Leave blank to
                auto-detect from APP_URL / request host.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Custom Production Domain (with https://)
                </label>
                <input
                  type="url"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  placeholder="https://brickledger.in"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Advisory Phone
                </label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Advisory Email
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {savingConfig ? 'Saving Configuration...' : 'Save Domain & Sync Sitemap'}
            </button>
          </form>
        )}
      </main>

      {/* Full Content View Modal */}
      {inspectingPage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full Content View: ${inspectingPage.pageName}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="font-mono text-xs text-teal-700">/{inspectingPage.slug}</p>
                <h2 className="text-xl font-bold text-slate-900">{inspectingPage.h1}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Status: {inspectingPage.status} · Indexing: {inspectingPage.indexing} · Intent:{' '}
                  {inspectingPage.intent}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingPage(null)}
                aria-label="Close content preview"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-lg bg-slate-50 p-4 text-xs">
              <p>
                <span className="font-semibold text-slate-700">Meta Title:</span>{' '}
                {inspectingPage.metaTitle}
              </p>
              <p>
                <span className="font-semibold text-slate-700">Meta Description:</span>{' '}
                {inspectingPage.metaDescription}
              </p>
              <p>
                <span className="font-semibold text-slate-700">Primary Keyword:</span>{' '}
                {inspectingPage.primaryKeyword}
              </p>
              <p>
                <span className="font-semibold text-slate-700">Related Keywords:</span>{' '}
                {inspectingPage.relatedKeywords.join(', ')}
              </p>
            </div>

            <div className="space-y-4 text-sm text-slate-700">
              <div>
                <h3 className="font-bold text-slate-900">Direct Answer (Opening)</h3>
                <p className="mt-1">{inspectingPage.directAnswer}</p>
              </div>

              <div>
                <h3 className="font-bold text-slate-900">Price Range</h3>
                <ul className="mt-1 space-y-1 text-xs">
                  {inspectingPage.priceBands.map((b) => (
                    <li key={b.microMarket}>
                      {b.microMarket}: {b.ratePerSqFt} ({b.typicalBudget} · {b.carpetRange})
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-slate-900">Top Projects</h3>
                <ul className="mt-1 space-y-1 text-xs">
                  {inspectingPage.topProjects.map((pr) => (
                    <li key={`${pr.name}-${pr.reraId}`}>
                      {pr.name} ({pr.microLocation}) — {pr.priceRange}, {pr.carpetArea}, RERA:{' '}
                      {pr.reraId}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-slate-900">Location &amp; Connectivity</h3>
                <ul className="mt-1 list-disc pl-5 text-xs space-y-1">
                  {inspectingPage.connectivityPoints.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-slate-900">RERA Checklist</h3>
                <ul className="mt-1 list-disc pl-5 text-xs space-y-1">
                  {inspectingPage.reraChecklist.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-slate-900">Internal Links</h3>
                <ul className="mt-1 space-y-1 text-xs">
                  {inspectingPage.internalLinks.map((l) => (
                    <li key={l.slug}>
                      /{l.slug} — &ldquo;{l.anchorText}&rdquo;
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
