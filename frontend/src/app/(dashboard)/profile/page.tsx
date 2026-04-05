'use client';

import { useState } from 'react';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import { authApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { User, Lock, Save, Eye, EyeOff } from 'lucide-react';

const ROLE_LABELS: Record<string, string> = {
  admin: 'Quản trị viên', teacher: 'Giáo viên',
  student: 'Học viên', accountant: 'Kế toán', parent: 'Phụ huynh',
};

export default function ProfilePage() {
  const user = useRecoilValue(currentUserState);
  const [tab, setTab] = useState<'info' | 'password'>('info');
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [infoForm, setInfoForm] = useState({ full_name: user?.full_name || '', phone: '' });
  const [pwdForm, setPwdForm] = useState({ old_password: '', new_password: '', confirm: '' });

  const handleSaveInfo = async () => {
    if (!infoForm.full_name.trim()) return toast.error('Tên không được để trống');
    setSavingInfo(true);
    try {
      await authApi.patch('/me', infoForm);
      toast.success('Cập nhật thông tin thành công');
    } catch {
      toast.error('Cập nhật thất bại');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleChangePassword = async () => {
    if (!pwdForm.old_password || !pwdForm.new_password) return toast.error('Vui lòng điền đầy đủ');
    if (pwdForm.new_password !== pwdForm.confirm) return toast.error('Mật khẩu mới không khớp');
    if (pwdForm.new_password.length < 8) return toast.error('Mật khẩu mới tối thiểu 8 ký tự');
    setSavingPwd(true);
    try {
      await authApi.patch('/password', { old_password: pwdForm.old_password, new_password: pwdForm.new_password });
      toast.success('Đổi mật khẩu thành công');
      setPwdForm({ old_password: '', new_password: '', confirm: '' });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Đổi mật khẩu thất bại');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Hồ sơ cá nhân</h1>
        <p className="text-gray-500 text-sm mt-1">Quản lý thông tin và bảo mật tài khoản</p>
      </div>

      {/* Avatar card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center gap-5">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-3xl font-bold flex-shrink-0">
          {user?.full_name?.[0] || 'U'}
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900">{user?.full_name}</h2>
          <p className="text-gray-500 text-sm">{user?.email}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs px-2.5 py-1 bg-primary-100 text-primary-700 rounded-full font-medium">
              {ROLE_LABELS[user?.role || ''] || user?.role}
            </span>
            <span className="text-xs px-2.5 py-1 bg-green-100 text-green-700 rounded-full font-medium">
              {user?.status === 'active' ? '● Hoạt động' : user?.status}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100">
          {[
            { id: 'info' as const, label: 'Thông tin cá nhân', icon: User },
            { id: 'password' as const, label: 'Đổi mật khẩu', icon: Lock },
          ].map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition ${
                tab === id ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}>
              <Icon size={16} />{label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {tab === 'info' && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Họ và tên</label>
                <input type="text" value={infoForm.full_name}
                  onChange={(e) => setInfoForm({ ...infoForm, full_name: e.target.value })}
                  className="input-field" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                <input type="email" value={user?.email || ''} disabled className="input-field bg-gray-50 text-gray-400 cursor-not-allowed" />
                <p className="text-xs text-gray-400 mt-1">Email không thể thay đổi</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Số điện thoại</label>
                <input type="tel" value={infoForm.phone}
                  onChange={(e) => setInfoForm({ ...infoForm, phone: e.target.value })}
                  placeholder="0901234567" className="input-field" />
              </div>
              <div className="pt-2">
                <button onClick={handleSaveInfo} disabled={savingInfo}
                  className="flex items-center gap-2 btn-primary">
                  <Save size={15} />
                  {savingInfo ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </div>
          )}

          {tab === 'password' && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Mật khẩu hiện tại</label>
                <div className="relative">
                  <input type={showOld ? 'text' : 'password'} value={pwdForm.old_password}
                    onChange={(e) => setPwdForm({ ...pwdForm, old_password: e.target.value })}
                    placeholder="••••••••" className="input-field pr-10" />
                  <button type="button" onClick={() => setShowOld(!showOld)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showOld ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Mật khẩu mới</label>
                <div className="relative">
                  <input type={showNew ? 'text' : 'password'} value={pwdForm.new_password}
                    onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
                    placeholder="Tối thiểu 8 ký tự" className="input-field pr-10" />
                  <button type="button" onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Xác nhận mật khẩu mới</label>
                <input type="password" value={pwdForm.confirm}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })}
                  placeholder="Nhập lại mật khẩu mới" className="input-field" />
                {pwdForm.confirm && pwdForm.new_password !== pwdForm.confirm && (
                  <p className="text-xs text-red-500 mt-1">Mật khẩu không khớp</p>
                )}
              </div>
              <div className="pt-2">
                <button onClick={handleChangePassword} disabled={savingPwd}
                  className="flex items-center gap-2 btn-primary">
                  <Lock size={15} />
                  {savingPwd ? 'Đang đổi...' : 'Đổi mật khẩu'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
