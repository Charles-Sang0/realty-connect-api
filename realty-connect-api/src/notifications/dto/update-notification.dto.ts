import { IsEnum } from 'class-validator';
import { DeliveryStatus } from '../../common/enums';

export class UpdateNotificationDto {
  @IsEnum(DeliveryStatus)
  deliveryStatus: DeliveryStatus;
}
