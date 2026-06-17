import { useState } from 'react';
import { getAllUsers, setCurrentUserId } from '../data/store';
import type { User, UserRole } from '../types';
import { GraduationCap, Building2, Users, ArrowRight } from 'lucide-react';

interface Props {
  onLogin: () => void;
}

export default function LoginPage({ onLogin }: Props) {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const users = getAllUsers();

  const handleLogin = () => {
    if (selectedUser) {
      setCurrentUserId(selectedUser.id);
      onLogin();
    }
  };

  const hrUsers = users.filter(u => u.role === 'hr');
  const managerUsers = users.filter(u => u.role === 'manager');
  const employeeUsers = users.filter(u => u.role === 'employee');

  const displayedUsers = selectedRole === 'hr' ? hrUsers : selectedRole === 'manager' ? managerUsers : selectedRole === 'employee' ? employeeUsers : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 via-primary-500 to-indigo-600 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid md:grid-cols-2 gap-0 rounded-2xl overflow-hidden shadow-2xl bg-white">
        <div className="hidden md:flex flex-col justify-between p-10 bg-gradient-to-br from-primary-700 to-indigo-800 text-white relative">
          <div className="relative z-10">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-6 backdrop-blur">
              <GraduationCap className="w-10 h-10" />
            </div>
            <h1 className="text-4xl font-bold mb-4">企业培训管理系统</h1>
            <p className="text-white/80 text-lg leading-relaxed">
              一站式学习平台，助力员工成长，推动企业发展
            </p>
          </div>
          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-3 text-white/90">
              <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <span>培训课程报名与审批</span>
            </div>
            <div className="flex items-center gap-3 text-white/90">
              <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
              <span>线上线下混合式学习</span>
            </div>
            <div className="flex items-center gap-3 text-white/90">
              <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
              <span>测验考核与电子证书</span>
            </div>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-32 translate-x-32" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-24 -translate-x-24" />
        </div>

        <div className="p-8 md:p-12 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">欢迎登录</h2>
          <p className="text-gray-500 mb-8">请选择您的身份以继续</p>

          {!selectedRole && (
            <div className="space-y-3 animate-fade-in">
              <button
                onClick={() => setSelectedRole('hr')}
                className="w-full p-5 border-2 border-gray-100 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all group text-left"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800">HR 管理员</div>
                    <div className="text-sm text-gray-500">课程管理、审批、数据统计</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-primary-500 transition-colors" />
                </div>
              </button>
              <button
                onClick={() => setSelectedRole('manager')}
                className="w-full p-5 border-2 border-gray-100 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all group text-left"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center group-hover:bg-amber-200 transition-colors">
                    <Building2 className="w-6 h-6 text-amber-600" />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800">部门主管</div>
                    <div className="text-sm text-gray-500">审批员工报名、查看团队培训</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-primary-500 transition-colors" />
                </div>
              </button>
              <button
                onClick={() => setSelectedRole('employee')}
                className="w-full p-5 border-2 border-gray-100 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all group text-left"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center group-hover:bg-green-200 transition-colors">
                    <GraduationCap className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800">普通员工</div>
                    <div className="text-sm text-gray-500">浏览课程、报名学习、获取证书</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-primary-500 transition-colors" />
                </div>
              </button>
            </div>
          )}

          {selectedRole && !selectedUser && (
            <div className="space-y-4 animate-slide-up">
              <button
                onClick={() => setSelectedRole(null)}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
              >
                ← 返回选择身份
              </button>
              <p className="text-sm text-gray-500">选择演示账户登录：</p>
              <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                {displayedUsers.map(user => (
                  <button
                    key={user.id}
                    onClick={() => setSelectedUser(user)}
                    className="w-full p-4 border border-gray-200 rounded-lg hover:border-primary-400 hover:bg-primary-50 transition-all flex items-center gap-3 text-left"
                  >
                    <span className="text-3xl">{user.avatar}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-800 truncate">{user.name}</div>
                      <div className="text-xs text-gray-500 truncate">{user.department} · {user.position}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedUser && (
            <div className="space-y-6 animate-slide-up">
              <button
                onClick={() => setSelectedUser(null)}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
              >
                ← 更换账户
              </button>
              <div className="p-6 bg-gray-50 rounded-xl text-center">
                <span className="text-5xl mb-3 block">{selectedUser.avatar}</span>
                <div className="font-bold text-xl text-gray-800">{selectedUser.name}</div>
                <div className="text-gray-500 mt-1">{selectedUser.department}</div>
                <div className="text-sm text-gray-400">{selectedUser.position}</div>
              </div>
              <button
                onClick={handleLogin}
                className="w-full py-3.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors font-semibold text-lg shadow-lg shadow-primary-600/30"
              >
                进入系统
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
