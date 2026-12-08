import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Lock,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { StudentExamTier, StudentProfileData } from '../../contexts/FirebaseAuthContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  ALL_LEVELS,
  AnnouncementItem,
  AUDIENCE_LABELS,
  BOOK_BADGE_LABELS,
  canTierAccessAnnouncement,
  canTierAccessBook,
  CatalogBook,
  LESSON_TYPE_LABELS,
  LessonProgressItem,
  LessonType,
  OpenedBookContent,
  safeExternalHref,
  STUDENT_EXAM_LABELS,
} from './lmsTypes';

type StudentLmsTab = 'curriculum' | 'notices';

interface StudentLmsViewProps {
  userUid: string;
  isAdmin: boolean;
  studentProfile: StudentProfileData | null;
  catalogBooks: CatalogBook[];
  openedBook: OpenedBookContent | null;
  bookLoadingId: string | null;
  pdfDownloading: boolean;
  lessonProgress: LessonProgressItem[];
  announcements: AnnouncementItem[];
  onOpenBook: (book: CatalogBook) => Promise<void>;
  onCloseReader: () => void;
  onDownloadPdf: (opened: OpenedBookContent) => Promise<void>;
  onStatusMessage: (msg: string | null) => void;
  onErrorMessage: (msg: string | null) => void;
}

export const StudentLmsView: React.FC<StudentLmsViewProps> = ({
  userUid,
  isAdmin,
  studentProfile,
  catalogBooks,
  openedBook,
  bookLoadingId,
  pdfDownloading,
  lessonProgress,
  announcements,
  onOpenBook,
  onCloseReader,
  onDownloadPdf,
  onStatusMessage,
  onErrorMessage,
}) => {
  const [lmsTab, setLmsTab] = useState<StudentLmsTab>('curriculum');
  const [lessonFilter, setLessonFilter] = useState<'all' | LessonType | 'exam'>('all');
  const [togglingBookId, setTogglingBookId] = useState<string | null>(null);

  const effectiveLevel = isAdmin ? 12 : studentProfile?.active ? studentProfile.level : 0;
  const studentExamTier: StudentExamTier = studentProfile?.active ? studentProfile.examTier : 'none';
  const isExamEligible = isAdmin || studentExamTier !== 'none';

  const progressByBookId = useMemo(() => {
    const map = new Map<string, LessonProgressItem>();
    for (const item of lessonProgress) {
      if (item.studentUid === userUid) {
        map.set(item.bookId, item);
      }
    }
    return map;
  }, [lessonProgress, userUid]);

  const unlockedLessons = useMemo(
    () =>
      catalogBooks.filter(
        (b) =>
          (isAdmin || b.published) &&
          b.level <= effectiveLevel &&
          canTierAccessBook(isAdmin, studentExamTier, b.examTier)
      ),
    [catalogBooks, isAdmin, effectiveLevel, studentExamTier]
  );

  const completedUnlockedCount = useMemo(
    () => unlockedLessons.filter((b) => progressByBookId.get(b.id)?.completed).length,
    [unlockedLessons, progressByBookId]
  );

  const completionPct =
    unlockedLessons.length > 0
      ? Math.round((completedUnlockedCount / unlockedLessons.length) * 100)
      : 0;

  const visibleLessons = useMemo(() => {
    return catalogBooks
      .filter((b) => canTierAccessBook(isAdmin, studentExamTier, b.examTier))
      .filter((b) => {
        if (lessonFilter === 'all') return true;
        if (lessonFilter === 'exam') return b.examTier !== 'none';
        return b.lessonType === lessonFilter;
      });
  }, [catalogBooks, isAdmin, studentExamTier, lessonFilter]);

  // Group curriculum lessons by level number
  const groupedLevels = useMemo(() => {
    const map = new Map<number, CatalogBook[]>();
    for (const book of visibleLessons) {
      const list = map.get(book.level) ?? [];
      list.push(book);
      map.set(book.level, list);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a - b)
      .map(([levelNumber, lessons]) => {
        const meta = ALL_LEVELS.find((l) => l.levelNumber === levelNumber);
        return {
          levelNumber,
          levelTitle: meta?.label ?? `Level ${levelNumber}`,
          phaseLabel: meta?.phaseLabel ?? '',
          lessons: [...lessons].sort((a, b) => a.lessonOrder - b.lessonOrder),
        };
      });
  }, [visibleLessons]);

  const visibleAnnouncements = useMemo(
    () =>
      announcements
        .filter((a) => canTierAccessAnnouncement(isAdmin, studentExamTier, a.audience))
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.createdAtMs - a.createdAtMs;
        }),
    [announcements, isAdmin, studentExamTier]
  );

  const pinnedNotice = visibleAnnouncements.find((a) => a.pinned) ?? visibleAnnouncements[0];

  const handleToggleLessonComplete = async (book: CatalogBook) => {
    if (!book.published && !isAdmin) return;
    onErrorMessage(null);
    onStatusMessage(null);

    const existing = progressByBookId.get(book.id);
    const nextCompleted = !(existing?.completed ?? false);
    const progressId = `${userUid}_${book.id}`;
    setTogglingBookId(book.id);

    try {
      if (existing) {
        await updateDoc(doc(db, 'lessonProgress', progressId), {
          completed: nextCompleted,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'lessonProgress', progressId), {
          studentUid: userUid,
          bookId: book.id,
          level: book.level,
          completed: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      onStatusMessage(
        nextCompleted
          ? `Marked "${book.title}" as completed.`
          : `Marked "${book.title}" as in progress.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `lessonProgress/${progressId}`);
    } finally {
      setTogglingBookId(null);
    }
  };

  const levelMeta = ALL_LEVELS.find((l) => l.levelNumber === effectiveLevel);
  const safeReaderUrl = safeExternalHref(openedBook?.externalUrl);

  return (
    <section aria-label="Bharatanatyam Learning Management System" className="space-y-8">
      {/* LMS Learner Dashboard Overview Strip */}
      <div className="border border-[#E5DDD0] bg-white p-6">
        <div className="grid gap-6 md:grid-cols-12 md:items-center">
          <div className="space-y-2 md:col-span-5">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#92400E]">
              {isAdmin ? 'Student LMS Preview' : 'Enrolled Learning Path'}
            </p>
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
              {isAdmin
                ? 'All 12 Curriculum Modules'
                : levelMeta?.label ?? `Level ${effectiveLevel}`}
            </h3>
            <p className="text-xs text-[#57534E]">
              {isAdmin
                ? 'Guru previewing student curriculum, progress tracking, and studio notices'
                : `${levelMeta?.phaseLabel ?? 'Syllabus'} · ${
                    STUDENT_EXAM_LABELS[studentExamTier]
                  }${studentProfile?.batch ? ` · ${studentProfile.batch}` : ''}`}
            </p>
          </div>

          <div className="grid gap-4 border-t border-[#E5DDD0] pt-4 sm:grid-cols-2 md:col-span-7 md:border-t-0 md:border-l md:pt-0 md:pl-6">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#57534E]">
                Course Progress
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#1C1917] tabular-nums">
                {completedUnlockedCount} / {unlockedLessons.length}
              </p>
              <div
                className="mt-2 h-1.5 w-full bg-[#F2ECE2]"
                role="progressbar"
                aria-valuenow={completionPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Course lesson completion"
              >
                <div
                  className="h-full bg-[#7F1D1D] transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#57534E]">
                Studio Notices
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#1C1917] tabular-nums">
                {visibleAnnouncements.length}
              </p>
              <p className="mt-1 truncate text-xs text-[#57534E]">
                {pinnedNotice ? pinnedNotice.title : 'No active notices'}
              </p>
            </div>
          </div>
        </div>

        {pinnedNotice && (
          <div className="mt-5 flex flex-col justify-between gap-2 border-t border-[#E5DDD0] pt-4 sm:flex-row sm:items-center">
            <p className="text-xs leading-relaxed text-[#1C1917]">
              <span className="font-semibold uppercase tracking-[0.12em] text-[#7F1D1D]">
                Notice · {pinnedNotice.title}:
              </span>{' '}
              <span className="text-[#57534E]">{pinnedNotice.message}</span>
            </p>
            <button
              type="button"
              onClick={() => setLmsTab('notices')}
              className="shrink-0 text-xs font-medium text-[#7F1D1D] hover:underline whitespace-nowrap"
            >
              View Notice Board
            </button>
          </div>
        )}
      </div>

      {/* LMS Workspace Tabs */}
      <div className="flex flex-col gap-4 border-b border-[#E5DDD0] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap gap-1.5 border border-[#E5DDD0] bg-[#F2ECE2] p-1"
          role="tablist"
          aria-label="Student LMS sections"
        >
          {(
            [
              {
                id: 'curriculum',
                label: `My Curriculum (${unlockedLessons.length})`,
                icon: BookOpen,
              },
              {
                id: 'notices',
                label: `Notice Board (${visibleAnnouncements.length})`,
                icon: Bell,
              },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = lmsTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLmsTab(t.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? 'bg-white text-[#7F1D1D] shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {lmsTab === 'curriculum' && (
          <div className="flex flex-wrap items-center gap-1 border border-[#E5DDD0] bg-[#F2ECE2] p-1 text-xs">
            {(
              [
                { id: 'all', label: 'All Notes' },
                { id: 'theory', label: 'Theory' },
                { id: 'repertoire', label: 'Slokas & Sahitya' },
                ...(isExamEligible ? [{ id: 'exam' as const, label: 'Exam Prep' }] : []),
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLessonFilter(f.id)}
                className={`px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                  lessonFilter === f.id
                    ? 'bg-white text-[#7F1D1D] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB 1: CURRICULUM PATH + LESSON READER */}
      {lmsTab === 'curriculum' && (
        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* Left Zone: Structured Level Modules & Lesson List */}
          <div className="space-y-4 lg:col-span-5">
            {groupedLevels.length === 0 ? (
              <div className="border border-[#E5DDD0] bg-white p-8 text-sm text-[#57534E]">
                No lessons match this filter yet. Check back as Vidushi Nagamani H N publishes new
                Nrutya Noopura Chintana modules.
              </div>
            ) : (
              groupedLevels.map((group) => {
                const levelLocked = !isAdmin && group.levelNumber > effectiveLevel;
                const levelDoneCount = group.lessons.filter(
                  (l) => progressByBookId.get(l.id)?.completed
                ).length;

                return (
                  <div key={group.levelNumber} className="border border-[#E5DDD0] bg-white">
                    <div className="flex items-baseline justify-between gap-2 border-b border-[#E5DDD0] bg-[#F2ECE2]/60 px-4 py-3">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#92400E] tabular-nums">
                          {group.levelTitle}
                        </p>
                        <p className="text-[11px] text-[#57534E]">{group.phaseLabel}</p>
                      </div>
                      <span className="text-xs font-medium text-[#57534E] tabular-nums whitespace-nowrap">
                        {levelLocked
                          ? 'Locked'
                          : `${levelDoneCount}/${group.lessons.length} done`}
                      </span>
                    </div>

                    <ul className="divide-y divide-[#E5DDD0]">
                      {group.lessons.map((book) => {
                        const isUnlocked =
                          isAdmin ||
                          (book.level <= effectiveLevel &&
                            canTierAccessBook(isAdmin, studentExamTier, book.examTier));
                        const isSelected = openedBook?.book.id === book.id;
                        const isCompleted = Boolean(progressByBookId.get(book.id)?.completed);

                        return (
                          <li key={book.id}>
                            <button
                              type="button"
                              disabled={!isUnlocked || bookLoadingId === book.id}
                              onClick={() => void onOpenBook(book)}
                              className={`flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors ${
                                isSelected
                                  ? 'bg-[#FAF7F2]'
                                  : isUnlocked
                                  ? 'hover:bg-[#FAF7F2]/80'
                                  : 'cursor-not-allowed opacity-70'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#57534E] tabular-nums">
                                  Lesson {book.lessonOrder} · {LESSON_TYPE_LABELS[book.lessonType]}
                                  {book.examTier !== 'none'
                                    ? ` · ${BOOK_BADGE_LABELS[book.examTier]}`
                                    : ''}
                                </p>
                                <p
                                  className={`mt-0.5 font-serif text-lg font-semibold ${
                                    isSelected ? 'text-[#7F1D1D]' : 'text-[#1C1917]'
                                  }`}
                                >
                                  {book.title}
                                </p>
                                <p className="mt-1 line-clamp-2 text-xs text-[#57534E]">
                                  {book.summary}
                                </p>
                              </div>

                              <div className="mt-1 shrink-0">
                                {!isUnlocked ? (
                                  <Lock size={15} className="text-[#57534E]" aria-label="Locked" />
                                ) : isCompleted ? (
                                  <CheckCircle2
                                    size={16}
                                    className="text-[#14532D]"
                                    aria-label="Completed"
                                  />
                                ) : bookLoadingId === book.id ? (
                                  <span className="text-[11px] text-[#7F1D1D]">...</span>
                                ) : (
                                  <FileText
                                    size={15}
                                    className="text-[#92400E]"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Zone: Active Lesson Workspace & Study Reader */}
          <div className="lg:col-span-7">
            {openedBook ? (
              <article className="border border-[#E5DDD0] bg-white p-6 sm:p-8">
                <div className="flex flex-col justify-between gap-4 border-b border-[#E5DDD0] pb-5 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#92400E] tabular-nums">
                      Level {openedBook.book.level} · Lesson {openedBook.book.lessonOrder} ·{' '}
                      {LESSON_TYPE_LABELS[openedBook.book.lessonType]}
                    </p>
                    <h4 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
                      {openedBook.book.title}
                    </h4>
                    <p className="mt-1 text-xs text-[#57534E]">
                      {openedBook.book.phaseLabel}
                      {openedBook.book.examTier !== 'none'
                        ? ` · ${BOOK_BADGE_LABELS[openedBook.book.examTier]}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={togglingBookId === openedBook.book.id}
                      onClick={() => void handleToggleLessonComplete(openedBook.book)}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        progressByBookId.get(openedBook.book.id)?.completed
                          ? 'border-[#14532D]/40 bg-[#14532D]/10 text-[#14532D]'
                          : 'border-[#7F1D1D] bg-[#7F1D1D] text-[#FAF7F2] hover:bg-[#991B1B]'
                      }`}
                    >
                      <Check size={14} aria-hidden="true" />
                      <span>
                        {togglingBookId === openedBook.book.id
                          ? 'Saving...'
                          : progressByBookId.get(openedBook.book.id)?.completed
                          ? 'Completed'
                          : 'Mark Complete'}
                      </span>
                    </button>

                    {openedBook.pdfChunkCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void onDownloadPdf(openedBook)}
                        disabled={pdfDownloading}
                        className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#7F1D1D] whitespace-nowrap"
                      >
                        <Download size={14} aria-hidden="true" />
                        <span>{pdfDownloading ? 'Preparing PDF...' : 'Download PDF'}</span>
                      </button>
                    )}

                    {safeReaderUrl && (
                      <a
                        href={safeReaderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#7F1D1D] whitespace-nowrap"
                      >
                        <ExternalLink size={14} aria-hidden="true" />
                        <span>Reference Link</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={onCloseReader}
                      className="min-h-[40px] border border-[#E5DDD0] px-3.5 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] whitespace-nowrap"
                    >
                      Close
                    </button>
                  </div>
                </div>

                <div className="mt-6 max-w-prose whitespace-pre-wrap text-[15px] leading-[1.85] text-[#1C1917]">
                  {openedBook.studyNotes}
                </div>

                <footer className="mt-8 border-t border-[#E5DDD0] pt-4 text-xs text-[#57534E]">
                  © Vidushi Nagamani H N · Nrutya Noopura Kala Shaale — Nrutya Noopura Chintana
                  LMS. Study material for enrolled students.
                </footer>
              </article>
            ) : (
              <div className="border border-[#E5DDD0] bg-white p-10 text-center">
                <BookOpen size={24} className="mx-auto text-[#92400E]" aria-hidden="true" />
                <h4 className="mt-3 font-serif text-2xl font-semibold text-[#1C1917]">
                  Select a Lesson to Open
                </h4>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#57534E]">
                  Choose any unlocked chapter from your Level 1–{effectiveLevel} theory path on the
                  left to read your study notes and download attached PDFs.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: STUDIO NOTICE BOARD */}
      {lmsTab === 'notices' && (
        <div className="space-y-4">
          {visibleAnnouncements.length === 0 ? (
            <div className="border border-[#E5DDD0] bg-white p-8 text-sm text-[#57534E]">
              No studio notices or examination circulars have been posted yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E5DDD0] border border-[#E5DDD0] bg-white">
              {visibleAnnouncements.map((notice) => (
                <article key={notice.id} className="p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#92400E]">
                      {notice.pinned ? 'Pinned Circular · ' : ''}
                      {AUDIENCE_LABELS[notice.audience]}
                    </p>
                    {notice.createdAtMs > 0 && (
                      <span className="text-xs text-[#57534E] tabular-nums">
                        {new Date(notice.createdAtMs).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    )}
                  </div>
                  <h4 className="mt-1.5 font-serif text-2xl font-semibold text-[#1C1917]">
                    {notice.title}
                  </h4>
                  <p className="mt-2 max-w-prose whitespace-pre-wrap text-sm leading-relaxed text-[#57534E]">
                    {notice.message}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
