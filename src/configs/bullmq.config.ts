import { ConfigService } from "@nestjs/config";
import { BullRootModuleOptions } from "@nestjs/bullmq";

export function bullmqConfig(config: ConfigService): BullRootModuleOptions {
  return {
    connection: { url: config.getOrThrow<string>("CACHE_URL") },
  };
}
