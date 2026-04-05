'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client';
import { GET_CLASSES } from '@/graphql/queries/classes';
import { GET_ATTENDANCE_BY_CLASS_DATE } from '@/graphql/queries/attendance';
import { EmptyState } from '@/components/ui/EmptyState';
import { courseApi } from '@/lib/api';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import toast from 'react-hot-toast';
import { ClipboardList, CheckCircle, XCircle, Clock, Save } from 'lucide-react';

export default function AttendancePage() {
  const user = useRecoilValue(currentUserState);
  const [selectedClass, setSelectedClass] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceData, setAttendanceData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const { data: classesData } = useQuery(GET_CLASSES, {
    variables: {
      limit: 100, offset: 0,
      where: user?.role === 'teacher' ? { course: { teacher_id: { _eq: user.id } }, status: { _eq: 'active' } } : { status: { _eq: 'active' } },
    },
  });

  const { data: attData, loading: attLoading, refetch } = useQuery(GET_ATTENDANCE_BY_CLASS_DATE, {
    variables: { classId: selectedClass, classDate: date },
    skip: !selectedClass,
  });

  const enrollments = attData?.enrollments ?? [];
  const stats = {
    present: enrollments.filter((e: any) => (attendanceData[e.id] || e.attendances?.[0]?.status) === 'present').length,
    absent: enrollments.filter((e: any) => (attendanceData[e.id] || e.attendances?.[0]?.status) === 'absent').length,
    late: enrollments.filter((e: any) => (attendanceData[e.id] || e.attendances?.[0]?.status) === 'late').length,
  };

  const setStatus = (enrollId: string, status: string) => {
    setAttendanceData((prev) => ({ ...prev, [enrollId]: status }));
  };

  const markAll = (status: string) => {
    const next: Record<string, string> = {};
    enrollments.forEach((e: any) => { next[e.id] = status; });
    setAttendanceData(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const records = enrollments.map((e: any) => ({
        enrollment_id: e.id,
        class_date: date,
        status: attendanceData[e.id] || e.attendances?.[0]?.status || 'present',
        note: '',
      }));
      await courseApi.post('/api/attendance/bulk', { records });
      toast.success('Lưu điểm danh thành công');
      refetch();
    } catch {
      toast.error('Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const STATUS_CONFIG = [
    { value: 'present', label: 'Có mặt', icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50 border-green-300' },
    { value: 'absent', label: 'Vắng mặt', icon: XCircle, color: 'text-red-600', bg: 'bg-red-50 border-red-300' },
    { value: 'late', label: 'Đi muộn', icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-300' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Điểm danh</h1>
        <p className="text-gray-500 text-sm mt-1">Quản lý điểm danh học viên theo buổi học</p>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-48">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Lớp học</label>
            <select value={selectedClass} onChange={(e) => { setSelectedClass(e.target.value); setAttendanceData({}); }}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500">
              <option value="">Chọn lớp học...</option>
              {(classesData?.classes ?? []).map((cls: any) => (
                <option key={cls.id} value={cls.id}>{cls.name} — {cls.course?.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Ngày điểm danh</label>
            <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setAttendanceData({}); }}
              className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
        </div>
      </div>

      {!selectedClass ? (
        <EmptyState icon={ClipboardList} title="Chọn lớp học để điểm danh" description="Vui lòng chọn lớp học và ngày từ bộ lọc phía trên." />
      ) : attLoading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400">Đang tải...</div>
      ) : enrollments.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Lớp học chưa có học viên" description="Không có học viên đang học trong lớp này." />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Stats bar */}
          <div className="flex items-center gap-6 p-5 border-b border-gray-100 bg-gray-50">
            <span className="text-sm text-gray-600 font-medium">{enrollments.length} học viên</span>
            <span className="flex items-center gap-1.5 text-sm text-green-700 font-medium"><CheckCircle size={14} />{stats.present} có mặt</span>
            <span className="flex items-center gap-1.5 text-sm text-red-600 font-medium"><XCircle size={14} />{stats.absent} vắng</span>
            <span className="flex items-center gap-1.5 text-sm text-yellow-600 font-medium"><Clock size={14} />{stats.late} muộn</span>
            <div className="ml-auto flex gap-2">
              <button onClick={() => markAll('present')} className="text-xs px-3 py-1.5 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition font-medium">
                Tất cả có mặt
              </button>
              <button onClick={() => markAll('absent')} className="text-xs px-3 py-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition font-medium">
                Tất cả vắng
              </button>
            </div>
          </div>

          <div className="divide-y divide-gray-50">
            {enrollments.map((enroll: any, idx: number) => {
              const currentStatus = attendanceData[enroll.id] || enroll.attendances?.[0]?.status || 'present';
              return (
                <div key={enroll.id} className="flex items-center gap-4 px-6 py-3.5">
                  <span className="w-6 text-xs text-gray-400 text-right">{idx + 1}</span>
                  <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-sm font-semibold text-primary-700 flex-shrink-0">
                    {enroll.student?.full_name?.[0]}
                  </div>
                  <p className="flex-1 text-sm font-medium text-gray-900">{enroll.student?.full_name}</p>
                  <div className="flex items-center gap-2">
                    {STATUS_CONFIG.map(({ value, label, icon: Icon, color, bg }) => (
                      <button key={value} onClick={() => setStatus(enroll.id, value)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                          currentStatus === value ? `${bg} ${color}` : 'border-gray-200 text-gray-400 hover:border-gray-300 hover:text-gray-500'
                        }`}>
                        <Icon size={13} />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-5 border-t border-gray-100 flex justify-end">
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-60">
              <Save size={15} />
              {saving ? 'Đang lưu...' : 'Lưu điểm danh'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
