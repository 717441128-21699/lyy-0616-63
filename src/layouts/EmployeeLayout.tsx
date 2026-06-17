import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { setCurrentUserId } from '../data/store';
import type { User } from '../types';
import { CalendarDays, BookOpen, Award, BarChart3, Clock, LogOut, Menu, X, User as UserIcon, GraduationCap, Users } from 'lucide-react';

interface Props {
  user: User;
  onLogout: () => void;
}

export default function EmployeeLayout({ user, onLogout }: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setCurrentUserId(null);
    onLogout();
    navigate('/');
  };

  const navItems = [
    { path: '/', label: '培训日历', icon: CalendarDays, roles: ['employee', 'manager'] },
    { path: '/my-enrollments', label: '我的报名', icon: BookOpen, roles: ['employee', 'manager'] },
    { path: '/team-dashboard', label: '团队学习', icon: Users, roles: ['manager'] },
    { path: '/my-records', label: '学习记录', icon: BarChart3, roles: ['employee', 'manager'] },
    { path: '/my-certificates', label: '我的证书', icon: Award, roles: ['employee', 'manager'] },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-100 transform transition-transform duration-300 ${menuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} flex flex-col`}>
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-indigo-600 rounded-xl flex items-center justify-center text-white mr-3">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-gray-800">培训系统</div>
            <div className="text-xs text-gray-400">Enterprise LMS</div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.filter(item => item.roles.includes(user.role)).map(item => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${active ? 'bg-primary-50 text-primary-600 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-primary-500' : 'text-gray-400'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl mb-3">
            <span className="text-3xl">{user.avatar}</span>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-gray-800 truncate">{user.name}</div>
              <div className="text-xs text-gray-500 truncate">{user.department}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-xl transition-all"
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
              {navItems.find(n => isActive(n.path))?.label || '培训中心'}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary-50 rounded-full">
              <Clock className="w-4 h-4 text-primary-500" />
              <span className="text-sm text-primary-700 font-medium">{new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}</span>
            </div>
            <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center text-lg">
              <UserIcon className="w-4 h-4 text-primary-600" />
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
