import { IsUUID, IsDateString, IsEnum, IsOptional, IsString, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class AttendanceItemDto {
  @IsUUID()
  enrollment_id: string;

  @IsEnum(['present', 'absent', 'late', 'excused'])
  status: string;

  @IsOptional()
  @IsString()
  note?: string;
}

export class BulkAttendanceDto {
  @IsDateString()
  class_date: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttendanceItemDto)
  attendances: AttendanceItemDto[];
}

export class SingleAttendanceDto {
  @IsUUID()
  enrollment_id: string;

  @IsDateString()
  class_date: string;

  @IsEnum(['present', 'absent', 'late', 'excused'])
  status: string;

  @IsOptional()
  @IsString()
  note?: string;
}
