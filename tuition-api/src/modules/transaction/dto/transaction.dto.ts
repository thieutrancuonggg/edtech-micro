import {
  IsUUID, IsNumber, IsEnum, IsOptional, IsString, IsArray,
  ValidateNested, ArrayMinSize, Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AllocationItemDto {
  @IsUUID()
  fee_record_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount: number;
}

export class CreateTransactionDto {
  @IsUUID()
  student_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsEnum(['cash', 'bank_transfer', 'qr_code', 'card', 'other'])
  method: string;

  @IsOptional()
  @IsString()
  ref_no?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AllocationItemDto)
  allocations: AllocationItemDto[];
}

export class GenerateQrDto {
  @IsUUID()
  student_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsOptional()
  @IsString()
  description?: string;
}
