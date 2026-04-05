import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import { RedisService } from '../../lib/redis.service';
import {
  GET_CLASSES_BY_COURSE, GET_CLASS_BY_ID, INSERT_CLASS, UPDATE_CLASS, GET_ALL_CLASSES,
} from '../../query/class.query';
import { CreateClassDto } from './dto/create-class.dto';

@Injectable()
export class ClassService {
  constructor(
    private hasura: HasuraService,
    private redis: RedisService,
  ) {}

  async findAll(query: any, user: any) {
    const { page = 1, limit = 20, status, course_id } = query;
    const offset = (page - 1) * limit;

    const where: any = {};
    if (status) where.status = { _eq: status };
    if (course_id) where.course_id = { _eq: course_id };
    if (user.role === 'student') where.status = { _in: ['upcoming', 'ongoing'] };

    const result = await this.hasura.request<{
      classes: any[];
      classes_aggregate: { aggregate: { count: number } };
    }>(GET_ALL_CLASSES, { limit, offset, where });

    return {
      items: result.classes,
      total: result.classes_aggregate.aggregate.count,
      page,
      limit,
      totalPages: Math.ceil(result.classes_aggregate.aggregate.count / limit),
    };
  }

  async findByCourse(courseId: string, query: any) {
    const { page = 1, limit = 20 } = query;
    const offset = (page - 1) * limit;

    const result = await this.hasura.request<{
      classes: any[];
      classes_aggregate: { aggregate: { count: number } };
    }>(GET_CLASSES_BY_COURSE, { courseId, limit, offset });

    return {
      items: result.classes,
      total: result.classes_aggregate.aggregate.count,
      page,
      limit,
    };
  }

  async findOne(id: string) {
    const result = await this.hasura.request<{ classes_by_pk: any }>(GET_CLASS_BY_ID, { id });
    if (!result.classes_by_pk) throw new NotFoundException('Class not found');
    return result.classes_by_pk;
  }

  async create(dto: CreateClassDto, _user: any) {
    const result = await this.hasura.request<{ insert_classes_one: any }>(INSERT_CLASS, {
      object: {
        id: uuidv4(),
        course_id: dto.course_id,
        name: dto.name,
        schedule: dto.schedule || [],
        start_date: dto.start_date,
        end_date: dto.end_date,
        max_students: dto.max_students || 30,
        room: dto.room,
        status: dto.status || 'upcoming',
      },
    });

    return result.insert_classes_one;
  }

  async update(id: string, dto: Partial<CreateClassDto>, user: any) {
    const cls = await this.findOne(id);

    if (user.role === 'teacher' && cls.course.teacher.id !== user.id) {
      throw new ForbiddenException('You can only update your own classes');
    }

    const set: any = { updated_at: 'now()' };
    if (dto.name !== undefined) set.name = dto.name;
    if (dto.schedule !== undefined) set.schedule = dto.schedule;
    if (dto.start_date !== undefined) set.start_date = dto.start_date;
    if (dto.end_date !== undefined) set.end_date = dto.end_date;
    if (dto.max_students !== undefined) set.max_students = dto.max_students;
    if (dto.room !== undefined) set.room = dto.room;
    if (dto.status !== undefined) set.status = dto.status;

    const result = await this.hasura.request<{ update_classes_by_pk: any }>(UPDATE_CLASS, {
      id,
      set,
    });

    return result.update_classes_by_pk;
  }
}
