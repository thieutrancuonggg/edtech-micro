'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client';
import { GET_ENROLLMENTS } from '@/graphql/queries/enrollments';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { courseApi } from '@/lib/api';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import toast from 'react-hot-toast';
import { Users, Search, Calendar, BookOpen, GraduationCap } from 'lucide-react';
import Link from 'next/link';

const LIMIT = 15;

export default function EnrollmentsPage() {
  const user = useRecoilValue(currentUserState);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const where: any = {};
  if (statusFilter) where.status = { _eq: statusFilter };
  if (user?.role === 'student') where.student_id = { _eq: user.id };
  if (search) where._or = [
    { student: { full_name: { _ilike: `%${search}%` } } },
    { class: { name: { _ilike: `%${search}%` } } },
    { class: { course: { name: { _ilike: `%${search}%` } } } },
  ];

  const { data, loading, refetch } = useQuery(GET_ENROLLMENTS, {
    variables: { limit: LIMIT, offset: (page - 1) * LIMIT, where },
    fetchPolicy: 'cache-and-network',
  });

  const enrollments = data?.enrollments ?? [];
  const total = data?.enrollments_aggregate?.aggregate?.count ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  const handleCancel = async () => {
    if (!cancelId) return;
    setCancelling(true);
    try {
      await courseApi.patch(`/api/enrollments/${cancelId}/status`, { status: 'cancelled' });
      toast.success('Đã hủy đăng ký');
      refetch();
    } catch {
      toast.error('Hủy đăng ký thất bại');
    } finally {
      setCancelling(false);
      setCancelId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Đăng ký học</h1>
        <p className="text-gray-500 text-sm mt-1">{total} lượt đăng ký</p>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Tìm học viên, lớp học..." value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500">
          <option value="">Tất cả trạng thái</option>
          <option value="active">Đang học</option>
          <option value="pending">Chờ duyệt</option>
          <option value="completed">Hoàn thành</option>
          <option value="cancelled">Đã hủy</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex gap-4 animate-pulse">
                <div className="w-10 h-10 bg-gray-200 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/4" />
                  <div className="h-3 bg-gray-100 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : enrollments.length === 0 ? (
          <EmptyState icon={Users} title="Không có đăng ký nào" description="Chưa có lượt đăng ký nào phù hợp." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                {user?.role !== 'student' && <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Học viên</th>}
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Lớp học</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Khoá học</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Trạng thái</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Ngày đăng ký</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {enrollments.map((enroll: any) => (
                <tr key={enroll.id} className="hover:bg-gray-50 transition">
                  {user?.role !== 'student' && (
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-xs font-semibold text-primary-700">
                          {enroll.student?.full_name?.[0]}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{enroll.student?.full_name}</p>
                          <p className="text-xs text-gray-400">{enroll.student?.email}</p>
                        </div>
                      </div>
                    </td>
                  )}
                  <td className="px-6 py-4">
                    <Link href={`/classes/${enroll.class?.id}`} className="flex items-center gap-1.5 font-medium text-primary-600 hover:underline">
                      <GraduationCap size={13} />{enroll.class?.name}
                    </Link>
                  </td>
                  <td className="px-6 py-4">
                    <span className="flex items-center gap-1.5 text-gray-600">
                      <BookOpen size={13} />{enroll.class?.course?.name}
                    </span>
                  </td>
                  <td className="px-6 py-4"><StatusBadge status={enroll.status} type="enrollment" /></td>
                  <td className="px-6 py-4">
                    <span className="flex items-center gap-1.5 text-gray-500 text-xs">
                      <Calendar size={12} />{new Date(enroll.enrolled_at).toLocaleDateString('vi-VN')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {enroll.status === 'active' && (
                      <button onClick={() => setCancelId(enroll.id)}
                        className="text-xs text-red-600 hover:text-red-700 font-medium hover:underline">
                        Hủy đăng ký
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmDialog
        isOpen={!!cancelId}
        onClose={() => setCancelId(null)}
        onConfirm={handleCancel}
        message="Bạn có chắc muốn hủy đăng ký lớp học này không?"
        confirmLabel="Hủy đăng ký"
        loading={cancelling}
      />
    </div>
  );
}
