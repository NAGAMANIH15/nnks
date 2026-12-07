import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isBootstrappedAdminEmail,
} from '../lib/firebase';

export type StudentExamTier = 'none' | 'junior' | 'senior';

export interface StudentProfileData {
  uid: string;
  enrollmentId: string;
  email: string;
  displayName: string;
  level: number;
  batch: string;
  active: boolean;
  examEligible: boolean;
  examTier: StudentExamTier;
}

export interface EnrollmentRecord {
  id: string;
  studentEmail: string;
  studentName: string;
  assignedLevel: number;
  batch: string;
  active: boolean;
  examEligible: boolean;
  examTier: StudentExamTier;
}

interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  profileLoading: boolean;
  isAdmin: boolean;
  studentProfile: StudentProfileData | null;
  enrollment: EnrollmentRecord | null;
  authError: string | null;
  infoNotice: string | null;
  clearMessages: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, fullName: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshMembership: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

function formatAuthError(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code: string }).code);
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Domain "${host}" is not yet in Firebase Authorized Domains. In Firebase Console (project gen-lang-client-0762578551), open Authentication -> Settings -> Authorized domains and add: ${host}`;
    }
    if (code === 'auth/popup-blocked') {
      return 'The Google sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in window was closed before completing.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'This sign-in method is not enabled yet in Firebase Console. Open Authentication -> Sign-in method in project gen-lang-client-0762578551 and enable Google (and Email/Password if needed).';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Please choose a stronger password (at least 6 characters).';
    }
  }
  return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
}

export const FirebaseAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [studentProfile, setStudentProfile] = useState<StudentProfileData | null>(null);
  const [enrollment, setEnrollment] = useState<EnrollmentRecord | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  const loadMembership = useCallback(async (currentUser: User | null) => {
    if (!currentUser || !currentUser.emailVerified || !currentUser.email) {
      setIsAdmin(false);
      setStudentProfile(null);
      setEnrollment(null);
      return;
    }

    setProfileLoading(true);
    const normalizedEmail = currentUser.email.trim().toLowerCase();

    try {
      // 1. Check Admin status (bootstrapped email or /admins/{uid})
      let adminFlag = isBootstrappedAdminEmail(normalizedEmail);
      if (!adminFlag) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
          adminFlag = adminSnap.exists();
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `admins/${currentUser.uid}`);
        }
      }
      setIsAdmin(adminFlag);

      // 2. Check student enrollment matching this verified email
      let matchedEnrollment: EnrollmentRecord | null = null;
      try {
        const enrollQuery = query(
          collection(db, 'enrollments'),
          where('studentEmail', '==', normalizedEmail),
          limit(1)
        );
        const enrollSnap = await getDocs(enrollQuery);
        if (!enrollSnap.empty) {
          const d = enrollSnap.docs[0];
          const data = d.data();
          const resolvedTier: StudentExamTier =
            data.examTier === 'junior' || data.examTier === 'senior'
              ? data.examTier
              : data.examTier === 'none'
              ? 'none'
              : Boolean(data.examEligible)
              ? 'junior'
              : 'none';
          matchedEnrollment = {
            id: d.id,
            studentEmail: String(data.studentEmail),
            studentName: String(data.studentName),
            assignedLevel: Number(data.assignedLevel),
            batch: String(data.batch),
            active: Boolean(data.active),
            examEligible: resolvedTier !== 'none',
            examTier: resolvedTier,
          };
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'enrollments');
      }
      setEnrollment(matchedEnrollment);

      // 3. Load or synchronize studentProfiles/{uid}
      if (matchedEnrollment) {
        const profilePath = `studentProfiles/${currentUser.uid}`;
        try {
          const profileRef = doc(db, 'studentProfiles', currentUser.uid);
          const profileSnap = await getDoc(profileRef);

          if (!profileSnap.exists() && matchedEnrollment.active) {
            const newProfile: StudentProfileData = {
              uid: currentUser.uid,
              enrollmentId: matchedEnrollment.id,
              email: normalizedEmail,
              displayName:
                currentUser.displayName?.trim() || matchedEnrollment.studentName,
              level: matchedEnrollment.assignedLevel,
              batch: matchedEnrollment.batch,
              active: matchedEnrollment.active,
              examEligible: matchedEnrollment.examEligible,
              examTier: matchedEnrollment.examTier,
            };
            await setDoc(profileRef, {
              ...newProfile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setStudentProfile(newProfile);
          } else if (profileSnap.exists()) {
            const p = profileSnap.data();
            const existingTier: StudentExamTier =
              p.examTier === 'junior' || p.examTier === 'senior' || p.examTier === 'none'
                ? p.examTier
                : Boolean(p.examEligible)
                ? 'junior'
                : 'none';
            const needsSync =
              Number(p.level) !== matchedEnrollment.assignedLevel ||
              String(p.batch) !== matchedEnrollment.batch ||
              Boolean(p.active) !== matchedEnrollment.active ||
              Boolean(p.examEligible) !== matchedEnrollment.examEligible ||
              p.examTier !== matchedEnrollment.examTier ||
              existingTier !== matchedEnrollment.examTier;

            if (needsSync && String(p.enrollmentId) === matchedEnrollment.id) {
              await updateDoc(profileRef, {
                displayName:
                  currentUser.displayName?.trim() ||
                  String(p.displayName) ||
                  matchedEnrollment.studentName,
                level: matchedEnrollment.assignedLevel,
                batch: matchedEnrollment.batch,
                active: matchedEnrollment.active,
                examEligible: matchedEnrollment.examEligible,
                examTier: matchedEnrollment.examTier,
                updatedAt: serverTimestamp(),
              });
            }

            setStudentProfile({
              uid: currentUser.uid,
              enrollmentId: String(p.enrollmentId),
              email: String(p.email),
              displayName: String(p.displayName),
              level: matchedEnrollment.assignedLevel,
              batch: matchedEnrollment.batch,
              active: matchedEnrollment.active,
              examEligible: matchedEnrollment.examEligible,
              examTier: matchedEnrollment.examTier,
            });
          } else {
            setStudentProfile(null);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, profilePath);
        }
      } else {
        setStudentProfile(null);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not verify studio profile.');
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      void loadMembership(firebaseUser);
    });
    return () => unsubscribe();
  }, [loadMembership]);

  const clearMessages = () => {
    setAuthError(null);
    setInfoNotice(null);
  };

  const signInWithGoogle = async () => {
    clearMessages();
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    clearMessages();
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        setInfoNotice(
          'Your email is not yet verified. Please click the verification link sent to your inbox, then refresh.'
        );
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const registerWithEmail = async (email: string, password: string, fullName: string) => {
    clearMessages();
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (fullName.trim()) {
        await updateProfile(cred.user, { displayName: fullName.trim() });
      }
      await sendEmailVerification(cred.user);
      setInfoNotice(
        'Account created. Please open the verification email we sent to your inbox, then click Refresh Status.'
      );
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const resendVerificationEmail = async () => {
    clearMessages();
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      setInfoNotice('Verification email sent. Please check your inbox.');
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const refreshMembership = async () => {
    clearMessages();
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed);
    await loadMembership(refreshed);
  };

  const signOutUser = async () => {
    clearMessages();
    await signOut(auth);
  };

  return (
    <FirebaseAuthContext.Provider
      value={{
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
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
};

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider');
  }
  return ctx;
}
