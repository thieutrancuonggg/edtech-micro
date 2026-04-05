import { IsUUID, IsOptional, IsString, IsEnum } from 'class-validator';

export class CreateEnrollmentDto {
  @IsUUID()
  class_id: string;

  @IsOptional()
  @IsUUID()
  student_id?: string;

  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdateEnrollmentDto {
  @IsEnum(['pending', 'active', 'completed', 'dropped', 'suspended'])
  status: string;

  @IsOptional()
  @IsString()
  note?: string;
}
