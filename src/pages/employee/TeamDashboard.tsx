import { useState, useMemo } from 'react';
import { getCurrentUser, getAllUsers, getAllCourses, getAllEnrollments, getProgressByEnrollment, getAttemptsByUser, getCertificatesByUser, getUserAnnualStats } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, ENROLLMENT_STATUS_LABELS, ENROLLMENT_STATUS_COLORS, formatDate, formatDateTime } from '../../utils/constants';
import { Users, BookOpen, Award, TrendingUp, Clock, Search, Filter, ChevronDown, ChevronRight, X, BarChart3 } from 'lucide-react';
import type { User, Course, Enrollment, QuizAttempt, Certificate } from '../../types';

export default function TeamDashboard() {
  const user = getCurrentUser()!;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [selectedEmployee, setSelectedEmployee] = useState<User | null>(null);
  
  const allUsers = useMemo(() => getAllUsers(), []);
  const allCourses = useMemo(() => getAllCourses(), []);
  const allEnrollments = useMemo(() => getAllEnrollments(), []);
  
  const subordinates = useMemo(() => allUsers.filter(u => u.managerId === user.id), [allUsers, user.id]);
  const subordinateIds = useMemo(() => subordinates.map(u => u.id), [subordinates]);
  
  const teamEnrollments = useMemo(() => 
    allEnrollments.filter(e => subordinateIds.includes(e.userId)),
    [allEnrollments, subordinateIds]
  );

  const filteredSubordinates = useMemo(() => {
    let result = subordinates;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(u => 
        u.name.toLowerCase().includes(term) || 
        u.department.toLowerCase().includes(term) ||
        u.position.toLowerCase().includes(term)
      );
    }
    return result;
  }, [subordinates, searchTerm]);

  const getEmployeeStats = (emp: User, courseId?: string) => {
    let enrollments = teamEnrollments.filter(e => e.userId === emp.id);
    if (courseId && courseId !== 'all') {
      enrollments = enrollments.filter(e => e.courseId === courseId);
    }
    const completed = enrollments.filter(e => e.status === 'completed').length;
    const totalHours = enrollments
      .filter(e => e.status === 'completed')
      .reduce((sum, e) => {
        const course = allCourses.find(c => c.id === e.courseId);
        return sum + (course?.hours || 0);
      }, 0);

    let attempts: QuizAttempt[] = [];
    if (courseId && courseId !== 'all') {
      const courseEnrollIds = enrollments.map(e => e.id);
      attempts = getAttemptsByUser(emp.id).filter(a => courseEnrollIds.includes(a.enrollmentId));
    } else {
      attempts = getAttemptsByUser(emp.id);
    }
    const avgScore = attempts.length > 0 
      ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length)
      : 0;

    let certs: Certificate[] = [];
    if (courseId && courseId !== 'all') {
      certs = getCertificatesByUser(emp.id).filter(c => c.courseId === courseId);
    } else {
      certs = getCertificatesByUser(emp.id);
    }
    
    return {
      totalEnrollments: enrollments.length,
      completed,
      inProgress: enrollments.filter(e => e.status === 'approved').length,
      totalHours,
      avgScore,
      certCount: certs.length,
      enrollments,
      attempts,
      certificates: certs,
    };
  };

  const teamStats = useMemo(() => {
    const relevantEnrollments = selectedCourse === 'all' 
      ? teamEnrollments 
      : teamEnrollments.filter(e => e.courseId === selectedCourse);
    const totalCourses = relevantEnrollments.length;
    const completed = relevantEnrollments.filter(e => e.status === 'completed').length;
    const inProgress = relevantEnrollments.filter(e => e.status === 'approved').length;
    const totalHours = relevantEnrollments
      .filter(e => e.status === 'completed')
      .reduce((sum, e) => {
        const course = allCourses.find(c => c.id === e.courseId);
        return sum + (course?.hours || 0);
      }, 0);
    const certCount = subordinates.reduce((sum, emp) => {
      if (selectedCourse === 'all') {
        return sum + getCertificatesByUser(emp.id).length;
      }
      return sum + getCertificatesByUser(emp.id).filter(c => c.courseId === selectedCourse).length;
    }, 0);
    
    return { totalCourses, completed, inProgress, totalHours, certCount };
  }, [teamEnrollments, allCourses, subordinates, selectedCourse]);

  const employeeCourses = useMemo(() => {
    if (selectedCourse === 'all') return new Set(teamEnrollments.map(e => e.courseId));
    return new Set([selectedCourse]);
  }, [teamEnrollments, selectedCourse]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-1">👥 团队学习看板</h2>
        <p className="text-gray-500">查看团队成员的培训进度和学习情况</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="card p-5 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100">
          <div className="flex items-center gap-2 text-sm text-blue-600 mb-1">
            <Users className="w-4 h-4" /> 团队人数
          </div>
          <div className="text-3xl font-bold text-blue-700">{subordinates.length}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-green-50 to-emerald-50 border-green-100">
          <div className="flex items-center gap-2 text-sm text-green-600 mb-1">
            <BookOpen className="w-4 h-4" /> 总报名数
          </div>
          <div className="text-3xl font-bold text-green-700">{teamStats.totalCourses}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100">
          <div className="flex items-center gap-2 text-sm text-amber-600 mb-1">
            <Clock className="w-4 h-4" /> 进行中
          </div>
          <div className="text-3xl font-bold text-amber-700">{teamStats.inProgress}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-purple-50 to-pink-50 border-purple-100">
          <div className="flex items-center gap-2 text-sm text-purple-600 mb-1">
            <TrendingUp className="w-4 h-4" /> 已完成
          </div>
          <div className="text-3xl font-bold text-purple-700">{teamStats.completed}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-yellow-50 to-amber-50 border-yellow-100">
          <div className="flex items-center gap-2 text-sm text-yellow-700 mb-1">
            <Award className="w-4 h-4" /> 证书数
          </div>
          <div className="text-3xl font-bold text-yellow-700">{teamStats.certCount}</div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="搜索员工姓名、部门..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="input pl-9 w-64"
              />
            </div>
            <select
              value={selectedCourse}
              onChange={e => setSelectedCourse(e.target.value)}
              className="input w-56"
            >
              <option value="all">全部课程</option>
              {allCourses.map(c => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
          <div className="text-sm text-gray-500">
            共 {filteredSubordinates.length} 位团队成员
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left p-4 font-semibold text-gray-700 text-sm">员工</th>
                <th className="text-center p-4 font-semibold text-gray-700 text-sm">部门</th>
                <th className="text-center p-4 font-semibold text-gray-700 text-sm">报名课程</th>
                <th className="text-center p-4 font-semibold text-gray-700 text-sm">已完成</th>
                <th className="text-center p-4 font-semibold text-gray-700 text-sm">完成率</th>
                <th className="text-center p-4 font-semibold text-gray-700 text-sm">累计学时</th>
                <th className="text-center p-4 font-semibold text-gray-700 text-sm">平均分数</th>
                <th className="text-center p-4 font-semibold text-gray-700 text-sm">证书数</th>
                <th className="text-center p-4 font-semibold text-gray-700 text-sm">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredSubordinates.map(emp => {
                const stats = getEmployeeStats(emp, selectedCourse);
                const completionRate = stats.totalEnrollments > 0 
                  ? Math.round((stats.completed / stats.totalEnrollments) * 100) 
                  : 0;

                const hasMatchingCourse = selectedCourse === 'all' || 
                  stats.enrollments.some(e => e.courseId === selectedCourse);
                
                if (selectedCourse !== 'all' && !hasMatchingCourse) return null;

                return (
                  <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <img src={emp.avatar} alt="" className="w-9 h-9 rounded-full" />
                        <div>
                          <div className="font-medium text-gray-800">{emp.name}</div>
                          <div className="text-xs text-gray-500">{emp.position}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-center text-gray-600 text-sm">{emp.department}</td>
                    <td className="p-4 text-center font-semibold text-gray-800">{stats.totalEnrollments}</td>
                    <td className="p-4 text-center font-semibold text-green-600">{stats.completed}</td>
                    <td className="p-4 text-center">
                      <div className="flex items-center gap-2 justify-center">
                        <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-primary-500 to-indigo-500 rounded-full"
                            style={{ width: `${completionRate}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-600">{completionRate}%</span>
                      </div>
                    </td>
                    <td className="p-4 text-center font-semibold text-blue-600">{stats.totalHours}h</td>
                    <td className="p-4 text-center">
                      {stats.avgScore > 0 ? (
                        <span className={`font-semibold ${stats.avgScore >= 80 ? 'text-green-600' : stats.avgScore >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
                          {stats.avgScore}分
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <span className="font-semibold text-amber-600">{stats.certCount}个</span>
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => setSelectedEmployee(emp)}
                        className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1 mx-auto"
                      >
                        查看详情 <ChevronRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredSubordinates.length === 0 && (
          <div className="p-12 text-center text-gray-400">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>没有找到匹配的团队成员</p>
          </div>
        )}
      </div>

      {selectedEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto card animate-slide-up">
            <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <img src={selectedEmployee.avatar} alt="" className="w-12 h-12 rounded-full" />
                <div>
                  <h3 className="font-bold text-lg text-gray-800">{selectedEmployee.name}</h3>
                  <p className="text-sm text-gray-500">{selectedEmployee.department} · {selectedEmployee.position}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedEmployee(null)}
                className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-6">
              {(() => {
                const stats = getEmployeeStats(selectedEmployee, selectedCourse);
                const annualStats = getUserAnnualStats(selectedEmployee.id, new Date().getFullYear());
                
                return (
                  <>
                    <div className="grid grid-cols-4 gap-3">
                      <div className="p-4 bg-blue-50 rounded-xl text-center">
                        <div className="text-2xl font-bold text-blue-700">{stats.totalEnrollments}</div>
                        <div className="text-xs text-blue-600 mt-1">总报名</div>
                      </div>
                      <div className="p-4 bg-green-50 rounded-xl text-center">
                        <div className="text-2xl font-bold text-green-700">{stats.completed}</div>
                        <div className="text-xs text-green-600 mt-1">已完成</div>
                      </div>
                      <div className="p-4 bg-purple-50 rounded-xl text-center">
                        <div className="text-2xl font-bold text-purple-700">{annualStats.totalHours}h</div>
                        <div className="text-xs text-purple-600 mt-1">年度学时</div>
                      </div>
                      <div className="p-4 bg-amber-50 rounded-xl text-center">
                        <div className="text-2xl font-bold text-amber-700">{stats.certCount}</div>
                        <div className="text-xs text-amber-600 mt-1">获得证书</div>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-primary-500" />
                        培训课程明细
                      </h4>
                      <div className="space-y-2">
                        {stats.enrollments.length === 0 ? (
                          <div className="text-center py-6 text-gray-400">暂无报名记录</div>
                        ) : (
                          stats.enrollments.map(e => {
                            const course = allCourses.find(c => c.id === e.courseId);
                            const progress = getProgressByEnrollment(e.id);
                            const progressPercent = course && course.chapters.length > 0
                              ? Math.round((progress.filter(p => p.completed).length / course.chapters.length) * 100)
                              : 0;
                            
                            return (
                              <div key={e.id} className="p-4 bg-gray-50 rounded-xl">
                                <div className="flex items-start justify-between gap-4 flex-wrap">
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-800 truncate">{course?.title}</div>
                                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                      <span className={`badge ${METHOD_COLORS[course?.method || 'online']} text-xs`}>
                                        {METHOD_LABELS[course?.method || 'online']}
                                      </span>
                                      <span>报名于 {formatDate(e.appliedAt)}</span>
                                    </div>
                                  </div>
                                  <span className={`badge ${ENROLLMENT_STATUS_COLORS[e.status]} text-xs`}>
                                    {ENROLLMENT_STATUS_LABELS[e.status]}
                                  </span>
                                </div>
                                {e.status === 'approved' && course && (
                                  <div className="mt-3">
                                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                                      <span>学习进度</span>
                                      <span>{progressPercent}%</span>
                                    </div>
                                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-gradient-to-r from-primary-500 to-indigo-500 rounded-full transition-all"
                                        style={{ width: `${progressPercent}%` }}
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {stats.attempts.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                          <BarChart3 className="w-5 h-5 text-primary-500" />
                          测验成绩
                        </h4>
                        <div className="space-y-2">
                          {stats.attempts.slice(0, 5).map(attempt => {
                            const course = allCourses.find(c => allEnrollments.find(e => e.id === attempt.enrollmentId)?.courseId === c.id);
                            return (
                              <div key={attempt.id} className="p-3 bg-gray-50 rounded-lg flex items-center justify-between">
                                <div>
                                  <div className="text-sm font-medium text-gray-800">{course?.title}</div>
                                  <div className="text-xs text-gray-500">{formatDateTime(attempt.attemptedAt)}</div>
                                </div>
                                <div className={`font-bold ${attempt.passed ? 'text-green-600' : 'text-red-600'}`}>
                                  {attempt.score}/{attempt.totalScore}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {stats.certificates.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                          <Award className="w-5 h-5 text-amber-500" />
                          获得证书
                        </h4>
                        <div className="grid grid-cols-2 gap-3">
                          {stats.certificates.map(cert => {
                            const course = allCourses.find(c => c.id === cert.courseId);
                            return (
                              <div key={cert.id} className="p-4 bg-gradient-to-br from-amber-50 to-yellow-50 border border-amber-200 rounded-xl">
                                <div className="text-lg mb-1">🏆</div>
                                <div className="font-medium text-gray-800 text-sm truncate">{course?.title}</div>
                                <div className="text-xs text-gray-500 mt-1">{formatDate(cert.issuedAt)}</div>
                                <div className="text-xs font-semibold text-amber-700 mt-1">{cert.score}分通过</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
