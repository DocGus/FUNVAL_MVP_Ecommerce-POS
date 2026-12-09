
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';

import { PaymentsService } from './payments.service';
import { MockPayWebhookDto } from './dto/mockpay-webhook.dto';

@Controller('payments/mockpay')
export class MockPayWebhookController {
  constructor(
    private readonly paymentsService: PaymentsService,
  ) {}

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Body() dto: MockPayWebhookDto,
  ) {
    return this.paymentsService.handleMockPayWebhook(dto);
  }
}
