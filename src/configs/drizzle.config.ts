import { ConfigService } from "@nestjs/config";
import { DrizzleModuleOptions } from "@nestjs/drizzle";
import { drizzle } from "drizzle-orm/node-postgres";

export function drizzleConfig(config: ConfigService): DrizzleModuleOptions {
  return {
    drizzle,
    connection: config.getOrThrow<string>("DATABASE_URL"),
  };
}
