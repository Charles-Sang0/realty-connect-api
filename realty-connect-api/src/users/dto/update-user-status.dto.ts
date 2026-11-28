import { IsEnum } from 'class-validator';
import { AccountStatus } from '../../common/enums';

export class UpdateUserStatusDto {
  @IsEnum(AccountStatus)
  accountStatus: AccountStatus;
}
