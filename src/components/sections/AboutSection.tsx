import React from 'react';
import { CORE_VALUES, FOUNDER_PROFILE, INSTITUTION_INFO } from '../../data/brochureData';
import { SectionHeader } from '../SectionHeader';
import { FounderSection } from './FounderSection';

export const AboutSection: React.FC = () => {
  return (
    <div className="space-y-14">
      <SectionHeader
        kicker="Institutional Ethos"
        title="Our Philosophy"
        subtitle="Tradition, rigor, and reflective scholarship"
      />

      {/* Asymmetric 2-Column Editorial Essay + Institutional Provenance Ledger */}
      <div className="grid items-start gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <div className="max-w-prose space-y-4">
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">Vision</h3>
            <p className="text-base leading-[1.75] text-[#1C1917] first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-none first-letter:text-[#7F1D1D]">
              Preserve and share the depth of Bharatanatyam by nurturing skilled performers and
              thoughtful students. Every class bridges physical discipline with textual inquiry,
              encouraging dancers to understand why each posture, rhythm, and emotive gesture
              endures.
            </p>
          </div>

          <div className="max-w-prose border-t border-[#E5DDD0] pt-8 space-y-4">
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">Approach</h3>
            <p className="text-base leading-[1.75] text-[#57534E]">
              {INSTITUTION_INFO.approach}
            </p>
          </div>

          <div className="max-w-prose border-t border-[#E5DDD0] pt-8 space-y-4">
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">Our Community</h3>
            <p className="text-base leading-[1.75] text-[#57534E]">
              Established in <span className="font-medium text-[#1C1917] tabular-nums">2021</span>,
              Nrutya Noopura Kala Shaale proudly nurtures a dedicated community of{' '}
              <span className="font-medium text-[#1C1917] tabular-nums">40+ students</span> in
              Bengaluru, offering specialized guidance for the{' '}
              <span className="font-semibold text-[#7F1D1D]">
                Karnataka State Examination system
              </span>{' '}
              alongside structured stage preparation.
            </p>
          </div>
        </div>

        {/* Institutional Fact Ledger (Museum Accession Metadata Pattern) */}
        <aside className="border border-[#E5DDD0] bg-white p-7 lg:col-span-5">
          <h3 className="border-b border-[#E5DDD0] pb-3 font-serif text-xl font-semibold text-[#1C1917]">
            Institutional Record
          </h3>
          <dl className="divide-y divide-[#E5DDD0] text-sm">
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-[#57534E]">Institution</dt>
              <dd className="text-right font-medium text-[#1C1917]">{INSTITUTION_INFO.fullName}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-[#57534E]">{FOUNDER_PROFILE.title}</dt>
              <dd className="text-right font-medium text-[#1C1917]">{FOUNDER_PROFILE.name}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-[#57534E]">Founded</dt>
              <dd className="text-right font-medium text-[#1C1917] tabular-nums">
                {INSTITUTION_INFO.established}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-[#57534E]">Active Cohort</dt>
              <dd className="text-right font-medium text-[#1C1917] tabular-nums">
                {INSTITUTION_INFO.studentCount} Students
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-[#57534E]">Examination Stream</dt>
              <dd className="text-right font-medium text-[#1C1917]">
                Karnataka State Board
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-[#57534E]">City</dt>
              <dd className="text-right font-medium text-[#1C1917]">{INSTITUTION_INFO.city}</dd>
            </div>
            <div className="flex justify-between gap-4 pt-3.5">
              <dt className="text-[#57534E]">Udyam Registration</dt>
              <dd className="text-right font-mono text-xs font-medium text-[#1C1917] tabular-nums">
                {INSTITUTION_INFO.udyamNo}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      {/* Core Values Editorial Grid */}
      <section aria-labelledby="values-heading" className="border-t border-[#E5DDD0] pt-12">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <h3 id="values-heading" className="font-serif text-2xl font-semibold text-[#1C1917]">
            Core Values
          </h3>
          <p className="text-xs uppercase tracking-[0.16em] text-[#57534E]">
            Six Foundational Tenets
          </p>
        </div>

        <div className="grid gap-px border border-[#E5DDD0] bg-[#E5DDD0] sm:grid-cols-2 lg:grid-cols-3">
          {CORE_VALUES.map((val) => (
            <div key={val.title} className="bg-white p-7">
              <p className="mb-2 text-xs font-medium text-[#92400E] tabular-nums">{val.index}</p>
              <h4 className="font-serif text-xl font-semibold text-[#7F1D1D]">{val.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{val.description}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="border-t border-[#E5DDD0] pt-12">
        <FounderSection />
      </div>
    </div>
  );
};
