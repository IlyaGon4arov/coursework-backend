import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Redirect,
} from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import { cardPage, paymentPage } from "./payment-faker.pages.js";
import { PaymentFakerService } from "./payment-faker.service.js";

@ApiExcludeController()
@Controller("payment-faker")
export class PaymentFakerController {
  constructor(private readonly faker: PaymentFakerService) {}

  @Get("payments/:id")
  @Header("content-type", "text/html; charset=utf-8")
  async showPayment(@Param("id") id: string) {
    return paymentPage(await this.faker.getPayment(id));
  }

  @Post("payments/:id")
  @Redirect()
  async completePayment(@Param("id") id: string, @Body("result") result?: string) {
    if (result !== "success" && result !== "fail") {
      throw new BadRequestException("Result must be success or fail");
    }
    return { url: await this.faker.completePayment(id, result === "success"), statusCode: 303 };
  }

  @Get("cards/:id")
  @Header("content-type", "text/html; charset=utf-8")
  async showCard(@Param("id") id: string) {
    await this.faker.getCardSetup(id);
    return cardPage();
  }

  @Post("cards/:id")
  @Redirect()
  async saveCard(@Param("id") id: string, @Body("cardNumber") cardNumber?: string) {
    if (!/^\d{16}$/.test(cardNumber ?? "")) {
      throw new BadRequestException("Card number must contain 16 digits");
    }
    return { url: await this.faker.saveCard(id, cardNumber!), statusCode: 303 };
  }
}
