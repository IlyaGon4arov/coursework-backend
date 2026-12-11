import { Injectable, InternalServerErrorException } from "@nestjs/common";
import { ProfilesRepository } from "./profiles.repository.js";
import { Transactional } from "@nestjs-cls/transactional";
import { role } from "../../db/schemas/enums.js";

interface CreateBase {
  userId: string;
  defaultRole: (typeof role.enumValues)[number];
}

interface CreateHuman extends CreateBase {
  type: "human";
  firstName: string;
  lastName: string;
}

interface CreateLegalEntity extends CreateBase {
  type: "legal_entity";
  name: string;
}

@Injectable()
export class ProfilesService {
  constructor(private readonly profilesRepository: ProfilesRepository) {}

  @Transactional()
  async create(input: CreateHuman | CreateLegalEntity) {
    switch (input.type) {
      case "human":
        await this.profilesRepository.createHuman({
          userId: input.userId,
          firstName: input.firstName,
          lastName: input.lastName,
          defaultRole: input.defaultRole,
        });
        break;
      case "legal_entity":
        await this.profilesRepository.createLegalEntity({
          userId: input.userId,
          name: input.name,
          defaultRole: input.defaultRole,
        });
        break;
      default:
        throw new InternalServerErrorException();
    }
    await this.profilesRepository.createExecutor({ userId: input.userId });
    await this.profilesRepository.createCustomer({ userId: input.userId });
  }
}
