import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllEnrollments, getAllCourses, getAllUsers, updateEnrollment, approveEnrollmentByManager, rejectEnrollmentByManager } from '../../data/store';
import type { Enrollment } from '../../types';
import { ENROLLMENT_STATUS_LABELS, ENROLLMENT_STATUS_COLORS, METHOD_LABELS, METHOD_COLORS, formatDateTime } from '../../utils/constants';
import { CheckCircle, XCircle, Search, Filter, Users, ChevronRight, AlertTriangle } from 'lucide-react';

export default function ApprovalCenter() {
  const enrollments = getAllEnrollments();
  const courses = getAllCourses();
  const users = getAllUsers();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | Enrollment['status']>('all');
  const [reasonInput, setReasonInput] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => { setToast(null); window.location.reload(); }, 1000);
  };

  const filtered = enrollments.filter(e => {
    const u = users.find(x => x.id === e.userId);
    const c = courses.find(x => x.id === e.courseId);
    if (filter !== 'all' && e.status !== filter) return false;
    if (search) {
      const s = search.toLowerCase();
      if (!u?.name.toLowerCase().includes(s) && !c?.title.toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const stats = {
    total: enrollments.length,
    pending: enrollments.filter(e => e.status === 'pending').length,
    approved: enrollments.filter(e => e.status === 'approved').length,
    completed: enrollments.filter(e => e.status === 'completed').length,
    rejected: enrollments.filter(e => e.status === 'rejected').length,
  };

  const handleApprove = (id: string) => {
    approveEnrollmentByManager(id);
    showToast('✅ 已批准报名');
  };

  const handleReject = (id: string) => {
    const reason = reasonInput[id];
    if (!reason || !reason.trim()) {
      alert('请输入拒绝原因');
      return;
    }
    rejectEnrollmentByManager(id, reason.trim());
    showToast('❌ 已拒绝报名');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div className="fixed top-20 right-4 z-50 px-5 py-3 bg-green-500 text-white rounded-xl shadow-lg animate-slide-up">
          {toast}
        </div>
      )}

      <div>
        <h2 className="text-2xl font-bold text-gray-800">审批中心</h2>
        <p className="text-gray-500 mt-1">管理员工培训报名申请</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="card p-5 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100">
          <div className="text-sm text-blue-600 mb-1">全部</div>
          <div className="text-3xl font-bold text-blue-700">{stats.total}</div>
        </div>
        <div className={`card p-5 bg-gradient-to-br from-amber-50 to-yellow-50 border-amber-100 ${stats.pending > 0 ? 'animate-pulse' : ''}`}>
          <div className="text-sm text-amber-600 mb-1 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" />待审批</div>
          <div className="text-3xl font-bold text-amber-700">{stats.pending}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-green-50 to-emerald-50 border-green-100">
          <div className="text-sm text-green-600 mb-1">已通过</div>
          <div className="text-3xl font-bold text-green-700">{stats.approved}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-purple-50 to-pink-50 border-purple-100">
          <div className="text-sm text-purple-600 mb-1">已完成</div>
          <div className="text-3xl font-bold text-purple-700">{stats.completed}</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-red-50 to-rose-50 border-red-100">
          <div className="text-sm text-red-600 mb-1">已拒绝</div>
          <div className="text-3xl font-bold text-red-700">{stats.rejected}</div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="搜索员工姓名或课程名称..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input pl-12"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'pending', 'approved', 'completed', 'rejected'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filter === f ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {f === 'all' ? '全部状态' : ENROLLMENT_STATUS_LABELS[f]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-16 text-center">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">暂无审批记录</h3>
            <p className="text-gray-500">没有匹配的报名申请</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-sm border-b border-gray-100">
                  <th className="text-left p-5 font-semibold">员工</th>
                  <th className="text-left p-5 font-semibold">课程信息</th>
                  <th className="text-left p-5 font-semibold">申请时间</th>
                  <th className="text-left p-5 font-semibold">状态</th>
                  <th className="text-left p-5 font-semibold">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(e => {
                  const u = users.find(x => x.id === e.userId);
                  const c = courses.find(x => x.id === e.courseId);
                  const manager = users.find(x => x.id === u?.managerId);
                  return (
                    <tr key={e.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="p-5">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl">{u?.avatar}</span>
                          <div>
                            <div className="font-semibold text-gray-800">{u?.name}</div>
                            <div className="text-xs text-gray-500">{u?.department} · {u?.position}</div>
                            {manager && <div className="text-xs text-gray-400 mt-0.5">主管：{manager.name}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="p-5">
                        <div className="flex items-center gap-3">
                          {c && <img src={c.coverImage} alt="" className="w-14 h-10 object-cover rounded-md flex-shrink-0" />}
                          <div>
                            <Link to={c ? `/hr/courses/${c.id}/edit` : '#'} className="font-medium text-gray-800 hover:text-primary-600 hover:underline">
                              {c?.title}
                            </Link>
                            <div className="flex items-center gap-2 mt-1">
                              {c && <span className={`badge ${METHOD_COLORS[c.method]} text-xs`}>{METHOD_LABELS[c.method]}</span>}
                              {c && <span className="text-xs text-gray-500">{c.hours}学时</span>}
                              {c?.needApproval && <span className="text-xs text-amber-600">🔒需审批</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-5">
                        <div className="text-sm text-gray-700">{formatDateTime(e.appliedAt)}</div>
                        {e.managerApprovedAt && <div className="text-xs text-gray-400 mt-1">主管审批：{formatDateTime(e.managerApprovedAt)}</div>}
                      </td>
                      <td className="p-5">
                        <div>
                          <span className={`badge px-3 py-1.5 ${ENROLLMENT_STATUS_COLORS[e.status]}`}>
                            {ENROLLMENT_STATUS_LABELS[e.status]}
                          </span>
                          {e.rejectedReason && (
                            <div className="text-xs text-red-500 mt-2 max-w-xs">原因：{e.rejectedReason}</div>
                          )}
                        </div>
                      </td>
                      <td className="p-5">
                        {e.status === 'pending' ? (
                          <div className="space-y-2">
                            <div className="flex gap-2">
                              <button onClick={() => handleApprove(e.id)} className="btn-success flex items-center gap-1 text-sm py-1.5 px-3">
                                <CheckCircle className="w-4 h-4" /> 通过
                              </button>
                              <button
                                onClick={() => {
                                  const r = prompt('请输入拒绝原因：');
                                  if (r) { rejectEnrollmentByManager(e.id, r); showToast('已拒绝'); }
                                }}
                                className="btn-danger flex items-center gap-1 text-sm py-1.5 px-3"
                              >
                                <XCircle className="w-4 h-4" /> 拒绝
                              </button>
                            </div>
                            {reasonInput[e.id] !== undefined && (
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  placeholder="拒绝原因..."
                                  value={reasonInput[e.id] || ''}
                                  onChange={ev => setReasonInput(r => ({ ...r, [e.id]: ev.target.value }))}
                                  className="input text-xs py-1 px-2 flex-1"
                                />
                                <button onClick={() => handleReject(e.id)} className="btn-danger text-xs py-1 px-2">确认</button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <Link
                            to={c ? `/hr/courses/${c.id}/edit` : '#'}
                            className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1"
                          >
                            查看课程 <ChevronRight className="w-4 h-4" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
