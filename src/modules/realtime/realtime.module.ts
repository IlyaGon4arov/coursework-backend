import { Module } from "@nestjs/common";
import { UsersModule } from "../users/index.js";
import { RealtimeGateway } from "./realtime.gateway.js";

@Module({
  imports: [UsersModule],
  providers: [RealtimeGateway],
  exports: [RealtimeGateway],
})
export class RealtimeModule {}
