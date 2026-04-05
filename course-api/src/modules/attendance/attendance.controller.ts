import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { AttendanceService } from './attendance.service';
import { BulkAttendanceDto, SingleAttendanceDto } from './dto/attendance.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class AttendanceController {
  constructor(private attendanceService: AttendanceService) {}

  @Get('api/enrollments/:enrollmentId/attendance')
  getByEnrollment(@Param('enrollmentId') enrollmentId: string, @Req() req: Request) {
    return this.attendanceService.getByEnrollment(enrollmentId, (req as any).user);
  }

  @Get('api/classes/:classId/attendance')
  getByClassDate(
    @Param('classId') classId: string,
    @Query('date') date: string,
    @Req() req: Request,
  ) {
    return this.attendanceService.getByClassDate(classId, date, (req as any).user);
  }

  @Post('api/classes/:classId/attendance/bulk')
  bulkRecord(
    @Param('classId') classId: string,
    @Body() dto: BulkAttendanceDto,
    @Req() req: Request,
  ) {
    return this.attendanceService.bulkRecord(classId, dto, (req as any).user);
  }

  @Post('api/attendance')
  recordSingle(@Body() dto: SingleAttendanceDto, @Req() req: Request) {
    return this.attendanceService.recordSingle(dto, (req as any).user);
  }

  @Get('api/enrollments/:enrollmentId/attendance/summary')
  getSummary(@Param('enrollmentId') enrollmentId: string) {
    return this.attendanceService.getSummary(enrollmentId);
  }
}
