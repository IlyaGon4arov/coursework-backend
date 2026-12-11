import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { Server } from "node:http";
import { AppModule } from "../src/app.module.js";

describe("Smoke", () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0);
  });

  afterAll(async () => {
    await app?.close();
  });

  it("should bootstrap the application", () => {
    expect(app).toBeDefined();
    expect(app.getHttpServer().listening).toBe(true);
  });

  it("GET / should respond with 200", async () => {
    const res = await request(app.getHttpServer()).get("/health");

    expect(res.status).toBe(200);
    expect(res.text).toBe("Hello World!");
  });

  it("should respond with 404 on an unknown route", async () => {
    const res = await request(app.getHttpServer()).get("/__smoke_not_found__");

    expect(res.status).toBe(404);
  });
});
