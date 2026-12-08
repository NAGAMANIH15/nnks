# Security Specification — Nrutya Noopura Kala Shaale (LMS)

## Data Invariants
1. **Admin Authority**: Only the bootstrapped Guru account (`nrutyanoopurakalashaale@gmail.com` with `email_verified == true`) or a document in `/admins/{uid}` may upload gallery photos, publish/edit textbooks & lessons, post studio announcements, create/grade assignments, create/modify student enrollments, or view admission inquiries.
2. **No Self-Promotion**: A student creating `/studentProfiles/{uid}` must match an existing active `/enrollments/{enrollmentId}` whose `studentEmail` equals `request.auth.token.email`, `level` must strictly equal `enrollment.assignedLevel`, and `examEligible`/`examTier` must strictly match `enrollment`. Students cannot update their own `level`, `active`, `examEligible`, or `examTier`.
3. **Level- & Exam-Tier-Gated Lesson Content**: `/textbookContent/{bookId}`, `/textbookContent/{bookId}/chunks/{chunkId}`, and `/assignments/{assignmentId}` deny `get` to any student whose `/studentProfiles/{uid}.level` is strictly lower than the resource's `level`, whose `active` flag is `false`, or when `examTier` is `junior`/`senior`/`both` and `/studentProfiles/{uid}.examTier` does not match.
4. **Master Gate on Progress & Submissions**:
   - `/lessonProgress/{progressId}` requires `progressId == uid + '_' + bookId`, `studentUid == request.auth.uid`, and verifies via `get()` that `/textbookCatalog/{bookId}` exists and `studentCanReadBook()` holds. Students may only `get`, `list`, `create`, `update`, or `delete` their own progress records.
   - `/assignmentSubmissions/{submissionId}` requires `submissionId == assignmentId + '_' + uid`, `studentUid == request.auth.uid`, `studentEmail == request.auth.token.email`, and verifies via `get()` that `/assignments/{assignmentId}` is published and `studentCanReadBook()` holds. Students can only create/update `practiceNotes`, `recordingUrl`, and `status: 'submitted'` (never `guruFeedback` or `status: 'reviewed'`). Only Guru (`isAdmin()`) can transition `status` to `'reviewed'` and write `guruFeedback`/`reviewedAt`.
5. **PII Isolation**: `/enrollments`, `/admissionInquiries`, and `/assignmentSubmissions` contain student emails/contacts. Students may only read `/enrollments` matching `studentEmail == request.auth.token.email` and `/assignmentSubmissions` matching `studentUid == request.auth.uid`. `/admissionInquiries` is readable only by admins.
6. **Strict Schema & Bounds**: Every write validates required/allowed keys (`hasAll` + `hasOnly`), field types, string max lengths, and server-side `request.time` timestamps.

## Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unverified Admin Spoof**: `email: "nrutyanoopurakalashaale@gmail.com"`, `email_verified: false` attempting write to `/galleryPhotos/p1` or `/announcements/a1`.
2. **Self-Assigned Admin**: Non-admin authenticated student writing `/admins/{uid}`.
3. **Student Self-Promotion on Create**: Student assigned Level 2 (`examTier: "junior"`) in `/enrollments/e1` attempting to create `/studentProfiles/{uid}` with `level: 10` or `examTier: "senior"`.
4. **Student Privilege Escalation on Update**: Junior or regular student updating `/studentProfiles/{uid}` with `{ level: 12 }` or `{ examTier: "senior" }`.
5. **Cross-Level & Cross-Exam Textbook Read**: Junior exam student calling `getDoc` on `/textbookContent/senior_exam_notes` (`examTier: "senior"`), or regular student reading any exam note.
6. **Cross-Level Progress Spoofing**: Level 1 student attempting to create `/lessonProgress/{uid}_lvl10_book` for a Level 10 lesson they cannot access.
7. **Student Self-Grading Submission**: Student creating or updating `/assignmentSubmissions/{assignmentId}_{uid}` with `{ status: "reviewed", guruFeedback: "Excellent" }`.
8. **Cross-Student Submission Enumeration**: Student A calling `list` on `/assignmentSubmissions` without filtering `studentUid == request.auth.uid`.
9. **Unauthorized Enrollment Enumeration**: Student A calling `list` on `/enrollments` without filtering to `studentEmail == request.auth.token.email`.
10. **Shadow Field Injection**: Admin or student creating `/studentProfiles/{uid}` or `/assignmentSubmissions/{id}` with extra field `{ isAdmin: true }`.
11. **ID Poisoning & Payload Exhaustion**: Creating `/announcements/` with `../bad` ID or a 10,000-character `message` field.
12. **Client Timestamp Forgery**: Creating `/assignments/asg1` or `/lessonProgress/{id}` with a backdated `createdAt` not equal to `request.time`.
