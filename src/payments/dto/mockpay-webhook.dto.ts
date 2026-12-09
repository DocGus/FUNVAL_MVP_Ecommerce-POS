
import {
  IsIn,
  IsISO8601,
  IsNumber,
  IsObject,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class MockPayMetadataDto {
  @IsUUID()
  order_id: string;
}

export class MockPayWebhookDto {
  @IsIn(['payment.succeeded', 'payment.failed'])
  event: 'payment.succeeded' | 'payment.failed';

  @IsUUID()
  id: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @IsString()
  currency: string;

  @IsIn(['SUCCEEDED', 'FAILED'])
  status: 'SUCCEEDED' | 'FAILED';

  @IsString()
  failure_reason?: string | null;

  @IsObject()
  @ValidateNested()
  @Type(() => MockPayMetadataDto)
  metadata: MockPayMetadataDto;

  @IsISO8601()
  created_at: string;
}
