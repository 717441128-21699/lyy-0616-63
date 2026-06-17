import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getAllCourses, getAllEnrollments, deleteCourse, getProgressByEnrollment, getQuestionsByCourse, answerQuestion, getAllUsers, getCurrentUser } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, METHOD_ICONS, CATEGORIES, CATEGORY_COLORS, STATUS_LABELS, STATUS_COLORS, formatDate, formatDateTime } from '../../utils/constants';
import type { Course, TrainingMethod, SkillCategory, ChapterQuestion } from '../../types';
import { Search, Plus, Edit2, Trash2, Users, Clock, Calendar, BarChart3, Filter, Eye, ChevronRight, MessageCircle, X, Send, CheckCircle } from 'lucide-react';

export default function CourseManagement() {
  const [refreshKey, setRefreshKey] = useState(0);
  const courses = useMemo(() => getAllCourses(), [refreshKey]);
  const enrollments = useMemo(() => getAllEnrollments(), [refreshKey]);
  const allUsers = useMemo(() => getAllUsers(), []);

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<TrainingMethod | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<SkillCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<Course['status'] | 'all'>('all');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [qaCourseId, setQaCourseId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    return courses.filter(c => {
      if (search && !c.title.toLowerCase().includes(search.toLowerCase())) return false;
      if (methodFilter !== 'all' && c.method !== methodFilter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      return true;
    });
  }, [courses, search, methodFilter, categoryFilter, statusFilter]);

  const qaQuestions = useMemo(() => {
    if (!qaCourseId) return [];
    return getQuestionsByCourse(qaCourseId);
  }, [qaCourseId, refreshKey]);

  const qaCourse = useMemo(() => {
    if (!qaCourseId) return null;
    return courses.find(c => c.id === qaCourseId);
  }, [qaCourseId, courses]);

  const getCourseStats = (courseId: string) => {
    const es = enrollments.filter(e => e.courseId === courseId);
    const completed = es.filter(e => e.status === 'completed').length;
    const completionRate = es.length > 0 ? Math.round((completed / es.length) * 100) : 0;
    return { total: es.length, completed, completionRate };
  };

  const getQuestionCount = (courseId: string) => {
    const qs = getQuestionsByCourse(courseId);
    return { total: qs.length, pending: qs.filter(q => q.status === 'pending').length };
  };

  const handleDelete = (id: string) => {
    if (deleteCourse(id)) {
      setToast({ type: 'success', message: '课程已删除' });
      setRefreshKey(k => k + 1);
      setTimeout(() => setToast(null), 1200);
    }
    setDeleteConfirm(null);
  };

  const handleAnswer = (questionId: string) => {
    const answer = answerText[questionId]?.trim();
    if (!answer) return;
    const user = getCurrentUser()!;
    answerQuestion(questionId, answer, user.id);
    setAnswerText(prev => ({ ...prev, [questionId]: '' }));
    setRefreshKey(k => k + 1);
    setToast({ type: 'success', message: '✅ 回复成功' });
    setTimeout(() => setToast(null), 1500);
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
            <p className="text-gray-500 text-center mb-6">此操作不可撤销。删除后课程相关的报名记录和学习数据将被移除。</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 btn-secondary py-3">取消</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="flex-1 btn-danger py-3">确认删除</button>
            </div>
          </div>
        </div>
      )}

      {qaCourseId && qaCourse && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={() => setQaCourseId(null)}>
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <div>
                <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-primary-500" />
                  章节问答管理
                </h3>
                <p className="text-sm text-gray-500 mt-1">{qaCourse.title} · 共 {qaQuestions.length} 个问题</p>
              </div>
              <button onClick={() => setQaCourseId(null)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {qaQuestions.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>暂无学员提问</p>
                </div>
              ) : (
                qaQuestions.map(q => {
                  const chapter = qaCourse.chapters.find(c => c.id === q.chapterId);
                  const asker = allUsers.find(u => u.id === q.userId);
                  return (
                    <div key={q.id} className={`border rounded-xl overflow-hidden ${q.status === 'pending' ? 'border-amber-200 bg-amber-50/30' : 'border-gray-100'}`}>
                      <div className="p-4 flex items-start gap-3">
                        <img src={asker?.avatar || q.userAvatar} alt="" className="w-9 h-9 rounded-full flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-800">{q.userName}</span>
                              {chapter && (
                                <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">第{chapter.order}章: {chapter.title}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs px-2 py-0.5 rounded-full ${q.status === 'answered' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                {q.status === 'answered' ? '✅ 已回复' : '⏳ 待回复'}
                              </span>
                              <span className="text-xs text-gray-400">{formatDateTime(q.createdAt)}</span>
                            </div>
                          </div>
                          <p className="mt-2 text-gray-700 leading-relaxed">{q.question}</p>
                        </div>
                      </div>

                      {q.answer && (
                        <div className="px-4 pb-4 pt-2 ml-12 p-4 bg-green-50 border border-green-100 rounded-lg">
                          <div className="flex items-center gap-2 text-sm text-green-700 mb-2">
                            <CheckCircle className="w-4 h-4" />
                            <span className="font-medium">{q.answeredBy} 回复于 {q.answeredAt ? formatDateTime(q.answeredAt) : ''}</span>
                          </div>
                          <p className="text-gray-700 leading-relaxed">{q.answer}</p>
                        </div>
                      )}

                      {q.status === 'pending' && (
                        <div className="px-4 pb-4 ml-12">
                          <textarea
                            value={answerText[q.id] || ''}
                            onChange={e => setAnswerText(prev => ({ ...prev, [q.id]: e.target.value }))}
                            placeholder="输入回复内容..."
                            rows={3}
                            className="input resize-y mb-2"
                          />
                          <div className="flex justify-end">
                            <button
                              onClick={() => handleAnswer(q.id)}
                              disabled={!answerText[q.id]?.trim()}
                              className="btn-primary flex items-center gap-2 disabled:opacity-50"
                            >
                              <Send className="w-4 h-4" /> 回复
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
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
          const qStats = getQuestionCount(course.id);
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
                {qStats.pending > 0 && (
                  <button
                    onClick={() => setQaCourseId(course.id)}
                    className="absolute bottom-3 right-3 badge bg-amber-500 text-white flex items-center gap-1 hover:bg-amber-600 cursor-pointer"
                  >
                    <MessageCircle className="w-3 h-3" /> {qStats.pending}条待回复
                  </button>
                )}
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
                  <span className="flex items-center gap-2">
                    {qStats.total > 0 && (
                      <button onClick={() => setQaCourseId(course.id)} className="flex items-center gap-1 text-primary-600 hover:underline">
                        <MessageCircle className="w-3 h-3" />问答 {qStats.pending > 0 ? `(${qStats.pending}待回复)` : `(${qStats.total})`}
                      </button>
                    )}
                    {course.needApproval ? <span className="text-amber-600">🔒 需审批</span> : <span className="text-green-600">✓ 免审批</span>}
                  </span>
                </div>

                <div className="flex gap-2">
                  <Link to={`/hr/courses/${course.id}/edit`} className="flex-1 btn-primary flex items-center justify-center gap-1 text-sm py-2">
                    <Edit2 className="w-4 h-4" /> 编辑
                  </Link>
                  <button onClick={() => setQaCourseId(course.id)} className="btn-secondary flex items-center justify-center gap-1 text-sm py-2" title="查看问答">
                    <MessageCircle className="w-4 h-4" />
                  </button>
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
