import { IsEmail, IsEnum, IsString, Length } from 'class-validator';

export class VerifyOtpDto {
  @IsEmail()
  email: string;

  @IsString()
  @Length(6, 6, { message: 'OTP must be exactly 6 digits' })
  otp: string;

  @IsEnum(['email_verification', 'password_reset', 'login_2fa'])
  type: string;
}
