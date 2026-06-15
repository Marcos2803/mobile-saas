import { API_ENDPOINTS } from '../../../../core/api/endpoints';
import { extractApiErrorMessage } from '../../../../core/api/errors';
import { type AuthSession, parseNumericId } from '../../../../core/auth/session';
import { api } from '../../../../core/api/client';
import type { StudentContextOption } from '../types/context';

type EstablishmentDetailResponse = {
  EstabelecimentoId?: number;
  NomeFantasia?: string;
  EmpresaId?: number;
  EnderecoEstabelecimentos?: {
    Cidade?: string;
    Estado?: string;
  } | null;
};

type LoadContextOptionsInput = {
  session: AuthSession;
  currentCompanyLabel?: string | null;
  currentUnitLabel?: string | null;
};

type EstablishmentContextDetail = {
  estabelecimentoId: number;
  estabelecimentoLabel: string;
  empresaId: number;
  descricao: string;
};

async function getEstablishmentById(estabelecimentoId: number) {
  const response = await api.get<EstablishmentDetailResponse>(API_ENDPOINTS.establishments.byId, {
    params: { EstabelecimentoId: estabelecimentoId },
  });

  const cidade = response.data.EnderecoEstabelecimentos?.Cidade?.trim() ?? '';
  const estado = response.data.EnderecoEstabelecimentos?.Estado?.trim() ?? '';
  const descricao = [cidade, estado].filter(Boolean).join(' - ') || 'Unidade disponivel para autoatendimento.';

  return {
    estabelecimentoId:
      response.data.EstabelecimentoId && response.data.EstabelecimentoId > 0
        ? response.data.EstabelecimentoId
        : estabelecimentoId,
    estabelecimentoLabel:
      response.data.NomeFantasia?.trim() || `Unidade ${estabelecimentoId}`,
    empresaId: response.data.EmpresaId ?? 0,
    descricao,
  } satisfies EstablishmentContextDetail;
}

export const contextService = {
  async getAvailableContexts({
    session,
    currentCompanyLabel,
    currentUnitLabel,
  }: LoadContextOptionsInput): Promise<StudentContextOption[]> {
    const activeEstabelecimentoId = parseNumericId(session.activeEstabelecimentoId);
    const activeEmpresaId = parseNumericId(session.activeEmpresaId);
    const assignmentMap = new Map(
      session.operationalAssignments.map((assignment) => [assignment.estabelecimentoId, assignment]),
    );
    const establishmentIds = [
      ...new Set(
        (session.operationalAssignments.length
          ? session.operationalAssignments.map((assignment) => assignment.estabelecimentoId)
          : session.estabelecimentoIds
        ).filter(Boolean),
      ),
    ]
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value) && value > 0);

    if (!establishmentIds.length) {
      return [];
    }

    try {
      const detailResults = await Promise.allSettled(
        establishmentIds.map((estabelecimentoId) => getEstablishmentById(estabelecimentoId)),
      );

      return establishmentIds
        .map((estabelecimentoId, index) => {
          const detailResult = detailResults[index];
          const assignment = assignmentMap.get(String(estabelecimentoId));
          const detail =
            detailResult?.status === 'fulfilled'
              ? detailResult.value
              : {
                  estabelecimentoId,
                  estabelecimentoLabel: `Unidade ${estabelecimentoId}`,
                  empresaId: Number(assignment?.empresaId ?? activeEmpresaId ?? 0),
                  descricao: 'Unidade vinculada a sua sessao.',
                };
          const isActive = activeEstabelecimentoId === estabelecimentoId;
          const empresaId = detail.empresaId || Number(assignment?.empresaId ?? activeEmpresaId ?? 0);
          const empresaLabel =
            isActive && currentCompanyLabel
              ? currentCompanyLabel
              : empresaId > 0
                ? `Empresa ${empresaId}`
                : 'Empresa vinculada';

          return {
            empresaId,
            empresaLabel,
            estabelecimentoId,
            estabelecimentoLabel:
              isActive && currentUnitLabel ? currentUnitLabel : detail.estabelecimentoLabel,
            descricao: detail.descricao,
            cargoNome: assignment?.cargoNome ?? null,
            scopes: assignment?.scopes ?? [],
            source: assignment?.source ?? null,
            isActive,
          } satisfies StudentContextOption;
        })
        .sort((left, right) => {
          if (left.isActive !== right.isActive) {
            return left.isActive ? -1 : 1;
          }

          return left.estabelecimentoLabel.localeCompare(right.estabelecimentoLabel, 'pt-BR');
        });
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(
          error,
          'Nao foi possivel carregar as opcoes de contexto da sua sessao.',
        ),
      );
    }
  },
};
