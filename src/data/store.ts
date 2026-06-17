import type { User, Course, Enrollment, LearningProgress, AttendanceRecord, QuizAttempt, Certificate, Quiz, EnrollmentStatus, AttendanceStatus, LearningNote, ChapterQuestion, WaitlistEntry } from '../types';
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
  learningNotes: 'ets_learningNotes',
  chapterQuestions: 'ets_chapterQuestions',
  waitlist: 'ets_waitlist',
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
  initStorage(STORAGE_KEYS.learningNotes, []);
  initStorage(STORAGE_KEYS.chapterQuestions, []);
  initStorage(STORAGE_KEYS.waitlist, []);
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

export function withdrawEnrollment(enrollmentId: string): boolean {
  const enrollment = getEnrollmentById(enrollmentId);
  if (!enrollment) return false;
  if (enrollment.status !== 'approved') return false;
  
  const course = getCourseById(enrollment.courseId);
  if (!course) return false;
  
  updateEnrollment(enrollmentId, { status: 'rejected', rejectedReason: '学员主动退课' });
  
  updateCourse(course.id, { currentParticipants: Math.max(0, course.currentParticipants - 1) });
  
  processWaitlistNext(course.id);
  
  return true;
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

export function getLearningNotesByUserAndChapter(userId: string, courseId: string, chapterId: string): LearningNote[] {
  const notes = initStorage<LearningNote[]>(STORAGE_KEYS.learningNotes, []);
  return notes.filter(n => n.userId === userId && n.courseId === courseId && n.chapterId === chapterId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getLearningNotesByUser(userId: string, courseId?: string): LearningNote[] {
  const notes = initStorage<LearningNote[]>(STORAGE_KEYS.learningNotes, []);
  const filtered = notes.filter(n => n.userId === userId && (courseId ? n.courseId === courseId : true));
  return filtered.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function createLearningNote(courseId: string, chapterId: string, userId: string, content: string): LearningNote {
  const notes = initStorage<LearningNote[]>(STORAGE_KEYS.learningNotes, []);
  const now = new Date().toISOString();
  const note: LearningNote = {
    id: generateId('note'),
    courseId,
    chapterId,
    userId,
    content,
    createdAt: now,
    updatedAt: now,
  };
  notes.push(note);
  saveToStorage(STORAGE_KEYS.learningNotes, notes);
  return note;
}

export function updateLearningNote(id: string, content: string): LearningNote | undefined {
  const notes = initStorage<LearningNote[]>(STORAGE_KEYS.learningNotes, []);
  const index = notes.findIndex(n => n.id === id);
  if (index === -1) return undefined;
  notes[index] = { ...notes[index], content, updatedAt: new Date().toISOString() };
  saveToStorage(STORAGE_KEYS.learningNotes, notes);
  return notes[index];
}

export function deleteLearningNote(id: string): boolean {
  const notes = initStorage<LearningNote[]>(STORAGE_KEYS.learningNotes, []);
  const filtered = notes.filter(n => n.id !== id);
  saveToStorage(STORAGE_KEYS.learningNotes, filtered);
  return filtered.length < notes.length;
}

export function getQuestionsByCourse(courseId: string): ChapterQuestion[] {
  const questions = initStorage<ChapterQuestion[]>(STORAGE_KEYS.chapterQuestions, []);
  return questions.filter(q => q.courseId === courseId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getQuestionsByChapter(courseId: string, chapterId: string): ChapterQuestion[] {
  const questions = initStorage<ChapterQuestion[]>(STORAGE_KEYS.chapterQuestions, []);
  return questions.filter(q => q.courseId === courseId && q.chapterId === chapterId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getQuestionsByUser(userId: string): ChapterQuestion[] {
  const questions = initStorage<ChapterQuestion[]>(STORAGE_KEYS.chapterQuestions, []);
  return questions.filter(q => q.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function createQuestion(courseId: string, chapterId: string, userId: string, question: string): ChapterQuestion {
  const questions = initStorage<ChapterQuestion[]>(STORAGE_KEYS.chapterQuestions, []);
  const user = getUserById(userId);
  const q: ChapterQuestion = {
    id: generateId('q'),
    courseId,
    chapterId,
    userId,
    userName: user?.name,
    userAvatar: user?.avatar,
    question,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  questions.push(q);
  saveToStorage(STORAGE_KEYS.chapterQuestions, questions);
  return q;
}

export function answerQuestion(questionId: string, answer: string, answeredBy: string): ChapterQuestion | undefined {
  const questions = initStorage<ChapterQuestion[]>(STORAGE_KEYS.chapterQuestions, []);
  const index = questions.findIndex(q => q.id === questionId);
  if (index === -1) return undefined;
  const now = new Date().toISOString();
  const user = getUserById(answeredBy);
  questions[index] = {
    ...questions[index],
    answer,
    answeredBy: user?.name || answeredBy,
    answeredAt: now,
    status: 'answered',
  };
  saveToStorage(STORAGE_KEYS.chapterQuestions, questions);
  return questions[index];
}

export function getWaitlistByCourse(courseId: string): WaitlistEntry[] {
  const list = initStorage<WaitlistEntry[]>(STORAGE_KEYS.waitlist, []);
  return list.filter(e => e.courseId === courseId && e.status === 'waiting')
    .sort((a, b) => a.position - b.position);
}

export function getWaitlistByUser(userId: string): WaitlistEntry[] {
  const list = initStorage<WaitlistEntry[]>(STORAGE_KEYS.waitlist, []);
  return list.filter(e => e.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getUserWaitlistPosition(courseId: string, userId: string): number | null {
  const list = getWaitlistByCourse(courseId);
  const entry = list.find(e => e.userId === userId);
  return entry ? entry.position : null;
}

export function getUserWaitlistEntry(courseId: string, userId: string): WaitlistEntry | null {
  const list = getWaitlistByCourse(courseId);
  return list.find(e => e.userId === userId && (e.status === 'waiting' || e.status === 'offered')) || null;
}

export function addToWaitlist(courseId: string, userId: string): WaitlistEntry {
  const list = initStorage<WaitlistEntry[]>(STORAGE_KEYS.waitlist, []);
  const user = getUserById(userId);
  const courseList = list.filter(e => e.courseId === courseId && e.status === 'waiting');
  const position = courseList.length + 1;
  
  const entry: WaitlistEntry = {
    id: generateId('wl'),
    courseId,
    userId,
    userName: user?.name,
    userAvatar: user?.avatar,
    position,
    status: 'waiting',
    createdAt: new Date().toISOString(),
  };
  
  list.push(entry);
  saveToStorage(STORAGE_KEYS.waitlist, list);
  return entry;
}

export function removeFromWaitlist(entryId: string): boolean {
  const list = initStorage<WaitlistEntry[]>(STORAGE_KEYS.waitlist, []);
  const entry = list.find(e => e.id === entryId);
  if (!entry) return false;
  
  const wasOffered = entry.status === 'offered';
  const courseId = entry.courseId;
  
  const filtered = list.filter(e => e.id !== entryId);
  
  const remaining = filtered.filter(e => e.courseId === courseId && e.status === 'waiting')
    .sort((a, b) => a.position - b.position);
  remaining.forEach((e, i) => {
    const idx = filtered.findIndex(f => f.id === e.id);
    if (idx >= 0) filtered[idx].position = i + 1;
  });
  
  saveToStorage(STORAGE_KEYS.waitlist, filtered);
  
  if (wasOffered) {
    processWaitlistNext(courseId);
  }
  
  return true;
}

export function processWaitlistNext(courseId: string): WaitlistEntry | null {
  const list = initStorage<WaitlistEntry[]>(STORAGE_KEYS.waitlist, []);
  const courseList = list.filter(e => e.courseId === courseId && e.status === 'waiting')
    .sort((a, b) => a.position - b.position);
  
  if (courseList.length === 0) return null;
  
  const nextEntry = courseList[0];
  const index = list.findIndex(e => e.id === nextEntry.id);
  if (index === -1) return null;
  
  list[index].status = 'offered';
  list[index].offeredAt = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.waitlist, list);
  return list[index];
}

export function enrollFromWaitlist(entryId: string): Enrollment | null {
  const list = initStorage<WaitlistEntry[]>(STORAGE_KEYS.waitlist, []);
  const entry = list.find(e => e.id === entryId);
  if (!entry || entry.status !== 'offered') return null;
  
  const enrollmentResult = createEnrollment(entry.courseId, entry.userId);
  
  if ('error' in enrollmentResult) {
    return null;
  }
  
  const remaining = list.filter(e => e.courseId === entry.courseId && e.status === 'waiting')
    .sort((a, b) => a.position - b.position);
  remaining.forEach((e, i) => {
    const idx = list.findIndex(f => f.id === e.id);
    if (idx >= 0) list[idx].position = i + 1;
  });
  
  const entryIndex = list.findIndex(e => e.id === entryId);
  if (entryIndex >= 0) list.splice(entryIndex, 1);
  
  saveToStorage(STORAGE_KEYS.waitlist, list);
  return enrollmentResult;
}

export function releaseCourseSpot(courseId: string) {
  const course = getCourseById(courseId);
  if (!course) return;
  
  updateCourse(courseId, { currentParticipants: Math.max(0, course.currentParticipants - 1) });
  processWaitlistNext(courseId);
}
