import type { User, Course, Enrollment, LearningProgress, AttendanceRecord, QuizAttempt, Certificate, Quiz, EnrollmentStatus, AttendanceStatus } from '../types';
import { mockUsers, mockCourses, mockEnrollments, mockLearningProgress, mockAttendanceRecords, mockQuizAttempts, mockCertificates, mockQuizzes } from './mockData';

const STORAGE_KEYS = {
  users: 'ets_users',
  courses: 'ets_courses',
  enrollments: 'ets_enrollments',
  learningProgress: 'ets_learningProgress',
  attendance: 'ets_attendance',
  quizzes: 'ets_quizzes',
  quizAttempts: 'ets_quizAttempts',
  certificates: 'ets_certificates',
  currentUserId: 'ets_currentUserId',
};

function initStorage<T>(key: string, defaultValue: T): T {
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      localStorage.setItem(key, JSON.stringify(defaultValue));
      return defaultValue;
    }
  }
  localStorage.setItem(key, JSON.stringify(defaultValue));
  return defaultValue;
}

function saveToStorage<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function initAllData() {
  initStorage(STORAGE_KEYS.users, mockUsers);
  initStorage(STORAGE_KEYS.courses, mockCourses);
  initStorage(STORAGE_KEYS.enrollments, mockEnrollments);
  initStorage(STORAGE_KEYS.learningProgress, mockLearningProgress);
  initStorage(STORAGE_KEYS.attendance, mockAttendanceRecords);
  initStorage(STORAGE_KEYS.quizzes, mockQuizzes);
  initStorage(STORAGE_KEYS.quizAttempts, mockQuizAttempts);
  initStorage(STORAGE_KEYS.certificates, mockCertificates);
}

export function resetAllData() {
  Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
  initAllData();
}

export function setCurrentUserId(userId: string | null) {
  if (userId) {
    localStorage.setItem(STORAGE_KEYS.currentUserId, userId);
  } else {
    localStorage.removeItem(STORAGE_KEYS.currentUserId);
  }
}

export function getCurrentUserId(): string | null {
  return localStorage.getItem(STORAGE_KEYS.currentUserId);
}

export function getAllUsers(): User[] {
  return initStorage(STORAGE_KEYS.users, mockUsers);
}

export function getUserById(id: string): User | undefined {
  return getAllUsers().find(u => u.id === id);
}

export function getCurrentUser(): User | undefined {
  const id = getCurrentUserId();
  return id ? getUserById(id) : undefined;
}

export function getAllCourses(): Course[] {
  return initStorage(STORAGE_KEYS.courses, mockCourses);
}

export function getCourseById(id: string): Course | undefined {
  return getAllCourses().find(c => c.id === id);
}

export function createCourse(course: Omit<Course, 'id' | 'currentParticipants' | 'status'>): Course {
  const courses = getAllCourses();
  const today = new Date().toISOString().split('T')[0];
  let status: Course['status'] = 'upcoming';
  if (today > course.endDate) status = 'ended';
  else if (today >= course.startDate) status = 'ongoing';

  const newCourse: Course = {
    ...course,
    id: generateId('c'),
    currentParticipants: 0,
    status,
  };
  courses.push(newCourse);
  saveToStorage(STORAGE_KEYS.courses, courses);
  return newCourse;
}

export function updateCourse(id: string, updates: Partial<Course>): Course | undefined {
  const courses = getAllCourses();
  const index = courses.findIndex(c => c.id === id);
  if (index === -1) return undefined;
  courses[index] = { ...courses[index], ...updates };
  saveToStorage(STORAGE_KEYS.courses, courses);
  return courses[index];
}

export function deleteCourse(id: string): boolean {
  const courses = getAllCourses();
  const filtered = courses.filter(c => c.id !== id);
  if (filtered.length === courses.length) return false;
  saveToStorage(STORAGE_KEYS.courses, filtered);
  return true;
}

export function getAllEnrollments(): Enrollment[] {
  return initStorage(STORAGE_KEYS.enrollments, mockEnrollments);
}

export function getEnrollmentsByUserId(userId: string): Enrollment[] {
  return getAllEnrollments().filter(e => e.userId === userId);
}

export function getEnrollmentsByCourseId(courseId: string): Enrollment[] {
  return getAllEnrollments().filter(e => e.courseId === courseId);
}

export function getEnrollmentById(id: string): Enrollment | undefined {
  return getAllEnrollments().find(e => e.id === id);
}

export function createEnrollment(courseId: string, userId: string): Enrollment | { error: string } {
  const enrollments = getAllEnrollments();
  const course = getCourseById(courseId);
  if (!course) return { error: '课程不存在' };

  if (enrollments.some(e => e.courseId === courseId && e.userId === userId)) {
    return { error: '您已报名该课程' };
  }

  if (course.currentParticipants >= course.maxParticipants) {
    return { error: '该课程名额已满' };
  }

  const now = new Date().toISOString();
  const newEnrollment: Enrollment = {
    id: generateId('e'),
    courseId,
    userId,
    status: course.needApproval ? 'pending' : 'approved',
    appliedAt: now,
    managerApprovalStatus: course.needApproval ? 'pending' : undefined,
  };
  enrollments.push(newEnrollment);
  saveToStorage(STORAGE_KEYS.enrollments, enrollments);

  if (!course.needApproval) {
    updateCourse(courseId, { currentParticipants: course.currentParticipants + 1 });
  }

  return newEnrollment;
}

export function updateEnrollment(id: string, updates: Partial<Enrollment>): Enrollment | undefined {
  const enrollments = getAllEnrollments();
  const index = enrollments.findIndex(e => e.id === id);
  if (index === -1) return undefined;
  enrollments[index] = { ...enrollments[index], ...updates };
  saveToStorage(STORAGE_KEYS.enrollments, enrollments);

  if (updates.status === 'approved' && !enrollments[index].approvedAt) {
    const course = getCourseById(enrollments[index].courseId);
    if (course) {
      updateCourse(course.id, { currentParticipants: course.currentParticipants + 1 });
    }
  }

  return enrollments[index];
}

export function approveEnrollmentByManager(enrollmentId: string): Enrollment | undefined {
  const enrollment = getEnrollmentById(enrollmentId);
  if (!enrollment) return undefined;
  const course = getCourseById(enrollment.courseId);
  if (!course) return undefined;
  
  if (course.currentParticipants >= course.maxParticipants) {
    return undefined;
  }
  
  const now = new Date().toISOString();
  const updated = updateEnrollment(enrollmentId, {
    managerApprovalStatus: 'approved',
    managerApprovedAt: now,
    status: 'approved',
    approvedAt: now,
  });
  
  if (updated) {
    updateCourse(course.id, { currentParticipants: course.currentParticipants + 1 });
  }
  
  return updated;
}

export function rejectEnrollmentByManager(enrollmentId: string, reason: string): Enrollment | undefined {
  const enrollment = getEnrollmentById(enrollmentId);
  if (!enrollment) return undefined;
  
  const updated = updateEnrollment(enrollmentId, {
    managerApprovalStatus: 'rejected',
    status: 'rejected',
    rejectedReason: reason,
  });
  
  return updated;
}

export function getLearningProgress(): LearningProgress[] {
  return initStorage(STORAGE_KEYS.learningProgress, mockLearningProgress);
}

export function getProgressByEnrollment(enrollmentId: string): LearningProgress[] {
  return getLearningProgress().filter(p => p.enrollmentId === enrollmentId);
}

export function updateChapterProgress(enrollmentId: string, chapterId: string, progressPercent: number, completed?: boolean): LearningProgress {
  const allProgress = getLearningProgress();
  const existing = allProgress.find(p => p.enrollmentId === enrollmentId && p.chapterId === chapterId);
  let result: LearningProgress;

  if (existing) {
    existing.progressPercent = progressPercent;
    if (completed !== undefined) existing.completed = completed;
    if (completed && !existing.completedAt) existing.completedAt = new Date().toISOString();
    result = existing;
  } else {
    result = {
      id: generateId('lp'),
      enrollmentId,
      chapterId,
      progressPercent,
      completed: completed || progressPercent >= 100,
      completedAt: (completed || progressPercent >= 100) ? new Date().toISOString() : undefined,
    };
    allProgress.push(result);
  }
  saveToStorage(STORAGE_KEYS.learningProgress, allProgress);
  return result;
}

export function getAttendanceRecords(): AttendanceRecord[] {
  return initStorage(STORAGE_KEYS.attendance, mockAttendanceRecords);
}

export function getAttendanceByCourse(courseId: string): AttendanceRecord[] {
  return getAttendanceRecords().filter(a => a.courseId === courseId);
}

export function getAttendanceByUserAndCourse(userId: string, courseId: string): AttendanceRecord[] {
  return getAttendanceRecords().filter(a => a.userId === userId && a.courseId === courseId);
}

export function createAttendanceRecord(courseId: string, userId: string, date: string, signInCode: string): AttendanceRecord | { error: string } {
  const course = getCourseById(courseId);
  if (!course) return { error: '课程不存在' };
  if (course.signInCode !== signInCode) return { error: '签到码错误' };

  const records = getAttendanceRecords();
  if (records.some(r => r.courseId === courseId && r.userId === userId && r.date === date)) {
    return { error: '今日已签到' };
  }

  const signInTime = new Date();
  const expectedStart = new Date(`${date}T09:00:00`);
  const diffMinutes = (signInTime.getTime() - expectedStart.getTime()) / 60000;
  const status: AttendanceStatus = diffMinutes > 15 ? 'late' : 'present';

  const record: AttendanceRecord = {
    id: generateId('a'),
    courseId,
    userId,
    date,
    status,
    signedInAt: signInTime.toISOString(),
  };
  records.push(record);
  saveToStorage(STORAGE_KEYS.attendance, records);
  return record;
}

export function markAbsent(courseId: string, userId: string, date: string): AttendanceRecord {
  const records = getAttendanceRecords();
  const existing = records.find(r => r.courseId === courseId && r.userId === userId && r.date === date);
  if (existing) {
    existing.status = 'absent';
    saveToStorage(STORAGE_KEYS.attendance, records);
    return existing;
  }
  const record: AttendanceRecord = {
    id: generateId('a'),
    courseId,
    userId,
    date,
    status: 'absent',
  };
  records.push(record);
  saveToStorage(STORAGE_KEYS.attendance, records);
  return record;
}

export function getAllQuizzes(): Quiz[] {
  return initStorage(STORAGE_KEYS.quizzes, mockQuizzes);
}

export function getQuizByCourseId(courseId: string): Quiz | undefined {
  return getAllQuizzes().find(q => q.courseId === courseId);
}

export function createQuiz(quizData: Omit<Quiz, 'id'>): Quiz {
  const quizzes = getAllQuizzes();
  const quiz: Quiz = {
    ...quizData,
    id: generateId('quiz'),
  };
  quizzes.push(quiz);
  saveToStorage(STORAGE_KEYS.quizzes, quizzes);
  return quiz;
}

export function updateQuiz(id: string, updates: Partial<Quiz>): Quiz | undefined {
  const quizzes = getAllQuizzes();
  const index = quizzes.findIndex(q => q.id === id);
  if (index === -1) return undefined;
  quizzes[index] = { ...quizzes[index], ...updates };
  saveToStorage(STORAGE_KEYS.quizzes, quizzes);
  return quizzes[index];
}

export function getQuizAttempts(): QuizAttempt[] {
  return initStorage(STORAGE_KEYS.quizAttempts, mockQuizAttempts);
}

export function getAttemptsByUser(userId: string): QuizAttempt[] {
  return getQuizAttempts().filter(a => a.userId === userId);
}

export function getAttemptByEnrollment(enrollmentId: string): QuizAttempt | undefined {
  return getQuizAttempts().find(a => a.enrollmentId === enrollmentId);
}

export function createQuizAttempt(
  quizId: string,
  userId: string,
  enrollmentId: string,
  answers: { questionId: string; answer: string | string[] }[]
): QuizAttempt {
  const quiz = getAllQuizzes().find(q => q.id === quizId)!;
  let score = 0;

  quiz.questions.forEach(q => {
    const userAnswer = answers.find(a => a.questionId === q.id);
    if (!userAnswer) return;

    if (q.type === 'multiple') {
      const correctArr = q.correctAnswer as string[];
      const userArr = userAnswer.answer as string[];
      if (correctArr.length === userArr.length && correctArr.every(c => userArr.includes(c))) {
        score += q.score;
      }
    } else if (q.type === 'text') {
      const correct = q.correctAnswer as string;
      const user = userAnswer.answer as string;
      const keywords = correct.split(/[，,、\s]+/).filter(k => k.length > 0);
      const matchCount = keywords.filter(k => user.includes(k)).length;
      if (matchCount >= Math.ceil(keywords.length * 0.6)) {
        score += Math.round(q.score * (matchCount / keywords.length));
      }
    } else {
      if (userAnswer.answer === q.correctAnswer) {
        score += q.score;
      }
    }
  });

  const attempt: QuizAttempt = {
    id: generateId('qa'),
    quizId,
    userId,
    enrollmentId,
    score,
    totalScore: quiz.totalScore,
    passed: score >= quiz.passScore,
    attemptedAt: new Date().toISOString(),
    answers,
  };

  const attempts = getQuizAttempts();
  attempts.push(attempt);
  saveToStorage(STORAGE_KEYS.quizAttempts, attempts);

  if (attempt.passed) {
    const enrollment = getEnrollmentById(enrollmentId);
    if (enrollment) {
      updateEnrollment(enrollmentId, { status: 'completed', completedAt: new Date().toISOString() });
      createCertificate(enrollment.courseId, userId, score);
    }
  }

  return attempt;
}

export function getCertificates(): Certificate[] {
  return initStorage(STORAGE_KEYS.certificates, mockCertificates);
}

export function getCertificatesByUser(userId: string): Certificate[] {
  return getCertificates().filter(c => c.userId === userId);
}

export function createCertificate(courseId: string, userId: string, score: number): Certificate {
  const course = getCourseById(courseId)!;
  const date = new Date();
  const cert: Certificate = {
    id: generateId('cert'),
    courseId,
    userId,
    issuedAt: date.toISOString(),
    certificateNo: `CERT-${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
    score,
    hours: course.hours,
  };
  const certs = getCertificates();
  certs.push(cert);
  saveToStorage(STORAGE_KEYS.certificates, certs);
  return cert;
}

export function getUserAnnualStats(userId: string, year: number) {
  const enrollments = getEnrollmentsByUserId(userId);
  const courses = getAllCourses();
  const attempts = getAttemptsByUser(userId);
  const certificates = getCertificatesByUser(userId);

  const yearStart = new Date(`${year}-01-01`).toISOString();
  const yearEnd = new Date(`${year + 1}-01-01`).toISOString();

  const completedEnrollments = enrollments.filter(e =>
    e.status === 'completed' && e.completedAt && e.completedAt >= yearStart && e.completedAt < yearEnd
  );

  const completedCourseIds = completedEnrollments.map(e => e.courseId);
  const completedCourses = courses.filter(c => completedCourseIds.includes(c.id));

  const totalHours = completedCourses.reduce((sum, c) => sum + c.hours, 0);
  const yearAttempts = attempts.filter(a => a.attemptedAt >= yearStart && a.attemptedAt < yearEnd);
  const avgScore = yearAttempts.length > 0
    ? Math.round(yearAttempts.reduce((sum, a) => sum + a.score, 0) / yearAttempts.length)
    : 0;
  const certCount = certificates.filter(c => c.issuedAt >= yearStart && c.issuedAt < yearEnd).length;

  return {
    year,
    totalHours,
    completedCourses: completedCourses.length,
    certificates: certCount,
    avgScore,
  };
}

export function getMonthlyHours(userId: string, year: number): { month: number; hours: number }[] {
  const enrollments = getEnrollmentsByUserId(userId);
  const courses = getAllCourses();
  const result = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, hours: 0 }));

  enrollments.forEach(e => {
    if (e.status === 'completed' && e.completedAt) {
      const date = new Date(e.completedAt);
      if (date.getFullYear() === year) {
        const course = courses.find(c => c.id === e.courseId);
        if (course) {
          result[date.getMonth()].hours += course.hours;
        }
      }
    }
  });

  return result;
}
