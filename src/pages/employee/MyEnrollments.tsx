import { useMemo, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getCurrentUser, getAllEnrollments, getAllCourses, approveEnrollmentByManager, rejectEnrollmentByManager, getProgressByEnrollment, getAllUsers, getWaitlistByUser, removeFromWaitlist, enrollFromWaitlist, withdrawEnrollment } from '../../data/store';
import { ENROLLMENT_STATUS_LABELS, ENROLLMENT_STATUS_COLORS, METHOD_LABELS, METHOD_COLORS, METHOD_ICONS, STATUS_LABELS, STATUS_COLORS, formatDate, formatDateTime } from '../../utils/constants';
import { BookOpen, Calendar, Clock, Users, CheckCircle, XCircle, ChevronRight, MapPin, ListOrdered, X, Bell, LogOut, AlertTriangle } from 'lucide-react';
import type { Enrollment, User, WaitlistEntry } from '../../types';

export default function MyEnrollments() {
  const user = getCurrentUser()!;
  const [refreshKey, setRefreshKey] = useState(0);
  
  const courses = useMemo(() => getAllCourses(), [refreshKey]);
  const allEnrollments = useMemo(() => getAllEnrollments(), [refreshKey]);
  const allUsers = useMemo<User[]>(() => getAllUsers(), []);
  const myWaitlist = useMemo(() => getWaitlistByUser(user.id), [refreshKey, user.id]);
  
  const isManager = user.role === 'manager';
  const subordinates = isManager ? allUsers.filter((u) => u.managerId === user.id) : [];
  const subordinateIds = subordinates.map((u) => u.id);
  
  const enrollments = useMemo(() => {
    if (isManager) {
      return allEnrollments.filter(e => e.userId === user.id || subordinateIds.includes(e.userId));
    }
    return allEnrollments.filter(e => e.userId === user.id);
  }, [allEnrollments, isManager, subordinateIds, user.id]);

  const [filter, setFilter] = useState<'all' | Enrollment['status']>('all');
  const [actionToast, setActionToast] = useState<string | null>(null);

  const pendingApprovals = isManager
    ? enrollments.filter(e => subordinateIds.includes(e.userId) && e.managerApprovalStatus === 'pending')
    : [];

  const filtered = enrollments.filter(e => {
    if (filter !== 'all' && e.status !== filter) return false;
    return true;
  });

  const getCourse = (id: string) => courses.find(c => c.id === id);

  const refresh = useCallback(() => {
    setRefreshKey(prev => prev + 1);
  }, []);

  const handleApprove = (id: string) => {
    const result = approveEnrollmentByManager(id);
    if (result) {
      setActionToast('✅ 已批准报名，员工端已同步更新');
      refresh();
      setTimeout(() => { setActionToast(null); }, 2000);
    } else {
      setActionToast('❌ 报名失败，课程名额已满');
      setTimeout(() => { setActionToast(null); }, 2000);
    }
  };

  const handleReject = (id: string) => {
    const reason = prompt('请输入拒绝原因：');
    if (reason) {
      rejectEnrollmentByManager(id, reason);
      setActionToast('❌ 已拒绝报名，员工端已同步更新');
      refresh();
      setTimeout(() => { setActionToast(null); }, 2000);
    }
  };

  const handleWithdraw = (id: string) => {
    if (confirm('确定要退课吗？退课后名额将释放给候补学员。')) {
      const result = withdrawEnrollment(id);
      if (result) {
        setActionToast('✅ 已成功退课，名额已释放');
        refresh();
        setTimeout(() => { setActionToast(null); }, 2000);
      } else {
        setActionToast('❌ 退课失败');
        setTimeout(() => { setActionToast(null); }, 2000);
      }
    }
  };

  const handleConfirmWaitlist = (entryId: string) => {
    const result = enrollFromWaitlist(entryId);
    if (result) {
      setActionToast('✅ 候补报名成功！课程人数已同步更新');
      refresh();
      setTimeout(() => { setActionToast(null); }, 2000);
    } else {
      setActionToast('❌ 报名失败，名额可能已满');
      setTimeout(() => { setActionToast(null); }, 2000);
    }
  };

  const stats = {
    total: enrollments.filter(e => e.userId === user.id).length,
    approved: enrollments.filter(e => e.userId === user.id && e.status === 'approved').length,
    pending: enrollments.filter(e => e.userId === user.id && e.status === 'pending').length,
    completed: enrollments.filter(e => e.userId === user.id && e.status === 'completed').length,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {actionToast && (
        <div className="fixed top-20 right-4 z-50 px-5 py-3 bg-green-500 text-white rounded-xl shadow-lg animate-slide-up">
          {actionToast}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="card p-5 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100">
          <div className="text-sm text-blue-600 mb-1">全部报名</div>
          <div className="text-3xl font-bold text-blue-700">{stats.total}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-yellow-50 to-amber-50 border-yellow-100">
          <div className="text-sm text-amber-600 mb-1">待审批</div>
          <div className="text-3xl font-bold text-amber-700">{stats.pending}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-green-50 to-emerald-50 border-green-100">
          <div className="text-sm text-green-600 mb-1">学习中</div>
          <div className="text-3xl font-bold text-green-700">{stats.approved}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-purple-50 to-pink-50 border-purple-100">
          <div className="text-sm text-purple-600 mb-1">已完成</div>
          <div className="text-3xl font-bold text-purple-700">{stats.completed}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-orange-50 to-red-50 border-orange-100">
          <div className="text-sm text-orange-600 mb-1 flex items-center gap-1"><ListOrdered className="w-3.5 h-3.5" />候补中</div>
          <div className="text-3xl font-bold text-orange-700">{myWaitlist.filter(w => w.status === 'waiting').length}</div>
        </div>
      </div>

      {isManager && pendingApprovals.length > 0 && (
        <div className="card p-6 border-l-4 border-l-amber-400">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="text-2xl">📋</span> 待您审批的报名申请 ({pendingApprovals.length})
          </h3>
          <div className="space-y-3">
            {pendingApprovals.map(e => {
              const course = getCourse(e.courseId);
              const applicant = allUsers.find((u: any) => u.id === e.userId);
              return (
                <div key={e.id} className="p-4 bg-amber-50 rounded-xl flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <span className="text-3xl flex-shrink-0">{applicant?.avatar}</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-gray-800 truncate">{applicant?.name} 申请报名「{course?.title}」</div>
                      <div className="text-sm text-gray-500 mt-0.5">
                        {applicant?.department} · {applicant?.position} · 申请于 {formatDateTime(e.appliedAt)}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleReject(e.id)} className="btn-danger flex items-center gap-1">
                      <XCircle className="w-4 h-4" /> 拒绝
                    </button>
                    <button onClick={() => handleApprove(e.id)} className="btn-success flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" /> 批准
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {myWaitlist.length > 0 && (
        <div className="card p-6 border-l-4 border-l-orange-400">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="text-2xl">⏳</span> 候补名单 ({myWaitlist.filter(w => w.status === 'waiting' || w.status === 'offered').length})
          </h3>
          <div className="space-y-3">
            {myWaitlist.filter(w => w.status === 'waiting' || w.status === 'offered').map(entry => {
              const course = getCourse(entry.courseId);
              return (
                <div key={entry.id} className={`p-4 rounded-xl flex flex-wrap items-center justify-between gap-4 ${entry.status === 'offered' ? 'bg-green-50 border-2 border-green-300 ring-2 ring-green-200' : 'bg-orange-50'}`}>
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${entry.status === 'offered' ? 'bg-green-200' : 'bg-orange-100'}`}>
                      {entry.status === 'offered' ? <Bell className="w-6 h-6 text-green-600" /> : <ListOrdered className="w-6 h-6 text-orange-600" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-gray-800 truncate">{course?.title}</div>
                      <div className="text-sm mt-0.5">
                        {entry.status === 'offered' ? (
                          <span className="text-green-700 font-bold">🎉 有名额了！请在下方确认报名或放弃</span>
                        ) : (
                          <span className="text-gray-500">当前排第 <span className="font-bold text-orange-600">{entry.position}</span> 位 · 加入于 {formatDate(entry.createdAt)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {entry.status === 'offered' && (
                      <>
                        <button
                          onClick={() => handleConfirmWaitlist(entry.id)}
                          className="btn-success flex items-center gap-1.5 font-bold"
                        >
                          <CheckCircle className="w-4 h-4" /> 确认报名
                        </button>
                        <button
                          onClick={() => {
                            removeFromWaitlist(entry.id);
                            setActionToast('已放弃候补名额');
                            refresh();
                            setTimeout(() => setActionToast(null), 1500);
                          }}
                          className="btn-danger flex items-center gap-1.5"
                        >
                          <XCircle className="w-4 h-4" /> 放弃名额
                        </button>
                      </>
                    )}
                    {entry.status === 'waiting' && (
                      <button
                        onClick={() => {
                          if (confirm('确定要退出候补吗？')) {
                            removeFromWaitlist(entry.id);
                            setActionToast('已退出候补名单');
                            refresh();
                            setTimeout(() => setActionToast(null), 1500);
                          }
                        }}
                        className="p-2 hover:bg-red-100 text-red-500 rounded-lg"
                        title="退出候补"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="card">
        <div className="p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary-500" />
            {isManager ? '团队报名记录' : '我的报名记录'}
          </h3>
          <div className="flex flex-wrap gap-2">
            {(['all', 'pending', 'approved', 'completed', 'rejected'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${filter === f ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {f === 'all' ? '全部' : ENROLLMENT_STATUS_LABELS[f]}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-gray-50">
          {filtered.length === 0 ? (
            <div className="p-16 text-center">
              <div className="text-6xl mb-4">📭</div>
              <p className="text-gray-500">暂无报名记录</p>
              <Link to="/" className="btn-primary mt-4 inline-flex items-center gap-2">
                去浏览课程 <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            filtered.map(e => {
              const course = getCourse(e.courseId);
              const applicant = allUsers.find((u: any) => u.id === e.userId);
              const progress = getProgressByEnrollment(e.id);
              const totalChapters = course?.chapters.length || 0;
              const completedChapters = progress.filter(p => p.completed).length;
              const progressPercent = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;

              if (!course) return null;

              return (
                <div key={e.id} className="p-5 hover:bg-gray-50 transition-colors">
                  <div className="flex flex-col md:flex-row gap-4 md:items-center">
                    <img src={course.coverImage} alt="" className="w-full md:w-32 h-20 md:h-20 object-cover rounded-lg flex-shrink-0" />

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h4 className="font-semibold text-gray-800 truncate">{course.title}</h4>
                        {isManager && e.userId !== user.id && (
                          <span className="text-xs text-gray-500">— {applicant?.avatar} {applicant?.name}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                        <span className={`badge ${METHOD_COLORS[course.method]} flex items-center gap-1`}>
                          <span>{METHOD_ICONS[course.method]}</span>
                          {METHOD_LABELS[course.method]}
                        </span>
                        <span className={`badge ${STATUS_COLORS[course.status]}`}>{STATUS_LABELS[course.status]}</span>
                        <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(course.startDate)}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{course.hours} 学时</span>
                        {course.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{course.location}</span>}
                      </div>

                      {(e.status === 'approved' || e.status === 'completed') && course.method === 'online' && totalChapters > 0 && (
                        <div className="mt-3">
                          <div className="flex justify-between text-xs text-gray-500 mb-1">
                            <span>学习进度</span>
                            <span className="font-medium">{completedChapters}/{totalChapters} · {progressPercent}%</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${progressPercent === 100 ? 'bg-green-500' : 'bg-primary-500'}`}
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className={`badge px-3 py-1.5 ${ENROLLMENT_STATUS_COLORS[e.status]}`}>
                        {ENROLLMENT_STATUS_LABELS[e.status]}
                      </span>
                      <div className="flex flex-col gap-1.5">
                        {e.status === 'approved' && course.method === 'online' && (
                          <Link to={`/learning/${e.id}`} className="btn-primary text-xs py-1.5 px-3">继续学习</Link>
                        )}
                        {e.status === 'approved' && course.method === 'offline' && (
                          <Link to={`/signin/${course.id}`} className="btn-success text-xs py-1.5 px-3">线下签到</Link>
                        )}
                        {e.status === 'completed' && (
                          <Link to={`/my-certificates`} className="btn-secondary text-xs py-1.5 px-3">查看证书</Link>
                        )}
                        {e.status === 'approved' && e.userId === user.id && (
                          <button
                            onClick={() => handleWithdraw(e.id)}
                            className="btn-secondary text-xs py-1.5 px-3 text-red-600 hover:bg-red-50 hover:border-red-200 flex items-center gap-1"
                          >
                            <LogOut className="w-3 h-3" /> 退课
                          </button>
                        )}
                        <Link to={`/courses/${course.id}`} className="btn-secondary text-xs py-1.5 px-3">课程详情</Link>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-gray-400 flex flex-wrap gap-4">
                    <span>申请时间：{formatDateTime(e.appliedAt)}</span>
                    {e.approvedAt && <span>通过时间：{formatDateTime(e.approvedAt)}</span>}
                    {e.completedAt && <span>完成时间：{formatDateTime(e.completedAt)}</span>}
                    {e.rejectedReason && <span className="text-red-500">拒绝原因：{e.rejectedReason}</span>}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
