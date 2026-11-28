import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsPositive, IsString, MaxLength, Min } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ListingStatus, ListingType, SortOrder } from '../../common/enums';
import { Trim } from '../../common/utils/trim.transform';

export const PROPERTY_SORT_FIELDS = ['price', 'datePosted', 'floorArea', 'bedrooms'] as const;
export type PropertySortField = (typeof PROPERTY_SORT_FIELDS)[number];

export class PropertyQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ListingType)
  listingType?: ListingType;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  propertyTypeId?: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  location?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  bedrooms?: number;

  @IsOptional()
  @IsEnum(ListingStatus)
  listingStatus?: ListingStatus;

  @IsOptional()
  @IsIn(PROPERTY_SORT_FIELDS)
  sortBy: PropertySortField = 'datePosted';

  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder: SortOrder = SortOrder.DESC;
}
