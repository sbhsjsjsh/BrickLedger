import type { Metadata } from 'next';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://brick-ledger.vercel.app'),
  verification: {
    google: 'ZS7Ji6uzAvCK4ZWV-kfNVwciVcpp0w9o9JPaGPKRc4Q',
  },
  title: 'BrickLedger – Verified Local Property Guides & RERA Advisory',
  description:
    'Compare local property prices, carpet areas, MahaRERA records, and connectivity across Dombivli, Thane, Navi Mumbai, Mumbai, and Pune with BrickLedger.',
  openGraph: {
    title: 'BrickLedger – Verified Local Property Guides & RERA Advisory',
    description:
      'Compare local property prices, carpet areas, MahaRERA records, and connectivity across Dombivli, Thane, Navi Mumbai, Mumbai, and Pune.',
    type: 'website',
    siteName: 'BrickLedger',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BrickLedger – Verified Local Property Guides & RERA Advisory',
    description:
      'Verified local property prices, MahaRERA checks, and accompanied site visits across MMR and Pune.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-teal-700 selection:text-white"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
