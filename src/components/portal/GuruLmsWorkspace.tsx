import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  ClipboardList,
  Edit3,
  ExternalLink,
  FileText,
  ImagePlus,
  Plus,
  Send,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { StudentExamTier, StudentProfileData } from '../../contexts/FirebaseAuthContext';
import { WEEKLY_COMBINATIONS } from '../../data/brochureData';
import {
  compressImageToDataUrl,
  db,
  generateDocId,
  handleFirestoreError,
  OperationType,
  readPdfToChunks,
} from '../../lib/firebase';
import {
  ALL_LEVELS,
  AnnouncementAudience,
  AnnouncementItem,
  ASSIGNMENT_TYPE_LABELS,
  AssignmentItem,
  AssignmentSubmissionItem,
  AssignmentType,
  AUDIENCE_LABELS,
  BOOK_BADGE_LABELS,
  BOOK_EXAM_LABELS,
  BookExamTier,
  canTierAccessBook,
  CatalogBook,
  GuruEnrollment,
  InquiryItem,
  LESSON_TYPE_LABELS,
  LessonProgressItem,
  LessonType,
  OpenedBookContent,
  safeExternalHref,
  STUDENT_EXAM_LABELS,
  UploadedPhoto,
} from './lmsTypes';

type AdminTab = 'lessons' | 'assignments' | 'notices' | 'students' | 'photos' | 'inquiries';

interface GuruLmsWorkspaceProps {
  userUid: string;
  catalogBooks: CatalogBook[];
  openedBook: OpenedBookContent | null;
  photos: UploadedPhoto[];
  enrollments: GuruEnrollment[];
  studentProfiles: StudentProfileData[];
  lessonProgress: LessonProgressItem[];
  announcements: AnnouncementItem[];
  assignments: AssignmentItem[];
  allSubmissions: AssignmentSubmissionItem[];
  inquiries: InquiryItem[];
  onClearOpenedBook: () => void;
  onStatusMessage: (msg: string | null) => void;
  onErrorMessage: (msg: string | null) => void;
}

export const GuruLmsWorkspace: React.FC<GuruLmsWorkspaceProps> = ({
  userUid,
  catalogBooks,
  openedBook,
  photos,
  enrollments,
  studentProfiles,
  lessonProgress,
  announcements,
  assignments,
  allSubmissions,
  inquiries,
  onClearOpenedBook,
  onStatusMessage,
  onErrorMessage,
}) => {
  const [adminTab, setAdminTab] = useState<AdminTab>('lessons');

  // Lesson / Textbook Publish & Edit Form
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [bookTitle, setBookTitle] = useState('');
  const [bookLevel, setBookLevel] = useState(1);
  const [bookLessonType, setBookLessonType] = useState<LessonType>('theory');
  const [bookLessonOrder, setBookLessonOrder] = useState(1);
  const [bookSummary, setBookSummary] = useState('');
  const [bookNotes, setBookNotes] = useState('');
  const [bookExternalUrl, setBookExternalUrl] = useState('');
  const [bookPdfFile, setBookPdfFile] = useState<File | null>(null);
  const [bookExamTier, setBookExamTier] = useState<BookExamTier>('none');
  const [bookSaving, setBookSaving] = useState(false);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);

  // Assignment Create Form
  const [asgTitle, setAsgTitle] = useState('');
  const [asgLevel, setAsgLevel] = useState(1);
  const [asgType, setAsgType] = useState<AssignmentType>('theory');
  const [asgDueLabel, setAsgDueLabel] = useState('Next Sunday Class');
  const [asgExamTier, setAsgExamTier] = useState<BookExamTier>('none');
  const [asgInstructions, setAsgInstructions] = useState('');
  const [asgSaving, setAsgSaving] = useState(false);

  // Submission Review Drafts
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [reviewingSubId, setReviewingSubId] = useState<string | null>(null);

  // Notice Create Form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeAudience, setNoticeAudience] = useState<AnnouncementAudience>('all');
  const [noticePinned, setNoticePinned] = useState(true);
  const [noticeMessage, setNoticeMessage] = useState('');
  const [noticeSaving, setNoticeSaving] = useState(false);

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
  const [stuExamTier, setStuExamTier] = useState<StudentExamTier>('none');
  const [stuSaving, setStuSaving] = useState(false);
  const [rosterFilter, setRosterFilter] = useState<'all' | 'junior' | 'senior'>('all');

  const resetLessonForm = () => {
    setEditingBookId(null);
    setBookTitle('');
    setBookLevel(1);
    setBookLessonType('theory');
    setBookLessonOrder(1);
    setBookSummary('');
    setBookNotes('');
    setBookExternalUrl('');
    setBookPdfFile(null);
    setBookExamTier('none');
  };

  const handleStartEditBook = async (book: CatalogBook) => {
    onErrorMessage(null);
    onStatusMessage(null);
    setLoadingEditId(book.id);
    try {
      const snap = await getDoc(doc(db, 'textbookContent', book.id));
      const data = snap.exists() ? snap.data() : {};
      setEditingBookId(book.id);
      setBookTitle(book.title);
      setBookLevel(book.level);
      setBookLessonType(book.lessonType);
      setBookLessonOrder(book.lessonOrder);
      setBookSummary(book.summary);
      setBookNotes(String(data.studyNotes ?? ''));
      setBookExternalUrl(data.externalUrl ? String(data.externalUrl) : '');
      setBookExamTier(book.examTier);
      setBookPdfFile(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `textbookContent/${book.id}`);
    } finally {
      setLoadingEditId(null);
    }
  };

  const handlePublishOrUpdateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    onErrorMessage(null);
    onStatusMessage(null);

    const title = bookTitle.trim().slice(0, 160);
    const summary = bookSummary.trim().slice(0, 600);
    const studyNotes = bookNotes.trim().slice(0, 40000);
    const externalUrl = bookExternalUrl.trim().slice(0, 500);

    if (title.length < 2 || summary.length < 2) {
      onErrorMessage('Please enter both a lesson title and brief syllabus summary.');
      return;
    }
    if (externalUrl && !safeExternalHref(externalUrl)) {
      onErrorMessage('Please enter a valid http:// or https:// URL for the external link.');
      return;
    }

    const levelMeta = ALL_LEVELS.find((l) => l.levelNumber === bookLevel) ?? ALL_LEVELS[0];
    const examOnly = bookExamTier !== 'none';
    const clampedOrder = Math.max(1, Math.min(100, Math.round(bookLessonOrder || 1)));
    setBookSaving(true);

    try {
      let pdfChunks: string[] = [];
      if (bookPdfFile) {
        pdfChunks = await readPdfToChunks(bookPdfFile);
      }

      if (editingBookId) {
        const existingBook = catalogBooks.find((b) => b.id === editingBookId);
        const existingSnap = await getDoc(doc(db, 'textbookContent', editingBookId));
        const existingChunkCount = existingSnap.exists()
          ? Number(existingSnap.data().pdfChunkCount ?? 0)
          : 0;

        const catalogUpdate: Record<string, unknown> = {
          title,
          level: bookLevel,
          phaseLabel: levelMeta.phaseLabel,
          lessonType: bookLessonType,
          lessonOrder: clampedOrder,
          summary,
          hasPdf: pdfChunks.length > 0 ? true : Boolean(existingBook?.hasPdf),
          published: existingBook?.published ?? true,
          examOnly,
          examTier: bookExamTier,
          updatedAt: serverTimestamp(),
        };
        if (bookPdfFile) {
          catalogUpdate.pdfFileName = bookPdfFile.name.slice(0, 160);
        } else if (existingBook?.pdfFileName) {
          catalogUpdate.pdfFileName = existingBook.pdfFileName;
        }

        await updateDoc(doc(db, 'textbookCatalog', editingBookId), catalogUpdate);

        const contentUpdate: Record<string, unknown> = {
          level: bookLevel,
          examOnly,
          examTier: bookExamTier,
          studyNotes: studyNotes || summary,
          pdfChunkCount: pdfChunks.length > 0 ? pdfChunks.length : existingChunkCount,
          updatedAt: serverTimestamp(),
        };
        if (externalUrl) {
          contentUpdate.externalUrl = externalUrl;
        }
        if (bookPdfFile) {
          contentUpdate.pdfFileName = bookPdfFile.name.slice(0, 160);
        } else if (existingSnap.exists() && existingSnap.data().pdfFileName) {
          contentUpdate.pdfFileName = String(existingSnap.data().pdfFileName);
        }

        await updateDoc(doc(db, 'textbookContent', editingBookId), contentUpdate);

        for (let i = 0; i < pdfChunks.length; i++) {
          await setDoc(doc(db, 'textbookContent', editingBookId, 'chunks', String(i)), {
            chunkIndex: i,
            level: bookLevel,
            data: pdfChunks[i],
            authorId: userUid,
          });
        }

        resetLessonForm();
        onStatusMessage(`Updated lesson "${title}" (Level ${bookLevel}).`);
        return;
      }

      const bookId = generateDocId(`lvl${bookLevel}_book`);
      const catalogPayload: Record<string, unknown> = {
        title,
        level: bookLevel,
        phaseLabel: levelMeta.phaseLabel,
        lessonType: bookLessonType,
        lessonOrder: clampedOrder,
        summary,
        hasPdf: pdfChunks.length > 0,
        published: true,
        examOnly,
        examTier: bookExamTier,
        authorId: userUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (bookPdfFile) {
        catalogPayload.pdfFileName = bookPdfFile.name.slice(0, 160);
      }

      await setDoc(doc(db, 'textbookCatalog', bookId), catalogPayload);

      const contentPayload: Record<string, unknown> = {
        level: bookLevel,
        examOnly,
        examTier: bookExamTier,
        studyNotes: studyNotes || summary,
        pdfChunkCount: pdfChunks.length,
        authorId: userUid,
        updatedAt: serverTimestamp(),
      };
      if (externalUrl) {
        contentPayload.externalUrl = externalUrl;
      }
      if (bookPdfFile) {
        contentPayload.pdfFileName = bookPdfFile.name.slice(0, 160);
      }

      await setDoc(doc(db, 'textbookContent', bookId), contentPayload);

      for (let i = 0; i < pdfChunks.length; i++) {
        await setDoc(doc(db, 'textbookContent', bookId, 'chunks', String(i)), {
          chunkIndex: i,
          level: bookLevel,
          data: pdfChunks[i],
          authorId: userUid,
        });
      }

      resetLessonForm();
      onStatusMessage(
        `Published "${title}" for Level ${bookLevel}${
          bookExamTier !== 'none' ? ` (${BOOK_EXAM_LABELS[bookExamTier]})` : ''
        }.`
      );
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{')) {
        throw err;
      }
      onErrorMessage(err instanceof Error ? err.message : 'Failed to save lesson.');
    } finally {
      setBookSaving(false);
    }
  };

  const handleToggleBookPublished = async (book: CatalogBook) => {
    try {
      await updateDoc(doc(db, 'textbookCatalog', book.id), {
        published: !book.published,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `textbookCatalog/${book.id}`);
    }
  };

  const handleDeleteTextbook = async (book: CatalogBook) => {
    onErrorMessage(null);
    try {
      await deleteDoc(doc(db, 'textbookContent', book.id));
      await deleteDoc(doc(db, 'textbookCatalog', book.id));
      if (openedBook?.book.id === book.id) {
        onClearOpenedBook();
      }
      if (editingBookId === book.id) {
        resetLessonForm();
      }
      onStatusMessage(`Removed "${book.title}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `textbookCatalog/${book.id}`);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    onErrorMessage(null);
    onStatusMessage(null);

    const title = asgTitle.trim().slice(0, 160);
    const instructions = asgInstructions.trim().slice(0, 4000);
    const dueLabel = asgDueLabel.trim().slice(0, 80) || 'Next Batch';
    if (title.length < 2 || instructions.length < 2) {
      onErrorMessage('Please enter an assignment title and practice instructions.');
      return;
    }

    setAsgSaving(true);
    const asgId = generateDocId(`lvl${asgLevel}_asg`);
    try {
      await setDoc(doc(db, 'assignments', asgId), {
        title,
        level: asgLevel,
        examTier: asgExamTier,
        assignmentType: asgType,
        instructions,
        dueLabel,
        published: true,
        authorId: userUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAsgTitle('');
      setAsgInstructions('');
      setAsgExamTier('none');
      onStatusMessage(`Posted assignment "${title}" for Level ${asgLevel}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `assignments/${asgId}`);
    } finally {
      setAsgSaving(false);
    }
  };

  const handleDeleteAssignment = async (asg: AssignmentItem) => {
    try {
      await deleteDoc(doc(db, 'assignments', asg.id));
      onStatusMessage(`Deleted assignment "${asg.title}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `assignments/${asg.id}`);
    }
  };

  const handleReviewSubmission = async (sub: AssignmentSubmissionItem) => {
    onErrorMessage(null);
    const feedback = (feedbackDrafts[sub.id] ?? sub.guruFeedback ?? '').trim().slice(0, 2000);
    if (!feedback) {
      onErrorMessage('Please enter brief Guru feedback before marking as reviewed.');
      return;
    }

    setReviewingSubId(sub.id);
    try {
      await updateDoc(doc(db, 'assignmentSubmissions', sub.id), {
        status: 'reviewed',
        guruFeedback: feedback,
        reviewedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(`Sent feedback to ${sub.studentName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `assignmentSubmissions/${sub.id}`);
    } finally {
      setReviewingSubId(null);
    }
  };

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    onErrorMessage(null);
    onStatusMessage(null);

    const title = noticeTitle.trim().slice(0, 140);
    const message = noticeMessage.trim().slice(0, 2000);
    if (title.length < 2 || message.length < 2) {
      onErrorMessage('Please enter both a notice headline and message.');
      return;
    }

    setNoticeSaving(true);
    const noticeId = generateDocId('notice');
    try {
      await setDoc(doc(db, 'announcements', noticeId), {
        title,
        message,
        audience: noticeAudience,
        pinned: noticePinned,
        published: true,
        authorId: userUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNoticeTitle('');
      setNoticeMessage('');
      onStatusMessage(`Posted studio notice "${title}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `announcements/${noticeId}`);
    } finally {
      setNoticeSaving(false);
    }
  };

  const handleToggleNoticePin = async (notice: AnnouncementItem) => {
    try {
      await updateDoc(doc(db, 'announcements', notice.id), {
        pinned: !notice.pinned,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `announcements/${notice.id}`);
    }
  };

  const handleDeleteNotice = async (notice: AnnouncementItem) => {
    try {
      await deleteDoc(doc(db, 'announcements', notice.id));
      onStatusMessage(`Deleted notice "${notice.title}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `announcements/${notice.id}`);
    }
  };

  const handleUploadPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    onErrorMessage(null);
    onStatusMessage(null);

    if (!photoFile) {
      onErrorMessage('Please select an image file to upload.');
      return;
    }

    const title = photoTitle.trim().slice(0, 140);
    const description = photoDesc.trim().slice(0, 500);
    const attribution = photoAttr.trim().slice(0, 120) || 'NNKS Studio · Bengaluru';
    if (title.length < 2 || description.length < 2) {
      onErrorMessage('Please enter both a photo title and description.');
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
        authorId: userUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setPhotoTitle('');
      setPhotoDesc('');
      setPhotoFile(null);
      onStatusMessage(`Uploaded "${title}" to the public Visual Journey gallery.`);
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{')) {
        throw err;
      }
      onErrorMessage(err instanceof Error ? err.message : 'Failed to upload photo.');
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleTogglePhotoPublished = async (photo: UploadedPhoto) => {
    try {
      await updateDoc(doc(db, 'galleryPhotos', photo.id), {
        published: !photo.published,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `galleryPhotos/${photo.id}`);
    }
  };

  const handleDeletePhoto = async (photo: UploadedPhoto) => {
    try {
      await deleteDoc(doc(db, 'galleryPhotos', photo.id));
      onStatusMessage(`Deleted photo "${photo.title}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `galleryPhotos/${photo.id}`);
    }
  };

  const handleRegisterStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    onErrorMessage(null);
    onStatusMessage(null);

    const normalizedEmail = stuEmail.trim().toLowerCase().slice(0, 200);
    const cleanName = stuName.trim().slice(0, 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      onErrorMessage('Please enter a valid student email address.');
      return;
    }
    if (cleanName.length < 2) {
      onErrorMessage('Please enter the student full name.');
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
        examEligible: stuExamTier !== 'none',
        examTier: stuExamTier,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: userUid,
      });

      setStuEmail('');
      setStuName('');
      setStuExamTier('none');
      onStatusMessage(
        `Registered ${cleanName} (${normalizedEmail}) for Level ${stuLevel}${
          stuExamTier !== 'none' ? ` · ${STUDENT_EXAM_LABELS[stuExamTier]}` : ''
        }.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `enrollments/${enrollId}`);
    } finally {
      setStuSaving(false);
    }
  };

  const handleUpdateStudentLevel = async (item: GuruEnrollment, newLevel: number) => {
    try {
      await updateDoc(doc(db, 'enrollments', item.id), {
        assignedLevel: newLevel,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(`Updated ${item.studentName} to Level ${newLevel}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enrollments/${item.id}`);
    }
  };

  const handleToggleStudentActive = async (item: GuruEnrollment) => {
    try {
      await updateDoc(doc(db, 'enrollments', item.id), {
        active: !item.active,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enrollments/${item.id}`);
    }
  };

  const handleUpdateStudentExamTier = async (item: GuruEnrollment, newTier: StudentExamTier) => {
    try {
      await updateDoc(doc(db, 'enrollments', item.id), {
        examEligible: newTier !== 'none',
        examTier: newTier,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(`${item.studentName} assigned to ${STUDENT_EXAM_LABELS[newTier]}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enrollments/${item.id}`);
    }
  };

  const handleDeleteEnrollment = async (item: GuruEnrollment) => {
    try {
      await deleteDoc(doc(db, 'enrollments', item.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `enrollments/${item.id}`);
    }
  };

  const handleToggleInquiryStatus = async (inq: InquiryItem) => {
    try {
      await updateDoc(doc(db, 'admissionInquiries', inq.id), {
        status: inq.status === 'new' ? 'reviewed' : 'new',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `admissionInquiries/${inq.id}`);
    }
  };

  const handleDeleteInquiry = async (inq: InquiryItem) => {
    try {
      await deleteDoc(doc(db, 'admissionInquiries', inq.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admissionInquiries/${inq.id}`);
    }
  };

  const profileByEmail = useMemo(() => {
    const map = new Map<string, StudentProfileData>();
    for (const p of studentProfiles) {
      map.set(p.email.trim().toLowerCase(), p);
    }
    return map;
  }, [studentProfiles]);

  const juniorExamCount = enrollments.filter((e) => e.examTier === 'junior').length;
  const seniorExamCount = enrollments.filter((e) => e.examTier === 'senior').length;
  const pendingReviewCount = allSubmissions.filter((s) => s.status === 'submitted').length;
  const filteredEnrollments =
    rosterFilter === 'all'
      ? enrollments
      : enrollments.filter((e) => e.examTier === rosterFilter);

  const sortedBooks = useMemo(
    () => [...catalogBooks].sort((a, b) => a.level - b.level || a.lessonOrder - b.lessonOrder),
    [catalogBooks]
  );

  return (
    <section
      aria-label="Guru LMS Authoring & Studio Administration"
      className="space-y-8 border border-[#E5DDD0] bg-white p-6 sm:p-8"
    >
      <div
        className="flex flex-wrap gap-1.5 border border-[#E5DDD0] bg-[#F2ECE2] p-1.5"
        role="tablist"
        aria-label="Guru LMS management tabs"
      >
        {(
          [
            { id: 'lessons', label: `Theory & Notes (${catalogBooks.length})`, icon: BookOpen },
            {
              id: 'assignments',
              label: `Assignments & Review${pendingReviewCount > 0 ? ` (${pendingReviewCount} pending)` : ''}`,
              icon: ClipboardList,
            },
            { id: 'notices', label: `Notices (${announcements.length})`, icon: Bell },
            { id: 'students', label: `Students & Progress (${enrollments.length})`, icon: Users },
            { id: 'photos', label: 'Gallery', icon: ImagePlus },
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
              className={`inline-flex min-h-[40px] items-center gap-2 px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                active ? 'bg-white text-[#7F1D1D] shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: COURSES & LESSONS */}
      {adminTab === 'lessons' && (
        <div className="grid gap-10 lg:grid-cols-12">
          <form onSubmit={(e) => void handlePublishOrUpdateLesson(e)} className="space-y-4 lg:col-span-6">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                {editingBookId ? 'Edit LMS Lesson / Textbook' : 'Publish LMS Lesson / Textbook'}
              </h4>
              {editingBookId && (
                <button
                  type="button"
                  onClick={resetLessonForm}
                  className="text-xs font-medium text-[#7F1D1D] underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="book-title" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                  Lesson / Textbook Title
                </label>
                <input
                  id="book-title"
                  type="text"
                  required
                  maxLength={160}
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  placeholder="e.g., Tatta Adavu Series & Tala"
                  className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="book-level" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                  Module Level (1–12)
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

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="book-lesson-type" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                  Notes Category
                </label>
                <select
                  id="book-lesson-type"
                  value={bookLessonType}
                  onChange={(e) => setBookLessonType(e.target.value as LessonType)}
                  className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                >
                  <option value="theory">Theory & Study Notes</option>
                  <option value="repertoire">Slokas & Sahitya Notes</option>
                  <option value="exam_prep">Exam Preparation Notes</option>
                </select>
              </div>
              <div>
                <label htmlFor="book-lesson-order" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                  Lesson Number (Order)
                </label>
                <input
                  id="book-lesson-order"
                  type="number"
                  min={1}
                  max={100}
                  value={bookLessonOrder}
                  onChange={(e) => setBookLessonOrder(Number(e.target.value) || 1)}
                  className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm tabular-nums"
                />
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
                placeholder="Short overview shown in student curriculum sidebar..."
                className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="book-notes" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                Study Notes, Slokas & Lesson Content
              </label>
              <textarea
                id="book-notes"
                rows={5}
                maxLength={40000}
                value={bookNotes}
                onChange={(e) => setBookNotes(e.target.value)}
                placeholder="Paste chapter notes, Asamyuta Hasta slokas, jati patterns, or exam preparation answers..."
                className="mt-1.5 w-full border border-[#E5DDD0] bg-[#FAF7F2] p-3.5 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="book-pdf" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                  {editingBookId ? 'Replace PDF (Optional, <=3.8 MB)' : 'Upload PDF (Up to 3.8 MB)'}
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
                  External Notes / PDF Link (Optional)
                </label>
                <input
                  id="book-url"
                  type="url"
                  maxLength={500}
                  value={bookExternalUrl}
                  onChange={(e) => setBookExternalUrl(e.target.value)}
                  placeholder="https://drive.google.com/... or Chintana blog link"
                  className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="book-exam-tier" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                Audience / Exam Track
              </label>
              <select
                id="book-exam-tier"
                value={bookExamTier}
                onChange={(e) => setBookExamTier(e.target.value as BookExamTier)}
                className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm text-[#1C1917]"
              >
                <option value="none">Regular Syllabus (All Students)</option>
                <option value="junior">Junior Exam Only</option>
                <option value="senior">Senior Exam Only</option>
                <option value="both">Both Junior & Senior Exams</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={bookSaving}
              className="inline-flex min-h-[44px] items-center gap-2 bg-[#7F1D1D] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#991B1B] disabled:opacity-60"
            >
              <Plus size={16} aria-hidden="true" />
              <span>
                {bookSaving
                  ? 'Saving...'
                  : editingBookId
                  ? 'Save Lesson Changes'
                  : 'Publish Lesson'}
              </span>
            </button>
          </form>

          <div className="space-y-4 lg:col-span-6">
            <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Curriculum Lessons ({sortedBooks.length})
            </h4>
            {sortedBooks.length === 0 ? (
              <p className="border border-[#E5DDD0] bg-[#FAF7F2] p-6 text-sm text-[#57534E]">
                No lessons published yet. Use the form to add Level 1–12 lessons and textbooks.
              </p>
            ) : (
              <ul className="divide-y divide-[#E5DDD0] border border-[#E5DDD0]">
                {sortedBooks.map((b) => (
                  <li key={b.id} className="flex items-start justify-between gap-4 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#92400E] tabular-nums">
                        Level {b.level} · Lesson {b.lessonOrder} · {LESSON_TYPE_LABELS[b.lessonType]}
                        {b.examTier !== 'none' ? ` · ${BOOK_BADGE_LABELS[b.examTier]}` : ''}
                        {!b.published ? ' · Hidden' : ''}
                      </p>
                      <p className="mt-1 font-serif text-lg font-semibold text-[#1C1917]">
                        {b.title}
                      </p>
                      <p className="mt-1 text-xs text-[#57534E]">{b.summary}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleBookPublished(b)}
                        className="border border-[#E5DDD0] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#7F1D1D]"
                      >
                        {b.published ? 'Hide' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        disabled={loadingEditId === b.id}
                        onClick={() => void handleStartEditBook(b)}
                        aria-label={`Edit ${b.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center border border-[#E5DDD0] text-[#57534E] hover:border-[#7F1D1D] hover:text-[#7F1D1D]"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteTextbook(b)}
                        aria-label={`Delete ${b.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center border border-[#E5DDD0] text-[#57534E] hover:border-[#7F1D1D] hover:text-[#7F1D1D]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ASSIGNMENTS & STUDENT PRACTICE REVIEW */}
      {adminTab === 'assignments' && (
        <div className="space-y-10">
          <div className="grid gap-10 lg:grid-cols-12">
            <form onSubmit={(e) => void handleCreateAssignment(e)} className="space-y-4 lg:col-span-5">
              <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                Create Theory Assignment
              </h4>
              <div>
                <label htmlFor="asg-title" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                  Assignment Title
                </label>
                <input
                  id="asg-title"
                  type="text"
                  required
                  maxLength={160}
                  value={asgTitle}
                  onChange={(e) => setAsgTitle(e.target.value)}
                  placeholder="e.g., Asamyuta Hastas Written Quiz"
                  className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="asg-level" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                    Level (1–12)
                  </label>
                  <select
                    id="asg-level"
                    value={asgLevel}
                    onChange={(e) => setAsgLevel(Number(e.target.value))}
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
                  <label htmlFor="asg-type" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                    Assignment Type
                  </label>
                  <select
                    id="asg-type"
                    value={asgType}
                    onChange={(e) => setAsgType(e.target.value as AssignmentType)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                  >
                    <option value="theory">Written Theory</option>
                    <option value="exam_mock">Exam Mock Questions</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="asg-due" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                    Due Schedule
                  </label>
                  <input
                    id="asg-due"
                    type="text"
                    required
                    maxLength={80}
                    value={asgDueLabel}
                    onChange={(e) => setAsgDueLabel(e.target.value)}
                    placeholder="e.g., Next Sunday Class"
                    className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="asg-exam" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                    Exam Cohort
                  </label>
                  <select
                    id="asg-exam"
                    value={asgExamTier}
                    onChange={(e) => setAsgExamTier(e.target.value as BookExamTier)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
                  >
                    <option value="none">Regular (All Students)</option>
                    <option value="junior">Junior Exam Only</option>
                    <option value="senior">Senior Exam Only</option>
                    <option value="both">Both Junior & Senior</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="asg-instr" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                  Theory Questions / Study Prompt
                </label>
                <textarea
                  id="asg-instr"
                  rows={4}
                  required
                  maxLength={4000}
                  value={asgInstructions}
                  onChange={(e) => setAsgInstructions(e.target.value)}
                  placeholder="Enter theory questions, sloka meanings, or exam notes exercises for students to write..."
                  className="mt-1.5 w-full border border-[#E5DDD0] bg-[#FAF7F2] p-3 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={asgSaving}
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#7F1D1D] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#991B1B] disabled:opacity-60"
              >
                <Plus size={16} aria-hidden="true" />
                <span>{asgSaving ? 'Posting...' : 'Post Assignment'}</span>
              </button>
            </form>

            <div className="space-y-4 lg:col-span-7">
              <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                Active Assignments ({assignments.length})
              </h4>
              {assignments.length === 0 ? (
                <p className="border border-[#E5DDD0] bg-[#FAF7F2] p-6 text-sm text-[#57534E]">
                  No assignments created yet. Post a Riyaz practice log or theory prompt to guide
                  your students between classes.
                </p>
              ) : (
                <ul className="divide-y divide-[#E5DDD0] border border-[#E5DDD0]">
                  {assignments.map((asg) => (
                    <li key={asg.id} className="flex items-start justify-between gap-4 p-4">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#92400E] tabular-nums">
                          Level {asg.level} · {ASSIGNMENT_TYPE_LABELS[asg.assignmentType]} · Due:{' '}
                          {asg.dueLabel}
                          {asg.examTier !== 'none' ? ` · ${BOOK_BADGE_LABELS[asg.examTier]}` : ''}
                        </p>
                        <p className="mt-1 font-serif text-lg font-semibold text-[#1C1917]">
                          {asg.title}
                        </p>
                        <p className="mt-1 text-xs text-[#57534E]">{asg.instructions}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteAssignment(asg)}
                        aria-label={`Delete ${asg.title}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[#E5DDD0] text-[#57534E] hover:border-[#7F1D1D] hover:text-[#7F1D1D]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Student Theory Review Queue */}
          <div className="space-y-4 border-t border-[#E5DDD0] pt-8">
            <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Student Written Submissions ({allSubmissions.length})
            </h4>
            {allSubmissions.length === 0 ? (
              <p className="border border-[#E5DDD0] bg-[#FAF7F2] p-6 text-sm text-[#57534E]">
                No student written answers submitted yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E5DDD0] border border-[#E5DDD0]">
                {allSubmissions.map((sub) => {
                  const safeVideo = safeExternalHref(sub.recordingUrl);
                  const feedbackValue = feedbackDrafts[sub.id] ?? sub.guruFeedback ?? '';
                  return (
                    <div key={sub.id} className="space-y-3 p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#92400E] tabular-nums">
                            Level {sub.level} · {sub.assignmentTitle}
                          </p>
                          <p className="mt-0.5 font-serif text-xl font-semibold text-[#1C1917]">
                            {sub.studentName}{' '}
                            <span className="font-sans text-xs font-normal text-[#57534E]">
                              ({sub.studentEmail})
                            </span>
                          </p>
                        </div>
                        <span
                          className={`text-xs font-semibold uppercase tracking-[0.12em] ${
                            sub.status === 'reviewed' ? 'text-[#14532D]' : 'text-[#7F1D1D]'
                          }`}
                        >
                          {sub.status === 'reviewed' ? 'Reviewed' : 'Needs Review'}
                        </span>
                      </div>

                      <p className="whitespace-pre-wrap border border-[#E5DDD0] bg-[#FAF7F2] p-3.5 text-sm text-[#1C1917]">
                        {sub.practiceNotes}
                      </p>

                      {safeVideo && (
                        <a
                          href={safeVideo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7F1D1D] hover:underline"
                        >
                          <ExternalLink size={13} aria-hidden="true" />
                          <span>Watch Practice Video Link</span>
                        </a>
                      )}

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <div className="flex-1">
                          <label
                            htmlFor={`fb-${sub.id}`}
                            className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[#57534E]"
                          >
                            Guru Feedback (Theory, Sloka & Exam Notes Remarks)
                          </label>
                          <input
                            id={`fb-${sub.id}`}
                            type="text"
                            maxLength={2000}
                            value={feedbackValue}
                            onChange={(e) =>
                              setFeedbackDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                            }
                            placeholder="Write encouragement, sloka corrections, or exam tips..."
                            className="mt-1 min-h-[40px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3 text-sm"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={reviewingSubId === sub.id}
                          onClick={() => void handleReviewSubmission(sub)}
                          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 bg-[#7F1D1D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#991B1B] disabled:opacity-60 whitespace-nowrap"
                        >
                          <Send size={13} aria-hidden="true" />
                          <span>
                            {reviewingSubId === sub.id ? 'Saving...' : 'Send Feedback'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: STUDIO NOTICES & EXAM CIRCULARS */}
      {adminTab === 'notices' && (
        <div className="grid gap-10 lg:grid-cols-12">
          <form onSubmit={(e) => void handleCreateNotice(e)} className="space-y-4 lg:col-span-5">
            <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Post Studio Notice / Exam Circular
            </h4>
            <div>
              <label htmlFor="notice-title" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                Notice Headline
              </label>
              <input
                id="notice-title"
                type="text"
                required
                maxLength={140}
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="e.g., Karnataka State Junior Exam Dates"
                className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="notice-aud" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                Target Audience
              </label>
              <select
                id="notice-aud"
                value={noticeAudience}
                onChange={(e) => setNoticeAudience(e.target.value as AnnouncementAudience)}
                className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm"
              >
                <option value="all">All Enrolled Students</option>
                <option value="junior">Junior Exam Cohort Only</option>
                <option value="senior">Senior Exam Cohort Only</option>
              </select>
            </div>

            <div>
              <label htmlFor="notice-msg" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                Notice Details
              </label>
              <textarea
                id="notice-msg"
                rows={4}
                required
                maxLength={2000}
                value={noticeMessage}
                onChange={(e) => setNoticeMessage(e.target.value)}
                placeholder="Share rehearsal timings, stage costume checklist, or exam reminders..."
                className="mt-1.5 w-full border border-[#E5DDD0] bg-[#FAF7F2] p-3 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#1C1917]">
              <input
                type="checkbox"
                checked={noticePinned}
                onChange={(e) => setNoticePinned(e.target.checked)}
              />
              <span>Pin to top of Student LMS Dashboard</span>
            </label>

            <button
              type="submit"
              disabled={noticeSaving}
              className="inline-flex min-h-[44px] items-center gap-2 bg-[#7F1D1D] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#991B1B] disabled:opacity-60"
            >
              <Bell size={15} aria-hidden="true" />
              <span>{noticeSaving ? 'Posting...' : 'Post Notice'}</span>
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Posted Notices ({announcements.length})
            </h4>
            {announcements.length === 0 ? (
              <p className="border border-[#E5DDD0] bg-[#FAF7F2] p-6 text-sm text-[#57534E]">
                No studio notices posted yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#E5DDD0] border border-[#E5DDD0]">
                {announcements.map((n) => (
                  <li key={n.id} className="flex items-start justify-between gap-4 p-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#92400E]">
                        {n.pinned ? 'Pinned · ' : ''}
                        {AUDIENCE_LABELS[n.audience]}
                      </p>
                      <p className="mt-1 font-serif text-lg font-semibold text-[#1C1917]">
                        {n.title}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-xs text-[#57534E]">
                        {n.message}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleNoticePin(n)}
                        className="border border-[#E5DDD0] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#7F1D1D]"
                      >
                        {n.pinned ? 'Unpin' : 'Pin'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteNotice(n)}
                        aria-label={`Delete ${n.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center border border-[#E5DDD0] text-[#57534E] hover:border-[#7F1D1D] hover:text-[#7F1D1D]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: STUDENTS & PROGRESS */}
      {adminTab === 'students' && (
        <div className="grid gap-10 lg:grid-cols-12">
          <form onSubmit={(e) => void handleRegisterStudent(e)} className="space-y-4 lg:col-span-5">
            <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Register Student & Level
            </h4>
            <p className="text-xs leading-relaxed text-[#57534E]">
              Add a student’s email and assign their Bharatanatyam level (1–12). When they sign in,
              their LMS lessons, assignments, and progress tracking activate automatically.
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

            <div>
              <label htmlFor="stu-exam-tier" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                Exam Track
              </label>
              <select
                id="stu-exam-tier"
                value={stuExamTier}
                onChange={(e) => setStuExamTier(e.target.value as StudentExamTier)}
                className="mt-1.5 min-h-[44px] w-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 text-sm text-[#1C1917]"
              >
                <option value="none">Regular (No Exam)</option>
                <option value="junior">Junior Exam</option>
                <option value="senior">Senior Exam</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={stuSaving}
              className="inline-flex min-h-[44px] items-center gap-2 bg-[#7F1D1D] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#991B1B] disabled:opacity-60"
            >
              <UserPlus size={16} aria-hidden="true" />
              <span>{stuSaving ? 'Saving...' : 'Authorize Student'}</span>
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
                Student Roster & Progress ({enrollments.length})
              </h4>
              <div className="flex flex-wrap border border-[#E5DDD0] bg-[#F2ECE2] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setRosterFilter('all')}
                  className={`px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                    rosterFilter === 'all'
                      ? 'bg-white text-[#7F1D1D] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  All ({enrollments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRosterFilter('junior')}
                  className={`px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                    rosterFilter === 'junior'
                      ? 'bg-white text-[#7F1D1D] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Junior Exam ({juniorExamCount})
                </button>
                <button
                  type="button"
                  onClick={() => setRosterFilter('senior')}
                  className={`px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                    rosterFilter === 'senior'
                      ? 'bg-white text-[#7F1D1D] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Senior Exam ({seniorExamCount})
                </button>
              </div>
            </div>

            {filteredEnrollments.length === 0 ? (
              <p className="border border-[#E5DDD0] bg-[#FAF7F2] p-6 text-sm text-[#57534E]">
                No students in this view yet.
              </p>
            ) : (
              <div className="overflow-x-auto border border-[#E5DDD0]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5DDD0] bg-[#F2ECE2] uppercase tracking-[0.12em] text-[#57534E]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Student</th>
                      <th className="px-4 py-3 font-medium">Level</th>
                      <th className="px-4 py-3 font-medium">Exam Track</th>
                      <th className="px-4 py-3 font-medium">Progress</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DDD0]">
                    {filteredEnrollments.map((item) => {
                      const matchedProfile = profileByEmail.get(
                        item.studentEmail.trim().toLowerCase()
                      );
                      const eligibleLessonsCount = catalogBooks.filter(
                        (b) =>
                          b.published &&
                          b.level <= item.assignedLevel &&
                          canTierAccessBook(false, item.examTier, b.examTier)
                      ).length;
                      const doneCount = matchedProfile
                        ? lessonProgress.filter(
                            (p) => p.studentUid === matchedProfile.uid && p.completed
                          ).length
                        : 0;

                      return (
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
                            <select
                              aria-label={`Exam track for ${item.studentName}`}
                              value={item.examTier}
                              onChange={(e) =>
                                void handleUpdateStudentExamTier(
                                  item,
                                  e.target.value as StudentExamTier
                                )
                              }
                              className={`border px-2 py-1 text-xs font-medium ${
                                item.examTier !== 'none'
                                  ? 'border-[#7F1D1D]/40 bg-[#7F1D1D]/5 text-[#7F1D1D]'
                                  : 'border-[#E5DDD0] bg-[#FAF7F2] text-[#57534E]'
                              }`}
                            >
                              <option value="none">Regular</option>
                              <option value="junior">Junior Exam</option>
                              <option value="senior">Senior Exam</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#57534E] tabular-nums whitespace-nowrap">
                            {matchedProfile
                              ? `${doneCount}/${eligibleLessonsCount} lessons`
                              : 'Awaiting login'}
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
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: GALLERY PHOTOS */}
      {adminTab === 'photos' && (
        <div className="grid gap-10 lg:grid-cols-12">
          <form onSubmit={(e) => void handleUploadPhoto(e)} className="space-y-4 lg:col-span-5">
            <h4 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Upload Photo to Gallery
            </h4>
            <div>
              <label htmlFor="photo-file" className="block text-xs font-medium uppercase tracking-[0.12em] text-[#57534E]">
                Select Picture (Auto-compressed)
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
                onChange={(e) => setPhotoCategory(e.target.value as UploadedPhoto['category'])}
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
                No custom photos uploaded yet. Uploaded photos appear immediately in the public Visual
                Journey gallery.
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

      {/* TAB 6: ADMISSION INQUIRIES */}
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
  );
};
