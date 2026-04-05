'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import {
  LayoutDashboard, BookOpen, Users, Calendar, CreditCard,
  BarChart3, Bell, LogOut, GraduationCap, TrendingDown,
  TrendingUp, UserCog, ClipboardList, User,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '@/hooks/useAuth';

const navGroups = [
  {
    label: 'Học vụ',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'teacher', 'student', 'accountant', 'parent'] },
      { href: '/courses', label: 'Khoá học', icon: BookOpen, roles: ['admin', 'teacher', 'student'] },
      { href: '/classes', label: 'Lớp học', icon: GraduationCap, roles: ['admin', 'teacher'] },
      { href: '/enrollments', label: 'Đăng ký học', icon: Users, roles: ['admin', 'teacher', 'student'] },
      { href: '/attendance', label: 'Điểm danh', icon: Calendar, roles: ['admin', 'teacher'] },
    ],
  },
  {
    label: 'Tài chính',
    items: [
      { href: '/tuition', label: 'Học phí', icon: CreditCard, roles: ['admin', 'accountant', 'student', 'parent'] },
      { href: '/accounting/income', label: 'Doanh thu', icon: TrendingUp, roles: ['admin', 'accountant'] },
      { href: '/accounting/expenses', label: 'Chi phí', icon: TrendingDown, roles: ['admin', 'accountant'] },
      { href: '/accounting/reports', label: 'Báo cáo', icon: BarChart3, roles: ['admin', 'accountant'] },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { href: '/notifications', label: 'Thông báo', icon: Bell, roles: ['admin', 'teacher', 'student', 'accountant', 'parent'] },
      { href: '/users', label: 'Người dùng', icon: UserCog, roles: ['admin'] },
      { href: '/profile', label: 'Hồ sơ', icon: User, roles: ['admin', 'teacher', 'student', 'accountant', 'parent'] },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const user = useRecoilValue(currentUserState);
  const { logout } = useAuth();

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0">
      <div className="p-5 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-base">E</span>
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900 leading-tight">EdTech Center</h1>
            <p className="text-xs text-gray-400">Quản lý trung tâm</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-4">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter((item) => item.roles.includes(user?.role || 'student'));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-1">{group.label}</p>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.href === '/dashboard'
                    ? pathname === '/dashboard'
                    : pathname.startsWith(item.href);
                  return (
                    <Link key={item.href} href={item.href}
                      className={clsx(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition',
                        isActive
                          ? 'bg-primary-50 text-primary-700'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                      )}>
                      <Icon size={17} className={isActive ? 'text-primary-600' : ''} />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-100">
        <div className="flex items-center gap-3 mb-3 px-1">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
            <span className="text-primary-700 font-semibold text-sm">{user?.full_name?.[0] || 'U'}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{user?.full_name}</p>
            <p className="text-xs text-gray-400 truncate capitalize">{user?.role}</p>
          </div>
        </div>
        <button onClick={() => logout()}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 transition w-full px-3 py-2 rounded-xl hover:bg-red-50">
          <LogOut size={16} />
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
