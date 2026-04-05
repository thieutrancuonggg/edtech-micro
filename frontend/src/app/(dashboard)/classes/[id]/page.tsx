'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@apollo/client';
import Link from 'next/link';
import { GET_CLASS_BY_ID } from '@/graphql/queries/classes';
import { GET_ATTENDANCE_BY_CLASS_DATE } from '@/graphql/queries/attendance';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { courseApi } from '@/lib/api';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import toast from 'react-hot-toast';
import {
  ArrowLeft, ChevronRight, Users, Calendar, MapPin, Plus,
  GraduationCap, ClipboardList, Star, CheckCircle, XCircle, Clock,
} from 'lucide-react';

type Tab = 'students' | 'attendance' | 'grades';

export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useRecoilValue(currentUserState);
  const canManage = ['admin', 'teacher'].includes(user?.role || '');

  const [tab, setTab] = useState<Tab>('students');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceData, setAttendanceData] = useState<Record<string, { status: string; note: string }>>({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [enrollEmail, setEnrollEmail] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  const { data, loading, refetch } = useQuery(GET_CLASS_BY_ID, { variables: { id } });
  const { data: attData, loading: attLoading, refetch: refetchAtt } = useQuery(GET_ATTENDANCE_BY_CLASS_DATE, {
    variables: { classId: id, classDate: attendanceDate },
    skip: tab !== 'attendance',
  });

  const cls = data?.classes_by_pk;
  const enrollments = cls?.enrollments ?? [];

  const initAttendance = () => {
    const init: Record<string, { status: string; note: string }> = {};
    (attData?.enrollments ?? []).forEach((e: any) => {
      const existing = e.attendances?.[0];
      init[e.id] = { status: existing?.status || 'present', note: existing?.note || '' };
    });
    setAttendanceData(init);
  };

  const handleSaveAttendance = async () => {
    setSavingAttendance(true);
    try {
      const records = (attData?.enrollments ?? []).map((e: any) => ({
        enrollment_id: e.id,
        class_date: attendanceDate,
        status: attendanceData[e.id]?.status || 'present',
        note: attendanceData[e.id]?.note || '',
      }));
      await courseApi.post('/api/attendance/bulk', { records });
      toast.success('Lưu điểm danh thành công');
      refetchAtt();
    } catch {
      toast.error('Lưu điểm danh thất bại');
    } finally {
      setSavingAttendance(false);
    }
  };

  const handleEnroll = async () => {
    if (!enrollEmail.trim()) return;
    setEnrolling(true);
    try {
      await courseApi.post('/api/enrollments', { class_id: id, email: enrollEmail });
      toast.success('Đăng ký học viên thành công');
      setShowEnrollModal(false);
      setEnrollEmail('');
      refetch();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Đăng ký thất bại');
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 bg-gray-200 rounded w-1/3" />
      <div className="h-32 bg-gray-100 rounded-xl" />
    </div>
  );
  if (!cls) return <div className="text-center py-16 text-gray-500">Không tìm thấy lớp học</div>;

  const tabs = [
    { id: 'students' as Tab, label: 'Học viên', icon: Users, count: enrollments.length },
    { id: 'attendance' as Tab, label: 'Điểm danh', icon: ClipboardList },
    { id: 'grades' as Tab, label: 'Bảng điểm', icon: Star },
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb & header */}
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg transition">
          <ArrowLeft size={18} className="text-gray-600" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link href="/classes" className="hover:text-primary-600">Lớp học</Link>
            <ChevronRight size={14} />
            <span>{cls.name}</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{cls.name}</h1>
            <StatusBadge status={cls.status} type="class" />
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex flex-wrap gap-6 text-sm text-gray-600">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Khoá học</p>
            <Link href={`/courses/${cls.course?.id}`} className="font-medium text-primary-600 hover:underline">
              {cls.course?.name}
            </Link>
          </div>
          {cls.room && (
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Phòng học</p>
              <p className="font-medium flex items-center gap-1"><MapPin size={13} />{cls.room}</p>
            </div>
          )}
          {cls.start_date && (
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Thời gian</p>
              <p className="font-medium flex items-center gap-1">
                <Calendar size={13} />
                {new Date(cls.start_date).toLocaleDateString('vi-VN')}
                {cls.end_date && <> – {new Date(cls.end_date).toLocaleDateString('vi-VN')}</>}
              </p>
            </div>
          )}
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Sĩ số</p>
            <p className="font-medium flex items-center gap-1"><Users size={13} />{enrollments.length}/{cls.max_students}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Giảng viên</p>
            <p className="font-medium">{cls.course?.teacher?.full_name}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition ${
                  tab === t.id ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}>
                <Icon size={16} />
                {t.label}
                {t.count !== undefined && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab === t.id ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-500'}`}>
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Students tab */}
        {tab === 'students' && (
          <div>
            {canManage && (
              <div className="p-4 border-b border-gray-50 flex justify-end">
                <button onClick={() => setShowEnrollModal(true)}
                  className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
                  <Plus size={15} /> Thêm học viên
                </button>
              </div>
            )}
            {enrollments.length === 0 ? (
              <EmptyState icon={Users} title="Chưa có học viên" description="Lớp học chưa có học viên nào đăng ký." />
            ) : (
              <div className="divide-y divide-gray-50">
                {enrollments.map((enroll: any) => (
                  <div key={enroll.id} className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition">
                    <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-primary-700 font-semibold text-sm">{enroll.student?.full_name?.[0]}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm">{enroll.student?.full_name}</p>
                      <p className="text-xs text-gray-500">{enroll.student?.email}</p>
                    </div>
                    <StatusBadge status={enroll.status} type="enrollment" />
                    <p className="text-xs text-gray-400">{new Date(enroll.enrolled_at).toLocaleDateString('vi-VN')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Attendance tab */}
        {tab === 'attendance' && (
          <div>
            <div className="p-4 border-b border-gray-50 flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">Ngày:</label>
                <input type="date" value={attendanceDate}
                  onChange={(e) => { setAttendanceDate(e.target.value); setAttendanceData({}); }}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
              </div>
              {canManage && (
                <button onClick={() => { initAttendance(); }} className="text-sm text-primary-600 hover:underline">
                  Khởi tạo từ dữ liệu đã lưu
                </button>
              )}
            </div>
            {attLoading ? (
              <div className="p-8 text-center text-gray-400 text-sm">Đang tải...</div>
            ) : (attData?.enrollments ?? []).length === 0 ? (
              <EmptyState icon={ClipboardList} title="Không có học viên" description="Lớp học chưa có học viên đang học." />
            ) : (
              <>
                <div className="divide-y divide-gray-50">
                  {(attData?.enrollments ?? []).map((enroll: any) => {
                    const current = attendanceData[enroll.id] || { status: enroll.attendances?.[0]?.status || 'present', note: '' };
                    return (
                      <div key={enroll.id} className="flex items-center gap-4 px-6 py-3">
                        <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 text-sm font-semibold text-gray-600">
                          {enroll.student?.full_name?.[0]}
                        </div>
                        <p className="flex-1 text-sm font-medium text-gray-900">{enroll.student?.full_name}</p>
                        {canManage ? (
                          <div className="flex items-center gap-2">
                            {[
                              { value: 'present', icon: CheckCircle, color: 'text-green-600', label: 'Có mặt' },
                              { value: 'absent', icon: XCircle, color: 'text-red-500', label: 'Vắng' },
                              { value: 'late', icon: Clock, color: 'text-yellow-500', label: 'Muộn' },
                            ].map(({ value, icon: Icon, color, label }) => (
                              <button key={value}
                                onClick={() => setAttendanceData((prev) => ({ ...prev, [enroll.id]: { ...prev[enroll.id], status: value } }))}
                                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                                  current.status === value ? `${color} bg-opacity-10 border-current` : 'text-gray-400 border-gray-200 hover:border-gray-300'
                                }`}>
                                <Icon size={13} className={current.status === value ? color : ''} />
                                {label}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <StatusBadge status={enroll.attendances?.[0]?.status || 'absent'} type="enrollment" />
                        )}
                      </div>
                    );
                  })}
                </div>
                {canManage && (
                  <div className="p-4 border-t border-gray-100 flex justify-end">
                    <button onClick={handleSaveAttendance} disabled={savingAttendance}
                      className="btn-primary">
                      {savingAttendance ? 'Đang lưu...' : 'Lưu điểm danh'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Grades tab */}
        {tab === 'grades' && (
          <div>
            {enrollments.length === 0 ? (
              <EmptyState icon={Star} title="Chưa có bảng điểm" description="Lớp học chưa có học viên nào." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Học viên</th>
                      <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Điểm GK</th>
                      <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Điểm CK</th>
                      <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">TB</th>
                      <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Xếp loại</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {enrollments.map((enroll: any) => {
                      const grades = enroll.grades ?? [];
                      const midterm = grades.find((g: any) => g.grade_type === 'midterm');
                      const final = grades.find((g: any) => g.grade_type === 'final');
                      const avg = midterm && final ? ((midterm.score / midterm.max_score + final.score / final.max_score) / 2 * 10).toFixed(1) : null;
                      return (
                        <tr key={enroll.id} className="hover:bg-gray-50 transition">
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center text-xs font-semibold text-primary-700">
                                {enroll.student?.full_name?.[0]}
                              </div>
                              <span className="font-medium text-gray-900">{enroll.student?.full_name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-700">{midterm ? `${midterm.score}/${midterm.max_score}` : '—'}</td>
                          <td className="px-4 py-3 text-gray-700">{final ? `${final.score}/${final.max_score}` : '—'}</td>
                          <td className="px-4 py-3 font-semibold text-gray-900">{avg || '—'}</td>
                          <td className="px-4 py-3">
                            {avg ? (
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                Number(avg) >= 8 ? 'bg-green-100 text-green-700' :
                                Number(avg) >= 6.5 ? 'bg-blue-100 text-blue-700' :
                                Number(avg) >= 5 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                              }`}>
                                {Number(avg) >= 8 ? 'Giỏi' : Number(avg) >= 6.5 ? 'Khá' : Number(avg) >= 5 ? 'TB' : 'Yếu'}
                              </span>
                            ) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Enroll modal */}
      <Modal isOpen={showEnrollModal} onClose={() => setShowEnrollModal(false)} title="Thêm học viên" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email học viên</label>
            <input type="email" value={enrollEmail} onChange={(e) => setEnrollEmail(e.target.value)}
              placeholder="student@example.com" className="input-field" />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowEnrollModal(false)} className="flex-1 btn-secondary">Hủy</button>
            <button onClick={handleEnroll} disabled={!enrollEmail || enrolling} className="flex-1 btn-primary">
              {enrolling ? 'Đang thêm...' : 'Thêm học viên'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
