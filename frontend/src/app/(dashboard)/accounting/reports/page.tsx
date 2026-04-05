'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client';
import { GET_MONTHLY_REPORTS, GET_INCOME_SUMMARY, GET_EXPENSE_SUMMARY } from '@/graphql/queries/reports';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, ArcElement,
  Title, Tooltip, Legend,
} from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);
import { Download } from 'lucide-react';
import * as XLSX from 'xlsx';

const COLORS = ['#3b82f6', '#22c55e', '#ef4444', '#f59e0b', '#8b5cf6'];

export default function ReportsPage() {
  const currentDate = new Date();
  const [selectedPeriod, setSelectedPeriod] = useState(
    `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`,
  );

  const { data: reportsData } = useQuery(GET_MONTHLY_REPORTS, {
    variables: { limit: 12, offset: 0 },
    fetchPolicy: 'cache-and-network',
  });

  const { data: incomeData } = useQuery(GET_INCOME_SUMMARY, {
    variables: { period: selectedPeriod },
    fetchPolicy: 'cache-and-network',
  });

  const { data: expenseData } = useQuery(GET_EXPENSE_SUMMARY, {
    variables: { period: selectedPeriod },
    fetchPolicy: 'cache-and-network',
  });

  const reports = [...(reportsData?.monthly_reports ?? [])].reverse();
  const barData = reports.map((r: any) => ({
    name: `T${r.month}/${r.year}`,
    'Doanh thu': r.total_income,
    'Chi phí': r.total_expense,
    'Lợi nhuận': r.profit,
  }));

  const incomeByCategory = Object.entries(
    (incomeData?.income_records_aggregate?.nodes ?? []).reduce((acc: any, n: any) => {
      acc[n.category] = (acc[n.category] ?? 0) + n.amount;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));

  const expenseByCategory = Object.entries(
    (expenseData?.expense_records_aggregate?.nodes ?? []).reduce((acc: any, n: any) => {
      acc[n.category] = (acc[n.category] ?? 0) + n.amount;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      reports.map((r: any) => ({
        'Tháng': `T${r.month}/${r.year}`,
        'Doanh thu': r.total_income,
        'Chi phí': r.total_expense,
        'Lợi nhuận': r.profit,
      })),
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Báo cáo');
    XLSX.writeFile(wb, `bao-cao-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Báo cáo kế toán</h1>
          <p className="text-gray-500 text-sm mt-1">Thống kê thu chi theo thời gian</p>
        </div>
        <button
          onClick={exportToExcel}
          className="flex items-center gap-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition"
        >
          <Download size={16} />
          Xuất Excel
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Xu hướng doanh thu 12 tháng</h2>
        <Bar
          data={{
            labels: barData.map((d) => d.name),
            datasets: [
              { label: 'Doanh thu', data: barData.map((d) => d['Doanh thu']), backgroundColor: '#3b82f6', borderRadius: 3 },
              { label: 'Chi phí', data: barData.map((d) => d['Chi phí']), backgroundColor: '#ef4444', borderRadius: 3 },
              { label: 'Lợi nhuận', data: barData.map((d) => d['Lợi nhuận']), backgroundColor: '#22c55e', borderRadius: 3 },
            ],
          }}
          options={{
            responsive: true,
            plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${(ctx.raw as number).toLocaleString('vi-VN')} đ` } } },
            scales: { y: { ticks: { callback: (v) => `${(Number(v) / 1_000_000).toFixed(0)}M` } } },
          }}
        />
      </div>

      <div className="flex items-center gap-4">
        <label className="text-sm font-medium text-gray-700">Kỳ báo cáo:</label>
        <input
          type="month"
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Doanh thu theo danh mục — {selectedPeriod}
          </h2>
          {incomeByCategory.length > 0 ? (
            <Pie
              data={{
                labels: incomeByCategory.map((d) => d.name),
                datasets: [{
                  data: incomeByCategory.map((d) => d.value),
                  backgroundColor: COLORS,
                }],
              }}
              options={{
                responsive: true,
                plugins: {
                  legend: { position: 'bottom' },
                  tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${(ctx.raw as number).toLocaleString('vi-VN')} đ` } },
                },
              }}
            />
          ) : (
            <p className="text-center text-gray-400 py-10">Không có dữ liệu</p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Chi phí theo danh mục — {selectedPeriod}
          </h2>
          {expenseByCategory.length > 0 ? (
            <Pie
              data={{
                labels: expenseByCategory.map((d) => d.name),
                datasets: [{
                  data: expenseByCategory.map((d) => d.value),
                  backgroundColor: COLORS,
                }],
              }}
              options={{
                responsive: true,
                plugins: {
                  legend: { position: 'bottom' },
                  tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${(ctx.raw as number).toLocaleString('vi-VN')} đ` } },
                },
              }}
            />
          ) : (
            <p className="text-center text-gray-400 py-10">Không có dữ liệu</p>
          )}
        </div>
      </div>
    </div>
  );
}
