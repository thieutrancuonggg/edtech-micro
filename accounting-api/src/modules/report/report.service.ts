import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import { RedisService } from '../../lib/redis.service';
import {
  GET_MONTHLY_REPORTS, GET_MONTHLY_REPORT_BY_PERIOD, UPSERT_MONTHLY_REPORT,
  GET_INCOME_AGGREGATE_BY_PERIOD, GET_EXPENSE_AGGREGATE_BY_PERIOD,
} from '../../query/report.query';

@Injectable()
export class ReportService {
  private readonly logger = new Logger(ReportService.name);

  constructor(
    private hasura: HasuraService,
    private redis: RedisService,
  ) {}

  async findAll(query: any) {
    const { page = 1, limit = 12 } = query;
    const offset = (page - 1) * limit;
    const result = await this.hasura.request<{
      monthly_reports: any[];
      monthly_reports_aggregate: { aggregate: { count: number } };
    }>(GET_MONTHLY_REPORTS, { limit, offset });

    return {
      items: result.monthly_reports,
      total: result.monthly_reports_aggregate.aggregate.count,
      page,
      limit,
    };
  }

  async getByPeriod(period: string) {
    const cacheKey = `report:monthly:${period}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const result = await this.hasura.request<{ monthly_reports: any[] }>(
      GET_MONTHLY_REPORT_BY_PERIOD, { period },
    );

    const report = result.monthly_reports[0];
    if (report) {
      await this.redis.set(cacheKey, JSON.stringify(report), 600);
    }

    return report ?? null;
  }

  async generateMonthlyReport(year: number, month: number) {
    const period = `${year}-${String(month).padStart(2, '0')}`;
    this.logger.log(`Generating report for period: ${period}`);

    const [incomeResult, expenseResult] = await Promise.all([
      this.hasura.request<{
        income_records_aggregate: { aggregate: { sum: { amount: number }; count: number }; nodes: any[] };
      }>(GET_INCOME_AGGREGATE_BY_PERIOD, { period }),
      this.hasura.request<{
        expense_records_aggregate: { aggregate: { sum: { amount: number }; count: number }; nodes: any[] };
      }>(GET_EXPENSE_AGGREGATE_BY_PERIOD, { period }),
    ]);

    const totalIncome = incomeResult.income_records_aggregate.aggregate.sum?.amount ?? 0;
    const totalExpense = expenseResult.expense_records_aggregate.aggregate.sum?.amount ?? 0;
    const profit = totalIncome - totalExpense;

    // Group by category
    const incomeByCategory = this.groupByCategory(incomeResult.income_records_aggregate.nodes);
    const expenseByCategory = this.groupByCategory(expenseResult.expense_records_aggregate.nodes);

    const reportData = {
      income: { total: totalIncome, byCategory: incomeByCategory },
      expense: { total: totalExpense, byCategory: expenseByCategory },
      profit,
    };

    const result = await this.hasura.request<{ insert_monthly_reports_one: any }>(
      UPSERT_MONTHLY_REPORT,
      {
        object: {
          id: uuidv4(),
          month,
          year,
          accounting_period: period,
          total_income: totalIncome,
          total_expense: totalExpense,
          profit,
          report_data: reportData,
          generated_at: new Date().toISOString(),
        },
      },
    );

    // Invalidate cache
    await this.redis.del(`report:monthly:${period}`);

    return result.insert_monthly_reports_one;
  }

  async getYearlyReport(year: number) {
    const cacheKey = `report:yearly:${year}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const months = [];
    for (let m = 1; m <= 12; m++) {
      const period = `${year}-${String(m).padStart(2, '0')}`;
      const report = await this.getByPeriod(period);
      months.push({
        month: m,
        period,
        total_income: report?.total_income ?? 0,
        total_expense: report?.total_expense ?? 0,
        profit: report?.profit ?? 0,
      });
    }

    const data = {
      year,
      months,
      totals: {
        total_income: months.reduce((s, m) => s + m.total_income, 0),
        total_expense: months.reduce((s, m) => s + m.total_expense, 0),
        profit: months.reduce((s, m) => s + m.profit, 0),
      },
    };

    await this.redis.set(cacheKey, JSON.stringify(data), 600);
    return data;
  }

  private groupByCategory(nodes: any[]): Record<string, number> {
    return nodes.reduce((acc, n) => {
      acc[n.category] = (acc[n.category] ?? 0) + n.amount;
      return acc;
    }, {});
  }
}
