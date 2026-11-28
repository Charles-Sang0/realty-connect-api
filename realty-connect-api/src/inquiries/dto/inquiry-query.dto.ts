import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsPositive } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { InquiryStatus } from '../../common/enums';

export class InquiryQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(InquiryStatus)
  inquiryStatus?: InquiryStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  propertyId?: number;
}
