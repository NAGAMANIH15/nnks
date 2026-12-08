import React, { useState } from 'react';
import { Check, Mail, MapPin, Phone } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ADMISSION_NOTES,
  INSTITUTION_INFO,
  OFFICIAL_ASSETS,
  ONLINE_ONE_ON_ONE,
  TUITION_BRACKETS,
  WEEKLY_COMBINATIONS,
} from '../../data/brochureData';
import { OperationType, db, generateDocId, handleFirestoreError } from '../../lib/firebase';
import { SectionHeader } from '../SectionHeader';

export const AdmissionsSection: React.FC = () => {
  const [selectedBracketIndex, setSelectedBracketIndex] = useState(0);
  const [selectedBatch, setSelectedBatch] = useState(WEEKLY_COMBINATIONS[0]);
  const [studentName, setStudentName] = useState('');
  const [contactInput, setContactInput] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<{
    studentName: string;
    contact: string;
    bracket: string;
    batch: string;
    monthlyFee: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const activeBracket = TUITION_BRACKETS[selectedBracketIndex];
  const isOnlineOneOnOne = selectedBatch === ONLINE_ONE_ON_ONE.batchName;
  const effectiveMonthlyFee = isOnlineOneOnOne
    ? ONLINE_ONE_ON_ONE.startingFee
    : activeBracket.monthlyFee;
  const effectiveMonthlyFormatted = isOnlineOneOnOne
    ? `From ${ONLINE_ONE_ON_ONE.startingFeeFormatted}`
    : activeBracket.monthlyFeeFormatted;
  const initialTotal = effectiveMonthlyFee + 800;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = studentName.trim().slice(0, 120);
    const trimmedContact = contactInput.trim().slice(0, 160);
    const trimmedNotes = notes.trim().slice(0, 600);

    if (trimmedName.length < 2) {
      setFormError('Please enter the student or parent name.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneDigits = trimmedContact.replace(/\D/g, '');
    if (!emailRegex.test(trimmedContact) && phoneDigits.length < 10) {
      setFormError('Please provide a valid 10-digit phone number or email address.');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    const inquiryId = generateDocId('inq');
    try {
      const payload: Record<string, unknown> = {
        studentName: trimmedName,
        contact: trimmedContact,
        bracket: activeBracket.levels,
        batch: selectedBatch,
        status: 'new',
        createdAt: serverTimestamp(),
      };
      if (trimmedNotes) {
        payload.notes = trimmedNotes;
      }

      await setDoc(doc(db, 'admissionInquiries', inquiryId), payload);
      setSubmittedRecord({
        studentName: trimmedName,
        contact: trimmedContact,
        bracket: activeBracket.levels,
        batch: selectedBatch,
        monthlyFee: effectiveMonthlyFormatted,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `admissionInquiries/${inquiryId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const mailtoInquiryHref = submittedRecord
    ? `mailto:${INSTITUTION_INFO.email}?subject=${encodeURIComponent(
        `Admission Inquiry — ${submittedRecord.studentName} (${submittedRecord.bracket})`
      )}&body=${encodeURIComponent(
        `Namaste Vidushi Nagamani H N,\n\nI would like to inquire about admission at Nrutya Noopura Kala Shaale.\n\nStudent / Parent Name: ${submittedRecord.studentName}\nContact: ${submittedRecord.contact}\nLevel Bracket: ${submittedRecord.bracket} (${submittedRecord.monthlyFee}/month)\nPreferred Weekly Combination: ${submittedRecord.batch}\nNotes: ${notes.trim() || 'None'}\n`
      )}`
    : `mailto:${INSTITUTION_INFO.email}`;

  return (
    <div className="space-y-14">
      <SectionHeader
        kicker="Enrollment & Fees"
        title="Tuition & Schedule"
        subtitle="Structured progression and transparent fee tiers"
      />

      {/* Tuition Table + Interactive Fee & Batch Inquiry */}
      <div className="grid items-start gap-10 lg:grid-cols-12">
        {/* Left: Fee Table + Policies */}
        <div className="space-y-8 lg:col-span-6">
          <div className="overflow-hidden border border-[#E5DDD0] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5DDD0] bg-[#F2ECE2] text-xs uppercase tracking-[0.14em] text-[#57534E]">
                <tr>
                  <th className="px-6 py-4 font-medium">Level Bracket</th>
                  <th className="px-6 py-4 font-medium">Curriculum Scope</th>
                  <th className="px-6 py-4 text-right font-medium">Monthly Fee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DDD0]">
                {TUITION_BRACKETS.map((row, idx) => {
                  const isActive = !isOnlineOneOnOne && idx === selectedBracketIndex;
                  return (
                    <tr
                      key={row.levels}
                      onClick={() => {
                        setSelectedBracketIndex(idx);
                        if (isOnlineOneOnOne) {
                          setSelectedBatch(WEEKLY_COMBINATIONS[0]);
                        }
                      }}
                      className={`cursor-pointer transition-colors duration-150 ${
                        isActive ? 'bg-[#7F1D1D]/5' : 'hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <td className="px-6 py-4 font-medium text-[#1C1917] tabular-nums">
                        {row.levels}
                      </td>
                      <td className="px-6 py-4 font-serif italic text-[#57534E]">
                        {row.phaseHint}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-[#7F1D1D] tabular-nums">
                        {row.monthlyFeeFormatted}
                      </td>
                    </tr>
                  );
                })}
                <tr
                  onClick={() => setSelectedBatch(ONLINE_ONE_ON_ONE.batchName)}
                  className={`cursor-pointer transition-colors duration-150 ${
                    isOnlineOneOnOne ? 'bg-[#7F1D1D]/5' : 'bg-[#FAF7F2]/60 hover:bg-[#FAF7F2]'
                  }`}
                >
                  <td className="px-6 py-4 font-medium text-[#1C1917]">
                    {ONLINE_ONE_ON_ONE.batchName}
                  </td>
                  <td className="px-6 py-4 font-serif italic text-[#57534E]">
                    {ONLINE_ONE_ON_ONE.scopeHint}
                  </td>
                  <td className="px-6 py-4 text-right font-semibold text-[#7F1D1D] tabular-nums whitespace-nowrap">
                    From {ONLINE_ONE_ON_ONE.startingFeeFormatted}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <section className="border border-[#E5DDD0] bg-white p-6">
              <h3 className="border-b border-[#E5DDD0] pb-3 font-serif text-xl font-semibold text-[#1C1917]">
                Important Notes
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#57534E]">
                {ADMISSION_NOTES.map((note) => (
                  <li key={note} className="flex gap-2.5">
                    <span className="text-[#92400E]" aria-hidden="true">
                      —
                    </span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="border border-[#E5DDD0] bg-white p-6">
              <h3 className="border-b border-[#E5DDD0] pb-3 font-serif text-xl font-semibold text-[#1C1917]">
                Batch Options
              </h3>
              <ul className="mt-4 divide-y divide-[#E5DDD0] text-sm">
                {WEEKLY_COMBINATIONS.map((combo, idx) => (
                  <li key={combo} className="flex items-center justify-between gap-2 py-2.5 text-[#1C1917]">
                    <span>{combo}</span>
                    <span className="font-serif text-xs text-[#92400E] tabular-nums whitespace-nowrap">
                      {combo === ONLINE_ONE_ON_ONE.batchName
                        ? `From ${ONLINE_ONE_ON_ONE.startingFeeFormatted}`
                        : `Batch ${idx + 1}`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        {/* Right: Admission Inquiry & Fee Summary */}
        <section className="border border-[#E5DDD0] bg-white p-7 sm:p-8 lg:col-span-6">
          <div className="border-b border-[#E5DDD0] pb-5">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#92400E]">
              Prospective Students
            </p>
            <h3 className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
              Admission & Trial Class Inquiry
            </h3>
            <p className="mt-1.5 text-sm text-[#57534E]">
              Select a level bracket and preferred weekly batch to calculate first-month enrollment
              dues and prepare your inquiry.
            </p>
          </div>

          {!submittedRecord ? (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
              <div>
                <label
                  htmlFor="level-select"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]"
                >
                  Target Level Bracket
                </label>
                <select
                  id="level-select"
                  value={selectedBracketIndex}
                  onChange={(e) => setSelectedBracketIndex(Number(e.target.value))}
                  className="mt-2 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#7F1D1D] focus:outline-none"
                >
                  {TUITION_BRACKETS.map((b, idx) => (
                    <option key={b.levels} value={idx}>
                      {b.levels} ({b.phaseHint}) — {b.monthlyFeeFormatted}/month
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                  Preferred Batch Format
                </span>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {WEEKLY_COMBINATIONS.map((combo) => {
                    const isPicked = selectedBatch === combo;
                    return (
                      <button
                        key={combo}
                        type="button"
                        onClick={() => setSelectedBatch(combo)}
                        className={`min-h-[44px] border px-3 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F1D1D] ${
                          isPicked
                            ? 'border-[#7F1D1D] bg-[#7F1D1D] text-[#FAF7F2]'
                            : 'border-[#E5DDD0] bg-[#FAF7F2] text-[#1C1917] hover:border-[#92400E]'
                        }`}
                      >
                        {combo === ONLINE_ONE_ON_ONE.batchName
                          ? `${combo} (From ${ONLINE_ONE_ON_ONE.startingFeeFormatted})`
                          : combo}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fee Summary Box */}
              <div className="border border-[#E5DDD0] bg-[#FAF7F2] p-4 text-sm">
                <div className="flex justify-between py-1 text-[#57534E]">
                  <span>
                    {isOnlineOneOnOne
                      ? `Online One-on-One (${activeBracket.levels})`
                      : `Monthly Tuition (${activeBracket.levels})`}
                  </span>
                  <span className="font-medium text-[#1C1917] tabular-nums">
                    {effectiveMonthlyFormatted}
                  </span>
                </div>
                <div className="flex justify-between py-1 text-[#57534E]">
                  <span>One-Time Admission Fee</span>
                  <span className="font-medium text-[#1C1917] tabular-nums">₹800</span>
                </div>
                <div className="mt-2 flex justify-between border-t border-[#E5DDD0] pt-2.5 font-semibold text-[#7F1D1D]">
                  <span>First Month Total</span>
                  <span className="tabular-nums">
                    {isOnlineOneOnOne ? 'From ' : ''}₹{initialTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="student-name"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]"
                  >
                    Student or Parent Name
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Full name"
                    className="mt-2 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#57534E]/60 focus:border-[#7F1D1D] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-input"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]"
                  >
                    Phone or Email
                  </label>
                  <input
                    id="contact-input"
                    type="text"
                    required
                    value={contactInput}
                    onChange={(e) => setContactInput(e.target.value)}
                    placeholder="+91 or email address"
                    className="mt-2 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#57534E]/60 focus:border-[#7F1D1D] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="prior-experience"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]"
                >
                  Prior Dance Experience (Optional)
                </label>
                <textarea
                  id="prior-experience"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Beginner, prior adavu training, or Karnataka exam level..."
                  className="mt-2 w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#57534E]/60 focus:border-[#7F1D1D] focus:outline-none"
                />
              </div>

              {formError && (
                <p role="alert" className="text-sm font-medium text-[#7F1D1D]">
                  Error: {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full bg-[#7F1D1D] px-6 py-3 text-sm font-medium tracking-wide text-[#FAF7F2] transition-colors duration-150 hover:bg-[#991B1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F1D1D] disabled:opacity-60"
              >
                {submitting ? 'Submitting Inquiry...' : 'Submit Admission Inquiry'}
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-5 border border-[#E5DDD0] bg-[#FAF7F2] p-6">
              <div className="flex items-center gap-2.5 text-[#14532D]">
                <Check size={18} aria-hidden="true" />
                <span className="text-sm font-semibold uppercase tracking-[0.12em]">
                  Inquiry Summary Ready
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#57534E]">
                Your inquiry details for <strong className="text-[#1C1917]">{submittedRecord.studentName}</strong> ({submittedRecord.bracket} · {submittedRecord.batch}) are prepared. Send via email or call the studio directly to confirm a trial session.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href={mailtoInquiryHref}
                  className="inline-flex min-h-[44px] items-center gap-2 bg-[#7F1D1D] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors duration-150 hover:bg-[#991B1B] whitespace-nowrap"
                >
                  <Mail size={15} aria-hidden="true" />
                  <span>Send via Email</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSubmittedRecord(null)}
                  className="inline-flex min-h-[44px] items-center border border-[#E5DDD0] bg-white px-5 py-2.5 text-sm font-medium text-[#1C1917] transition-colors duration-150 hover:border-[#7F1D1D] whitespace-nowrap"
                >
                  Edit Details
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Studio Contact Ledger */}
      <section
        aria-labelledby="contact-heading"
        className="border border-[#E5DDD0] bg-[#1C1917] px-6 py-10 text-[#FAF7F2] sm:px-10"
      >
        <div className="grid gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-5">
            <div className="mb-5">
              <img
                src={OFFICIAL_ASSETS.logo.src}
                alt={OFFICIAL_ASSETS.logo.alt}
                referrerPolicy="no-referrer"
                className="h-20 w-auto object-contain"
              />
            </div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#E7D3B3]">
              Bengaluru Studio
            </p>
            <h3 id="contact-heading" className="mt-2 font-serif text-3xl font-semibold text-[#FAF7F2]">
              Join the NNKS Journey
            </h3>
            <p className="mt-3 text-xs tracking-wider text-[#F2ECE2]/70 tabular-nums">
              Udyam Registration No. {INSTITUTION_INFO.udyamNo}
            </p>
          </div>

          <div className="grid gap-5 text-sm md:col-span-7 sm:grid-cols-2">
            <a
              href={INSTITUTION_INFO.phoneHref}
              className="flex items-start gap-3 text-[#F2ECE2] transition-colors hover:text-white"
            >
              <Phone size={18} className="mt-0.5 shrink-0 text-[#E7D3B3]" aria-hidden="true" />
              <div>
                <span className="block text-xs uppercase tracking-[0.12em] text-[#E7D3B3]/80">
                  Telephone
                </span>
                <span className="mt-1 block font-medium tabular-nums">
                  {INSTITUTION_INFO.phoneDisplay}
                </span>
              </div>
            </a>

            <a
              href={`mailto:${INSTITUTION_INFO.email}`}
              className="flex items-start gap-3 text-[#F2ECE2] transition-colors hover:text-white"
            >
              <Mail size={18} className="mt-0.5 shrink-0 text-[#E7D3B3]" aria-hidden="true" />
              <div>
                <span className="block text-xs uppercase tracking-[0.12em] text-[#E7D3B3]/80">
                  Email
                </span>
                <span className="mt-1 block break-all font-medium">{INSTITUTION_INFO.email}</span>
              </div>
            </a>

            <div className="flex items-start gap-3 text-[#F2ECE2] sm:col-span-2">
              <MapPin size={18} className="mt-0.5 shrink-0 text-[#E7D3B3]" aria-hidden="true" />
              <div>
                <span className="block text-xs uppercase tracking-[0.12em] text-[#E7D3B3]/80">
                  Studio Address
                </span>
                <span className="mt-1 block leading-relaxed">{INSTITUTION_INFO.address}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
