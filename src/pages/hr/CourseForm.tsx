import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { createCourse, getCourseById, updateCourse, createQuiz, getQuizByCourseId, updateQuiz } from '../../data/store';
import type { Course, TrainingMethod, SkillCategory, Chapter, Quiz, QuizQuestion } from '../../types';
import { CATEGORIES } from '../../utils/constants';
import { ArrowLeft, Plus, X, Save, Video, FileText, Clock, MapPin, AlertCircle, CheckCircle, Upload, Award, Trash2, GripVertical } from 'lucide-react';

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

export default function CourseForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = !!id;
  const existing = id ? getCourseById(id) : undefined;
  const existingQuiz = id ? getQuizByCourseId(id) : undefined;
  const videoInputRef = useRef<HTMLInputElement>(null);
  const materialInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    method: 'online' as TrainingMethod,
    category: '技术开发' as SkillCategory,
    startDate: '',
    endDate: '',
    enrollmentDeadline: '',
    maxParticipants: 30,
    needApproval: false,
    instructor: '',
    location: '',
    liveUrl: '',
    coverImage: '',
    hours: 8,
    signInCode: '',
    tags: [] as string[],
    chapters: [] as Chapter[],
  });

  const [quiz, setQuiz] = useState({
    title: '',
    passScore: 60,
    durationMinutes: 30,
    questions: [] as QuizQuestion[],
  });

  const [activeTab, setActiveTab] = useState<'basic' | 'quiz'>('basic');
  const [tagInput, setTagInput] = useState('');
  const [newChapter, setNewChapter] = useState({ title: '', duration: 60, videoUrl: '', materials: [] as { name: string; type: string; url: string }[] });
  const [materialInput, setMaterialInput] = useState({ name: '', type: 'pdf', url: '#' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingMaterial, setUploadingMaterial] = useState(false);

  const [editingQuestion, setEditingQuestion] = useState<Partial<QuizQuestion>>({
    type: 'single',
    question: '',
    options: ['', '', '', ''],
    correctAnswer: '',
    score: 10,
  });
  const [showQuestionForm, setShowQuestionForm] = useState(false);

  useEffect(() => {
    if (existing) {
      setForm({
        title: existing.title,
        description: existing.description,
        method: existing.method,
        category: existing.category,
        startDate: existing.startDate,
        endDate: existing.endDate,
        enrollmentDeadline: existing.enrollmentDeadline,
        maxParticipants: existing.maxParticipants,
        needApproval: existing.needApproval,
        instructor: existing.instructor,
        location: existing.location || '',
        liveUrl: existing.liveUrl || '',
        coverImage: existing.coverImage,
        hours: existing.hours,
        signInCode: existing.signInCode || '',
        tags: [...existing.tags],
        chapters: existing.chapters.map(c => ({ ...c, materials: c.materials ? [...c.materials] : [] })),
      });
    }
    if (existingQuiz) {
      setQuiz({
        title: existingQuiz.title,
        passScore: existingQuiz.passScore,
        durationMinutes: existingQuiz.durationMinutes,
        questions: existingQuiz.questions.map(q => ({ ...q, options: q.options ? [...q.options] : undefined })),
      });
    }
  }, [id]);

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 50 * 1024 * 1024) {
      alert('视频文件不能超过50MB');
      return;
    }

    setUploadingVideo(true);
    try {
      const base64 = await fileToBase64(file);
      setNewChapter(nc => ({ ...nc, videoUrl: base64 }));
    } catch (err) {
      alert('视频上传失败');
    } finally {
      setUploadingVideo(false);
    }
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handleMaterialUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 10 * 1024 * 1024) {
      alert('课件文件不能超过10MB');
      return;
    }

    setUploadingMaterial(true);
    try {
      const base64 = await fileToBase64(file);
      const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf';
      setMaterialInput(mi => ({
        ...mi,
        name: file.name.replace(/\.[^/.]+$/, ''),
        type: ext,
        url: base64,
      }));
    } catch (err) {
      alert('课件上传失败');
    } finally {
      setUploadingMaterial(false);
    }
    if (materialInputRef.current) materialInputRef.current.value = '';
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = '请输入课程名称';
    if (!form.description.trim()) e.description = '请输入课程描述';
    if (!form.startDate) e.startDate = '请选择开始日期';
    if (!form.endDate) e.endDate = '请选择结束日期';
    if (form.startDate && form.endDate && form.startDate > form.endDate) e.endDate = '结束日期需晚于开始日期';
    if (!form.enrollmentDeadline) e.enrollmentDeadline = '请选择报名截止日期';
    if (form.enrollmentDeadline && form.startDate && form.enrollmentDeadline > form.startDate) e.enrollmentDeadline = '报名截止日期需早于开始日期';
    if (form.maxParticipants <= 0) e.maxParticipants = '人数上限需大于0';
    if (!form.instructor.trim()) e.instructor = '请输入讲师名称';
    if (form.hours <= 0) e.hours = '学时需大于0';
    if (form.method === 'offline' && !form.location.trim()) e.location = '线下课程需填写培训地点';
    if (form.method === 'live' && !form.liveUrl.trim()) e.liveUrl = '直播课程需填写直播链接';
    
    if (quiz.questions.length > 0) {
      if (quiz.passScore <= 0 || quiz.passScore > 100) e.passScore = '及格线需在1-100之间';
      if (quiz.durationMinutes <= 0) e.durationMinutes = '测验时长需大于0';
      const totalScore = quiz.questions.reduce((sum, q) => sum + q.score, 0);
      if (quiz.passScore > totalScore) e.passScore = `及格线不能超过总分${totalScore}`;
    }
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    if (!form.coverImage) {
      const prompts: Record<SkillCategory, string> = {
        '技术开发': 'tech%20programming%20developer%20modern%20blue',
        '管理能力': 'business%20leadership%20management%20professional',
        '软技能': 'communication%20teamwork%20soft%20skills%20office',
        '行业知识': 'industry%20knowledge%20business%20professional',
        '安全合规': 'cyber%20security%20compliance%20protection%20shield',
        '产品设计': 'product%20design%20ux%20creative%20workshop',
      };
      form.coverImage = `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${prompts[form.category]}%20training%20course%20cover&image_size=landscape_16_9`;
    }
    if (!form.signInCode) {
      form.signInCode = `SIGN${Math.random().toString(36).substring(2, 6).toUpperCase()}${new Date().getFullYear().toString().slice(-2)}`;
    }

    const METHOD_LABEL_FOR: Record<TrainingMethod, string> = { online: '线上', offline: '线下', live: '直播' };
    const courseData = {
      ...form,
      tags: form.tags.length > 0 ? form.tags : [form.category, METHOD_LABEL_FOR[form.method]],
    };

    let courseId: string;
    if (isEdit && id) {
      updateCourse(id, courseData);
      courseId = id;
      setToast({ type: 'success', message: '✅ 课程更新成功！' });
    } else {
      const created = createCourse(courseData);
      courseId = created.id;
      setToast({ type: 'success', message: '✅ 课程创建成功！' });
    }

    if (quiz.questions.length > 0) {
      const totalScore = quiz.questions.reduce((sum, q) => sum + q.score, 0);
      const quizData: Omit<Quiz, 'id'> = {
        courseId,
        title: quiz.title || `${form.title} - 结业测验`,
        passScore: quiz.passScore,
        totalScore,
        durationMinutes: quiz.durationMinutes,
        questions: quiz.questions,
      };

      if (existingQuiz) {
        updateQuiz(existingQuiz.id, quizData);
      } else {
        createQuiz(quizData);
      }
    }

    setTimeout(() => {
      navigate('/hr/courses');
    }, 1500);
  };

  const addTag = () => {
    if (tagInput.trim() && !form.tags.includes(tagInput.trim())) {
      setForm(f => ({ ...f, tags: [...f.tags, tagInput.trim()] }));
      setTagInput('');
    }
  };

  const addChapter = () => {
    if (newChapter.title.trim()) {
      const order = form.chapters.length + 1;
      setForm(f => ({
        ...f,
        chapters: [...f.chapters, { ...newChapter, id: `ch-tmp-${Date.now()}`, order: order, title: newChapter.title.trim() }],
      }));
      setNewChapter({ title: '', duration: 60, videoUrl: '', materials: [] });
    }
  };

  const addMaterialToChapter = () => {
    if (materialInput.name.trim()) {
      setNewChapter(nc => ({
        ...nc,
        materials: [...nc.materials, { ...materialInput, name: materialInput.name.trim() }],
      }));
      setMaterialInput({ name: '', type: 'pdf', url: '#' });
    }
  };

  const addQuestion = () => {
    if (!editingQuestion.question?.trim()) {
      alert('请输入题目内容');
      return;
    }
    if (editingQuestion.type !== 'text' && editingQuestion.options?.every(o => !o.trim())) {
      alert('请至少填写一个选项');
      return;
    }
    if (!editingQuestion.correctAnswer || (Array.isArray(editingQuestion.correctAnswer) && editingQuestion.correctAnswer.length === 0)) {
      alert('请设置正确答案');
      return;
    }

    const validOptions = editingQuestion.type === 'text' ? undefined : editingQuestion.options?.filter(o => o.trim());
    
    const question: QuizQuestion = {
      id: `q-${Date.now()}`,
      type: editingQuestion.type as 'single' | 'multiple' | 'text',
      question: editingQuestion.question.trim(),
      options: validOptions,
      correctAnswer: editingQuestion.correctAnswer,
      score: editingQuestion.score || 10,
    };

    setQuiz(q => ({ ...q, questions: [...q.questions, question] }));
    setEditingQuestion({ type: 'single', question: '', options: ['', '', '', ''], correctAnswer: '', score: 10 });
    setShowQuestionForm(false);
  };

  const removeQuestion = (index: number) => {
    setQuiz(q => ({ ...q, questions: q.questions.filter((_, i) => i !== index) }));
  };

  const METHOD_LABEL_FOR: Record<TrainingMethod, string> = { online: '线上', offline: '线下', live: '直播' };
  const totalQuizScore = quiz.questions.reduce((sum, q) => sum + q.score, 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      {toast && (
        <div className="fixed top-20 right-4 z-50 px-5 py-3 rounded-xl shadow-lg animate-slide-up bg-green-500 text-white flex items-center gap-2">
          <CheckCircle className="w-5 h-5" />
          {toast.message}
        </div>
      )}

      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">{isEdit ? '编辑课程' : '创建新课程'}</h2>
          <p className="text-gray-500 mt-1">填写课程详细信息，带 * 为必填项</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('basic')}
          className={`px-6 py-3 font-medium transition-colors ${activeTab === 'basic' ? 'border-b-2 border-primary-600 text-primary-600' : 'text-gray-500 hover:text-gray-700'}`}
        >
          📚 基本信息与章节
        </button>
        <button
          onClick={() => setActiveTab('quiz')}
          className={`px-6 py-3 font-medium transition-colors flex items-center gap-2 ${activeTab === 'quiz' ? 'border-b-2 border-primary-600 text-primary-600' : 'text-gray-500 hover:text-gray-700'}`}
        >
          <Award className="w-4 h-4" />
          结业测验配置
          {quiz.questions.length > 0 && (
            <span className="px-2 py-0.5 bg-primary-100 text-primary-700 rounded-full text-xs">{quiz.questions.length}题</span>
          )}
        </button>
      </div>

      {activeTab === 'basic' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
                <span className="w-7 h-7 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 text-sm font-bold">1</span>
                基本信息
              </h3>
              <div className="space-y-5">
                <div>
                  <label className="label">课程名称 <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    placeholder="如：React高级开发实战"
                    className={`input ${errors.title ? 'border-red-300 focus:ring-red-200' : ''}`}
                  />
                  {errors.title && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.title}</p>}
                </div>

                <div>
                  <label className="label">课程描述 <span className="text-red-500">*</span></label>
                  <textarea
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    rows={4}
                    placeholder="详细描述课程内容、学习目标、适合人群等..."
                    className={`input resize-y ${errors.description ? 'border-red-300 focus:ring-red-200' : ''}`}
                  />
                  {errors.description && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.description}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">培训方式 <span className="text-red-500">*</span></label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['online', 'offline', 'live'] as TrainingMethod[]).map(m => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setForm(f => ({ ...f, method: m }))}
                          className={`p-3 rounded-xl border-2 transition-all text-center ${form.method === m ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-100 hover:border-gray-200'}`}
                        >
                          <div className="text-2xl mb-1">
                            {m === 'online' ? '💻' : m === 'offline' ? '🏢' : '📹'}
                          </div>
                          <div className="text-xs font-medium">{METHOD_LABEL_FOR[m]}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="label">技能方向 <span className="text-red-500">*</span></label>
                    <select
                      value={form.category}
                      onChange={e => setForm(f => ({ ...f, category: e.target.value as SkillCategory }))}
                      className="input"
                    >
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                {form.method === 'offline' && (
                  <div>
                    <label className="label flex items-center gap-1">
                      <MapPin className="w-4 h-4" /> 培训地点 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.location}
                      onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                      placeholder="如：总部3楼培训室A"
                      className={`input ${errors.location ? 'border-red-300' : ''}`}
                    />
                    {errors.location && <p className="mt-1 text-xs text-red-500">{errors.location}</p>}
                  </div>
                )}

                {form.method === 'live' && (
                  <div>
                    <label className="label flex items-center gap-1">
                      <Video className="w-4 h-4" /> 直播链接 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.liveUrl}
                      onChange={e => setForm(f => ({ ...f, liveUrl: e.target.value }))}
                      placeholder="https://..."
                      className={`input ${errors.liveUrl ? 'border-red-300' : ''}`}
                    />
                    {errors.liveUrl && <p className="mt-1 text-xs text-red-500">{errors.liveUrl}</p>}
                  </div>
                )}

                <div>
                  <label className="label">讲师 <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={form.instructor}
                    onChange={e => setForm(f => ({ ...f, instructor: e.target.value }))}
                    className={`input ${errors.instructor ? 'border-red-300' : ''}`}
                  />
                  {errors.instructor && <p className="mt-1 text-xs text-red-500">{errors.instructor}</p>}
                </div>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
                <span className="w-7 h-7 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 text-sm font-bold">2</span>
                时间安排
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">报名截止 <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    value={form.enrollmentDeadline}
                    onChange={e => setForm(f => ({ ...f, enrollmentDeadline: e.target.value }))}
                    className={`input ${errors.enrollmentDeadline ? 'border-red-300' : ''}`}
                  />
                  {errors.enrollmentDeadline && <p className="mt-1 text-xs text-red-500">{errors.enrollmentDeadline}</p>}
                </div>
                <div>
                  <label className="label">开始日期 <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                    className={`input ${errors.startDate ? 'border-red-300' : ''}`}
                  />
                  {errors.startDate && <p className="mt-1 text-xs text-red-500">{errors.startDate}</p>}
                </div>
                <div>
                  <label className="label">结束日期 <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                    className={`input ${errors.endDate ? 'border-red-300' : ''}`}
                  />
                  {errors.endDate && <p className="mt-1 text-xs text-red-500">{errors.endDate}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
                <div>
                  <label className="label flex items-center gap-1"><Clock className="w-4 h-4" /> 总学时</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      value={form.hours}
                      onChange={e => setForm(f => ({ ...f, hours: parseInt(e.target.value) || 0 }))}
                      className={`input flex-1 ${errors.hours ? 'border-red-300' : ''}`}
                    />
                    <span className="text-gray-500">小时</span>
                  </div>
                </div>
                <div>
                  <label className="label flex items-center gap-1"><MapPin className="w-4 h-4" /> 签到码（线下课程）</label>
                  <input
                    type="text"
                    value={form.signInCode}
                    onChange={e => setForm(f => ({ ...f, signInCode: e.target.value.toUpperCase() }))}
                    placeholder="留空将自动生成"
                    className="input"
                  />
                </div>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
                <span className="w-7 h-7 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 text-sm font-bold">3</span>
                课程章节
              </h3>

              <div className="mb-6 p-4 bg-gray-50 rounded-xl space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">章节标题</label>
                    <input
                      type="text"
                      value={newChapter.title}
                      onChange={e => setNewChapter(nc => ({ ...nc, title: e.target.value }))}
                      placeholder="输入章节名称"
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">时长（分钟）</label>
                    <input
                      type="number"
                      min={1}
                      value={newChapter.duration}
                      onChange={e => setNewChapter(nc => ({ ...nc, duration: parseInt(e.target.value) || 0 }))}
                      className="input"
                    />
                  </div>
                </div>

                {form.method === 'online' && (
                  <>
                    <div>
                      <label className="label flex items-center gap-1"><Video className="w-4 h-4" /> 章节视频</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newChapter.videoUrl && !newChapter.videoUrl.startsWith('data:') ? newChapter.videoUrl : ''}
                          onChange={e => setNewChapter(nc => ({ ...nc, videoUrl: e.target.value || '' }))}
                          placeholder="或选择本地视频文件..."
                          className="input flex-1"
                        />
                        <input
                          ref={videoInputRef}
                          type="file"
                          accept="video/*"
                          onChange={handleVideoUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => videoInputRef.current?.click()}
                          disabled={uploadingVideo}
                          className="btn-secondary flex items-center gap-2"
                        >
                          <Upload className="w-4 h-4" />
                          {uploadingVideo ? '上传中...' : '上传视频'}
                        </button>
                      </div>
                      {newChapter.videoUrl && newChapter.videoUrl.startsWith('data:') && (
                        <p className="mt-1 text-xs text-green-600">✅ 视频文件已上传（Base64存储）</p>
                      )}
                    </div>

                    <div className="p-4 bg-white rounded-lg border border-gray-100">
                      <label className="label flex items-center gap-1"><FileText className="w-4 h-4" /> 学习资料</label>
                      <div className="grid grid-cols-12 gap-3 mb-3">
                        <input
                          ref={materialInputRef}
                          type="file"
                          accept=".pdf,.zip,.doc,.docx,.ppt,.pptx"
                          onChange={handleMaterialUpload}
                          className="hidden"
                        />
                        <input type="text" placeholder="资料名称" value={materialInput.name} onChange={e => setMaterialInput(m => ({ ...m, name: e.target.value }))} className="input col-span-4" />
                        <select value={materialInput.type} onChange={e => setMaterialInput(m => ({ ...m, type: e.target.value }))} className="input col-span-2">
                          <option value="pdf">PDF</option>
                          <option value="zip">ZIP</option>
                          <option value="doc">DOC</option>
                          <option value="ppt">PPT</option>
                        </select>
                        <button type="button" onClick={() => materialInputRef.current?.click()} disabled={uploadingMaterial} className="btn-secondary col-span-2">
                          {uploadingMaterial ? '上传中...' : '上传文件'}
                        </button>
                        <button onClick={addMaterialToChapter} className="btn-secondary col-span-4">+ 添加到章节</button>
                      </div>
                      {materialInput.url && materialInput.url.startsWith('data:') && (
                        <p className="mb-2 text-xs text-green-600">✅ 课件文件已上传（Base64存储）</p>
                      )}
                      {newChapter.materials.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {newChapter.materials.map((m, i) => (
                            <span key={i} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs flex items-center gap-2">
                              📄 {m.name}.{m.type} {m.url.startsWith('data:') ? '(本地)' : ''}
                              <button onClick={() => setNewChapter(nc => ({ ...nc, materials: nc.materials.filter((_, j) => j !== i) }))} className="hover:text-red-600">
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                <button onClick={addChapter} className="btn-success w-full md:w-auto flex items-center justify-center gap-2">
                  <Plus className="w-4 h-4" /> 添加到章节列表
                </button>
              </div>

              <div className="space-y-3">
                {form.chapters.length === 0 ? (
                  <div className="p-10 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
                    <div className="text-4xl mb-2">📖</div>
                    <p>还没有添加章节，使用上方表单添加课程章节</p>
                  </div>
                ) : (
                  form.chapters.sort((a, b) => a.order - b.order).map((ch, idx) => (
                    <div key={ch.id} className="p-4 bg-gray-50 rounded-xl flex items-start gap-4">
                      <div className="w-9 h-9 rounded-lg bg-primary-100 text-primary-700 flex items-center justify-center font-bold flex-shrink-0">
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <h4 className="font-semibold text-gray-800">{ch.title}</h4>
                          <div className="flex items-center gap-3">
                            {ch.videoUrl && <span className="text-xs text-green-600">🎬 有视频</span>}
                            <span className="text-xs text-gray-500">⏱️ {ch.duration} 分钟</span>
                          </div>
                        </div>
                        {ch.materials && ch.materials.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {ch.materials.map((m, i) => (
                              <span key={i} className="px-2 py-0.5 bg-white text-xs text-gray-600 rounded-md">
                                📄 {m.name}.{m.type} {m.url.startsWith('data:') ? '(本地)' : ''}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => setForm(f => ({
                          ...f,
                          chapters: f.chapters.filter(c => c.id !== ch.id).map((c, i) => ({ ...c, order: i + 1 })),
                        }))}
                        className="p-2 hover:bg-red-100 text-red-500 rounded-lg flex-shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="card p-6 sticky top-20">
              <h3 className="font-bold text-gray-800 mb-5">设置与预览</h3>

              <div className="space-y-5">
                <div>
                  <label className="label">人数上限 <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    min={1}
                    value={form.maxParticipants}
                    onChange={e => setForm(f => ({ ...f, maxParticipants: parseInt(e.target.value) || 0 }))}
                    className={`input ${errors.maxParticipants ? 'border-red-300' : ''}`}
                  />
                  {errors.maxParticipants && <p className="mt-1 text-xs text-red-500">{errors.maxParticipants}</p>}
                </div>

                <div>
                  <label className="label">主管审批</label>
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div>
                      <div className="font-medium text-gray-800 text-sm">开启主管审批</div>
                      <div className="text-xs text-gray-500">员工报名需主管审核</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForm(f => ({ ...f, needApproval: !f.needApproval }))}
                      className={`w-14 h-8 rounded-full transition-all relative ${form.needApproval ? 'bg-primary-600' : 'bg-gray-300'}`}
                    >
                      <div className={`w-6 h-6 bg-white rounded-full shadow-md absolute top-1 transition-all ${form.needApproval ? 'left-7' : 'left-1'}`} />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="label">课程标签</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())}
                      placeholder="输入标签回车添加"
                      className="input flex-1"
                    />
                    <button onClick={addTag} className="btn-secondary"><Plus className="w-4 h-4" /></button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {form.tags.map((t, i) => (
                      <span key={i} className="badge bg-primary-100 text-primary-700 flex items-center gap-1 px-3 py-1">
                        {t}
                        <button onClick={() => setForm(f => ({ ...f, tags: f.tags.filter((_, j) => j !== i) }))} className="hover:text-red-600">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="label">封面图 URL</label>
                  <input
                    type="text"
                    value={form.coverImage}
                    onChange={e => setForm(f => ({ ...f, coverImage: e.target.value }))}
                    placeholder="留空将自动生成"
                    className="input"
                  />
                  {form.coverImage && (
                    <div className="mt-3 aspect-video rounded-xl overflow-hidden border border-gray-200">
                      <img src={form.coverImage} alt="" className="w-full h-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} />
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-gray-100 flex gap-3">
                <button onClick={() => navigate(-1)} className="flex-1 btn-secondary py-3">取消</button>
                <button onClick={handleSubmit} className="flex-1 btn-primary py-3 flex items-center justify-center gap-2">
                  <Save className="w-4 h-4" />
                  {isEdit ? '保存修改' : '创建课程'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Award className="w-5 h-5 text-primary-600" />
                结业测验配置
              </h3>
              {quiz.questions.length > 0 && (
                <div className="text-sm text-gray-500">
                  总分：<span className="font-bold text-primary-600">{totalQuizScore}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div>
                <label className="label">测验标题</label>
                <input
                  type="text"
                  value={quiz.title}
                  onChange={e => setQuiz(q => ({ ...q, title: e.target.value }))}
                  placeholder="留空将自动生成"
                  className="input"
                />
              </div>
              <div>
                <label className="label">及格线（分数）<span className="text-red-500">*</span></label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={quiz.passScore}
                  onChange={e => setQuiz(q => ({ ...q, passScore: parseInt(e.target.value) || 60 }))}
                  className={`input ${errors.passScore ? 'border-red-300' : ''}`}
                />
                {errors.passScore && <p className="mt-1 text-xs text-red-500">{errors.passScore}</p>}
              </div>
              <div>
                <label className="label">考试时长（分钟）<span className="text-red-500">*</span></label>
                <input
                  type="number"
                  min={1}
                  value={quiz.durationMinutes}
                  onChange={e => setQuiz(q => ({ ...q, durationMinutes: parseInt(e.target.value) || 30 }))}
                  className={`input ${errors.durationMinutes ? 'border-red-300' : ''}`}
                />
              </div>
            </div>

            {!showQuestionForm ? (
              <button
                onClick={() => {
                  setEditingQuestion({ type: 'single', question: '', options: ['', '', '', ''], correctAnswer: '', score: 10 });
                  setShowQuestionForm(true);
                }}
                className="w-full p-6 border-2 border-dashed border-gray-200 rounded-xl text-gray-500 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                添加测验题目
              </button>
            ) : (
              <div className="p-6 bg-gradient-to-br from-primary-50 to-indigo-50 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-gray-800">新增题目</h4>
                  <button onClick={() => setShowQuestionForm(false)} className="p-1 hover:bg-white/50 rounded">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">题目类型</label>
                    <select
                      value={editingQuestion.type}
                      onChange={e => {
                        const type = e.target.value as 'single' | 'multiple' | 'text';
                        setEditingQuestion(eq => ({
                          ...eq,
                          type,
                          correctAnswer: type === 'multiple' ? [] : '',
                          options: type === 'text' ? undefined : eq.options || ['', '', '', ''],
                        }));
                      }}
                      className="input"
                    >
                      <option value="single">单选题</option>
                      <option value="multiple">多选题</option>
                      <option value="text">简答题</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">分值</label>
                    <input
                      type="number"
                      min={1}
                      value={editingQuestion.score}
                      onChange={e => setEditingQuestion(eq => ({ ...eq, score: parseInt(e.target.value) || 10 }))}
                      className="input"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">题目内容</label>
                  <textarea
                    value={editingQuestion.question}
                    onChange={e => setEditingQuestion(eq => ({ ...eq, question: e.target.value }))}
                    rows={2}
                    placeholder="请输入题目内容..."
                    className="input resize-y"
                  />
                </div>

                {editingQuestion.type !== 'text' && (
                  <div>
                    <label className="label">选项（留空的选项将被忽略）</label>
                    <div className="space-y-2">
                      {editingQuestion.options?.map((opt, i) => (
                        <div key={i} className="flex items-center gap-2">
                          {editingQuestion.type === 'single' ? (
                            <input
                              type="radio"
                              name="correct"
                              checked={editingQuestion.correctAnswer === opt && opt !== ''}
                              onChange={() => opt && setEditingQuestion(eq => ({ ...eq, correctAnswer: opt }))}
                              className="w-4 h-4"
                            />
                          ) : (
                            <input
                              type="checkbox"
                              checked={Array.isArray(editingQuestion.correctAnswer) && editingQuestion.correctAnswer.includes(opt) && opt !== ''}
                              onChange={() => {
                                if (!opt) return;
                                const current = Array.isArray(editingQuestion.correctAnswer) ? [...editingQuestion.correctAnswer] : [];
                                if (current.includes(opt)) {
                                  setEditingQuestion(eq => ({ ...eq, correctAnswer: current.filter(c => c !== opt) }));
                                } else {
                                  setEditingQuestion(eq => ({ ...eq, correctAnswer: [...current, opt] }));
                                }
                              }}
                              className="w-4 h-4"
                            />
                          )}
                          <span className="w-6 text-gray-500 font-mono">{String.fromCharCode(65 + i)}.</span>
                          <input
                            type="text"
                            value={opt}
                            onChange={e => {
                              const newOptions = [...(editingQuestion.options || [])];
                              newOptions[i] = e.target.value;
                              setEditingQuestion(eq => ({ ...eq, options: newOptions }));
                            }}
                            placeholder={`选项 ${String.fromCharCode(65 + i)}`}
                            className="input flex-1"
                          />
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-gray-500">
                      💡 {editingQuestion.type === 'single' ? '点击左侧单选按钮设置正确答案' : '勾选左侧复选框设置所有正确答案'}
                    </p>
                  </div>
                )}

                {editingQuestion.type === 'text' && (
                  <div>
                    <label className="label">参考答案（用于自动评分）</label>
                    <textarea
                      value={typeof editingQuestion.correctAnswer === 'string' ? editingQuestion.correctAnswer : ''}
                      onChange={e => setEditingQuestion(eq => ({ ...eq, correctAnswer: e.target.value }))}
                      rows={2}
                      placeholder="输入参考答案，系统将按关键词匹配度给分..."
                      className="input resize-y"
                    />
                    <p className="mt-1 text-xs text-gray-500">💡 多个关键词用逗号分隔，如："HTML,CSS,JavaScript"</p>
                  </div>
                )}

                <button
                  onClick={addQuestion}
                  className="btn-success w-full md:w-auto flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  确认添加本题
                </button>
              </div>
            )}

            {quiz.questions.length > 0 && (
              <div className="mt-6 space-y-3">
                <h4 className="font-semibold text-gray-700">已添加的题目 ({quiz.questions.length})</h4>
                {quiz.questions.map((q, idx) => (
                  <div key={q.id} className="p-4 bg-white border border-gray-100 rounded-xl">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-primary-100 text-primary-700 rounded-lg flex items-center justify-center font-bold flex-shrink-0">
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                            {q.type === 'single' ? '单选' : q.type === 'multiple' ? '多选' : '简答'}
                          </span>
                          <span className="text-xs text-primary-600 font-medium">{q.score}分</span>
                        </div>
                        <p className="text-gray-800 font-medium">{q.question}</p>
                        {q.options && (
                          <div className="mt-2 space-y-1">
                            {q.options.map((opt, i) => {
                              const isCorrect = q.type === 'single' ? q.correctAnswer === opt : Array.isArray(q.correctAnswer) && q.correctAnswer.includes(opt);
                              return (
                                <div key={i} className={`text-sm ${isCorrect ? 'text-green-600 font-medium' : 'text-gray-500'}`}>
                                  {String.fromCharCode(65 + i)}. {opt} {isCorrect && '✓'}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => removeQuestion(idx)}
                        className="p-2 hover:bg-red-50 text-red-500 rounded-lg flex-shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {quiz.questions.length > 0 && (
              <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-amber-800">测验配置完成</div>
                    <div className="text-sm text-amber-700 mt-1">
                      共 {quiz.questions.length} 题，总分 {totalQuizScore} 分，及格线 {quiz.passScore} 分
                    </div>
                  </div>
                  <button
                    onClick={handleSubmit}
                    className="btn-primary py-2 px-6"
                  >
                    保存课程和测验
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
