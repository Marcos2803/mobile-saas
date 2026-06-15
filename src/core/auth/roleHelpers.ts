const STUDENT_ROLES = ['ALUNO', 'CLIENTE_ACADEMIA'] as const;
const MANAGER_ROLES = ['GESTOR', 'ADMIN', 'GERENTE', 'PROPRIETARIO'] as const;
const VISITOR_ROLE = 'VISITANTE';
const MANAGER_PROFILES = ['GESTOR', 'ADMIN', 'GERENTE', 'PROPRIETARIO'] as const;
const STUDENT_PROFILES = ['ALUNO'] as const;

export type ActivePersona = 'visitor' | 'student' | 'manager';

export function normalizeRoles(roles: string[] = []) {
  return roles.map((role) => role.toUpperCase());
}

export function hasAnyRole(roles: string[] = [], allowedRoles: readonly string[]) {
  const normalizedRoles = normalizeRoles(roles);
  return allowedRoles.some((role) => normalizedRoles.includes(role));
}

export function hasStudentRole(roles: string[] = []) {
  return hasAnyRole(roles, STUDENT_ROLES);
}

export function hasManagerRole(roles: string[] = []) {
  return hasAnyRole(roles, MANAGER_ROLES);
}

export function hasVisitorRole(roles: string[] = []) {
  return normalizeRoles(roles).includes(VISITOR_ROLE);
}

export function normalizeProfile(profile?: string | null) {
  return profile?.toUpperCase() ?? null;
}

export function isStudentProfile(profile?: string | null) {
  const normalized = normalizeProfile(profile);
  return normalized ? STUDENT_PROFILES.includes(normalized as (typeof STUDENT_PROFILES)[number]) : false;
}

export function isManagerProfile(profile?: string | null) {
  const normalized = normalizeProfile(profile);
  return normalized ? MANAGER_PROFILES.includes(normalized as (typeof MANAGER_PROFILES)[number]) : false;
}

export function resolvePersona(input: {
  roles?: string[];
  activeProfile?: string | null;
  hasStudentAccess?: boolean;
  hasManagerAccess?: boolean;
}): ActivePersona {
  const { roles = [], activeProfile, hasStudentAccess = false, hasManagerAccess = false } = input;

  if (hasManagerRole(roles) || isManagerProfile(activeProfile) || hasManagerAccess) {
    return 'manager';
  }

  if (hasStudentRole(roles) || isStudentProfile(activeProfile) || hasStudentAccess) {
    return 'student';
  }

  return 'visitor';
}
