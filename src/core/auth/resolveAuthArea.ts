import { hasManagerRole, hasStudentRole, hasVisitorRole, isManagerProfile, isStudentProfile, resolvePersona } from './roleHelpers';

type ResolveAuthAreaInput = {
  roles?: string[];
  activeProfile?: string | null;
  hasStudentAccount?: boolean;
  hasEmpresa?: boolean;
  hasEstabelecimento?: boolean;
};

export function resolveAuthArea({
  roles = [],
  activeProfile,
  hasStudentAccount = false,
  hasEmpresa = false,
  hasEstabelecimento = false,
}: ResolveAuthAreaInput) {
  const hasManagerAccess = hasManagerRole(roles) || isManagerProfile(activeProfile) || hasEmpresa;
  const normalizedProfile = activeProfile?.toUpperCase() ?? null;
  const hasStudentAccess =
    hasStudentRole(roles) ||
    isStudentProfile(normalizedProfile) ||
    hasStudentAccount ||
    hasEmpresa ||
    hasEstabelecimento;
  const isVisitorOnly = hasVisitorRole(roles) && !hasStudentAccess;
  const persona = resolvePersona({
    roles,
    activeProfile,
    hasStudentAccess,
    hasManagerAccess,
  });

  return {
    persona,
    hasManagerAccess,
    hasStudentAccess,
    isVisitorOnly,
  };
}
