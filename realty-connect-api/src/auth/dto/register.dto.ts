import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { RoleName } from '../../common/enums';
import { Trim, TrimLower } from '../../common/utils/trim.transform';

export class RegisterDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  firstName: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  lastName: string;

  @TrimLower()
  @IsEmail()
  @MaxLength(100)
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(64)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, { message: 'password must contain at least one letter and one number' })
  password: string;

  @IsOptional()
  @Trim()
  @Matches(/^\+?[0-9]{10,14}$/, { message: 'phoneNumber must contain 10 to 14 digits and may start with +' })
  phoneNumber?: string;

  @IsIn([RoleName.Seeker, RoleName.Agent], { message: 'roleName must be either Seeker or Agent' })
  roleName: RoleName;
}
