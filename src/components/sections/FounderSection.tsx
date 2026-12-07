import React from 'react';
import { ExternalLink } from 'lucide-react';
import { CHINTANA_INITIATIVE, FOUNDER_PROFILE } from '../../data/brochureData';
import { EditorialImage } from '../EditorialImage';
import { SectionHeader } from '../SectionHeader';

export const FounderSection: React.FC = () => {
  let runningIndex = 0;

  return (
    <div className="space-y-12">
      <SectionHeader
        kicker="Artistic Direction"
        title={FOUNDER_PROFILE.title}
        subtitle="Lineage, scholarship, and creative stewardship"
      />

      <div className="grid items-stretch gap-10 lg:grid-cols-12">
        {/* Portrait Column */}
        <div className="lg:col-span-5">
          <div className="flex h-full flex-col justify-between border border-[#E5DDD0] bg-white p-5">
            <EditorialImage
              src={FOUNDER_PROFILE.portraitSrc}
              alt={FOUNDER_PROFILE.portraitAlt}
              aspectClass="aspect-[3/4]"
              imgClassName="object-top"
              caption={FOUNDER_PROFILE.portraitCaption}
            />
          </div>
        </div>

        {/* Biography & Lineage Ledger Column */}
        <div className="flex flex-col justify-between border border-[#E5DDD0] bg-white p-8 lg:col-span-7">
          <div>
            <div className="border-b border-[#E5DDD0] pb-6">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#92400E]">
                {FOUNDER_PROFILE.title}
              </p>
              <h3 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl">
                {FOUNDER_PROFILE.name}
              </h3>
              <p className="mt-2 font-serif text-lg italic text-[#7F1D1D]">
                {FOUNDER_PROFILE.role}
              </p>
            </div>

            <div className="mt-8 space-y-8">
              {FOUNDER_PROFILE.lineageGroups.map((group) => (
                <section key={group.heading}>
                  <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#57534E]">
                    {group.heading}
                  </h4>
                  <ol className="divide-y divide-[#E5DDD0] border-y border-[#E5DDD0]">
                    {group.items.map((item) => {
                      runningIndex += 1;
                      const formattedNumber = String(runningIndex).padStart(2, '0');
                      return (
                        <li key={item} className="flex items-baseline gap-4 py-3 text-sm">
                          <span className="shrink-0 font-serif text-sm font-semibold text-[#92400E] tabular-nums">
                            {formattedNumber}
                          </span>
                          <span className="leading-relaxed text-[#1C1917]">{item}</span>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              ))}
            </div>

            <div className="mt-8 border-t border-[#E5DDD0] pt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#92400E]">
                Research & Writing
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm leading-relaxed text-[#57534E]">
                  Explore articles on Natyashastra, dance philosophy, and classical symbolism on{' '}
                  <span className="font-medium text-[#1C1917]">{CHINTANA_INITIATIVE.title}</span>.
                </p>
                <a
                  href={CHINTANA_INITIATIVE.blogUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#7F1D1D] transition-colors hover:border-[#7F1D1D] hover:bg-[#7F1D1D] hover:text-[#FAF7F2] whitespace-nowrap"
                >
                  <span>Read Research Blog</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
