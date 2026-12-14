export type ConcursoStatus = 'oficial' | 'importado_pendente' | 'manual' | 'invalido';

export interface Concurso {
  numero: number;
  data: string;
  dezenas: number[]; // Exatamente 20 dezenas (00 a 99, únicas e ordenadas)
  arrecadacao?: number;
  ganhadores20?: number;
  ganhadores0?: number;
  premio20?: number;
  status: ConcursoStatus;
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
}

export type ZeroPontosStrategyId = 
  | 'frequencia'
  | 'ausencia'
  | 'repeticao'
  | 'distribuicao'
  | 'eliminacao'
  | 'hibrida';

export interface EstrategiaInfo {
  id: ZeroPontosStrategyId;
  nome: string;
  descricao: string;
  taxaZeroAcertos: number; // Calculada em simulação real ou "Aguardando Dados"
  mediaAcertos: number;
  melhorResultado: number;
  estabilidade: number;
  concursosTestados: number;
  acertos0Count: number;
  acertos1Count: number;
  acertos2Count: number;
  acertos3Count: number;
  acertos4MaisCount: number;
}

export interface SimulacaoResultado {
  totalConcursos: number;
  acertos0: number;
  acertos1: number;
  acertos2: number;
  acertos3: number;
  acertos4Mais: number;
  mediaAcertos: number;
  melhorResultado: number;
  percentualZero: number;
  historicoEvolucao: { concurso: number; acertos: number; taxaZeroAcumulada: number }[];
}

export interface EstatisticasDezena {
  dezena: number;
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
  repeticoesUltimo: boolean;
  repeticoes10: number;
  par: boolean;
  quadrante: number;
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
