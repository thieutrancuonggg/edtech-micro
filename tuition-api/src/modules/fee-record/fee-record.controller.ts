import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { FeeRecordService } from './fee-record.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class FeeRecordController {
  constructor(private feeRecordService: FeeRecordService) {}

  @Get('api/fee-records/overdue')
  @Roles('admin', 'accountant')
  getOverdue() {
    return this.feeRecordService.getOverdueRecords();
  }

  @Get('api/students/:studentId/fee-records')
  findByStudent(@Param('studentId') studentId: string, @Query() query: any) {
    return this.feeRecordService.findByStudent(studentId, query);
  }

  @Get('api/classes/:classId/fee-records')
  @Roles('admin', 'accountant', 'teacher')
  findByClass(@Param('classId') classId: string, @Query() query: any) {
    return this.feeRecordService.findByClass(classId, query);
  }

  @Get('api/fee-records/:id')
  findOne(@Param('id') id: string) {
    return this.feeRecordService.findOne(id);
  }
}
