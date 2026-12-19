export enum UserRole {
  STUDENT = 'student',
  FACULTY = 'faculty',
  SECURITY = 'security',
}

export enum PassStatus {
  PENDING = 'Pending',
  APPROVED = 'Approved',
  REJECTED = 'Rejected',
  EXITED = 'Exited',
}

export type LeaveReasonOption =
  | 'Going Home'
  | 'Personal Work'
  | 'Medical'
  | 'Family Emergency'
  | 'Other';

export interface UserAccount {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  password: string;
  avatarUrl: string;
  department: string;
  // Student fields
  rollNumber?: string;
  yearOfStudy?: string;
  parentName?: string;
  parentContact?: string;
  hostelBlock?: string;
  // Faculty fields
  designation?: string;
  facultyCode?: string;
  // Security fields
  badgeNumber?: string;
  gatePost?: string;
}

export interface GatePassRequest {
  id: string; // REQ-2026-XXXX
  passId?: string; // GP-2026-XXXX (generated only after approval)
  verificationToken?: string; // Short opaque token for QR payload (no PII)
  studentId: string;
  studentName: string;
  rollNumber: string;
  department: string;
  yearOfStudy: string;
  reasonCategory: LeaveReasonOption;
  customReason?: string;
  reasonDisplay: string;
  dateOfLeaving: string; // YYYY-MM-DD
  departureTime: string; // HH:mm
  parentContact: string;
  status: PassStatus;
  submittedAt: string; // ISO timestamp
  // Faculty review fields
  reviewedByName?: string;
  reviewedByDesignation?: string;
  reviewedByDepartment?: string;
  reviewedAt?: string; // ISO timestamp
  facultyRemarks?: string;
  // Security exit fields
  exitedAt?: string; // ISO timestamp
  verifiedBySecurityName?: string;
  verifiedGatePost?: string;
}

export interface AppNotification {
  id: string;
  targetRole: UserRole | 'parent_demo';
  targetUserId?: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  relatedRequestId?: string;
  type: 'info' | 'success' | 'warning' | 'error';
  isParentDemo?: boolean;
}

export type VerificationOutcome =
  | 'VALID'
  | 'PENDING'
  | 'REJECTED'
  | 'EXPIRED'
  | 'ALREADY_EXITED'
  | 'NOT_FOUND';

export interface VerificationResult {
  outcome: VerificationOutcome;
  request?: GatePassRequest;
  message: string;
  checkedAt: string;
}
