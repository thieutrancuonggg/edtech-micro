import { Controller, Get, Post, Param, Query, UseGuards } from '@nestjs/common';
import { ReportService } from './report.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('api/reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'accountant')
export class ReportController {
  constructor(private reportService: ReportService) {}

  @Get()
  findAll(@Query() query: any) {
    return this.reportService.findAll(query);
  }

  @Get('yearly/:year')
  getYearly(@Param('year') year: string) {
    return this.reportService.getYearlyReport(parseInt(year));
  }

  @Get(':period')
  getByPeriod(@Param('period') period: string) {
    return this.reportService.getByPeriod(period);
  }

  @Post('generate/:year/:month')
  generate(@Param('year') year: string, @Param('month') month: string) {
    return this.reportService.generateMonthlyReport(parseInt(year), parseInt(month));
  }
}
