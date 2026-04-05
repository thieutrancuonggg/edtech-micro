export const QUEUE_NAMES = {
  NOTIFICATION: 'notification.queue',
  TUITION_EVENTS: 'tuition.events',
  ACCOUNTING_EVENTS: 'accounting.events',
} as const;

export const EVENT_TYPES = {
  USER_REGISTERED: 'user.registered',
  USER_VERIFIED: 'user.verified',
  PASSWORD_RESET_REQUESTED: 'password.reset.requested',
  ENROLLMENT_CONFIRMED: 'enrollment.confirmed',
  PAYMENT_RECEIVED: 'payment.received',
  FEE_OVERDUE: 'fee.overdue',
  MONTHLY_REPORT_REQUESTED: 'monthly.report.requested',
  OTP_REQUESTED: 'otp.requested',
} as const;

export const USER_ROLES = {
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
  PARENT: 'parent',
  ACCOUNTANT: 'accountant',
} as const;

export const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
  PENDING_VERIFICATION: 'pending_verification',
} as const;

export const OTP_TYPES = {
  EMAIL_VERIFICATION: 'email_verification',
  PASSWORD_RESET: 'password_reset',
  LOGIN_2FA: 'login_2fa',
} as const;

export const OTP_EXPIRY_MINUTES = 10;
export const REFRESH_TOKEN_EXPIRY_DAYS = 7;
export const ACCESS_TOKEN_EXPIRY = '15m';
