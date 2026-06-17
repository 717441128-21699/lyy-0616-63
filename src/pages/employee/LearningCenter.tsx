import { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getEnrollmentById, getCourseById, getProgressByEnrollment, updateChapterProgress, getQuizByCourseId, getAttemptByEnrollment, getCurrentUser, getLearningNotesByUserAndChapter, createLearningNote, updateLearningNote, deleteLearningNote, getQuestionsByChapter, createQuestion } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, METHOD_ICONS, formatMinutes, formatDateTime, formatDate } from '../../utils/constants';
import { Play, CheckCircle, Clock, FileText, ChevronLeft, ChevronRight, Award, ArrowLeft, Video, FileDown, BookOpen, Lock, MessageCircle, StickyNote, Plus, Trash2, Edit3, Save, X, Send } from 'lucide-react';

export default function LearningCenter() {
  const { enrollmentId } = useParams<{ enrollmentId: string }>();
  const navigate = useNavigate();
  const user = getCurrentUser()!;
  const enrollment = getEnrollmentById(enrollmentId!);
  const course = enrollment ? getCourseById(enrollment.courseId) : undefined;
  const [refreshKey, setRefreshKey] = useState(0);
  
  const sortedChapters = course?.chapters.sort((a, b) => a.order - b.order) || [];
  const [currentChapterIdx, setCurrentChapterIdx] = useState(0);
  
  const progress = useMemo(() => enrollment ? getProgressByEnrollment(enrollment.id) : [], [enrollment, refreshKey]);
  const quiz = course ? getQuizByCourseId(course.id) : undefined;
  const quizAttempt = enrollment ? getAttemptByEnrollment(enrollment.id) : undefined;
  const notes = useMemo(() => (enrollment && course && sortedChapters[currentChapterIdx]) ? getLearningNotesByUserAndChapter(user.id, course.id, sortedChapters[currentChapterIdx].id) : [], [enrollment, course, currentChapterIdx, refreshKey, sortedChapters]);
  const questions = useMemo(() => (enrollment && course && sortedChapters[currentChapterIdx]) ? getQuestionsByChapter(course.id, sortedChapters[currentChapterIdx].id) : [], [enrollment, course, currentChapterIdx, refreshKey, sortedChapters]);

  const totalChapters = sortedChapters.length;
  const completedChapters = progress.filter(p => p.completed).length;
  const overallProgress = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;
  const allChaptersComplete = completedChapters === totalChapters && totalChapters > 0;

  const isChapterUnlocked = (index: number): boolean => {
    if (index === 0) return true;
    const prevChapter = sortedChapters[index - 1];
    const prevProgress = progress.find(p => p.chapterId === prevChapter.id);
    return prevProgress?.completed || false;
  };

  const [simulatedProgress, setSimulatedProgress] = useState(0);
  const [contentTab, setContentTab] = useState<'learn' | 'notes' | 'qa'>('learn');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState('');

  useEffect(() => {
    if (sortedChapters.length > 0) {
      const firstIncomplete = sortedChapters.findIndex((ch, idx) => {
        const p = progress.find(pr => pr.chapterId === ch.id);
        return !p?.completed && isChapterUnlocked(idx);
      });
      if (firstIncomplete >= 0) setCurrentChapterIdx(firstIncomplete);
    }
  }, [enrollmentId, refreshKey]);

  const currentChapter = sortedChapters[currentChapterIdx];
  const currentProgress = currentChapter ? progress.find(p => p.chapterId === currentChapter.id) : undefined;
  const currentUnlocked = isChapterUnlocked(currentChapterIdx);

  useEffect(() => {
    setSimulatedProgress(currentProgress?.progressPercent || 0);
    setNewNoteContent('');
    setNewQuestion('');
  }, [currentChapterIdx, currentProgress]);

  const refresh = () => {
    setRefreshKey(prev => prev + 1);
  };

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
    if (!currentUnlocked || currentProgress?.completed) return;
    const interval = setInterval(() => {
      setSimulatedProgress(prev => {
        const next = Math.min(prev + 3, 100);
        if (currentChapter) {
          updateChapterProgress(enrollment.id, currentChapter.id, next, false);
        }
        if (next >= 100) {
          clearInterval(interval);
        }
        return next;
      });
    }, 400);
  };

  const markChapterComplete = () => {
    if (!currentUnlocked || !currentChapter || currentProgress?.completed) return;
    updateChapterProgress(enrollment.id, currentChapter.id, 100, true);
    refresh();
    setSimulatedProgress(100);
  };

  const handleAddNote = () => {
    if (!newNoteContent.trim() || !currentChapter) return;
    createLearningNote(course.id, currentChapter.id, user.id, newNoteContent.trim());
    setNewNoteContent('');
    refresh();
  };

  const handleUpdateNote = (id: string) => {
    if (!editingNoteContent.trim()) return;
    updateLearningNote(id, editingNoteContent.trim());
    setEditingNoteId(null);
    setEditingNoteContent('');
    refresh();
  };

  const handleDeleteNote = (id: string) => {
    if (confirm('确定删除这条笔记吗？')) {
      deleteLearningNote(id);
      refresh();
    }
  };

  const handleAskQuestion = () => {
    if (!newQuestion.trim() || !currentChapter) return;
    createQuestion(course.id, currentChapter.id, user.id, newQuestion.trim());
    setNewQuestion('');
    refresh();
  };

  const hasVideoUrl = currentChapter?.videoUrl && currentChapter.videoUrl.length > 0;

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
                const unlocked = isChapterUnlocked(idx);
                return (
                  <button
                    key={ch.id}
                    onClick={() => setCurrentChapterIdx(idx)}
                    className={`w-full text-left p-3 rounded-lg mb-1 transition-all flex items-start gap-3 ${isCurrent ? 'bg-primary-50 ring-2 ring-primary-200' : unlocked ? 'hover:bg-gray-50' : 'opacity-60 cursor-not-allowed'}`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold ${isDone ? 'bg-green-500 text-white' : unlocked ? (isCurrent ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-500') : 'bg-gray-200 text-gray-400'}`}>
                      {isDone ? <CheckCircle className="w-4 h-4" /> : unlocked ? (idx + 1) : <Lock className="w-3.5 h-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-medium truncate ${isCurrent ? 'text-primary-700' : unlocked ? 'text-gray-700' : 'text-gray-400'}`}>{ch.title}</div>
                      <div className="text-xs text-gray-400 mt-0.5 flex items-center gap-2">
                        <span className="flex items-center gap-0.5"><Clock className="w-3 h-3" />{formatMinutes(ch.duration)}</span>
                        {ch.materials && ch.materials.length > 0 && <span className="flex items-center gap-0.5"><FileText className="w-3 h-3" />{ch.materials.length}资料</span>}
                      </div>
                      {p && !p.completed && p.progressPercent > 0 && unlocked && (
                        <div className="mt-1.5 h-1 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-primary-400 rounded-full" style={{ width: `${p.progressPercent}%` }} />
                        </div>
                      )}
                      {!unlocked && (
                        <div className="text-xs text-amber-500 mt-1">🔒 请先完成上一章</div>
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
            {currentChapter ? (
              <>
                {currentUnlocked ? (
                  <div className="aspect-video bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative flex items-center justify-center">
                    {hasVideoUrl ? (
                      <video
                        className="w-full h-full object-contain bg-black"
                        controls
                        src={currentChapter.videoUrl}
                        onEnded={markChapterComplete}
                      />
                    ) : (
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
                    )}
                  </div>
                ) : (
                  <div className="aspect-video bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 relative flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Lock className="w-12 h-12 text-gray-400" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-600 mb-2">🔒 本章已锁定</h3>
                      <p className="text-gray-500">请先完成上一章节后再学习本章</p>
                    </div>
                    <div className="absolute top-6 left-6">
                      <div className="text-gray-500 text-sm">第 {currentChapter.order} 章</div>
                      <h2 className="text-gray-700 text-2xl font-bold mt-1">{currentChapter.title}</h2>
                    </div>
                  </div>
                )}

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
                    disabled={currentChapterIdx === totalChapters - 1 || !isChapterUnlocked(currentChapterIdx + 1)}
                    className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    下一章 <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex border-b border-gray-200 px-6">
                  <button
                    onClick={() => setContentTab('learn')}
                    className={`px-5 py-3 font-medium text-sm border-b-2 transition-colors ${contentTab === 'learn' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                  >
                    📚 学习内容
                  </button>
                  <button
                    onClick={() => setContentTab('notes')}
                    className={`px-5 py-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-1.5 ${contentTab === 'notes' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                  >
                    <StickyNote className="w-4 h-4" /> 我的笔记
                    {notes.length > 0 && <span className="px-1.5 py-0.5 bg-primary-100 text-primary-700 rounded-full text-xs">{notes.length}</span>}
                  </button>
                  <button
                    onClick={() => setContentTab('qa')}
                    className={`px-5 py-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-1.5 ${contentTab === 'qa' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                  >
                    <MessageCircle className="w-4 h-4" /> 章节问答
                    {questions.length > 0 && <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs">{questions.length}</span>}
                  </button>
                </div>

                {contentTab === 'learn' && (
                  <div className="p-6">
                    <h3 className="font-bold text-xl text-gray-800 mb-4">📖 {currentChapter.title}</h3>

                    {currentProgress?.completed && (
                      <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3">
                        <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                        <div>
                          <div className="font-semibold text-green-800">本章已完成</div>
                          <div className="text-sm text-green-600">完成于 {formatDateTime(currentProgress.completedAt!)}</div>
                          {currentChapterIdx + 1 < totalChapters && (
                            <div className="text-sm text-green-600 mt-1">✅ 下一章已解锁</div>
                          )}
                        </div>
                      </div>
                    )}

                    {!currentUnlocked && (
                      <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                        <div className="font-semibold text-amber-800">📋 章节大纲预览</div>
                        <ul className="mt-2 space-y-1 text-sm text-amber-700">
                          <li>• 本章将介绍{currentChapter.title}的核心概念和应用场景</li>
                          <li>• 学习目标：掌握核心知识点和最佳实践</li>
                          <li>• 完成本章后，你将能够独立完成相关任务</li>
                        </ul>
                      </div>
                    )}

                    {currentUnlocked && currentChapter.materials && currentChapter.materials.length > 0 && (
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
                              download={m.url.startsWith('data:')}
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

                    {currentUnlocked && (
                      <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl mb-6">
                        <h4 className="font-semibold text-gray-800 mb-3">💡 章节要点</h4>
                        <ul className="space-y-2 text-gray-600 text-sm leading-relaxed">
                          <li>• 本章核心内容涵盖了{currentChapter.title}的关键知识点和最佳实践</li>
                          <li>• 建议结合配套学习资料深入理解重点难点</li>
                          <li>• 完成学习后请进行章节自测，巩固所学内容</li>
                          <li>• 如有疑问可在"章节问答"中向讲师提问</li>
                        </ul>
                      </div>
                    )}

                    {currentUnlocked && !currentProgress?.completed && (
                      <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        {!hasVideoUrl && (
                          <button
                            onClick={startLearning}
                            className="px-8 py-3 bg-gradient-to-r from-primary-600 to-indigo-600 text-white rounded-xl hover:from-primary-700 hover:to-indigo-700 transition-all font-semibold shadow-lg shadow-primary-600/30 flex items-center justify-center gap-2"
                          >
                            <Play className="w-5 h-5" />
                            {simulatedProgress > 0 && simulatedProgress < 100 ? '继续学习本章' : '开始学习本章'}
                          </button>
                        )}
                        <button
                          onClick={markChapterComplete}
                          className="px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all font-semibold shadow-lg shadow-green-600/30 flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-5 h-5" />
                          标记为已完成
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {contentTab === 'notes' && (
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                        <StickyNote className="w-5 h-5 text-primary-500" />
                        我的学习笔记
                      </h3>
                      <span className="text-sm text-gray-500">共 {notes.length} 条</span>
                    </div>

                    <div className="mb-6 p-4 bg-gray-50 rounded-xl">
                      <textarea
                        value={newNoteContent}
                        onChange={e => setNewNoteContent(e.target.value)}
                        placeholder="记录本章的学习心得、重点难点、思考问题..."
                        rows={4}
                        disabled={!currentUnlocked}
                        className="input resize-y mb-3 disabled:bg-gray-100 disabled:text-gray-400"
                      />
                      <div className="flex justify-end">
                        <button
                          onClick={handleAddNote}
                          disabled={!newNoteContent.trim() || !currentUnlocked}
                          className="btn-primary flex items-center gap-2 disabled:opacity-50"
                        >
                          <Plus className="w-4 h-4" /> 保存笔记
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {notes.length === 0 ? (
                        <div className="text-center py-12 text-gray-400">
                          <StickyNote className="w-12 h-12 mx-auto mb-3 opacity-50" />
                          <p>还没有笔记，开始记录你的学习心得吧</p>
                        </div>
                      ) : (
                        notes.map(note => (
                          <div key={note.id} className="p-4 bg-yellow-50 border border-yellow-100 rounded-xl relative group">
                            {editingNoteId === note.id ? (
                              <>
                                <textarea
                                  value={editingNoteContent}
                                  onChange={e => setEditingNoteContent(e.target.value)}
                                  rows={4}
                                  className="input resize-y mb-3 w-full"
                                  autoFocus
                                />
                                <div className="flex justify-end gap-2">
                                  <button onClick={() => { setEditingNoteId(null); setEditingNoteContent(''); }} className="btn-secondary text-sm">
                                    取消
                                  </button>
                                  <button onClick={() => handleUpdateNote(note.id)} className="btn-success text-sm flex items-center gap-1">
                                    <Save className="w-4 h-4" /> 保存
                                  </button>
                                </div>
                              </>
                            ) : (
                              <>
                                <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{note.content}</p>
                                <div className="mt-3 pt-3 border-t border-yellow-200 flex justify-between items-center text-xs text-yellow-600">
                                  <span>更新于 {formatDateTime(note.updatedAt)}</span>
                                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                      onClick={() => { setEditingNoteId(note.id); setEditingNoteContent(note.content); }}
                                      className="p-1.5 hover:bg-yellow-200 rounded text-yellow-700"
                                      title="编辑"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteNote(note.id)}
                                      className="p-1.5 hover:bg-red-100 rounded text-red-500"
                                      title="删除"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {contentTab === 'qa' && (
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                        <MessageCircle className="w-5 h-5 text-primary-500" />
                        章节问答
                      </h3>
                      <span className="text-sm text-gray-500">{questions.length} 个问题</span>
                    </div>

                    <div className="mb-6 p-4 bg-blue-50 rounded-xl">
                      <div className="flex items-start gap-3">
                        <img src={user.avatar} alt="" className="w-9 h-9 rounded-full flex-shrink-0" />
                        <div className="flex-1">
                          <textarea
                            value={newQuestion}
                            onChange={e => setNewQuestion(e.target.value)}
                            placeholder="有什么问题想请教讲师？"
                            rows={3}
                            disabled={!currentUnlocked}
                            className="input resize-y mb-3 w-full disabled:bg-gray-100 disabled:text-gray-400"
                          />
                          <div className="flex justify-end">
                            <button
                              onClick={handleAskQuestion}
                              disabled={!newQuestion.trim() || !currentUnlocked}
                              className="btn-primary flex items-center gap-2 disabled:opacity-50"
                            >
                              <Send className="w-4 h-4" /> 提交问题
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {questions.length === 0 ? (
                        <div className="text-center py-12 text-gray-400">
                          <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                          <p>暂无提问，有问题随时向讲师请教</p>
                        </div>
                      ) : (
                        questions.map(q => (
                          <div key={q.id} className="border border-gray-100 rounded-xl overflow-hidden">
                            <div className="p-4 bg-gray-50 flex items-start gap-3">
                              <img src={q.userAvatar} alt="" className="w-9 h-9 rounded-full flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between flex-wrap gap-1">
                                  <span className="font-medium text-gray-800">{q.userName}</span>
                                  <span className="text-xs text-gray-400">{formatDateTime(q.createdAt)}</span>
                                </div>
                                <p className="mt-2 text-gray-700">{q.question}</p>
                                <div className="mt-2">
                                  <span className={`text-xs px-2 py-0.5 rounded-full ${q.status === 'answered' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                    {q.status === 'answered' ? '✅ 已回复' : '⏳ 待回复'}
                                  </span>
                                </div>
                              </div>
                            </div>
                            {q.answer && (
                              <div className="p-4 bg-green-50 border-t border-green-100 flex items-start gap-3">
                                <div className="w-9 h-9 bg-green-200 rounded-full flex items-center justify-center flex-shrink-0 text-green-700 font-bold text-sm">
                                  讲
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center justify-between flex-wrap gap-1">
                                    <span className="font-medium text-green-800">{q.answeredBy}（讲师）</span>
                                    <span className="text-xs text-green-600">{q.answeredAt ? formatDateTime(q.answeredAt) : ''}</span>
                                  </div>
                                  <p className="mt-2 text-gray-700 leading-relaxed">{q.answer}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="p-16 text-center">
                <div className="text-6xl mb-4">📖</div>
                <h3 className="text-xl font-bold mb-2">没有可学习的章节</h3>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
