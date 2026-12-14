export interface Concurso {
  numero: number;
  data: string;
  dezenas: number[]; // 20 dezenas sorteadas (00 a 99)
  arrecadacao?: number;
  ganhadores20?: number;
  ganhadores0?: number; // Ganhadores de 0 acertos
  premio20?: number;
}

export interface JogoLotomania {
  id: string;
  nome: string;
  dezenas: number[]; // 50 dezenas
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
  taxaZeroAcertos: number; // Ex: 78.2%
  mediaAcertos: number; // Ex: 0.47
  melhorResultado: number;
  estabilidade: number; // 0 a 100%
  concursosTestados: number;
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
  atrasoAtual: number;
  maiorAtraso: number;
  intervaloMedio: number;
  repeticoesRecentes: number;
}
