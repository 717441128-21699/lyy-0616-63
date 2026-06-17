import { useState } from 'react';
import { getAllCourses, getAllUsers, getAttendanceByCourse, getEnrollmentsByCourseId, markAbsent, createAttendanceRecord } from '../../data/store';
import { ATTENDANCE_STATUS_LABELS, ATTENDANCE_STATUS_COLORS, METHOD_LABELS, METHOD_COLORS, formatDateTime, formatDate, getDatesBetween } from '../../utils/constants';
import type { AttendanceStatus } from '../../types';
import { MapPin, Calendar, Users, Search, Filter, CheckCircle, Clock, AlertTriangle, FileDown } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function AttendanceManagement() {
  const courses = getAllCourses().filter(c => c.method === 'offline');
  const users = getAllUsers();

  const [selectedCourseId, setSelectedCourseId] = useState<string>(courses[0]?.id || '');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');
  const [toast, setToast] = useState<string | null>(null);

  const selectedCourse = courses.find(c => c.id === selectedCourseId);
  const attendances = selectedCourse ? getAttendanceByCourse(selectedCourse.id) : [];
  const enrollments = selectedCourse ? getEnrollmentsByCourseId(selectedCourse.id).filter(e => e.status === 'approved' || e.status === 'completed') : [];
  const courseDates = selectedCourse ? getDatesBetween(selectedCourse.startDate, selectedCourse.endDate) : [];

  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(null), 1500); };

  const stats = {
    present: attendances.filter(a => a.status === 'present').length,
    late: attendances.filter(a => a.status === 'late').length,
    absent: attendances.filter(a => a.status === 'absent').length,
    expected: enrollments.length * courseDates.length,
    rate: enrollments.length * courseDates.length > 0
      ? Math.round(((attendances.filter(a => a.status === 'present').length + attendances.filter(a => a.status === 'late').length) / (enrollments.length * courseDates.length)) * 100)
      : 0,
  };

  const attendanceByUser: Record<string, Record<string, any>> = {};
  enrollments.forEach(e => {
    attendanceByUser[e.userId] = {};
    courseDates.forEach(d => {
      const rec = attendances.find(a => a.userId === e.userId && a.date === d);
      attendanceByUser[e.userId][d] = rec || null;
    });
  });

  const filteredEnrollments = enrollments.filter(e => {
    const u = users.find(x => x.id === e.userId);
    if (search && !u?.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== 'all') {
      const hasStatus = Object.values(attendanceByUser[e.userId] || {}).some((r: any) => r?.status === statusFilter);
      if (!hasStatus) return false;
    }
    return true;
  });

  const handleMarkAttendance = (userId: string, date: string, status: AttendanceStatus) => {
    if (status === 'absent') {
      markAbsent(selectedCourseId, userId, date);
      showToast('✅ 已标记为缺席');
    } else {
      const code = selectedCourse?.signInCode || '';
      const result = createAttendanceRecord(selectedCourseId, userId, date, code);
      if ('error' in result) showToast('❌ ' + result.error);
      else showToast('✅ 已补签');
    }
    setTimeout(() => window.location.reload(), 1000);
  };

  const exportExcel = () => {
    if (!selectedCourse) return;
    const data: any[] = [];
    enrollments.forEach(e => {
      const u = users.find(x => x.id === e.userId);
      const row: any = {
        '员工姓名': u?.name,
        '部门': u?.department,
        '职位': u?.position,
      };
      let p = 0, l = 0, a = 0;
      courseDates.forEach(d => {
        const rec = attendanceByUser[e.userId]?.[d];
        const statusKey = (rec?.status || 'present') as AttendanceStatus;
        row[formatDate(d)] = rec ? ATTENDANCE_STATUS_LABELS[statusKey] : '未签到';
        if (rec?.status === 'present') p++;
        if (rec?.status === 'late') l++;
        if (rec?.status === 'absent') a++;
      });
      row['正常出勤'] = p;
      row['迟到'] = l;
      row['缺席'] = a;
      data.push(row);
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${selectedCourse.title}-出勤表`);
    XLSX.writeFile(wb, `${selectedCourse.title}-出勤记录_${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast('✅ 导出成功');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div className="fixed top-20 right-4 z-50 px-5 py-3 bg-green-500 text-white rounded-xl shadow-lg animate-slide-up">
          {toast}
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <MapPin className="w-7 h-7 text-primary-500" />
            出勤管理
          </h2>
          <p className="text-gray-500 mt-1">线下课程签到记录统计与管理</p>
        </div>
        <button onClick={exportExcel} disabled={!selectedCourse} className="btn-success flex items-center gap-2 disabled:opacity-50">
          <FileDown className="w-4 h-4" /> 导出Excel
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="card p-5 bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
          <div className="flex items-center justify-between mb-2">
            <Users className="w-6 h-6 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">参训</span>
          </div>
          <div className="text-3xl font-bold">{enrollments.length}</div>
          <div className="text-white/80 text-xs mt-1">参训人数</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-green-500 to-emerald-600 text-white">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle className="w-6 h-6 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">出勤</span>
          </div>
          <div className="text-3xl font-bold">{stats.present}</div>
          <div className="text-white/80 text-xs mt-1">正常出勤人次</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <div className="flex items-center justify-between mb-2">
            <Clock className="w-6 h-6 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">迟到</span>
          </div>
          <div className="text-3xl font-bold">{stats.late}</div>
          <div className="text-white/80 text-xs mt-1">迟到人次</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-red-500 to-rose-600 text-white">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle className="w-6 h-6 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">缺席</span>
          </div>
          <div className="text-3xl font-bold">{stats.absent}</div>
          <div className="text-white/80 text-xs mt-1">缺席人次</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-purple-500 to-pink-600 text-white">
          <div className="flex items-center justify-between mb-2">
            <Calendar className="w-6 h-6 text-white/70" />
            <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">总出勤</span>
          </div>
          <div className="text-3xl font-bold">{stats.rate}%</div>
          <div className="text-white/80 text-xs mt-1">整体出勤率</div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="w-full lg:w-64">
            <label className="label">选择线下课程</label>
            <select value={selectedCourseId} onChange={e => setSelectedCourseId(e.target.value)} className="input">
              {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div className="lg:border-l lg:border-gray-200 lg:pl-4 flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-gray-50 rounded-xl">
              <div className="text-xs text-gray-500 mb-1 flex items-center gap-1"><MapPin className="w-3 h-3" />地点</div>
              <div className="font-semibold text-gray-800">{selectedCourse?.location || '-'}</div>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl">
              <div className="text-xs text-gray-500 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" />培训周期</div>
              <div className="font-semibold text-gray-800 text-sm">
                {selectedCourse ? `${formatDate(selectedCourse.startDate)} ~ ${formatDate(selectedCourse.endDate)}` : '-'}
              </div>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl">
              <div className="text-xs text-gray-500 mb-1 flex items-center gap-1"><Clock className="w-3 h-3" />签到码</div>
              <div className="font-mono font-bold text-lg text-primary-600 tracking-wider">{selectedCourse?.signInCode || '-'}</div>
            </div>
          </div>
        </div>
      </div>

      {selectedCourse && (
        <>
          <div className="card p-5">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="text" placeholder="搜索员工姓名..." value={search} onChange={e => setSearch(e.target.value)} className="input pl-12" />
              </div>
              <div className="flex gap-2 flex-wrap">
                <button onClick={() => setStatusFilter('all')} className={`px-4 py-2 rounded-lg text-sm font-medium ${statusFilter === 'all' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>全部</button>
                {(['present', 'late', 'absent'] as AttendanceStatus[]).map(s => (
                  <button key={s} onClick={() => setStatusFilter(s)} className={`px-4 py-2 rounded-lg text-sm font-medium ${statusFilter === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    {ATTENDANCE_STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-max">
                <thead>
                  <tr className="bg-gray-50 text-gray-600 text-sm border-b border-gray-100">
                    <th className="text-left p-4 font-semibold sticky left-0 bg-gray-50 z-10 min-w-[180px]">员工</th>
                    {courseDates.map(d => (
                      <th key={d} className="text-center p-4 font-semibold min-w-[100px] whitespace-nowrap">
                        {formatDate(d)}
                      </th>
                    ))}
                    <th className="text-center p-4 font-semibold min-w-[160px]">汇总</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredEnrollments.length === 0 ? (
                    <tr>
                      <td colSpan={courseDates.length + 2} className="p-16 text-center text-gray-400">
                        <div className="text-4xl mb-2">📊</div>暂无数据
                      </td>
                    </tr>
                  ) : filteredEnrollments.map(e => {
                    const u = users.find(x => x.id === e.userId);
                    const userRecs = attendanceByUser[e.userId] || {};
                    let p = 0, l = 0, a = 0, miss = 0;
                    return (
                      <tr key={e.id} className="hover:bg-gray-50/50">
                        <td className="p-4 sticky left-0 bg-white z-10">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">{u?.avatar}</span>
                            <div>
                              <div className="font-medium text-gray-800">{u?.name}</div>
                              <div className="text-xs text-gray-400">{u?.department}</div>
                            </div>
                          </div>
                        </td>
                        {courseDates.map(d => {
                          const rec = userRecs[d];
                          if (rec) {
                            if (rec.status === 'present') p++;
                            if (rec.status === 'late') l++;
                            if (rec.status === 'absent') a++;
                          } else {
                            miss++;
                          }
                          return (
                            <td key={d} className="p-4 text-center">
                              {rec ? (
                                <div className="group relative inline-block">
                                  <span className={`badge px-2.5 py-1 cursor-help ${ATTENDANCE_STATUS_COLORS[(rec.status as AttendanceStatus)]}`}>
                                    {rec.status === 'present' ? '✓' : rec.status === 'late' ? '迟' : '缺'}
                                  </span>
                                  {rec.signedInAt && (
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-gray-800 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                                      {formatDateTime(rec.signedInAt)}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="flex flex-col items-center gap-1">
                                  <span className="text-gray-300 text-sm">—</span>
                                  <div className="flex gap-0.5 opacity-0 hover:opacity-100 transition-opacity">
                                    <button
                                      onClick={() => handleMarkAttendance(e.userId, d, 'present')}
                                      className="w-5 h-5 rounded bg-green-100 text-green-700 hover:bg-green-200 text-xs font-bold flex items-center justify-center"
                                      title="补签出勤"
                                    >✓</button>
                                    <button
                                      onClick={() => handleMarkAttendance(e.userId, d, 'absent')}
                                      className="w-5 h-5 rounded bg-red-100 text-red-700 hover:bg-red-200 text-xs font-bold flex items-center justify-center"
                                      title="标记缺席"
                                    >✗</button>
                                  </div>
                                </div>
                              )}
                            </td>
                          );
                        })}
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1.5 justify-center text-xs">
                            <span className="badge bg-green-100 text-green-700">✓ {p}</span>
                            <span className="badge bg-amber-100 text-amber-700">迟 {l}</span>
                            <span className="badge bg-red-100 text-red-700">缺 {a}</span>
                            {miss > 0 && <span className="badge bg-gray-100 text-gray-500">未签 {miss}</span>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {!selectedCourse && (
        <div className="card p-16 text-center">
          <div className="text-6xl mb-4">📝</div>
          <h3 className="text-xl font-bold text-gray-700 mb-2">暂无线下课程</h3>
          <p className="text-gray-500">请先创建线下培训课程以管理出勤记录</p>
        </div>
      )}
    </div>
  );
}
