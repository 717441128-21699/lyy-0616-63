import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getAllCourses, getAllEnrollments, getAllUsers, getCertificates, getQuizAttempts, getUserAnnualStats, getMonthlyHours } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, ENROLLMENT_STATUS_LABELS, ENROLLMENT_STATUS_COLORS, formatDate, formatDateTime } from '../../utils/constants';
import type { User, TrainingMethod, EnrollmentStatus } from '../../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Search, Filter, Users, BookOpen, Award, Clock, ChevronRight, FileDown, BarChart3, Calendar, X } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function EmployeeRecords() {
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [year, setYear] = useState(new Date().getFullYear());
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const courses = getAllCourses();
  const enrollments = getAllEnrollments();
  const users = getAllUsers();
  const certificates = getCertificates();
  const attempts = getQuizAttempts();

  const departments = Array.from(new Set(users.map(u => u.department)));
  const years = Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - i);
  const employeeUsers = users.filter(u => u.role === 'employee');

  const usersWithStats = useMemo(() => {
    return employeeUsers.map(u => {
      const stats = getUserAnnualStats(u.id, year);
      const userEnrollments = enrollments.filter(e => e.userId === u.id);
      return {
        ...u,
        stats,
        enrollmentCount: userEnrollments.length,
        completedEnrollments: userEnrollments.filter(e => e.status === 'completed').length,
      };
    }).filter(u => {
      if (search && !u.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (departmentFilter !== 'all' && u.department !== departmentFilter) return false;
      return true;
    }).sort((a, b) => b.stats.totalHours - a.stats.totalHours);
  }, [year, search, departmentFilter]);

  const selectedUserStats = useMemo(() => {
    if (!selectedUser) return null;
    const stats = getUserAnnualStats(selectedUser.id, year);
    const monthlyData = getMonthlyHours(selectedUser.id, year).map(d => ({
      month: `${d.month}月`,
      hours: d.hours,
    }));
    const userEnrollments = enrollments.filter(e => e.userId === selectedUser.id);
    const userCerts = certificates.filter(c => c.userId === selectedUser.id && new Date(c.issuedAt).getFullYear() === year);
    const userAttempts = attempts.filter(a => a.userId === selectedUser.id);

    const detailEnrollments = userEnrollments.map(e => {
      const c = courses.find(x => x.id === e.courseId);
      const attempt = attempts.find(a => a.enrollmentId === e.id);
      return {
        ...e,
        course: c,
        score: attempt?.score,
        passed: attempt?.passed,
      };
    });

    return { stats, monthlyData, userEnrollments, userCerts, userAttempts, detailEnrollments };
  }, [selectedUser, year]);

  const exportUserRecord = () => {
    if (!selectedUser || !selectedUserStats) return;
    const data = selectedUserStats.detailEnrollments.map(e => ({
      '员工姓名': selectedUser.name,
      '部门': selectedUser.department,
      '职位': selectedUser.position,
      '课程名称': e.course?.title,
      '培训方式': e.course ? METHOD_LABELS[e.course.method] : '',
      '学时': e.course?.hours,
      '报名时间': formatDate(e.appliedAt),
      '学习状态': ENROLLMENT_STATUS_LABELS[e.status],
      '完成时间': e.completedAt ? formatDate(e.completedAt) : '',
      '测验分数': e.score ?? '',
      '是否通过': e.passed === undefined ? '' : e.passed ? '是' : '否',
    }));
    const summary = [
      { '项目': '年度总学时', '数值': selectedUserStats.stats.totalHours },
      { '项目': '完成课程数', '数值': selectedUserStats.stats.completedCourses },
      { '项目': '获得证书数', '数值': selectedUserStats.stats.certificates },
      { '项目': '测验平均分', '数值': selectedUserStats.stats.avgScore },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), '年度汇总');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), '培训明细');
    XLSX.writeFile(wb, `${selectedUser.name}_培训记录_${year}.xlsx`);
  };

  const avgStats = {
    avgHours: usersWithStats.length > 0 ? Math.round(usersWithStats.reduce((s, u) => s + u.stats.totalHours, 0) / usersWithStats.length) : 0,
    totalHours: usersWithStats.reduce((s, u) => s + u.stats.totalHours, 0),
    totalCerts: usersWithStats.reduce((s, u) => s + u.stats.certificates, 0),
    avgScore: usersWithStats.length > 0 ? Math.round(usersWithStats.reduce((s, u) => s + u.stats.avgScore, 0) / Math.max(1, usersWithStats.filter(u => u.stats.avgScore > 0).length)) : 0,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Users className="w-7 h-7 text-primary-500" />
            员工培训档案
          </h2>
          <p className="text-gray-500 mt-1">查看每位员工的年度培训记录和学时统计</p>
        </div>
        <div className="flex gap-2 bg-white rounded-xl border border-gray-200 p-1">
          {years.map(y => (
            <button
              key={y}
              onClick={() => setYear(y)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${year === y ? 'bg-primary-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              {y}年
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-5 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100">
          <Clock className="w-6 h-6 text-blue-600 mb-2" />
          <div className="text-3xl font-bold text-blue-700">{avgStats.totalHours}</div>
          <div className="text-sm text-gray-500 mt-1">部门总学时</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-green-50 to-emerald-50 border-green-100">
          <BarChart3 className="w-6 h-6 text-green-600 mb-2" />
          <div className="text-3xl font-bold text-green-700">{avgStats.avgHours}</div>
          <div className="text-sm text-gray-500 mt-1">人均学时</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-amber-50 to-yellow-50 border-amber-100">
          <Award className="w-6 h-6 text-amber-600 mb-2" />
          <div className="text-3xl font-bold text-amber-700">{avgStats.totalCerts}</div>
          <div className="text-sm text-gray-500 mt-1">获得证书</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-purple-50 to-pink-50 border-purple-100">
          <BarChart3 className="w-6 h-6 text-purple-600 mb-2" />
          <div className="text-3xl font-bold text-purple-700">{avgStats.avgScore || '-'}</div>
          <div className="text-sm text-gray-500 mt-1">平均测验分</div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="搜索员工姓名..." value={search} onChange={e => setSearch(e.target.value)} className="input pl-12" />
          </div>
          <div className="flex gap-3 flex-wrap">
            <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)} className="input w-auto">
              <option value="all">全部部门</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-sm border-b border-gray-100">
                <th className="text-left p-4 font-semibold">员工</th>
                <th className="text-center p-4 font-semibold">年度总学时</th>
                <th className="text-center p-4 font-semibold">完成课程</th>
                <th className="text-center p-4 font-semibold">证书数</th>
                <th className="text-center p-4 font-semibold">平均分</th>
                <th className="text-center p-4 font-semibold">历史报名</th>
                <th className="text-center p-4 font-semibold">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {usersWithStats.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-16 text-center text-gray-400">
                    <div className="text-5xl mb-2">👥</div>暂无匹配员工
                  </td>
                </tr>
              ) : usersWithStats.map(u => (
                <tr key={u.id} className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setSelectedUser(u)}>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{u.avatar}</span>
                      <div>
                        <div className="font-semibold text-gray-800">{u.name}</div>
                        <div className="text-xs text-gray-500">{u.department} · {u.position}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <span className={`font-bold text-lg ${u.stats.totalHours >= avgStats.avgHours ? 'text-green-600' : 'text-gray-600'}`}>
                      {u.stats.totalHours}
                    </span>
                    {avgStats.avgHours > 0 && (
                      <div className="w-20 mx-auto mt-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full" style={{ width: `${Math.min(100, (u.stats.totalHours / Math.max(1, avgStats.avgHours * 2)) * 100)}%` }} />
                      </div>
                    )}
                  </td>
                  <td className="p-4 text-center font-medium text-gray-800">{u.stats.completedCourses}</td>
                  <td className="p-4 text-center">
                    {u.stats.certificates > 0 ? (
                      <span className="badge bg-amber-100 text-amber-700">🏆 {u.stats.certificates}</span>
                    ) : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="p-4 text-center">
                    <span className={`font-semibold ${u.stats.avgScore >= 80 ? 'text-green-600' : u.stats.avgScore >= 60 ? 'text-amber-600' : 'text-gray-400'}`}>
                      {u.stats.avgScore || '-'}
                    </span>
                  </td>
                  <td className="p-4 text-center text-sm text-gray-600">
                    {u.enrollmentCount} 次报名 · {u.completedEnrollments} 次完成
                  </td>
                  <td className="p-4 text-center">
                    <button className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1 mx-auto">
                      查看详情 <ChevronRight className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedUser && selectedUserStats && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={() => setSelectedUser(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-primary-600 to-indigo-600 p-6 text-white flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-5xl">{selectedUser.avatar}</span>
                <div>
                  <h3 className="text-2xl font-bold">{selectedUser.name}</h3>
                  <p className="text-white/80 text-sm mt-0.5">{selectedUser.department} · {selectedUser.position}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={exportUserRecord} className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm flex items-center gap-2 transition-colors">
                  <FileDown className="w-4 h-4" /> 导出记录
                </button>
                <button onClick={() => setSelectedUser(null)} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 120px)' }}>
              <div className="grid grid-cols-4 gap-4 mb-6">
                <div className="p-4 bg-blue-50 rounded-xl text-center">
                  <div className="text-3xl font-bold text-blue-600">{selectedUserStats.stats.totalHours}</div>
                  <div className="text-xs text-gray-500 mt-1">{year}年总学时</div>
                </div>
                <div className="p-4 bg-green-50 rounded-xl text-center">
                  <div className="text-3xl font-bold text-green-600">{selectedUserStats.stats.completedCourses}</div>
                  <div className="text-xs text-gray-500 mt-1">完成课程</div>
                </div>
                <div className="p-4 bg-amber-50 rounded-xl text-center">
                  <div className="text-3xl font-bold text-amber-600">{selectedUserStats.stats.certificates}</div>
                  <div className="text-xs text-gray-500 mt-1">获得证书</div>
                </div>
                <div className="p-4 bg-purple-50 rounded-xl text-center">
                  <div className="text-3xl font-bold text-purple-600">{selectedUserStats.stats.avgScore || '-'}</div>
                  <div className="text-xs text-gray-500 mt-1">测验平均分</div>
                </div>
              </div>

              <div className="card p-5 mb-6">
                <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary-500" />
                  {year}年月度学时分布
                </h4>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={selectedUserStats.monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} unit="h" />
                      <Tooltip contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                      <Bar dataKey="hours" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-primary-500" />
                  培训课程明细
                </h4>
                <div className="overflow-x-auto rounded-xl border border-gray-100">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50 text-xs text-gray-600">
                        <th className="text-left p-3 font-semibold">课程</th>
                        <th className="text-center p-3 font-semibold">方式</th>
                        <th className="text-center p-3 font-semibold">学时</th>
                        <th className="text-center p-3 font-semibold">状态</th>
                        <th className="text-center p-3 font-semibold">成绩</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-sm">
                      {selectedUserStats.detailEnrollments.length === 0 ? (
                        <tr><td colSpan={5} className="p-10 text-center text-gray-400">暂无培训记录</td></tr>
                      ) : selectedUserStats.detailEnrollments.map((e: any) => (
                        <tr key={e.id} className="hover:bg-gray-50">
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              {e.course && <img src={e.course.coverImage} alt="" className="w-10 h-7 object-cover rounded-md" />}
                              <div>
                                <div className="font-medium text-gray-800 text-xs">{e.course?.title}</div>
                                <div className="text-xs text-gray-400">{formatDate(e.appliedAt)}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            {e.course && <span className={`badge ${METHOD_COLORS[e.course.method as TrainingMethod]} text-xs`}>{METHOD_LABELS[e.course.method as TrainingMethod]}</span>}
                          </td>
                          <td className="p-3 text-center font-medium text-gray-700">{e.course?.hours || 0}h</td>
                          <td className="p-3 text-center">
                            <span className={`badge ${ENROLLMENT_STATUS_COLORS[e.status as EnrollmentStatus]} text-xs`}>{ENROLLMENT_STATUS_LABELS[e.status as EnrollmentStatus]}</span>
                          </td>
                          <td className="p-3 text-center">
                            {e.score !== undefined ? (
                              <span className={`font-bold ${e.passed ? 'text-green-600' : 'text-red-600'}`}>{e.score}分</span>
                            ) : <span className="text-gray-300">—</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
