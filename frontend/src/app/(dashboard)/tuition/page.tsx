'use client';

import { useQuery } from '@apollo/client';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import { GET_MY_FEE_RECORDS, GET_MY_TRANSACTIONS } from '@/graphql/queries/tuition';
import { CreditCard, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

const statusLabel: Record<string, { label: string; class: string }> = {
  pending: { label: 'Chờ thanh toán', class: 'bg-yellow-100 text-yellow-700' },
  partial: { label: 'Thanh toán một phần', class: 'bg-blue-100 text-blue-700' },
  paid: { label: 'Đã thanh toán', class: 'bg-green-100 text-green-700' },
  overdue: { label: 'Quá hạn', class: 'bg-red-100 text-red-700' },
  waived: { label: 'Miễn giảm', class: 'bg-purple-100 text-purple-700' },
};

export default function TuitionPage() {
  const user = useRecoilValue(currentUserState);

  const { data: feeData, loading: feeLoading } = useQuery(GET_MY_FEE_RECORDS, {
    variables: { studentId: user?.id, limit: 20, offset: 0 },
    skip: !user?.id,
    fetchPolicy: 'cache-and-network',
  });

  const { data: txData, loading: txLoading } = useQuery(GET_MY_TRANSACTIONS, {
    variables: { studentId: user?.id, limit: 10, offset: 0 },
    skip: !user?.id,
    fetchPolicy: 'cache-and-network',
  });

  const feeRecords = feeData?.fee_records ?? [];
  const transactions = txData?.transactions ?? [];
  const totalDebt = feeRecords
    .filter((r: any) => r.status !== 'paid' && r.status !== 'waived')
    .reduce((sum: number, r: any) => sum + (r.amount - r.paid_amount), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Học phí</h1>
        <p className="text-gray-500 text-sm mt-1">Quản lý học phí và thanh toán</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <AlertCircle className="text-red-500" size={20} />
            <span className="text-sm text-gray-500">Còn nợ</span>
          </div>
          <p className="text-2xl font-bold text-red-600">{totalDebt.toLocaleString('vi-VN')} đ</p>
        </div>
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="text-yellow-500" size={20} />
            <span className="text-sm text-gray-500">Chờ thanh toán</span>
          </div>
          <p className="text-2xl font-bold text-yellow-600">
            {feeRecords.filter((r: any) => r.status === 'pending' || r.status === 'overdue').length}
          </p>
        </div>
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="text-green-500" size={20} />
            <span className="text-sm text-gray-500">Đã thanh toán</span>
          </div>
          <p className="text-2xl font-bold text-green-600">
            {txData?.transactions_aggregate?.aggregate?.sum?.amount?.toLocaleString('vi-VN') ?? 0} đ
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="p-5 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Danh sách học phí</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                {['Khoản thu', 'Lớp học', 'Số tiền', 'Đã trả', 'Hạn', 'Trạng thái'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {feeLoading ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">Đang tải...</td></tr>
              ) : feeRecords.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">Chưa có dữ liệu học phí</td></tr>
              ) : feeRecords.map((record: any) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{record.fee_plan?.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{record.fee_plan?.class?.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{record.amount.toLocaleString('vi-VN')} đ</td>
                  <td className="px-4 py-3 text-sm text-green-600">{record.paid_amount.toLocaleString('vi-VN')} đ</td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {record.due_date ? format(new Date(record.due_date), 'dd/MM/yyyy', { locale: vi }) : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusLabel[record.status]?.class}`}>
                      {statusLabel[record.status]?.label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="p-5 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Lịch sử giao dịch</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                {['Ngày', 'Số tiền', 'Phương thức', 'Mã GD', 'Trạng thái'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {transactions.map((tx: any) => (
                <tr key={tx.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {tx.paid_at ? format(new Date(tx.paid_at), 'dd/MM/yyyy HH:mm', { locale: vi }) : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{tx.amount.toLocaleString('vi-VN')} đ</td>
                  <td className="px-4 py-3 text-sm text-gray-600 capitalize">{tx.method}</td>
                  <td className="px-4 py-3 text-sm font-mono text-gray-500">{tx.ref_no}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium
                      ${tx.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {tx.status === 'completed' ? 'Hoàn thành' : 'Đang xử lý'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
