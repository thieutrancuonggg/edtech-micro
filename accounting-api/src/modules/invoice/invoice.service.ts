import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';
import * as fs from 'fs';
import { HasuraService } from '../../lib/hasura.client';
import {
  GET_INVOICES, GET_INVOICE_BY_ID, INSERT_INVOICE, UPDATE_INVOICE_PDF,
} from '../../query/invoice.query';

@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);

  constructor(private hasura: HasuraService) {}

  async findAll(query: any) {
    const { page = 1, limit = 20, status, student_id } = query;
    const offset = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = { _eq: status };
    if (student_id) where.student_id = { _eq: student_id };

    const result = await this.hasura.request<{
      invoices: any[];
      invoices_aggregate: { aggregate: { count: number; sum: { total: number } } };
    }>(GET_INVOICES, { limit, offset, where });

    return {
      items: result.invoices,
      total: result.invoices_aggregate.aggregate.count,
      totalAmount: result.invoices_aggregate.aggregate.sum?.total ?? 0,
      page,
      limit,
    };
  }

  async findOne(id: string) {
    const result = await this.hasura.request<{ invoices_by_pk: any }>(GET_INVOICE_BY_ID, { id });
    if (!result.invoices_by_pk) throw new NotFoundException('Invoice not found');
    return result.invoices_by_pk;
  }

  async createFromTransaction(data: {
    studentId: string;
    transactionId: string;
    total: number;
  }) {
    const invoiceNo = `INV-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const result = await this.hasura.request<{ insert_invoices_one: any }>(INSERT_INVOICE, {
      object: {
        id: uuidv4(),
        student_id: data.studentId,
        transaction_id: data.transactionId,
        invoice_no: invoiceNo,
        total: data.total,
        status: 'issued',
        issued_at: new Date().toISOString(),
      },
    });

    const invoice = result.insert_invoices_one;

    // Generate PDF asynchronously
    this.generatePdf(invoice.id).catch((err) =>
      this.logger.error(`Failed to generate PDF for invoice ${invoice.id}`, err),
    );

    return invoice;
  }

  async generatePdf(invoiceId: string): Promise<string> {
    const invoice = await this.findOne(invoiceId);

    const html = this.buildInvoiceHtml(invoice);

    let pdfPath: string;

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const puppeteer = require('puppeteer');
      const outputDir = process.env.PDF_OUTPUT_DIR || '/tmp/invoices';

      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      pdfPath = path.join(outputDir, `${invoice.invoice_no}.pdf`);

      const browser = await puppeteer.launch({
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });

      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      await page.pdf({ path: pdfPath, format: 'A4', printBackground: true });
      await browser.close();

      // Update invoice with pdf path
      await this.hasura.request(UPDATE_INVOICE_PDF, {
        id: invoiceId,
        pdfUrl: `/invoices/${invoice.invoice_no}.pdf`,
      });

      this.logger.log(`PDF generated for invoice ${invoice.invoice_no}`);
    } catch (err) {
      this.logger.error('Puppeteer PDF generation failed, falling back to HTML', err);
      pdfPath = '';
    }

    return pdfPath;
  }

  private buildInvoiceHtml(invoice: any): string {
    const items = invoice.transaction?.transaction_allocations
      ?.map(
        (a: any) => `
        <tr>
          <td>${a.fee_record?.fee_plan?.name ?? 'N/A'}</td>
          <td>${a.fee_record?.fee_plan?.class?.name ?? 'N/A'}</td>
          <td style="text-align:right">${a.amount.toLocaleString('vi-VN')} VND</td>
        </tr>
      `,
      )
      .join('') ?? '';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Invoice ${invoice.invoice_no}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
          .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
          .title { font-size: 28px; font-weight: bold; color: #2563eb; }
          .invoice-no { font-size: 18px; color: #666; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background: #2563eb; color: white; padding: 10px; text-align: left; }
          td { padding: 10px; border-bottom: 1px solid #eee; }
          .total-row { font-weight: bold; font-size: 16px; }
          .footer { margin-top: 40px; color: #999; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="title">TRUNG TÂM EDTECH</div>
            <div>Hóa đơn thu học phí</div>
          </div>
          <div>
            <div class="invoice-no">Số HĐ: ${invoice.invoice_no}</div>
            <div>Ngày: ${new Date(invoice.issued_at).toLocaleDateString('vi-VN')}</div>
          </div>
        </div>

        <div>
          <strong>Học sinh:</strong> ${invoice.student?.full_name ?? 'N/A'}<br>
          <strong>Email:</strong> ${invoice.student?.email ?? 'N/A'}<br>
          <strong>SĐT:</strong> ${invoice.student?.phone ?? 'N/A'}
        </div>

        <table>
          <thead>
            <tr>
              <th>Khoản thu</th>
              <th>Lớp học</th>
              <th style="text-align:right">Số tiền</th>
            </tr>
          </thead>
          <tbody>
            ${items}
            <tr class="total-row">
              <td colspan="2"><strong>TỔNG CỘNG</strong></td>
              <td style="text-align:right"><strong>${invoice.total.toLocaleString('vi-VN')} VND</strong></td>
            </tr>
          </tbody>
        </table>

        <div style="margin-top: 20px;">
          <strong>Phương thức:</strong> ${invoice.transaction?.method ?? 'N/A'} |
          <strong>Mã GD:</strong> ${invoice.transaction?.ref_no ?? 'N/A'}
        </div>

        <div class="footer">Cảm ơn bạn đã tin tưởng sử dụng dịch vụ của chúng tôi.</div>
      </body>
      </html>
    `;
  }
}
