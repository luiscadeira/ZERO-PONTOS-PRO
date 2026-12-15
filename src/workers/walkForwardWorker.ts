import {
  Concurso,
  EstrategiaInfo,
  PesosHibridos,
  SimulacaoResultado,
  ZeroPontosStrategyId
} from '../types';
import {
  compararPesosForaDaAmostra,
  executarSimulacaoWalkForward,
  obterRankingEstrategias
} from '../utils/zeroPontosEngine';

export interface WalkForwardWorkerRequest {
  requestId: number;
  tipo: 'simular_e_ranquear' | 'comparar_pesos';
  concursos: Concurso[];
  estrategia: ZeroPontosStrategyId;
  janela: number;
  pesosHibridos?: PesosHibridos;
  combinacoes?: { nome: string; pesos: PesosHibridos }[];
}

export interface WalkForwardWorkerResponse {
  requestId: number;
  tipo: 'simular_e_ranquear' | 'comparar_pesos';
  ranking?: EstrategiaInfo[];
  simulacao?: SimulacaoResultado;
  comparacaoPesos?: ReturnType<typeof compararPesosForaDaAmostra>;
  erro?: string;
}

self.onmessage = (event: MessageEvent<WalkForwardWorkerRequest>) => {
  const {
    requestId,
    tipo,
    concursos,
    estrategia,
    janela,
    pesosHibridos,
    combinacoes
  } = event.data;

  try {
    if (tipo === 'comparar_pesos') {
      const comparacaoPesos = compararPesosForaDaAmostra(
        concursos,
        combinacoes || [],
        janela
      );
      const resposta: WalkForwardWorkerResponse = {
        requestId,
        tipo,
        comparacaoPesos
      };
      self.postMessage(resposta);
      return;
    }

    const simulacao = executarSimulacaoWalkForward(
      concursos,
      estrategia,
      janela,
      estrategia === 'hibrida' ? pesosHibridos : undefined,
      { exigirStatusOficial: true }
    );
    const ranking = obterRankingEstrategias(concursos, janela, pesosHibridos);

    const resposta: WalkForwardWorkerResponse = {
      requestId,
      tipo,
      simulacao,
      ranking
    };
    self.postMessage(resposta);
  } catch (err) {
    const resposta: WalkForwardWorkerResponse = {
      requestId,
      tipo,
      erro: err instanceof Error ? err.message : 'Erro no processamento Walk-Forward'
    };
    self.postMessage(resposta);
  }
};
