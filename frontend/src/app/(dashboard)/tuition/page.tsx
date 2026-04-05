'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import { GET_MY_FEE_RECORDS, GET_MY_TRANSACTIONS } from '@/graphql/queries/tuition';
import { Modal } from '@/components/ui/Modal';
import { tuitionApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { CreditCard, Clock, CheckCircle, AlertCircle, Wallet, Smartphone, Building2 } from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

const statusConfig: Record<string, { label: string; class: string }> = {
  pending: { label: 'Chờ thanh toán', class: 'bg-yellow-100 text-yellow-700' },
  partial: { label: 'Thanh toán một phần', class: 'bg-blue-100 text-blue-700' },
  paid: { label: 'Đã thanh toán', class: 'bg-green-100 text-green-700' },
  overdue: { label: 'Quá hạn', class: 'bg-red-100 text-red-700' },
  waived: { label: 'Miễn giảm', class: 'bg-purple-100 text-purple-700' },
};

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Tiền mặt', icon: Wallet },
  { value: 'bank_transfer', label: 'Chuyển khoản', icon: Building2 },
  { value: 'momo', label: 'MoMo', icon: Smartphone },
  { value: 'vnpay', label: 'VNPay', icon: CreditCard },
];

export default function TuitionPage() {
  const user = useRecoilValue(currentUserState);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [payForm, setPayForm] = useState({ amount: '', method: 'cash', note: '' });
  const [paying, setPaying] = useState(false);

  const { data: feeData, loading: feeLoading, refetch } = useQuery(GET_MY_FEE_RECORDS, {
    variables: { studentId: user?.id, limit: 20, offset: 0 },
    skip: !user?.id,
    fetchPolicy: 'cache-and-network',
  });

  const { data: txData, refetch: refetchTx } = useQuery(GET_MY_TRANSACTIONS, {
    variables: { studentId: user?.id, limit: 20, offset: 0 },
    skip: !user?.id,
    fetchPolicy: 'cache-and-network',
  });

  const feeRecords = feeData?.fee_records ?? [];
  const transactions = txData?.transactions ?? [];

  const totalDebt = feeRecords
    .filter((r: any) => r.status !== 'paid' && r.status !== 'waived')
    .reduce((sum: number, r: any) => sum + Math.max(0, r.amount - r.paid_amount), 0);

  const totalPaid = txData?.transactions_aggregate?.aggregate?.sum?.amount ?? 0;
  const pendingCount = feeRecords.filter((r: any) => r.status === 'pending' || r.status === 'overdue').length;

  const openPayModal = (record: any) => {
    const remaining = record.amount - record.paid_amount;
    setSelectedRecord(record);
    setPayForm({ amount: String(remaining), method: 'cash', note: '' });
  };

  const handlePay = async () => {
    if (!selectedRecord) return;
    const amount = Number(payForm.amount);
    const remaining = selectedRecord.amount - selectedRecord.paid_amount;
    if (!amount || amount <= 0) return toast.error('Số tiền không hợp lệ');
    if (amount > remaining) return toast.error(`Số tiền vượt quá còn lại (${remaining.toLocaleString('vi-VN')} đ)`);
    setPaying(true);
    try {
      await tuitionApi.post('/api/transactions', {
        fee_record_id: selectedRecord.id,
        student_id: user?.id,
        amount,
        method: payForm.method,
        note: payForm.note || undefined,
      });
      toast.success('Thanh toán thành công');
      setSelectedRecord(null);
      refetch();
      refetchTx();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Thanh toán thất bại');
    } finally {
      setPaying(false);
    }
  };

  const canPay = (record: any) =>
    record.status !== 'paid' && record.status !== 'waived';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Học phí</h1>
        <p className="text-gray-500 text-sm mt-1">Quản lý học phí và thanh toán</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-red-50 rounded-lg flex items-center justify-center">
              <AlertCircle className="text-red-500" size={18} />
            </div>
            <span className="text-sm text-gray-500 font-medium">Còn nợ</span>
          </div>
          <p className="text-2xl font-bold text-red-600">{totalDebt.toLocaleString('vi-VN')} đ</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-yellow-50 rounded-lg flex items-center justify-center">
              <Clock className="text-yellow-500" size={18} />
            </div>
            <span className="text-sm text-gray-500 font-medium">Chờ thanh toán</span>
          </div>
          <p className="text-2xl font-bold text-yellow-600">{pendingCount} khoản</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-green-50 rounded-lg flex items-center justify-center">
              <CheckCircle className="text-green-500" size={18} />
            </div>
            <span className="text-sm text-gray-500 font-medium">Đã thanh toán</span>
          </div>
          <p className="text-2xl font-bold text-green-600">{totalPaid.toLocaleString('vi-VN')} đ</p>
        </div>
      </div>

      {/* Fee records table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Danh sách học phí</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Khoản thu', 'Lớp học', 'Số tiền', 'Đã trả', 'Còn lại', 'Hạn', 'Trạng thái', ''].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {feeLoading ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-400">Đang tải...</td></tr>
              ) : feeRecords.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-400">Chưa có dữ liệu học phí</td></tr>
              ) : feeRecords.map((record: any) => {
                const remaining = record.amount - record.paid_amount;
                const pct = record.amount > 0 ? Math.round((record.paid_amount / record.amount) * 100) : 0;
                return (
                  <tr key={record.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 font-medium text-gray-900">{record.fee_plan?.name}</td>
                    <td className="px-4 py-3 text-gray-600">{record.fee_plan?.class?.name}</td>
                    <td className="px-4 py-3 text-gray-900">{record.amount.toLocaleString('vi-VN')} đ</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-100 rounded-full h-1.5 min-w-[60px]">
                          <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-green-600 whitespace-nowrap">{record.paid_amount.toLocaleString('vi-VN')} đ</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-red-600">
                      {remaining > 0 ? `${remaining.toLocaleString('vi-VN')} đ` : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {record.due_date ? format(new Date(record.due_date), 'dd/MM/yyyy', { locale: vi }) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusConfig[record.status]?.class}`}>
                        {statusConfig[record.status]?.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canPay(record) && (
                        <button onClick={() => openPayModal(record)}
                          className="text-xs bg-primary-600 hover:bg-primary-700 text-white px-3 py-1.5 rounded-lg font-medium transition">
                          Thanh toán
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction history */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Lịch sử giao dịch</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Ngày thanh toán', 'Khoản thu', 'Số tiền', 'Phương thức', 'Mã GD', 'Trạng thái'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {transactions.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">Chưa có giao dịch nào</td></tr>
              ) : transactions.map((tx: any) => (
                <tr key={tx.id} className="hover:bg-gray-50 transition">
                  <td className="px-4 py-3 text-gray-600">
                    {tx.paid_at ? format(new Date(tx.paid_at), 'dd/MM/yyyy HH:mm', { locale: vi }) : '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{tx.fee_record?.fee_plan?.name ?? '—'}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">{tx.amount.toLocaleString('vi-VN')} đ</td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2.5 py-1 bg-gray-100 text-gray-700 rounded-full capitalize">
                      {PAYMENT_METHODS.find((m) => m.value === tx.method)?.label ?? tx.method}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-400">{tx.ref_no ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                      tx.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {tx.status === 'completed' ? 'Hoàn thành' : 'Đang xử lý'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment modal */}
      <Modal isOpen={!!selectedRecord} onClose={() => setSelectedRecord(null)} title="Thanh toán học phí" size="sm">
        {selectedRecord && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Khoản thu</span>
                <span className="font-medium text-gray-900">{selectedRecord.fee_plan?.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Tổng phí</span>
                <span className="text-gray-900">{selectedRecord.amount.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Đã trả</span>
                <span className="text-green-600">{selectedRecord.paid_amount.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between text-sm border-t border-gray-200 pt-2 mt-2">
                <span className="text-gray-700 font-medium">Còn lại</span>
                <span className="text-red-600 font-bold">
                  {(selectedRecord.amount - selectedRecord.paid_amount).toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Số tiền thanh toán <span className="text-red-500">*</span></label>
              <input type="number" min={1} max={selectedRecord.amount - selectedRecord.paid_amount}
                value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="input-field" placeholder="Nhập số tiền" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Phương thức thanh toán</label>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_METHODS.map(({ value, label, icon: Icon }) => (
                  <button key={value} type="button" onClick={() => setPayForm({ ...payForm, method: value })}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition ${
                      payForm.method === value
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                    }`}>
                    <Icon size={15} />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Ghi chú</label>
              <input type="text" value={payForm.note} onChange={(e) => setPayForm({ ...payForm, note: e.target.value })}
                className="input-field" placeholder="Tuỳ chọn..." />
            </div>

            <div className="flex gap-3 pt-1">
              <button onClick={() => setSelectedRecord(null)} className="flex-1 btn-secondary">Hủy</button>
              <button onClick={handlePay} disabled={paying || !payForm.amount} className="flex-1 btn-primary">
                {paying ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
