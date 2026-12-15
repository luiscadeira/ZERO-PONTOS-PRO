export type ConcursoStatus = 'oficial' | 'importado_pendente' | 'manual' | 'invalido';

export interface Concurso {
  numero: number;
  data: string; // AAAA-MM-DD
  dezenas: number[]; // Exatamente 20 dezenas (00 a 99, únicas e ordenadas)
  arrecadacao?: number;
  ganhadores20?: number;
  ganhadores0?: number;
  premio20?: number;
  status: ConcursoStatus;
  errosValidacao?: string[];
  atualizadoEm?: string;
}

export interface ConferenciaResultado {
  id: string;
  concursoNumero: number;
  dataConcurso: string;
  dataConferencia: string;
  acertos: number;
  acertosEspelho: number;
  dezenasAcertadas: number[];
}

export interface JogoLotomania {
  id: string;
  nome: string;
  dezenas: number[]; // 50 dezenas
  complementares: number[]; // 50 dezenas restantes
  dataCriacao: string;
  estrategiaOrigem?: string;
  concursoSimulado?: number;
  acertos?: number;
  favorito?: boolean;
  conferencias?: ConferenciaResultado[];
}

export type ZeroPontosStrategyId =
  | 'frequencia'
  | 'ausencia'
  | 'repeticao'
  | 'distribuicao'
  | 'eliminacao'
  | 'hibrida';

export interface PesosHibridos {
  freqWeight: number;
  atrasoWeight: number;
  repWeight: number;
  quadWeight: number;
}

export interface EstrategiaInfo {
  id: ZeroPontosStrategyId;
  nome: string;
  descricao: string;
  taxaZeroAcertos: number;
  mediaAcertos: number;
  melhorResultado: number;
  estabilidade: number;
  estabilidadeForaAmostra: number;
  comparacaoAleatoria: number; // Diferença percentual na média de acertos vs referência aleatória (10.00)
  concursosTestados: number;
  acertos0Count: number;
  acertos1Count: number;
  acertos2Count: number;
  acertos3Count: number;
  acertos4MaisCount: number;
  validacaoDisponivel: boolean;
}

export interface SubPeriodoResultado {
  concursos: number;
  acertos0: number;
  mediaAcertos: number;
  taxaZero: number;
}

export interface SimulacaoResultado {
  estrategia: ZeroPontosStrategyId;
  dataExecucao: string;
  janela: number; // 0 = completo
  totalConcursos: number;
  acertos0: number;
  acertos1: number;
  acertos2: number;
  acertos3: number;
  acertos4Mais: number;
  mediaAcertos: number;
  melhorResultado: number;
  percentualZero: number;
  referenciaAleatoriaMedia: number;
  referenciaAleatoriaZeroPct: number;
  estabilidadeForaAmostra: number;
  treinamentoCount: number;
  validacaoCount: number;
  testeForaAmostraCount: number;
  aguardandoDados: boolean;
  pesosUtilizados?: PesosHibridos;
  subPeriodos?: {
    validacao: SubPeriodoResultado;
    teste: SubPeriodoResultado;
  };
  historicoEvolucao: {
    concurso: number;
    acertos: number;
    taxaZeroAcumulada: number;
    fase: 'validacao' | 'teste';
  }[];
}

export interface ResultadoSimulacaoSalvo {
  id: string;
  estrategia: ZeroPontosStrategyId;
  janela: number;
  dataExecucao: string;
  concursosAnalisados: number;
  resultado: SimulacaoResultado;
}

export interface EstatisticasDezena {
  dezena: number;
  linha: number; // 0 a 9
  coluna: number; // 0 a 9
  frequenciaTotal: number;
  frequencia10: number;
  frequencia20: number;
  frequencia50: number;
  frequencia100: number;
  frequenciaPercentual: number;
  atrasoAtual: number;
  maiorAtraso: number;
  menorAtraso: number;
  intervaloMedio: number;
  semOcorrencia: boolean;
  distribuicaoIntervalos: number[];
  repeticoesUltimo: boolean;
  repeticoes10: number; // Repetições consecutivas nos últimos 10 concursos
  frequenciaRepeticaoConsecutiva: number;
  par: boolean;
  quadrante: number; // 0 (Q1), 1 (Q2), 2 (Q3), 3 (Q4) na matriz 10x10
  moldura: boolean;
}

export interface ExecucaoLog {
  id: string;
  dataHora: string;
  estrategia: string;
  concursosUtilizados: number;
  janelaEstatistica: number;
  dezenasGeradas: number[];
  resultadoSimulacao?: string;
}

export interface ConfiguracoesSistema {
  key: 'sistema';
  janelaPadrao: number;
  pesosHibridos: PesosHibridos;
  ultimaAtualizacaoHistorico?: string;
  sincronizacaoAutomatica?: boolean;
  ultimoConcursoSincronizado?: number;
}
