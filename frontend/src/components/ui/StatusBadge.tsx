interface StatusBadgeProps {
  status: string;
  type?: 'enrollment' | 'payment' | 'course' | 'class' | 'user' | 'invoice';
}

const CONFIG: Record<string, Record<string, { label: string; className: string }>> = {
  course: {
    active: { label: 'Đang mở', className: 'bg-green-100 text-green-700' },
    draft: { label: 'Nháp', className: 'bg-yellow-100 text-yellow-700' },
    closed: { label: 'Đã đóng', className: 'bg-gray-100 text-gray-600' },
  },
  class: {
    active: { label: 'Đang học', className: 'bg-green-100 text-green-700' },
    upcoming: { label: 'Sắp khai giảng', className: 'bg-blue-100 text-blue-700' },
    completed: { label: 'Đã kết thúc', className: 'bg-gray-100 text-gray-600' },
    cancelled: { label: 'Đã hủy', className: 'bg-red-100 text-red-700' },
  },
  enrollment: {
    active: { label: 'Đang học', className: 'bg-green-100 text-green-700' },
    pending: { label: 'Chờ duyệt', className: 'bg-yellow-100 text-yellow-700' },
    cancelled: { label: 'Đã hủy', className: 'bg-red-100 text-red-700' },
    completed: { label: 'Hoàn thành', className: 'bg-blue-100 text-blue-700' },
  },
  payment: {
    paid: { label: 'Đã thanh toán', className: 'bg-green-100 text-green-700' },
    partial: { label: 'Thanh toán một phần', className: 'bg-yellow-100 text-yellow-700' },
    pending: { label: 'Chưa thanh toán', className: 'bg-gray-100 text-gray-600' },
    overdue: { label: 'Quá hạn', className: 'bg-red-100 text-red-700' },
    waived: { label: 'Miễn giảm', className: 'bg-purple-100 text-purple-700' },
    completed: { label: 'Đã thanh toán', className: 'bg-green-100 text-green-700' },
    failed: { label: 'Thất bại', className: 'bg-red-100 text-red-700' },
  },
  user: {
    active: { label: 'Hoạt động', className: 'bg-green-100 text-green-700' },
    inactive: { label: 'Không hoạt động', className: 'bg-gray-100 text-gray-600' },
    suspended: { label: 'Đã khóa', className: 'bg-red-100 text-red-700' },
    pending_verification: { label: 'Chờ xác thực', className: 'bg-yellow-100 text-yellow-700' },
  },
  invoice: {
    issued: { label: 'Đã phát hành', className: 'bg-blue-100 text-blue-700' },
    paid: { label: 'Đã thanh toán', className: 'bg-green-100 text-green-700' },
    cancelled: { label: 'Đã hủy', className: 'bg-red-100 text-red-700' },
  },
};

export function StatusBadge({ status, type = 'course' }: StatusBadgeProps) {
  const config = CONFIG[type]?.[status];
  if (!config) return (
    <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-gray-100 text-gray-600">{status}</span>
  );
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${config.className}`}>{config.label}</span>
  );
}
