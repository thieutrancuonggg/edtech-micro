import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import { RedisService } from '../../lib/redis.service';
import { GET_EXPENSE_RECORDS, INSERT_EXPENSE_RECORD, GET_EXPENSE_BY_PERIOD } from '../../query/expense.query';
import { CreateExpenseDto } from './dto/expense.dto';

@Injectable()
export class ExpenseService {
  constructor(
    private hasura: HasuraService,
    private redis: RedisService,
  ) {}

  async findAll(query: any) {
    const { page = 1, limit = 20, period, category } = query;
    const offset = (page - 1) * limit;
    const where: any = {};
    if (period) where.accounting_period = { _eq: period };
    if (category) where.category = { _eq: category };

    const result = await this.hasura.request<{
      expense_records: any[];
      expense_records_aggregate: { aggregate: { count: number; sum: { amount: number } } };
    }>(GET_EXPENSE_RECORDS, { limit, offset, where });

    return {
      items: result.expense_records,
      total: result.expense_records_aggregate.aggregate.count,
      totalAmount: result.expense_records_aggregate.aggregate.sum?.amount ?? 0,
      page,
      limit,
    };
  }

  async create(dto: CreateExpenseDto, userId: string) {
    const period = dto.date.slice(0, 7);
    const result = await this.hasura.request<{ insert_expense_records_one: any }>(
      INSERT_EXPENSE_RECORD,
      {
        object: {
          id: uuidv4(),
          category: dto.category,
          amount: dto.amount,
          date: dto.date,
          accounting_period: period,
          note: dto.note,
          receipt_url: dto.receipt_url,
          created_by: userId,
        },
      },
    );
    return result.insert_expense_records_one;
  }

  async getByPeriod(period: string) {
    const result = await this.hasura.request<any>(GET_EXPENSE_BY_PERIOD, { period });
    return {
      records: result.expense_records,
      total: result.expense_records_aggregate.aggregate.count,
      totalAmount: result.expense_records_aggregate.aggregate.sum?.amount ?? 0,
    };
  }
}
