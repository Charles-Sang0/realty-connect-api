import { IsBoolean, IsOptional, IsUrl, MaxLength } from 'class-validator';
import { Trim } from '../../common/utils/trim.transform';

export class CreatePropertyImageDto {
  @Trim()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(255)
  imageUrl: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
