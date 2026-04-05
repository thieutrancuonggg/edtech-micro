'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@apollo/client';
import Link from 'next/link';
import { GET_COURSE_BY_ID } from '@/graphql/queries/courses';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { courseApi } from '@/lib/api';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import toast from 'react-hot-toast';
import {
  ArrowLeft, BookOpen, Users, Calendar, Plus, Edit, MapPin,
  Clock, ChevronRight, GraduationCap,
} from 'lucide-react';

const DAY_NAMES = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useRecoilValue(currentUserState);
  const canEdit = ['admin', 'teacher'].includes(user?.role || '');

  const [showClassModal, setShowClassModal] = useState(false);
  const [classForm, setClassForm] = useState({ name: '', start_date: '', end_date: '', max_students: 30, room: '' });
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, refetch } = useQuery(GET_COURSE_BY_ID, { variables: { id } });
  const course = data?.courses_by_pk;

  const handleCreateClass = async () => {
    try {
      setSubmitting(true);
      await courseApi.post('/api/classes', { ...classForm, course_id: id });
      toast.success('Tạo lớp học thành công');
      setShowClassModal(false);
      setClassForm({ name: '', start_date: '', end_date: '', max_students: 30, room: '' });
      refetch();
    } catch {
      toast.error('Tạo lớp học thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/3" />
        <div className="h-32 bg-gray-100 rounded-xl" />
        <div className="h-64 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  if (!course) return <div className="text-center py-16 text-gray-500">Không tìm thấy khoá học</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg transition">
          <ArrowLeft size={18} className="text-gray-600" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link href="/courses" className="hover:text-primary-600">Khoá học</Link>
            <ChevronRight size={14} />
            <span>{course.name}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{course.name}</h1>
        </div>
        {canEdit && (
          <Link href={`/courses/${id}/edit`}
            className="flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition">
            <Edit size={15} /> Chỉnh sửa
          </Link>
        )}
      </div>

      {/* Info card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <BookOpen className="text-primary-600" size={28} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap mb-2">
              <StatusBadge status={course.status} type="course" />
              {course.subject && <span className="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full font-medium">{course.subject}</span>}
              {course.level && <span className="text-xs px-2.5 py-1 bg-purple-50 text-purple-700 rounded-full font-medium">{course.level}</span>}
            </div>
            <p className="text-gray-600 text-sm mb-4">{course.description || 'Chưa có mô tả'}</p>
            <div className="flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <Users size={15} className="text-gray-400" />
                <span>Giảng viên: <strong className="text-gray-900">{course.teacher?.full_name}</strong></span>
              </div>
              <div className="text-primary-600 font-bold text-lg">
                {course.price > 0 ? `${course.price.toLocaleString('vi-VN')} đ` : 'Miễn phí'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Classes */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <GraduationCap size={18} className="text-gray-500" />
            <h2 className="font-semibold text-gray-900">Lớp học ({course.classes?.length ?? 0})</h2>
          </div>
          {canEdit && (
            <button onClick={() => setShowClassModal(true)}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
              <Plus size={15} /> Thêm lớp
            </button>
          )}
        </div>

        {course.classes?.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            <GraduationCap size={32} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">Chưa có lớp học nào</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {course.classes?.map((cls: any) => {
              const enrolled = cls.enrollments_aggregate?.aggregate?.count ?? 0;
              const schedules: any[] = cls.schedule || [];
              return (
                <Link key={cls.id} href={`/classes/${cls.id}`}
                  className="flex items-center gap-4 p-5 hover:bg-gray-50 transition group">
                  <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <GraduationCap size={18} className="text-primary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900 group-hover:text-primary-600 transition">{cls.name}</span>
                      <StatusBadge status={cls.status} type="class" />
                    </div>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      {cls.room && <span className="flex items-center gap-1"><MapPin size={11} />{cls.room}</span>}
                      {schedules.length > 0 && (
                        <span className="flex items-center gap-1">
                          <Clock size={11} />
                          {schedules.map((s: any) => DAY_NAMES[s.dayOfWeek]).join(', ')}
                        </span>
                      )}
                      {cls.start_date && (
                        <span className="flex items-center gap-1">
                          <Calendar size={11} />
                          {new Date(cls.start_date).toLocaleDateString('vi-VN')}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold text-gray-900">{enrolled}/{cls.max_students}</p>
                    <p className="text-xs text-gray-400">học viên</p>
                  </div>
                  <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-400 transition" />
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Create class modal */}
      <Modal isOpen={showClassModal} onClose={() => setShowClassModal(false)} title="Thêm lớp học" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Tên lớp <span className="text-red-500">*</span></label>
            <input type="text" value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
              placeholder="VD: Lớp A1 - Buổi tối" className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Ngày khai giảng</label>
              <input type="date" value={classForm.start_date} onChange={(e) => setClassForm({ ...classForm, start_date: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Ngày kết thúc</label>
              <input type="date" value={classForm.end_date} onChange={(e) => setClassForm({ ...classForm, end_date: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Sĩ số tối đa</label>
              <input type="number" min={1} max={100} value={classForm.max_students}
                onChange={(e) => setClassForm({ ...classForm, max_students: Number(e.target.value) })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Phòng học</label>
              <input type="text" value={classForm.room} onChange={(e) => setClassForm({ ...classForm, room: e.target.value })}
                placeholder="VD: Phòng 101" className="input-field" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setShowClassModal(false)} className="flex-1 btn-secondary">Hủy</button>
            <button onClick={handleCreateClass} disabled={!classForm.name || submitting} className="flex-1 btn-primary">
              {submitting ? 'Đang tạo...' : 'Tạo lớp học'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
