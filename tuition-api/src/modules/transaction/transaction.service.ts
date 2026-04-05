import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import * as QRCode from 'qrcode';
import { HasuraService } from '../../lib/hasura.client';
import { RabbitMQService } from '../../lib/rabbitmq.service';
import { RedisService } from '../../lib/redis.service';
import {
  INSERT_TRANSACTION, INSERT_TRANSACTION_ALLOCATION,
  GET_TRANSACTIONS_BY_STUDENT, GET_TRANSACTION_BY_ID,
  GET_TRANSACTIONS_SUMMARY,
} from '../../query/transaction.query';
import {
  GET_FEE_RECORD_BY_ID, UPDATE_FEE_RECORD_STATUS, SUM_ALLOCATIONS_FOR_FEE_RECORD,
} from '../../query/fee-record.query';
import { CreateTransactionDto, GenerateQrDto } from './dto/transaction.dto';
import { EVENT_TYPES } from '../../lib/constant';

@Injectable()
export class TransactionService {
  constructor(
    private hasura: HasuraService,
    private rabbitMQ: RabbitMQService,
    private redis: RedisService,
  ) {}

  async createPayment(dto: CreateTransactionDto, createdBy: string) {
    // Validate all fee records exist
    for (const alloc of dto.allocations) {
      const feeResult = await this.hasura.request<{ fee_records_by_pk: any }>(
        GET_FEE_RECORD_BY_ID, { id: alloc.fee_record_id },
      );
      if (!feeResult.fee_records_by_pk) {
        throw new NotFoundException(`Fee record ${alloc.fee_record_id} not found`);
      }
      if (feeResult.fee_records_by_pk.status === 'paid') {
        throw new BadRequestException(`Fee record ${alloc.fee_record_id} is already paid`);
      }
    }

    const totalAlloc = dto.allocations.reduce((sum, a) => sum + a.amount, 0);
    if (Math.abs(totalAlloc - dto.amount) > 0.01) {
      throw new BadRequestException('Sum of allocations must equal transaction amount');
    }

    // Create transaction
    const refNo = dto.ref_no || `TXN-${Date.now()}`;
    const txResult = await this.hasura.request<{ insert_transactions_one: any }>(
      INSERT_TRANSACTION,
      {
        object: {
          id: uuidv4(),
          student_id: dto.student_id,
          amount: dto.amount,
          method: dto.method,
          status: 'completed',
          ref_no: refNo,
          paid_at: new Date().toISOString(),
          note: dto.note,
          created_by: createdBy,
        },
      },
    );

    const tx = txResult.insert_transactions_one;

    // Create allocations and update fee records
    for (const alloc of dto.allocations) {
      await this.hasura.request(INSERT_TRANSACTION_ALLOCATION, {
        object: {
          id: uuidv4(),
          transaction_id: tx.id,
          fee_record_id: alloc.fee_record_id,
          amount: alloc.amount,
        },
      });

      // Recalculate paid amount
      const sumResult = await this.hasura.request<{
        transaction_allocations_aggregate: { aggregate: { sum: { amount: number } } };
      }>(SUM_ALLOCATIONS_FOR_FEE_RECORD, { feeRecordId: alloc.fee_record_id });

      const totalPaid = sumResult.transaction_allocations_aggregate.aggregate.sum?.amount ?? 0;

      const feeRecord = await this.hasura.request<{ fee_records_by_pk: any }>(
        GET_FEE_RECORD_BY_ID, { id: alloc.fee_record_id },
      );

      const newStatus =
        totalPaid >= feeRecord.fee_records_by_pk.amount ? 'paid'
        : totalPaid > 0 ? 'partial'
        : 'pending';

      await this.hasura.request(UPDATE_FEE_RECORD_STATUS, {
        id: alloc.fee_record_id,
        paidAmount: totalPaid,
        status: newStatus,
      });
    }

    // Publish events
    await this.rabbitMQ.publish(EVENT_TYPES.PAYMENT_RECEIVED, {
      transactionId: tx.id,
      studentId: dto.student_id,
      amount: dto.amount,
      method: dto.method,
      refNo,
      allocations: dto.allocations,
    });

    return tx;
  }

  async findByStudent(studentId: string, query: any) {
    const { page = 1, limit = 20 } = query;
    const offset = (page - 1) * limit;

    const cacheKey = `txns:student:${studentId}:${page}:${limit}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const result = await this.hasura.request<{
      transactions: any[];
      transactions_aggregate: { aggregate: { count: number; sum: { amount: number } } };
    }>(GET_TRANSACTIONS_BY_STUDENT, { studentId, limit, offset });

    const data = {
      items: result.transactions,
      total: result.transactions_aggregate.aggregate.count,
      totalAmount: result.transactions_aggregate.aggregate.sum?.amount ?? 0,
      page,
      limit,
    };

    await this.redis.set(cacheKey, JSON.stringify(data), 120);
    return data;
  }

  async findOne(id: string) {
    const result = await this.hasura.request<{ transactions_by_pk: any }>(
      GET_TRANSACTION_BY_ID, { id },
    );
    if (!result.transactions_by_pk) throw new NotFoundException('Transaction not found');
    return result.transactions_by_pk;
  }

  async generateQrCode(dto: GenerateQrDto) {
    const refNo = `QR-${dto.student_id.slice(0, 8)}-${Date.now()}`;
    const qrData = JSON.stringify({
      studentId: dto.student_id,
      amount: dto.amount,
      refNo,
      description: dto.description,
      timestamp: new Date().toISOString(),
    });

    const qrBase64 = await QRCode.toDataURL(qrData);

    return {
      refNo,
      qrCode: qrBase64,
      amount: dto.amount,
      studentId: dto.student_id,
      expiresIn: 300, // 5 minutes
    };
  }

  async getSummary(startDate: string, endDate: string) {
    const cacheKey = `txns:summary:${startDate}:${endDate}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const result = await this.hasura.request<any>(GET_TRANSACTIONS_SUMMARY, {
      startDate,
      endDate,
    });

    const data = {
      count: result.transactions_aggregate.aggregate.count,
      totalAmount: result.transactions_aggregate.aggregate.sum?.amount ?? 0,
      period: { startDate, endDate },
    };

    await this.redis.set(cacheKey, JSON.stringify(data), 300);
    return data;
  }
}
