import { Injectable, ForbiddenException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import {
  GET_GRADES_BY_ENROLLMENT, INSERT_GRADE, UPDATE_GRADE, DELETE_GRADE, GET_CLASS_GRADE_REPORT,
} from '../../query/grade.query';
import { CreateGradeDto, UpdateGradeDto } from './dto/grade.dto';

@Injectable()
export class GradeService {
  constructor(private hasura: HasuraService) {}

  async findByEnrollment(enrollmentId: string) {
    const result = await this.hasura.request<{ grades: any[] }>(
      GET_GRADES_BY_ENROLLMENT, { enrollmentId },
    );
    return result.grades;
  }

  async create(dto: CreateGradeDto, user: any) {
    if (user.role === 'student') throw new ForbiddenException('Access denied');

    const result = await this.hasura.request<{ insert_grades_one: any }>(INSERT_GRADE, {
      object: {
        id: uuidv4(),
        enrollment_id: dto.enrollment_id,
        grade_type: dto.grade_type,
        score: dto.score,
        max_score: dto.max_score ?? 10,
        weight: dto.weight,
        note: dto.note,
        recorded_by: user.id,
      },
    });

    return result.insert_grades_one;
  }

  async update(id: string, dto: UpdateGradeDto, user: any) {
    if (user.role === 'student') throw new ForbiddenException('Access denied');

    const set: any = { updated_at: 'now()' };
    if (dto.score !== undefined) set.score = dto.score;
    if (dto.max_score !== undefined) set.max_score = dto.max_score;
    if (dto.note !== undefined) set.note = dto.note;

    const result = await this.hasura.request<{ update_grades_by_pk: any }>(UPDATE_GRADE, { id, set });
    return result.update_grades_by_pk;
  }

  async remove(id: string, user: any) {
    if (!['admin', 'teacher'].includes(user.role)) throw new ForbiddenException('Access denied');
    await this.hasura.request(DELETE_GRADE, { id });
    return { message: 'Grade deleted' };
  }

  async getClassReport(classId: string) {
    const result = await this.hasura.request<{ enrollments: any[] }>(
      GET_CLASS_GRADE_REPORT, { classId },
    );
    return result.enrollments;
  }
}
