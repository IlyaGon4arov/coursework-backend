import { resolve } from "node:path";
import { Global, Inject, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Disk } from "flydrive";
import { FSDriver } from "flydrive/drivers/fs";

const STORAGE = Symbol("STORAGE");
export const InjectStorage = () => Inject(STORAGE);

@Global()
@Module({
  providers: [
    {
      provide: STORAGE,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new Disk(
          new FSDriver({
            location: resolve(config.get<string>("UPLOADS_DIR", "uploads")),
            visibility: "private",
          }),
        ),
    },
  ],
  exports: [STORAGE],
})
export class StorageModule {}
