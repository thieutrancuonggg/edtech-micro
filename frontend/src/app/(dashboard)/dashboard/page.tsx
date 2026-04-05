'use client';

import { useQuery } from '@apollo/client';
import { useRecoilValue } from 'recoil';
import { currentUserState } from '@/store/auth.store';
import { GET_MONTHLY_REPORTS } from '@/graphql/queries/reports';
import { GET_COURSES } from '@/graphql/queries/courses';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);
import { TrendingUp, BookOpen, Users, CreditCard, AlertCircle } from 'lucide-react';

export default function DashboardPage() {
  const user = useRecoilValue(currentUserState);

  const { data: reportsData } = useQuery(GET_MONTHLY_REPORTS, {
    variables: { limit: 6, offset: 0 },
    skip: !['admin', 'accountant'].includes(user?.role || ''),
  });

  const { data: coursesData } = useQuery(GET_COURSES, {
    variables: { limit: 5, offset: 0, where: { deleted_at: { _is_null: true } } },
  });

  const reports = reportsData?.monthly_reports ?? [];
  const chartData = [...reports].reverse().map((r: any) => ({
    name: `T${r.month}/${r.year}`,
    income: r.total_income,
    expense: r.total_expense,
    profit: r.profit,
  }));

  const stats = [
    { label: 'Tổng khoá học', value: coursesData?.courses_aggregate?.aggregate?.count ?? 0, icon: BookOpen, color: 'blue' },
    { label: 'Doanh thu tháng', value: reports[0]?.total_income?.toLocaleString('vi-VN') ?? 0, icon: TrendingUp, color: 'green', suffix: 'đ' },
    { label: 'Chi phí tháng', value: reports[0]?.total_expense?.toLocaleString('vi-VN') ?? 0, icon: CreditCard, color: 'red', suffix: 'đ' },
    { label: 'Lợi nhuận', value: reports[0]?.profit?.toLocaleString('vi-VN') ?? 0, icon: AlertCircle, color: 'purple', suffix: 'đ' },
  ];

  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    red: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Xin chào, {user?.full_name}!</p>
      </div>

      {['admin', 'accountant'].includes(user?.role || '') && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-gray-500">{stat.label}</span>
                    <div className={`p-2 rounded-lg ${colorMap[stat.color]}`}>
                      <Icon size={18} />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">
                    {stat.value}{stat.suffix ?? ''}
                  </p>
                </div>
              );
            })}
          </div>

          {chartData.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Doanh thu 6 tháng gần nhất</h2>
              <Bar
                data={{
                  labels: chartData.map((d) => d.name),
                  datasets: [
                    { label: 'Doanh thu', data: chartData.map((d) => d.income), backgroundColor: '#3b82f6', borderRadius: 4 },
                    { label: 'Chi phí', data: chartData.map((d) => d.expense), backgroundColor: '#ef4444', borderRadius: 4 },
                    { label: 'Lợi nhuận', data: chartData.map((d) => d.profit), backgroundColor: '#22c55e', borderRadius: 4 },
                  ],
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${(ctx.raw as number).toLocaleString('vi-VN')} đ` } } },
                  scales: { y: { ticks: { callback: (v) => `${(Number(v) / 1_000_000).toFixed(0)}M` } } },
                }}
              />
            </div>
          )}
        </>
      )}

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Khoá học mới nhất</h2>
        <div className="space-y-3">
          {(coursesData?.courses ?? []).map((course: any) => (
            <div key={course.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div>
                <p className="font-medium text-gray-900">{course.name}</p>
                <p className="text-sm text-gray-500">{course.teacher?.full_name}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{course.price.toLocaleString('vi-VN')} đ</p>
                <span className={`text-xs px-2 py-0.5 rounded-full ${course.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                  {course.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
