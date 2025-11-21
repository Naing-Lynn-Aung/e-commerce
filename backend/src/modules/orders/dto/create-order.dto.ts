import { IsString, IsOptional } from 'class-validator';

export class CreateOrderDto {
  @IsString() paymentMethod: string;
  @IsOptional() shippingAddress: string;
}
