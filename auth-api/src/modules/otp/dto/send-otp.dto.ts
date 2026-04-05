import { IsEmail, IsEnum } from 'class-validator';

export class SendOtpDto {
  @IsEmail()
  email: string;

  @IsEnum(['email_verification', 'password_reset', 'login_2fa'])
  type: string;
}
