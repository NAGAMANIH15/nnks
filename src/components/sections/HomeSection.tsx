import React from 'react';
import { ArrowRight } from 'lucide-react';
import {
  FOUNDER_PROFILE,
  HERO_MEDIA,
  INSTITUTION_INFO,
  OFFICIAL_ASSETS,
  SectionId,
} from '../../data/brochureData';
import { EditorialImage } from '../EditorialImage';

interface HomeSectionProps {
  onNavigate: (tab: SectionId) => void;
}

const PILLARS: Array<{
  index: string;
  word: string;
  target: SectionId;
  summary: string;
  actionLabel: string;
}> = [
  {
    index: '01',
    word: 'Learn',
    target: 'curriculum',
    summary:
      'Structured progression through 12 classical levels across four developmental phases, preparing dedicated learners for the Karnataka State Examination system.',
    actionLabel: 'Explore Curriculum',
  },
  {
    index: '02',
    word: 'Express',
    target: 'about',
    summary:
      'Cultivating Angashuddhi, Tala-Laya precision, and nuanced Abhinaya rooted in Guru-Shishya parampara and Natyashastra Sadhana.',
    actionLabel: 'Read Philosophy',
  },
  {
    index: '03',
    word: 'Preserve',
    target: 'gallery',
    summary:
      'Advancing Bharatanatyam scholarship through Nrutya Noopura Chintana textbooks, stage craft under Janu Arts, and community mentorship.',
    actionLabel: 'View Visual Journey',
  },
];

export const HomeSection: React.FC<HomeSectionProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-16">
      {/* Exhibition Marquee Hero Split (Balanced 2-Column with Portrait Stage Photo) */}
      <section aria-labelledby="hero-heading">
        <div className="grid items-stretch border border-[#E5DDD0] bg-[#4C1014] lg:grid-cols-12">
          {/* Left Column: Institutional Typography & Primary CTA */}
          <div className="flex flex-col justify-between p-8 text-[#FAF7F2] sm:p-10 lg:col-span-7 lg:p-12">
            <div>
              <div className="mb-7">
                <img
                  src={OFFICIAL_ASSETS.logo.src}
                  alt={OFFICIAL_ASSETS.logo.alt}
                  referrerPolicy="no-referrer"
                  className="h-20 w-auto object-contain sm:h-24"
                />
              </div>

              <p className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium uppercase tracking-[0.18em] text-[#E7D3B3]">
                <span>{INSTITUTION_INFO.discipline}</span>
                <span aria-hidden="true">·</span>
                <span>{INSTITUTION_INFO.city}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Est. {INSTITUTION_INFO.established}</span>
              </p>

              <h1
                id="hero-heading"
                className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#FAF7F2] sm:text-5xl lg:text-[3.5rem]"
              >
                {INSTITUTION_INFO.fullName}
              </h1>

              <p className="mt-4 max-w-xl font-serif text-xl italic text-[#F2ECE2]/95 sm:text-2xl">
                {INSTITUTION_INFO.tagline}
              </p>

              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#F2ECE2]/80">
                {INSTITUTION_INFO.quote}
              </p>

              <p className="mt-5 border-l-2 border-[#E7D3B3]/50 pl-3.5 text-xs font-medium uppercase tracking-[0.14em] text-[#E7D3B3]">
                {FOUNDER_PROFILE.title} —{' '}
                <span className="font-semibold text-[#FAF7F2]">{FOUNDER_PROFILE.name}</span>
              </p>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-6 border-t border-[#FAF7F2]/15 pt-7">
              <button
                type="button"
                onClick={() => onNavigate('admissions')}
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#FAF7F2] px-6 py-2.5 text-sm font-semibold tracking-wide text-[#4C1014] transition-colors duration-150 hover:bg-[#F2ECE2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF7F2] whitespace-nowrap shrink-0"
              >
                <span>Begin Admissions</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('curriculum')}
                className="inline-flex min-h-[44px] items-center gap-1.5 border-b border-[#E7D3B3]/60 pb-1 text-sm font-medium text-[#F2ECE2] transition-colors duration-150 hover:border-[#FAF7F2] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FAF7F2] whitespace-nowrap shrink-0"
              >
                <span>Explore 12-Level Curriculum</span>
              </button>
            </div>
          </div>

          {/* Right Column: User's Portrait Stage Photograph */}
          <div className="border-t border-[#E5DDD0] bg-[#1C1917] lg:col-span-5 lg:border-l lg:border-t-0">
            <div className="relative h-full w-full overflow-hidden">
              <EditorialImage
                src={HERO_MEDIA.src}
                alt={HERO_MEDIA.alt}
                aspectClass="aspect-[3/4] lg:aspect-auto lg:h-full"
                imgClassName="object-cover object-[50%_82%]"
                className="h-full border-0"
              />
            </div>
          </div>
        </div>

        {/* Full-Width Operational Ribbon Below Hero Split */}
        <div className="grid grid-cols-2 border-x border-b border-[#E5DDD0] bg-white sm:grid-cols-4">
          <div className="border-b border-r border-[#E5DDD0] px-5 py-4 sm:border-b-0">
            <p className="text-xs uppercase tracking-[0.14em] text-[#57534E]">Curriculum</p>
            <p className="mt-1 font-serif text-xl font-semibold text-[#1C1917] tabular-nums">
              12 Levels
            </p>
          </div>
          <div className="border-b border-[#E5DDD0] px-5 py-4 sm:border-b-0 sm:border-r">
            <p className="text-xs uppercase tracking-[0.14em] text-[#57534E]">Progression</p>
            <p className="mt-1 font-serif text-xl font-semibold text-[#1C1917] tabular-nums">
              4 Phases
            </p>
          </div>
          <div className="border-r border-[#E5DDD0] px-5 py-4">
            <p className="text-xs uppercase tracking-[0.14em] text-[#57534E]">Community</p>
            <p className="mt-1 font-serif text-xl font-semibold text-[#1C1917] tabular-nums">
              40+ Students
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs uppercase tracking-[0.14em] text-[#57534E]">Accreditation</p>
            <p className="mt-1 font-serif text-xl font-semibold text-[#1C1917]">
              State Exam Prep
            </p>
          </div>
        </div>
      </section>

      {/* Editorial Pull Quote */}
      <section aria-label="Institutional Statement" className="mx-auto max-w-3xl border-y border-[#E5DDD0] py-10 text-center">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-[#92400E]">
          {INSTITUTION_INFO.subTagline}
        </p>
        <blockquote className="font-serif text-2xl italic leading-relaxed text-[#1C1917] sm:text-3xl">
          “{INSTITUTION_INFO.quote}”
        </blockquote>
      </section>

      {/* Triadic Institutional Pillars */}
      <section aria-labelledby="pillars-heading">
        <div className="mb-6 flex items-baseline justify-between border-b border-[#E5DDD0] pb-4">
          <h2 id="pillars-heading" className="font-serif text-2xl font-semibold text-[#1C1917]">
            Three Pillars of Practice
          </h2>
          <span className="text-xs uppercase tracking-[0.16em] text-[#57534E]">
            {INSTITUTION_INFO.motto}
          </span>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {PILLARS.map((pillar) => (
            <article
              key={pillar.word}
              className="flex flex-col justify-between border border-[#E5DDD0] bg-white p-7"
            >
              <div>
                <div className="mb-4 flex items-baseline justify-between border-b border-[#E5DDD0] pb-3">
                  <h3 className="font-serif text-2xl font-semibold text-[#7F1D1D]">
                    {pillar.word}
                  </h3>
                  <span className="font-serif text-sm text-[#92400E] tabular-nums">
                    {pillar.index}
                  </span>
                </div>
                <p className="text-[15px] leading-relaxed text-[#57534E]">{pillar.summary}</p>
              </div>

              <div className="mt-6 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate(pillar.target)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#7F1D1D] transition-colors duration-150 hover:text-[#1C1917] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F1D1D] whitespace-nowrap"
                >
                  <span>{pillar.actionLabel}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Founder, Artistic Director & Guru Spotlight */}
      <section aria-labelledby="home-founder-heading" className="border-t border-[#E5DDD0] pt-12">
        <div className="grid items-stretch border border-[#E5DDD0] bg-white md:grid-cols-12">
          <div className="border-b border-[#E5DDD0] bg-[#FAF7F2] p-4 md:col-span-4 md:border-b-0 md:border-r">
            <EditorialImage
              src={FOUNDER_PROFILE.portraitSrc}
              alt={FOUNDER_PROFILE.portraitAlt}
              aspectClass="aspect-[3/4]"
              imgClassName="object-cover object-[50%_20%]"
              className="h-full border-0"
            />
          </div>
          <div className="flex flex-col justify-between p-7 sm:p-9 md:col-span-8">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#92400E]">
                {FOUNDER_PROFILE.title}
              </p>
              <h2
                id="home-founder-heading"
                className="mt-2 font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl"
              >
                {FOUNDER_PROFILE.name}
              </h2>
              <p className="mt-2 font-serif text-lg italic text-[#7F1D1D]">
                {FOUNDER_PROFILE.role}
              </p>
              <p className="mt-5 max-w-prose text-[15px] leading-relaxed text-[#57534E]">
                Bringing over 22 years of dedicated Bharatanatyam sadhana, Vidushi Nagamani H N
                leads Nrutya Noopura Kala Shaale in the Guru-Shishya tradition—uniting rigorous
                adavu foundation, Karnataka State Examination mentorship, Chitra Natyam, and
                Natyashastra research.
              </p>
            </div>
            <div className="mt-8 border-t border-[#E5DDD0] pt-5">
              <button
                type="button"
                onClick={() => onNavigate('founder')}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#7F1D1D] transition-colors hover:text-[#1C1917] whitespace-nowrap"
              >
                <span>Read Full Lineage & Biography</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Official Printed Brochure Preview */}
      <section aria-labelledby="brochure-preview-heading" className="border-t border-[#E5DDD0] pt-12">
        <div className="mb-6 flex flex-col gap-2 border-b border-[#E5DDD0] pb-4 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h2 id="brochure-preview-heading" className="font-serif text-2xl font-semibold text-[#1C1917]">
              Official Institution Brochure
            </h2>
            <p className="mt-1 text-sm text-[#57534E]">
              Four-panel archival print prospectus with trademarked emblem and studio photography
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#7F1D1D] transition-colors hover:text-[#1C1917] whitespace-nowrap shrink-0"
          >
            <span>Open Full Gallery Viewer</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="border border-[#E5DDD0] bg-white p-4">
            <EditorialImage
              src={OFFICIAL_ASSETS.brochureOutside.src}
              alt={OFFICIAL_ASSETS.brochureOutside.alt}
              aspectClass="aspect-[16/11]"
              fitMode="contain"
              caption="Spread I — Institutional Cover, Philosophy, Founder Lineage & First Five Levels"
              onClick={() => onNavigate('gallery')}
            />
          </div>
          <div className="border border-[#E5DDD0] bg-white p-4">
            <EditorialImage
              src={OFFICIAL_ASSETS.brochureInside.src}
              alt={OFFICIAL_ASSETS.brochureInside.alt}
              aspectClass="aspect-[16/11]"
              fitMode="contain"
              caption="Spread II — Next Seven Levels, Growth Areas, Level-wise Tuition & Bengaluru Contact"
              onClick={() => onNavigate('gallery')}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
