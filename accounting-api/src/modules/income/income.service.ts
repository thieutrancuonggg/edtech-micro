import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import { RedisService } from '../../lib/redis.service';
import { GET_INCOME_RECORDS, INSERT_INCOME_RECORD, GET_INCOME_BY_PERIOD } from '../../query/income.query';
import { CreateIncomeDto, QueryIncomeDto } from './dto/income.dto';

@Injectable()
export class IncomeService {
  constructor(
    private hasura: HasuraService,
    private redis: RedisService,
  ) {}

  async findAll(query: QueryIncomeDto) {
    const { page = 1, limit = 20, period, category } = query;
    const offset = (page - 1) * limit;

    const where: any = {};
    if (period) where.accounting_period = { _eq: period };
    if (category) where.category = { _eq: category };

    const cacheKey = `income:${JSON.stringify(query)}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const result = await this.hasura.request<{
      income_records: any[];
      income_records_aggregate: { aggregate: { count: number; sum: { amount: number } } };
    }>(GET_INCOME_RECORDS, { limit, offset, where });

    const data = {
      items: result.income_records,
      total: result.income_records_aggregate.aggregate.count,
      totalAmount: result.income_records_aggregate.aggregate.sum?.amount ?? 0,
      page,
      limit,
    };

    await this.redis.set(cacheKey, JSON.stringify(data), 300);
    return data;
  }

  async create(dto: CreateIncomeDto, userId: string) {
    const period = dto.date.slice(0, 7); // YYYY-MM
    const result = await this.hasura.request<{ insert_income_records_one: any }>(
      INSERT_INCOME_RECORD,
      {
        object: {
          id: uuidv4(),
          source: dto.source,
          source_ref_id: dto.source_ref_id,
          amount: dto.amount,
          category: dto.category,
          date: dto.date,
          accounting_period: period,
          note: dto.note,
          created_by: userId,
        },
      },
    );
    return result.insert_income_records_one;
  }

  async getByPeriod(period: string) {
    const cacheKey = `income:period:${period}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const result = await this.hasura.request<{
      income_records: any[];
      income_records_aggregate: { aggregate: { sum: { amount: number }; count: number } };
    }>(GET_INCOME_BY_PERIOD, { period });

    const data = {
      records: result.income_records,
      total: result.income_records_aggregate.aggregate.count,
      totalAmount: result.income_records_aggregate.aggregate.sum?.amount ?? 0,
      period,
    };

    await this.redis.set(cacheKey, JSON.stringify(data), 600);
    return data;
  }

  // Called by RabbitMQ consumer on payment.received
  async createFromPayment(data: {
    transactionId: string;
    studentId: string;
    amount: number;
    method: string;
  }) {
    const today = new Date().toISOString().split('T')[0];
    return this.create(
      {
        source: 'tuition',
        source_ref_id: data.transactionId,
        amount: data.amount,
        category: 'tuition_payment',
        date: today,
      },
      'system',
    );
  }
}
