const SCOPE_ALIASES: Record<string, string[]> = {
  'unit.staff.read': ['unit.funcionarios.read'],
  'unit.funcionarios.read': ['unit.staff.read'],
  'unit.staff.write': ['unit.funcionarios.write'],
  'unit.funcionarios.write': ['unit.staff.write'],
};

function normalizeScope(scope?: string | null) {
  return scope?.trim().toLowerCase() ?? '';
}

export function hasScope(scopes: string[] = [], expectedScope?: string | null) {
  const normalizedExpectedScope = normalizeScope(expectedScope);

  if (!normalizedExpectedScope) {
    return false;
  }

  const normalizedScopes = new Set(scopes.map((scope) => normalizeScope(scope)).filter(Boolean));

  if (normalizedScopes.has(normalizedExpectedScope)) {
    return true;
  }

  const aliases = SCOPE_ALIASES[normalizedExpectedScope] ?? [];
  return aliases.some((alias) => normalizedScopes.has(alias));
}
