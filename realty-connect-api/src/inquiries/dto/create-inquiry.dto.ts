import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/utils/trim.transform';

export class CreateInquiryDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  propertyId: number;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  subject: string;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  messageText?: string;
}
