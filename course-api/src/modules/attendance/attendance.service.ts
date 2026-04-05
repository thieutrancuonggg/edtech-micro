import { Injectable, ForbiddenException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { HasuraService } from '../../lib/hasura.client';
import {
  GET_ATTENDANCE_BY_ENROLLMENT, GET_ATTENDANCE_BY_CLASS_DATE,
  UPSERT_ATTENDANCE, BULK_UPSERT_ATTENDANCE, GET_ATTENDANCE_SUMMARY,
} from '../../query/attendance.query';
import { BulkAttendanceDto, SingleAttendanceDto } from './dto/attendance.dto';

@Injectable()
export class AttendanceService {
  constructor(private hasura: HasuraService) {}

  async getByEnrollment(enrollmentId: string, _user: any) {
    const result = await this.hasura.request<{ attendances: any[] }>(
      GET_ATTENDANCE_BY_ENROLLMENT, { enrollmentId },
    );
    return result.attendances;
  }

  async getByClassDate(classId: string, classDate: string, user: any) {
    if (user.role === 'student') throw new ForbiddenException('Access denied');

    const result = await this.hasura.request<{ enrollments: any[] }>(
      GET_ATTENDANCE_BY_CLASS_DATE, { classId, classDate },
    );
    return result.enrollments;
  }

  async bulkRecord(classId: string, dto: BulkAttendanceDto, user: any) {
    if (user.role === 'student') throw new ForbiddenException('Access denied');

    const objects = dto.attendances.map((a) => ({
      id: uuidv4(),
      enrollment_id: a.enrollment_id,
      class_date: dto.class_date,
      status: a.status,
      note: a.note,
      recorded_by: user.id,
      updated_at: new Date().toISOString(),
    }));

    const result = await this.hasura.request<{ insert_attendances: { affected_rows: number; returning: any[] } }>(
      BULK_UPSERT_ATTENDANCE, { objects },
    );

    return {
      message: `Recorded attendance for ${result.insert_attendances.affected_rows} students`,
      records: result.insert_attendances.returning,
    };
  }

  async recordSingle(dto: SingleAttendanceDto, user: any) {
    if (user.role === 'student') throw new ForbiddenException('Access denied');

    const result = await this.hasura.request<{ insert_attendances_one: any }>(UPSERT_ATTENDANCE, {
      object: {
        id: uuidv4(),
        enrollment_id: dto.enrollment_id,
        class_date: dto.class_date,
        status: dto.status,
        note: dto.note,
        recorded_by: user.id,
        updated_at: new Date().toISOString(),
      },
    });

    return result.insert_attendances_one;
  }

  async getSummary(enrollmentId: string) {
    const result = await this.hasura.request<any>(GET_ATTENDANCE_SUMMARY, { enrollmentId });

    return {
      total: result.attendances_aggregate.aggregate.count,
      present: result.present.aggregate.count,
      absent: result.absent.aggregate.count,
      late: result.late.aggregate.count,
      attendanceRate: result.attendances_aggregate.aggregate.count > 0
        ? Math.round((result.present.aggregate.count / result.attendances_aggregate.aggregate.count) * 100)
        : 0,
    };
  }
}
