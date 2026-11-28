import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/utils/trim.transform';

export class CreateMessageDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  messageText: string;
}
