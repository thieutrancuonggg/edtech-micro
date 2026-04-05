import {
  Injectable, NotFoundException, ForbiddenException, Logger,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import { RedisService } from '../../lib/redis.service';
import {
  GET_COURSES, GET_COURSE_BY_ID, INSERT_COURSE, UPDATE_COURSE, DELETE_COURSE,
} from '../../query/course.query';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { QueryCourseDto } from './dto/query-course.dto';

@Injectable()
export class CourseService {
  private readonly logger = new Logger(CourseService.name);

  constructor(
    private hasura: HasuraService,
    private redis: RedisService,
  ) {}

  async findAll(query: QueryCourseDto, user: any) {
    const { page = 1, limit = 20, search, status, subject, teacher_id } = query;
    const offset = (page - 1) * limit;

    const where: any = { deleted_at: { _is_null: true } };
    if (status) where.status = { _eq: status };
    if (subject) where.subject = { _eq: subject };
    if (teacher_id) where.teacher_id = { _eq: teacher_id };
    if (search) where._or = [
      { name: { _ilike: `%${search}%` } },
      { description: { _ilike: `%${search}%` } },
    ];

    // student can only see active courses
    if (user.role === 'student') where.status = { _eq: 'active' };

    const cacheKey = `courses:${JSON.stringify({ page, limit, where })}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const result = await this.hasura.request<{
      courses: any[];
      courses_aggregate: { aggregate: { count: number } };
    }>(GET_COURSES, { limit, offset, where });

    const data = {
      items: result.courses,
      total: result.courses_aggregate.aggregate.count,
      page,
      limit,
      totalPages: Math.ceil(result.courses_aggregate.aggregate.count / limit),
    };

    await this.redis.set(cacheKey, JSON.stringify(data), 60);
    return data;
  }

  async findOne(id: string) {
    const result = await this.hasura.request<{ courses_by_pk: any }>(GET_COURSE_BY_ID, { id });
    if (!result.courses_by_pk) throw new NotFoundException('Course not found');
    return result.courses_by_pk;
  }

  async create(dto: CreateCourseDto, user: any) {
    const teacherId = dto.teacher_id || (user.role === 'teacher' ? user.id : null);

    const result = await this.hasura.request<{ insert_courses_one: any }>(INSERT_COURSE, {
      object: {
        id: uuidv4(),
        name: dto.name,
        description: dto.description,
        teacher_id: teacherId,
        price: dto.price ?? 0,
        subject: dto.subject,
        level: dto.level,
        thumbnail_url: dto.thumbnail_url,
        status: dto.status || 'draft',
      },
    });

    return result.insert_courses_one;
  }

  async update(id: string, dto: UpdateCourseDto, user: any) {
    const course = await this.findOne(id);

    if (user.role === 'teacher' && course.teacher_id !== user.id) {
      throw new ForbiddenException('You can only update your own courses');
    }

    const set: any = { updated_at: 'now()' };
    if (dto.name !== undefined) set.name = dto.name;
    if (dto.description !== undefined) set.description = dto.description;
    if (dto.price !== undefined) set.price = dto.price;
    if (dto.subject !== undefined) set.subject = dto.subject;
    if (dto.level !== undefined) set.level = dto.level;
    if (dto.thumbnail_url !== undefined) set.thumbnail_url = dto.thumbnail_url;
    if (dto.status !== undefined) set.status = dto.status;
    if (dto.teacher_id !== undefined && user.role === 'admin') set.teacher_id = dto.teacher_id;

    const result = await this.hasura.request<{ update_courses_by_pk: any }>(UPDATE_COURSE, {
      id,
      set,
    });

    return result.update_courses_by_pk;
  }

  async remove(id: string, user: any) {
    const course = await this.findOne(id);

    if (user.role === 'teacher' && course.teacher_id !== user.id) {
      throw new ForbiddenException('You can only delete your own courses');
    }

    await this.hasura.request(DELETE_COURSE, { id });
    return { message: 'Course deleted successfully' };
  }
}
