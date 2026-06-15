import { create } from 'zustand';

import { buildAuthContext, normalizeAuthSessionEnvelope, type AuthContext, type AuthSession, type AuthSessionEnvelope } from '../core/auth/session';
import { hasStudentRole, hasVisitorRole, isStudentProfile } from '../core/auth/roleHelpers';
import {
  type StudentCurrentPlan,
  type StudentEligibility,
  type StudentInstallment,
  type StudentOfficialContract,
} from '../features/student/plans/types/plans';
import { planService } from '../features/student/plans/services/planService';
import { type StudentAccount, studentService } from '../services/api/studentService';
import { authService } from '../services/api/authService';
import {
  clearAuthToken,
  clearStoredAuthSession,
  getAuthToken,
  getStoredAuthSession,
  setAuthToken,
  setStoredAuthSession,
} from '../services/storage/tokenStorage';
import { env } from '../config/env';

type PersistedAuthPayload = {
  auth: AuthSessionEnvelope;
};

type StudentContextSnapshot = {
  studentAccount: StudentAccount | null;
  currentPlan: StudentCurrentPlan | null;
  studentContract: StudentOfficialContract | null;
  studentInstallments: StudentInstallment[];
  studentEligibility: StudentEligibility | null;
};

type StudentContextLoadResult = StudentContextSnapshot & {
  degraded: boolean;
  issues: string[];
};

type RefreshStudentContextResult = {
  status: 'success' | 'degraded' | 'unauthorized' | 'error';
  message?: string | null;
  issues?: string[];
};

function createEmptyStudentContext(): StudentContextSnapshot {
  return {
    studentAccount: null,
    currentPlan: null,
    studentContract: null,
    studentInstallments: [],
    studentEligibility: null,
  };
}

function buildStudentContextError(issues: string[]) {
  if (!issues.length) {
    return null;
  }

  return [
    'Alguns dados do aluno nao puderam ser atualizados nesta tentativa.',
    issues[0],
  ].join(' ');
}

async function loadStudentContext(
  session: AuthSession,
  token?: string | null,
  fallbackContext: StudentContextSnapshot = createEmptyStudentContext(),
): Promise<StudentContextLoadResult> {
  const shouldLoadOfficialStudentContext = shouldLoadStudentContext(session);
  const shouldLoadLegacyCurrentPlan =
    env.legacyCompatibility.mobileCurrentPlanHydrationEnabled &&
    hasVisitorRole(session.roles) &&
    !shouldLoadOfficialStudentContext;
  const [studentAccountResult, officialContractResult, installmentsResult, eligibilityResult, legacyCurrentPlanResult] =
    await Promise.allSettled([
      shouldLoadOfficialStudentContext
        ? studentService.getStudentAccount(session.userId, session.email, token)
        : Promise.resolve(null),
      shouldLoadOfficialStudentContext ? planService.getOfficialContract(token) : Promise.resolve(null),
      shouldLoadOfficialStudentContext ? planService.getInstallments(token) : Promise.resolve([]),
      shouldLoadOfficialStudentContext ? planService.getEligibility(token) : Promise.resolve(null),
      shouldLoadLegacyCurrentPlan
        ? planService.getLegacyCurrentPlan(session.userId, session.email, token)
        : Promise.resolve(null),
    ]);

  const issues = shouldLoadOfficialStudentContext
    ? [
        studentAccountResult,
        officialContractResult,
        installmentsResult,
        eligibilityResult,
      ]
        .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
        .map((result) =>
          result.reason instanceof Error
            ? result.reason.message
            : 'Nao foi possivel atualizar uma das leituras do aluno.',
        )
    : [];

  return {
    studentAccount:
      studentAccountResult.status === 'fulfilled' ? studentAccountResult.value : fallbackContext.studentAccount,
    currentPlan:
      legacyCurrentPlanResult.status === 'fulfilled' ? legacyCurrentPlanResult.value : fallbackContext.currentPlan,
    studentContract:
      officialContractResult.status === 'fulfilled'
        ? officialContractResult.value
        : fallbackContext.studentContract,
    studentInstallments:
      installmentsResult.status === 'fulfilled'
        ? installmentsResult.value
        : fallbackContext.studentInstallments,
    studentEligibility:
      eligibilityResult.status === 'fulfilled'
        ? eligibilityResult.value
        : fallbackContext.studentEligibility,
    degraded: issues.length > 0,
    issues,
  };
}

function shouldLoadStudentContext(session: AuthSession | null) {
  if (!session) {
    return false;
  }

  return hasStudentRole(session.roles) || isStudentProfile(session.activeProfile);
}

function createEmptyAuthState() {
  return {
    token: null,
    isAuthenticated: false,
    session: null,
    authContext: buildAuthContext(null),
    ...createEmptyStudentContext(),
  };
}

async function persistAuthState(auth: AuthSessionEnvelope) {
  await setStoredAuthSession(JSON.stringify({ auth } satisfies PersistedAuthPayload));
}

async function clearPersistedAuthState() {
  await Promise.all([clearAuthToken(), clearStoredAuthSession()]);
}

type AuthState = {
  token: string | null;
  isAuthenticated: boolean;
  session: AuthSession | null;
  authContext: AuthContext;
  studentAccount: StudentAccount | null;
  currentPlan: StudentCurrentPlan | null;
  studentContract: StudentOfficialContract | null;
  studentInstallments: StudentInstallment[];
  studentEligibility: StudentEligibility | null;
  studentContextError: string | null;
  isLoading: boolean;
  signInError: string | null;
  hydrateSession: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<boolean>;
  refreshStudentContext: () => Promise<RefreshStudentContextResult>;
  switchActiveContext: (activeEstabelecimentoId: number) => Promise<void>;
  signOut: () => Promise<void>;
  handleUnauthorized: () => Promise<void>;
};

async function applyAuthenticatedState(
  set: (partial: Partial<AuthState>) => void,
  get: () => AuthState,
  auth: AuthSessionEnvelope,
  token: string | null,
  options?: {
    skipStudentContext?: boolean;
    showGlobalLoading?: boolean;
    preserveStudentContextWhileRefreshing?: boolean;
  },
) {
  const session = auth.session;

  if (!auth.isAuthenticated || !session) {
    await clearPersistedAuthState();
    set({
      ...createEmptyAuthState(),
      isLoading: false,
      studentContextError: null,
      signInError: null,
    });
    return;
  }

  if (token) {
    await setAuthToken(token);
  } else {
    await clearAuthToken();
  }

  await persistAuthState(auth);

  const existingState = get();
  const fallbackContext: StudentContextSnapshot =
    options?.preserveStudentContextWhileRefreshing
      ? {
          studentAccount: existingState.studentAccount,
          currentPlan: env.legacyCompatibility.mobileCurrentPlanHydrationEnabled ? existingState.currentPlan : null,
          studentContract: existingState.studentContract,
          studentInstallments: existingState.studentInstallments,
          studentEligibility: existingState.studentEligibility,
        }
      : createEmptyStudentContext();

  set({
    token,
    isAuthenticated: true,
    session,
    authContext: buildAuthContext(session),
    ...fallbackContext,
    isLoading: options?.showGlobalLoading ?? true,
    studentContextError: null,
    signInError: null,
  });

  let loadedStudentContext = fallbackContext;
  let studentContextError: string | null = null;

  if (!options?.skipStudentContext && (shouldLoadStudentContext(session) || hasVisitorRole(session.roles))) {
    const loadedContext = await loadStudentContext(session, token, fallbackContext);
    loadedStudentContext = {
      studentAccount: loadedContext.studentAccount,
      currentPlan: loadedContext.currentPlan,
      studentContract: loadedContext.studentContract,
      studentInstallments: loadedContext.studentInstallments,
      studentEligibility: loadedContext.studentEligibility,
    };
    studentContextError = loadedContext.degraded ? buildStudentContextError(loadedContext.issues) : null;
  }

  set({
    token,
    isAuthenticated: true,
    session,
    authContext: buildAuthContext(session),
    ...loadedStudentContext,
    isLoading: false,
    studentContextError,
    signInError: null,
  });
}

export const useAuthStore = create<AuthState>((set, get) => ({
  ...createEmptyAuthState(),
  isLoading: true,
  studentContextError: null,
  signInError: null,
  hydrateSession: async () => {
    try {
      const [token, storedAuth] = await Promise.all([getAuthToken(), getStoredAuthSession()]);

      if (!storedAuth) {
        if (!token) {
          set({
            ...createEmptyAuthState(),
            isLoading: false,
            studentContextError: null,
            signInError: null,
          });
          return;
        }

        const auth = await authService.getWhoAmI(token);
        await applyAuthenticatedState(set, get, auth, token);
        return;
      }

      const parsedAuth = normalizeAuthSessionEnvelope((JSON.parse(storedAuth) as PersistedAuthPayload).auth);

      if (!parsedAuth.isAuthenticated || !parsedAuth.session) {
        await clearPersistedAuthState();
        set({
          ...createEmptyAuthState(),
          isLoading: false,
          studentContextError: null,
          signInError: null,
        });
        return;
      }

      set({
        token,
        isAuthenticated: true,
        session: parsedAuth.session,
        authContext: buildAuthContext(parsedAuth.session),
        ...createEmptyStudentContext(),
        isLoading: true,
        studentContextError: null,
        signInError: null,
      });

      const refreshedAuth = await authService.getWhoAmI(token);
      await applyAuthenticatedState(set, get, refreshedAuth, token);
    } catch {
      await clearPersistedAuthState();
      set({
        ...createEmptyAuthState(),
        isLoading: false,
        studentContextError: null,
        signInError: null,
      });
    }
  },
  signInWithPassword: async (email: string, password: string) => {
    set({
      ...createEmptyAuthState(),
      isLoading: true,
      signInError: null,
    });

    try {
      await clearPersistedAuthState();
      const normalizedEmail = email.trim();
      const normalizedPassword = password;
      const { token, auth } = await authService.signIn(normalizedEmail, normalizedPassword);
      await applyAuthenticatedState(set, get, auth, token);
      return true;
    } catch (error) {
      await clearPersistedAuthState();
      set({
        ...createEmptyAuthState(),
        isLoading: false,
        studentContextError: null,
        signInError: error instanceof Error ? error.message : 'Nao foi possivel entrar.',
      });
      return false;
    }
  },
  refreshStudentContext: async () => {
    const { token, isAuthenticated } = get();

    if (!isAuthenticated) {
      set({
        ...createEmptyAuthState(),
        ...createEmptyStudentContext(),
        studentContextError: null,
      });
      return {
        status: 'unauthorized',
        message: 'Sua sessao expirou. Entre novamente para continuar.',
      };
    }

    try {
      const auth = await authService.getWhoAmI(token);
      await applyAuthenticatedState(set, get, auth, token, {
        showGlobalLoading: false,
        preserveStudentContextWhileRefreshing: true,
      });

      const { studentContextError } = get();

      if (studentContextError) {
        return {
          status: 'degraded',
          message: studentContextError,
        };
      }

      return {
        status: 'success',
        message: null,
      };
    } catch (error) {
      const latestState = get();

      if (!latestState.isAuthenticated) {
        return {
          status: 'unauthorized',
          message: 'Sua sessao expirou. Entre novamente para continuar.',
        };
      }

      const message =
        error instanceof Error ? error.message : 'Nao foi possivel atualizar os dados do aluno no momento.';

      set({
        isLoading: false,
        studentContextError: message,
        signInError: null,
      });

      return {
        status: 'error',
        message,
      };
    }
  },
  switchActiveContext: async (activeEstabelecimentoId: number) => {
    const { token, isAuthenticated, session } = get();

    if (!isAuthenticated || !session) {
      throw new Error('Sua sessao expirou. Entre novamente para continuar.');
    }

    if (!activeEstabelecimentoId || Number.isNaN(activeEstabelecimentoId)) {
      throw new Error('Selecione uma unidade valida para trocar o contexto.');
    }

    set({ signInError: null });

    try {
      const result = await authService.setActiveContext({
        activeEstabelecimentoId,
        activeProfile: session.activeProfile,
      });

      await applyAuthenticatedState(set, get, result.auth, result.token ?? token, {
        showGlobalLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        studentContextError: null,
        signInError: error instanceof Error ? error.message : 'Nao foi possivel trocar o contexto ativo.',
      });
      throw error;
    }
  },
  signOut: async () => {
    await authService.logout();
    await clearPersistedAuthState();
    set({
      ...createEmptyAuthState(),
      isLoading: false,
      studentContextError: null,
      signInError: null,
    });
  },
  handleUnauthorized: async () => {
    await clearPersistedAuthState();
    set({
      ...createEmptyAuthState(),
      isLoading: false,
      studentContextError: null,
      signInError: 'Sua sessao expirou. Entre novamente para continuar.',
    });
  },
}));
