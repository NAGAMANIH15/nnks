import { StudentExamTier } from '../../contexts/FirebaseAuthContext';
import { CURRICULUM_PHASES, GalleryCategory } from '../../data/brochureData';

export const ALL_LEVELS = CURRICULUM_PHASES.flatMap((phase) =>
  phase.levels.map((lvl) => ({
    levelNumber: Number(lvl.number),
    name: lvl.name,
    label: `Level ${Number(lvl.number)} · ${lvl.name}`,
    phaseLabel: `${phase.phaseNumber}: ${phase.title}`,
  }))
);

export type BookExamTier = 'none' | 'junior' | 'senior' | 'both';
export type LessonType = 'theory' | 'practical' | 'repertoire' | 'exam_prep';
export type AssignmentType = 'riyaz' | 'theory' | 'exam_mock';
export type AnnouncementAudience = 'all' | 'junior' | 'senior';

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  theory: 'Theory & Study Notes',
  practical: 'Study Notes',
  repertoire: 'Slokas & Sahitya Notes',
  exam_prep: 'Exam Preparation Notes',
};

export const ASSIGNMENT_TYPE_LABELS: Record<AssignmentType, string> = {
  riyaz: 'Study Reflection',
  theory: 'Written Theory',
  exam_mock: 'Exam Mock Questions',
};

export const AUDIENCE_LABELS: Record<AnnouncementAudience, string> = {
  all: 'All Enrolled Students',
  junior: 'Junior Exam Cohort',
  senior: 'Senior Exam Cohort',
};

export const BOOK_EXAM_LABELS: Record<BookExamTier, string> = {
  none: 'Regular Syllabus (All Students)',
  junior: 'Junior Exam Only',
  senior: 'Senior Exam Only',
  both: 'Both Junior & Senior Exams',
};

export const BOOK_BADGE_LABELS: Record<Exclude<BookExamTier, 'none'>, string> = {
  junior: 'Junior Exam',
  senior: 'Senior Exam',
  both: 'Junior & Senior Exams',
};

export const STUDENT_EXAM_LABELS: Record<StudentExamTier, string> = {
  none: 'Regular (No Exam)',
  junior: 'Junior Exam',
  senior: 'Senior Exam',
};

export interface CatalogBook {
  id: string;
  title: string;
  level: number;
  phaseLabel: string;
  lessonType: LessonType;
  lessonOrder: number;
  summary: string;
  hasPdf: boolean;
  pdfFileName?: string;
  published: boolean;
  examOnly: boolean;
  examTier: BookExamTier;
}

export interface OpenedBookContent {
  book: CatalogBook;
  studyNotes: string;
  externalUrl?: string;
  pdfChunkCount: number;
  pdfFileName?: string;
}

export interface LessonProgressItem {
  id: string;
  studentUid: string;
  bookId: string;
  level: number;
  completed: boolean;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  audience: AnnouncementAudience;
  pinned: boolean;
  published: boolean;
  createdAtMs: number;
}

export interface AssignmentItem {
  id: string;
  title: string;
  level: number;
  examTier: BookExamTier;
  assignmentType: AssignmentType;
  instructions: string;
  dueLabel: string;
  published: boolean;
  createdAtMs: number;
}

export interface AssignmentSubmissionItem {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  studentUid: string;
  studentName: string;
  studentEmail: string;
  level: number;
  practiceNotes: string;
  recordingUrl?: string;
  status: 'submitted' | 'reviewed';
  guruFeedback?: string;
  updatedAtMs: number;
}

export interface UploadedPhoto {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, 'all' | 'brochure'>;
  categoryLabel: string;
  description: string;
  attribution: string;
  imageDataUrl: string;
  published: boolean;
}

export interface GuruEnrollment {
  id: string;
  studentEmail: string;
  studentName: string;
  assignedLevel: number;
  batch: string;
  active: boolean;
  examEligible: boolean;
  examTier: StudentExamTier;
}

export interface InquiryItem {
  id: string;
  studentName: string;
  contact: string;
  bracket: string;
  batch: string;
  notes?: string;
  status: 'new' | 'reviewed';
}

export function canTierAccessBook(
  isAdmin: boolean,
  studentExamTier: StudentExamTier,
  bookTier: BookExamTier
): boolean {
  if (isAdmin || bookTier === 'none') return true;
  if (bookTier === 'junior') return studentExamTier === 'junior';
  if (bookTier === 'senior') return studentExamTier === 'senior';
  return studentExamTier === 'junior' || studentExamTier === 'senior';
}

export function canTierAccessAnnouncement(
  isAdmin: boolean,
  studentExamTier: StudentExamTier,
  audience: AnnouncementAudience
): boolean {
  if (isAdmin || audience === 'all') return true;
  return studentExamTier === audience;
}

export function safeExternalHref(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}
