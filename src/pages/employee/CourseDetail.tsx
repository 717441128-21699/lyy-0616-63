import { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getCourseById, getCurrentUser, getEnrollmentsByUserId, createEnrollment, getProgressByEnrollment, getUserWaitlistPosition, addToWaitlist, removeFromWaitlist, getWaitlistByUser, getUserWaitlistEntry } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, METHOD_ICONS, CATEGORY_COLORS, STATUS_LABELS, STATUS_COLORS, formatDate, formatMinutes, formatDateTime } from '../../utils/constants';
import { ArrowLeft, Calendar, Clock, Users, MapPin, Play, FileText, CheckCircle, XCircle, BookOpen, ExternalLink, ListOrdered, X, Bell } from 'lucide-react';

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = getCurrentUser()!;
  const [refreshKey, setRefreshKey] = useState(0);

  const course = useMemo(() => getCourseById(id!), [id, refreshKey]);
  const myEnrollments = useMemo(() => getEnrollmentsByUserId(user.id), [user.id, refreshKey]);
  const myEnrollment = myEnrollments.find(e => e.courseId === course?.id);
  const waitlistPosition = useMemo(() => course ? getUserWaitlistPosition(course.id, user.id) : null, [course, user.id, refreshKey]);
  const myWaitlistEntry = useMemo(() => course ? getUserWaitlistEntry(course.id, user.id) : null, [course, user.id, refreshKey]);
  const myWaitlist = useMemo(() => getWaitlistByUser(user.id), [user.id, refreshKey]);

  const myProgress = myEnrollment ? getProgressByEnrollment(myEnrollment.id) : [];
  const totalChapters = course?.chapters.length || 0;
  const completedChapters = myProgress.filter(p => p.completed).length;
  const progressPercent = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;

  const [tab, setTab] = useState<'info' | 'chapters'>('info');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const refresh = () => setRefreshKey(k => k + 1);

  if (!course) {
    return (
      <div className="card p-16 text-center">
        <div className="text-6xl mb-4">😕</div>
        <h3 className="text-xl font-bold mb-2">课程不存在</h3>
        <button onClick={() => navigate('/')} className="btn-primary mt-4">返回课程列表</button>
      </div>
    );
  }

  const isFull = course.currentParticipants >= course.maxParticipants;
  const deadlinePassed = new Date() > new Date(course.enrollmentDeadline);

  const handleEnroll = () => {
    if (myWaitlistEntry && myWaitlistEntry.status === 'offered') {
      removeFromWaitlist(myWaitlistEntry.id);
    }
    const result = createEnrollment(course.id, user.id);
    if ('error' in result) {
      setToast({ type: 'error', message: result.error });
    } else {
      setToast({ type: 'success', message: result.status === 'pending' ? '报名申请已提交，等待主管审批' : '报名成功！开始您的学习之旅吧' });
      setTimeout(() => {
        refresh();
        setToast(null);
      }, 1500);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleJoinWaitlist = () => {
    if (!course) return;
    const entry = addToWaitlist(course.id, user.id);
    setToast({ type: 'success', message: `✅ 已加入候补名单，当前第 ${entry.position} 位，有名额会自动通知` });
    refresh();
    setTimeout(() => setToast(null), 4000);
  };

  const handleLeaveWaitlist = () => {
    if (!course) return;
    const entries = getWaitlistByUser(user.id);
    const entry = entries.find(e => e.courseId === course.id && (e.status === 'waiting' || e.status === 'offered'));
    if (entry) {
      removeFromWaitlist(entry.id);
      setToast({ type: 'success', message: entry.status === 'offered' ? '已放弃候补名额' : '已退出候补名单' });
      refresh();
      setTimeout(() => setToast(null), 2000);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div className={`fixed top-20 right-4 z-50 px-5 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-slide-up ${toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
          {toast.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
          {toast.message}
        </div>
      )}

      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 font-medium">
        <ArrowLeft className="w-4 h-4" />
        返回
      </button>

      <div className="card overflow-hidden">
        <div className="relative h-64 md:h-80">
          <img src={course.coverImage} alt={course.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 text-white">
            <div className="flex flex-wrap gap-2 mb-3">
              <span className={`badge ${METHOD_COLORS[course.method]} flex items-center gap-1`}>
                <span>{METHOD_ICONS[course.method]}</span>
                {METHOD_LABELS[course.method]}
              </span>
              <span className={`badge ${CATEGORY_COLORS[course.category]}`}>{course.category}</span>
              <span className={`badge ${STATUS_COLORS[course.status]}`}>{STATUS_LABELS[course.status]}</span>
              {course.needApproval && <span className="badge bg-amber-100 text-amber-700">🔒 需主管审批</span>}
            </div>
            <h1 className="text-2xl md:text-3xl font-bold mb-3">{course.title}</h1>
            <p className="text-white/80 max-w-3xl">{course.description}</p>
          </div>
        </div>

        <div className="p-6 md:p-8 border-b border-gray-100">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            <div>
              <div className="text-xs text-gray-400 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" />开始日期</div>
              <div className="font-semibold text-gray-800">{formatDate(course.startDate)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-400 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" />结束日期</div>
              <div className="font-semibold text-gray-800">{formatDate(course.endDate)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-400 mb-1 flex items-center gap-1"><Clock className="w-3 h-3" />培训学时</div>
              <div className="font-semibold text-gray-800">{course.hours} 学时</div>
            </div>
            <div>
              <div className="text-xs text-gray-400 mb-1 flex items-center gap-1"><Users className="w-3 h-3" />报名人数</div>
              <div className="font-semibold text-gray-800">{course.currentParticipants} / {course.maxParticipants}</div>
            </div>
            <div>
              <div className="text-xs text-gray-400 mb-1">讲师</div>
              <div className="font-semibold text-gray-800">{course.instructor}</div>
            </div>
          </div>

          {course.location && (
            <div className="mt-4 flex items-center gap-2 text-gray-600">
              <MapPin className="w-4 h-4 text-gray-400" />
              <span className="text-sm">培训地点：{course.location}</span>
            </div>
          )}
          {course.liveUrl && (
            <div className="mt-2 flex items-center gap-2 text-gray-600">
              <ExternalLink className="w-4 h-4 text-gray-400" />
              <a href={course.liveUrl} target="_blank" className="text-sm text-primary-600 hover:underline truncate">直播链接：{course.liveUrl}</a>
            </div>
          )}
        </div>

        {myEnrollment && course.method === 'online' && (
          <div className="p-6 md:p-8 bg-gradient-to-r from-primary-50 to-indigo-50 border-b border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary-600" />
                <span className="font-semibold text-gray-800">我的学习进度</span>
              </div>
              <span className="text-sm font-medium text-primary-600">{progressPercent}%</span>
            </div>
            <div className="h-3 bg-white rounded-full overflow-hidden shadow-inner mb-4">
              <div
                className="h-full bg-gradient-to-r from-primary-500 to-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="text-sm text-gray-600 mb-4">已完成 {completedChapters} / {totalChapters} 章节</div>
            <Link to={`/learning/${myEnrollment.id}`} className="btn-primary inline-flex items-center gap-2">
              <Play className="w-4 h-4" />
              继续学习
            </Link>
          </div>
        )}

        {myEnrollment && course.method === 'offline' && (
          <div className="p-6 md:p-8 bg-gradient-to-r from-green-50 to-emerald-50 border-b border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <MapPin className="w-5 h-5 text-green-600" />
              <span className="font-semibold text-gray-800">线下培训签到</span>
            </div>
            <p className="text-sm text-gray-600 mb-4">培训期间使用签到码进行每日签到，签到码由讲师现场公布。</p>
            <Link to={`/signin/${course.id}`} className="btn-success inline-flex items-center gap-2">
              前往签到
            </Link>
          </div>
        )}

        <div className="p-6 md:p-8">
          <div className="flex border-b border-gray-100 mb-6">
            <button
              onClick={() => setTab('info')}
              className={`px-6 py-3 font-medium border-b-2 -mb-px transition-all ${tab === 'info' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              课程介绍
            </button>
            <button
              onClick={() => setTab('chapters')}
              className={`px-6 py-3 font-medium border-b-2 -mb-px transition-all ${tab === 'chapters' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              课程大纲 ({course.chapters.length})
            </button>
          </div>

          {tab === 'info' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-bold text-gray-800 mb-3">📌 课程简介</h3>
                <p className="text-gray-600 leading-relaxed whitespace-pre-line">{course.description}</p>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 mb-3">🎯 学习目标</h3>
                <ul className="space-y-2 text-gray-600">
                  <li className="flex items-start gap-2"><span className="text-primary-500 mt-1">●</span>掌握{course.category}相关的核心知识点和技能</li>
                  <li className="flex items-start gap-2"><span className="text-primary-500 mt-1">●</span>通过实战案例提升实际应用能力</li>
                  <li className="flex items-start gap-2"><span className="text-primary-500 mt-1">●</span>完成课程学习并通过结业测验</li>
                  <li className="flex items-start gap-2"><span className="text-primary-500 mt-1">●</span>获得电子结业证书，累计有效学时</li>
                </ul>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 mb-3">🏷️ 相关标签</h3>
                <div className="flex flex-wrap gap-2">
                  {course.tags.map(t => (
                    <span key={t} className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm">{t}</span>
                  ))}
                </div>
              </div>
              <div className="p-5 bg-amber-50 rounded-xl border border-amber-100">
                <h3 className="font-bold text-amber-800 mb-2 flex items-center gap-2">⏰ 重要提醒</h3>
                <ul className="text-sm text-amber-700 space-y-1">
                  <li>• 报名截止日期：<strong>{formatDate(course.enrollmentDeadline)}</strong></li>
                  <li>• 本次培训名额上限：<strong>{course.maxParticipants} 人</strong></li>
                  {course.needApproval && <li>• 报名需主管审批通过后生效</li>}
                </ul>
              </div>
            </div>
          )}

          {tab === 'chapters' && (
            <div className="space-y-3">
              {course.chapters.sort((a, b) => a.order - b.order).map((chapter, idx) => {
                const progress = myProgress.find(p => p.chapterId === chapter.id);
                const isCompleted = progress?.completed;
                return (
                  <div key={chapter.id} className={`p-5 rounded-xl border transition-all ${isCompleted ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-100 hover:border-primary-200'}`}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-sm ${isCompleted ? 'bg-green-500 text-white' : 'bg-white text-gray-600 shadow-sm'}`}>
                          {isCompleted ? <CheckCircle className="w-5 h-5" /> : idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold text-gray-800">{chapter.title}</h4>
                            {isCompleted && <span className="badge bg-green-100 text-green-700">已完成</span>}
                          </div>
                          <div className="text-sm text-gray-500 mt-1 flex items-center gap-3 flex-wrap">
                            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{formatMinutes(chapter.duration)}</span>
                            {chapter.videoUrl && <span className="flex items-center gap-1"><Play className="w-3.5 h-3.5" />含视频</span>}
                            {chapter.materials && chapter.materials.length > 0 && (
                              <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" />{chapter.materials.length} 份资料</span>
                            )}
                          </div>
                          {progress && !progress.completed && progress.progressPercent > 0 && (
                            <div className="mt-3">
                              <div className="flex justify-between text-xs text-gray-500 mb-1">
                                <span>学习进度</span>
                                <span>{progress.progressPercent}%</span>
                              </div>
                              <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                <div className="h-full bg-primary-500 rounded-full" style={{ width: `${progress.progressPercent}%` }} />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-gray-100">
            {!myEnrollment ? (
              <div className="space-y-3">
                {isFull && !myWaitlistEntry && !deadlinePassed && (
                  <button
                    onClick={handleJoinWaitlist}
                    className="w-full md:w-auto px-8 py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl hover:from-amber-600 hover:to-orange-600 transition-all font-semibold text-base shadow-lg shadow-amber-500/30 flex items-center gap-2"
                  >
                    <ListOrdered className="w-5 h-5" />
                    加入候补名单
                  </button>
                )}
                
                {myWaitlistEntry && myWaitlistEntry.status === 'waiting' && (
                  <div className="inline-flex items-center gap-3 px-6 py-3 bg-amber-50 border border-amber-200 rounded-xl">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <ListOrdered className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <div className="font-semibold text-amber-800">候补排队中</div>
                      <div className="text-sm text-amber-600">当前排第 <strong>{myWaitlistEntry.position}</strong> 位，有名额会自动递补</div>
                    </div>
                    <button onClick={handleLeaveWaitlist} className="p-2 hover:bg-amber-200 rounded-lg text-amber-700" title="退出候补">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {myWaitlistEntry && myWaitlistEntry.status === 'offered' && (
                  <div className="w-full md:w-auto p-5 bg-green-50 border-2 border-green-400 rounded-xl ring-2 ring-green-200">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-green-200 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Bell className="w-6 h-6 text-green-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-green-800 text-lg">🎉 有名额了！</div>
                        <div className="text-sm text-green-700 mt-0.5">您已获得报名资格，请尽快确认</div>
                      </div>
                    </div>
                    <div className="flex gap-3 mt-4">
                      <button
                        onClick={handleEnroll}
                        className="btn-success flex items-center gap-2 font-bold"
                      >
                        <CheckCircle className="w-4 h-4" /> 确认报名
                      </button>
                      <button
                        onClick={handleLeaveWaitlist}
                        className="btn-danger flex items-center gap-2"
                      >
                        <XCircle className="w-4 h-4" /> 放弃名额
                      </button>
                    </div>
                  </div>
                )}

                {(!isFull || waitlistPosition) && !myWaitlistEntry && (
                  <button
                    onClick={handleEnroll}
                    disabled={isFull || deadlinePassed || course.status === 'ended'}
                    className="w-full md:w-auto px-8 py-3.5 bg-gradient-to-r from-primary-600 to-indigo-600 text-white rounded-xl hover:from-primary-700 hover:to-indigo-700 transition-all font-semibold text-base shadow-lg shadow-primary-600/30 disabled:from-gray-300 disabled:to-gray-400 disabled:shadow-none disabled:cursor-not-allowed"
                  >
                    {isFull ? '名额已满，无法报名' : deadlinePassed ? '报名已截止' : course.needApproval ? '提交报名申请（需审批）' : '立即报名学习'}
                  </button>
                )}
              </div>
            ) : (
              <div className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold ${myEnrollment.status === 'pending' ? 'bg-amber-100 text-amber-700' : myEnrollment.status === 'approved' ? 'bg-green-100 text-green-700' : myEnrollment.status === 'completed' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
                {myEnrollment.status === 'pending' && <span>⏳ 报名审批中，请等待主管审核</span>}
                {myEnrollment.status === 'approved' && <span>✅ 报名已通过，请按时参与培训</span>}
                {myEnrollment.status === 'completed' && <span>🎉 恭喜完成培训！</span>}
                {myEnrollment.status === 'rejected' && <span>❌ 报名未通过：{myEnrollment.rejectedReason || '原因未知'}</span>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
