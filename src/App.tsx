import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import LoginPage from './pages/LoginPage';
import EmployeeLayout from './layouts/EmployeeLayout';
import HRLayout from './layouts/HRLayout';
import CourseCatalog from './pages/employee/CourseCatalog';
import CourseDetail from './pages/employee/CourseDetail';
import LearningCenter from './pages/employee/LearningCenter';
import MyEnrollments from './pages/employee/MyEnrollments';
import MyRecords from './pages/employee/MyRecords';
import MyCertificates from './pages/employee/MyCertificates';
import SignInPage from './pages/employee/SignInPage';
import QuizPage from './pages/employee/QuizPage';
import TeamDashboard from './pages/employee/TeamDashboard';
import HRDashboard from './pages/hr/HRDashboard';
import CourseManagement from './pages/hr/CourseManagement';
import CourseForm from './pages/hr/CourseForm';
import ApprovalCenter from './pages/hr/ApprovalCenter';
import AttendanceManagement from './pages/hr/AttendanceManagement';
import ReportCenter from './pages/hr/ReportCenter';
import EmployeeRecords from './pages/hr/EmployeeRecords';
import { getCurrentUser } from './data/store';
import type { User } from './types';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | undefined>(getCurrentUser());

  useEffect(() => {
    const checkUser = () => setCurrentUser(getCurrentUser());
    window.addEventListener('storage', checkUser);
    return () => window.removeEventListener('storage', checkUser);
  }, []);

  if (!currentUser) {
    return <LoginPage onLogin={() => setCurrentUser(getCurrentUser())} />;
  }

  if (currentUser.role === 'hr') {
    return (
      <Routes>
        <Route path="/hr" element={<HRLayout user={currentUser} onLogout={() => setCurrentUser(undefined)} />}>
          <Route index element={<HRDashboard />} />
          <Route path="courses" element={<CourseManagement />} />
          <Route path="courses/new" element={<CourseForm />} />
          <Route path="courses/:id/edit" element={<CourseForm />} />
          <Route path="approvals" element={<ApprovalCenter />} />
          <Route path="attendance" element={<AttendanceManagement />} />
          <Route path="reports" element={<ReportCenter />} />
          <Route path="employees" element={<EmployeeRecords />} />
        </Route>
        <Route path="*" element={<Navigate to="/hr" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<EmployeeLayout user={currentUser} onLogout={() => setCurrentUser(undefined)} />}>
        <Route index element={<CourseCatalog />} />
        <Route path="courses/:id" element={<CourseDetail />} />
        <Route path="learning/:enrollmentId" element={<LearningCenter />} />
        <Route path="my-enrollments" element={<MyEnrollments />} />
        <Route path="team-dashboard" element={<TeamDashboard />} />
        <Route path="my-records" element={<MyRecords />} />
        <Route path="my-certificates" element={<MyCertificates />} />
        <Route path="signin/:courseId" element={<SignInPage />} />
        <Route path="quiz/:enrollmentId" element={<QuizPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
