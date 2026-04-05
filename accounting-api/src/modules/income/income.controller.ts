import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { IncomeService } from './income.service';
import { CreateIncomeDto, QueryIncomeDto } from './dto/income.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('api/accounting/income')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'accountant')
export class IncomeController {
  constructor(private incomeService: IncomeService) {}

  @Get()
  findAll(@Query() query: QueryIncomeDto) {
    return this.incomeService.findAll(query);
  }

  @Get(':period')
  getByPeriod(@Param('period') period: string) {
    return this.incomeService.getByPeriod(period);
  }

  @Post()
  create(@Body() dto: CreateIncomeDto, @Req() req: Request) {
    return this.incomeService.create(dto, (req as any).user.id);
  }
}
