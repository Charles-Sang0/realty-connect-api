import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { TrimLower } from '../../common/utils/trim.transform';

export class LoginDto {
  @TrimLower()
  @IsEmail()
  @MaxLength(100)
  email: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  password: string;
}
