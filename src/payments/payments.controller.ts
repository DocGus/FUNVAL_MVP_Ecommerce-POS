
import {
  Controller,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
  ) {}

  @Post(':id/payments')
  @Roles('CUSTOMER')
  createCheckout(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.paymentsService.createCheckout(
      id,
      req.user.sub,
    );
  }
}
