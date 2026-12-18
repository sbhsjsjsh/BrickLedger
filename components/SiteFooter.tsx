import Link from 'next/link';

interface SiteFooterProps {
  contactPhone?: string;
  contactEmail?: string;
}

export default function SiteFooter({
  contactPhone = '+91 98204 11420',
  contactEmail = 'desk@brickledger.in',
}: SiteFooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="text-lg font-bold tracking-tight text-slate-900">
              BrickLedger
            </Link>
            <p className="text-sm leading-relaxed text-slate-600">
              Independent local real estate research, RERA verification, and buyer advisory across
              Dombivli, Thane, Navi Mumbai, Mumbai, and Pune.
            </p>
            <p className="text-xs font-mono text-slate-500">
              {contactPhone} · {contactEmail}
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">Locality Price Guides</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/2-bhk-flats-dombivli-east" className="hover:text-teal-700">
                  2 BHK Flats in Dombivli East
                </Link>
              </li>
              <li>
                <Link href="/1-bhk-flats-thane-west" className="hover:text-teal-700">
                  1 BHK Flats in Thane West
                </Link>
              </li>
              <li>
                <Link href="/ready-to-move-flats-kharghar" className="hover:text-teal-700">
                  Ready to Move Flats in Kharghar
                </Link>
              </li>
              <li>
                <Link href="/3-bhk-flats-baner-pune" className="hover:text-teal-700">
                  3 BHK Flats in Baner Pune
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">Navigational & Legal Desks</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/brickledger-dombivli-advisory-desk" className="hover:text-teal-700">
                  BrickLedger Dombivli Desk
                </Link>
              </li>
              <li>
                <Link href="/brickledger-rera-title-audit" className="hover:text-teal-700">
                  BrickLedger RERA Title Audit
                </Link>
              </li>
              <li>
                <Link href="/maharera-registration-check-guide" className="hover:text-teal-700">
                  MahaRERA Registration Check
                </Link>
              </li>
              <li>
                <Link href="/stamp-duty-registration-mumbai-guide" className="hover:text-teal-700">
                  Stamp Duty in Mumbai Maharashtra
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">Directory & Crawl Maps</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/guides" className="hover:text-teal-700">
                  All Published Guides
                </Link>
              </li>
              <li>
                <Link href="/sitemap.xml" className="hover:text-teal-700">
                  XML Sitemap
                </Link>
              </li>
              <li>
                <Link href="/robots.txt" className="hover:text-teal-700">
                  Robots.txt
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-teal-700">
                  SEO Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} BrickLedger Advisory. RERA-first property research.</p>
          <p>All carpet areas and prices reflect indicative 2026 local benchmarks; verify final agreement schedules on MahaRERA.</p>
        </div>
      </div>
    </footer>
  );
}
