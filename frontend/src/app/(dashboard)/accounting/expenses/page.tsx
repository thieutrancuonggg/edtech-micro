'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client';
import { GET_EXPENSE_RECORDS } from '@/graphql/queries/accounting';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { accountingApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { TrendingDown, Plus, Search, Filter, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

const CATEGORIES = ['Lương nhân viên', 'Thuê mặt bằng', 'Điện nước', 'Tài liệu giáo học', 'Thiết bị', 'Marketing', 'Khác'];
const LIMIT = 15;

export default function ExpensesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [month, setMonth] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ amount: '', category: 'Lương nhân viên', description: '', date: new Date().toISOString().split('T')[0] });

  const where: any = {};
  if (categoryFilter) where.category = { _eq: categoryFilter };
  if (month) {
    const [y, m] = month.split('-');
    where.date = { _gte: `${y}-${m}-01`, _lte: `${y}-${m}-31` };
  }
  if (search) where.description = { _ilike: `%${search}%` };

  const { data, loading, refetch } = useQuery(GET_EXPENSE_RECORDS, {
    variables: { limit: LIMIT, offset: (page - 1) * LIMIT, where },
    fetchPolicy: 'cache-and-network',
  });

  const records = data?.expense_records ?? [];
  const total = data?.expense_records_aggregate?.aggregate?.count ?? 0;
  const totalAmount = data?.expense_records_aggregate?.aggregate?.sum?.amount ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  const handleSubmit = async () => {
    if (!form.amount || !form.date) return toast.error('Vui lòng điền đầy đủ');
    setSubmitting(true);
    try {
      await accountingApi.post('/api/expenses', { ...form, amount: Number(form.amount) });
      toast.success('Thêm khoản chi thành công');
      setShowModal(false);
      setForm({ amount: '', category: 'Lương nhân viên', description: '', date: new Date().toISOString().split('T')[0] });
      refetch();
    } catch {
      toast.error('Thêm khoản chi thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(records.map((r: any) => ({
      'Ngày': new Date(r.date).toLocaleDateString('vi-VN'),
      'Danh mục': r.category,
      'Mô tả': r.description,
      'Số tiền': r.amount,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Chi phí');
    XLSX.writeFile(wb, `chi-phi-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Chi phí</h1>
          <p className="text-gray-500 text-sm mt-1">Quản lý các khoản chi của trung tâm</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportExcel} className="flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition">
            <Download size={15} /> Xuất Excel
          </button>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
            <Plus size={15} /> Thêm khoản chi
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-red-500 to-rose-600 rounded-2xl p-5 text-white">
          <div className="flex items-center gap-3 mb-2">
            <TrendingDown size={20} />
            <span className="text-sm font-medium opacity-90">Tổng chi phí (đang lọc)</span>
          </div>
          <p className="text-2xl font-bold">{totalAmount.toLocaleString('vi-VN')} đ</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <p className="text-sm text-gray-500 mb-1">Số giao dịch</p>
          <p className="text-2xl font-bold text-gray-900">{total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <p className="text-sm text-gray-500 mb-1">TB mỗi giao dịch</p>
          <p className="text-2xl font-bold text-gray-900">{total > 0 ? Math.round(totalAmount / total).toLocaleString('vi-VN') : 0} đ</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Tìm theo mô tả..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
        <select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500">
          <option value="">Tất cả danh mục</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex items-center gap-2">
          <Filter size={15} className="text-gray-400" />
          <input type="month" value={month} onChange={(e) => { setMonth(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />)}</div>
        ) : records.length === 0 ? (
          <EmptyState icon={TrendingDown} title="Chưa có khoản chi nào" description="Thêm khoản chi để bắt đầu quản lý." action={
            <button onClick={() => setShowModal(true)} className="mt-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition">Thêm khoản chi</button>
          } />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Ngày</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Danh mục</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Mô tả</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase text-right">Số tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {records.map((r: any) => (
                <tr key={r.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4 text-gray-600 whitespace-nowrap">{new Date(r.date).toLocaleDateString('vi-VN')}</td>
                  <td className="px-6 py-4"><span className="text-xs px-2.5 py-1 bg-red-100 text-red-700 rounded-full font-medium">{r.category}</span></td>
                  <td className="px-6 py-4 text-gray-700 max-w-xs truncate">{r.description || '—'}</td>
                  <td className="px-6 py-4 text-right font-semibold text-red-700">{r.amount.toLocaleString('vi-VN')} đ</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 font-semibold">
                <td colSpan={3} className="px-6 py-3 text-sm text-gray-700">Tổng cộng (trang này)</td>
                <td className="px-6 py-3 text-right text-red-700">
                  {records.reduce((s: number, r: any) => s + r.amount, 0).toLocaleString('vi-VN')} đ
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Thêm khoản chi" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Số tiền (VNĐ) <span className="text-red-500">*</span></label>
              <input type="number" min={0} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Ngày <span className="text-red-500">*</span></label>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Danh mục</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Mô tả</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Mô tả khoản chi..." rows={3} className="input-field resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setShowModal(false)} className="flex-1 btn-secondary">Hủy</button>
            <button onClick={handleSubmit} disabled={!form.amount || submitting} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-60">
              {submitting ? 'Đang lưu...' : 'Lưu khoản chi'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
