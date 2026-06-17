import { useState } from 'react';
import { getCurrentUser, getCertificatesByUser, getCourseById } from '../../data/store';
import { formatDateTime } from '../../utils/constants';
import { Award, Download, Search, Calendar, BookOpen, Star } from 'lucide-react';

export default function MyCertificates() {
  const user = getCurrentUser()!;
  const certs = getCertificatesByUser(user.id);
  const [search, setSearch] = useState('');
  const [previewCert, setPreviewCert] = useState<string | null>(null);

  const filtered = certs.filter(c => {
    const course = getCourseById(c.courseId);
    if (!course) return false;
    if (search && !course.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const generateSVG = (certId: string) => {
    const cert = certs.find(c => c.id === certId);
    if (!cert) return '';
    const course = getCourseById(cert.courseId);
    if (!course) return '';

    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0f9ff"/>
      <stop offset="100%" stop-color="#e0e7ff"/>
    </linearGradient>
    <linearGradient id="border" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3b82f6"/>
      <stop offset="100%" stop-color="#8b5cf6"/>
    </linearGradient>
  </defs>
  <rect width="800" height="560" fill="url(#bg)"/>
  <rect x="20" y="20" width="760" height="520" fill="none" stroke="url(#border)" stroke-width="4" rx="12"/>
  <rect x="32" y="32" width="736" height="496" fill="none" stroke="url(#border)" stroke-width="1" rx="8"/>
  <circle cx="400" cy="85" r="38" fill="#3b82f6"/>
  <text x="400" y="95" text-anchor="middle" fill="white" font-size="32" font-weight="bold">🎓</text>
  <text x="400" y="170" text-anchor="middle" font-size="44" font-weight="bold" fill="#1e3a8a">结业证书</text>
  <text x="400" y="205" text-anchor="middle" font-size="16" fill="#64748b" letter-spacing="8">CERTIFICATE OF COMPLETION</text>
  <text x="400" y="270" text-anchor="middle" font-size="18" fill="#475569">兹证明</text>
  <text x="400" y="320" text-anchor="middle" font-size="36" font-weight="bold" fill="#1e293b">${user.name}</text>
  <text x="400" y="355" text-anchor="middle" font-size="16" fill="#64748b">(${user.department} · ${user.position})</text>
  <text x="400" y="400" text-anchor="middle" font-size="18" fill="#475569">已成功完成培训课程</text>
  <text x="400" y="440" text-anchor="middle" font-size="26" font-weight="bold" fill="#3b82f6">${course.title}</text>
  <g>
    <rect x="200" y="470" width="400" height="2" fill="url(#border)"/>
  </g>
  <text x="280" y="510" text-anchor="middle" font-size="13" fill="#64748b">结业成绩：${cert.score}分</text>
  <text x="400" y="510" text-anchor="middle" font-size="13" fill="#64748b">累计学时：${cert.hours}h</text>
  <text x="520" y="510" text-anchor="middle" font-size="13" fill="#64748b">证书编号：${cert.certificateNo}</text>
  <text x="400" y="540" text-anchor="middle" font-size="12" fill="#94a3b8">颁发日期：${formatDateTime(cert.issuedAt).split(' ')[0]} · 企业培训管理系统</text>
</svg>`;
    return svg;
  };

  const downloadCert = (certId: string) => {
    const svg = generateSVG(certId);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const cert = certs.find(c => c.id === certId);
    a.download = `结业证书-${cert?.certificateNo}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="card p-6 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border-amber-100">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
              <Award className="w-9 h-9 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">我的电子证书</h2>
              <p className="text-gray-500 mt-1">已获得 <span className="text-amber-600 font-bold">{certs.length}</span> 张结业证书</p>
            </div>
          </div>
          <div className="relative">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="搜索证书..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input pl-12 w-56"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="text-7xl mb-4">🏆</div>
          <h3 className="text-xl font-bold text-gray-700 mb-2">
            {certs.length === 0 ? '暂无证书' : '没有匹配的证书'}
          </h3>
          <p className="text-gray-500 mb-6">
            {certs.length === 0 ? '完成课程学习并通过结业测验即可获得电子证书' : '请尝试其他搜索关键词'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map(cert => {
            const course = getCourseById(cert.courseId);
            if (!course) return null;
            return (
              <div key={cert.id} className="card overflow-hidden group hover:shadow-xl transition-all duration-300">
                <div className="relative bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 p-1">
                  <div className="bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-50 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                        <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                        <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                      </div>
                      <span className="px-3 py-1 bg-white/80 rounded-full text-xs font-semibold text-primary-700">
                        {cert.certificateNo}
                      </span>
                    </div>

                    <div className="text-center py-6">
                      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-indigo-600 text-white mb-4 shadow-lg">
                        <Award className="w-9 h-9" />
                      </div>
                      <div className="text-xs text-gray-500 mb-1 tracking-widest">CERTIFICATE</div>
                      <div className="text-lg font-bold text-gray-800 mb-1">结业证书</div>
                      <div className="text-2xl font-bold text-primary-700 mt-3 mb-2">{user.name}</div>
                      <div className="text-sm text-gray-500 mb-4">{user.department} · {user.position}</div>
                      <div className="mx-auto max-w-xs">
                        <div className="text-sm text-gray-600 mb-2">已完成培训课程</div>
                        <div className="text-lg font-bold text-gray-800 bg-white/70 rounded-xl py-3 px-4 border border-white">
                          {course.title}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 pt-4 border-t border-blue-100">
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-xs text-gray-500 mb-1">
                          <BookOpen className="w-3 h-3" /> 学时
                        </div>
                        <div className="text-lg font-bold text-primary-600">{cert.hours}h</div>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-xs text-gray-500 mb-1">
                          <Star className="w-3 h-3" /> 成绩
                        </div>
                        <div className="text-lg font-bold text-amber-600">{cert.score}分</div>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-xs text-gray-500 mb-1">
                          <Calendar className="w-3 h-3" /> 日期
                        </div>
                        <div className="text-sm font-bold text-gray-700">{formatDateTime(cert.issuedAt).split(' ')[0]}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-gray-50 border-t border-gray-100 flex gap-2">
                  <button
                    onClick={() => setPreviewCert(cert.id)}
                    className="flex-1 btn-secondary flex items-center justify-center gap-1"
                  >
                    预览证书
                  </button>
                  <button
                    onClick={() => downloadCert(cert.id)}
                    className="flex-1 btn-primary flex items-center justify-center gap-1"
                  >
                    <Download className="w-4 h-4" /> 下载证书
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewCert && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={() => setPreviewCert(null)}>
          <div className="bg-white rounded-2xl overflow-hidden shadow-2xl max-w-4xl w-full animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-bold text-gray-800">证书预览</h3>
              <div className="flex gap-2">
                <button onClick={() => downloadCert(previewCert)} className="btn-primary flex items-center gap-1">
                  <Download className="w-4 h-4" /> 下载
                </button>
                <button onClick={() => setPreviewCert(null)} className="btn-secondary">关闭</button>
              </div>
            </div>
            <div className="p-6 bg-gray-100 flex items-center justify-center overflow-auto max-h-[70vh]">
              <div dangerouslySetInnerHTML={{ __html: generateSVG(previewCert) }} className="max-w-full shadow-xl" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
