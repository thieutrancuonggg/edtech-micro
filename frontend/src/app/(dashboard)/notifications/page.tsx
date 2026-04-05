'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client';
import { GET_NOTIFICATIONS } from '@/graphql/queries/notifications';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import { Bell, CheckCircle, XCircle, Mail, Clock } from 'lucide-react';

const LIMIT = 20;

const EVENT_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  'user.registered': { label: 'Đăng ký tài khoản', color: 'text-blue-700', bg: 'bg-blue-100' },
  'enrollment.confirmed': { label: 'Xác nhận đăng ký lớp', color: 'text-green-700', bg: 'bg-green-100' },
  'payment.received': { label: 'Xác nhận thanh toán', color: 'text-purple-700', bg: 'bg-purple-100' },
  'fee.overdue': { label: 'Nhắc học phí quá hạn', color: 'text-red-700', bg: 'bg-red-100' },
  'otp.requested': { label: 'Mã OTP', color: 'text-yellow-700', bg: 'bg-yellow-100' },
  'monthly.report.requested': { label: 'Báo cáo tháng', color: 'text-gray-700', bg: 'bg-gray-100' },
};

export default function NotificationsPage() {
  const user = useRecoilValue(currentUserState);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState('');

  const { data, loading } = useQuery(GET_NOTIFICATIONS, {
    variables: {
      limit: LIMIT,
      offset: (page - 1) * LIMIT,
      userId: user?.role === 'admin' ? undefined : user?.id,
    },
    fetchPolicy: 'cache-and-network',
  });

  const logs = (data?.notification_logs ?? []).filter((l: any) => !typeFilter || l.type === typeFilter);
  const total = data?.notification_logs_aggregate?.aggregate?.count ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Thông báo</h1>
          <p className="text-gray-500 text-sm mt-1">Lịch sử thông báo email đã gửi</p>
        </div>
        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500">
          <option value="">Tất cả loại</option>
          {Object.entries(EVENT_LABELS).map(([key, { label }]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Đã gửi thành công', value: data?.notification_logs?.filter((l: any) => l.status === 'sent').length ?? 0, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Đang chờ', value: data?.notification_logs?.filter((l: any) => l.status === 'pending').length ?? 0, icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50' },
          { label: 'Thất bại', value: data?.notification_logs?.filter((l: any) => l.status === 'failed').length ?? 0, icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}>
              <Icon size={18} className={color} />
            </div>
            <div>
              <p className="text-xs text-gray-500">{label}</p>
              <p className="text-xl font-bold text-gray-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex gap-4 animate-pulse">
                <div className="w-10 h-10 bg-gray-200 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/3" />
                  <div className="h-3 bg-gray-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : logs.length === 0 ? (
          <EmptyState icon={Bell} title="Chưa có thông báo nào" description="Hệ thống chưa gửi thông báo nào." />
        ) : (
          <div className="divide-y divide-gray-50">
            {logs.map((log: any) => {
              const typeConfig = EVENT_LABELS[log.type] || { label: log.type, color: 'text-gray-700', bg: 'bg-gray-100' };
              return (
                <div key={log.id} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50 transition">
                  <div className={`w-10 h-10 rounded-xl ${typeConfig.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                    <Mail size={16} className={typeConfig.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeConfig.bg} ${typeConfig.color}`}>{typeConfig.label}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        log.status === 'sent' ? 'bg-green-100 text-green-700' :
                        log.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {log.status === 'sent' ? '✓ Đã gửi' : log.status === 'failed' ? '✗ Thất bại' : '⏳ Chờ'}
                      </span>
                    </div>
                    <p className="font-medium text-gray-900 text-sm mb-0.5">{log.title}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <Mail size={11} /> {log.recipient_email}
                    </p>
                  </div>
                  <div className="text-xs text-gray-400 whitespace-nowrap flex-shrink-0">
                    {new Date(log.created_at).toLocaleString('vi-VN')}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
