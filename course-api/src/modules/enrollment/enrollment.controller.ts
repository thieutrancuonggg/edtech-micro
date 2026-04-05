import {
  Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Req,
} from '@nestjs/common';
import { Request } from 'express';
import { EnrollmentService } from './enrollment.service';
import { CreateEnrollmentDto, UpdateEnrollmentDto } from './dto/create-enrollment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class EnrollmentController {
  constructor(private enrollmentService: EnrollmentService) {}

  @Post('api/enrollments')
  enroll(@Body() dto: CreateEnrollmentDto, @Req() req: Request) {
    return this.enrollmentService.enrollStudent(dto, (req as any).user);
  }

  @Get('api/classes/:classId/enrollments')
  @Roles('admin', 'teacher', 'accountant')
  findByClass(@Param('classId') classId: string, @Query() query: any, @Req() req: Request) {
    return this.enrollmentService.findByClass(classId, query, (req as any).user);
  }

  @Get('api/students/:studentId/enrollments')
  findByStudent(@Param('studentId') studentId: string, @Query() query: any, @Req() req: Request) {
    return this.enrollmentService.findByStudent(studentId, query, (req as any).user);
  }

  @Get('api/enrollments/:id')
  findOne(@Param('id') id: string) {
    return this.enrollmentService.findOne(id);
  }

  @Patch('api/enrollments/:id/status')
  @Roles('admin', 'teacher')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateEnrollmentDto, @Req() req: Request) {
    return this.enrollmentService.updateStatus(id, dto, (req as any).user);
  }
}
