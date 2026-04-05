import {
  IsString, IsOptional, IsUUID, IsDateString,
  IsInt, Min, MaxLength, IsEnum, IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateClassDto {
  @IsUUID()
  course_id: string;

  @IsString()
  @MaxLength(200)
  name: string;

  @IsOptional()
  @IsArray()
  schedule?: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    room?: string;
  }>;

  @IsOptional()
  @IsDateString()
  start_date?: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  max_students?: number;

  @IsOptional()
  @IsString()
  room?: string;

  @IsOptional()
  @IsEnum(['upcoming', 'ongoing', 'completed', 'cancelled'])
  status?: string;
}
