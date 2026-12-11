import { InjectTransaction, Transactional, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import {
  currency,
  customerProfiles,
  DrizzleTx,
  executorProfiles,
  humanProfiles,
  legalEntityProfiles,
  profiles,
  profileType,
  role,
} from "../../db/schemas/index.js";

@Injectable()
export class ProfilesRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  @Transactional()
  async createHuman({
    userId,
    firstName,
    lastName,
    defaultRole,
  }: {
    userId: string;
    firstName: string;
    lastName: string;
    defaultRole: (typeof role.enumValues)[number];
  }) {
    const profile = await this.createProfile({ userId, type: "human", defaultRole });
    const humanProfile = await this.db
      .insert(humanProfiles)
      .values({ userId, firstName, lastName })
      .returning();
    return { profile, humanProfile };
  }

  @Transactional()
  async createLegalEntity({
    userId,
    name,
    defaultRole,
  }: {
    userId: string;
    name: string;
    defaultRole: (typeof role.enumValues)[number];
  }) {
    const profile = await this.createProfile({ userId, type: "legal_entity", defaultRole });
    const legalEntity = await this.db
      .insert(legalEntityProfiles)
      .values({ userId, name })
      .returning();
    return { profile, legalEntity };
  }

  async createExecutor({
    userId,
    rate,
    specializationId,
    skills,
  }: {
    userId: string;
    rate?: { price: number; currency: (typeof currency.enumValues)[number] };
    specializationId?: string;
    skills?: string[];
  }) {
    return await this.db.insert(executorProfiles).values({
      userId,
      rate: rate ? rate.price : undefined,
      currency: rate ? rate.currency : undefined,
      specializationId,
      skills,
    });
  }

  async createCustomer({ userId }: { userId: string }) {
    return await this.db.insert(customerProfiles).values({ userId });
  }

  private async createProfile({
    userId,
    type,
    defaultRole,
  }: {
    userId: string;
    type: (typeof profileType.enumValues)[number];
    defaultRole: (typeof role.enumValues)[number];
  }) {
    return await this.db
      .insert(profiles)
      .values({ userId, type, defaultViewMode: defaultRole })
      .returning();
  }
}
