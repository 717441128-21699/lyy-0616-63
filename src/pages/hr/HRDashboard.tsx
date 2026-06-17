import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getAllCourses, getAllEnrollments, getAllUsers, getCertificates, getQuizAttempts, getUserAnnualStats } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, STATUS_LABELS, STATUS_COLORS, CATEGORY_COLORS, CATEGORIES, formatDate } from '../../utils/constants';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import { BookOpen, Users, Award, Clock, TrendingUp, Calendar, CheckCircle, AlertTriangle, ChevronRight } from 'lucide-react';

export default function HRDashboard() {
  const courses = getAllCourses();
  const enrollments = getAllEnrollments();
  const users = getAllUsers();
  const certificates = getCertificates();
  const attempts = getQuizAttempts();

  const currentYear = new Date().getFullYear();
  const employeeUsers = users.filter(u => u.role === 'employee');

  const stats = {
    totalCourses: courses.length,
    totalEnrollments: enrollments.length,
    totalCertificates: certificates.length,
    avgScore: attempts.length > 0 ? Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length) : 0,
    pendingApprovals: enrollments.filter(e => e.status === 'pending').length,
    ongoingCourses: courses.filter(c => c.status === 'ongoing').length,
    upcomingCourses: courses.filter(c => c.status === 'upcoming').length,
    completedCourses: courses.filter(c => c.status === 'ended').length,
  };

  const methodData = (['online', 'offline', 'live'] as const).map(m => ({
    name: METHOD_LABELS[m],
    value: courses.filter(c => c.method === m).length,
  }));

  const categoryData = CATEGORIES.map(cat => ({
    name: cat,
    courses: courses.filter(c => c.category === cat).length,
    enrollments: enrollments.filter(e => {
      const c = courses.find(x => x.id === e.courseId);
      return c?.category === cat;
    }).length,
  }));

  const monthlyEnrollmentData = useMemo(() => {
    const monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
    const result = monthNames.map((m, i) => ({
      month: m,
      enrollments: enrollments.filter(e => {
        const d = new Date(e.appliedAt);
        return d.getFullYear() === currentYear && d.getMonth() === i;
      }).length,
      completions: enrollments.filter(e => {
        if (!e.completedAt) return false;
        const d = new Date(e.completedAt);
        return d.getFullYear() === currentYear && d.getMonth() === i;
      }).length,
    }));
    return result;
  }, [currentYear]);

  const recentEnrollments = [...enrollments]
    .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())
    .slice(0, 8);

  const COLORS = ['#3b82f6', '#10b981', '#8b5cf6'];

  const topCourses = [...courses]
    .sort((a, b) => b.currentParticipants - a.currentParticipants)
    .slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">数据概览</h2>
          <p className="text-gray-500 mt-1">欢迎回来！以下是培训系统的整体运营情况</p>
        </div>
        <div className="flex gap-3">
          <Link to="/hr/courses/new" className="btn-primary">+ 新建课程</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-5 bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
          <div className="flex items-center justify-between mb-3">
            <BookOpen className="w-8 h-8 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-1 rounded-full">{courses.length}门</span>
          </div>
          <div className="text-4xl font-bold mb-1">{stats.totalCourses}</div>
          <div className="text-white/80 text-sm flex items-center gap-1">
            <Calendar className="w-3 h-3" /> 培训课程总数
          </div>
          <div className="mt-4 pt-4 border-t border-white/20 flex gap-3 text-xs">
            <span>{stats.ongoingCourses} 进行中</span>
            <span>{stats.upcomingCourses} 待开始</span>
            <span>{stats.completedCourses} 已结束</span>
          </div>
        </div>

        <div className="card p-5 bg-gradient-to-br from-green-500 to-emerald-600 text-white">
          <div className="flex items-center justify-between mb-3">
            <Users className="w-8 h-8 text-white/70" />
            {stats.pendingApprovals > 0 && <span className="text-xs bg-red-500 px-2 py-1 rounded-full animate-pulse">{stats.pendingApprovals}待审</span>}
          </div>
          <div className="text-4xl font-bold mb-1">{stats.totalEnrollments}</div>
          <div className="text-white/80 text-sm flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> 总报名人次
          </div>
          <div className="mt-4 pt-4 border-t border-white/20 flex gap-3 text-xs">
            <span>{employeeUsers.length} 在职员工</span>
            <span>{Math.round((enrollments.filter(e => e.status === 'completed').length / Math.max(1, enrollments.length)) * 100)}% 完成率</span>
          </div>
        </div>

        <div className="card p-5 bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <div className="flex items-center justify-between mb-3">
            <Award className="w-8 h-8 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-1 rounded-full">颁出</span>
          </div>
          <div className="text-4xl font-bold mb-1">{stats.totalCertificates}</div>
          <div className="text-white/80 text-sm flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> 电子结课证书
          </div>
          <div className="mt-4 pt-4 border-t border-white/20 flex gap-3 text-xs">
            <span>平均 {stats.avgScore}分</span>
            <span>{attempts.filter(a => a.passed).length}人通过</span>
          </div>
        </div>

        <div className="card p-5 bg-gradient-to-br from-pink-500 to-rose-600 text-white">
          <div className="flex items-center justify-between mb-3">
            <Clock className="w-8 h-8 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-1 rounded-full">{currentYear}年</span>
          </div>
          <div className="text-4xl font-bold mb-1">
            {courses.reduce((s, c) => s + c.hours * c.currentParticipants, 0)}
          </div>
          <div className="text-white/80 text-sm flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> 累计培训学时
          </div>
          <div className="mt-4 pt-4 border-t border-white/20 text-xs">
            人均 {Math.round(courses.reduce((s, c) => s + c.hours * c.currentParticipants, 0) / Math.max(1, employeeUsers.length))} 学时/人
          </div>
        </div>
      </div>

      {stats.pendingApprovals > 0 && (
        <div className="card p-5 border-l-4 border-l-amber-400 bg-amber-50/50">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <div className="font-semibold text-gray-800">有 {stats.pendingApprovals} 个报名申请待处理</div>
                <div className="text-sm text-gray-500">请及时审核员工提交的培训报名申请</div>
              </div>
            </div>
            <Link to="/hr/approvals" className="btn-warning flex items-center gap-1">
              前往审批 <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary-500" />
            月度报名与完成趋势
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyEnrollmentData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="enrollments" name="报名人数" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="completions" name="完成人数" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary-500" />
            培训方式分布
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={methodData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name} ${value}门`}
                  labelLine={false}
                >
                  {methodData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary-500" />
            技能方向课程与报名
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="courses" name="课程数" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="enrollments" name="报名数" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary-500" />
              热门课程 TOP5
            </h3>
          </div>
          <div className="divide-y divide-gray-50">
            {topCourses.map((c, idx) => (
              <Link key={c.id} to={`/hr/courses/${c.id}/edit`} className="flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors">
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${idx === 0 ? 'bg-amber-100 text-amber-700' : idx === 1 ? 'bg-gray-100 text-gray-700' : idx === 2 ? 'bg-orange-100 text-orange-700' : 'bg-gray-50 text-gray-500'}`}>
                  {idx + 1}
                </span>
                <img src={c.coverImage} alt="" className="w-12 h-9 object-cover rounded-md flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-800 truncate">{c.title}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{c.currentParticipants}人报名 · {c.hours}学时</div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Users className="w-5 h-5 text-primary-500" />
            最近报名申请
          </h3>
          <Link to="/hr/approvals" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
            查看全部 <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-sm">
                <th className="text-left p-4 font-semibold">员工</th>
                <th className="text-left p-4 font-semibold">课程名称</th>
                <th className="text-left p-4 font-semibold">培训方式</th>
                <th className="text-left p-4 font-semibold">申请时间</th>
                <th className="text-left p-4 font-semibold">状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recentEnrollments.map(e => {
                const u = users.find(x => x.id === e.userId);
                const c = courses.find(x => x.id === e.courseId);
                return (
                  <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{u?.avatar}</span>
                        <div>
                          <div className="font-medium text-gray-800">{u?.name}</div>
                          <div className="text-xs text-gray-400">{u?.department}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-gray-800">{c?.title}</td>
                    <td className="p-4">
                      {c && <span className={`badge ${METHOD_COLORS[c.method]}`}>{METHOD_LABELS[c.method]}</span>}
                    </td>
                    <td className="p-4 text-sm text-gray-500">{formatDate(e.appliedAt)}</td>
                    <td className="p-4">
                      <span className={`badge ${e.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : e.status === 'approved' ? 'bg-green-100 text-green-700' : e.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                        {e.status === 'pending' ? '待审批' : e.status === 'approved' ? '已通过' : e.status === 'rejected' ? '已拒绝' : '已完成'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
