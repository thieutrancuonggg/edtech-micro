import { IsUUID, IsString, IsNumber, IsOptional, IsDateString, IsEnum, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateFeePlanDto {
  @IsUUID()
  class_id: string;

  @IsString()
  name: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount: number;

  @IsOptional()
  @IsDateString()
  due_date?: string;

  @IsOptional()
  @IsEnum(['monthly', 'quarterly', 'semester', 'one-time'])
  period?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateFeePlanDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount?: number;

  @IsOptional()
  @IsDateString()
  due_date?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
