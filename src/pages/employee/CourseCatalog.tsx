import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getAllCourses, getEnrollmentsByUserId, getCurrentUser, createEnrollment } from '../../data/store';
import type { Course, TrainingMethod, SkillCategory } from '../../types';
import { METHOD_LABELS, METHOD_COLORS, METHOD_ICONS, CATEGORIES, CATEGORY_COLORS, STATUS_LABELS, STATUS_COLORS, formatDate } from '../../utils/constants';
import { Search, Filter, Users, Calendar, Clock, ChevronRight, CheckCircle, XCircle } from 'lucide-react';

export default function CourseCatalog() {
  const user = getCurrentUser()!;
  const courses = getAllCourses();
  const myEnrollments = getEnrollmentsByUserId(user.id);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<SkillCategory | 'all'>('all');
  const [methodFilter, setMethodFilter] = useState<TrainingMethod | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<Course['status'] | 'all'>('all');
  const [showFilters, setShowFilters] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const enrolledCourseIds = myEnrollments.map(e => e.courseId);
  const pendingCourseIds = myEnrollments.filter(e => e.status === 'pending').map(e => e.courseId);

  const filtered = useMemo(() => {
    return courses.filter(c => {
      if (search && !c.title.toLowerCase().includes(search.toLowerCase()) && !c.description.toLowerCase().includes(search.toLowerCase())) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (methodFilter !== 'all' && c.method !== methodFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      return true;
    });
  }, [courses, search, categoryFilter, methodFilter, statusFilter]);

  const handleEnroll = (courseId: string) => {
    const result = createEnrollment(courseId, user.id);
    if ('error' in result) {
      setToast({ type: 'error', message: result.error });
    } else {
      setToast({ type: 'success', message: result.status === 'pending' ? '报名申请已提交，等待审批' : '报名成功！' });
    }
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div className={`fixed top-20 right-4 z-50 px-5 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-slide-up ${toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
          {toast.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
          {toast.message}
        </div>
      )}

      <div className="card p-5 md:p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="搜索课程名称或描述..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input pl-12 py-3"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center justify-center gap-2 px-5 py-3 rounded-lg border transition-all ${showFilters ? 'bg-primary-50 border-primary-200 text-primary-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
          >
            <Filter className="w-5 h-5" />
            筛选
          </button>
        </div>

        {showFilters && (
          <div className="mt-5 pt-5 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">技能方向</label>
              <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value as any)} className="input">
                <option value="all">全部方向</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">培训方式</label>
              <select value={methodFilter} onChange={e => setMethodFilter(e.target.value as any)} className="input">
                <option value="all">全部方式</option>
                <option value="online">线上课程</option>
                <option value="offline">线下集中</option>
                <option value="live">直播培训</option>
              </select>
            </div>
            <div>
              <label className="label">课程状态</label>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)} className="input">
                <option value="all">全部状态</option>
                <option value="upcoming">即将开始</option>
                <option value="ongoing">进行中</option>
                <option value="ended">已结束</option>
              </select>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => { setCategoryFilter('all'); setMethodFilter('all'); setStatusFilter('all'); setSearch(''); }} className="badge bg-gray-100 text-gray-600 hover:bg-gray-200 px-3 py-1.5">
            全部 ({courses.length})
          </button>
          {CATEGORIES.map(c => {
            const count = courses.filter(x => x.category === c).length;
            return (
              <button
                key={c}
                onClick={() => setCategoryFilter(categoryFilter === c ? 'all' : c)}
                className={`badge px-3 py-1.5 transition-all ${categoryFilter === c ? CATEGORY_COLORS[c] + ' ring-2 ring-offset-1' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {c} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map(course => {
          const isEnrolled = enrolledCourseIds.includes(course.id);
          const isPending = pendingCourseIds.includes(course.id);
          const isFull = course.currentParticipants >= course.maxParticipants;
          const deadlinePassed = new Date() > new Date(course.enrollmentDeadline);

          return (
            <div key={course.id} className="card overflow-hidden group hover:shadow-md transition-all duration-300 flex flex-col">
              <div className="relative h-44 overflow-hidden">
                <img src={course.coverImage} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute top-3 left-3 flex gap-2">
                  <span className={`badge ${METHOD_COLORS[course.method]} flex items-center gap-1`}>
                    <span>{METHOD_ICONS[course.method]}</span>
                    {METHOD_LABELS[course.method]}
                  </span>
                  <span className={`badge ${STATUS_COLORS[course.status]}`}>{STATUS_LABELS[course.status]}</span>
                </div>
                <div className={`absolute top-3 right-3 badge ${CATEGORY_COLORS[course.category]}`}>{course.category}</div>
                <div className="absolute bottom-3 left-4 right-4">
                  <h3 className="text-white font-bold text-lg leading-tight line-clamp-2">{course.title}</h3>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <p className="text-gray-500 text-sm line-clamp-2 mb-4">{course.description}</p>

                <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="truncate">{formatDate(course.startDate)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span>{course.hours} 学时</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600 col-span-2">
                    <Users className="w-4 h-4 text-gray-400" />
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${course.currentParticipants / course.maxParticipants > 0.8 ? 'bg-amber-500' : 'bg-primary-500'}`}
                        style={{ width: `${(course.currentParticipants / course.maxParticipants) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium">{course.currentParticipants}/{course.maxParticipants}</span>
                  </div>
                </div>

                <div className="mt-auto space-y-2">
                  <div className="text-xs text-gray-400 mb-3 flex flex-wrap gap-1.5">
                    {course.tags.map(t => (
                      <span key={t} className="px-2 py-0.5 bg-gray-100 rounded-md">{t}</span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to={`/courses/${course.id}`}
                      className="flex-1 btn-secondary flex items-center justify-center gap-1"
                    >
                      详情 <ChevronRight className="w-4 h-4" />
                    </Link>
                    {isEnrolled ? (
                      <button disabled className={`flex-1 ${isPending ? 'btn-warning' : 'btn-success'} cursor-not-allowed opacity-90`}>
                        {isPending ? '⏳ 待审批' : '✓ 已报名'}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleEnroll(course.id)}
                        disabled={isFull || deadlinePassed || course.status === 'ended'}
                        className={`flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {isFull ? '名额已满' : deadlinePassed ? '已截止' : '立即报名'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="card p-16 text-center">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">没有找到匹配的课程</h3>
          <p className="text-gray-500">试试调整筛选条件或搜索关键词</p>
        </div>
      )}
    </div>
  );
}
