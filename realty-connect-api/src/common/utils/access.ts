import { RoleName } from '../enums';
import { AuthUser } from '../interfaces/auth-user.interface';

export function isAdmin(user?: AuthUser | null): boolean {
  return user?.role === RoleName.Admin;
}

export function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 3)}...`;
}
