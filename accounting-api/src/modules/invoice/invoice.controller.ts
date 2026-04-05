import { Controller, Get, Post, Param, Query, UseGuards, Res } from '@nestjs/common';
import { Response } from 'express';
import * as fs from 'fs';
import { InvoiceService } from './invoice.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('api/invoices')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InvoiceController {
  constructor(private invoiceService: InvoiceService) {}

  @Get()
  @Roles('admin', 'accountant')
  findAll(@Query() query: any) {
    return this.invoiceService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.invoiceService.findOne(id);
  }

  @Post(':id/pdf')
  @Roles('admin', 'accountant')
  async generatePdf(@Param('id') id: string, @Res() res: Response) {
    const pdfPath = await this.invoiceService.generatePdf(id);

    if (pdfPath && fs.existsSync(pdfPath)) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="invoice.pdf"`);
      return res.sendFile(pdfPath);
    }

    return res.status(200).json({
      data: { message: 'PDF generation queued' },
      message: 'Success',
      statusCode: 200,
      timestamp: new Date().toISOString(),
    });
  }
}
