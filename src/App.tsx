import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseAuthProvider } from './contexts/FirebaseAuthContext';
import { CHINTANA_INITIATIVE, FOUNDER_PROFILE, INSTITUTION_INFO, NAV_ITEMS, OFFICIAL_ASSETS, SectionId } from './data/brochureData';
import { HomeSection } from './components/sections/HomeSection';
import { AboutSection } from './components/sections/AboutSection';
import { FounderSection } from './components/sections/FounderSection';
import { CurriculumSection } from './components/sections/CurriculumSection';
import { GallerySection } from './components/sections/GallerySection';
import { AdmissionsSection } from './components/sections/AdmissionsSection';
import { PortalSection } from './components/sections/PortalSection';

export default function App() {
  const [activeTab, setActiveTab] = useState<SectionId>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavigate = (tab: SectionId) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <ErrorBoundary>
      <FirebaseAuthProvider>
        <MotionConfig reducedMotion="user">
          <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917] font-sans">
            {/* Top Bar Contract: 3 Zones Separated by gap-8 */}
            <header className="sticky top-0 z-40 border-b border-[#E5DDD0] bg-[#FAF7F2]/95 backdrop-blur-xs">
              <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
                {/* Zone 1: Single-line Brand Lockup with Official Trademarked Crest */}
                <button
                  type="button"
                  onClick={() => handleNavigate('home')}
                  className="flex items-center gap-2.5 font-serif text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#7F1D1D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7F1D1D]"
                >
                  <img
                    src={OFFICIAL_ASSETS.logo.src}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="h-9 w-auto object-contain"
                  />
                  <span>{INSTITUTION_INFO.shortName}</span>
                </button>

                {/* Zone 2: 5 Concise Single-Line Navigation Links */}
                <nav
                  aria-label="Primary Navigation"
                  className="hidden md:flex items-center gap-7 text-sm font-medium"
                >
                  {NAV_ITEMS.map((item) => {
                    const isActive =
                      activeTab === item.id || (item.id === 'about' && activeTab === 'founder');
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7F1D1D] ${
                          isActive
                            ? 'text-[#7F1D1D]'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        <span>{item.label}</span>
                        {isActive && (
                          <span
                            className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#7F1D1D]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </nav>

                {/* Zone 3: 1 Primary Action (Student & Guru Portal) + Mobile Menu Trigger */}
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleNavigate('portal')}
                    aria-current={activeTab === 'portal' ? 'page' : undefined}
                    className={`min-h-[40px] px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F1D1D] ${
                      activeTab === 'portal'
                        ? 'bg-[#1C1917] text-[#FAF7F2]'
                        : 'bg-[#7F1D1D] text-[#FAF7F2] hover:bg-[#991B1B]'
                    }`}
                  >
                    Student Portal
                  </button>

                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                    aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                    aria-expanded={mobileMenuOpen}
                    className="inline-flex h-10 w-10 items-center justify-center border border-[#E5DDD0] bg-white text-[#1C1917] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F1D1D]"
                  >
                    {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
                  </button>
                </div>
              </div>

              {/* Mobile Drawer */}
              {mobileMenuOpen && (
                <nav
                  aria-label="Mobile Navigation"
                  className="border-t border-[#E5DDD0] bg-[#FAF7F2] px-6 py-4 md:hidden"
                >
                  <div className="flex flex-col divide-y divide-[#E5DDD0]">
                    {[...NAV_ITEMS, { id: 'portal' as SectionId, label: 'Student & Guru Portal' }].map(
                      (item) => {
                        const isActive = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNavigate(item.id)}
                            className={`min-h-[44px] py-2.5 text-left text-sm font-medium transition-colors ${
                              isActive ? 'text-[#7F1D1D]' : 'text-[#57534E]'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      }
                    )}
                  </div>
                </nav>
              )}
            </header>

            {/* Main Content Viewport */}
            <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10 sm:py-14">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeTab === 'home' && <HomeSection onNavigate={handleNavigate} />}
                  {activeTab === 'about' && <AboutSection />}
                  {activeTab === 'founder' && <FounderSection />}
                  {activeTab === 'curriculum' && <CurriculumSection />}
                  {activeTab === 'gallery' && <GallerySection />}
                  {activeTab === 'admissions' && <AdmissionsSection />}
                  {activeTab === 'portal' && <PortalSection />}
                </motion.div>
              </AnimatePresence>
            </main>

            {/* Quiet Editorial Institutional Footer */}
            <footer className="border-t border-[#E5DDD0] bg-[#F2ECE2]/60">
              <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-4">
                  <img
                    src={OFFICIAL_ASSETS.logo.src}
                    alt={OFFICIAL_ASSETS.logo.alt}
                    referrerPolicy="no-referrer"
                    className="h-14 w-auto shrink-0 object-contain"
                  />
                  <div>
                    <p className="font-serif text-lg font-semibold text-[#1C1917]">
                      {INSTITUTION_INFO.fullName}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#7F1D1D]">
                      {FOUNDER_PROFILE.title} — {FOUNDER_PROFILE.name}
                    </p>
                    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-[#92400E]">
                      {INSTITUTION_INFO.motto}
                    </p>
                    <p className="mt-2 max-w-md text-xs leading-relaxed text-[#57534E]">
                      {INSTITUTION_INFO.address} · {INSTITUTION_INFO.udyamNo}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#57534E]">
                  {NAV_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className="py-1 transition-colors hover:text-[#7F1D1D] whitespace-nowrap"
                    >
                      {item.label}
                    </button>
                  ))}
                  <a
                    href={CHINTANA_INITIATIVE.blogUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1 transition-colors hover:text-[#7F1D1D] whitespace-nowrap"
                  >
                    Research Blog
                  </a>
                  <button
                    type="button"
                    onClick={() => handleNavigate('portal')}
                    className="py-1 text-[#7F1D1D] transition-colors hover:text-[#1C1917] whitespace-nowrap"
                  >
                    Student Portal
                  </button>
                </div>
              </div>
            </footer>
          </div>
        </MotionConfig>
      </FirebaseAuthProvider>
    </ErrorBoundary>
  );
}
