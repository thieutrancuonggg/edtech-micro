import {
  Injectable, BadRequestException, NotFoundException, ForbiddenException,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import { RabbitMQService } from '../../lib/rabbitmq.service';
import {
  GET_ENROLLMENTS_BY_CLASS, GET_ENROLLMENTS_BY_STUDENT, GET_ENROLLMENT_BY_ID,
  CHECK_ENROLLMENT_EXISTS, INSERT_ENROLLMENT, UPDATE_ENROLLMENT_STATUS,
  GET_CLASS_ENROLLMENT_COUNT,
} from '../../query/enrollment.query';
import { GET_CLASS_BY_ID } from '../../query/class.query';
import { CreateEnrollmentDto, UpdateEnrollmentDto } from './dto/create-enrollment.dto';
import { EVENT_TYPES } from '../../lib/constant';

@Injectable()
export class EnrollmentService {
  constructor(
    private hasura: HasuraService,
    private rabbitMQ: RabbitMQService,
  ) {}

  async enrollStudent(dto: CreateEnrollmentDto, user: any) {
    const studentId = dto.student_id || (user.role === 'student' ? user.id : null);
    if (!studentId) throw new BadRequestException('student_id is required');

    // Check class exists
    const classResult = await this.hasura.request<{ classes_by_pk: any }>(GET_CLASS_BY_ID, {
      id: dto.class_id,
    });
    const cls = classResult.classes_by_pk;
    if (!cls) throw new NotFoundException('Class not found');
    if (cls.status === 'completed' || cls.status === 'cancelled') {
      throw new BadRequestException('Cannot enroll in a completed or cancelled class');
    }

    // Check capacity
    const countResult = await this.hasura.request<{
      enrollments_aggregate: { aggregate: { count: number } };
    }>(GET_CLASS_ENROLLMENT_COUNT, { classId: dto.class_id });
    const current = countResult.enrollments_aggregate.aggregate.count;
    if (current >= cls.max_students) {
      throw new BadRequestException('Class is full');
    }

    // Check duplicate enrollment
    const existing = await this.hasura.request<{ enrollments: any[] }>(CHECK_ENROLLMENT_EXISTS, {
      studentId,
      classId: dto.class_id,
    });
    if (existing.enrollments.length > 0) {
      throw new BadRequestException('Student is already enrolled in this class');
    }

    const result = await this.hasura.request<{ insert_enrollments_one: any }>(INSERT_ENROLLMENT, {
      object: {
        id: uuidv4(),
        student_id: studentId,
        class_id: dto.class_id,
        status: 'active',
        enrolled_at: new Date().toISOString(),
        note: dto.note,
      },
    });

    const enrollment = result.insert_enrollments_one;

    // Publish event for tuition-api and notification-api
    await this.rabbitMQ.publish(EVENT_TYPES.ENROLLMENT_CONFIRMED, {
      enrollmentId: enrollment.id,
      studentId,
      classId: dto.class_id,
      className: cls.name,
      courseName: cls.course?.name,
      studentEmail: user.email,
    });

    return enrollment;
  }

  async findByClass(classId: string, query: any, user: any) {
    if (user.role === 'student') throw new ForbiddenException('Access denied');
    const { page = 1, limit = 50 } = query;
    const offset = (page - 1) * limit;

    const result = await this.hasura.request<{
      enrollments: any[];
      enrollments_aggregate: { aggregate: { count: number } };
    }>(GET_ENROLLMENTS_BY_CLASS, { classId, limit, offset });

    return {
      items: result.enrollments,
      total: result.enrollments_aggregate.aggregate.count,
      page,
      limit,
    };
  }

  async findByStudent(studentId: string, query: any, user: any) {
    const targetId = user.role === 'student' ? user.id : studentId;
    const { page = 1, limit = 20 } = query;
    const offset = (page - 1) * limit;

    const result = await this.hasura.request<{ enrollments: any[] }>(
      GET_ENROLLMENTS_BY_STUDENT, { studentId: targetId, limit, offset },
    );

    return result.enrollments;
  }

  async findOne(id: string) {
    const result = await this.hasura.request<{ enrollments_by_pk: any }>(
      GET_ENROLLMENT_BY_ID, { id },
    );
    if (!result.enrollments_by_pk) throw new NotFoundException('Enrollment not found');
    return result.enrollments_by_pk;
  }

  async updateStatus(id: string, dto: UpdateEnrollmentDto, user: any) {
    if (user.role === 'student') throw new ForbiddenException('Access denied');

    const result = await this.hasura.request<{ update_enrollments_by_pk: any }>(
      UPDATE_ENROLLMENT_STATUS,
      { id, status: dto.status, note: dto.note },
    );

    return result.update_enrollments_by_pk;
  }
}
