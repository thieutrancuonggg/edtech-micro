'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client';
import Link from 'next/link';
import { GET_CLASSES } from '@/graphql/queries/classes';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import { GraduationCap, Search, Users, Calendar, MapPin, ChevronRight } from 'lucide-react';

const LIMIT = 12;

export default function ClassesPage() {
  const user = useRecoilValue(currentUserState);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const where: any = {};
  if (statusFilter) where.status = { _eq: statusFilter };
  if (search) where._or = [
    { name: { _ilike: `%${search}%` } },
    { course: { name: { _ilike: `%${search}%` } } },
  ];
  if (user?.role === 'teacher') where.course = { teacher_id: { _eq: user.id } };

  const { data, loading } = useQuery(GET_CLASSES, {
    variables: { limit: LIMIT, offset: (page - 1) * LIMIT, where },
    fetchPolicy: 'cache-and-network',
  });

  const classes = data?.classes ?? [];
  const total = data?.classes_aggregate?.aggregate?.count ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lớp học</h1>
          <p className="text-gray-500 text-sm mt-1">{total} lớp học</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Tìm lớp học, khoá học..." value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
          <option value="">Tất cả trạng thái</option>
          <option value="upcoming">Sắp khai giảng</option>
          <option value="active">Đang học</option>
          <option value="completed">Đã kết thúc</option>
          <option value="cancelled">Đã hủy</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 p-5 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
              <div className="h-3 bg-gray-100 rounded w-full mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : classes.length === 0 ? (
        <EmptyState icon={GraduationCap} title="Không có lớp học nào" description="Chưa có lớp học nào phù hợp với bộ lọc." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((cls: any) => {
            const enrolled = cls.enrollments_aggregate?.aggregate?.count ?? 0;
            const pct = Math.round((enrolled / cls.max_students) * 100);
            return (
              <Link key={cls.id} href={`/classes/${cls.id}`}>
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-primary-200 transition p-5 cursor-pointer group">
                  <div className="flex items-start justify-between mb-3">
                    <div className="p-2 bg-primary-50 rounded-lg">
                      <GraduationCap className="text-primary-600" size={18} />
                    </div>
                    <StatusBadge status={cls.status} type="class" />
                  </div>
                  <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition mb-1 line-clamp-1">{cls.name}</h3>
                  {cls.course && <p className="text-xs text-gray-500 mb-3 line-clamp-1">{cls.course.name}</p>}
                  <div className="space-y-2 text-xs text-gray-500">
                    {cls.room && <div className="flex items-center gap-1.5"><MapPin size={11} />{cls.room}</div>}
                    {cls.start_date && (
                      <div className="flex items-center gap-1.5">
                        <Calendar size={11} />
                        {new Date(cls.start_date).toLocaleDateString('vi-VN')}
                        {cls.end_date && <> – {new Date(cls.end_date).toLocaleDateString('vi-VN')}</>}
                      </div>
                    )}
                  </div>
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-1 text-gray-500"><Users size={11} />{enrolled}/{cls.max_students} học viên</span>
                      <span className={`font-medium ${pct >= 90 ? 'text-red-600' : pct >= 70 ? 'text-yellow-600' : 'text-green-600'}`}>{pct}%</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div className={`h-1.5 rounded-full transition-all ${pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-yellow-500' : 'bg-green-500'}`}
                        style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center justify-end mt-3 text-primary-600 text-xs font-medium group-hover:gap-1 transition-all">
                    Xem chi tiết <ChevronRight size={12} className="ml-0.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
