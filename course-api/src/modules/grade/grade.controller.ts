import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { GradeService } from './grade.service';
import { CreateGradeDto, UpdateGradeDto } from './dto/grade.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class GradeController {
  constructor(private gradeService: GradeService) {}

  @Get('api/enrollments/:enrollmentId/grades')
  findByEnrollment(@Param('enrollmentId') enrollmentId: string) {
    return this.gradeService.findByEnrollment(enrollmentId);
  }

  @Get('api/classes/:classId/grades')
  @Roles('admin', 'teacher')
  getClassReport(@Param('classId') classId: string) {
    return this.gradeService.getClassReport(classId);
  }

  @Post('api/grades')
  @Roles('admin', 'teacher')
  create(@Body() dto: CreateGradeDto, @Req() req: Request) {
    return this.gradeService.create(dto, (req as any).user);
  }

  @Patch('api/grades/:id')
  @Roles('admin', 'teacher')
  update(@Param('id') id: string, @Body() dto: UpdateGradeDto, @Req() req: Request) {
    return this.gradeService.update(id, dto, (req as any).user);
  }

  @Delete('api/grades/:id')
  @Roles('admin', 'teacher')
  remove(@Param('id') id: string, @Req() req: Request) {
    return this.gradeService.remove(id, (req as any).user);
  }
}
