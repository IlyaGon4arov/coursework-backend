import { JwtService } from "@nestjs/jwt";
import { Interval } from "@nestjs/schedule";
import { WebSocketGateway, WebSocketServer, type OnGatewayConnection } from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";
import { ACCESS_TOKEN_COOKIE, InjectJwtAccess, type AccessTokenPayload } from "../auth/index.js";
import { UsersService } from "../users/index.js";

type RealtimeEvent = "message" | "notification";
type HandshakeRequest = Socket["request"] & { cookies: Record<string, string> };

@WebSocketGateway()
export class RealtimeGateway implements OnGatewayConnection {
  @WebSocketServer()
  private readonly server: Server;

  constructor(
    @InjectJwtAccess() private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async handleConnection(socket: Socket) {
    try {
      const { cookies } = socket.request as HandshakeRequest;
      const { userId } = await this.jwtService.verifyAsync<AccessTokenPayload>(
        cookies[ACCESS_TOKEN_COOKIE]!,
      );
      socket.data.userId = userId;
      await socket.join(userId);
      await this.usersService.updateLastOnline([userId]);
    } catch {
      socket.disconnect(true);
    }
  }

  emit({ userId, event, data }: { userId: string; event: RealtimeEvent; data: unknown }) {
    this.server.to(userId).emit(event, data);
  }

  @Interval(60_000)
  async updateOnlineUsers() {
    const sockets = [...this.server.sockets.sockets.values()];
    const userIds = sockets.map((socket) => socket.data.userId as string | undefined);
    await this.usersService.updateLastOnline([
      ...new Set(userIds.filter((id) => id !== undefined)),
    ]);
  }
}
