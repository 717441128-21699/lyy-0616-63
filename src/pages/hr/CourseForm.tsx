import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { createCourse, getCourseById, updateCourse } from '../../data/store';
import type { Course, TrainingMethod, SkillCategory, Chapter } from '../../types';
import { CATEGORIES } from '../../utils/constants';
import { ArrowLeft, Plus, X, Save, Video, FileText, Clock, MapPin, AlertCircle, CheckCircle } from 'lucide-react';

export default function CourseForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = !!id;
  const existing = id ? getCourseById(id) : undefined;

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

  const [tagInput, setTagInput] = useState('');
  const [newChapter, setNewChapter] = useState({ title: '', duration: 60, videoUrl: '', materials: [] as { name: string; type: string; url: string }[] });
  const [materialInput, setMaterialInput] = useState({ name: '', type: 'pdf', url: '#' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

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
  }, [id]);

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

    const courseData = {
      ...form,
      tags: form.tags.length > 0 ? form.tags : [form.category, METHOD_LABEL_FOR[form.method]],
    };

    if (isEdit && id) {
      updateCourse(id, courseData);
      setToast({ type: 'success', message: '✅ 课程更新成功！' });
    } else {
      createCourse(courseData);
      setToast({ type: 'success', message: '✅ 课程创建成功！' });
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

  const METHOD_LABEL_FOR: Record<TrainingMethod, string> = { online: '线上', offline: '线下', live: '直播' };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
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
                    <label className="label flex items-center gap-1"><Video className="w-4 h-4" /> 视频链接</label>
                    <input
                      type="text"
                      value={newChapter.videoUrl}
                      onChange={e => setNewChapter(nc => ({ ...nc, videoUrl: e.target.value || '#' }))}
                      placeholder="https://..."
                      className="input"
                    />
                  </div>

                  <div className="p-4 bg-white rounded-lg border border-gray-100">
                    <label className="label flex items-center gap-1"><FileText className="w-4 h-4" /> 学习资料</label>
                    <div className="grid grid-cols-3 gap-3 mb-3">
                      <input type="text" placeholder="资料名称" value={materialInput.name} onChange={e => setMaterialInput(m => ({ ...m, name: e.target.value }))} className="input col-span-1" />
                      <select value={materialInput.type} onChange={e => setMaterialInput(m => ({ ...m, type: e.target.value }))} className="input">
                        <option value="pdf">PDF</option>
                        <option value="zip">ZIP</option>
                        <option value="doc">DOC</option>
                        <option value="ppt">PPT</option>
                      </select>
                      <button onClick={addMaterialToChapter} className="btn-secondary">+ 添加</button>
                    </div>
                    {newChapter.materials.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {newChapter.materials.map((m, i) => (
                          <span key={i} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs flex items-center gap-2">
                            📄 {m.name}.{m.type}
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
                        <span className="text-xs text-gray-500">⏱️ {ch.duration} 分钟</span>
                      </div>
                      {ch.materials && ch.materials.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {ch.materials.map((m, i) => (
                            <span key={i} className="px-2 py-0.5 bg-white text-xs text-gray-600 rounded-md">
                              📄 {m.name}.{m.type}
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
    </div>
  );
}
