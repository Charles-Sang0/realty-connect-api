import { RoleName } from '../enums';

export interface AuthUser {
  userId: number;
  email: string;
  role: RoleName;
}

export interface JwtPayload {
  sub: number;
  email: string;
  role: RoleName;
}
