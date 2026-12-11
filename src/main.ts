import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module.js";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from "./modules/auth/auth-cookies.constants.js";
import { NodeEnv } from "./shared/index.js";
import { StandardSchemaValidationPipe } from "@nestjs/common";
import { SocketIoAdapter } from "./infra/socket-io/index.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const config = app.get(ConfigService);
  const cors = { origin: config.getOrThrow<string>("CLIENT_URL"), credentials: true };

  app.enableCors(cors);
  app.useWebSocketAdapter(new SocketIoAdapter(app, cors));
  app.enableShutdownHooks();
  app.use(cookieParser());
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  if (config.get<string>("NODE_ENV") !== NodeEnv.Production) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle("Maysterna API")
        .setVersion("1.0")
        .addCookieAuth(ACCESS_TOKEN_COOKIE, undefined, ACCESS_TOKEN_COOKIE)
        .addCookieAuth(REFRESH_TOKEN_COOKIE, undefined, REFRESH_TOKEN_COOKIE)
        .build(),
    );
    SwaggerModule.setup("docs", app, document);
  }

  const port = config.getOrThrow<number>("PORT");
  if (!port) {
    throw new Error("Unknown port");
  }
  await app.listen(port, () => console.log(`App is started on port ${port}`));
}
await bootstrap();
