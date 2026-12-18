'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PageFaq } from '@/lib/seo-types';

export default function FaqAccordion({ faqs }: { faqs: PageFaq[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
      {faqs.map((faq, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={faq.question} className="p-5">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 text-left font-semibold text-slate-900 hover:text-teal-700 transition-colors"
            >
              <span className="text-base">{faq.question}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            <div className={isOpen ? 'mt-3 block' : 'sr-only'}>
              <p className="text-sm leading-relaxed text-slate-600">{faq.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
