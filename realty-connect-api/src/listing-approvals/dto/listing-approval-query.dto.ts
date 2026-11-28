import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsPositive } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ApprovalDecision } from '../../common/enums';

export class ListingApprovalQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  propertyId?: number;

  @IsOptional()
  @IsEnum(ApprovalDecision)
  decision?: ApprovalDecision;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  adminId?: number;
}
