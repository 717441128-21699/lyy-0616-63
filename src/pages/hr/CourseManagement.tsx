import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getAllCourses, getAllEnrollments, deleteCourse, getProgressByEnrollment } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, METHOD_ICONS, CATEGORIES, CATEGORY_COLORS, STATUS_LABELS, STATUS_COLORS, formatDate } from '../../utils/constants';
import type { Course, TrainingMethod, SkillCategory } from '../../types';
import { Search, Plus, Edit2, Trash2, Users, Clock, Calendar, BarChart3, Filter, Eye, ChevronRight } from 'lucide-react';

export default function CourseManagement() {
  const courses = getAllCourses();
  const enrollments = getAllEnrollments();

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<TrainingMethod | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<SkillCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<Course['status'] | 'all'>('all');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const filtered = useMemo(() => {
    return courses.filter(c => {
      if (search && !c.title.toLowerCase().includes(search.toLowerCase())) return false;
      if (methodFilter !== 'all' && c.method !== methodFilter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      return true;
    });
  }, [courses, search, methodFilter, categoryFilter, statusFilter]);

  const getCourseStats = (courseId: string) => {
    const es = enrollments.filter(e => e.courseId === courseId);
    const completed = es.filter(e => e.status === 'completed').length;
    const completionRate = es.length > 0 ? Math.round((completed / es.length) * 100) : 0;
    return { total: es.length, completed, completionRate };
  };

  const handleDelete = (id: string) => {
    if (deleteCourse(id)) {
      setToast({ type: 'success', message: '课程已删除' });
      setTimeout(() => {
        setToast(null);
        window.location.reload();
      }, 1200);
    }
    setDeleteConfirm(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div className={`fixed top-20 right-4 z-50 px-5 py-3 rounded-xl shadow-lg animate-slide-up ${toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
          {toast.message}
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={() => setDeleteConfirm(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
              <Trash2 className="w-7 h-7 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 text-center mb-2">确认删除课程？</h3>
            <p className="text-gray-500 text-center mb-6">
              此操作不可撤销。删除后课程相关的报名记录和学习数据将被移除。
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 btn-secondary py-3">取消</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="flex-1 btn-danger py-3">确认删除</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">课程管理</h2>
          <p className="text-gray-500 mt-1">共 {courses.length} 门课程，{filtered.length} 条匹配结果</p>
        </div>
        <Link to="/hr/courses/new" className="btn-primary flex items-center gap-2 px-5 py-2.5">
          <Plus className="w-5 h-5" />
          新建课程
        </Link>
      </div>

      <div className="card p-5">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="搜索课程名称..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input pl-12 py-2.5"
            />
          </div>
          <div className="flex gap-3 flex-wrap">
            <select value={methodFilter} onChange={e => setMethodFilter(e.target.value as any)} className="input w-auto">
              <option value="all">全部方式</option>
              <option value="online">线上课程</option>
              <option value="offline">线下集中</option>
              <option value="live">直播培训</option>
            </select>
            <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value as any)} className="input w-auto">
              <option value="all">全部方向</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)} className="input w-auto">
              <option value="all">全部状态</option>
              <option value="upcoming">即将开始</option>
              <option value="ongoing">进行中</option>
              <option value="ended">已结束</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map(course => {
          const stats = getCourseStats(course.id);
          return (
            <div key={course.id} className="card overflow-hidden group hover:shadow-lg transition-all duration-300">
              <div className="relative h-36 overflow-hidden">
                <img src={course.coverImage} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute top-3 left-3 flex gap-2 flex-wrap">
                  <span className={`badge ${METHOD_COLORS[course.method]} flex items-center gap-1`}>
                    <span>{METHOD_ICONS[course.method]}</span>
                    {METHOD_LABELS[course.method]}
                  </span>
                  <span className={`badge ${STATUS_COLORS[course.status]}`}>{STATUS_LABELS[course.status]}</span>
                </div>
                <div className={`absolute top-3 right-3 badge ${CATEGORY_COLORS[course.category]}`}>{course.category}</div>
                <div className="absolute bottom-3 left-4 right-4">
                  <h3 className="text-white font-bold truncate">{course.title}</h3>
                </div>
              </div>

              <div className="p-5">
                <p className="text-gray-500 text-sm line-clamp-2 mb-4 h-10">{course.description}</p>

                <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <div className="text-lg font-bold text-blue-600">{course.hours}</div>
                    <div className="text-xs text-blue-600/70">学时</div>
                  </div>
                  <div className="p-2 bg-green-50 rounded-lg">
                    <div className="text-lg font-bold text-green-600">{course.currentParticipants}/{course.maxParticipants}</div>
                    <div className="text-xs text-green-600/70">报名</div>
                  </div>
                  <div className="p-2 bg-amber-50 rounded-lg">
                    <div className="text-lg font-bold text-amber-600">{stats.completionRate}%</div>
                    <div className="text-xs text-amber-600/70">完成率</div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(course.startDate)} 起</span>
                  <span className="flex items-center gap-1">
                    {course.needApproval ? <span className="text-amber-600">🔒 需审批</span> : <span className="text-green-600">✓ 免审批</span>}
                  </span>
                </div>

                <div className="flex gap-2">
                  <Link to={`/hr/courses/${course.id}/edit`} className="flex-1 btn-primary flex items-center justify-center gap-1 text-sm py-2">
                    <Edit2 className="w-4 h-4" /> 编辑
                  </Link>
                  <button onClick={() => setDeleteConfirm(course.id)} className="btn-secondary flex items-center justify-center gap-1 text-sm py-2 text-red-600 hover:bg-red-50 hover:border-red-200">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="card p-16 text-center">
          <div className="text-6xl mb-4">📚</div>
          <h3 className="text-xl font-bold text-gray-700 mb-2">没有找到匹配的课程</h3>
          <p className="text-gray-500 mb-6">尝试调整筛选条件或创建新课程</p>
          <Link to="/hr/courses/new" className="btn-primary inline-flex items-center gap-2">
            <Plus className="w-5 h-5" /> 创建新课程
          </Link>
        </div>
      )}
    </div>
  );
}
