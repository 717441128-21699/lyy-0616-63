import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getEnrollmentById, getCourseById, getQuizByCourseId, getProgressByEnrollment, createQuizAttempt } from '../../data/store';
import { METHOD_LABELS, METHOD_COLORS, METHOD_ICONS, formatDateTime } from '../../utils/constants';
import { Award, Clock, CheckCircle, XCircle, ArrowLeft, AlertCircle, ChevronLeft, ChevronRight, Send, BookOpen, Star, Download } from 'lucide-react';

export default function QuizPage() {
  const { enrollmentId } = useParams<{ enrollmentId: string }>();
  const navigate = useNavigate();
  const enrollment = getEnrollmentById(enrollmentId!);
  const course = enrollment ? getCourseById(enrollment.courseId) : undefined;
  const quiz = course ? getQuizByCourseId(course.id) : undefined;
  const progress = enrollment ? getProgressByEnrollment(enrollment.id) : [];

  const allChaptersComplete = course && progress.filter(p => p.completed).length === course.chapters.length;

  const [started, setStarted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [submitted, setSubmitted] = useState<null | { passed: boolean; score: number; total: number; correct: number; wrong: number }>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState<any>(null);

  if (!enrollment || !course || !quiz) {
    return (
      <div className="card p-16 text-center max-w-2xl mx-auto">
        <div className="text-6xl mb-4">😕</div>
        <h3 className="text-xl font-bold mb-2">测验不存在</h3>
        <button onClick={() => navigate('/my-enrollments')} className="btn-primary mt-4">返回我的报名</button>
      </div>
    );
  }

  if (!allChaptersComplete && !started) {
    const completed = progress.filter(p => p.completed).length;
    return (
      <div className="card p-12 text-center max-w-2xl mx-auto animate-fade-in">
        <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-amber-100 flex items-center justify-center">
          <AlertCircle className="w-12 h-12 text-amber-600" />
        </div>
        <h3 className="text-2xl font-bold text-gray-800 mb-3">请先完成全部章节学习</h3>
        <p className="text-gray-500 mb-6">
          本课程共有 <strong>{course.chapters.length}</strong> 个章节，您已完成 <strong className="text-amber-600">{completed}</strong> 个章节。<br />
          请完成全部学习内容后再参加结业测验。
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <button onClick={() => navigate(`/learning/${enrollment.id}`)} className="btn-primary">继续学习</button>
          <button onClick={() => navigate(-1)} className="btn-secondary">返回</button>
        </div>
      </div>
    );
  }

  const startQuiz = () => {
    setStarted(true);
    setTimeLeft(quiz.durationMinutes * 60);
    const timer = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timer);
          handleSubmit(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const timeWarning = timeLeft < 600;

  const handleSingleAnswer = (qid: string, value: string) => {
    setAnswers(a => ({ ...a, [qid]: value }));
  };

  const handleMultipleAnswer = (qid: string, value: string) => {
    setAnswers(a => {
      const current = (a[qid] as string[]) || [];
      const next = current.includes(value) ? current.filter(v => v !== value) : [...current, value];
      return { ...a, [qid]: next };
    });
  };

  const handleTextAnswer = (qid: string, value: string) => {
    setAnswers(a => ({ ...a, [qid]: value }));
  };

  const answeredCount = Object.keys(answers).filter(k => {
    const v = answers[k];
    return Array.isArray(v) ? v.length > 0 : v && v.length > 0;
  }).length;
  const totalQuestions = quiz.questions.length;

  const handleSubmit = (auto = false) => {
    if (submitted) return;
    const ansList = Object.entries(answers).map(([qid, ans]) => ({ questionId: qid, answer: ans }));
    const attempt = createQuizAttempt(quiz.id, enrollment.userId, enrollment.id, ansList);

    let correct = 0, wrong = 0;
    quiz.questions.forEach(q => {
      const userAns = answers[q.id];
      let isCorrect = false;
      if (q.type === 'multiple') {
        const u = (userAns as string[]) || [];
        const c = q.correctAnswer as string[];
        isCorrect = u.length === c.length && u.every(x => c.includes(x));
      } else if (q.type === 'text') {
        const keywords = (q.correctAnswer as string).split(/[，,、\s]+/).filter(k => k.length > 0);
        const match = keywords.filter(k => (userAns as string || '').includes(k)).length;
        isCorrect = match >= Math.ceil(keywords.length * 0.6);
      } else {
        isCorrect = userAns === q.correctAnswer;
      }
      if (isCorrect) correct++;
      else wrong++;
    });

    setSubmitted({
      passed: attempt.passed,
      score: attempt.score,
      total: attempt.totalScore,
      correct,
      wrong,
    });
    setResult(attempt);
  };

  if (!started && !submitted) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 font-medium">
          <ArrowLeft className="w-4 h-4" /> 返回
        </button>
        <div className="card overflow-hidden">
          <div className="h-40 bg-gradient-to-br from-primary-500 via-indigo-500 to-purple-600 p-6 text-white flex items-center">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mr-5 backdrop-blur">
              <Award className="w-8 h-8" />
            </div>
            <div>
              <div className="text-sm text-white/70 mb-1">结业测验</div>
              <h1 className="text-2xl font-bold">{quiz.title}</h1>
            </div>
          </div>
          <div className="p-6 md:p-8">
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center p-4 bg-gray-50 rounded-xl">
                <div className="text-2xl font-bold text-gray-800">{totalQuestions}</div>
                <div className="text-xs text-gray-500 mt-1">题目数量</div>
              </div>
              <div className="text-center p-4 bg-amber-50 rounded-xl">
                <div className="text-2xl font-bold text-amber-600">{quiz.durationMinutes}</div>
                <div className="text-xs text-gray-500 mt-1">分钟限时</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-xl">
                <div className="text-2xl font-bold text-green-600">{quiz.passScore}</div>
                <div className="text-xs text-gray-500 mt-1">及格分数</div>
              </div>
            </div>
            <div className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
              <h4 className="font-semibold text-blue-800 mb-2">📋 测验说明</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• 测验总分 <strong>{quiz.totalScore} 分</strong>，达到 <strong>{quiz.passScore} 分</strong> 即为通过</li>
                <li>• 题目包含单选题、多选题和简答题</li>
                <li>• 答题时间 <strong>{quiz.durationMinutes} 分钟</strong>，超时将自动提交</li>
                <li>• 通过测验后将自动颁发电子结业证书</li>
              </ul>
            </div>
            <button onClick={startQuiz} className="w-full py-4 bg-gradient-to-r from-primary-600 to-indigo-600 text-white rounded-xl hover:from-primary-700 hover:to-indigo-700 transition-all font-bold text-lg shadow-lg shadow-primary-600/30 flex items-center justify-center gap-2">
              <BookOpen className="w-5 h-5" />
              开始测验
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    const isPassed = submitted.passed;
    const scorePercent = Math.round((submitted.score / submitted.total) * 100);

    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
        <div className={`card overflow-hidden ${isPassed ? '' : 'border-2 border-red-100'}`}>
          <div className={`p-8 md:p-10 text-center text-white ${isPassed ? 'bg-gradient-to-br from-green-500 via-emerald-500 to-teal-600' : 'bg-gradient-to-br from-red-500 via-rose-500 to-pink-600'}`}>
            <div className={`w-24 h-24 mx-auto mb-5 rounded-full bg-white/20 flex items-center justify-center backdrop-blur ${isPassed ? '' : 'animate-pulse'}`}>
              {isPassed ? <Award className="w-12 h-12" /> : <XCircle className="w-12 h-12" />}
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">{isPassed ? '🎉 恭喜通过测验！' : '😔 很遗憾未通过'}</h1>
            <p className="text-white/80">
              {isPassed ? '您已成功完成本课程，电子证书已颁发至您的账户' : `及格分数为 ${quiz.passScore} 分，请复习后重新参加测验`}
            </p>
          </div>

          <div className="p-6 md:p-8">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
              <div className="text-center p-4 bg-gradient-to-br from-primary-50 to-indigo-50 rounded-xl col-span-2 md:col-span-1">
                <div className="text-4xl font-bold text-primary-600">{submitted.score}</div>
                <div className="text-xs text-gray-500 mt-1">最终得分</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-xl">
                <div className="text-2xl font-bold text-gray-700">{submitted.total}</div>
                <div className="text-xs text-gray-500 mt-1">总分</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-xl">
                <div className="text-2xl font-bold text-green-600">{submitted.correct}</div>
                <div className="text-xs text-gray-500 mt-1">答对</div>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-xl">
                <div className="text-2xl font-bold text-red-600">{submitted.wrong}</div>
                <div className="text-xs text-gray-500 mt-1">答错</div>
              </div>
              <div className="text-center p-4 bg-amber-50 rounded-xl">
                <div className="text-2xl font-bold text-amber-600">{scorePercent}%</div>
                <div className="text-xs text-gray-500 mt-1">正确率</div>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">分数可视化</span>
                <span className="font-medium text-gray-800">{quiz.passScore}分及格线</span>
              </div>
              <div className="relative h-5 bg-gray-100 rounded-full overflow-hidden">
                <div className="absolute inset-y-0 left-0 border-r-2 border-r-dashed border-r-gray-400" style={{ left: `${(quiz.passScore / submitted.total) * 100}%` }} />
                <div
                  className={`h-full rounded-full ${isPassed ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 'bg-gradient-to-r from-red-500 to-rose-500'}`}
                  style={{ width: `${scorePercent}%` }}
                />
              </div>
            </div>

            <div className="p-5 bg-gray-50 rounded-xl mb-6 max-h-96 overflow-y-auto">
              <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500" />
                答题详情
              </h4>
              <div className="space-y-4">
                {quiz.questions.map((q, idx) => {
                  const userAns = answers[q.id];
                  const correctAns = q.correctAnswer;
                  let isCorrect = false;
                  if (q.type === 'multiple') {
                    const u = (userAns as string[]) || [];
                    const c = correctAns as string[];
                    isCorrect = u.length === c.length && u.every(x => c.includes(x));
                  } else if (q.type === 'text') {
                    const keywords = (correctAns as string).split(/[，,、\s]+/).filter(k => k.length > 0);
                    const match = keywords.filter(k => (userAns as string || '').includes(k)).length;
                    isCorrect = match >= Math.ceil(keywords.length * 0.6);
                  } else {
                    isCorrect = userAns === correctAns;
                  }
                  return (
                    <div key={q.id} className={`p-4 rounded-xl border-2 ${isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                      <div className="flex items-start gap-3 mb-3">
                        <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${isCorrect ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
                          {idx + 1}
                        </span>
                        <div className="flex-1">
                          <div className="font-medium text-gray-800 mb-1">{q.question}</div>
                          <div className="text-xs text-gray-500">
                            <span className={`badge mr-2 ${q.type === 'single' ? 'bg-blue-100 text-blue-700' : q.type === 'multiple' ? 'bg-purple-100 text-purple-700' : 'bg-amber-100 text-amber-700'}`}>
                              {q.type === 'single' ? '单选' : q.type === 'multiple' ? '多选' : '简答'}
                            </span>
                            分值：{q.score}分
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          {isCorrect ? <CheckCircle className="w-6 h-6 text-green-600" /> : <XCircle className="w-6 h-6 text-red-600" />}
                        </div>
                      </div>
                      <div className="ml-10 space-y-2 text-sm">
                        <div>
                          <span className="text-gray-500">您的答案：</span>
                          <span className={`font-medium ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                            {Array.isArray(userAns) ? userAns.join('、') : userAns || '（未作答）'}
                          </span>
                        </div>
                        {!isCorrect && (
                          <div>
                            <span className="text-gray-500">正确答案：</span>
                            <span className="font-medium text-green-700">
                              {Array.isArray(correctAns) ? correctAns.join('、') : correctAns}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3 flex-wrap">
              {!isPassed && (
                <button onClick={() => { setSubmitted(null); setStarted(false); setAnswers({}); setCurrentIdx(0); }} className="btn-danger flex-1 md:flex-none px-6 py-3">
                  重新参加测验
                </button>
              )}
              {isPassed && (
                <button onClick={() => navigate('/my-certificates')} className="btn-success flex-1 md:flex-none px-6 py-3 flex items-center justify-center gap-2">
                  <Award className="w-5 h-5" /> 查看结业证书
                </button>
              )}
              <button onClick={() => navigate('/my-enrollments')} className="btn-secondary flex-1 md:flex-none px-6 py-3">
                返回我的报名
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentQ = quiz.questions[currentIdx];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="card p-4 md:p-5 flex flex-wrap items-center justify-between gap-4 sticky top-20 z-20 shadow-lg">
        <div className="flex items-center gap-3">
          <div className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 ${timeWarning ? 'bg-red-100 text-red-700 animate-pulse' : 'bg-primary-100 text-primary-700'}`}>
            <Clock className="w-5 h-5" />
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
          <div className="hidden md:block">
            <span className="font-semibold text-gray-800">{quiz.title}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-600">
            已作答 <span className="font-bold text-primary-600">{answeredCount}</span> / {totalQuestions}
          </div>
          <button
            onClick={() => {
              if (confirm('确定要提交答卷吗？')) handleSubmit();
            }}
            className="btn-success flex items-center gap-2 px-5"
          >
            <Send className="w-4 h-4" /> 提交答卷
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-primary-50 to-indigo-50 p-5 md:p-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-800 text-lg">
              第 <span className="text-primary-600">{currentIdx + 1}</span> 题 / 共 {totalQuestions} 题
              <span className="ml-3 badge bg-primary-100 text-primary-700">{currentQ.score} 分</span>
              <span className={`ml-2 badge ${currentQ.type === 'single' ? 'bg-blue-100 text-blue-700' : currentQ.type === 'multiple' ? 'bg-purple-100 text-purple-700' : 'bg-amber-100 text-amber-700'}`}>
                {currentQ.type === 'single' ? '单选题' : currentQ.type === 'multiple' ? '多选题（少选/多选均不得分）' : '简答题'}
              </span>
            </h2>
          </div>

          <div className="flex gap-1.5 flex-wrap">
            {quiz.questions.map((q, idx) => {
              const answered = (() => {
                const v = answers[q.id];
                return Array.isArray(v) ? v.length > 0 : v && v.length > 0;
              })();
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIdx(idx)}
                  className={`w-9 h-9 rounded-lg font-bold text-sm transition-all ${
                    idx === currentIdx
                      ? 'bg-primary-600 text-white shadow-md'
                      : answered
                      ? 'bg-green-500 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6 md:p-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-6 leading-relaxed">{currentQ.question}</h3>

          {currentQ.type === 'text' ? (
            <textarea
              placeholder="请输入您的答案..."
              value={(answers[currentQ.id] as string) || ''}
              onChange={e => handleTextAnswer(currentQ.id, e.target.value)}
              className="input min-h-40 resize-y text-base p-4 leading-relaxed"
            />
          ) : (
            <div className="space-y-3">
              {(currentQ.options || []).map(opt => {
                const isSelected = currentQ.type === 'single'
                  ? answers[currentQ.id] === opt
                  : (answers[currentQ.id] as string[] || []).includes(opt);

                return (
                  <button
                    key={opt}
                    onClick={() => currentQ.type === 'single' ? handleSingleAnswer(currentQ.id, opt) : handleMultipleAnswer(currentQ.id, opt)}
                    className={`w-full text-left p-4 md:p-5 rounded-xl border-2 transition-all ${
                      isSelected
                        ? 'border-primary-500 bg-primary-50 shadow-md'
                        : 'border-gray-100 bg-white hover:border-primary-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-sm ${
                        isSelected
                          ? currentQ.type === 'single'
                            ? 'bg-primary-600 text-white'
                            : 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-500'
                      }`}>
                        {isSelected && (
                          currentQ.type === 'single' ? '✓' : <CheckCircle className="w-4 h-4" />
                        )}
                      </div>
                      <span className={`text-base leading-relaxed flex-1 ${isSelected ? 'text-primary-800 font-medium' : 'text-gray-700'}`}>{opt}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-5 md:p-6 border-t border-gray-100 flex items-center justify-between bg-gray-50">
          <button
            onClick={() => setCurrentIdx(i => Math.max(0, i - 1))}
            disabled={currentIdx === 0}
            className="btn-secondary flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" /> 上一题
          </button>
          {currentIdx < totalQuestions - 1 ? (
            <button
              onClick={() => setCurrentIdx(i => Math.min(totalQuestions - 1, i + 1))}
              className="btn-primary flex items-center gap-2"
            >
              下一题 <ChevronRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={() => {
                if (confirm(`已全部作答完毕，确定提交吗？\n\n已完成：${answeredCount}/${totalQuestions}`)) handleSubmit();
              }}
              className="btn-success flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> 提交答卷
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
