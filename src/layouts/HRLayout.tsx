import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { setCurrentUserId } from '../data/store';
import type { User } from '../types';
import { LayoutDashboard, BookOpen, CheckCircle, MapPin, FileBarChart, Users, LogOut, Menu, X, User as UserIcon, GraduationCap, Clock, Settings } from 'lucide-react';

interface Props {
  user: User;
  onLogout: () => void;
}

export default function HRLayout({ user, onLogout }: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setCurrentUserId(null);
    onLogout();
    navigate('/');
  };

  const navItems = [
    { path: '/hr', label: '数据概览', icon: LayoutDashboard },
    { path: '/hr/courses', label: '课程管理', icon: BookOpen },
    { path: '/hr/approvals', label: '审批中心', icon: CheckCircle },
    { path: '/hr/attendance', label: '出勤管理', icon: MapPin },
    { path: '/hr/employees', label: '员工培训档案', icon: Users },
    { path: '/hr/reports', label: '报表导出', icon: FileBarChart },
  ];

  const isActive = (path: string) => {
    if (path === '/hr') return location.pathname === '/hr';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-slate-800 to-slate-900 transform transition-transform duration-300 ${menuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} flex flex-col`}>
        <div className="h-16 flex items-center px-6 border-b border-white/10">
          <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-indigo-500 rounded-xl flex items-center justify-center text-white mr-3 shadow-lg">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-white">HR管理端</div>
            <div className="text-xs text-white/50">Admin Console</div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${active ? 'bg-white/15 text-white font-semibold shadow-inner' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-primary-300' : 'text-white/50'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl mb-3">
            <span className="text-3xl">{user.avatar}</span>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-white truncate">{user.name}</div>
              <div className="text-xs text-white/50 truncate">{user.position}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-white/60 hover:bg-red-500/20 hover:text-red-300 rounded-xl transition-all"
          >
            <LogOut className="w-4 h-4" />
            退出登录
          </button>
        </div>
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 md:hidden" onClick={() => setMenuOpen(false)} />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-4 md:px-8 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button className="md:hidden p-2 hover:bg-gray-100 rounded-lg" onClick={() => setMenuOpen(true)}>
              <Menu className="w-5 h-5 text-gray-600" />
            </button>
            <h1 className="text-lg md:text-xl font-bold text-gray-800">
              {navItems.find(n => isActive(n.path))?.label || '管理控制台'}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full">
              <Clock className="w-4 h-4 text-slate-500" />
              <span className="text-sm text-slate-700 font-medium">{new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
            <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-500">
              <Settings className="w-5 h-5" />
            </button>
            <div className="w-9 h-9 bg-gradient-to-br from-primary-400 to-indigo-500 rounded-full flex items-center justify-center text-lg shadow-md">
              <UserIcon className="w-4 h-4 text-white" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
