'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client';
import { GET_USERS } from '@/graphql/queries/users';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { authApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Users, Search, Plus, ShieldAlert } from 'lucide-react';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';

const LIMIT = 15;
const ROLES = ['admin', 'teacher', 'student', 'accountant', 'parent'];
const ROLE_LABELS: Record<string, string> = { admin: 'Admin', teacher: 'Giáo viên', student: 'Học viên', accountant: 'Kế toán', parent: 'Phụ huynh' };
const ROLE_COLORS: Record<string, string> = {
  admin: 'bg-red-100 text-red-700',
  teacher: 'bg-blue-100 text-blue-700',
  student: 'bg-green-100 text-green-700',
  accountant: 'bg-purple-100 text-purple-700',
  parent: 'bg-yellow-100 text-yellow-700',
};

export default function UsersPage() {
  const currentUser = useRecoilValue(currentUserState);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [suspendId, setSuspendId] = useState<string | null>(null);
  const [suspending, setSuspending] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'student', phone: '' });
  const [submitting, setSubmitting] = useState(false);

  if (currentUser?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <ShieldAlert size={48} className="text-red-400" />
        <p className="text-gray-500">Bạn không có quyền truy cập trang này</p>
      </div>
    );
  }

  const where: any = { deleted_at: { _is_null: true } };
  if (roleFilter) where.role = { _eq: roleFilter };
  if (search) where._or = [
    { full_name: { _ilike: `%${search}%` } },
    { email: { _ilike: `%${search}%` } },
  ];

  const { data, loading, refetch } = useQuery(GET_USERS, {
    variables: { limit: LIMIT, offset: (page - 1) * LIMIT, where },
    fetchPolicy: 'cache-and-network',
  });

  const users = data?.users ?? [];
  const total = data?.users_aggregate?.aggregate?.count ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  const handleCreate = async () => {
    if (!form.email || !form.password || !form.full_name) return toast.error('Vui lòng điền đầy đủ');
    setSubmitting(true);
    try {
      await authApi.post('/register', { ...form });
      toast.success('Tạo tài khoản thành công');
      setShowModal(false);
      setForm({ full_name: '', email: '', password: '', role: 'student', phone: '' });
      refetch();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Tạo tài khoản thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuspend = async () => {
    if (!suspendId) return;
    setSuspending(true);
    try {
      await authApi.patch(`/users/${suspendId}/status`, { status: 'suspended' });
      toast.success('Đã khóa tài khoản');
      refetch();
    } catch {
      toast.error('Thao tác thất bại');
    } finally {
      setSuspending(false);
      setSuspendId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý người dùng</h1>
          <p className="text-gray-500 text-sm mt-1">{total} tài khoản</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
          <Plus size={15} /> Thêm tài khoản
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Tìm theo tên, email..." value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
        <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500">
          <option value="">Tất cả vai trò</option>
          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex gap-4 animate-pulse">
                <div className="w-10 h-10 bg-gray-200 rounded-full" />
                <div className="flex-1 space-y-2"><div className="h-4 bg-gray-200 rounded w-1/4" /><div className="h-3 bg-gray-100 rounded w-1/3" /></div>
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <EmptyState icon={Users} title="Không tìm thấy tài khoản" description="Không có tài khoản nào phù hợp với bộ lọc." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Người dùng</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Vai trò</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Trạng thái</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Ngày tạo</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map((u: any) => (
                <tr key={u.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center font-semibold text-primary-700 text-sm flex-shrink-0">
                        {u.full_name?.[0] || 'U'}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{u.full_name}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${ROLE_COLORS[u.role] || 'bg-gray-100 text-gray-600'}`}>
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                  </td>
                  <td className="px-6 py-4"><StatusBadge status={u.status} type="user" /></td>
                  <td className="px-6 py-4 text-gray-500 text-xs">{new Date(u.created_at).toLocaleDateString('vi-VN')}</td>
                  <td className="px-6 py-4 text-right">
                    {u.id !== currentUser?.id && u.status !== 'suspended' && (
                      <button onClick={() => setSuspendId(u.id)} className="text-xs text-red-600 hover:underline font-medium">Khóa</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Create modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Thêm tài khoản" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Họ tên <span className="text-red-500">*</span></label>
            <input type="text" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Nguyễn Văn A" className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email <span className="text-red-500">*</span></label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Số điện thoại</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0901234567" className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Mật khẩu <span className="text-red-500">*</span></label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Tối thiểu 8 ký tự" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Vai trò</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="input-field">
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setShowModal(false)} className="flex-1 btn-secondary">Hủy</button>
            <button onClick={handleCreate} disabled={submitting} className="flex-1 btn-primary">
              {submitting ? 'Đang tạo...' : 'Tạo tài khoản'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={!!suspendId} onClose={() => setSuspendId(null)} onConfirm={handleSuspend}
        message="Bạn có chắc muốn khóa tài khoản này? Người dùng sẽ không thể đăng nhập." confirmLabel="Khóa tài khoản" loading={suspending} />
    </div>
  );
}
