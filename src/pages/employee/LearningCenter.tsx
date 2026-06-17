import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getEnrollmentById, getCourseById, getProgressByEnrollment, updateChapterProgress, getQuizByCourseId, getAttemptByEnrollment } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, METHOD_ICONS, formatMinutes, formatDateTime } from '../../utils/constants';
import { Play, CheckCircle, Clock, FileText, ChevronLeft, ChevronRight, Award, ArrowLeft, Video, FileDown, BookOpen } from 'lucide-react';

export default function LearningCenter() {
  const { enrollmentId } = useParams<{ enrollmentId: string }>();
  const navigate = useNavigate();
  const enrollment = getEnrollmentById(enrollmentId!);
  const course = enrollment ? getCourseById(enrollment.courseId) : undefined;
  const progress = enrollment ? getProgressByEnrollment(enrollment.id) : [];
  const quiz = course ? getQuizByCourseId(course.id) : undefined;
  const quizAttempt = enrollment ? getAttemptByEnrollment(enrollment.id) : undefined;

  const sortedChapters = course?.chapters.sort((a, b) => a.order - b.order) || [];
  const totalChapters = sortedChapters.length;
  const completedChapters = progress.filter(p => p.completed).length;
  const overallProgress = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;
  const allChaptersComplete = completedChapters === totalChapters && totalChapters > 0;

  const [currentChapterIdx, setCurrentChapterIdx] = useState(0);
  const [simulatedProgress, setSimulatedProgress] = useState(0);

  useEffect(() => {
    if (sortedChapters.length > 0) {
      const firstIncomplete = sortedChapters.findIndex(ch => {
        const p = progress.find(pr => pr.chapterId === ch.id);
        return !p?.completed;
      });
      if (firstIncomplete >= 0) setCurrentChapterIdx(firstIncomplete);
    }
  }, [enrollmentId]);

  const currentChapter = sortedChapters[currentChapterIdx];
  const currentProgress = currentChapter ? progress.find(p => p.chapterId === currentChapter.id) : undefined;

  useEffect(() => {
    setSimulatedProgress(currentProgress?.progressPercent || 0);
  }, [currentChapterIdx]);

  if (!enrollment || !course) {
    return (
      <div className="card p-16 text-center">
        <div className="text-6xl mb-4">😕</div>
        <h3 className="text-xl font-bold mb-2">学习记录不存在</h3>
        <button onClick={() => navigate('/my-enrollments')} className="btn-primary mt-4">返回我的报名</button>
      </div>
    );
  }

  const startLearning = () => {
    const interval = setInterval(() => {
      setSimulatedProgress(prev => {
        const next = Math.min(prev + 2, 100);
        if (currentChapter) {
          updateChapterProgress(enrollment.id, currentChapter.id, next, next >= 100);
        }
        if (next >= 100) {
          clearInterval(interval);
          setTimeout(() => window.location.reload(), 500);
        }
        return next;
      });
    }, 500);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 font-medium">
        <ArrowLeft className="w-4 h-4" />
        返回
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <div className="card sticky top-20">
            <div className="p-5 border-b border-gray-100">
              <div className={`inline-flex items-center gap-1.5 badge ${METHOD_COLORS[course.method]} mb-3`}>
                <span>{METHOD_ICONS[course.method]}</span>
                {METHOD_LABELS[course.method]}
              </div>
              <h3 className="font-bold text-gray-800 leading-snug mb-2">{course.title}</h3>
              <div className="text-sm text-gray-500">讲师：{course.instructor}</div>
            </div>

            <div className="p-5 border-b border-gray-100">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-500 flex items-center gap-1"><BookOpen className="w-4 h-4" />整体进度</span>
                <span className="font-bold text-primary-600">{overallProgress}%</span>
              </div>
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden mb-3">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${overallProgress === 100 ? 'bg-green-500' : 'bg-gradient-to-r from-primary-500 to-indigo-500'}`}
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
              <div className="text-xs text-gray-500">已完成 {completedChapters} / {totalChapters} 章节</div>
            </div>

            <div className="p-3 max-h-96 overflow-y-auto">
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 py-2">课程章节</div>
              {sortedChapters.map((ch, idx) => {
                const p = progress.find(pr => pr.chapterId === ch.id);
                const isCurrent = idx === currentChapterIdx;
                const isDone = p?.completed;
                return (
                  <button
                    key={ch.id}
                    onClick={() => setCurrentChapterIdx(idx)}
                    className={`w-full text-left p-3 rounded-lg mb-1 transition-all flex items-start gap-3 ${isCurrent ? 'bg-primary-50 ring-2 ring-primary-200' : 'hover:bg-gray-50'}`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold ${isDone ? 'bg-green-500 text-white' : isCurrent ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-500'}`}>
                      {isDone ? <CheckCircle className="w-4 h-4" /> : idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-medium truncate ${isCurrent ? 'text-primary-700' : 'text-gray-700'}`}>{ch.title}</div>
                      <div className="text-xs text-gray-400 mt-0.5 flex items-center gap-2">
                        <span className="flex items-center gap-0.5"><Clock className="w-3 h-3" />{formatMinutes(ch.duration)}</span>
                        {ch.materials && ch.materials.length > 0 && <span className="flex items-center gap-0.5"><FileText className="w-3 h-3" />{ch.materials.length}资料</span>}
                      </div>
                      {p && !p.completed && p.progressPercent > 0 && (
                        <div className="mt-1.5 h-1 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-primary-400 rounded-full" style={{ width: `${p.progressPercent}%` }} />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {allChaptersComplete && quiz && (
              <div className="p-5 border-t border-gray-100">
                {quizAttempt ? (
                  <div className={`p-4 rounded-xl ${quizAttempt.passed ? 'bg-green-50' : 'bg-red-50'}`}>
                    <div className="font-bold mb-1 flex items-center gap-2">
                      {quizAttempt.passed ? <Award className="w-5 h-5 text-green-600" /> : <span className="text-red-600">❌</span>}
                      {quizAttempt.passed ? '已通过测验' : '未通过测验'}
                    </div>
                    <div className="text-sm text-gray-600 mb-3">
                      得分：<span className={`font-bold ${quizAttempt.passed ? 'text-green-600' : 'text-red-600'}`}>{quizAttempt.score}</span> / {quizAttempt.totalScore}
                    </div>
                    {!quizAttempt.passed && (
                      <Link to={`/quiz/${enrollment.id}`} className="btn-danger w-full">重新测验</Link>
                    )}
                    {quizAttempt.passed && (
                      <Link to={`/my-certificates`} className="btn-success w-full flex items-center justify-center gap-2">
                        <Award className="w-4 h-4" /> 查看证书
                      </Link>
                    )}
                  </div>
                ) : (
                  <Link to={`/quiz/${enrollment.id}`} className="btn-primary w-full flex items-center justify-center gap-2">
                    <Award className="w-4 h-4" /> 参加结业测验
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <div className="card overflow-hidden">
            <div className="aspect-video bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative flex items-center justify-center">
              {currentChapter ? (
                <>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-40 h-40 rounded-full bg-primary-500/20 flex items-center justify-center">
                      <button
                        onClick={startLearning}
                        disabled={currentProgress?.completed}
                        className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-500 to-indigo-600 text-white flex items-center justify-center shadow-2xl shadow-primary-500/50 hover:scale-110 transition-transform disabled:from-green-500 disabled:to-emerald-600 disabled:cursor-default"
                      >
                        {currentProgress?.completed ? <CheckCircle className="w-10 h-10" /> : <Play className="w-10 h-10 ml-1" />}
                      </button>
                    </div>
                  </div>
                  <div className="absolute top-6 left-6 right-6 flex justify-between items-start">
                    <div>
                      <div className="text-white/60 text-sm">第 {currentChapter.order} 章</div>
                      <h2 className="text-white text-2xl font-bold mt-1">{currentChapter.title}</h2>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 bg-black/40 rounded-full backdrop-blur text-white text-sm">
                      <Video className="w-4 h-4" />
                      {formatMinutes(currentChapter.duration)}
                    </div>
                  </div>

                  {!currentProgress?.completed && (
                    <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
                      <div className="flex justify-between text-white/80 text-sm mb-2">
                        <span>播放进度（模拟）</span>
                        <span className="font-mono">{simulatedProgress}%</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-primary-400 to-indigo-400 rounded-full transition-all"
                          style={{ width: `${simulatedProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-white/60">没有可学习的章节</div>
              )}
            </div>

            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <button
                onClick={() => setCurrentChapterIdx(i => Math.max(0, i - 1))}
                disabled={currentChapterIdx === 0}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" /> 上一章
              </button>
              <div className="text-sm text-gray-500">
                {currentChapterIdx + 1} / {totalChapters}
              </div>
              <button
                onClick={() => setCurrentChapterIdx(i => Math.min(totalChapters - 1, i + 1))}
                disabled={currentChapterIdx === totalChapters - 1}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed"
              >
                下一章 <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {currentChapter && (
              <div className="p-6">
                <h3 className="font-bold text-xl text-gray-800 mb-4">📖 {currentChapter.title}</h3>

                {currentProgress?.completed && (
                  <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3">
                    <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                    <div>
                      <div className="font-semibold text-green-800">本章已完成</div>
                      <div className="text-sm text-green-600">完成于 {formatDateTime(currentProgress.completedAt!)}</div>
                    </div>
                  </div>
                )}

                {currentChapter.materials && currentChapter.materials.length > 0 && (
                  <div className="mb-6">
                    <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <FileText className="w-5 h-5 text-primary-500" />
                      学习资料 ({currentChapter.materials.length})
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {currentChapter.materials.map((m, i) => (
                        <a
                          key={i}
                          href={m.url}
                          className="flex items-center gap-3 p-4 bg-gray-50 hover:bg-primary-50 rounded-xl transition-colors group"
                        >
                          <div className="w-10 h-10 bg-primary-100 group-hover:bg-primary-200 rounded-lg flex items-center justify-center flex-shrink-0">
                            <FileDown className="w-5 h-5 text-primary-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-800 truncate">{m.name}</div>
                            <div className="text-xs text-gray-400 uppercase">{m.type}</div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl">
                  <h4 className="font-semibold text-gray-800 mb-3">💡 章节要点</h4>
                  <ul className="space-y-2 text-gray-600 text-sm leading-relaxed">
                    <li>• 本章核心内容涵盖了{currentChapter.title}的关键知识点和最佳实践</li>
                    <li>• 建议结合配套学习资料深入理解重点难点</li>
                    <li>• 完成学习后请进行章节自测，巩固所学内容</li>
                    <li>• 如有疑问可在讨论区与其他学员交流</li>
                  </ul>
                </div>

                {!currentProgress?.completed && (
                  <div className="mt-6 flex justify-center">
                    <button
                      onClick={startLearning}
                      className="px-8 py-3 bg-gradient-to-r from-primary-600 to-indigo-600 text-white rounded-xl hover:from-primary-700 hover:to-indigo-700 transition-all font-semibold shadow-lg shadow-primary-600/30 flex items-center gap-2"
                    >
                      <Play className="w-5 h-5" />
                      {simulatedProgress > 0 ? '继续学习本章' : '开始学习本章'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
