import { IsUUID, IsString, IsNumber, IsOptional, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateGradeDto {
  @IsUUID()
  enrollment_id: string;

  @IsString()
  grade_type: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  score: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  max_score?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  weight?: number;

  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdateGradeDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  score?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  max_score?: number;

  @IsOptional()
  @IsString()
  note?: string;
}
