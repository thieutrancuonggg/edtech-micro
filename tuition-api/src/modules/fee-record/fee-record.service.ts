import { Injectable, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import {
  GET_FEE_RECORDS_BY_STUDENT, GET_FEE_RECORDS_BY_CLASS,
  GET_FEE_RECORD_BY_ID, INSERT_FEE_RECORD, GET_OVERDUE_FEE_RECORDS,
} from '../../query/fee-record.query';
import { GET_FEE_PLANS_BY_CLASS } from '../../query/fee-plan.query';

@Injectable()
export class FeeRecordService {
  constructor(private hasura: HasuraService) {}

  async findByStudent(studentId: string, query: any) {
    const { page = 1, limit = 20 } = query;
    const offset = (page - 1) * limit;

    const result = await this.hasura.request<{
      fee_records: any[];
      fee_records_aggregate: { aggregate: { count: number } };
    }>(GET_FEE_RECORDS_BY_STUDENT, { studentId, limit, offset });

    return {
      items: result.fee_records,
      total: result.fee_records_aggregate.aggregate.count,
      page,
      limit,
    };
  }

  async findByClass(classId: string, query: any) {
    const { page = 1, limit = 50, status } = query;
    const offset = (page - 1) * limit;

    const result = await this.hasura.request<{
      fee_records: any[];
      fee_records_aggregate: { aggregate: { count: number; sum: any } };
    }>(GET_FEE_RECORDS_BY_CLASS, { classId, status: status || null, limit, offset });

    return {
      items: result.fee_records,
      total: result.fee_records_aggregate.aggregate.count,
      totalAmount: result.fee_records_aggregate.aggregate.sum?.amount ?? 0,
      totalPaid: result.fee_records_aggregate.aggregate.sum?.paid_amount ?? 0,
      page,
      limit,
    };
  }

  async findOne(id: string) {
    const result = await this.hasura.request<{ fee_records_by_pk: any }>(
      GET_FEE_RECORD_BY_ID, { id },
    );
    if (!result.fee_records_by_pk) throw new NotFoundException('Fee record not found');
    return result.fee_records_by_pk;
  }

  async getOverdueRecords() {
    const today = new Date().toISOString().split('T')[0];
    const result = await this.hasura.request<{ fee_records: any[] }>(
      GET_OVERDUE_FEE_RECORDS, { today },
    );
    return result.fee_records;
  }

  // Called by RabbitMQ consumer when enrollment is confirmed
  async createFromEnrollment(data: {
    enrollmentId: string;
    studentId: string;
    classId: string;
  }) {
    // Get fee plans for this class
    const feePlansResult = await this.hasura.request<{ fee_plans: any[] }>(
      GET_FEE_PLANS_BY_CLASS, { classId: data.classId },
    );

    const feePlans = feePlansResult.fee_plans;
    if (!feePlans || feePlans.length === 0) return;

    // Create a fee record for each fee plan
    const records = [];
    for (const plan of feePlans) {
      const result = await this.hasura.request<{ insert_fee_records_one: any }>(INSERT_FEE_RECORD, {
        object: {
          id: uuidv4(),
          student_id: data.studentId,
          fee_plan_id: plan.id,
          enrollment_id: data.enrollmentId,
          amount: plan.amount,
          paid_amount: 0,
          due_date: plan.due_date,
          status: 'pending',
        },
      });
      records.push(result.insert_fee_records_one);
    }

    return records;
  }
}
