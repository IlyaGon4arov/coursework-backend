import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Mail, mailSchema } from "./schemas/mail.schema.js";
import { createTransport } from "nodemailer";
import { ConfigService } from "@nestjs/config";
import { NodeEnv } from "../../shared/index.js";
import { Job, UnrecoverableError } from "bullmq";
import { ZodError } from "zod";

@Processor("mail", { concurrency: 5 })
export class MailerProcessor extends WorkerHost {
  private readonly transport;
  constructor(config: ConfigService) {
    super();
    const isProduction = config.getOrThrow<NodeEnv>("NODE_ENV") === NodeEnv.Production;
    this.transport = createTransport(
      {
        host: config.getOrThrow<string>("SMTP_HOST"),
        port: config.getOrThrow<string>("SMTP_PORT"),
        secure: isProduction,
        auth: isProduction
          ? {
              user: config.getOrThrow<string>("SMTP_USER"),
              pass: config.getOrThrow<string>("SMTP_PASSWORD"),
            }
          : undefined,
      },
      {
        from: {
          name: config.getOrThrow<string>("SMTP_SENDER_NAME"),
          address: config.getOrThrow<string>("SMTP_SENDER_ADDRESS"),
        },
      },
    );
  }

  async process(job: Job<Mail>) {
    let data;
    try {
      data = await mailSchema.parseAsync(job.data);
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        throw new UnrecoverableError();
      }
      throw error;
    }
    await this.transport.sendMail(data);
  }
}
