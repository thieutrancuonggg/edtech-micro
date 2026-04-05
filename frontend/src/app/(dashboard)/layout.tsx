'use client';

import { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Sidebar } from '@/components/layout/Sidebar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, fetchProfile } = useAuth();
  const router = useRouter();

  const handleAuth = useCallback(async () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchProfile().catch(() => router.push('/login'));
  }, [isAuthenticated, fetchProfile, router]);

  useEffect(() => {
    handleAuth();
  }, [handleAuth]);

  if (!isAuthenticated) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
