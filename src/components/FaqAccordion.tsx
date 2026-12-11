import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { FaqItem, Lang } from '../../shared/types';

export function FaqAccordion({
  items,
  lang,
}: {
  items: FaqItem[];
  lang: Lang;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  if (!items || items.length === 0) return null;

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        const question = lang === 'id' ? item.q_id || item.q_en : item.q_en || item.q_id;
        const answer = lang === 'id' ? item.a_id || item.a_en : item.a_en || item.a_id;
        return (
          <div
            key={idx}
            className="neo-card-sm rounded-xl bg-white overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-bold text-[#10143a] hover:bg-[#f6f7ff] transition-colors cursor-pointer"
            >
              <span>{question}</span>
              <ChevronDown
                className={`w-5 h-5 shrink-0 transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-4 pt-1 text-sm text-[#10143a]/80 leading-relaxed border-t border-[#10143a]/10">
                {answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
