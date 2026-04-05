'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client';
import Link from 'next/link';
import { GET_COURSES } from '@/graphql/queries/courses';
import { Search, Plus, BookOpen } from 'lucide-react';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';

export default function CoursesPage() {
  const user = useRecoilValue(currentUserState);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const limit = 12;

  const where: any = { deleted_at: { _is_null: true } };
  if (search) where._or = [{ name: { _ilike: `%${search}%` } }];
  if (user?.role === 'student') where.status = { _eq: 'active' };

  const { data, loading } = useQuery(GET_COURSES, {
    variables: { limit, offset: (page - 1) * limit, where },
    fetchPolicy: 'cache-and-network',
  });

  const courses = data?.courses ?? [];
  const total = data?.courses_aggregate?.aggregate?.count ?? 0;
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Khoá học</h1>
          <p className="text-gray-500 text-sm mt-1">{total} khoá học</p>
        </div>
        {['admin', 'teacher'].includes(user?.role || '') && (
          <button className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
            <Plus size={16} />
            Thêm khoá học
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
        <input
          type="text"
          placeholder="Tìm kiếm khoá học..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((course: any) => (
            <Link key={course.id} href={`/courses/${course.id}`}>
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition p-5 cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2 bg-primary-50 rounded-lg">
                    <BookOpen className="text-primary-600" size={20} />
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium
                    ${course.status === 'active' ? 'bg-green-100 text-green-700' :
                      course.status === 'draft' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-600'}`}>
                    {course.status === 'active' ? 'Đang mở' : course.status === 'draft' ? 'Nháp' : 'Đã đóng'}
                  </span>
                </div>
                <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">{course.name}</h3>
                <p className="text-sm text-gray-500 mb-3 line-clamp-2">{course.description || 'Không có mô tả'}</p>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">{course.teacher?.full_name}</span>
                  <span className="font-semibold text-primary-600">
                    {course.price > 0 ? `${course.price.toLocaleString('vi-VN')} đ` : 'Miễn phí'}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`w-8 h-8 rounded-lg text-sm font-medium transition
                ${page === i + 1 ? 'bg-primary-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
