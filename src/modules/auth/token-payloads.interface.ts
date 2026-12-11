export interface AccessTokenPayload {
  userId: string;
  familyId: string;
}

export interface RefreshTokenPayload {
  jti: string;
  userId: string;
  familyId: string;
}
