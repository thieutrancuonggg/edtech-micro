import { Injectable, Logger } from '@nestjs/common';
import { HasuraService } from '../../lib/hasura.client';
import { GET_TEMPLATE_BY_TYPE } from '../../query/notification.query';

// Fallback templates in case DB templates are not configured
const FALLBACK_TEMPLATES: Record<string, { subject: string; html: string }> = {
  'user.registered': {
    subject: 'Chào mừng đến với EdTech Center!',
    html: `<h2>Chào {{fullName}}!</h2><p>Tài khoản của bạn đã được tạo thành công.</p>`,
  },
  'otp.requested': {
    subject: 'Mã OTP của bạn',
    html: `<h2>Mã OTP</h2><p>Mã OTP của bạn là: <strong>{{otpCode}}</strong></p><p>Mã có hiệu lực trong {{expiresInMinutes}} phút.</p>`,
  },
  'enrollment.confirmed': {
    subject: 'Xác nhận đăng ký lớp học',
    html: `<h2>Đăng ký thành công!</h2><p>Bạn đã đăng ký lớp <strong>{{className}}</strong> thuộc khóa <strong>{{courseName}}</strong>.</p>`,
  },
  'payment.received': {
    subject: 'Xác nhận thanh toán học phí',
    html: `<h2>Thanh toán thành công!</h2><p>Chúng tôi đã nhận được thanh toán <strong>{{amount}}</strong> VND.</p>`,
  },
  'fee.overdue': {
    subject: 'Nhắc nhở: Học phí quá hạn',
    html: `<h2>Thông báo học phí quá hạn</h2><p>Khoản học phí <strong>{{feePlanName}}</strong> đã quá hạn thanh toán. Số tiền còn lại: <strong>{{remainingAmount}}</strong> VND.</p>`,
  },
};

@Injectable()
export class TemplateService {
  private readonly logger = new Logger(TemplateService.name);

  constructor(private hasura: HasuraService) {}

  async getByType(type: string): Promise<{ subject: string; html: string; text?: string } | null> {
    try {
      const result = await this.hasura.request<{ notification_templates: any[] }>(
        GET_TEMPLATE_BY_TYPE, { type },
      );

      if (result.notification_templates.length > 0) {
        const t = result.notification_templates[0];
        return { subject: t.subject, html: t.body_html, text: t.body_text };
      }
    } catch {
      this.logger.warn(`Could not fetch template from DB for type: ${type}`);
    }

    // Fallback to hardcoded templates
    return FALLBACK_TEMPLATES[type] ?? null;
  }
}
