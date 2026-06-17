export type TrainingMethod = 'online' | 'offline' | 'live';
export type SkillCategory = '技术开发' | '管理能力' | '软技能' | '行业知识' | '安全合规' | '产品设计';
export type EnrollmentStatus = 'pending' | 'approved' | 'rejected' | 'completed';
export type AttendanceStatus = 'present' | 'late' | 'absent';
export type UserRole = 'hr' | 'employee' | 'manager';

export interface User {
  id: string;
  name: string;
  email: string;
  department: string;
  position: string;
  role: UserRole;
  avatar: string;
  managerId?: string;
}

export interface Chapter {
  id: string;
  title: string;
  duration: number;
  videoUrl?: string;
  materials?: { name: string; type: string; url: string }[];
  order: number;
}

export interface QuizQuestion {
  id: string;
  type: 'single' | 'multiple' | 'text';
  question: string;
  options?: string[];
  correctAnswer: string | string[];
  score: number;
}

export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  passScore: number;
  totalScore: number;
  questions: QuizQuestion[];
  durationMinutes: number;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  method: TrainingMethod;
  category: SkillCategory;
  startDate: string;
  endDate: string;
  enrollmentDeadline: string;
  maxParticipants: number;
  currentParticipants: number;
  needApproval: boolean;
  instructor: string;
  location?: string;
  liveUrl?: string;
  coverImage: string;
  hours: number;
  chapters: Chapter[];
  signInCode?: string;
  status: 'upcoming' | 'ongoing' | 'ended';
  tags: string[];
}

export interface Enrollment {
  id: string;
  courseId: string;
  userId: string;
  status: EnrollmentStatus;
  appliedAt: string;
  approvedAt?: string;
  rejectedReason?: string;
  completedAt?: string;
  managerApprovalStatus?: 'pending' | 'approved' | 'rejected';
  managerApprovedAt?: string;
}

export interface LearningProgress {
  id: string;
  enrollmentId: string;
  chapterId: string;
  completed: boolean;
  completedAt?: string;
  progressPercent: number;
}

export interface AttendanceRecord {
  id: string;
  courseId: string;
  userId: string;
  date: string;
  status: AttendanceStatus;
  signedInAt?: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  userId: string;
  enrollmentId: string;
  score: number;
  totalScore: number;
  passed: boolean;
  attemptedAt: string;
  answers: { questionId: string; answer: string | string[] }[];
}

export interface Certificate {
  id: string;
  courseId: string;
  userId: string;
  issuedAt: string;
  certificateNo: string;
  score: number;
  hours: number;
}

export interface LearningRecord {
  year: number;
  totalHours: number;
  completedCourses: number;
  certificates: number;
  avgScore: number;
}

export interface LearningNote {
  id: string;
  courseId: string;
  chapterId: string;
  userId: string;
  userName?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChapterQuestion {
  id: string;
  courseId: string;
  chapterId: string;
  userId: string;
  userName?: string;
  userAvatar?: string;
  question: string;
  answer?: string;
  answeredBy?: string;
  answeredAt?: string;
  createdAt: string;
  status: 'pending' | 'answered';
}

export interface WaitlistEntry {
  id: string;
  courseId: string;
  userId: string;
  userName?: string;
  userAvatar?: string;
  position: number;
  status: 'waiting' | 'offered' | 'expired' | 'cancelled';
  createdAt: string;
  offeredAt?: string;
}
