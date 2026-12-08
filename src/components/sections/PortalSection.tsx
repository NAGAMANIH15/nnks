import React, { useEffect, useState } from 'react';
import { Check, LogOut, RefreshCw } from 'lucide-react';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import {
  StudentExamTier,
  StudentProfileData,
  useFirebaseAuth,
} from '../../contexts/FirebaseAuthContext';
import { INSTITUTION_INFO } from '../../data/brochureData';
import {
  OperationType,
  assemblePdfChunksToBlobUrl,
  db,
  handleFirestoreError,
} from '../../lib/firebase';
import { GuruLmsWorkspace } from '../portal/GuruLmsWorkspace';
import {
  AnnouncementItem,
  AssignmentItem,
  AssignmentSubmissionItem,
  BookExamTier,
  CatalogBook,
  GuruEnrollment,
  InquiryItem,
  LessonProgressItem,
  LessonType,
  OpenedBookContent,
  STUDENT_EXAM_LABELS,
  UploadedPhoto,
} from '../portal/lmsTypes';
import { StudentLmsView } from '../portal/StudentLmsView';
import { SectionHeader } from '../SectionHeader';

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  return 0;
}

export const PortalSection: React.FC = () => {
  const {
    user,
    authReady,
    profileLoading,
    isAdmin,
    studentProfile,
    enrollment,
    authError,
    infoNotice,
    clearMessages,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    refreshMembership,
    signOutUser,
  } = useFirebaseAuth();

  // Sign-In Form State
  const [authMode, setAuthMode] = useState<'google' | 'email'>('google');
  const [emailMode, setEmailMode] = useState<'signin' | 'register'>('signin');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // LMS Shared Data State
  const [catalogBooks, setCatalogBooks] = useState<CatalogBook[]>([]);
  const [openedBook, setOpenedBook] = useState<OpenedBookContent | null>(null);
  const [bookLoadingId, setBookLoadingId] = useState<string | null>(null);
  const [pdfLoadingView, setPdfLoadingView] = useState(false);
  const [pdfViewerUrl, setPdfViewerUrl] = useState<string | null>(null);
  const [lessonProgress, setLessonProgress] = useState<LessonProgressItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmissionItem[]>([]);

  // Status Banners
  const [portalStatusMsg, setPortalStatusMsg] = useState<string | null>(null);
  const [portalErrorMsg, setPortalErrorMsg] = useState<string | null>(null);

  // Guru Admin Workspace State
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [enrollments, setEnrollments] = useState<GuruEnrollment[]>([]);
  const [studentProfiles, setStudentProfiles] = useState<StudentProfileData[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [guruPreviewStudentMode, setGuruPreviewStudentMode] = useState(false);

  const hasActiveStudentAccess = Boolean(studentProfile && studentProfile.active);

  // 1. Listen to textbookCatalog when signed in & verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setCatalogBooks([]);
      return;
    }

    const q = isAdmin
      ? query(collection(db, 'textbookCatalog'), orderBy('level', 'asc'), limit(200))
      : query(collection(db, 'textbookCatalog'), where('published', '==', true), limit(200));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: CatalogBook[] = snap.docs
          .map((d) => {
            const data = d.data();
            const resolvedTier: BookExamTier =
              data.examTier === 'junior' ||
              data.examTier === 'senior' ||
              data.examTier === 'both' ||
              data.examTier === 'none'
                ? data.examTier
                : Boolean(data.examOnly)
                ? 'both'
                : 'none';
            const resolvedType: LessonType =
              data.lessonType === 'theory' ||
              data.lessonType === 'practical' ||
              data.lessonType === 'repertoire' ||
              data.lessonType === 'exam_prep'
                ? data.lessonType
                : resolvedTier !== 'none'
                ? 'exam_prep'
                : 'theory';
            return {
              id: d.id,
              title: String(data.title),
              level: Number(data.level),
              phaseLabel: String(data.phaseLabel),
              lessonType: resolvedType,
              lessonOrder: typeof data.lessonOrder === 'number' ? data.lessonOrder : 1,
              summary: String(data.summary),
              hasPdf: Boolean(data.hasPdf),
              pdfFileName: data.pdfFileName ? String(data.pdfFileName) : undefined,
              published: Boolean(data.published),
              examOnly: resolvedTier !== 'none',
              examTier: resolvedTier,
            };
          })
          .sort((a, b) => a.level - b.level || a.lessonOrder - b.lessonOrder);
        setCatalogBooks(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'textbookCatalog');
      }
    );

    return () => unsub();
  }, [authReady, user, isAdmin]);

  // 2. Listen to LMS learning collections (progress, announcements, assignments, submissions)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || (!isAdmin && !hasActiveStudentAccess)) {
      setLessonProgress([]);
      setAnnouncements([]);
      setAssignments([]);
      setSubmissions([]);
      return;
    }

    const progressQuery = isAdmin
      ? query(collection(db, 'lessonProgress'), limit(300))
      : query(
          collection(db, 'lessonProgress'),
          where('studentUid', '==', user.uid),
          limit(200)
        );

    const unsubProgress = onSnapshot(
      progressQuery,
      (snap) => {
        setLessonProgress(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              studentUid: String(data.studentUid),
              bookId: String(data.bookId),
              level: Number(data.level),
              completed: Boolean(data.completed),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'lessonProgress')
    );

    const announcementsQuery = isAdmin
      ? query(collection(db, 'announcements'), limit(100))
      : query(collection(db, 'announcements'), where('published', '==', true), limit(50));

    const unsubAnnouncements = onSnapshot(
      announcementsQuery,
      (snap) => {
        setAnnouncements(
          snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                title: String(data.title),
                message: String(data.message),
                audience: (data.audience === 'junior' || data.audience === 'senior'
                  ? data.audience
                  : 'all') as AnnouncementItem['audience'],
                pinned: Boolean(data.pinned),
                published: Boolean(data.published),
                createdAtMs: timestampToMs(data.createdAt),
              };
            })
            .sort((a, b) => (a.pinned === b.pinned ? b.createdAtMs - a.createdAtMs : a.pinned ? -1 : 1))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'announcements')
    );

    const assignmentsQuery = isAdmin
      ? query(collection(db, 'assignments'), limit(150))
      : query(collection(db, 'assignments'), where('published', '==', true), limit(100));

    const unsubAssignments = onSnapshot(
      assignmentsQuery,
      (snap) => {
        setAssignments(
          snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                title: String(data.title),
                level: Number(data.level),
                examTier: (data.examTier === 'junior' ||
                data.examTier === 'senior' ||
                data.examTier === 'both'
                  ? data.examTier
                  : 'none') as BookExamTier,
                assignmentType: (data.assignmentType === 'theory' ||
                data.assignmentType === 'exam_mock'
                  ? data.assignmentType
                  : 'riyaz') as AssignmentItem['assignmentType'],
                instructions: String(data.instructions),
                dueLabel: String(data.dueLabel),
                published: Boolean(data.published),
                createdAtMs: timestampToMs(data.createdAt),
              };
            })
            .sort((a, b) => a.level - b.level || b.createdAtMs - a.createdAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'assignments')
    );

    const submissionsQuery = isAdmin
      ? query(collection(db, 'assignmentSubmissions'), orderBy('updatedAt', 'desc'), limit(150))
      : query(
          collection(db, 'assignmentSubmissions'),
          where('studentUid', '==', user.uid),
          limit(100)
        );

    const unsubSubmissions = onSnapshot(
      submissionsQuery,
      (snap) => {
        setSubmissions(
          snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                assignmentId: String(data.assignmentId),
                assignmentTitle: String(data.assignmentTitle),
                studentUid: String(data.studentUid),
                studentName: String(data.studentName),
                studentEmail: String(data.studentEmail),
                level: Number(data.level),
                practiceNotes: String(data.practiceNotes),
                recordingUrl: data.recordingUrl ? String(data.recordingUrl) : undefined,
                status: (data.status === 'reviewed' ? 'reviewed' : 'submitted') as
                  | 'submitted'
                  | 'reviewed',
                guruFeedback: data.guruFeedback ? String(data.guruFeedback) : undefined,
                updatedAtMs: timestampToMs(data.updatedAt),
              };
            })
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'assignmentSubmissions')
    );

    return () => {
      unsubProgress();
      unsubAnnouncements();
      unsubAssignments();
      unsubSubmissions();
    };
  }, [authReady, user, isAdmin, hasActiveStudentAccess]);

  // 3. Listen to admin-only studio collections when Guru is signed in
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setPhotos([]);
      setEnrollments([]);
      setStudentProfiles([]);
      setInquiries([]);
      return;
    }

    const unsubPhotos = onSnapshot(
      query(collection(db, 'galleryPhotos'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setPhotos(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title),
              category: data.category as UploadedPhoto['category'],
              categoryLabel: String(data.categoryLabel),
              description: String(data.description),
              attribution: String(data.attribution),
              imageDataUrl: String(data.imageDataUrl),
              published: Boolean(data.published),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'galleryPhotos')
    );

    const unsubEnrollments = onSnapshot(
      query(collection(db, 'enrollments'), orderBy('assignedLevel', 'asc'), limit(250)),
      (snap) => {
        setEnrollments(
          snap.docs.map((d) => {
            const data = d.data();
            const resolvedTier: StudentExamTier =
              data.examTier === 'junior' || data.examTier === 'senior' || data.examTier === 'none'
                ? data.examTier
                : Boolean(data.examEligible)
                ? 'junior'
                : 'none';
            return {
              id: d.id,
              studentEmail: String(data.studentEmail),
              studentName: String(data.studentName),
              assignedLevel: Number(data.assignedLevel),
              batch: String(data.batch),
              active: Boolean(data.active),
              examEligible: resolvedTier !== 'none',
              examTier: resolvedTier,
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'enrollments')
    );

    const unsubProfiles = onSnapshot(
      query(collection(db, 'studentProfiles'), limit(250)),
      (snap) => {
        setStudentProfiles(
          snap.docs.map((d) => {
            const data = d.data();
            const resolvedTier: StudentExamTier =
              data.examTier === 'junior' || data.examTier === 'senior' || data.examTier === 'none'
                ? data.examTier
                : Boolean(data.examEligible)
                ? 'junior'
                : 'none';
            return {
              uid: String(data.uid),
              enrollmentId: String(data.enrollmentId),
              email: String(data.email),
              displayName: String(data.displayName),
              level: Number(data.level),
              batch: String(data.batch),
              active: Boolean(data.active),
              examEligible: resolvedTier !== 'none',
              examTier: resolvedTier,
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'studentProfiles')
    );

    const unsubInquiries = onSnapshot(
      query(collection(db, 'admissionInquiries'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        setInquiries(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              studentName: String(data.studentName),
              contact: String(data.contact),
              bracket: String(data.bracket),
              batch: String(data.batch),
              notes: data.notes ? String(data.notes) : undefined,
              status: data.status === 'reviewed' ? 'reviewed' : 'new',
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'admissionInquiries')
    );

    return () => {
      unsubPhotos();
      unsubEnrollments();
      unsubProfiles();
      unsubInquiries();
    };
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    return () => {
      if (pdfViewerUrl) {
        URL.revokeObjectURL(pdfViewerUrl);
      }
    };
  }, [pdfViewerUrl]);

  const handleCloseReader = () => {
    if (pdfViewerUrl) {
      URL.revokeObjectURL(pdfViewerUrl);
      setPdfViewerUrl(null);
    }
    setOpenedBook(null);
  };

  const handleOpenBook = async (book: CatalogBook) => {
    setPortalErrorMsg(null);
    setPortalStatusMsg(null);
    if (pdfViewerUrl) {
      URL.revokeObjectURL(pdfViewerUrl);
      setPdfViewerUrl(null);
    }
    setBookLoadingId(book.id);
    const path = `textbookContent/${book.id}`;
    try {
      const snap = await getDoc(doc(db, 'textbookContent', book.id));
      if (!snap.exists()) {
        setPortalErrorMsg('Lesson study notes are not yet uploaded for this entry.');
        return;
      }
      const data = snap.data();
      setOpenedBook({
        book,
        studyNotes: String(data.studyNotes ?? ''),
        externalUrl: data.externalUrl ? String(data.externalUrl) : undefined,
        pdfChunkCount: Number(data.pdfChunkCount ?? 0),
        pdfFileName: data.pdfFileName ? String(data.pdfFileName) : book.pdfFileName,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    } finally {
      setBookLoadingId(null);
    }
  };

  const handleViewPdf = async (opened: OpenedBookContent) => {
    if (opened.pdfChunkCount <= 0) return;
    if (pdfViewerUrl) {
      URL.revokeObjectURL(pdfViewerUrl);
      setPdfViewerUrl(null);
      return;
    }
    setPdfLoadingView(true);
    setPortalErrorMsg(null);
    try {
      const chunks: string[] = [];
      for (let i = 0; i < opened.pdfChunkCount; i++) {
        const chunkPath = `textbookContent/${opened.book.id}/chunks/${i}`;
        try {
          const chunkSnap = await getDoc(
            doc(db, 'textbookContent', opened.book.id, 'chunks', String(i))
          );
          if (!chunkSnap.exists()) {
            throw new Error(`Missing PDF slice ${i + 1}`);
          }
          chunks.push(String(chunkSnap.data().data));
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, chunkPath);
        }
      }

      const blobUrl = assemblePdfChunksToBlobUrl(chunks);
      setPdfViewerUrl(blobUrl);
    } catch (err) {
      setPortalErrorMsg(err instanceof Error ? err.message : 'Unable to open PDF viewer.');
    } finally {
      setPdfLoadingView(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      if (emailMode === 'signin') {
        await signInWithEmail(emailInput, passwordInput);
      } else {
        await registerWithEmail(emailInput, passwordInput, fullNameInput);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="space-y-12">
      <SectionHeader
        kicker="Learning Management System"
        title="Nrutya Noopura Chintana LMS"
        subtitle="Level-based Bharatanatyam theory, study notes, lesson tracking, written assignments, and studio circulars"
      />

      {!authReady ? (
        <div className="border border-[#E5DDD0] bg-white p-10 text-center text-sm text-[#57534E]">
          Loading learning portal session...
        </div>
      ) : !user ? (
        /* SIGNED OUT VIEW */
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="border border-[#E5DDD0] bg-white p-8 lg:col-span-6">
            <div className="mb-6 flex items-center gap-2 border border-[#E5DDD0] bg-[#F2ECE2] p-1">
              <button
                type="button"
                onClick={() => {
                  clearMessages();
                  setAuthMode('google');
                }}
                className={`min-h-[40px] flex-1 px-4 py-2 text-xs font-medium transition-colors ${
                  authMode === 'google'
                    ? 'bg-white text-[#7F1D1D] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Google Sign-In
              </button>
              <button
                type="button"
                onClick={() => {
                  clearMessages();
                  setAuthMode('email');
                }}
                className={`min-h-[40px] flex-1 px-4 py-2 text-xs font-medium transition-colors ${
                  authMode === 'email'
                    ? 'bg-white text-[#7F1D1D] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Email & Password
              </button>
            </div>

            {authMode === 'google' ? (
              <div className="space-y-5">
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
                    Sign In with Google
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                    Students enrolled by Vidushi Nagamani H N can sign in with Google to access
                    their level-wise theory textbooks, sloka notes, written assignments, and PDFs.
                    The Guru may sign in with{' '}
                    <span className="font-medium text-[#1C1917]">
                      {INSTITUTION_INFO.email.replace('kalashale', 'kalashaale')}
                    </span>
                    .
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="min-h-[44px] w-full bg-[#7F1D1D] px-6 py-3 text-sm font-medium tracking-wide text-[#FAF7F2] transition-colors hover:bg-[#991B1B]"
                >
                  Continue with Google
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-4">
                <div className="flex items-baseline justify-between border-b border-[#E5DDD0] pb-3">
                  <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
                    {emailMode === 'signin'
                      ? 'Student Password Sign-In'
                      : 'Register Student Account'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      clearMessages();
                      setEmailMode((m) => (m === 'signin' ? 'register' : 'signin'));
                    }}
                    className="text-xs font-medium text-[#7F1D1D] underline"
                  >
                    {emailMode === 'signin' ? 'Need to set a password?' : 'Already have a password?'}
                  </button>
                </div>

                {emailMode === 'register' && (
                  <div>
                    <label
                      htmlFor="portal-name"
                      className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]"
                    >
                      Student Full Name
                    </label>
                    <input
                      id="portal-name"
                      type="text"
                      required
                      value={fullNameInput}
                      onChange={(e) => setFullNameInput(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm text-[#1C1917]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="portal-email"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]"
                  >
                    Registered Email
                  </label>
                  <input
                    id="portal-email"
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="student@example.com"
                    className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm text-[#1C1917]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="portal-password"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]"
                  >
                    Password
                  </label>
                  <input
                    id="portal-password"
                    type="password"
                    required
                    minLength={6}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm text-[#1C1917]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="min-h-[44px] w-full bg-[#7F1D1D] px-6 py-3 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#991B1B] disabled:opacity-60"
                >
                  {authBusy
                    ? 'Please wait...'
                    : emailMode === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
                </button>
              </form>
            )}

            {authError && (
              <p
                role="alert"
                className="mt-4 border border-[#7F1D1D]/30 bg-[#7F1D1D]/5 p-3.5 text-xs leading-relaxed text-[#7F1D1D]"
              >
                {authError}
              </p>
            )}
            {infoNotice && (
              <p className="mt-4 border border-[#92400E]/30 bg-[#F2ECE2] p-3.5 text-xs leading-relaxed text-[#1C1917]">
                {infoNotice}
              </p>
            )}
          </div>

          {/* How the LMS Works */}
          <aside className="border border-[#E5DDD0] bg-white p-8 lg:col-span-6">
            <h3 className="border-b border-[#E5DDD0] pb-4 font-serif text-2xl font-semibold text-[#1C1917]">
              Inside Your Bharatanatyam LMS
            </h3>
            <ol className="mt-6 divide-y divide-[#E5DDD0]">
              <li className="flex gap-4 py-4">
                <span className="font-serif text-lg font-semibold text-[#92400E] tabular-nums">
                  01
                </span>
                <div>
                    <h4 className="font-medium text-[#1C1917]">Structured 12-Level Theory & Notes</h4>
                    <p className="mt-1 text-sm leading-relaxed text-[#57534E]">
                      Study notes, slokas, mudra meanings, and view-only study PDFs are organized
                      by level (1–12) plus dedicated Junior & Senior Karnataka State Exam tracks.
                    </p>
                </div>
              </li>
              <li className="flex gap-4 py-4">
                <span className="font-serif text-lg font-semibold text-[#92400E] tabular-nums">
                  02
                </span>
                <div>
                  <h4 className="font-medium text-[#1C1917]">Lesson Completion Tracking</h4>
                  <p className="mt-1 text-sm leading-relaxed text-[#57534E]">
                    Mark each Theory, Sloka, or Exam Prep chapter complete as you study and track
                    your progress across every phase.
                  </p>
                </div>
              </li>
              <li className="flex gap-4 py-4">
                <span className="font-serif text-lg font-semibold text-[#92400E] tabular-nums">
                  03
                </span>
                <div>
                  <h4 className="font-medium text-[#1C1917]">Written Theory & Guru Feedback</h4>
                  <p className="mt-1 text-sm leading-relaxed text-[#57534E]">
                    Submit written theory answers and exam mock exercises directly in the portal and
                    receive feedback from Vidushi Nagamani H N.
                  </p>
                </div>
              </li>
            </ol>
          </aside>
        </div>
      ) : !user.emailVerified ? (
        /* EMAIL VERIFICATION PENDING */
        <div className="border border-[#E5DDD0] bg-white p-8">
          <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
            Verify Your Email to Continue
          </h3>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#57534E]">
            Signed in as <strong className="text-[#1C1917]">{user.email}</strong>. To protect
            student textbooks and records, please click the verification link sent to your email
            inbox, then click Refresh Status.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void refreshMembership()}
              className="inline-flex min-h-[44px] items-center gap-2 bg-[#7F1D1D] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#991B1B]"
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>Refresh Status</span>
            </button>
            <button
              type="button"
              onClick={() => void resendVerificationEmail()}
              className="inline-flex min-h-[44px] items-center border border-[#E5DDD0] bg-[#FAF7F2] px-5 py-2.5 text-sm font-medium text-[#1C1917] hover:border-[#7F1D1D]"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex min-h-[44px] items-center border border-[#E5DDD0] px-5 py-2.5 text-sm text-[#57534E] hover:text-[#1C1917]"
            >
              Sign Out
            </button>
          </div>
          {infoNotice && <p className="mt-4 text-xs text-[#92400E]">{infoNotice}</p>}
          {authError && <p className="mt-4 text-xs text-[#7F1D1D]">{authError}</p>}
        </div>
      ) : (
        /* SIGNED IN & VERIFIED */
        <div className="space-y-8">
          {/* Account Header Bar */}
          <div className="flex flex-col justify-between gap-4 border border-[#E5DDD0] bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#92400E]">
                {isAdmin
                  ? 'Guru & Administrator Workspace'
                  : studentProfile
                  ? `Enrolled Learner · Level ${studentProfile.level}${
                      studentProfile.examTier !== 'none'
                        ? ` · ${STUDENT_EXAM_LABELS[studentProfile.examTier]}`
                        : ''
                    }`
                  : 'Account Signed In'}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
                {user.displayName || studentProfile?.displayName || user.email}
              </h3>
              <p className="mt-0.5 text-xs text-[#57534E]">
                {user.email}
                {studentProfile ? ` · ${studentProfile.batch}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setGuruPreviewStudentMode((prev) => !prev)}
                  className={`inline-flex min-h-[40px] items-center border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    guruPreviewStudentMode
                      ? 'border-[#7F1D1D] bg-[#7F1D1D] text-[#FAF7F2]'
                      : 'border-[#E5DDD0] bg-[#FAF7F2] text-[#1C1917] hover:border-[#7F1D1D]'
                  }`}
                >
                  {guruPreviewStudentMode ? 'Back to Guru Authoring' : 'Preview Student LMS'}
                </button>
              )}
              <button
                type="button"
                onClick={() => void refreshMembership()}
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#7F1D1D] whitespace-nowrap"
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Sync Level</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5DDD0] bg-white px-4 py-2 text-xs font-medium text-[#57534E] hover:border-[#7F1D1D] hover:text-[#7F1D1D] whitespace-nowrap"
              >
                <LogOut size={14} aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {portalStatusMsg && (
            <div className="flex items-center gap-2 border border-[#14532D]/30 bg-[#14532D]/5 px-4 py-3 text-sm text-[#14532D]">
              <Check size={16} aria-hidden="true" />
              <span>{portalStatusMsg}</span>
            </div>
          )}
          {portalErrorMsg && (
            <div
              role="alert"
              className="border border-[#7F1D1D]/30 bg-[#7F1D1D]/5 px-4 py-3 text-sm text-[#7F1D1D]"
            >
              {portalErrorMsg}
            </div>
          )}

          {/* GURU AUTHORING WORKSPACE */}
          {isAdmin && !guruPreviewStudentMode && (
            <GuruLmsWorkspace
              userUid={user.uid}
              catalogBooks={catalogBooks}
              openedBook={openedBook}
              photos={photos}
              enrollments={enrollments}
              studentProfiles={studentProfiles}
              lessonProgress={lessonProgress}
              announcements={announcements}
              assignments={assignments}
              allSubmissions={submissions}
              inquiries={inquiries}
              onClearOpenedBook={() => setOpenedBook(null)}
              onStatusMessage={setPortalStatusMsg}
              onErrorMessage={setPortalErrorMsg}
            />
          )}

          {/* AWAITING LEVEL ASSIGNMENT */}
          {!isAdmin && !profileLoading && !enrollment && (
            <div className="border border-[#E5DDD0] bg-white p-8">
              <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
                Awaiting Guru Level Assignment
              </h3>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#57534E]">
                Your account (<strong className="text-[#1C1917]">{user.email}</strong>) is signed
                in, but has not yet been assigned to a Bharatanatyam level. Please ask Vidushi
                Nagamani H N to register your email under your current level, then click Sync Level.
              </p>
            </div>
          )}

          {/* PAUSED ENROLLMENT NOTICE */}
          {!isAdmin && !profileLoading && enrollment && !enrollment.active && (
            <div className="border border-[#E5DDD0] bg-white p-8">
              <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
                Enrollment Currently Paused
              </h3>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#57534E]">
                Your Level {enrollment.assignedLevel} enrollment is currently marked as paused by the
                Guru. Please contact Vidushi Nagamani H N to reactivate access.
              </p>
            </div>
          )}

          {/* STUDENT LMS EXPERIENCE (Active Student or Guru Preview Mode) */}
          {((!isAdmin && hasActiveStudentAccess) || (isAdmin && guruPreviewStudentMode)) && (
            <StudentLmsView
              userUid={user.uid}
              userEmail={user.email ?? ''}
              userName={user.displayName ?? ''}
              isAdmin={isAdmin}
              studentProfile={studentProfile}
              catalogBooks={catalogBooks}
              openedBook={openedBook}
              bookLoadingId={bookLoadingId}
              pdfLoadingView={pdfLoadingView}
              pdfViewerUrl={pdfViewerUrl}
              lessonProgress={lessonProgress}
              announcements={announcements}
              assignments={assignments}
              mySubmissions={submissions}
              onOpenBook={handleOpenBook}
              onCloseReader={handleCloseReader}
              onViewPdf={handleViewPdf}
              onStatusMessage={setPortalStatusMsg}
              onErrorMessage={setPortalErrorMsg}
            />
          )}
        </div>
      )}
    </div>
  );
};
