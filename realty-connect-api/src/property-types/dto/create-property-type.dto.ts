import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/utils/trim.transform';

export class CreatePropertyTypeDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  typeName: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  description?: string;
}
