import { useState } from 'react';
import { getCurrentUser, getEnrollmentsByUserId, getAllCourses, getUserAnnualStats, getMonthlyHours } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, METHOD_ICONS, formatDate, formatDateTime } from '../../utils/constants';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { BookOpen, Clock, Award, TrendingUp, Calendar } from 'lucide-react';

export default function MyRecords() {
  const user = getCurrentUser()!;
  const [year, setYear] = useState(new Date().getFullYear());

  const years = Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - i);
  const enrollments = getEnrollmentsByUserId(user.id).filter(e => e.userId === user.id);
  const courses = getAllCourses();
  const stats = getUserAnnualStats(user.id, year);
  const monthlyData = getMonthlyHours(user.id, year).map(d => ({
    month: `${d.month}月`,
    hours: d.hours,
  }));

  const categoryData = (() => {
    const map: Record<string, number> = {};
    enrollments.filter(e => e.status === 'completed').forEach(e => {
      const c = courses.find(x => x.id === e.courseId);
      if (c && e.completedAt && new Date(e.completedAt).getFullYear() === year) {
        map[c.category] = (map[c.category] || 0) + c.hours;
      }
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  })();

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899'];
  const monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  const fullMonthlyData = monthNames.map(m => monthlyData.find(d => d.month === m) || { month: m, hours: 0 });

  const completedEnrollments = enrollments.filter(e => e.status === 'completed' && e.completedAt && new Date(e.completedAt).getFullYear() === year);
  const inProgressEnrollments = enrollments.filter(e => e.status === 'approved');

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Calendar className="w-6 h-6 text-primary-500" />
          年度学习档案
        </h2>
        <div className="flex gap-2">
          {years.map(y => (
            <button
              key={y}
              onClick={() => setYear(y)}
              className={`px-5 py-2 rounded-xl font-semibold transition-all ${year === y ? 'bg-primary-600 text-white shadow-md' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              {y}年
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-5 bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
          <div className="flex items-center justify-between mb-3">
            <Clock className="w-8 h-8 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-1 rounded-full">{year}年累计</span>
          </div>
          <div className="text-4xl font-bold mb-1">{stats.totalHours}</div>
          <div className="text-white/80 text-sm">培训学时</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-green-500 to-emerald-600 text-white">
          <div className="flex items-center justify-between mb-3">
            <BookOpen className="w-8 h-8 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-1 rounded-full">已完成</span>
          </div>
          <div className="text-4xl font-bold mb-1">{stats.completedCourses}</div>
          <div className="text-white/80 text-sm">课程门数</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <div className="flex items-center justify-between mb-3">
            <Award className="w-8 h-8 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-1 rounded-full">获得</span>
          </div>
          <div className="text-4xl font-bold mb-1">{stats.certificates}</div>
          <div className="text-white/80 text-sm">电子证书</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-pink-500 to-rose-600 text-white">
          <div className="flex items-center justify-between mb-3">
            <TrendingUp className="w-8 h-8 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-1 rounded-full">平均</span>
          </div>
          <div className="text-4xl font-bold mb-1">{stats.avgScore || '-'}</div>
          <div className="text-white/80 text-sm">测验分数</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary-500" /> 月度学时分布
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fullMonthlyData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} unit="h" />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                  formatter={(v: any) => [`${v} 学时`, '学习时长']}
                />
                <Bar dataKey="hours" fill="url(#blueGrad)" radius={[8, 8, 0, 0]} />
                <defs>
                  <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary-500" /> 技能方向分布
          </h3>
          {categoryData.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-gray-400">
              <div className="text-center">
                <div className="text-5xl mb-3">📊</div>
                <p>暂无数据</p>
              </div>
            </div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: any) => [`${v} 学时`, '']} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <span className="text-xl">✅</span> 本年度已完成课程 ({completedEnrollments.length})
            </h3>
          </div>
          <div className="divide-y divide-gray-50 max-h-96 overflow-y-auto">
            {completedEnrollments.length === 0 ? (
              <div className="p-10 text-center text-gray-400">
                <div className="text-4xl mb-2">📚</div>
                <p>暂无已完成课程</p>
              </div>
            ) : (
              completedEnrollments.map(e => {
                const c = courses.find(x => x.id === e.courseId);
                if (!c) return null;
                return (
                  <div key={e.id} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start gap-3">
                      <img src={c.coverImage} alt="" className="w-16 h-12 object-cover rounded-lg flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-medium text-gray-800 truncate">{c.title}</h4>
                          <span className={`badge ${METHOD_COLORS[c.method]} text-xs flex items-center gap-0.5`}>
                            <span>{METHOD_ICONS[c.method]}</span>
                            {METHOD_LABELS[c.method]}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1 flex items-center gap-3 flex-wrap">
                          <span>{c.hours} 学时</span>
                          <span>{c.category}</span>
                          <span>完成于 {formatDateTime(e.completedAt!)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <span className="text-xl">📖</span> 进行中的课程 ({inProgressEnrollments.length})
            </h3>
          </div>
          <div className="divide-y divide-gray-50 max-h-96 overflow-y-auto">
            {inProgressEnrollments.length === 0 ? (
              <div className="p-10 text-center text-gray-400">
                <div className="text-4xl mb-2">🎯</div>
                <p>暂无进行中的课程</p>
              </div>
            ) : (
              inProgressEnrollments.map(e => {
                const c = courses.find(x => x.id === e.courseId);
                if (!c) return null;
                return (
                  <div key={e.id} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start gap-3">
                      <img src={c.coverImage} alt="" className="w-16 h-12 object-cover rounded-lg flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-medium text-gray-800 truncate">{c.title}</h4>
                          <span className={`badge ${METHOD_COLORS[c.method]} text-xs flex items-center gap-0.5`}>
                            <span>{METHOD_ICONS[c.method]}</span>
                            {METHOD_LABELS[c.method]}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1 flex items-center gap-3 flex-wrap">
                          <span>{c.hours} 学时</span>
                          <span>{c.category}</span>
                          <span className="text-primary-600">📅 {formatDate(c.startDate)} ~ {formatDate(c.endDate)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
