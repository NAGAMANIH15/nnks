import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Download,
  ExternalLink,
  FileText,
  ImagePlus,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';
import {
  CURRICULUM_PHASES,
  GalleryCategory,
  INSTITUTION_INFO,
  WEEKLY_COMBINATIONS,
} from '../../data/brochureData';
import {
  OperationType,
  assemblePdfChunksToBlobUrl,
  compressImageToDataUrl,
  db,
  generateDocId,
  handleFirestoreError,
  readPdfToChunks,
} from '../../lib/firebase';
import { SectionHeader } from '../SectionHeader';

const ALL_LEVELS = CURRICULUM_PHASES.flatMap((phase) =>
  phase.levels.map((lvl) => ({
    levelNumber: Number(lvl.number),
    label: `Level ${Number(lvl.number)} · ${lvl.name}`,
    phaseLabel: `${phase.phaseNumber}: ${phase.title}`,
  }))
);

interface CatalogBook {
  id: string;
  title: string;
  level: number;
  phaseLabel: string;
  summary: string;
  hasPdf: boolean;
  pdfFileName?: string;
  published: boolean;
  examOnly: boolean;
}

interface OpenedBookContent {
  book: CatalogBook;
  studyNotes: string;
  externalUrl?: string;
  pdfChunkCount: number;
  pdfFileName?: string;
}

interface UploadedPhoto {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, 'all' | 'brochure'>;
  categoryLabel: string;
  description: string;
  attribution: string;
  imageDataUrl: string;
  published: boolean;
}

interface GuruEnrollment {
  id: string;
  studentEmail: string;
  studentName: string;
  assignedLevel: number;
  batch: string;
  active: boolean;
  examEligible: boolean;
}

interface InquiryItem {
  id: string;
  studentName: string;
  contact: string;
  bracket: string;
  batch: string;
  notes?: string;
  status: 'new' | 'reviewed';
}

type AdminTab = 'textbooks' | 'photos' | 'students' | 'inquiries';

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

  // Student & Textbook State
  const [catalogBooks, setCatalogBooks] = useState<CatalogBook[]>([]);
  const [openedBook, setOpenedBook] = useState<OpenedBookContent | null>(null);
  const [bookLoadingId, setBookLoadingId] = useState<string | null>(null);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [portalStatusMsg, setPortalStatusMsg] = useState<string | null>(null);
  const [portalErrorMsg, setPortalErrorMsg] = useState<string | null>(null);

  // Guru Admin Workspace State
  const [adminTab, setAdminTab] = useState<AdminTab>('textbooks');
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [enrollments, setEnrollments] = useState<GuruEnrollment[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);

  // Textbook Publish Form
  const [bookTitle, setBookTitle] = useState('');
  const [bookLevel, setBookLevel] = useState(1);
  const [bookSummary, setBookSummary] = useState('');
  const [bookNotes, setBookNotes] = useState('');
  const [bookExternalUrl, setBookExternalUrl] = useState('');
  const [bookPdfFile, setBookPdfFile] = useState<File | null>(null);
  const [bookExamOnly, setBookExamOnly] = useState(false);
  const [bookSaving, setBookSaving] = useState(false);

  // Photo Upload Form
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCategory, setPhotoCategory] = useState<'performances' | 'costume' | 'research'>(
    'performances'
  );
  const [photoDesc, setPhotoDesc] = useState('');
  const [photoAttr, setPhotoAttr] = useState('NNKS Studio · Bengaluru');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoSaving, setPhotoSaving] = useState(false);

  // Student Registration Form
  const [stuEmail, setStuEmail] = useState('');
  const [stuName, setStuName] = useState('');
  const [stuLevel, setStuLevel] = useState(1);
  const [stuBatch, setStuBatch] = useState(WEEKLY_COMBINATIONS[0]);
  const [stuExamEligible, setStuExamEligible] = useState(false);
  const [stuSaving, setStuSaving] = useState(false);

  // Filters
  const [rosterFilter, setRosterFilter] = useState<'all' | 'exam'>('all');
  const [libraryFilter, setLibraryFilter] = useState<'all' | 'exam'>('all');

  // Listen to textbookCatalog when signed in & verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setCatalogBooks([]);
      return;
    }

    const q = isAdmin
      ? query(collection(db, 'textbookCatalog'), orderBy('level', 'asc'))
      : query(collection(db, 'textbookCatalog'), where('published', '==', true));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: CatalogBook[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title),
              level: Number(data.level),
              phaseLabel: String(data.phaseLabel),
              summary: String(data.summary),
              hasPdf: Boolean(data.hasPdf),
              pdfFileName: data.pdfFileName ? String(data.pdfFileName) : undefined,
              published: Boolean(data.published),
              examOnly: Boolean(data.examOnly),
            };
          })
          .sort((a, b) => a.level - b.level);
        setCatalogBooks(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'textbookCatalog');
      }
    );

    return () => unsub();
  }, [authReady, user, isAdmin]);

  // Listen to admin-only collections when Guru is signed in
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setPhotos([]);
      setEnrollments([]);
      setInquiries([]);
      return;
    }

    const unsubPhotos = onSnapshot(
      query(collection(db, 'galleryPhotos'), orderBy('createdAt', 'desc')),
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
      query(collection(db, 'enrollments'), orderBy('assignedLevel', 'asc')),
      (snap) => {
        setEnrollments(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              studentEmail: String(data.studentEmail),
              studentName: String(data.studentName),
              assignedLevel: Number(data.assignedLevel),
              batch: String(data.batch),
              active: Boolean(data.active),
              examEligible: Boolean(data.examEligible),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'enrollments')
    );

    const unsubInquiries = onSnapshot(
      query(collection(db, 'admissionInquiries'), orderBy('createdAt', 'desc')),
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
      unsubInquiries();
    };
  }, [authReady, user, isAdmin]);

  const handleOpenBook = async (book: CatalogBook) => {
    setPortalErrorMsg(null);
    setPortalStatusMsg(null);
    setBookLoadingId(book.id);
    const path = `textbookContent/${book.id}`;
    try {
      const snap = await getDoc(doc(db, 'textbookContent', book.id));
      if (!snap.exists()) {
        setPortalErrorMsg('Textbook content is not yet uploaded for this entry.');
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

  const handleDownloadPdf = async (opened: OpenedBookContent) => {
    if (opened.pdfChunkCount <= 0) return;
    setPdfDownloading(true);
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
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = opened.pdfFileName || `${opened.book.title}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch (err) {
      setPortalErrorMsg(err instanceof Error ? err.message : 'Unable to assemble PDF file.');
    } finally {
      setPdfDownloading(false);
    }
  };

  const handlePublishTextbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setPortalErrorMsg(null);
    setPortalStatusMsg(null);

    const title = bookTitle.trim().slice(0, 160);
    const summary = bookSummary.trim().slice(0, 600);
    const studyNotes = bookNotes.trim().slice(0, 40000);
    const externalUrl = bookExternalUrl.trim().slice(0, 500);

    if (title.length < 2 || summary.length < 2) {
      setPortalErrorMsg('Please enter both a textbook title and brief summary.');
      return;
    }

    const levelMeta = ALL_LEVELS.find((l) => l.levelNumber === bookLevel) ?? ALL_LEVELS[0];
    setBookSaving(true);
    const bookId = generateDocId(`lvl${bookLevel}_book`);

    try {
      let pdfChunks: string[] = [];
      if (bookPdfFile) {
        pdfChunks = await readPdfToChunks(bookPdfFile);
      }

      const catalogPayload: Record<string, unknown> = {
        title,
        level: bookLevel,
        phaseLabel: levelMeta.phaseLabel,
        summary,
        hasPdf: pdfChunks.length > 0,
        published: true,
        examOnly: bookExamOnly,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (bookPdfFile) {
        catalogPayload.pdfFileName = bookPdfFile.name.slice(0, 160);
      }

      try {
        await setDoc(doc(db, 'textbookCatalog', bookId), catalogPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `textbookCatalog/${bookId}`);
      }

      const contentPayload: Record<string, unknown> = {
        level: bookLevel,
        examOnly: bookExamOnly,
        studyNotes: studyNotes || summary,
        pdfChunkCount: pdfChunks.length,
        authorId: user.uid,
        updatedAt: serverTimestamp(),
      };
      if (externalUrl) {
        contentPayload.externalUrl = externalUrl;
      }
      if (bookPdfFile) {
        contentPayload.pdfFileName = bookPdfFile.name.slice(0, 160);
      }

      try {
        await setDoc(doc(db, 'textbookContent', bookId), contentPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `textbookContent/${bookId}`);
      }

      for (let i = 0; i < pdfChunks.length; i++) {
        const chunkPath = `textbookContent/${bookId}/chunks/${i}`;
        try {
          await setDoc(doc(db, 'textbookContent', bookId, 'chunks', String(i)), {
            chunkIndex: i,
            level: bookLevel,
            data: pdfChunks[i],
            authorId: user.uid,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, chunkPath);
        }
      }

      setBookTitle('');
      setBookSummary('');
      setBookNotes('');
      setBookExternalUrl('');
      setBookPdfFile(null);
      setBookExamOnly(false);
      setPortalStatusMsg(
        `Published "${title}" for Level ${bookLevel}${bookExamOnly ? ' (Exam Students Only)' : ''}.`
      );
    } catch (err) {
      setPortalErrorMsg(err instanceof Error ? err.message : 'Failed to publish textbook.');
    } finally {
      setBookSaving(false);
    }
  };

  const handleDeleteTextbook = async (book: CatalogBook) => {
    if (!isAdmin) return;
    setPortalErrorMsg(null);
    try {
      await deleteDoc(doc(db, 'textbookContent', book.id));
      await deleteDoc(doc(db, 'textbookCatalog', book.id));
      if (openedBook?.book.id === book.id) {
        setOpenedBook(null);
      }
      setPortalStatusMsg(`Removed "${book.title}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `textbookCatalog/${book.id}`);
    }
  };

  const handleUploadPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setPortalErrorMsg(null);
    setPortalStatusMsg(null);

    if (!photoFile) {
      setPortalErrorMsg('Please select an image file to upload.');
      return;
    }

    const title = photoTitle.trim().slice(0, 140);
    const description = photoDesc.trim().slice(0, 500);
    const attribution = photoAttr.trim().slice(0, 120) || 'NNKS Studio · Bengaluru';
    if (title.length < 2 || description.length < 2) {
      setPortalErrorMsg('Please enter both a photo title and description.');
      return;
    }

    const categoryLabelMap = {
      performances: 'Student Performances',
      costume: 'Costume & Makeup',
      research: 'Research & Textbooks',
    };

    setPhotoSaving(true);
    const photoId = generateDocId('photo');
    try {
      const imageDataUrl = await compressImageToDataUrl(photoFile);
      await setDoc(doc(db, 'galleryPhotos', photoId), {
        title,
        category: photoCategory,
        categoryLabel: categoryLabelMap[photoCategory],
        description,
        attribution,
        imageDataUrl,
        published: true,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setPhotoTitle('');
      setPhotoDesc('');
      setPhotoFile(null);
      setPortalStatusMsg(`Uploaded "${title}" to the public Visual Journey gallery.`);
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{')) {
        throw err;
      }
      setPortalErrorMsg(err instanceof Error ? err.message : 'Failed to upload photo.');
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleTogglePhotoPublished = async (photo: UploadedPhoto) => {
    if (!isAdmin) return;
    const path = `galleryPhotos/${photo.id}`;
    try {
      await updateDoc(doc(db, 'galleryPhotos', photo.id), {
        published: !photo.published,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeletePhoto = async (photo: UploadedPhoto) => {
    if (!isAdmin) return;
    const path = `galleryPhotos/${photo.id}`;
    try {
      await deleteDoc(doc(db, 'galleryPhotos', photo.id));
      setPortalStatusMsg(`Deleted photo "${photo.title}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleRegisterStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setPortalErrorMsg(null);
    setPortalStatusMsg(null);

    const normalizedEmail = stuEmail.trim().toLowerCase().slice(0, 200);
    const cleanName = stuName.trim().slice(0, 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setPortalErrorMsg('Please enter a valid student email address.');
      return;
    }
    if (cleanName.length < 2) {
      setPortalErrorMsg('Please enter the student full name.');
      return;
    }

    setStuSaving(true);
    const enrollId = generateDocId('enr');
    try {
      await setDoc(doc(db, 'enrollments', enrollId), {
        studentEmail: normalizedEmail,
        studentName: cleanName,
        assignedLevel: stuLevel,
        batch: stuBatch,
        active: true,
        examEligible: stuExamEligible,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: user.uid,
      });

      setStuEmail('');
      setStuName('');
      setStuExamEligible(false);
      setPortalStatusMsg(
        `Registered ${cleanName} (${normalizedEmail}) for Level ${stuLevel}${
          stuExamEligible ? ' as an Exam Student' : ''
        }.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `enrollments/${enrollId}`);
    } finally {
      setStuSaving(false);
    }
  };

  const handleUpdateStudentLevel = async (item: GuruEnrollment, newLevel: number) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'enrollments', item.id), {
        assignedLevel: newLevel,
        updatedAt: serverTimestamp(),
      });
      setPortalStatusMsg(`Updated ${item.studentName} to Level ${newLevel}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enrollments/${item.id}`);
    }
  };

  const handleToggleStudentActive = async (item: GuruEnrollment) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'enrollments', item.id), {
        active: !item.active,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enrollments/${item.id}`);
    }
  };

  const handleToggleStudentExam = async (item: GuruEnrollment) => {
    if (!isAdmin) return;
    const nextExam = !item.examEligible;
    try {
      await updateDoc(doc(db, 'enrollments', item.id), {
        examEligible: nextExam,
        updatedAt: serverTimestamp(),
      });
      setPortalStatusMsg(
        nextExam
          ? `${item.studentName} marked as an Exam Student.`
          : `${item.studentName} moved to Regular student access.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enrollments/${item.id}`);
    }
  };

  const handleDeleteEnrollment = async (item: GuruEnrollment) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'enrollments', item.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `enrollments/${item.id}`);
    }
  };

  const handleToggleInquiryStatus = async (inq: InquiryItem) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'admissionInquiries', inq.id), {
        status: inq.status === 'new' ? 'reviewed' : 'new',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `admissionInquiries/${inq.id}`);
    }
  };

  const handleDeleteInquiry = async (inq: InquiryItem) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'admissionInquiries', inq.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admissionInquiries/${inq.id}`);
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

  const effectiveLevel = isAdmin ? 12 : studentProfile?.active ? studentProfile.level : 0;
  const isExamEligible = isAdmin || Boolean(studentProfile?.active && studentProfile.examEligible);
  const examStudentCount = enrollments.filter((e) => e.examEligible).length;
  const filteredEnrollments =
    rosterFilter === 'exam' ? enrollments.filter((e) => e.examEligible) : enrollments;
  const visibleCatalogBooks = catalogBooks
    .filter((book) => isAdmin || !book.examOnly || isExamEligible)
    .filter((book) => (libraryFilter === 'exam' ? book.examOnly : true));

  return (
    <div className="space-y-12">
      <SectionHeader
        kicker="Student & Guru Portal"
        title="Chintana Library & Studio Portal"
        subtitle="Level-based textbooks, student accounts, and gallery publishing"
      />

      {!authReady ? (
        <div className="border border-[#E5DDD0] bg-white p-10 text-center text-sm text-[#57534E]">
          Loading portal session...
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
                    Students registered by Vidushi Nagamani H N can sign in with their Google
                    account to immediately access textbooks unlocked for their level. The Guru may
                    sign in with <span className="font-medium text-[#1C1917]">{INSTITUTION_INFO.email.replace('kalashale', 'kalashaale')}</span> or the registered admin account.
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
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <div className="flex items-baseline justify-between border-b border-[#E5DDD0] pb-3">
                  <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
                    {emailMode === 'signin' ? 'Student Password Sign-In' : 'Register Student Account'}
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
                    <label htmlFor="portal-name" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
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
                  <label htmlFor="portal-email" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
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
                  <label htmlFor="portal-password" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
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
              <p role="alert" className="mt-4 border border-[#7F1D1D]/30 bg-[#7F1D1D]/5 p-3.5 text-xs leading-relaxed text-[#7F1D1D]">
                {authError}
              </p>
            )}
            {infoNotice && (
              <p className="mt-4 border border-[#92400E]/30 bg-[#F2ECE2] p-3.5 text-xs leading-relaxed text-[#1C1917]">
                {infoNotice}
              </p>
            )}
          </div>

          {/* How Level Access Works */}
          <aside className="border border-[#E5DDD0] bg-white p-8 lg:col-span-6">
            <h3 className="border-b border-[#E5DDD0] pb-4 font-serif text-2xl font-semibold text-[#1C1917]">
              How Level-Based Textbook Access Works
            </h3>
            <ol className="mt-6 divide-y divide-[#E5DDD0]">
              <li className="flex gap-4 py-4">
                <span className="font-serif text-lg font-semibold text-[#92400E] tabular-nums">
                  01
                </span>
                <div>
                  <h4 className="font-medium text-[#1C1917]">Guru Registration</h4>
                  <p className="mt-1 text-sm leading-relaxed text-[#57534E]">
                    Vidushi Nagamani H N registers each student’s email in the portal and assigns
                    their current Bharatanatyam level (Levels 1–12).
                  </p>
                </div>
              </li>
              <li className="flex gap-4 py-4">
                <span className="font-serif text-lg font-semibold text-[#92400E] tabular-nums">
                  02
                </span>
                <div>
                  <h4 className="font-medium text-[#1C1917]">Verified Student Sign-In</h4>
                  <p className="mt-1 text-sm leading-relaxed text-[#57534E]">
                    Sign in using Google (ready immediately) or Email & Password once enabled in your
                    Firebase project.
                  </p>
                </div>
              </li>
              <li className="flex gap-4 py-4">
                <span className="font-serif text-lg font-semibold text-[#92400E] tabular-nums">
                  03
                </span>
                <div>
                  <h4 className="font-medium text-[#1C1917]">Automatic Level Unlock</h4>
                  <p className="mt-1 text-sm leading-relaxed text-[#57534E]">
                    Database security rules restrict textbook study notes and PDF downloads strictly
                    to levels at or below your enrolled level.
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
        <div className="space-y-10">
          {/* Account Header Bar */}
          <div className="flex flex-col justify-between gap-4 border border-[#E5DDD0] bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#92400E]">
                {isAdmin
                  ? 'Guru & Administrator Workspace'
                  : studentProfile
                  ? `Registered Student · Level ${studentProfile.level}${
                      studentProfile.examEligible ? ' · Exam Student' : ''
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

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void refreshMembership()}
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#7F1D1D]"
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Sync Level</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5DDD0] bg-white px-4 py-2 text-xs font-medium text-[#57534E] hover:border-[#7F1D1D] hover:text-[#7F1D1D]"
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
            <div role="alert" className="border border-[#7F1D1D]/30 bg-[#7F1D1D]/5 px-4 py-3 text-sm text-[#7F1D1D]">
              {portalErrorMsg}
            </div>
          )}

          {/* GURU ADMIN MANAGEMENT WORKSPACE */}
          {isAdmin && (
            <section aria-label="Guru Studio Management" className="space-y-8 border border-[#E5DDD0] bg-white p-6 sm:p-8">
              <div
                className="flex flex-wrap gap-1.5 border border-[#E5DDD0] bg-[#F2ECE2] p-1.5"
                role="tablist"
              >
                {(
                  [
                    { id: 'textbooks', label: 'Publish Textbooks', icon: BookOpen },
                    { id: 'photos', label: 'Upload Gallery Photos', icon: ImagePlus },
                    { id: 'students', label: 'Registered Students', icon: Users },
                    { id: 'inquiries', label: `Inquiries (${inquiries.length})`, icon: FileText },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = adminTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setAdminTab(t.id)}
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

              {/* TAB 1: PUBLISH TEXTBOOKS */}
              {adminTab === 'textbooks' && (
                <div className="grid gap-10 lg:grid-cols-12">
                  <form onSubmit={handlePublishTextbook} className="space-y-4 lg:col-span-6">
                    <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                      Add Level-Wise Textbook / Notes
                    </h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="book-title" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                          Textbook Title
                        </label>
                        <input
                          id="book-title"
                          type="text"
                          required
                          maxLength={160}
                          value={bookTitle}
                          onChange={(e) => setBookTitle(e.target.value)}
                          placeholder="e.g., Moolika Adavu Primer"
                          className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="book-level" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                          Assigned Level (1–12)
                        </label>
                        <select
                          id="book-level"
                          value={bookLevel}
                          onChange={(e) => setBookLevel(Number(e.target.value))}
                          className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                        >
                          {ALL_LEVELS.map((l) => (
                            <option key={l.levelNumber} value={l.levelNumber}>
                              {l.label} ({l.phaseLabel})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="book-summary" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                        Syllabus Summary
                      </label>
                      <input
                        id="book-summary"
                        type="text"
                        required
                        maxLength={600}
                        value={bookSummary}
                        onChange={(e) => setBookSummary(e.target.value)}
                        placeholder="Short overview shown to students..."
                        className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="book-notes" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                        Study Notes & Slokas (Optional if PDF attached)
                      </label>
                      <textarea
                        id="book-notes"
                        rows={4}
                        maxLength={40000}
                        value={bookNotes}
                        onChange={(e) => setBookNotes(e.target.value)}
                        placeholder="Paste chapter notes, Asamyuta Hasta slokas, or exam questions..."
                        className="mt-1.5 w-full border border-[#E5DDD0] bg-[#FAF7F2] p-3.5 text-sm"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="book-pdf" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                          Upload PDF (Up to 3.8 MB)
                        </label>
                        <input
                          id="book-pdf"
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={(e) => setBookPdfFile(e.target.files?.[0] ?? null)}
                          className="mt-1.5 block w-full border border-[#E5DDD0] bg-[#FAF7F2] p-2 text-xs text-[#57534E]"
                        />
                      </div>
                      <div>
                        <label htmlFor="book-url" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                          Or External Link (Optional)
                        </label>
                        <input
                          id="book-url"
                          type="url"
                          maxLength={500}
                          value={bookExternalUrl}
                          onChange={(e) => setBookExternalUrl(e.target.value)}
                          placeholder="https://drive.google.com/..."
                          className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                        />
                      </div>
                    </div>

                    <label
                      htmlFor="book-exam-only"
                      className="flex cursor-pointer items-start gap-3 border border-[#E5DDD0] bg-[#FAF7F2] p-3.5"
                    >
                      <input
                        id="book-exam-only"
                        type="checkbox"
                        checked={bookExamOnly}
                        onChange={(e) => setBookExamOnly(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#7F1D1D]"
                      />
                      <span className="text-xs leading-relaxed text-[#57534E]">
                        <strong className="block text-[#1C1917]">
                          Exam Students Only (Karnataka State Exam Prep)
                        </strong>
                        Restrict these notes and PDF strictly to students marked as Exam Students
                        (choose Level 1 to share with all exam students across levels).
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={bookSaving}
                      className="inline-flex min-h-[44px] items-center gap-2 bg-[#7F1D1D] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#991B1B] disabled:opacity-60"
                    >
                      <Plus size={16} aria-hidden="true" />
                      <span>{bookSaving ? 'Publishing...' : 'Publish Textbook'}</span>
                    </button>
                  </form>

                  <div className="space-y-4 lg:col-span-6">
                    <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                      Published Textbooks ({catalogBooks.length})
                    </h4>
                    {catalogBooks.length === 0 ? (
                      <p className="border border-[#E5DDD0] bg-[#FAF7F2] p-6 text-sm text-[#57534E]">
                        No textbooks uploaded yet. Use the form to publish your first Nrutya Noopura
                        Chintana textbook.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#E5DDD0] border border-[#E5DDD0]">
                        {catalogBooks.map((b) => (
                          <li key={b.id} className="flex items-start justify-between gap-4 p-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#92400E] tabular-nums">
                                  Level {b.level} · {b.phaseLabel}
                                </p>
                                {b.examOnly && (
                                  <span className="border border-[#7F1D1D]/40 bg-[#7F1D1D]/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7F1D1D]">
                                    Exam Students Only
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 font-serif text-lg font-semibold text-[#1C1917]">
                                {b.title}
                              </p>
                              <p className="mt-1 text-xs text-[#57534E]">{b.summary}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteTextbook(b)}
                              aria-label={`Delete ${b.title}`}
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-[#E5DDD0] text-[#57534E] hover:border-[#7F1D1D] hover:text-[#7F1D1D]"
                            >
                              <Trash2 size={15} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: UPLOAD GALLERY PHOTOS */}
              {adminTab === 'photos' && (
                <div className="grid gap-10 lg:grid-cols-12">
                  <form onSubmit={handleUploadPhoto} className="space-y-4 lg:col-span-5">
                    <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                      Upload Photo to Gallery
                    </h4>
                    <div>
                      <label htmlFor="photo-file" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                        Select Picture (Auto-compressed for Free Tier)
                      </label>
                      <input
                        id="photo-file"
                        type="file"
                        accept="image/*"
                        required
                        onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                        className="mt-1.5 block w-full border border-[#E5DDD0] bg-[#FAF7F2] p-2.5 text-xs text-[#57534E]"
                      />
                    </div>
                    <div>
                      <label htmlFor="photo-title" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                        Photo Title
                      </label>
                      <input
                        id="photo-title"
                        type="text"
                        required
                        maxLength={140}
                        value={photoTitle}
                        onChange={(e) => setPhotoTitle(e.target.value)}
                        placeholder="e.g., Gokulam Annual Stage Recital"
                        className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="photo-cat" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                        Gallery Category
                      </label>
                      <select
                        id="photo-cat"
                        value={photoCategory}
                        onChange={(e) =>
                          setPhotoCategory(e.target.value as UploadedPhoto['category'])
                        }
                        className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                      >
                        <option value="performances">Student Performances</option>
                        <option value="costume">Costume & Makeup</option>
                        <option value="research">Research & Textbooks</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="photo-desc" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                        Caption / Description
                      </label>
                      <textarea
                        id="photo-desc"
                        rows={3}
                        required
                        maxLength={500}
                        value={photoDesc}
                        onChange={(e) => setPhotoDesc(e.target.value)}
                        className="mt-1.5 w-full border border-[#E5DDD0] bg-[#FAF7F2] p-3 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="photo-attr" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                        Attribution
                      </label>
                      <input
                        id="photo-attr"
                        type="text"
                        maxLength={120}
                        value={photoAttr}
                        onChange={(e) => setPhotoAttr(e.target.value)}
                        className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={photoSaving}
                      className="inline-flex min-h-[44px] items-center gap-2 bg-[#7F1D1D] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#991B1B] disabled:opacity-60"
                    >
                      <ImagePlus size={16} aria-hidden="true" />
                      <span>{photoSaving ? 'Uploading...' : 'Upload to Gallery'}</span>
                    </button>
                  </form>

                  <div className="space-y-4 lg:col-span-7">
                    <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                      Uploaded Studio Photos ({photos.length})
                    </h4>
                    {photos.length === 0 ? (
                      <p className="border border-[#E5DDD0] bg-[#FAF7F2] p-6 text-sm text-[#57534E]">
                        No custom photos uploaded yet. Uploaded photos appear immediately in the
                        public Visual Journey gallery.
                      </p>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {photos.map((p) => (
                          <div key={p.id} className="border border-[#E5DDD0] bg-[#FAF7F2] p-3">
                            <img
                              src={p.imageDataUrl}
                              alt={p.title}
                              className="aspect-[4/3] w-full object-cover"
                            />
                            <p className="mt-2.5 font-serif text-lg font-semibold text-[#1C1917]">
                              {p.title}
                            </p>
                            <p className="text-xs text-[#57534E]">
                              {p.categoryLabel} · {p.published ? 'Published' : 'Hidden'}
                            </p>
                            <div className="mt-3 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => void handleTogglePhotoPublished(p)}
                                className="border border-[#E5DDD0] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#7F1D1D]"
                              >
                                {p.published ? 'Hide' : 'Publish'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeletePhoto(p)}
                                className="border border-[#E5DDD0] bg-white px-3 py-1.5 text-xs font-medium text-[#7F1D1D] hover:bg-[#7F1D1D] hover:text-white"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: REGISTERED STUDENTS & LEVELS */}
              {adminTab === 'students' && (
                <div className="grid gap-10 lg:grid-cols-12">
                  <form onSubmit={handleRegisterStudent} className="space-y-4 lg:col-span-5">
                    <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                      Register Student & Level
                    </h4>
                    <p className="text-xs leading-relaxed text-[#57534E]">
                      Add a student’s email and assign their level (1–12). When they sign in with
                      Google using that email (or with Email & Password if enabled in Firebase
                      Console), their level textbooks unlock automatically.
                    </p>

                    <div>
                      <label htmlFor="stu-name" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                        Student Full Name
                      </label>
                      <input
                        id="stu-name"
                        type="text"
                        required
                        maxLength={120}
                        value={stuName}
                        onChange={(e) => setStuName(e.target.value)}
                        className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="stu-email" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                        Student Email Address
                      </label>
                      <input
                        id="stu-email"
                        type="email"
                        required
                        maxLength={200}
                        value={stuEmail}
                        onChange={(e) => setStuEmail(e.target.value)}
                        placeholder="student@gmail.com"
                        className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="stu-level" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                          Assigned Level
                        </label>
                        <select
                          id="stu-level"
                          value={stuLevel}
                          onChange={(e) => setStuLevel(Number(e.target.value))}
                          className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                        >
                          {ALL_LEVELS.map((l) => (
                            <option key={l.levelNumber} value={l.levelNumber}>
                              {l.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="stu-batch" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                          Weekly Batch
                        </label>
                        <select
                          id="stu-batch"
                          value={stuBatch}
                          onChange={(e) => setStuBatch(e.target.value)}
                          className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                        >
                          {WEEKLY_COMBINATIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <label
                      htmlFor="stu-exam-eligible"
                      className="flex cursor-pointer items-start gap-3 border border-[#E5DDD0] bg-[#FAF7F2] p-3.5"
                    >
                      <input
                        id="stu-exam-eligible"
                        type="checkbox"
                        checked={stuExamEligible}
                        onChange={(e) => setStuExamEligible(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#7F1D1D]"
                      />
                      <span className="text-xs leading-relaxed text-[#57534E]">
                        <strong className="block text-[#1C1917]">
                          Exam Student (Taking Exams)
                        </strong>
                        Unlocks exam-only preparation notes and PDFs in addition to regular level
                        textbooks.
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={stuSaving}
                      className="inline-flex min-h-[44px] items-center gap-2 bg-[#7F1D1D] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#991B1B] disabled:opacity-60"
                    >
                      <UserPlus size={16} aria-hidden="true" />
                      <span>{stuSaving ? 'Saving...' : 'Authorize Student'}</span>
                    </button>

                    <div className="border border-[#E5DDD0] bg-[#FAF7F2] p-4 text-xs leading-relaxed text-[#57534E]">
                      <strong className="text-[#1C1917]">Optional Password Login:</strong> Google
                      Sign-In works right now with zero setup. If you also want students to sign in
                      with their own Email & Password, open Firebase Console → Authentication →
                      Sign-in method → enable <em>Email/Password</em>.
                    </div>
                  </form>

                  <div className="space-y-4 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                        Authorized Student Roster ({enrollments.length})
                      </h4>
                      <div className="flex border border-[#E5DDD0] bg-[#F2ECE2] p-1 text-xs">
                        <button
                          type="button"
                          onClick={() => setRosterFilter('all')}
                          className={`px-3 py-1.5 font-medium transition-colors ${
                            rosterFilter === 'all'
                              ? 'bg-white text-[#7F1D1D] shadow-xs'
                              : 'text-[#57534E] hover:text-[#1C1917]'
                          }`}
                        >
                          All ({enrollments.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setRosterFilter('exam')}
                          className={`px-3 py-1.5 font-medium transition-colors ${
                            rosterFilter === 'exam'
                              ? 'bg-white text-[#7F1D1D] shadow-xs'
                              : 'text-[#57534E] hover:text-[#1C1917]'
                          }`}
                        >
                          Exam Students ({examStudentCount})
                        </button>
                      </div>
                    </div>

                    {filteredEnrollments.length === 0 ? (
                      <p className="border border-[#E5DDD0] bg-[#FAF7F2] p-6 text-sm text-[#57534E]">
                        {rosterFilter === 'exam'
                          ? 'No students are marked as Exam Students yet. Mark any student below to grant exam-note access.'
                          : 'No students registered yet.'}
                      </p>
                    ) : (
                      <div className="overflow-x-auto border border-[#E5DDD0]">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-[#E5DDD0] bg-[#F2ECE2] uppercase tracking-[0.12em] text-[#57534E]">
                            <tr>
                              <th className="px-4 py-3 font-medium">Student</th>
                              <th className="px-4 py-3 font-medium">Level</th>
                              <th className="px-4 py-3 font-medium">Exam</th>
                              <th className="px-4 py-3 font-medium">Status</th>
                              <th className="px-4 py-3 text-right font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E5DDD0]">
                            {filteredEnrollments.map((item) => (
                              <tr key={item.id}>
                                <td className="px-4 py-3">
                                  <p className="font-medium text-[#1C1917]">{item.studentName}</p>
                                  <p className="text-[#57534E]">{item.studentEmail}</p>
                                </td>
                                <td className="px-4 py-3">
                                  <select
                                    aria-label={`Level for ${item.studentName}`}
                                    value={item.assignedLevel}
                                    onChange={(e) =>
                                      void handleUpdateStudentLevel(item, Number(e.target.value))
                                    }
                                    className="border border-[#E5DDD0] bg-[#FAF7F2] px-2 py-1 text-xs tabular-nums"
                                  >
                                    {ALL_LEVELS.map((l) => (
                                      <option key={l.levelNumber} value={l.levelNumber}>
                                        Level {l.levelNumber}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-4 py-3">
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleStudentExam(item)}
                                    className={`border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                                      item.examEligible
                                        ? 'border-[#7F1D1D]/40 bg-[#7F1D1D]/5 text-[#7F1D1D]'
                                        : 'border-[#E5DDD0] bg-[#FAF7F2] text-[#57534E] hover:border-[#7F1D1D]'
                                    }`}
                                  >
                                    {item.examEligible ? 'Exam Student' : 'Regular'}
                                  </button>
                                </td>
                                <td className="px-4 py-3">
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleStudentActive(item)}
                                    className={`border px-2.5 py-1 text-xs font-medium ${
                                      item.active
                                        ? 'border-[#14532D]/30 bg-[#14532D]/5 text-[#14532D]'
                                        : 'border-[#E5DDD0] bg-[#F2ECE2] text-[#57534E]'
                                    }`}
                                  >
                                    {item.active ? 'Active' : 'Paused'}
                                  </button>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteEnrollment(item)}
                                    className="text-xs font-medium text-[#7F1D1D] hover:underline"
                                  >
                                    Remove
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: ADMISSION INQUIRIES */}
              {adminTab === 'inquiries' && (
                <div className="space-y-4">
                  <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                    Submitted Admission Inquiries
                  </h4>
                  {inquiries.length === 0 ? (
                    <p className="border border-[#E5DDD0] bg-[#FAF7F2] p-6 text-sm text-[#57534E]">
                      No admission inquiries submitted yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E5DDD0] border border-[#E5DDD0]">
                      {inquiries.map((inq) => (
                        <div
                          key={inq.id}
                          className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                        >
                          <div>
                            <p className="font-serif text-lg font-semibold text-[#1C1917]">
                              {inq.studentName}
                            </p>
                            <p className="text-xs text-[#57534E]">
                              {inq.contact} · {inq.bracket} · {inq.batch}
                            </p>
                            {inq.notes && (
                              <p className="mt-1.5 text-xs italic text-[#57534E]">{inq.notes}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => void handleToggleInquiryStatus(inq)}
                              className={`border px-3 py-1.5 text-xs font-medium ${
                                inq.status === 'reviewed'
                                  ? 'border-[#14532D]/30 bg-[#14532D]/5 text-[#14532D]'
                                  : 'border-[#92400E]/30 bg-[#F2ECE2] text-[#92400E]'
                              }`}
                            >
                              {inq.status === 'reviewed' ? 'Reviewed' : 'Mark Reviewed'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteInquiry(inq)}
                              className="text-xs text-[#7F1D1D] hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* STUDENT LEVEL TEXTBOOK LIBRARY */}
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

          {(isAdmin || (studentProfile && studentProfile.active)) && (
            <section aria-labelledby="library-heading" className="space-y-6">
              <div className="flex flex-col gap-3 border-b border-[#E5DDD0] pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h3 id="library-heading" className="font-serif text-2xl font-semibold text-[#1C1917]">
                    Nrutya Noopura Chintana · Textbooks
                  </h3>
                  <p className="mt-1 text-sm text-[#57534E]">
                    {isAdmin
                      ? 'Previewing all 12 levels and exam-only notes as Guru'
                      : `Unlocked for Levels 1 through ${effectiveLevel}${
                          isExamEligible ? ' · Includes Exam Preparation Notes' : ''
                        }`}
                  </p>
                </div>

                {isExamEligible && (
                  <div className="flex border border-[#E5DDD0] bg-[#F2ECE2] p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setLibraryFilter('all')}
                      className={`px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                        libraryFilter === 'all'
                          ? 'bg-white text-[#7F1D1D] shadow-xs'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      All Materials
                    </button>
                    <button
                      type="button"
                      onClick={() => setLibraryFilter('exam')}
                      className={`px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                        libraryFilter === 'exam'
                          ? 'bg-white text-[#7F1D1D] shadow-xs'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      Exam Prep Only
                    </button>
                  </div>
                )}
              </div>

              {visibleCatalogBooks.length === 0 ? (
                <div className="border border-[#E5DDD0] bg-white p-8 text-sm text-[#57534E]">
                  {libraryFilter === 'exam'
                    ? 'No exam-only preparation notes have been published yet.'
                    : 'No textbooks have been published yet. Check back soon as Nrutya Noopura Chintana materials are uploaded.'}
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {visibleCatalogBooks.map((book) => {
                    const isUnlocked =
                      isAdmin ||
                      (book.level <= effectiveLevel && (!book.examOnly || isExamEligible));
                    return (
                      <article
                        key={book.id}
                        className="flex flex-col justify-between border border-[#E5DDD0] bg-white p-6"
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2 border-b border-[#E5DDD0] pb-3">
                            <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#92400E] tabular-nums">
                              Level {book.level}
                            </span>
                            <span className="text-xs text-[#57534E]">
                              {book.examOnly ? 'Exam Prep Only' : book.phaseLabel}
                            </span>
                          </div>
                          <h4 className="mt-4 font-serif text-2xl font-semibold text-[#1C1917]">
                            {book.title}
                          </h4>
                          <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                            {book.summary}
                          </p>
                        </div>

                        <div className="mt-6 border-t border-[#E5DDD0] pt-4">
                          {isUnlocked ? (
                            <button
                              type="button"
                              onClick={() => void handleOpenBook(book)}
                              disabled={bookLoadingId === book.id}
                              className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 bg-[#7F1D1D] px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#FAF7F2] hover:bg-[#991B1B]"
                            >
                              <BookOpen size={14} aria-hidden="true" />
                              <span>
                                {bookLoadingId === book.id ? 'Opening...' : 'Open Textbook'}
                              </span>
                            </button>
                          ) : (
                            <div className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#57534E] tabular-nums">
                              <Lock size={14} aria-hidden="true" />
                              <span>
                                {book.examOnly && !isExamEligible
                                  ? 'Exam Students Only'
                                  : `Unlocks at Level ${book.level}`}
                              </span>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Opened Textbook Reader */}
              {openedBook && (
                <div className="border border-[#E5DDD0] bg-white p-6 sm:p-8">
                  <div className="flex flex-col justify-between gap-4 border-b border-[#E5DDD0] pb-5 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#92400E] tabular-nums">
                        Level {openedBook.book.level} · {openedBook.book.phaseLabel}
                      </p>
                      <h4 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
                        {openedBook.book.title}
                      </h4>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {openedBook.pdfChunkCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleDownloadPdf(openedBook)}
                          disabled={pdfDownloading}
                          className="inline-flex min-h-[40px] items-center gap-2 bg-[#7F1D1D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#991B1B]"
                        >
                          <Download size={14} aria-hidden="true" />
                          <span>{pdfDownloading ? 'Preparing PDF...' : 'Download PDF'}</span>
                        </button>
                      )}
                      {openedBook.externalUrl && (
                        <a
                          href={openedBook.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#7F1D1D]"
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                          <span>Open Reference Link</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setOpenedBook(null)}
                        className="min-h-[40px] border border-[#E5DDD0] px-4 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917]"
                      >
                        Close Reader
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 max-w-prose whitespace-pre-wrap text-[15px] leading-[1.8] text-[#1C1917]">
                    {openedBook.studyNotes}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
};
