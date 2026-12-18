'use client';

import { FormEvent, useState } from 'react';
import { CheckCircle2, ArrowRight } from 'lucide-react';

interface EnquiryFormProps {
  defaultLocality?: string;
  sourceSlug?: string;
  headline?: string;
  copy?: string;
}

export default function EnquiryForm({
  defaultLocality = 'Dombivli East',
  sourceSlug = '/',
  headline = 'Book a Free Site Visit & Cost Sheet',
  copy = 'Compare verified RERA carpet areas, ready-vs-ongoing pricing, and stamp duty math before visiting any sales gallery.',
}: EnquiryFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [preferredLocality, setPreferredLocality] = useState(defaultLocality);
  const [budgetRange, setBudgetRange] = useState('Rs 60L – 1 Cr');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          email,
          preferredLocality,
          budgetRange,
          sourceSlug,
          notes,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Please verify your contact details and try again.');
      } else {
        setSubmitted(true);
        setName('');
        setPhone('');
        setEmail('');
        setNotes('');
      }
    } catch {
      setError('Network error while submitting your site-visit request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="book-visit"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
      aria-labelledby="enquiry-heading"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5 space-y-3">
          <p className="text-xs font-semibold tracking-wide text-teal-700">
            Free Buyer Consultation
          </p>
          <h2 id="enquiry-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            {headline}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">{copy}</p>
          <ul className="space-y-2 pt-2 text-sm text-slate-700">
            <li>01. Side-by-side MahaRERA carpet area sheets</li>
            <li>02. Accompanied visit to 3 shortlisted projects</li>
            <li>03. Zero brokerage on primary developer inventory</li>
          </ul>
        </div>

        <div className="lg:col-span-7">
          {submitted ? (
            <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-6 space-y-3">
              <div className="flex items-center gap-2 text-teal-800 font-semibold">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>Site Visit Request Confirmed</span>
              </div>
              <p className="text-sm text-slate-700">
                Thank you. A BrickLedger local advisor for {preferredLocality} will share verified
                floor plans and confirm your preferred visit slot shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs font-semibold text-teal-800 underline underline-offset-4"
              >
                Submit another enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="enq-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  id="enq-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rohan Kulkarni"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              <div>
                <label htmlFor="enq-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Mobile / WhatsApp Number *
                </label>
                <input
                  id="enq-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              <div>
                <label htmlFor="enq-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email (Optional)
                </label>
                <input
                  id="enq-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              <div>
                <label htmlFor="enq-budget" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Target Budget
                </label>
                <select
                  id="enq-budget"
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                >
                  <option value="Under Rs 60 Lakhs">Under Rs 60 Lakhs</option>
                  <option value="Rs 60L – 1 Cr">Rs 60L – 1 Cr</option>
                  <option value="Rs 1 Cr – 1.60 Cr">Rs 1 Cr – 1.60 Cr</option>
                  <option value="Rs 1.60 Cr+">Rs 1.60 Cr+</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="enq-locality" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Locality or Project Name
                </label>
                <input
                  id="enq-locality"
                  type="text"
                  value={preferredLocality}
                  onChange={(e) => setPreferredLocality(e.target.value)}
                  placeholder="e.g. Dombivli East / Thane West"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="enq-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Specific Requirement (Optional)
                </label>
                <input
                  id="enq-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ready possession, near station, MahaRERA check, etc."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              {error && (
                <p role="alert" className="sm:col-span-2 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <div className="sm:col-span-2 flex items-center justify-between gap-4 pt-1">
                <p className="text-xs text-slate-500">No spam calls. One advisor assigned per city.</p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{submitting ? 'Booking...' : 'Book Free Site Visit'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
