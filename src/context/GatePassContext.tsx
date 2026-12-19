import React, {createContext, useContext, useEffect, useMemo, useState} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {toast} from 'sonner';
import {DEMO_ACCOUNTS, INITIAL_NOTIFICATIONS, INITIAL_REQUESTS} from '../data/mockData';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  AppNotification,
  GatePassRequest,
  LeaveReasonOption,
  PassStatus,
  UserAccount,
  UserRole,
  VerificationResult,
} from '../types/gatePass';

const STORAGE_KEYS = {
  USER: 'sgp_v1_current_user',
  REQUESTS: 'sgp_v1_requests',
  NOTIFICATIONS: 'sgp_v1_notifications',
};

export interface SubmitGatePassInput {
  studentName: string;
  rollNumber: string;
  department: string;
  yearOfStudy: string;
  reasonCategory: LeaveReasonOption;
  customReason?: string;
  dateOfLeaving: string;
  departureTime: string;
  parentContact: string;
}

interface GatePassContextValue {
  currentUser: UserAccount | null;
  authReady: boolean;
  isCloudMode: boolean;
  isAdminUser: boolean;
  requests: GatePassRequest[];
  notifications: AppNotification[];
  loginWithGoogle: () => Promise<{ok: boolean; error?: string}>;
  switchCloudAdminRole: (role: UserRole) => Promise<void>;
  seedFirestoreSampleData: () => Promise<void>;
  loginWithCredentials: (
    role: UserRole,
    email: string,
    password: string,
  ) => {ok: boolean; error?: string};
  loginAsDemoRole: (role: UserRole) => void;
  logout: () => Promise<void>;
  submitRequest: (input: SubmitGatePassInput) => Promise<GatePassRequest>;
  approveRequest: (requestId: string, remarks?: string) => Promise<GatePassRequest | null>;
  rejectRequest: (requestId: string, remarks?: string) => Promise<GatePassRequest | null>;
  verifyPass: (rawInput: string) => VerificationResult;
  confirmExit: (
    passId: string,
  ) => Promise<{ok: boolean; message: string; request?: GatePassRequest}>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: (role: UserRole) => Promise<void>;
  resetDemoData: () => void;
}

const GatePassContext = createContext<GatePassContextValue | null>(null);

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

function generateRequestId(existing: GatePassRequest[]): string {
  const num = 4120 + existing.length + Math.floor(Math.random() * 800);
  return `REQ-2026-${num}`;
}

function generatePassId(existing: GatePassRequest[]): string {
  const num =
    8850 + existing.filter((r) => Boolean(r.passId)).length + Math.floor(Math.random() * 900);
  return `GP-2026-${num}`;
}

function generateOpaqueToken(): string {
  const chars = 'ABCDEF0123456789';
  let token = 'SGP-';
  for (let i = 0; i < 6; i += 1) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return token;
}

export function buildQrPayload(request: GatePassRequest): string {
  if (!request.passId) return '';
  const token = request.verificationToken ?? 'SGP-000000';
  return `SGP:${request.passId}:${token}`;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

export function GatePassProvider({children}: {children: React.ReactNode}) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [cloudUser, setCloudUser] = useState<UserAccount | null>(null);
  const [demoUser, setDemoUser] = useState<UserAccount | null>(() =>
    loadFromStorage<UserAccount | null>(STORAGE_KEYS.USER, null),
  );

  const [cloudRequests, setCloudRequests] = useState<GatePassRequest[]>([]);
  const [cloudNotifications, setCloudNotifications] = useState<AppNotification[]>([]);

  const [demoRequests, setDemoRequests] = useState<GatePassRequest[]>(() =>
    loadFromStorage<GatePassRequest[]>(STORAGE_KEYS.REQUESTS, INITIAL_REQUESTS),
  );
  const [demoNotifications, setDemoNotifications] = useState<AppNotification[]>(() =>
    loadFromStorage<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS),
  );

  const isCloudMode = Boolean(firebaseUser);
  const isAdminUser = Boolean(
    firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
      firebaseUser.emailVerified,
  );
  const currentUser = isCloudMode ? cloudUser : demoUser;
  const requests = isCloudMode ? cloudRequests : demoRequests;
  const notifications = isCloudMode ? cloudNotifications : demoNotifications;

  // Persist local demo state only when in demo mode
  useEffect(() => {
    try {
      if (demoUser) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(demoUser));
      } else {
        localStorage.removeItem(STORAGE_KEYS.USER);
      }
    } catch {
      // Ignore storage errors
    }
  }, [demoUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(demoRequests));
    } catch {
      // Ignore storage errors
    }
  }, [demoRequests]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(demoNotifications));
    } catch {
      // Ignore storage errors
    }
  }, [demoNotifications]);

  // Firebase Auth Readiness Gate + Profile Provisioning
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (!fbUser) {
        setCloudUser(null);
        setCloudRequests([]);
        setCloudNotifications([]);
        setAuthReady(true);
        return;
      }

      const userPath = `users/${fbUser.uid}`;
      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);

        if (snap.exists()) {
          const data = snap.data();
          setCloudUser({
            id: fbUser.uid,
            role: (data.role as UserRole) ?? UserRole.STUDENT,
            name: String(data.name ?? fbUser.displayName ?? 'Campus User'),
            email: String(data.email ?? fbUser.email ?? ''),
            password: '',
            avatarUrl: String(
              data.avatarUrl ??
                fbUser.photoURL ??
                '/src/assets/images/avatar_student_demo_1797513975354.jpg',
            ),
            department: String(data.department ?? 'Computer Science & Engineering'),
            rollNumber: data.rollNumber ? String(data.rollNumber) : '23CSE104',
            yearOfStudy: data.yearOfStudy ? String(data.yearOfStudy) : '3rd Year',
            parentName: data.parentName ? String(data.parentName) : 'Parent / Guardian',
            parentContact: data.parentContact ? String(data.parentContact) : '+91 98765 43210',
            hostelBlock: data.hostelBlock ? String(data.hostelBlock) : 'Campus Hostel',
            designation: data.designation
              ? String(data.designation)
              : 'Associate Professor & Class Advisor',
            facultyCode: data.facultyCode ? String(data.facultyCode) : 'FAC-CSE-014',
            badgeNumber: data.badgeNumber ? String(data.badgeNumber) : 'SEC-MAIN-01',
            gatePost: data.gatePost ? String(data.gatePost) : 'Main Campus Gate · Post A',
          });
        } else {
          // Create new verified student profile in Firestore (enforces role: 'student')
          const defaultProfile = stripUndefined({
            uid: fbUser.uid,
            role: UserRole.STUDENT,
            name: (fbUser.displayName || 'Campus Student').slice(0, 120),
            email: (fbUser.email || '').slice(0, 160),
            avatarUrl: (
              fbUser.photoURL || '/src/assets/images/avatar_student_demo_1797513975354.jpg'
            ).slice(0, 500),
            department: 'Computer Science & Engineering',
            rollNumber: '23CSE104',
            yearOfStudy: '3rd Year',
            parentName: 'Parent / Guardian',
            parentContact: '+91 98765 43210',
            hostelBlock: 'Visvesvaraya Hostel',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          await setDoc(userRef, defaultProfile);
          setCloudUser({
            id: fbUser.uid,
            role: UserRole.STUDENT,
            name: String(defaultProfile.name),
            email: String(defaultProfile.email),
            password: '',
            avatarUrl: String(defaultProfile.avatarUrl),
            department: String(defaultProfile.department),
            rollNumber: String(defaultProfile.rollNumber),
            yearOfStudy: String(defaultProfile.yearOfStudy),
            parentName: String(defaultProfile.parentName),
            parentContact: String(defaultProfile.parentContact),
            hostelBlock: String(defaultProfile.hostelBlock),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, userPath);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Firestore Live Listeners (Strictly gated on authReady && firebaseUser && cloudUser)
  useEffect(() => {
    if (!authReady || !firebaseUser || !cloudUser) return;

    const uid = firebaseUser.uid;
    const role = cloudUser.role;
    const isStaffOrAdmin =
      isAdminUser || role === UserRole.FACULTY || role === UserRole.SECURITY;

    const gatePassesQuery = isStaffOrAdmin
      ? query(collection(db, 'gatePasses'), limit(100))
      : query(collection(db, 'gatePasses'), where('studentUid', '==', uid), limit(50));

    const unsubPasses = onSnapshot(
      gatePassesQuery,
      (snapshot) => {
        const rows: GatePassRequest[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: String(d.id ?? docSnap.id),
            passId: d.passId ? String(d.passId) : undefined,
            verificationToken: d.verificationToken ? String(d.verificationToken) : undefined,
            studentId: String(d.studentUid ?? ''),
            studentName: String(d.studentName ?? ''),
            rollNumber: String(d.rollNumber ?? ''),
            department: String(d.department ?? ''),
            yearOfStudy: String(d.yearOfStudy ?? ''),
            reasonCategory: (d.reasonCategory as LeaveReasonOption) ?? 'Going Home',
            customReason: d.customReason ? String(d.customReason) : undefined,
            reasonDisplay: String(d.reasonDisplay ?? ''),
            dateOfLeaving: String(d.dateOfLeaving ?? ''),
            departureTime: String(d.departureTime ?? ''),
            parentContact: String(d.parentContact ?? ''),
            status: (d.status as PassStatus) ?? PassStatus.PENDING,
            submittedAt: toIsoString(d.submittedAt),
            reviewedByName: d.reviewedByName ? String(d.reviewedByName) : undefined,
            reviewedByDesignation: d.reviewedByDesignation
              ? String(d.reviewedByDesignation)
              : undefined,
            reviewedByDepartment: d.reviewedByDepartment
              ? String(d.reviewedByDepartment)
              : undefined,
            reviewedAt: d.reviewedAt ? toIsoString(d.reviewedAt) : undefined,
            facultyRemarks: d.facultyRemarks ? String(d.facultyRemarks) : undefined,
            exitedAt: d.exitedAt ? toIsoString(d.exitedAt) : undefined,
            verifiedBySecurityName: d.verifiedBySecurityName
              ? String(d.verifiedBySecurityName)
              : undefined,
            verifiedGatePost: d.verifiedGatePost ? String(d.verifiedGatePost) : undefined,
          };
        });

        rows.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
        setCloudRequests(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'gatePasses');
      },
    );

    const notifQuery = isAdminUser
      ? query(collection(db, 'notifications'), limit(100))
      : role === UserRole.FACULTY || role === UserRole.SECURITY
        ? query(collection(db, 'notifications'), where('targetRole', '==', role), limit(50))
        : query(collection(db, 'notifications'), where('targetUid', '==', uid), limit(50));

    const unsubNotifs = onSnapshot(
      notifQuery,
      (snapshot) => {
        const rows: AppNotification[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: String(d.id ?? docSnap.id),
            targetRole: d.targetRole as AppNotification['targetRole'],
            targetUserId: d.targetUid ? String(d.targetUid) : undefined,
            title: String(d.title ?? ''),
            message: String(d.message ?? ''),
            createdAt: toIsoString(d.createdAt),
            read: Boolean(d.read),
            relatedRequestId: d.relatedRequestId ? String(d.relatedRequestId) : undefined,
            type: (d.type as AppNotification['type']) ?? 'info',
            isParentDemo: Boolean(d.isParentDemo),
          };
        });

        rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setCloudNotifications(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      },
    );

    return () => {
      unsubPasses();
      unsubNotifs();
    };
  }, [authReady, firebaseUser, cloudUser?.id, cloudUser?.role, isAdminUser]);

  const loginWithGoogle = async (): Promise<{ok: boolean; error?: string}> => {
    try {
      setDemoUser(null);
      await signInWithPopup(auth, googleProvider);
      return {ok: true};
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in failed.';
      return {ok: false, error: msg};
    }
  };

  const switchCloudAdminRole = async (role: UserRole) => {
    if (!firebaseUser || !cloudUser || !isAdminUser) return;
    const userRef = doc(db, 'users', firebaseUser.uid);
    const metaByRole =
      role === UserRole.FACULTY
        ? {
            designation: 'Associate Professor & Class Advisor',
            facultyCode: 'FAC-CSE-014',
          }
        : role === UserRole.SECURITY
          ? {
              badgeNumber: 'SEC-MAIN-01',
              gatePost: 'Main Campus Gate · Post A',
            }
          : {};

    try {
      await updateDoc(userRef, {
        role,
        ...metaByRole,
        updatedAt: serverTimestamp(),
      });
      setCloudUser((prev) => (prev ? {...prev, role, ...metaByRole} : prev));
      toast.success(`Switched live Firestore view to ${role} role.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  const seedFirestoreSampleData = async () => {
    if (!firebaseUser || !isAdminUser) {
      toast.error('Only the authorized admin account can seed sample Firestore records.');
      return;
    }

    try {
      const batch = writeBatch(db);
      const today = getTodayDateString();
      const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0];

      const samplePasses = [
        {
          id: 'REQ-2026-4108',
          passId: 'GP-2026-8841',
          verificationToken: 'SGP-8F4A2C',
          studentUid: firebaseUser.uid,
          studentName: cloudUser?.name ?? 'Aarav Sharma',
          rollNumber: '23CSE104',
          department: 'Computer Science & Engineering',
          yearOfStudy: '3rd Year',
          reasonCategory: 'Going Home',
          reasonDisplay: 'Going Home — Weekend family visit in Pune',
          dateOfLeaving: today,
          departureTime: '16:30',
          parentContact: '+91 98765 43210',
          status: 'Approved',
          submittedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          reviewedByUid: firebaseUser.uid,
          reviewedByName: 'Dr. Rajesh Kulkarni',
          reviewedByDesignation: 'Associate Professor & Class Advisor',
          reviewedByDepartment: 'Computer Science & Engineering',
          reviewedAt: serverTimestamp(),
          facultyRemarks: 'Approved after afternoon lab session. Travel safely.',
        },
        {
          id: 'REQ-2026-4112',
          studentUid: firebaseUser.uid,
          studentName: cloudUser?.name ?? 'Aarav Sharma',
          rollNumber: '23CSE104',
          department: 'Computer Science & Engineering',
          yearOfStudy: '3rd Year',
          reasonCategory: 'Medical',
          reasonDisplay: 'Medical — Dental follow-up appointment',
          dateOfLeaving: tomorrow,
          departureTime: '11:00',
          parentContact: '+91 98765 43210',
          status: 'Pending',
          submittedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        {
          id: 'REQ-2026-4095',
          studentUid: firebaseUser.uid,
          studentName: cloudUser?.name ?? 'Aarav Sharma',
          rollNumber: '23CSE104',
          department: 'Computer Science & Engineering',
          yearOfStudy: '3rd Year',
          reasonCategory: 'Personal Work',
          reasonDisplay: 'Personal Work — Bank account KYC verification',
          dateOfLeaving: yesterday,
          departureTime: '10:30',
          parentContact: '+91 98765 43210',
          status: 'Rejected',
          submittedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          reviewedByUid: firebaseUser.uid,
          reviewedByName: 'Dr. Rajesh Kulkarni',
          reviewedByDesignation: 'Associate Professor & Class Advisor',
          reviewedByDepartment: 'Computer Science & Engineering',
          reviewedAt: serverTimestamp(),
          facultyRemarks: 'Internal assessment scheduled at 11:00 AM.',
        },
        {
          id: 'REQ-2026-4079',
          passId: 'GP-2026-7719',
          verificationToken: 'SGP-3D9E1B',
          studentUid: firebaseUser.uid,
          studentName: 'Diya Nair',
          rollNumber: '23CSE042',
          department: 'Computer Science & Engineering',
          yearOfStudy: '3rd Year',
          reasonCategory: 'Going Home',
          reasonDisplay: 'Going Home',
          dateOfLeaving: today,
          departureTime: '14:00',
          parentContact: '+91 98230 11894',
          status: 'Exited',
          submittedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          reviewedByUid: firebaseUser.uid,
          reviewedByName: 'Dr. Rajesh Kulkarni',
          reviewedByDesignation: 'Associate Professor & Class Advisor',
          reviewedByDepartment: 'Computer Science & Engineering',
          reviewedAt: serverTimestamp(),
          exitedAt: serverTimestamp(),
          verifiedBySecurityUid: firebaseUser.uid,
          verifiedBySecurityName: 'Marcus Henderson',
          verifiedGatePost: 'Main Campus Gate · Post A',
        },
        {
          id: 'REQ-2026-4022',
          passId: 'GP-2026-7105',
          verificationToken: 'SGP-9A1F6E',
          studentUid: firebaseUser.uid,
          studentName: 'Meera Krishnan',
          rollNumber: '22ME067',
          department: 'Mechanical Engineering',
          yearOfStudy: '4th Year',
          reasonCategory: 'Going Home',
          reasonDisplay: 'Going Home — Prior pass (expired date test)',
          dateOfLeaving: threeDaysAgo,
          departureTime: '16:00',
          parentContact: '+91 94451 62089',
          status: 'Approved',
          submittedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          reviewedByUid: firebaseUser.uid,
          reviewedByName: 'Dr. Rajesh Kulkarni',
          reviewedByDesignation: 'Associate Professor & Class Advisor',
          reviewedByDepartment: 'Computer Science & Engineering',
          reviewedAt: serverTimestamp(),
        },
      ];

      for (const item of samplePasses) {
        batch.set(doc(db, 'gatePasses', item.id), item);
      }

      await batch.commit();
      toast.success('Seeded 5 sample gate pass records into Cloud Firestore.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'gatePasses');
    }
  };

  const loginWithCredentials = (
    role: UserRole,
    email: string,
    password: string,
  ): {ok: boolean; error?: string} => {
    const normalizedEmail = email.trim().toLowerCase();
    const match = DEMO_ACCOUNTS.find(
      (acc) =>
        acc.role === role &&
        acc.email.toLowerCase() === normalizedEmail &&
        acc.password === password,
    );

    if (!match) {
      return {
        ok: false,
        error:
          'Invalid demo credentials for the selected role. Use the credentials below or sign in with Google.',
      };
    }

    setDemoUser(match);
    return {ok: true};
  };

  const loginAsDemoRole = (role: UserRole) => {
    const account = DEMO_ACCOUNTS.find((acc) => acc.role === role) ?? null;
    setDemoUser(account);
  };

  const logout = async () => {
    setDemoUser(null);
    if (firebaseUser) {
      await signOut(auth);
    }
  };

  const submitRequest = async (input: SubmitGatePassInput): Promise<GatePassRequest> => {
    const newId = generateRequestId(requests);
    const reasonDisplay =
      input.reasonCategory === 'Other' && input.customReason?.trim()
        ? `Other — ${input.customReason.trim()}`
        : input.reasonCategory;

    const nowIso = new Date().toISOString();

    if (isCloudMode && firebaseUser) {
      const uid = firebaseUser.uid;
      const docPayload = stripUndefined({
        id: newId,
        studentUid: uid,
        studentName: input.studentName.trim().slice(0, 120),
        rollNumber: input.rollNumber.trim().toUpperCase().slice(0, 32),
        department: input.department.trim().slice(0, 120),
        yearOfStudy: input.yearOfStudy.trim().slice(0, 32),
        reasonCategory: input.reasonCategory,
        customReason:
          input.reasonCategory === 'Other' && input.customReason?.trim()
            ? input.customReason.trim().slice(0, 240)
            : undefined,
        reasonDisplay: reasonDisplay.slice(0, 280),
        dateOfLeaving: input.dateOfLeaving,
        departureTime: input.departureTime,
        parentContact: input.parentContact.trim().slice(0, 32),
        status: PassStatus.PENDING,
        submittedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'gatePasses', newId), docPayload);

        const stuNotifId = `notif-${Date.now()}-stu`;
        batch.set(doc(db, 'notifications', stuNotifId), {
          id: stuNotifId,
          targetRole: UserRole.STUDENT,
          targetUid: uid,
          createdByUid: uid,
          title: 'Gate Pass Request Submitted',
          message: `Request ${newId} for ${input.dateOfLeaving} at ${input.departureTime} has been submitted and is awaiting faculty review.`,
          createdAt: serverTimestamp(),
          read: false,
          relatedRequestId: newId,
          type: 'info',
        });

        const facNotifId = `notif-${Date.now()}-fac`;
        batch.set(doc(db, 'notifications', facNotifId), {
          id: facNotifId,
          targetRole: UserRole.FACULTY,
          createdByUid: uid,
          title: 'New Gate Pass Request Received',
          message: `${input.studentName.trim()} (${input.rollNumber.trim().toUpperCase()}) requested a gate pass for "${reasonDisplay}".`,
          createdAt: serverTimestamp(),
          read: false,
          relatedRequestId: newId,
          type: 'warning',
        });

        const parNotifId = `notif-${Date.now()}-par`;
        batch.set(doc(db, 'notifications', parNotifId), {
          id: parNotifId,
          targetRole: 'parent_demo',
          targetUid: uid,
          createdByUid: uid,
          title: 'Demo Parent Alert — Pass Requested',
          message: `Simulated in-app parent alert (${input.parentContact.trim()}): ${input.studentName.trim()} submitted gate pass request ${newId} for ${input.dateOfLeaving}.`,
          createdAt: serverTimestamp(),
          read: false,
          relatedRequestId: newId,
          type: 'info',
          isParentDemo: true,
        });

        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `gatePasses/${newId}`);
      }

      return {
        id: newId,
        studentId: uid,
        studentName: input.studentName.trim(),
        rollNumber: input.rollNumber.trim().toUpperCase(),
        department: input.department.trim(),
        yearOfStudy: input.yearOfStudy.trim(),
        reasonCategory: input.reasonCategory,
        customReason: input.customReason?.trim(),
        reasonDisplay,
        dateOfLeaving: input.dateOfLeaving,
        departureTime: input.departureTime,
        parentContact: input.parentContact.trim(),
        status: PassStatus.PENDING,
        submittedAt: nowIso,
      };
    }

    // Local Demo Fallback
    const newRequest: GatePassRequest = {
      id: newId,
      studentId: currentUser?.id ?? 'stu-aarav',
      studentName: input.studentName.trim(),
      rollNumber: input.rollNumber.trim().toUpperCase(),
      department: input.department.trim(),
      yearOfStudy: input.yearOfStudy.trim(),
      reasonCategory: input.reasonCategory,
      customReason: input.customReason?.trim(),
      reasonDisplay,
      dateOfLeaving: input.dateOfLeaving,
      departureTime: input.departureTime,
      parentContact: input.parentContact.trim(),
      status: PassStatus.PENDING,
      submittedAt: nowIso,
    };

    setDemoRequests((prev) => [newRequest, ...prev]);
    const newNotifications: AppNotification[] = [
      {
        id: `notif-${Date.now()}-stu`,
        targetRole: UserRole.STUDENT,
        targetUserId: newRequest.studentId,
        title: 'Gate Pass Request Submitted',
        message: `Request ${newRequest.id} for ${newRequest.dateOfLeaving} at ${newRequest.departureTime} has been submitted and is awaiting faculty review.`,
        createdAt: nowIso,
        read: false,
        relatedRequestId: newRequest.id,
        type: 'info',
      },
      {
        id: `notif-${Date.now()}-fac`,
        targetRole: UserRole.FACULTY,
        title: 'New Gate Pass Request Received',
        message: `${newRequest.studentName} (${newRequest.rollNumber}) requested a gate pass for "${newRequest.reasonDisplay}".`,
        createdAt: nowIso,
        read: false,
        relatedRequestId: newRequest.id,
        type: 'warning',
      },
      {
        id: `notif-${Date.now()}-par`,
        targetRole: 'parent_demo',
        targetUserId: newRequest.studentId,
        title: 'Demo Parent Alert — Pass Requested',
        message: `Simulated in-app parent alert (${newRequest.parentContact}): ${newRequest.studentName} submitted gate pass request ${newRequest.id} for ${newRequest.dateOfLeaving}.`,
        createdAt: nowIso,
        read: false,
        relatedRequestId: newRequest.id,
        type: 'info',
        isParentDemo: true,
      },
    ];
    setDemoNotifications((prev) => [...newNotifications, ...prev]);
    return newRequest;
  };

  const approveRequest = async (
    requestId: string,
    remarks?: string,
  ): Promise<GatePassRequest | null> => {
    const target = requests.find((r) => r.id === requestId);
    if (!target) return null;

    const nowIso = new Date().toISOString();
    const passId = target.passId ?? generatePassId(requests);
    const verificationToken = target.verificationToken ?? generateOpaqueToken();
    const cleanRemarks = remarks?.trim() ? remarks.trim().slice(0, 300) : undefined;
    const reviewerName = currentUser?.name ?? 'Dr. Rajesh Kulkarni';
    const reviewerDesignation =
      currentUser?.designation ?? 'Associate Professor & Class Advisor';
    const reviewerDepartment = currentUser?.department ?? 'Computer Science & Engineering';

    if (isCloudMode && firebaseUser) {
      try {
        const batch = writeBatch(db);
        const passUpdate = stripUndefined({
          status: PassStatus.APPROVED,
          passId,
          verificationToken,
          reviewedByUid: firebaseUser.uid,
          reviewedByName: reviewerName.slice(0, 120),
          reviewedByDesignation: reviewerDesignation.slice(0, 120),
          reviewedByDepartment: reviewerDepartment.slice(0, 120),
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          facultyRemarks: cleanRemarks,
        });

        batch.update(doc(db, 'gatePasses', requestId), passUpdate);

        const remarkText = cleanRemarks ? ` Remarks: "${cleanRemarks}"` : '';
        const stuNotifId = `notif-${Date.now()}-stu-app`;
        batch.set(doc(db, 'notifications', stuNotifId), {
          id: stuNotifId,
          targetRole: UserRole.STUDENT,
          targetUid: target.studentId,
          createdByUid: firebaseUser.uid,
          title: 'Gate Pass Approved',
          message: `Request ${target.id} approved by ${reviewerName}. Digital Pass ID: ${passId}.${remarkText}`.slice(
            0,
            600,
          ),
          createdAt: serverTimestamp(),
          read: false,
          relatedRequestId: target.id,
          type: 'success',
        });

        const secNotifId = `notif-${Date.now()}-sec-app`;
        batch.set(doc(db, 'notifications', secNotifId), {
          id: secNotifId,
          targetRole: UserRole.SECURITY,
          createdByUid: firebaseUser.uid,
          title: 'Approved Pass Ready for Verification',
          message: `Pass ${passId} issued for ${target.studentName} (${target.rollNumber}) — Scheduled departure ${target.dateOfLeaving} at ${target.departureTime}.`.slice(
            0,
            600,
          ),
          createdAt: serverTimestamp(),
          read: false,
          relatedRequestId: target.id,
          type: 'success',
        });

        const parNotifId = `notif-${Date.now()}-par-app`;
        batch.set(doc(db, 'notifications', parNotifId), {
          id: parNotifId,
          targetRole: 'parent_demo',
          targetUid: target.studentId,
          createdByUid: firebaseUser.uid,
          title: 'Demo Parent Alert — Pass Approved',
          message: `Simulated in-app parent alert (${target.parentContact}): Gate pass ${passId} for ${target.studentName} was approved by ${reviewerName}.`.slice(
            0,
            600,
          ),
          createdAt: serverTimestamp(),
          read: false,
          relatedRequestId: target.id,
          type: 'success',
          isParentDemo: true,
        });

        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `gatePasses/${requestId}`);
      }

      return {
        ...target,
        status: PassStatus.APPROVED,
        passId,
        verificationToken,
        reviewedByName: reviewerName,
        reviewedByDesignation: reviewerDesignation,
        reviewedByDepartment: reviewerDepartment,
        reviewedAt: nowIso,
        facultyRemarks: cleanRemarks,
      };
    }

    // Local Demo Fallback
    const updated: GatePassRequest = {
      ...target,
      status: PassStatus.APPROVED,
      passId,
      verificationToken,
      reviewedByName: reviewerName,
      reviewedByDesignation: reviewerDesignation,
      reviewedByDepartment: reviewerDepartment,
      reviewedAt: nowIso,
      facultyRemarks: cleanRemarks,
    };

    setDemoRequests((prev) => prev.map((r) => (r.id === requestId ? updated : r)));
    const remarkText = cleanRemarks ? ` Remarks: "${cleanRemarks}"` : '';
    const newNotifications: AppNotification[] = [
      {
        id: `notif-${Date.now()}-stu-app`,
        targetRole: UserRole.STUDENT,
        targetUserId: updated.studentId,
        title: 'Gate Pass Approved',
        message: `Request ${updated.id} approved by ${updated.reviewedByName}. Digital Pass ID: ${passId}.${remarkText}`,
        createdAt: nowIso,
        read: false,
        relatedRequestId: updated.id,
        type: 'success',
      },
      {
        id: `notif-${Date.now()}-sec-app`,
        targetRole: UserRole.SECURITY,
        title: 'Approved Pass Ready for Verification',
        message: `Pass ${passId} issued for ${updated.studentName} (${updated.rollNumber}) — Scheduled departure ${updated.dateOfLeaving} at ${updated.departureTime}.`,
        createdAt: nowIso,
        read: false,
        relatedRequestId: updated.id,
        type: 'success',
      },
      {
        id: `notif-${Date.now()}-par-app`,
        targetRole: 'parent_demo',
        targetUserId: updated.studentId,
        title: 'Demo Parent Alert — Pass Approved',
        message: `Simulated in-app parent alert (${updated.parentContact}): Gate pass ${passId} for ${updated.studentName} was approved by ${updated.reviewedByName}.`,
        createdAt: nowIso,
        read: false,
        relatedRequestId: updated.id,
        type: 'success',
        isParentDemo: true,
      },
    ];
    setDemoNotifications((prev) => [...newNotifications, ...prev]);
    return updated;
  };

  const rejectRequest = async (
    requestId: string,
    remarks?: string,
  ): Promise<GatePassRequest | null> => {
    const target = requests.find((r) => r.id === requestId);
    if (!target) return null;

    const nowIso = new Date().toISOString();
    const cleanRemarks = remarks?.trim() ? remarks.trim().slice(0, 300) : undefined;
    const reviewerName = currentUser?.name ?? 'Dr. Rajesh Kulkarni';
    const reviewerDesignation =
      currentUser?.designation ?? 'Associate Professor & Class Advisor';
    const reviewerDepartment = currentUser?.department ?? 'Computer Science & Engineering';

    if (isCloudMode && firebaseUser) {
      try {
        const batch = writeBatch(db);
        const passUpdate = stripUndefined({
          status: PassStatus.REJECTED,
          reviewedByUid: firebaseUser.uid,
          reviewedByName: reviewerName.slice(0, 120),
          reviewedByDesignation: reviewerDesignation.slice(0, 120),
          reviewedByDepartment: reviewerDepartment.slice(0, 120),
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          facultyRemarks: cleanRemarks,
        });

        batch.update(doc(db, 'gatePasses', requestId), passUpdate);

        const remarkText = cleanRemarks ? ` Remarks: "${cleanRemarks}"` : '';
        const stuNotifId = `notif-${Date.now()}-stu-rej`;
        batch.set(doc(db, 'notifications', stuNotifId), {
          id: stuNotifId,
          targetRole: UserRole.STUDENT,
          targetUid: target.studentId,
          createdByUid: firebaseUser.uid,
          title: 'Gate Pass Rejected',
          message: `Request ${target.id} was declined by ${reviewerName}.${remarkText}`.slice(
            0,
            600,
          ),
          createdAt: serverTimestamp(),
          read: false,
          relatedRequestId: target.id,
          type: 'error',
        });

        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `gatePasses/${requestId}`);
      }

      return {
        ...target,
        status: PassStatus.REJECTED,
        reviewedByName: reviewerName,
        reviewedByDesignation: reviewerDesignation,
        reviewedByDepartment: reviewerDepartment,
        reviewedAt: nowIso,
        facultyRemarks: cleanRemarks,
      };
    }

    // Local Demo Fallback
    const updated: GatePassRequest = {
      ...target,
      status: PassStatus.REJECTED,
      reviewedByName: reviewerName,
      reviewedByDesignation: reviewerDesignation,
      reviewedByDepartment: reviewerDepartment,
      reviewedAt: nowIso,
      facultyRemarks: cleanRemarks,
    };

    setDemoRequests((prev) => prev.map((r) => (r.id === requestId ? updated : r)));
    const remarkText = cleanRemarks ? ` Remarks: "${cleanRemarks}"` : '';
    const newNotifications: AppNotification[] = [
      {
        id: `notif-${Date.now()}-stu-rej`,
        targetRole: UserRole.STUDENT,
        targetUserId: updated.studentId,
        title: 'Gate Pass Rejected',
        message: `Request ${updated.id} was declined by ${updated.reviewedByName}.${remarkText}`,
        createdAt: nowIso,
        read: false,
        relatedRequestId: updated.id,
        type: 'error',
      },
    ];
    setDemoNotifications((prev) => [...newNotifications, ...prev]);
    return updated;
  };

  const verifyPass = (rawInput: string): VerificationResult => {
    const cleaned = rawInput.trim().toUpperCase();
    const now = new Date().toISOString();

    if (!cleaned) {
      return {
        outcome: 'NOT_FOUND',
        message: 'Please enter a Gate Pass ID or scan a valid Smart Gate Pass QR code.',
        checkedAt: now,
      };
    }

    const gpMatch = cleaned.match(/GP-\d{4}-\d+/);
    const reqMatch = cleaned.match(/REQ-\d{4}-\d+/);
    const extractedId = gpMatch?.[0] ?? reqMatch?.[0] ?? cleaned;

    const found = requests.find(
      (r) =>
        r.passId?.toUpperCase() === extractedId ||
        r.id.toUpperCase() === extractedId ||
        buildQrPayload(r).toUpperCase() === cleaned,
    );

    if (!found) {
      return {
        outcome: 'NOT_FOUND',
        message: `No gate pass record matched "${rawInput.trim()}". Please check the ID and try again.`,
        checkedAt: now,
      };
    }

    if (found.status === PassStatus.PENDING) {
      return {
        outcome: 'PENDING',
        request: found,
        message:
          'This request is still pending faculty approval and cannot be used to exit campus.',
        checkedAt: now,
      };
    }

    if (found.status === PassStatus.REJECTED) {
      return {
        outcome: 'REJECTED',
        request: found,
        message: 'This gate pass request was rejected by faculty. Exit is not permitted.',
        checkedAt: now,
      };
    }

    if (found.status === PassStatus.EXITED) {
      return {
        outcome: 'ALREADY_EXITED',
        request: found,
        message: 'This gate pass has already been used for campus exit and cannot be reused.',
        checkedAt: now,
      };
    }

    const today = getTodayDateString();
    if (found.dateOfLeaving < today) {
      return {
        outcome: 'EXPIRED',
        request: found,
        message: `This gate pass was valid for ${found.dateOfLeaving} and has expired.`,
        checkedAt: now,
      };
    }

    return {
      outcome: 'VALID',
      request: found,
      message: 'Valid approved digital gate pass. Student is authorized to exit campus.',
      checkedAt: now,
    };
  };

  const confirmExit = async (
    passId: string,
  ): Promise<{ok: boolean; message: string; request?: GatePassRequest}> => {
    const target = requests.find((r) => r.passId === passId || r.id === passId);
    if (!target) {
      return {ok: false, message: 'Gate pass record not found.'};
    }
    if (target.status === PassStatus.EXITED) {
      return {ok: false, message: 'This gate pass has already been marked as Exited.'};
    }
    if (target.status !== PassStatus.APPROVED) {
      return {ok: false, message: 'Only approved gate passes can be confirmed for exit.'};
    }
    if (target.dateOfLeaving < getTodayDateString()) {
      return {ok: false, message: 'Cannot confirm exit on an expired gate pass.'};
    }

    const nowIso = new Date().toISOString();
    const officerName = currentUser?.name ?? 'Marcus Henderson';
    const gatePost = currentUser?.gatePost ?? 'Main Campus Gate · Post A';

    if (isCloudMode && firebaseUser) {
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'gatePasses', target.id), {
          status: PassStatus.EXITED,
          exitedAt: serverTimestamp(),
          verifiedBySecurityUid: firebaseUser.uid,
          verifiedBySecurityName: officerName.slice(0, 120),
          verifiedGatePost: gatePost.slice(0, 120),
          updatedAt: serverTimestamp(),
        });

        const stuNotifId = `notif-${Date.now()}-stu-exit`;
        batch.set(doc(db, 'notifications', stuNotifId), {
          id: stuNotifId,
          targetRole: UserRole.STUDENT,
          targetUid: target.studentId,
          createdByUid: firebaseUser.uid,
          title: 'Campus Exit Confirmed',
          message: `Your pass ${target.passId} was verified at ${gatePost}. Safe travels!`.slice(
            0,
            600,
          ),
          createdAt: serverTimestamp(),
          read: false,
          relatedRequestId: target.id,
          type: 'info',
        });

        const facNotifId = `notif-${Date.now()}-fac-exit`;
        batch.set(doc(db, 'notifications', facNotifId), {
          id: facNotifId,
          targetRole: UserRole.FACULTY,
          createdByUid: firebaseUser.uid,
          title: 'Student Exited Campus',
          message: `${target.studentName} (${target.rollNumber}) exited via ${gatePost} using pass ${target.passId}.`.slice(
            0,
            600,
          ),
          createdAt: serverTimestamp(),
          read: false,
          relatedRequestId: target.id,
          type: 'info',
        });

        const parNotifId = `notif-${Date.now()}-par-exit`;
        batch.set(doc(db, 'notifications', parNotifId), {
          id: parNotifId,
          targetRole: 'parent_demo',
          targetUid: target.studentId,
          createdByUid: firebaseUser.uid,
          title: 'Demo Parent Alert — Campus Exit Recorded',
          message: `Simulated in-app parent alert (${target.parentContact}): ${target.studentName} exited campus safely.`.slice(
            0,
            600,
          ),
          createdAt: serverTimestamp(),
          read: false,
          relatedRequestId: target.id,
          type: 'info',
          isParentDemo: true,
        });

        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `gatePasses/${target.id}`);
      }

      const updatedCloud: GatePassRequest = {
        ...target,
        status: PassStatus.EXITED,
        exitedAt: nowIso,
        verifiedBySecurityName: officerName,
        verifiedGatePost: gatePost,
      };
      return {
        ok: true,
        message: `Exit confirmed for ${updatedCloud.studentName} (${updatedCloud.passId}).`,
        request: updatedCloud,
      };
    }

    // Local Demo Fallback
    const updated: GatePassRequest = {
      ...target,
      status: PassStatus.EXITED,
      exitedAt: nowIso,
      verifiedBySecurityName: officerName,
      verifiedGatePost: gatePost,
    };

    setDemoRequests((prev) => prev.map((r) => (r.id === target.id ? updated : r)));

    const newNotifications: AppNotification[] = [
      {
        id: `notif-${Date.now()}-stu-exit`,
        targetRole: UserRole.STUDENT,
        targetUserId: updated.studentId,
        title: 'Campus Exit Confirmed',
        message: `Your pass ${updated.passId} was verified at ${updated.verifiedGatePost}. Safe travels!`,
        createdAt: nowIso,
        read: false,
        relatedRequestId: updated.id,
        type: 'info',
      },
      {
        id: `notif-${Date.now()}-fac-exit`,
        targetRole: UserRole.FACULTY,
        title: 'Student Exited Campus',
        message: `${updated.studentName} (${updated.rollNumber}) exited via ${updated.verifiedGatePost} using pass ${updated.passId}.`,
        createdAt: nowIso,
        read: false,
        relatedRequestId: updated.id,
        type: 'info',
      },
      {
        id: `notif-${Date.now()}-par-exit`,
        targetRole: 'parent_demo',
        targetUserId: updated.studentId,
        title: 'Demo Parent Alert — Campus Exit Recorded',
        message: `Simulated in-app parent alert (${updated.parentContact}): ${updated.studentName} exited campus safely at ${new Date(nowIso).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}.`,
        createdAt: nowIso,
        read: false,
        relatedRequestId: updated.id,
        type: 'info',
        isParentDemo: true,
      },
    ];

    setDemoNotifications((prev) => [...newNotifications, ...prev]);
    return {
      ok: true,
      message: `Exit confirmed for ${updated.studentName} (${updated.passId}).`,
      request: updated,
    };
  };

  const markNotificationRead = async (notificationId: string) => {
    if (isCloudMode && firebaseUser) {
      try {
        await updateDoc(doc(db, 'notifications', notificationId), {read: true});
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
      }
      return;
    }

    setDemoNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? {...n, read: true} : n)),
    );
  };

  const markAllNotificationsRead = async (role: UserRole) => {
    if (isCloudMode && firebaseUser) {
      try {
        const unread = cloudNotifications.filter((n) => !n.read);
        if (unread.length === 0) return;
        const batch = writeBatch(db);
        for (const n of unread) {
          batch.update(doc(db, 'notifications', n.id), {read: true});
        }
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'notifications');
      }
      return;
    }

    setDemoNotifications((prev) =>
      prev.map((n) =>
        n.targetRole === role || (role === UserRole.STUDENT && n.targetRole === 'parent_demo')
          ? {...n, read: true}
          : n,
      ),
    );
  };

  const resetDemoData = () => {
    setDemoRequests(INITIAL_REQUESTS);
    setDemoNotifications(INITIAL_NOTIFICATIONS);
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(INITIAL_REQUESTS));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
  };

  const value = useMemo<GatePassContextValue>(
    () => ({
      currentUser,
      authReady,
      isCloudMode,
      isAdminUser,
      requests,
      notifications,
      loginWithGoogle,
      switchCloudAdminRole,
      seedFirestoreSampleData,
      loginWithCredentials,
      loginAsDemoRole,
      logout,
      submitRequest,
      approveRequest,
      rejectRequest,
      verifyPass,
      confirmExit,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoData,
    }),
    [
      currentUser,
      authReady,
      isCloudMode,
      isAdminUser,
      requests,
      notifications,
    ],
  );

  return <GatePassContext.Provider value={value}>{children}</GatePassContext.Provider>;
}

export function useGatePass(): GatePassContextValue {
  const ctx = useContext(GatePassContext);
  if (!ctx) {
    throw new Error('useGatePass must be used within a GatePassProvider');
  }
  return ctx;
}
