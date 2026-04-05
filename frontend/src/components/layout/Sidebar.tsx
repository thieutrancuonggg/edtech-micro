'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import {
  LayoutDashboard, BookOpen, Users, Calendar, CreditCard,
  BarChart3, Bell, Settings, LogOut, GraduationCap,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '@/hooks/useAuth';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'teacher', 'student', 'accountant', 'parent'] },
  { href: '/courses', label: 'Khoá học', icon: BookOpen, roles: ['admin', 'teacher', 'student'] },
  { href: '/classes', label: 'Lớp học', icon: GraduationCap, roles: ['admin', 'teacher'] },
  { href: '/enrollments', label: 'Đăng ký học', icon: Users, roles: ['admin', 'teacher', 'student'] },
  { href: '/attendance', label: 'Điểm danh', icon: Calendar, roles: ['admin', 'teacher'] },
  { href: '/tuition', label: 'Học phí', icon: CreditCard, roles: ['admin', 'accountant', 'student', 'parent'] },
  { href: '/accounting/income', label: 'Kế toán', icon: BarChart3, roles: ['admin', 'accountant'] },
  { href: '/notifications', label: 'Thông báo', icon: Bell, roles: ['admin', 'teacher', 'student', 'accountant', 'parent'] },
];

export function Sidebar() {
  const pathname = usePathname();
  const user = useRecoilValue(currentUserState);
  const { logout } = useAuth();

  const visibleItems = navItems.filter((item) =>
    item.roles.includes(user?.role || 'student'),
  );

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-gray-100">
        <h1 className="text-xl font-bold text-primary-700">EdTech Center</h1>
        <p className="text-xs text-gray-400 mt-0.5">Quản lý trung tâm</p>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition',
                isActive
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
              )}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-100">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-primary-700 font-semibold text-sm">
              {user?.full_name?.[0] || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{user?.full_name}</p>
            <p className="text-xs text-gray-500 truncate">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={() => logout()}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 transition w-full px-2 py-1 rounded"
        >
          <LogOut size={16} />
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
