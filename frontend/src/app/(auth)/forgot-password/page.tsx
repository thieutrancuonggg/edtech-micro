'use client';

import { useState } from 'react';
import Link from 'next/link';
import { authApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      await authApi.post('/otp/send', { email, type: 'password_reset' });
      setSent(true);
    } catch {
      toast.error('Không tìm thấy email này trong hệ thống');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 bg-primary-600 rounded-2xl items-center justify-center mb-4">
            <span className="text-white font-bold text-xl">E</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">EdTech Center</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle size={32} className="text-green-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Email đã được gửi!</h2>
              <p className="text-gray-500 text-sm">
                Chúng tôi đã gửi mã OTP đặt lại mật khẩu đến <strong>{email}</strong>. Vui lòng kiểm tra hộp thư.
              </p>
              <Link href="/login" className="btn-primary block text-center mt-4">
                Quay lại đăng nhập
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-gray-900 mb-1">Quên mật khẩu?</h2>
                <p className="text-gray-500 text-sm">Nhập email của bạn để nhận mã đặt lại mật khẩu.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@example.com" required
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm" />
                  </div>
                </div>

                <button type="submit" disabled={loading || !email}
                  className="w-full bg-primary-600 hover:bg-primary-700 text-white py-3 rounded-xl font-medium transition disabled:opacity-60 text-sm">
                  {loading ? 'Đang gửi...' : 'Gửi mã đặt lại mật khẩu'}
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link href="/login" className="flex items-center justify-center gap-1.5 text-sm text-gray-500 hover:text-primary-600 transition">
                  <ArrowLeft size={14} /> Quay lại đăng nhập
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
