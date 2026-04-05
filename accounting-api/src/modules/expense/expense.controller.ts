import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { ExpenseService } from './expense.service';
import { CreateExpenseDto } from './dto/expense.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('api/accounting/expenses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'accountant')
export class ExpenseController {
  constructor(private expenseService: ExpenseService) {}

  @Get()
  findAll(@Query() query: any) {
    return this.expenseService.findAll(query);
  }

  @Get('period/:period')
  getByPeriod(@Param('period') period: string) {
    return this.expenseService.getByPeriod(period);
  }

  @Post()
  create(@Body() dto: CreateExpenseDto, @Req() req: Request) {
    return this.expenseService.create(dto, (req as any).user.id);
  }
}
