import { Concurso } from '../types';
import {
  ordenarConcursosCronologicamente,
  validarConcurso
} from './lotomaniaData';

export interface SyncCaixaResultado {
  sucesso: boolean;
  concursos: Concurso[];
  novos: number;
  atualizados: number;
  ultimoConcurso: number;
  fonte?: string;
  mensagem: string;
}

export interface SyncStatusUI {
  estado: 'ocioso' | 'sincronizando' | 'sucesso' | 'erro';
  mensagem?: string;
  fonte?: string;
  ultimoConcurso?: number;
}

/**
 * Mescla concursos oficiais baixados com a base local existente, validando cada registro
 * e impedindo duplicidades.
 */
export function mesclarConcursosCaixa(
  existentes: Concurso[],
  recebidos: Concurso[]
): {
  concursos: Concurso[];
  novos: number;
  atualizados: number;
  ultimoConcurso: number;
} {
  const mapa = new Map<number, Concurso>(existentes.map((c) => [c.numero, c]));
  let novos = 0;
  let atualizados = 0;

  for (const item of recebidos) {
    const normalizado: Concurso = {
      numero: Number(item.numero),
      data: String(item.data),
      dezenas: Array.isArray(item.dezenas)
        ? [...item.dezenas].map(Number).sort((a, b) => a - b)
        : [],
      arrecadacao: typeof item.arrecadacao === 'number' ? item.arrecadacao : undefined,
      ganhadores20: typeof item.ganhadores20 === 'number' ? item.ganhadores20 : undefined,
      ganhadores0: typeof item.ganhadores0 === 'number' ? item.ganhadores0 : undefined,
      premio20: typeof item.premio20 === 'number' ? item.premio20 : undefined,
      status: 'oficial',
      atualizadoEm: item.atualizadoEm || new Date().toISOString()
    };

    const val = validarConcurso(normalizado);
    if (!val.valido) continue;

    const atual = mapa.get(normalizado.numero);
    if (!atual) {
      mapa.set(normalizado.numero, normalizado);
      novos++;
    } else if (atual.status !== 'oficial') {
      mapa.set(normalizado.numero, normalizado);
      atualizados++;
    }
  }

  const ordenados = ordenarConcursosCronologicamente(Array.from(mapa.values()));
  const ultimoConcurso = ordenados.length > 0 ? ordenados[ordenados.length - 1].numero : 0;

  return {
    concursos: ordenados,
    novos,
    atualizados,
    ultimoConcurso
  };
}

/**
 * Baixa automaticamente os concursos oficiais da Lotomania via backend (/api/caixa/lotomania/...).
 * Quando já há concursos oficiais na base e `completo` não for solicitado, baixa apenas os novos.
 */
export async function sincronizarConcursosCaixa(
  existentes: Concurso[],
  opcoes?: { completo?: boolean; ultimos?: number; forcar?: boolean }
): Promise<SyncCaixaResultado> {
  const completo = opcoes?.completo ?? false;
  const maxOficial = existentes
    .filter((c) => c.status === 'oficial')
    .reduce((m, c) => Math.max(m, c.numero), 0);

  const params = new URLSearchParams();
  if (!completo && maxOficial > 0) {
    params.set('desde', String(maxOficial));
  }
  if (opcoes?.ultimos && opcoes.ultimos > 0) {
    params.set('limite', String(opcoes.ultimos));
  }
  if (opcoes?.forcar) {
    params.set('force', '1');
  }

  const query = params.toString();
  const url = `/api/caixa/lotomania/historico${query ? `?${query}` : ''}`;

  const resp = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' }
  });

  if (!resp.ok) {
    let erroDetalhe = `HTTP ${resp.status}`;
    try {
      const errBody = (await resp.json()) as { erro?: string };
      if (errBody?.erro) erroDetalhe = errBody.erro;
    } catch {
      // ignore
    }
    throw new Error(erroDetalhe);
  }

  const data = (await resp.json()) as {
    sucesso: boolean;
    fonte?: string;
    totalDisponivel?: number;
    ultimoConcursoDisponivel?: number;
    concursos?: Concurso[];
    erro?: string;
  };

  if (!data.sucesso || !Array.isArray(data.concursos)) {
    throw new Error(data.erro || 'Resposta inválida do servidor ao baixar concursos.');
  }

  const mesclado = mesclarConcursosCaixa(existentes, data.concursos);
  const msg =
    mesclado.novos > 0 || mesclado.atualizados > 0
      ? `Sincronização Caixa concluída: ${mesclado.novos} novo(s), ${mesclado.atualizados} confirmado(s) (último #${mesclado.ultimoConcurso}).`
      : `Base oficial já atualizada até o Concurso #${data.ultimoConcursoDisponivel || mesclado.ultimoConcurso}.`;

  return {
    sucesso: true,
    concursos: mesclado.concursos,
    novos: mesclado.novos,
    atualizados: mesclado.atualizados,
    ultimoConcurso: data.ultimoConcursoDisponivel || mesclado.ultimoConcurso,
    fonte: data.fonte,
    mensagem: msg
  };
}

/**
 * Busca um único concurso oficial da Caixa (último sorteio ou por número).
 */
export async function buscarConcursoCaixaIndividual(
  numero?: number
): Promise<{ concurso: Concurso; fonte: string }> {
  const endpoint =
    typeof numero === 'number' && numero > 0
      ? `/api/caixa/lotomania/concurso/${numero}`
      : '/api/caixa/lotomania/ultimo';

  const resp = await fetch(endpoint, {
    method: 'GET',
    headers: { Accept: 'application/json' }
  });

  if (!resp.ok) {
    let msg = `HTTP ${resp.status}`;
    try {
      const errJson = (await resp.json()) as { erro?: string };
      if (errJson?.erro) msg = errJson.erro;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  const data = (await resp.json()) as {
    sucesso: boolean;
    fonte?: string;
    concurso?: Concurso;
    erro?: string;
  };

  if (!data.sucesso || !data.concurso || !validarConcurso(data.concurso).valido) {
    throw new Error(data.erro || 'Concurso retornado inválido.');
  }

  return {
    concurso: { ...data.concurso, status: 'oficial' },
    fonte: data.fonte || 'Loterias Caixa'
  };
}
