import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { UsersRepository } from "./users.repository.js";

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async create({ email }: { email: string }) {
    const user = await this.usersRepository.create({ email });
    if (!user) {
      throw new ConflictException("Email is already taken");
    }
    return user;
  }

  async findByEmail({ email, forUpdate }: { email: string; forUpdate: boolean }) {
    return await this.usersRepository.findByEmail({ email, forUpdate });
  }

  async getEmail(userId: string) {
    const email = await this.usersRepository.findEmail(userId);
    if (!email) {
      throw new NotFoundException("User is not found");
    }
    return email;
  }

  async updateLastOnline(userIds: string[]) {
    if (userIds.length > 0) {
      await this.usersRepository.updateLastOnline(userIds);
    }
  }

  async verifyEmail({ userId }: { userId: string }) {
    return await this.usersRepository.verifyEmail({ userId });
  }
}
