import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { TransactionService } from './transaction.service';
import { CreateTransactionDto, GenerateQrDto } from './dto/transaction.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class TransactionController {
  constructor(private transactionService: TransactionService) {}

  @Post('api/transactions')
  @Roles('admin', 'accountant')
  createPayment(@Body() dto: CreateTransactionDto, @Req() req: Request) {
    return this.transactionService.createPayment(dto, (req as any).user.id);
  }

  @Get('api/transactions')
  @Roles('admin', 'accountant')
  getSummary(@Query('startDate') startDate: string, @Query('endDate') endDate: string) {
    return this.transactionService.getSummary(startDate, endDate);
  }

  @Get('api/transactions/:id')
  findOne(@Param('id') id: string) {
    return this.transactionService.findOne(id);
  }

  @Get('api/students/:studentId/transactions')
  findByStudent(@Param('studentId') studentId: string, @Query() query: any) {
    return this.transactionService.findByStudent(studentId, query);
  }

  @Post('api/tuition/qr')
  generateQr(@Body() dto: GenerateQrDto) {
    return this.transactionService.generateQrCode(dto);
  }
}
