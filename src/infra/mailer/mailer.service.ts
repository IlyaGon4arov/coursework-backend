import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Queue } from "bullmq";
import { VerificationCodeInput, verificationCodeSchema } from "./schemas/code.schema.js";
import { mailSchema } from "./schemas/mail.schema.js";

type AnyFunction = (...args: any[]) => string | Promise<string>;
type MailTemplate = "verification-code" | "notification";

@Injectable()
export class MailerService {
  static readonly MAIL_TEMPLATE = {
    "verification-code": {
      subject: "Код верифікації акаунту",
      text: async (code: VerificationCodeInput) => {
        const parsed = await verificationCodeSchema.parseAsync(code);
        return `Ваш код верифікації акаунту - ${parsed}`;
      },
    },
    notification: {
      subject: "Нове сповіщення",
      text: ({ title, message }: { title: string; message: string }) => `${title}\n\n${message}`,
    },
  } satisfies Record<MailTemplate, { subject: string; text: AnyFunction }>;

  constructor(@InjectQueue("mail") private readonly queue: Queue) {}

  async create<T extends MailTemplate>({
    to,
    template,
    contentArgs,
  }: {
    to: string;
    template: T;
    contentArgs: Parameters<(typeof MailerService.MAIL_TEMPLATE)[T]["text"]>;
  }) {
    const { subject, text: textFunction } = MailerService.MAIL_TEMPLATE[template];
    const render = textFunction as (...args: typeof contentArgs) => string | Promise<string>;
    const text = await render(...contentArgs);

    const mail = await mailSchema.parseAsync({
      to,
      subject,
      text,
    });
    await this.queue.add("send", mail, {
      attempts: 5,
      backoff: { type: "exponential", delay: 10_000 },
      removeOnComplete: true,
      removeOnFail: true,
    });
  }
}
