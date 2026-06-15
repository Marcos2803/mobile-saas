export type AuthOperationalAssignment = {
  empresaId: string;
  estabelecimentoId: string;
  cargoId: string | null;
  cargoNome: string | null;
  scopes: string[];
  source: string | null;
};

export type AuthSession = {
  userId: string;
  email: string;
  userName: string | null;
  fullName: string | null;
  roles: string[];
  scopes: string[];
  empresaIds: string[];
  estabelecimentoIds: string[];
  activeEmpresaId: string | null;
  activeEstabelecimentoId: string | null;
  activeProfile: string | null;
  activeCargoId: string | null;
  activeCargoNome: string | null;
  operationalAssignments: AuthOperationalAssignment[];
};

export type AuthSessionEnvelope = {
  isAuthenticated: boolean;
  session: AuthSession | null;
};

export type AuthContext = {
  empresaIds: string[];
  estabelecimentoIds: string[];
  activeEmpresaId: string | null;
  activeEstabelecimentoId: string | null;
  activeProfile: string | null;
  activeCargoId: string | null;
  activeCargoNome: string | null;
  primaryEmpresaId: string | null;
  primaryEstabelecimentoId: string | null;
  scopes: string[];
  operationalAssignments: AuthOperationalAssignment[];
  hasEmpresa: boolean;
  hasEstabelecimento: boolean;
};

function normalizeStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .flatMap((item) => {
      if (typeof item === 'number' && Number.isFinite(item)) {
        return String(item);
      }

      if (typeof item === 'string' && item.trim().length > 0) {
        return item.trim();
      }

      return [];
    })
    .filter(Boolean);
}

function normalizeNullableString(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeObject(value: unknown) {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function normalizeOperationalAssignments(value: unknown): AuthOperationalAssignment[] {
  if (typeof value === 'string') {
    try {
      return normalizeOperationalAssignments(JSON.parse(value));
    } catch {
      return [];
    }
  }

  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      const raw = normalizeObject(item);
      const empresaId = normalizeNullableString(raw.empresaId ?? raw.EmpresaId);
      const estabelecimentoId = normalizeNullableString(
        raw.estabelecimentoId ?? raw.EstabelecimentoId,
      );

      if (!empresaId || !estabelecimentoId) {
        return null;
      }

      return {
        empresaId,
        estabelecimentoId,
        cargoId: normalizeNullableString(raw.cargoId ?? raw.CargoId),
        cargoNome: normalizeNullableString(raw.cargoNome ?? raw.CargoNome),
        scopes: normalizeStringArray(raw.scopes ?? raw.Scopes),
        source: normalizeNullableString(raw.source ?? raw.Source),
      };
    })
    .filter((item): item is AuthOperationalAssignment => Boolean(item));
}

export function normalizeAuthSessionEnvelope(payload: unknown): AuthSessionEnvelope {
  const root = normalizeObject(payload);
  const rawSession = normalizeObject(root.session ?? root.Session);
  const empresaIds = normalizeStringArray(rawSession.empresaIds ?? rawSession.EmpresaIds);
  const estabelecimentoIds = normalizeStringArray(
    rawSession.estabelecimentoIds ?? rawSession.EstabelecimentoIds,
  );

  const userId =
    (typeof rawSession.userId === 'string' && rawSession.userId) ||
    (typeof rawSession.UserId === 'string' && rawSession.UserId) ||
    '';
  const email =
    (typeof rawSession.email === 'string' && rawSession.email) ||
    (typeof rawSession.Email === 'string' && rawSession.Email) ||
    '';
  const userName = normalizeNullableString(rawSession.userName ?? rawSession.UserName);
  const fullName = normalizeNullableString(rawSession.fullName ?? rawSession.FullName);
  const roles = normalizeStringArray(rawSession.roles ?? rawSession.Roles);
  const scopes = normalizeStringArray(rawSession.scopes ?? rawSession.Scopes);
  const activeEmpresaId = normalizeNullableString(rawSession.activeEmpresaId ?? rawSession.ActiveEmpresaId);
  const activeEstabelecimentoId = normalizeNullableString(
    rawSession.activeEstabelecimentoId ?? rawSession.ActiveEstabelecimentoId,
  );
  const activeProfile = normalizeNullableString(rawSession.activeProfile ?? rawSession.ActiveProfile);
  const activeCargoId = normalizeNullableString(rawSession.activeCargoId ?? rawSession.ActiveCargoId);
  const activeCargoNome = normalizeNullableString(rawSession.activeCargoNome ?? rawSession.ActiveCargoNome);
  const operationalAssignments = normalizeOperationalAssignments(
    rawSession.operationalAssignments ?? rawSession.OperationalAssignments,
  );
  const isAuthenticated = Boolean(root.isAuthenticated ?? root.IsAuthenticated);

  if (!isAuthenticated || !userId || !email) {
    return {
      isAuthenticated: false,
      session: null,
    };
  }

  return {
    isAuthenticated: true,
    session: {
      userId,
      email,
      userName,
      fullName,
      roles,
      scopes,
      empresaIds,
      estabelecimentoIds,
      activeEmpresaId,
      activeEstabelecimentoId,
      activeProfile,
      activeCargoId,
      activeCargoNome,
      operationalAssignments,
    },
  };
}

export function buildAuthContext(session: AuthSession | null): AuthContext {
  const empresaIds = session?.empresaIds ?? [];
  const estabelecimentoIds = session?.estabelecimentoIds ?? [];
  const primaryEmpresaId = session?.activeEmpresaId ?? empresaIds[0] ?? null;
  const primaryEstabelecimentoId = session?.activeEstabelecimentoId ?? estabelecimentoIds[0] ?? null;

  return {
    empresaIds,
    estabelecimentoIds,
    activeEmpresaId: session?.activeEmpresaId ?? null,
    activeEstabelecimentoId: session?.activeEstabelecimentoId ?? null,
    activeProfile: session?.activeProfile ?? null,
    activeCargoId: session?.activeCargoId ?? null,
    activeCargoNome: session?.activeCargoNome ?? null,
    primaryEmpresaId,
    primaryEstabelecimentoId,
    scopes: session?.scopes ?? [],
    operationalAssignments: session?.operationalAssignments ?? [],
    hasEmpresa: empresaIds.length > 0,
    hasEstabelecimento: estabelecimentoIds.length > 0,
  };
}

export function parseNumericId(value: string | null) {
  if (!value) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
