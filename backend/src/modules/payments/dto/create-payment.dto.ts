import { IsNumber, IsString, IsIn, IsOptional } from 'class-validator';

export class CreatePaymentIntentDto {
  @IsOptional()
  @IsNumber()
  amount?: number;

  @IsString()
  @IsIn(['card'])
  paymentMethod: string;
}
