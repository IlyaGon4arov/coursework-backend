import { Module } from "@nestjs/common";
import { PaymentFakerController } from "./payment-faker.controller.js";
import { PaymentFakerService } from "./payment-faker.service.js";

@Module({
  controllers: [PaymentFakerController],
  providers: [PaymentFakerService],
  exports: [PaymentFakerService],
})
export class PaymentFakerModule {}
