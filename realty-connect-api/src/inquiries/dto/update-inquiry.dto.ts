import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { InquiryStatus } from '../../common/enums';
import { Trim } from '../../common/utils/trim.transform';

export class UpdateInquiryDto {
  @IsOptional()
  @IsEnum(InquiryStatus)
  inquiryStatus?: InquiryStatus;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  subject?: string;
}
