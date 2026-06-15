import axios from 'axios';

export function extractApiErrorMessage(error: unknown, fallbackMessage: string) {
  if (axios.isAxiosError(error)) {
    const requestPath = error.config?.url ? `rota: ${error.config.url}.` : null;
    const baseUrl = error.config?.baseURL ? `base: ${error.config.baseURL}.` : null;

    if (!error.response) {
      const parts = [
        'Nao foi possivel conectar com a API FourFit.',
        baseUrl,
        requestPath,
        error.code ? `codigo: ${error.code}.` : null,
        error.message ? `detalhe: ${error.message}.` : null,
      ].filter(Boolean);

      return `${parts.join(' ')} Verifique se o backend esta em execucao e se a URL configurada no app esta correta.`;
    }

    const apiMessage =
      (typeof error.response?.data === 'string' && error.response.data) ||
      (error.response?.data as { message?: string; Message?: string } | undefined)?.message ||
      (error.response?.data as { message?: string; Message?: string } | undefined)?.Message;

    if (apiMessage) {
      return [`status ${error.response.status}: ${apiMessage}`, baseUrl, requestPath].filter(Boolean).join(' ');
    }

    if (error.message) {
      return [`status ${error.response.status}: ${error.message}`, baseUrl, requestPath].filter(Boolean).join(' ');
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
}

export function isNotFoundError(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 404;
}
