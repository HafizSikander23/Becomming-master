import type { UserAccount } from '../types';
import { getInitials } from '../utils/format';
import { mapApiRole, type ApiAuthUser } from './auth';

export function mapApiUserToAccount(user: ApiAuthUser): UserAccount {
  const role = mapApiRole(user.roleCode);
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role,
    roleLabel: user.roleLabel,
    title: user.roleLabel,
    avatarInitials: getInitials(user.fullName),
    lastLogin: new Date().toISOString(),
  };
}
