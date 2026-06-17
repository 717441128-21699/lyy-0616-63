import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getCourseById, getCurrentUser, getEnrollmentsByUserId, getAttendanceByUserAndCourse, createAttendanceRecord } from '../../data/store';
import { ATTENDANCE_STATUS_LABELS, ATTENDANCE_STATUS_COLORS, formatDate, formatDateTime, getDatesBetween } from '../../utils/constants';
import { MapPin, Calendar, CheckCircle, Clock, AlertTriangle, ArrowLeft, QrCode } from 'lucide-react';

export default function SignInPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const course = getCourseById(courseId!);
  const user = getCurrentUser()!;
  const enrollments = getEnrollmentsByUserId(user.id);
  const enrollment = enrollments.find(e => e.courseId === courseId && (e.status === 'approved' || e.status === 'completed'));
  const attendanceRecords = course ? getAttendanceByUserAndCourse(user.id, course.id) : [];

  const [signInCode, setSignInCode] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'warning'; message: string } | null>(null);

  if (!course) {
    return (
      <div className="card p-16 text-center">
        <div className="text-6xl mb-4">😕</div>
        <h3 className="text-xl font-bold mb-2">课程不存在</h3>
        <button onClick={() => navigate('/my-enrollments')} className="btn-primary mt-4">返回我的报名</button>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <div className="card p-16 text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h3 className="text-xl font-bold mb-2">您未报名该课程</h3>
        <p className="text-gray-500 mb-6">请先报名课程并通过审批后再进行签到</p>
        <Link to={`/courses/${course.id}`} className="btn-primary">查看课程详情</Link>
      </div>
    );
  }

  const today = new Date().toISOString().split('T')[0];
  const todayRecord = attendanceRecords.find(r => r.date === today);
  const courseDates = getDatesBetween(course.startDate, course.endDate);
  const isTrainingDay = courseDates.includes(today);
  const isCourseEnded = course.status === 'ended' || new Date() > new Date(course.endDate);

  const handleSignIn = () => {
    if (!signInCode.trim()) {
      setToast({ type: 'warning', message: '请输入签到码' });
      setTimeout(() => setToast(null), 3000);
      return;
    }
    const result = createAttendanceRecord(course.id, user.id, today, signInCode.trim().toUpperCase());
    if ('error' in result) {
      setToast({ type: 'error', message: result.error });
    } else {
      setToast({
        type: 'success',
        message: result.status === 'late' ? '签到成功！您已迟到，请下次注意' : '✅ 签到成功！',
      });
      setSignInCode('');
      setTimeout(() => { setToast(null); window.location.reload(); }, 1500);
    }
  };

  const totalDays = courseDates.length;
  const presentDays = attendanceRecords.filter(r => r.status === 'present').length;
  const lateDays = attendanceRecords.filter(r => r.status === 'late').length;
  const absentDays = attendanceRecords.filter(r => r.status === 'absent').length;

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-fade-in">
      {toast && (
        <div className={`fixed top-20 right-4 z-50 px-5 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-slide-up ${toast.type === 'success' ? 'bg-green-500 text-white' : toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-amber-500 text-white'}`}>
          {toast.type === 'success' ? <CheckCircle className="w-5 h-5" /> : toast.type === 'error' ? <AlertTriangle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
          {toast.message}
        </div>
      )}

      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 font-medium">
        <ArrowLeft className="w-4 h-4" />
        返回
      </button>

      <div className="card overflow-hidden">
        <div className="relative h-48 bg-gradient-to-br from-green-500 via-emerald-500 to-teal-600 p-6 md:p-8 text-white">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-24 -translate-x-24" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="w-5 h-5" />
              <span className="text-sm font-medium bg-white/20 px-3 py-1 rounded-full">线下培训签到</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold mb-3">{course.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-white/90 text-sm">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {formatDate(course.startDate)} ~ {formatDate(course.endDate)}
              </span>
              {course.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {course.location}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                讲师：{course.instructor}
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 md:p-8">
          <div className="grid grid-cols-4 gap-3 mb-8">
            <div className="text-center p-4 bg-gray-50 rounded-xl">
              <div className="text-3xl font-bold text-gray-700">{totalDays}</div>
              <div className="text-xs text-gray-500 mt-1">培训天数</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-xl">
              <div className="text-3xl font-bold text-green-600">{presentDays}</div>
              <div className="text-xs text-gray-500 mt-1">正常出勤</div>
            </div>
            <div className="text-center p-4 bg-amber-50 rounded-xl">
              <div className="text-3xl font-bold text-amber-600">{lateDays}</div>
              <div className="text-xs text-gray-500 mt-1">迟到</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-xl">
              <div className="text-3xl font-bold text-red-600">{absentDays}</div>
              <div className="text-xs text-gray-500 mt-1">缺席</div>
            </div>
          </div>

          <div className={`mb-8 p-6 rounded-2xl border-2 ${isCourseEnded ? 'bg-gray-50 border-gray-200' : !isTrainingDay ? 'bg-amber-50 border-amber-200' : todayRecord ? 'bg-green-50 border-green-200' : 'bg-blue-50 border-blue-200'}`}>
            {isCourseEnded ? (
              <div className="text-center">
                <div className="text-5xl mb-3">🏁</div>
                <h3 className="text-xl font-bold text-gray-700 mb-2">培训已结束</h3>
                <p className="text-gray-500">该课程的培训周期已结束，感谢您的参与！</p>
              </div>
            ) : !isTrainingDay ? (
              <div className="text-center">
                <div className="text-5xl mb-3">📅</div>
                <h3 className="text-xl font-bold text-amber-700 mb-2">今日非培训日</h3>
                <p className="text-amber-600">请于培训日当天 {courseDates.length > 0 ? `（${courseDates[0]} 起）` : ''} 再进行签到</p>
              </div>
            ) : todayRecord ? (
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle className="w-10 h-10 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-green-700 mb-2">
                  {todayRecord.status === 'present' ? '今日已完成签到 ✅' : todayRecord.status === 'late' ? '今日签到（迟到）⏰' : '今日已标记为缺席 ❌'}
                </h3>
                {todayRecord.signedInAt && (
                  <p className="text-green-600">签到时间：{formatDateTime(todayRecord.signedInAt)}</p>
                )}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-center gap-3 mb-5">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                    <QrCode className="w-9 h-9" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-800">请输入今日签到码</h3>
                    <p className="text-gray-500 text-sm">签到码由讲师现场公布，请向讲师索取</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="输入签到码（如 ABC123）"
                    value={signInCode}
                    onChange={e => setSignInCode(e.target.value.toUpperCase())}
                    onKeyDown={e => e.key === 'Enter' && handleSignIn()}
                    className="input py-4 text-center text-xl font-bold tracking-widest uppercase"
                    maxLength={12}
                  />
                  <button onClick={handleSignIn} className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all font-bold text-base shadow-lg shadow-blue-600/30 whitespace-nowrap">
                    立即签到
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-500" />
              出勤记录明细
            </h3>
            <div className="overflow-x-auto rounded-xl border border-gray-100">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 text-gray-600 text-sm">
                    <th className="text-left p-4 font-semibold">日期</th>
                    <th className="text-left p-4 font-semibold">状态</th>
                    <th className="text-left p-4 font-semibold">签到时间</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {courseDates.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-10 text-center text-gray-400">暂无可签到日期</td>
                    </tr>
                  ) : courseDates.map((date: string) => {
                    const record = attendanceRecords.find(r => r.date === date);
                    const isFuture = date > today;
                    const isToday = date === today;
                    return (
                      <tr key={date} className={`${isToday ? 'bg-blue-50' : ''} hover:bg-gray-50 transition-colors`}>
                        <td className="p-4">
                          <span className="flex items-center gap-2">
                            {formatDate(date)}
                            {isToday && <span className="badge bg-blue-100 text-blue-700">今天</span>}
                            {isFuture && <span className="text-xs text-gray-400">（未到）</span>}
                          </span>
                        </td>
                        <td className="p-4">
                          {record ? (
                            <span className={`badge ${ATTENDANCE_STATUS_COLORS[record.status]}`}>
                              {ATTENDANCE_STATUS_LABELS[record.status]}
                            </span>
                          ) : isFuture ? (
                            <span className="text-gray-400">—</span>
                          ) : (
                            <span className="badge bg-gray-100 text-gray-500">未签到</span>
                          )}
                        </td>
                        <td className="p-4 text-sm text-gray-500">
                          {record?.signedInAt ? formatDateTime(record.signedInAt) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
