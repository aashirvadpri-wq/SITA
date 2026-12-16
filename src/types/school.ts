export const CLASS_LIST = [
  'NUR',
  'LKG',
  'UKG',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
] as const;

export type ClassKey = (typeof CLASS_LIST)[number];

export type GenderOption = 'Male' | 'Female' | 'Other' | '';
export type ExamType = 'Annual' | 'Half-Yearly' | 'Quarterly' | 'Unit Test';
export type ResultStatus = 'PASS' | 'PROMOTED' | 'NEEDS IMPROVEMENT' | 'COMPARTMENT' | 'ABSENT';

export const BLUEPRINT_LIMITS = {
  schoolName: 160,
  schoolTagline: 160,
  schoolAddress: 240,
  schoolContact: 40,
  principalName: 100,
  examControllerName: 100,
  currentSession: 20,
  assetDataUrl: 150000,
  classTeacherName: 100,
  studentName: 120,
  section: 10,
  rollNo: 24,
  dob: 20,
  aparId: 40,
  aadharNo: 20,
  penNo: 40,
  parentName: 120,
  address: 300,
  contactNo: 24,
  photoDataUrl: 200000,
  examName: 100,
  instructions: 600,
  timetableNote: 1200,
  remark: 300,
  attendance: 20,
  issueDate: 20,
} as const;

export interface SchoolProfile {
  ownerId: string;
  schoolName: string;
  schoolTagline: string;
  schoolAddress: string;
  schoolContact: string;
  principalName: string;
  examControllerName: string;
  currentSession: string;
  logoDataUrl: string;
  principalSigDataUrl: string;
  examControllerSigDataUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassConfig {
  ownerId: string;
  classKey: ClassKey;
  classTeacherName: string;
  classTeacherSigDataUrl: string;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  ownerId: string;
  name: string;
  className: ClassKey;
  section: string;
  rollNo: string;
  dob: string;
  gender: GenderOption;
  aparId: string;
  aadharNo: string;
  penNo: string;
  fatherName: string;
  fatherAadhar: string;
  motherName: string;
  motherAadhar: string;
  address: string;
  contactNo: string;
  session: string;
  hasPhoto: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentPhoto {
  ownerId: string;
  studentId: string;
  photoDataUrl: string;
  updatedAt?: unknown;
}

export interface Exam {
  id: string;
  ownerId: string;
  examName: string;
  session: string;
  examType: ExamType;
  startDate: string;
  endDate: string;
  instructions: string;
  timetableNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubjectMarkBreakdown {
  viva?: number;
  written: number;
  unitTest: number;
}

export interface Marksheet {
  id: string;
  ownerId: string;
  studentId: string;
  examId: string;
  examName: string;
  session: string;
  className: ClassKey;
  subjectMarks: Record<string, SubjectMarkBreakdown>;
  gradeMarks: Record<string, string>;
  totalObtained: number;
  totalMax: number;
  percentage: number;
  overallGrade: string;
  resultStatus: ResultStatus;
  attendanceDays: string;
  totalWorkingDays: string;
  remark: string;
  issueDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type IntakeSubmissionStatus = 'pending' | 'saved';

export interface IntakeForm {
  ownerId: string;
  formCode: string;
  schoolName: string;
  currentSession: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface IntakeSubmission {
  id: string;
  ownerId: string;
  formCode: string;
  name: string;
  className: ClassKey;
  section: string;
  rollNo: string;
  dob: string;
  gender: GenderOption;
  aparId: string;
  aadharNo: string;
  penNo: string;
  fatherName: string;
  fatherAadhar: string;
  motherName: string;
  motherAadhar: string;
  address: string;
  contactNo: string;
  session: string;
  photoDataUrl: string;
  status: IntakeSubmissionStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

