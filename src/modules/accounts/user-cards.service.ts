import { Injectable, NotFoundException } from "@nestjs/common";
import { UserCardsRepository } from "./user-cards.repository.js";

@Injectable()
export class UserCardsService {
  constructor(private readonly userCardsRepository: UserCardsRepository) {}

  async findByIds(userIds: string[]) {
    const ids = [...new Set(userIds)];
    const rows = ids.length > 0 ? await this.userCardsRepository.findByIds(ids) : [];
    return new Map(
      rows.map(({ userId, name, avatarId, city, isOnline }) => [
        userId,
        { userId, name, avatarId, city, isOnline },
      ]),
    );
  }

  async getPublicProfile(userId: string) {
    const [profile] = await this.userCardsRepository.findByIds([userId]);
    if (!profile) {
      throw new NotFoundException("Profile is not found");
    }
    return profile;
  }
}
