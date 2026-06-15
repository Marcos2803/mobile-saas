import { API_ENDPOINTS } from '../../core/api/endpoints';
import { extractApiErrorMessage } from '../../core/api/errors';
import { api } from '../../core/api/client';
import { COOKIE_SESSION_TOKEN } from '../../core/api/client';
import { type AuthSessionEnvelope, normalizeAuthSessionEnvelope } from '../../core/auth/session';
import axios from 'axios';
import { Platform } from 'react-native';

type SignInResponse = {
  success?: boolean;
  cookieAuth?: boolean;
  token?: string;
  Token?: string;
  isAuthenticated?: boolean;
  IsAuthenticated?: boolean;
  session?: unknown;
  Session?: unknown;
};

type SignInResult = {
  token: string | null;
  auth: AuthSessionEnvelope;
};

type SetActiveContextPayload = {
  activeEmpresaId?: number | null;
  activeEstabelecimentoId?: number | null;
  activeProfile?: string | null;
};

const SIGN_IN_LOGIN_ENDPOINT = '/Auth/Login';
const SIGN_IN_COOKIE_ENDPOINT = '/Auth/SignIn';

function resolveTransportToken(data: SignInResponse) {
  const token = data.token ?? data.Token ?? '';

  if (token) {
    return token;
  }

  if (data.cookieAuth && data.success) {
    return COOKIE_SESSION_TOKEN;
  }

  return null;
}

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');

  if (typeof globalThis.atob === 'function') {
    return globalThis.atob(padded);
  }

  return '';
}

function normalizeClaimArray(value: unknown) {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
  }

  if (typeof value === 'string' && value.length > 0) {
    return [value];
  }

  return [];
}

function normalizeCsvClaim(value: unknown) {
  if (typeof value !== 'string') {
    return [];
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseJsonClaim(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) {
    return [];
  }

  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

function buildAuthFromJwt(token: string): AuthSessionEnvelope | null {
  try {
    const [, payload] = token.split('.');
    if (!payload) {
      return null;
    }

    const claims = JSON.parse(decodeBase64Url(payload)) as Record<string, unknown>;
    const userId =
      (typeof claims.ff_user_id === 'string' && claims.ff_user_id) ||
      (typeof claims.sub === 'string' && claims.sub) ||
      (typeof claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] === 'string' &&
        claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier']) ||
      '';
    const email =
      (typeof claims.ff_email === 'string' && claims.ff_email) ||
      (typeof claims.email === 'string' && claims.email) ||
      (typeof claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] === 'string' &&
        claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress']) ||
      '';
    const userName =
      (typeof claims.unique_name === 'string' && claims.unique_name) ||
      (typeof claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] === 'string' &&
        claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name']) ||
      '';
    const fullName =
      (typeof claims.FullName === 'string' && claims.FullName) ||
      (typeof claims.name === 'string' && claims.name) ||
      '';
    const roles = normalizeClaimArray(
      claims.role ?? claims.roles ?? claims['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
    );

    if (!userId || !email) {
      return null;
    }

    return normalizeAuthSessionEnvelope({
      isAuthenticated: true,
      session: {
        userId,
        email,
        userName,
        fullName,
        roles,
        scopes: normalizeCsvClaim(claims.ff_scopes),
        empresaIds: normalizeCsvClaim(claims.ff_empresa_ids),
        estabelecimentoIds: normalizeCsvClaim(claims.ff_estabelecimento_ids),
        activeEmpresaId: typeof claims.ff_active_empresa_id === 'string' && claims.ff_active_empresa_id ? claims.ff_active_empresa_id : null,
        activeEstabelecimentoId:
          typeof claims.ff_active_estabelecimento_id === 'string' && claims.ff_active_estabelecimento_id
            ? claims.ff_active_estabelecimento_id
            : null,
        activeProfile: typeof claims.ff_active_profile === 'string' && claims.ff_active_profile ? claims.ff_active_profile : null,
        activeCargoId: typeof claims.ff_active_cargo_id === 'string' && claims.ff_active_cargo_id ? claims.ff_active_cargo_id : null,
        activeCargoNome:
          typeof claims.ff_active_cargo_nome === 'string' && claims.ff_active_cargo_nome
            ? claims.ff_active_cargo_nome
            : null,
        operationalAssignments: parseJsonClaim(claims.ff_operational_assignments),
      },
    });
  } catch {
    return null;
  }
}

async function resolveAuthenticatedSession(
  responseData: SignInResponse,
  fallbackErrorLabel: string,
): Promise<SignInResult> {
  const token = resolveTransportToken(responseData);
  const auth = normalizeAuthSessionEnvelope(responseData);

  if (token && token !== COOKIE_SESSION_TOKEN) {
    const tokenAuth = await api
      .get<AuthSessionEnvelope>(API_ENDPOINTS.auth.whoami, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((sessionResponse) => normalizeAuthSessionEnvelope(sessionResponse.data))
      .catch(() => null);

    if (tokenAuth?.isAuthenticated && tokenAuth.session) {
      return {
        token,
        auth: tokenAuth,
      };
    }
  }

  if (auth.isAuthenticated && auth.session) {
    return {
      token,
      auth,
    };
  }

  if (token && token !== COOKIE_SESSION_TOKEN) {
    const tokenAuth = buildAuthFromJwt(token);
    if (tokenAuth?.isAuthenticated && tokenAuth.session) {
      return {
        token,
        auth: tokenAuth,
      };
    }
  }

  throw new Error(fallbackErrorLabel);
}

export const authService = {
  async signIn(email: string, password: string): Promise<SignInResult> {
    try {
      const credentials = {
        UserName: email,
        Password: password,
      };

      const response = await api.post<SignInResponse>(API_ENDPOINTS.auth.signIn, credentials).catch(async (error) => {
        const status = axios.isAxiosError(error)
          ? error.response?.status ?? error.status
          : (error as { response?: { status?: number }; status?: number })?.response?.status ??
            (error as { status?: number })?.status;

        try {
          return await api.post<SignInResponse>(SIGN_IN_LOGIN_ENDPOINT, credentials);
        } catch (loginFallbackError) {
          if (status !== 401) {
            throw error;
          }

          if (Platform.OS === 'web') {
            throw new Error(
              [
                `${API_ENDPOINTS.auth.signIn} retornou 401 para este usuario e ${SIGN_IN_LOGIN_ENDPOINT} nao resolveu o login no navegador.`,
                'No web, o fallback por cookie em /Auth/SignIn nao e confiavel quando o frontend roda em localhost e a API em outro host.',
                'Para este fluxo funcionar no navegador, /Auth/Token precisa devolver um JWT valido.',
                `Token: ${extractApiErrorMessage(error, 'Falha em /Auth/Token')}`,
                `Login: ${extractApiErrorMessage(loginFallbackError, 'Falha em /Auth/Login')}`,
              ].join(' '),
            );
          }

          try {
            const fallbackResponse = await api.post<SignInResponse>(SIGN_IN_COOKIE_ENDPOINT, credentials);
            fallbackResponse.data = {
              ...fallbackResponse.data,
              success: true,
              cookieAuth: true,
            };
            return fallbackResponse;
          } catch (cookieFallbackError) {
            throw new Error(
              [
                'Token, Login e SignIn falharam em sequencia.',
                `Token: ${extractApiErrorMessage(error, 'Falha em /Auth/Token')}`,
                `Login: ${extractApiErrorMessage(loginFallbackError, 'Falha em /Auth/Login')}`,
                `SignIn: ${extractApiErrorMessage(cookieFallbackError, 'Falha em /Auth/SignIn')}`,
              ].join(' '),
            );
          }
        }
      });
      const result = await resolveAuthenticatedSession(
        response.data,
        `A API nao retornou uma sessao valida no endpoint ${API_ENDPOINTS.auth.signIn}.`,
      );

      if (!result.token && API_ENDPOINTS.auth.signIn === '/Auth/Token') {
        throw new Error('A API autenticou, mas /Auth/Token nao retornou o JWT necessario para o app.');
      }

      return result;
    } catch (error) {
      throw new Error(`Falha no SignIn [diag-auth-v2]: ${extractApiErrorMessage(error, 'Nao foi possivel concluir a autenticacao no momento.')}`);
    }
  },

  async setActiveContext(payload: SetActiveContextPayload): Promise<SignInResult> {
    try {
      const response = await api.post<SignInResponse>(API_ENDPOINTS.auth.setActiveContext, {
        activeEmpresaId: payload.activeEmpresaId ?? undefined,
        activeEstabelecimentoId: payload.activeEstabelecimentoId ?? undefined,
        activeProfile: payload.activeProfile ?? undefined,
      });

      return await resolveAuthenticatedSession(
        response.data,
        `A API nao retornou uma sessao valida no endpoint ${API_ENDPOINTS.auth.setActiveContext}.`,
      );
    } catch (error) {
      throw new Error(
        `Falha em /Auth/SetActiveContext: ${extractApiErrorMessage(
          error,
          'Nao foi possivel trocar o contexto ativo no momento.',
        )}`,
      );
    }
  },

  async getWhoAmI(token?: string | null): Promise<AuthSessionEnvelope> {
    try {
      const response = await api.get<AuthSessionEnvelope>(API_ENDPOINTS.auth.whoami, {
        headers: token && token !== COOKIE_SESSION_TOKEN ? { Authorization: `Bearer ${token}` } : undefined,
      });
      return normalizeAuthSessionEnvelope(response.data);
    } catch (error) {
      throw new Error(`Falha em /Auth/whoami: ${extractApiErrorMessage(error, 'Nao foi possivel concluir a autenticacao no momento.')}`);
    }
  },

  async forgotPassword(email: string) {
    try {
      const response = await api.post<{ token?: string; email?: string }>(API_ENDPOINTS.auth.forgotPassword, {
        email,
      });

      if (response.status >= 200 && response.status < 300) {
        return;
      }

      throw new Error('Nao foi possivel iniciar a recuperacao de senha.');
    } catch (error) {
      throw new Error(`Falha em /Auth/ForgotPassword: ${extractApiErrorMessage(error, 'Nao foi possivel iniciar a recuperacao de senha.')}`);
    }
  },

  async logout() {
    try {
      await api.post(API_ENDPOINTS.auth.logout);
    } catch {
      // O logout local deve continuar mesmo se a API falhar.
    }
  },
};
