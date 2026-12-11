import { InternalServerErrorException } from "@nestjs/common";

export function takeFirstOrThrow<T extends any>(array: T[]): T {
  const first = array[0];
  if (first === undefined) {
    throw new InternalServerErrorException();
  }
  return first;
}
