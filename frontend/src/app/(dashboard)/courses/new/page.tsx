'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { courseApi } from '@/lib/api';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

const SUBJECTS = ['Toán', 'Lý', 'Hóa', 'Sinh', 'Văn', 'Anh', 'Sử', 'Địa', 'IELTS', 'Lập trình', 'Mỹ thuật', 'Âm nhạc', 'Khác'];
const LEVELS = ['Mầm non', 'Tiểu học', 'THCS', 'THPT', 'Đại học', 'Người đi làm', 'Tất cả'];

export default function NewCoursePage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '', description: '', subject: '', level: '',
    price: '', status: 'draft', thumbnail_url: '',
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Vui lòng nhập tên khoá học');
    try {
      setSubmitting(true);
      const res = await courseApi.post('/api/courses', {
        ...form,
        price: Number(form.price) || 0,
      });
      toast.success('Tạo khoá học thành công');
      router.push(`/courses/${res.data.data.id}`);
    } catch {
      toast.error('Tạo khoá học thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/courses" className="hover:text-primary-600 flex items-center gap-1">
          <ArrowLeft size={14} /> Khoá học
        </Link>
        <ChevronRight size={14} />
        <span className="text-gray-900 font-medium">Tạo khoá học mới</span>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        <div className="p-6 border-b border-gray-100">
          <h1 className="text-xl font-bold text-gray-900">Tạo khoá học mới</h1>
          <p className="text-sm text-gray-500 mt-1">Điền thông tin khoá học bên dưới</p>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Tên khoá học <span className="text-red-500">*</span></label>
            <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)}
              placeholder="VD: Luyện thi THPT môn Toán 2024" className="input-field" required />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Mô tả</label>
            <textarea value={form.description} onChange={(e) => set('description', e.target.value)}
              placeholder="Mô tả nội dung, mục tiêu khoá học..."
              rows={3} className="input-field resize-none" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Môn học</label>
              <select value={form.subject} onChange={(e) => set('subject', e.target.value)} className="input-field">
                <option value="">Chọn môn học</option>
                {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Trình độ</label>
              <select value={form.level} onChange={(e) => set('level', e.target.value)} className="input-field">
                <option value="">Chọn trình độ</option>
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Học phí (VNĐ)</label>
              <input type="number" min={0} value={form.price} onChange={(e) => set('price', e.target.value)}
                placeholder="0 = Miễn phí" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Trạng thái</label>
              <select value={form.status} onChange={(e) => set('status', e.target.value)} className="input-field">
                <option value="draft">Nháp</option>
                <option value="active">Đang mở</option>
                <option value="closed">Đóng</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Thumbnail URL</label>
            <input type="url" value={form.thumbnail_url} onChange={(e) => set('thumbnail_url', e.target.value)}
              placeholder="https://..." className="input-field" />
          </div>

          <div className="flex gap-3 pt-2">
            <Link href="/courses" className="flex-1 btn-secondary text-center">Hủy</Link>
            <button type="submit" disabled={submitting} className="flex-1 btn-primary">
              {submitting ? 'Đang tạo...' : 'Tạo khoá học'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
