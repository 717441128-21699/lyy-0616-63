import type { TrainingMethod, SkillCategory } from '../types';

export const METHOD_LABELS: Record<TrainingMethod, string> = {
  online: '线上课程',
  offline: '线下集中',
  live: '直播培训',
};

export const METHOD_COLORS: Record<TrainingMethod, string> = {
  online: 'bg-blue-100 text-blue-700',
  offline: 'bg-green-100 text-green-700',
  live: 'bg-purple-100 text-purple-700',
};

export const METHOD_ICONS: Record<TrainingMethod, string> = {
  online: '💻',
  offline: '🏢',
  live: '📹',
};

export const CATEGORIES: SkillCategory[] = ['技术开发', '管理能力', '软技能', '行业知识', '安全合规', '产品设计'];

export const CATEGORY_COLORS: Record<SkillCategory, string> = {
  '技术开发': 'bg-indigo-100 text-indigo-700',
  '管理能力': 'bg-amber-100 text-amber-700',
  '软技能': 'bg-rose-100 text-rose-700',
  '行业知识': 'bg-teal-100 text-teal-700',
  '安全合规': 'bg-red-100 text-red-700',
  '产品设计': 'bg-pink-100 text-pink-700',
};

export const STATUS_LABELS = {
  upcoming: '即将开始',
  ongoing: '进行中',
  ended: '已结束',
};

export const STATUS_COLORS = {
  upcoming: 'bg-yellow-100 text-yellow-700',
  ongoing: 'bg-green-100 text-green-700',
  ended: 'bg-gray-100 text-gray-600',
};

export const ENROLLMENT_STATUS_LABELS = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已拒绝',
  completed: '已完成',
};

export const ENROLLMENT_STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  completed: 'bg-blue-100 text-blue-700',
};

export const ATTENDANCE_STATUS_LABELS = {
  present: '正常出勤',
  late: '迟到',
  absent: '缺席',
};

export const ATTENDANCE_STATUS_COLORS = {
  present: 'bg-green-100 text-green-700',
  late: 'bg-yellow-100 text-yellow-700',
  absent: 'bg-red-100 text-red-700',
};

export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0) return `${hours}小时${mins > 0 ? mins + '分钟' : ''}`;
  return `${mins}分钟`;
}

export function daysBetween(start: string, end: string): string[] {
  const dates: string[] = [];
  const s = new Date(start);
  const e = new Date(end);
  for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

export function getDatesBetween(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const current = new Date(startDate);
  const end = new Date(endDate);
  while (current <= end) {
    if (current.getDay() !== 0 && current.getDay() !== 6) {
      dates.push(current.toISOString().split('T')[0]);
    }
    current.setDate(current.getDate() + 1);
  }
  return dates.length > 0 ? dates : [startDate, endDate];
}
