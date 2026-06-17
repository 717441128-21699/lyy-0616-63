import { useState, useMemo } from 'react';
import { getAllCourses, getAllEnrollments, getAllUsers, getCertificates, getQuizAttempts, getUserAnnualStats, getMonthlyHours } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, CATEGORY_COLORS, formatDate } from '../../utils/constants';
import type { User } from '../../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import { FileDown, Users, BookOpen, Award, TrendingUp, BarChart3, PieChart as PieIcon, Search, Filter } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function ReportCenter() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [toast, setToast] = useState<string | null>(null);

  const courses = getAllCourses();
  const enrollments = getAllEnrollments();
  const users = getAllUsers();
  const certificates = getCertificates();
  const attempts = getQuizAttempts();

  const departments = Array.from(new Set(users.map(u => u.department)));
  const years = Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - i);

  const employeeUsers = users.filter(u => u.role === 'employee' && (departmentFilter === 'all' || u.department === departmentFilter));

  const monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899'];

  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2000); };

  const departmentStats = useMemo(() => {
    return departments.map(dept => {
      const deptUsers = users.filter(u => u.department === dept && u.role === 'employee');
      const deptUserIds = deptUsers.map(u => u.id);
      const deptEnrollments = enrollments.filter(e => deptUserIds.includes(e.userId));
      const deptCompletions = deptEnrollments.filter(e => e.status === 'completed' && e.completedAt && new Date(e.completedAt).getFullYear() === year);
      const completedCourseIds = deptCompletions.map(e => e.courseId);
      const totalHours = courses.filter(c => completedCourseIds.includes(c.id)).reduce((s, c) => s + c.hours, 0);
      return {
        name: dept,
        employees: deptUsers.length,
        enrollments: deptEnrollments.length,
        completions: deptCompletions.length,
        totalHours,
        avgHours: deptUsers.length > 0 ? Math.round(totalHours / deptUsers.length) : 0,
      };
    }).sort((a, b) => b.totalHours - a.totalHours);
  }, [year]);

  const monthlyData = useMemo(() => {
    return monthNames.map((m, i) => {
      const monthEnroll = enrollments.filter(e => {
        const d = new Date(e.appliedAt);
        return d.getFullYear() === year && d.getMonth() === i;
      }).length;
      const monthComplete = enrollments.filter(e => {
        if (!e.completedAt) return false;
        const d = new Date(e.completedAt);
        return d.getFullYear() === year && d.getMonth() === i;
      }).length;
      const monthCert = certificates.filter(c => {
        const d = new Date(c.issuedAt);
        return d.getFullYear() === year && d.getMonth() === i;
      }).length;
      return { month: m, enrollments: monthEnroll, completions: monthComplete, certificates: monthCert };
    });
  }, [year]);

  const courseStats = useMemo(() => {
    return courses.map(c => {
      const es = enrollments.filter(e => e.courseId === c.id);
      const completedCount = es.filter(e => e.status === 'completed').length;
      const courseAttempts = attempts.filter(a => {
        const e = enrollments.find(en => en.id === a.enrollmentId);
        return e?.courseId === c.id;
      });
      const avgScore = courseAttempts.length > 0
        ? Math.round(courseAttempts.reduce((s, a) => s + a.score, 0) / courseAttempts.length)
        : 0;
      return {
        ...c,
        enrollmentCount: es.length,
        completedCount,
        completionRate: es.length > 0 ? Math.round((completedCount / es.length) * 100) : 0,
        avgScore,
      };
    }).sort((a, b) => b.enrollmentCount - a.enrollmentCount);
  }, [year]);

  const categoryPieData = useMemo(() => {
    const map: Record<string, number> = {};
    enrollments.forEach(e => {
      const c = courses.find(x => x.id === e.courseId);
      if (c) map[c.category] = (map[c.category] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, []);

  const exportEnrollmentReport = () => {
    const data = enrollments.map(e => {
      const u = users.find(x => x.id === e.userId);
      const c = courses.find(x => x.id === e.courseId);
      return {
        '员工姓名': u?.name,
        '部门': u?.department,
        '职位': u?.position,
        '课程名称': c?.title,
        '培训方式': c ? METHOD_LABELS[c.method] : '',
        '技能方向': c?.category,
        '学时': c?.hours,
        '报名时间': formatDate(e.appliedAt),
        '审批状态': e.status === 'pending' ? '待审批' : e.status === 'approved' ? '已通过' : e.status === 'rejected' ? '已拒绝' : '已完成',
        '完成时间': e.completedAt ? formatDate(e.completedAt) : '',
        '主管审批': e.managerApprovalStatus === 'approved' ? '通过' : e.managerApprovalStatus === 'rejected' ? '拒绝' : (c?.needApproval ? '待审' : '免审'),
      };
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '报名记录');
    XLSX.writeFile(wb, `培训报名记录报表_${year}.xlsx`);
    showToast('✅ 报名报表导出成功');
  };

  const exportEmployeeAnnualReport = () => {
    const data = employeeUsers.map(u => {
      const stats = getUserAnnualStats(u.id, year);
      const monthly = getMonthlyHours(u.id, year);
      const row: any = {
        '员工编号': u.id,
        '员工姓名': u.name,
        '部门': u.department,
        '职位': u.position,
        '完成课程数': stats.completedCourses,
        '累计学时': stats.totalHours,
        '获得证书': stats.certificates,
        '测验平均分': stats.avgScore,
      };
      monthly.forEach(m => { row[`${m.month}月学时`] = m.hours; });
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '员工年度培训统计');
    XLSX.writeFile(wb, `员工年度培训记录_${year}.xlsx`);
    showToast('✅ 年度培训报表导出成功');
  };

  const exportCourseReport = () => {
    const data = courseStats.map(c => ({
      '课程名称': c.title,
      '培训方式': METHOD_LABELS[c.method],
      '技能方向': c.category,
      '讲师': c.instructor,
      '学时': c.hours,
      '开始日期': formatDate(c.startDate),
      '结束日期': formatDate(c.endDate),
      '报名人数': c.currentParticipants,
      '上限人数': c.maxParticipants,
      '报名率(%)': Math.round((c.currentParticipants / c.maxParticipants) * 100),
      '完成人数': c.completedCount,
      '完成率(%)': c.completionRate,
      '测验平均分': c.avgScore,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '课程统计');
    XLSX.writeFile(wb, `课程统计报表_${year}.xlsx`);
    showToast('✅ 课程报表导出成功');
  };

  const overallStats = {
    totalEmployees: employeeUsers.length,
    totalHours: departmentStats.reduce((s, d) => s + d.totalHours, 0),
    avgHours: employeeUsers.length > 0 ? Math.round(departmentStats.reduce((s, d) => s + d.totalHours, 0) / employeeUsers.length) : 0,
    totalCertificates: certificates.filter(c => new Date(c.issuedAt).getFullYear() === year).length,
    avgScore: attempts.length > 0 ? Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length) : 0,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div className="fixed top-20 right-4 z-50 px-5 py-3 bg-green-500 text-white rounded-xl shadow-lg animate-slide-up">
          {toast}
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-primary-500" />
            报表中心
          </h2>
          <p className="text-gray-500 mt-1">培训数据统计与报表导出</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)} className="input w-auto">
            <option value="all">全部部门</option>
            {departments.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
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
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="card p-5 bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
          <Users className="w-8 h-8 text-white/70 mb-2" />
          <div className="text-4xl font-bold mb-1">{overallStats.totalEmployees}</div>
          <div className="text-white/80 text-sm">参训员工</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-green-500 to-emerald-600 text-white">
          <TrendingUp className="w-8 h-8 text-white/70 mb-2" />
          <div className="text-4xl font-bold mb-1">{overallStats.totalHours}</div>
          <div className="text-white/80 text-sm">累计学时</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <BookOpen className="w-8 h-8 text-white/70 mb-2" />
          <div className="text-4xl font-bold mb-1">{overallStats.avgHours}</div>
          <div className="text-white/80 text-sm">人均学时</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-purple-500 to-pink-600 text-white">
          <Award className="w-8 h-8 text-white/70 mb-2" />
          <div className="text-4xl font-bold mb-1">{overallStats.totalCertificates}</div>
          <div className="text-white/80 text-sm">颁发证书</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-cyan-500 to-teal-600 text-white">
          <BarChart3 className="w-8 h-8 text-white/70 mb-2" />
          <div className="text-4xl font-bold mb-1">{overallStats.avgScore}</div>
          <div className="text-white/80 text-sm">测验平均分</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button onClick={exportEnrollmentReport} className="card p-6 hover:shadow-lg transition-all text-left group">
          <div className="flex items-center gap-4 mb-3">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center group-hover:bg-blue-200 transition-colors">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-800">报名记录报表</h3>
              <p className="text-xs text-gray-500 mt-0.5">导出所有培训报名明细</p>
            </div>
            <FileDown className="w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors" />
          </div>
          <div className="text-xs text-gray-400">共 {enrollments.length} 条记录 · {enrollments.filter(e => e.status === 'completed').length} 条已完成</div>
        </button>

        <button onClick={exportEmployeeAnnualReport} className="card p-6 hover:shadow-lg transition-all text-left group">
          <div className="flex items-center gap-4 mb-3">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center group-hover:bg-green-200 transition-colors">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-800">员工年度培训报表</h3>
              <p className="text-xs text-gray-500 mt-0.5">{year}年度学时统计与绩效参考</p>
            </div>
            <FileDown className="w-5 h-5 text-gray-400 group-hover:text-green-600 transition-colors" />
          </div>
          <div className="text-xs text-gray-400">含 {employeeUsers.length} 名员工 · 月度学时明细</div>
        </button>

        <button onClick={exportCourseReport} className="card p-6 hover:shadow-lg transition-all text-left group">
          <div className="flex items-center gap-4 mb-3">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center group-hover:bg-purple-200 transition-colors">
              <BookOpen className="w-6 h-6 text-purple-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-800">课程统计报表</h3>
              <p className="text-xs text-gray-500 mt-0.5">课程报名、完成率与测验分析</p>
            </div>
            <FileDown className="w-5 h-5 text-gray-400 group-hover:text-purple-600 transition-colors" />
          </div>
          <div className="text-xs text-gray-400">共 {courses.length} 门课程 · 含通过率分析</div>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary-500" />
            月度培训趋势
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="enrollments" name="报名人数" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="completions" name="完成人数" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="certificates" name="颁证数" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <PieIcon className="w-5 h-5 text-primary-500" />
            技能方向占比
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {categoryPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-primary-500" />
          部门培训情况对比
        </h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departmentStats} margin={{ top: 10, right: 20, left: 0, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} angle={-25} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="totalHours" name="总学时" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="enrollments" name="报名人次" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="avgHours" name="人均学时" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary-500" />
            课程完成率排行
          </h3>
          <span className="text-sm text-gray-500">共 {courseStats.length} 门课程</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-sm border-b border-gray-100">
                <th className="text-left p-4 font-semibold">课程名称</th>
                <th className="text-center p-4 font-semibold">报名/上限</th>
                <th className="text-center p-4 font-semibold">报名率</th>
                <th className="text-center p-4 font-semibold">完成数</th>
                <th className="text-center p-4 font-semibold">完成率</th>
                <th className="text-center p-4 font-semibold">测验平均分</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {courseStats.map((c, idx) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <span className={`w-7 h-7 rounded-md flex items-center justify-center font-bold text-xs ${idx < 3 ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>
                        {idx + 1}
                      </span>
                      <img src={c.coverImage} alt="" className="w-12 h-8 object-cover rounded-md" />
                      <div>
                        <div className="font-medium text-gray-800">{c.title}</div>
                        <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-2">
                          <span className={`badge ${METHOD_COLORS[c.method]} text-xs`}>{METHOD_LABELS[c.method]}</span>
                          <span>{c.instructor}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <span className="font-semibold text-gray-800">{c.currentParticipants}</span>
                    <span className="text-gray-400">/{c.maxParticipants}</span>
                  </td>
                  <td className="p-4 text-center">
                    <div className="w-24 mx-auto">
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.round((c.currentParticipants / c.maxParticipants) * 100)}%` }} />
                      </div>
                      <div className="text-xs text-gray-600 mt-1">{Math.round((c.currentParticipants / c.maxParticipants) * 100)}%</div>
                    </div>
                  </td>
                  <td className="p-4 text-center font-semibold text-green-600">{c.completedCount}</td>
                  <td className="p-4 text-center">
                    <div className="w-24 mx-auto">
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${c.completionRate >= 80 ? 'bg-green-500' : c.completionRate >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${c.completionRate}%` }} />
                      </div>
                      <div className="text-xs text-gray-600 mt-1">{c.completionRate}%</div>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <span className={`font-bold ${c.avgScore >= 80 ? 'text-green-600' : c.avgScore >= 60 ? 'text-amber-600' : 'text-gray-400'}`}>
                      {c.avgScore || '-'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
