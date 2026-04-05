import { Injectable, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import {
  GET_FEE_PLANS_BY_CLASS, GET_FEE_PLAN_BY_ID, INSERT_FEE_PLAN, UPDATE_FEE_PLAN,
} from '../../query/fee-plan.query';
import { CreateFeePlanDto, UpdateFeePlanDto } from './dto/fee-plan.dto';

@Injectable()
export class FeePlanService {
  constructor(private hasura: HasuraService) {}

  async findByClass(classId: string) {
    const result = await this.hasura.request<{ fee_plans: any[] }>(
      GET_FEE_PLANS_BY_CLASS, { classId },
    );
    return result.fee_plans;
  }

  async findOne(id: string) {
    const result = await this.hasura.request<{ fee_plans_by_pk: any }>(GET_FEE_PLAN_BY_ID, { id });
    if (!result.fee_plans_by_pk) throw new NotFoundException('Fee plan not found');
    return result.fee_plans_by_pk;
  }

  async create(dto: CreateFeePlanDto) {
    const result = await this.hasura.request<{ insert_fee_plans_one: any }>(INSERT_FEE_PLAN, {
      object: {
        id: uuidv4(),
        class_id: dto.class_id,
        name: dto.name,
        amount: dto.amount,
        due_date: dto.due_date,
        period: dto.period,
        description: dto.description,
      },
    });
    return result.insert_fee_plans_one;
  }

  async update(id: string, dto: UpdateFeePlanDto) {
    await this.findOne(id);
    const set: any = { updated_at: 'now()' };
    if (dto.name !== undefined) set.name = dto.name;
    if (dto.amount !== undefined) set.amount = dto.amount;
    if (dto.due_date !== undefined) set.due_date = dto.due_date;
    if (dto.description !== undefined) set.description = dto.description;

    const result = await this.hasura.request<{ update_fee_plans_by_pk: any }>(UPDATE_FEE_PLAN, {
      id, set,
    });
    return result.update_fee_plans_by_pk;
  }
}
