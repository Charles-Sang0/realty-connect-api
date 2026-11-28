import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { ApprovalDecision } from '../../common/enums';
import { Trim } from '../../common/utils/trim.transform';

export class CreateListingApprovalDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  propertyId: number;

  @IsEnum(ApprovalDecision)
  decision: ApprovalDecision;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(255)
  remarks?: string;
}
