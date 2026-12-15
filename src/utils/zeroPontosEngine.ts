import {
  Concurso,
  EstatisticasDezena,
  EstrategiaInfo,
  JogoLotomania,
  PesosHibridos,
  SimulacaoResultado,
  ZeroPontosStrategyId
} from '../types';
import { obterConcursosOficiais, ordenarConcursosCronologicamente } from './lotomaniaData';

export const MIN_CONCURSOS_VALIDACAO = 30;
export const MENSAGEM_AGUARDANDO_VALIDACAO = 'AGUARDANDO VALIDAÇÃO HISTÓRICA';

export const PESOS_HIBRIDOS_PADRAO: PesosHibridos = {
  freqWeight: 0.3,
  atrasoWeight: 0.25,
  repWeight: 0.25,
  quadWeight: 0.2
};

export interface DistribuicaoGlobal {
  totalConcursos: number;
  paresMedia: number;
  imparesMedia: number;
  baixas00a49Media: number;
  altas50a99Media: number;
  molduraMedia: number;
  mioloMedia: number;
  quadrantesMedia: [number, number, number, number];
  linhasMedia: number[];
  colunasMedia: number[];
  repeticoesConsecutivasMedia: number;
}

export interface ProbabilidadeFaixa {
  acertos: number;
  combinacoesFavoraveis: bigint;
  combinacoesTotais: bigint;
  probabilidade: number;
  percentualStr: string;
  fracaoStr: string;
}

/**
 * Combinatória exata C(n, k) usando BigInt (sem perda de precisão).
 */
export function combinacaoBigInt(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  if (k === 0 || k === n) return 1n;
  const kEfetivo = k > n - k ? n - k : k;
  let resultado = 1n;
  for (let i = 1; i <= kEfetivo; i++) {
    resultado = (resultado * BigInt(n - kEfetivo + i)) / BigInt(i);
  }
  return resultado;
}

/**
 * Compatibilidade numérica para callers que esperam number (usa combinacaoBigInt internamente).
 */
export function combinacao(n: number, k: number): number {
  return Number(combinacaoBigInt(n, k));
}

/**
 * Probabilidade hipergeométrica exata P(X = k) para aposta de 50 dezenas e sorteio de 20 entre 100.
 * Toda a multiplicação combinatória ocorre em BigInt antes da divisão final.
 */
export function probabilidadeHipergeometrica(k: number): number {
  if (k < 0 || k > 20) return 0;
  const favoravel = combinacaoBigInt(50, k) * combinacaoBigInt(50, 20 - k);
  const total = combinacaoBigInt(100, 20);
  if (total === 0n || favoravel === 0n) return 0;

  // Escala por 10^24 em BigInt antes da divisão para manter precisão máxima em ponto flutuante
  const SCALE = 10n ** 24n;
  const scaled = (favoravel * SCALE) / total;
  return Number(scaled.toString()) / 1e24;
}

export function probabilidadeZeroAcertos(): {
  probabilidade: number;
  fracaoStr: string;
  percentualStr: string;
  denominadorExato: number;
} {
  const favoravel = combinacaoBigInt(50, 20) * combinacaoBigInt(50, 0);
  const total = combinacaoBigInt(100, 20);
  const prob = probabilidadeHipergeometrica(0);
  const denomBig = (total + favoravel / 2n) / favoravel;
  const denom = Number(denomBig);
  return {
    probabilidade: prob,
    denominadorExato: denom,
    fracaoStr: `1 em ${denom.toLocaleString('pt-BR')}`,
    percentualStr: `${(prob * 100).toFixed(7)}%`
  };
}

export function calcularTabelaProbabilidades(): ProbabilidadeFaixa[] {
  const total = combinacaoBigInt(100, 20);
  const faixas: ProbabilidadeFaixa[] = [];

  for (let k = 0; k <= 20; k++) {
    const favoravel = combinacaoBigInt(50, k) * combinacaoBigInt(50, 20 - k);
    const prob = probabilidadeHipergeometrica(k);
    const denom = favoravel > 0n ? Number((total + favoravel / 2n) / favoravel) : 0;
    faixas.push({
      acertos: k,
      combinacoesFavoraveis: favoravel,
      combinacoesTotais: total,
      probabilidade: prob,
      percentualStr: `${(prob * 100).toFixed(6)}%`,
      fracaoStr: denom > 0 ? `1 em ${denom.toLocaleString('pt-BR')}` : '—'
    });
  }

  return faixas;
}

/**
 * Mapeia matriz 10x10 (00 a 99): linha, coluna, quadrante (0..3) e moldura.
 */
export function obterPosicaoMatriz10x10(dezena: number): {
  linha: number;
  coluna: number;
  quadrante: number;
  moldura: boolean;
} {
  const linha = Math.floor(dezena / 10);
  const coluna = dezena % 10;
  const quadrante = (linha < 5 ? 0 : 2) + (coluna < 5 ? 0 : 1);
  const moldura = linha === 0 || linha === 9 || coluna === 0 || coluna === 9;
  return { linha, coluna, quadrante, moldura };
}

/**
 * Calcula estatísticas completas de todas as 100 dezenas (00 a 99).
 * Regras:
 * - Não considera a primeira aparição como intervalo completo.
 * - Trata dezenas sem ocorrência no histórico separadamente.
 * - Calcula repetições reais consecutivas nos últimos 10 concursos.
 */
export function calcularEstatisticasDezenas(concursos: Concurso[]): Map<number, EstatisticasDezena> {
  const statsMap = new Map<number, EstatisticasDezena>();

  for (let d = 0; d < 100; d++) {
    const { linha, coluna, quadrante, moldura } = obterPosicaoMatriz10x10(d);
    statsMap.set(d, {
      dezena: d,
      linha,
      coluna,
      frequenciaTotal: 0,
      frequencia10: 0,
      frequencia20: 0,
      frequencia50: 0,
      frequencia100: 0,
      frequenciaPercentual: 0,
      atrasoAtual: 0,
      maiorAtraso: 0,
      menorAtraso: 0,
      intervaloMedio: 0,
      semOcorrencia: true,
      distribuicaoIntervalos: [],
      repeticoesUltimo: false,
      repeticoes10: 0,
      frequenciaRepeticaoConsecutiva: 0,
      par: d % 2 === 0,
      quadrante,
      moldura
    });
  }

  const sorted = ordenarConcursosCronologicamente(concursos);
  const totalConcursos = sorted.length;
  if (totalConcursos === 0) return statsMap;

  const ultimaAparicao = new Map<number, number>();
  let anteriorSet = new Set<number>();

  sorted.forEach((concurso, index) => {
    const dezenasSet = new Set(concurso.dezenas);
    const dentroUltimos10 = totalConcursos - index <= 10;
    const dentroUltimos20 = totalConcursos - index <= 20;
    const dentroUltimos50 = totalConcursos - index <= 50;
    const dentroUltimos100 = totalConcursos - index <= 100;

    for (let d = 0; d < 100; d++) {
      if (!dezenasSet.has(d)) continue;

      const stat = statsMap.get(d)!;
      stat.frequenciaTotal++;
      stat.semOcorrencia = false;

      if (dentroUltimos10) stat.frequencia10++;
      if (dentroUltimos20) stat.frequencia20++;
      if (dentroUltimos50) stat.frequencia50++;
      if (dentroUltimos100) stat.frequencia100++;

      // Repetição entre concursos consecutivos
      if (index > 0 && anteriorSet.has(d)) {
        stat.frequenciaRepeticaoConsecutiva++;
        if (dentroUltimos10) {
          stat.repeticoes10++;
        }
      }

      // Intervalos reais entre ocorrências (NÃO conta primeira aparição como intervalo)
      const ultimo = ultimaAparicao.get(d);
      if (ultimo !== undefined) {
        const intervalo = index - ultimo;
        stat.distribuicaoIntervalos.push(intervalo);
      }

      ultimaAparicao.set(d, index);
    }

    anteriorSet = dezenasSet;
  });

  const ultimoIndex = totalConcursos - 1;
  const ultimoConcursoSet = new Set(sorted[ultimoIndex]?.dezenas || []);

  for (let d = 0; d < 100; d++) {
    const stat = statsMap.get(d)!;
    const ultimo = ultimaAparicao.get(d);

    stat.atrasoAtual = ultimo !== undefined ? ultimoIndex - ultimo : totalConcursos;
    stat.frequenciaPercentual = Number(((stat.frequenciaTotal / totalConcursos) * 100).toFixed(1));
    stat.repeticoesUltimo = ultimoConcursoSet.has(d);

    const intervalos = stat.distribuicaoIntervalos;
    if (intervalos.length > 0) {
      const soma = intervalos.reduce((acc, v) => acc + v, 0);
      stat.intervaloMedio = Number((soma / intervalos.length).toFixed(2));
      stat.maiorAtraso = Math.max(...intervalos, stat.atrasoAtual);
      stat.menorAtraso = Math.min(...intervalos);
    } else if (stat.semOcorrencia) {
      stat.intervaloMedio = 0;
      stat.maiorAtraso = totalConcursos;
      stat.menorAtraso = 0;
    } else {
      // Exatamente 1 ocorrência no histórico: ainda não há intervalo completo entre duas aparições
      stat.intervaloMedio = 0;
      stat.maiorAtraso = stat.atrasoAtual;
      stat.menorAtraso = 0;
    }
  }

  return statsMap;
}

/**
 * Calcula indicadores globais de distribuição sobre a matriz 10x10 e repetições consecutivas.
 */
export function calcularDistribuicaoGlobal(concursos: Concurso[]): DistribuicaoGlobal {
  const sorted = ordenarConcursosCronologicamente(concursos);
  const total = sorted.length;

  const linhas = Array(10).fill(0);
  const colunas = Array(10).fill(0);
  const quadrantes: [number, number, number, number] = [0, 0, 0, 0];

  if (total === 0) {
    return {
      totalConcursos: 0,
      paresMedia: 0,
      imparesMedia: 0,
      baixas00a49Media: 0,
      altas50a99Media: 0,
      molduraMedia: 0,
      mioloMedia: 0,
      quadrantesMedia: quadrantes,
      linhasMedia: linhas,
      colunasMedia: colunas,
      repeticoesConsecutivasMedia: 0
    };
  }

  let somaPares = 0;
  let somaBaixas = 0;
  let somaMoldura = 0;
  let somaRepConsecutivas = 0;
  let anteriorSet: Set<number> | null = null;

  for (const c of sorted) {
    const atualSet = new Set(c.dezenas);
    for (const d of c.dezenas) {
      if (d % 2 === 0) somaPares++;
      if (d < 50) somaBaixas++;
      const pos = obterPosicaoMatriz10x10(d);
      if (pos.moldura) somaMoldura++;
      quadrantes[pos.quadrante]++;
      linhas[pos.linha]++;
      colunas[pos.coluna]++;
      if (anteriorSet && anteriorSet.has(d)) {
        somaRepConsecutivas++;
      }
    }
    anteriorSet = atualSet;
  }

  const paresMedia = Number((somaPares / total).toFixed(2));
  const baixasMedia = Number((somaBaixas / total).toFixed(2));
  const molduraMedia = Number((somaMoldura / total).toFixed(2));

  return {
    totalConcursos: total,
    paresMedia,
    imparesMedia: Number((20 - paresMedia).toFixed(2)),
    baixas00a49Media: baixasMedia,
    altas50a99Media: Number((20 - baixasMedia).toFixed(2)),
    molduraMedia,
    mioloMedia: Number((20 - molduraMedia).toFixed(2)),
    quadrantesMedia: [
      Number((quadrantes[0] / total).toFixed(2)),
      Number((quadrantes[1] / total).toFixed(2)),
      Number((quadrantes[2] / total).toFixed(2)),
      Number((quadrantes[3] / total).toFixed(2))
    ],
    linhasMedia: linhas.map(v => Number((v / total).toFixed(2))),
    colunasMedia: colunas.map(v => Number((v / total).toFixed(2))),
    repeticoesConsecutivasMedia: total > 1 ? Number((somaRepConsecutivas / (total - 1)).toFixed(2)) : 0
  };
}

function normalizarVetor(valores: number[]): number[] {
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  if (max === min) return valores.map(() => 0.5);
  return valores.map(v => (v - min) / (max - min));
}

function garantirParticaoComplementar(selecionadas: number[]): { conjuntoA: number[]; conjuntoB: number[] } {
  const conjuntoASet = new Set<number>();
  for (const d of selecionadas) {
    if (Number.isInteger(d) && d >= 0 && d <= 99 && conjuntoASet.size < 50) {
      conjuntoASet.add(d);
    }
  }
  for (let d = 0; d < 100 && conjuntoASet.size < 50; d++) {
    conjuntoASet.add(d);
  }
  const conjuntoA = Array.from(conjuntoASet).sort((a, b) => a - b);
  const conjuntoB = Array.from({ length: 100 }, (_, i) => i)
    .filter(d => !conjuntoASet.has(d))
    .sort((a, b) => a - b);

  return { conjuntoA, conjuntoB };
}

/**
 * Estratégia 4: Seleção geométrica na matriz 10x10 por quadrantes, linhas, colunas e moldura/miolo.
 */
function selecionarPorDistribuicao10x10(
  concursos: Concurso[],
  stats: Map<number, EstatisticasDezena>
): number[] {
  const global = calcularDistribuicaoGlobal(concursos);
  const quadScores = global.quadrantesMedia;

  // Ordena candidatos dentro de cada quadrante equilibrando moldura/miolo e paridade
  const porQuadrante: number[][] = [[], [], [], []];
  for (let d = 0; d < 100; d++) {
    const st = stats.get(d)!;
    porQuadrante[st.quadrante].push(d);
  }

  for (let q = 0; q < 4; q++) {
    porQuadrante[q].sort((a, b) => {
      const sa = stats.get(a)!;
      const sb = stats.get(b)!;
      const scoreA =
        (global.linhasMedia[sa.linha] + global.colunasMedia[sa.coluna]) * 10 +
        sa.frequencia20 * 2 -
        sa.atrasoAtual * 0.25;
      const scoreB =
        (global.linhasMedia[sb.linha] + global.colunasMedia[sb.coluna]) * 10 +
        sb.frequencia20 * 2 -
        sb.atrasoAtual * 0.25;
      return scoreA - scoreB;
    });
  }

  // Aloca cotas nos 4 quadrantes (12 ou 13 por quadrante = 50 total) inversamente à densidade recente
  const ordQuad = [0, 1, 2, 3].sort((a, b) => quadScores[a] - quadScores[b]);
  const cotas = [12, 12, 12, 12];
  cotas[ordQuad[0]] = 13;
  cotas[ordQuad[1]] = 13;

  const escolhidas: number[] = [];
  for (let q = 0; q < 4; q++) {
    const candidatos = porQuadrante[q];
    // Tenta equilibrar pares/ímpares dentro da cota do quadrante
    const alvoPares = Math.floor(cotas[q] / 2);
    const pares = candidatos.filter(d => d % 2 === 0);
    const impares = candidatos.filter(d => d % 2 !== 0);
    const selecionadasQ: number[] = [];

    for (const p of pares) {
      if (selecionadasQ.length < alvoPares) selecionadasQ.push(p);
    }
    for (const imp of impares) {
      if (selecionadasQ.length < cotas[q]) selecionadasQ.push(imp);
    }
    for (const rest of candidatos) {
      if (selecionadasQ.length < cotas[q] && !selecionadasQ.includes(rest)) {
        selecionadasQ.push(rest);
      }
    }
    escolhidas.push(...selecionadasQ);
  }

  return escolhidas;
}

/**
 * Estratégia 5: Eliminação Complementar com otimização conjunta dos subconjuntos (A, B).
 * Avalia o conjunto A de 50 dezenas e seu complemento B = {0..99} \ A conjuntamente
 * considerando matriz de coocorrência recente, sobreposição nos últimos concursos e equilíbrio 10x10.
 */
function otimizarEliminacaoComplementarConjunta(
  concursos: Concurso[],
  stats: Map<number, EstatisticasDezena>
): number[] {
  const sorted = ordenarConcursosCronologicamente(concursos);
  const janela = sorted.slice(-40);

  // Matriz de coocorrência recente entre pares (i, j)
  const cooc = new Float32Array(100 * 100);
  const freqJanela = new Float32Array(100);

  for (let t = 0; t < janela.length; t++) {
    const pesoTemporal = 1 + t / Math.max(1, janela.length);
    const dezs = janela[t].dezenas;
    for (let a = 0; a < dezs.length; a++) {
      const da = dezs[a];
      freqJanela[da] += pesoTemporal;
      for (let b = a + 1; b < dezs.length; b++) {
        const db = dezs[b];
        cooc[da * 100 + db] += pesoTemporal;
        cooc[db * 100 + da] += pesoTemporal;
      }
    }
  }

  // Partição inicial pelas dezenas com menor carga na janela recente
  const inicial = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => {
    const diff = freqJanela[a] - freqJanela[b];
    if (diff !== 0) return diff;
    return (stats.get(a)?.frequenciaTotal || 0) - (stats.get(b)?.frequenciaTotal || 0);
  });

  const emA = new Uint8Array(100);
  for (let i = 0; i < 50; i++) {
    emA[inicial[i]] = 1;
  }

  // Contagens estruturais iniciais para equilíbrio conjunto na matriz 10x10
  const quadCountA = [0, 0, 0, 0];
  let paresA = 0;
  for (let d = 0; d < 100; d++) {
    if (emA[d]) {
      quadCountA[stats.get(d)!.quadrante]++;
      if (d % 2 === 0) paresA++;
    }
  }

  // Pré-calcula a soma de coocorrência de cada dezena com o conjunto A atual
  const coocComA = new Float32Array(100);
  for (let d = 0; d < 100; d++) {
    let soma = 0;
    const base = d * 100;
    for (let k = 0; k < 100; k++) {
      if (emA[k] && k !== d) soma += cooc[base + k];
    }
    coocComA[d] = soma;
  }

  // Objetivo conjunto: minimizar energia de coocorrência interna em A + desbalanceamento entre A e B
  const calcularDesbalanceamento = (qc: number[], pA: number): number => {
    let pen = Math.abs(pA - 25) * 0.8;
    for (let q = 0; q < 4; q++) {
      pen += Math.abs(qc[q] - 12.5) * 1.2;
    }
    return pen;
  };

  let penAtual = calcularDesbalanceamento(quadCountA, paresA);

  // Busca local gulosa por trocas (a in A, b in B) avaliando impacto conjunto em (A, B)
  for (let iter = 0; iter < 60; iter++) {
    let melhorA = -1;
    let melhorB = -1;
    let melhorDelta = -1e-4;

    for (let a = 0; a < 100; a++) {
      if (!emA[a]) continue;
      const stA = stats.get(a)!;

      for (let b = 0; b < 100; b++) {
        if (emA[b]) continue;
        const stB = stats.get(b)!;

        // Impacto na carga individual e coocorrência conjunta (desconta ligação mútua a-b)
        const deltaFreq = freqJanela[b] - freqJanela[a];
        const deltaCooc = (coocComA[b] - cooc[a * 100 + b]) - coocComA[a];

        // Impacto estrutural nos 4 quadrantes e paridade
        quadCountA[stA.quadrante]--;
        quadCountA[stB.quadrante]++;
        const novoPares = paresA - (a % 2 === 0 ? 1 : 0) + (b % 2 === 0 ? 1 : 0);
        const novaPen = calcularDesbalanceamento(quadCountA, novoPares);
        quadCountA[stA.quadrante]++;
        quadCountA[stB.quadrante]--;

        const deltaObjetivo = deltaFreq * 1.0 + deltaCooc * 0.12 + (novaPen - penAtual) * 2.0;
        if (deltaObjetivo < melhorDelta) {
          melhorDelta = deltaObjetivo;
          melhorA = a;
          melhorB = b;
        }
      }
    }

    if (melhorA === -1 || melhorB === -1) break;

    // Aplica troca mantendo |A| = 50 e |B| = 50 complementares
    emA[melhorA] = 0;
    emA[melhorB] = 1;

    const stMA = stats.get(melhorA)!;
    const stMB = stats.get(melhorB)!;
    quadCountA[stMA.quadrante]--;
    quadCountA[stMB.quadrante]++;
    paresA = paresA - (melhorA % 2 === 0 ? 1 : 0) + (melhorB % 2 === 0 ? 1 : 0);
    penAtual = calcularDesbalanceamento(quadCountA, paresA);

    for (let d = 0; d < 100; d++) {
      coocComA[d] += cooc[d * 100 + melhorB] - cooc[d * 100 + melhorA];
    }
  }

  const resultado: number[] = [];
  for (let d = 0; d < 100; d++) {
    if (emA[d]) resultado.push(d);
  }
  return resultado;
}

/**
 * Calcula o vetor de pontuação [0..99] para estratégias pontuais ou híbrida.
 */
function calcularScoresPorEstrategia(
  concursos: Concurso[],
  stats: Map<number, EstatisticasDezena>,
  estrategia: ZeroPontosStrategyId,
  pesosPersonalizados?: Partial<PesosHibridos>
): number[] {
  const totalConcursos = Math.max(1, concursos.length);

  // Vetores normalizados para composição transparente e sem escalas arbitrárias
  const freqBruta = Array.from({ length: 100 }, (_, d) => {
    const s = stats.get(d)!;
    return (
      (s.frequenciaTotal / totalConcursos) * 0.4 +
      (s.frequencia100 / Math.min(100, totalConcursos)) * 0.25 +
      (s.frequencia50 / Math.min(50, totalConcursos)) * 0.2 +
      (s.frequencia10 / Math.min(10, totalConcursos)) * 0.15
    );
  });

  const atrasoBruto = Array.from({ length: 100 }, (_, d) => {
    const s = stats.get(d)!;
    if (s.semOcorrencia) return 0.5; // Tratado separadamente, sem extrapolação extrema
    const razaoIntervalo = s.intervaloMedio > 0 ? s.atrasoAtual / s.intervaloMedio : 1;
    return Math.min(3, razaoIntervalo) * 0.6 + (s.atrasoAtual / totalConcursos) * 0.4;
  });

  const repBruta = Array.from({ length: 100 }, (_, d) => {
    const s = stats.get(d)!;
    const taxaRepConsecutiva =
      totalConcursos > 1 ? s.frequenciaRepeticaoConsecutiva / (totalConcursos - 1) : 0;
    return (
      (s.repeticoesUltimo ? 1.0 : 0.0) * 0.5 +
      (s.repeticoes10 / Math.min(10, Math.max(1, totalConcursos - 1))) * 0.3 +
      taxaRepConsecutiva * 0.2
    );
  });

  const global = calcularDistribuicaoGlobal(concursos);
  const quadBruta = Array.from({ length: 100 }, (_, d) => {
    const s = stats.get(d)!;
    return (
      global.quadrantesMedia[s.quadrante] * 0.5 +
      global.linhasMedia[s.linha] * 0.25 +
      global.colunasMedia[s.coluna] * 0.25
    );
  });

  const normFreq = normalizarVetor(freqBruta);
  const normAtraso = normalizarVetor(atrasoBruto);
  const normRep = normalizarVetor(repBruta);
  const normQuad = normalizarVetor(quadBruta);

  const fw = pesosPersonalizados?.freqWeight ?? PESOS_HIBRIDOS_PADRAO.freqWeight;
  const aw = pesosPersonalizados?.atrasoWeight ?? PESOS_HIBRIDOS_PADRAO.atrasoWeight;
  const rw = pesosPersonalizados?.repWeight ?? PESOS_HIBRIDOS_PADRAO.repWeight;
  const qw = pesosPersonalizados?.quadWeight ?? PESOS_HIBRIDOS_PADRAO.quadWeight;

  return Array.from({ length: 100 }, (_, d) => {
    switch (estrategia) {
      case 'frequencia':
        return 1 - normFreq[d];
      case 'ausencia':
        return normAtraso[d] * 0.65 + (1 - normFreq[d]) * 0.35;
      case 'repeticao':
        return (1 - normRep[d]) * 0.8 + (1 - normFreq[d]) * 0.2;
      case 'hibrida':
      default:
        return (
          (1 - normFreq[d]) * fw +
          normAtraso[d] * aw +
          (1 - normRep[d]) * rw +
          (1 - normQuad[d]) * qw
        );
    }
  });
}

/**
 * Gera exatamente 50 dezenas (Conjunto A) e suas 50 complementares (Conjunto B)
 * aplicando a estratégia escolhida sobre o histórico informado.
 */
export function gerarConjuntoZeroPontos(
  concursos: Concurso[],
  estrategia: ZeroPontosStrategyId,
  pesosPersonalizados?: Partial<PesosHibridos>
): { conjuntoA: number[]; conjuntoB: number[] } {
  const stats = calcularEstatisticasDezenas(concursos);

  if (concursos.length === 0) {
    // Sem histórico disponível: partição balanceada em tabuleiro 10x10 (casas alternadas = 50/50)
    const iniciais = Array.from({ length: 100 }, (_, d) => d).filter(d => {
      const { linha, coluna } = obterPosicaoMatriz10x10(d);
      return (linha + coluna) % 2 === 0;
    });
    return garantirParticaoComplementar(iniciais);
  }

  if (estrategia === 'distribuicao') {
    const escolhidas = selecionarPorDistribuicao10x10(concursos, stats);
    return garantirParticaoComplementar(escolhidas);
  }

  if (estrategia === 'eliminacao') {
    const escolhidas = otimizarEliminacaoComplementarConjunta(concursos, stats);
    return garantirParticaoComplementar(escolhidas);
  }

  const scores = calcularScoresPorEstrategia(concursos, stats, estrategia, pesosPersonalizados);
  const ordenadas = Array.from({ length: 100 }, (_, d) => ({ d, score: scores[d] }))
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.d - b.d))
    .slice(0, 50)
    .map(item => item.d);

  return garantirParticaoComplementar(ordenadas);
}

/**
 * Gera múltiplos jogos distintos de 50 dezenas mantendo consistência com a estratégia escolhida.
 */
export function gerarMultiplosJogosZeroPontos(
  concursos: Concurso[],
  estrategia: ZeroPontosStrategyId,
  quantidade: number = 1,
  pesosPersonalizados?: Partial<PesosHibridos>
): { conjuntoA: number[]; conjuntoB: number[] }[] {
  const qtd = Math.max(1, Math.min(20, Math.floor(quantidade)));
  const base = gerarConjuntoZeroPontos(concursos, estrategia, pesosPersonalizados);
  if (qtd === 1) return [base];

  const stats = calcularEstatisticasDezenas(concursos);
  const scores = calcularScoresPorEstrategia(concursos, stats, estrategia, pesosPersonalizados);
  const baseSet = new Set(base.conjuntoA);

  // Ordena todas as 100 dezenas por proximidade à fronteira (para variações estruturadas)
  const dentroOrdenado = [...base.conjuntoA].sort((a, b) => scores[a] - scores[b]);
  const foraOrdenado = [...base.conjuntoB].sort((a, b) => scores[b] - scores[a]);

  const resultados: { conjuntoA: number[]; conjuntoB: number[] }[] = [base];
  const assinaturas = new Set<string>([base.conjuntoA.join(',')]);

  for (let idx = 1; idx < qtd; idx++) {
    const candidatoSet = new Set(baseSet);
    const numTrocas = Math.min(12, 1 + ((idx - 1) % 8));

    for (let t = 0; t < numTrocas; t++) {
      const sair = dentroOrdenado[(idx + t * 3) % dentroOrdenado.length];
      const entrar = foraOrdenado[(idx * 2 + t * 5) % foraOrdenado.length];
      if (candidatoSet.has(sair) && !candidatoSet.has(entrar)) {
        candidatoSet.delete(sair);
        candidatoSet.add(entrar);
      }
    }

    const part = garantirParticaoComplementar(Array.from(candidatoSet));
    const sig = part.conjuntoA.join(',');
    if (!assinaturas.has(sig)) {
      assinaturas.add(sig);
      resultados.push(part);
    } else {
      // Fallback determinístico por rotação complementar garantida
      const alt = Array.from({ length: 100 }, (_, d) => d).filter(d => (d + idx) % 2 === 0);
      resultados.push(garantirParticaoComplementar(alt));
    }
  }

  return resultados;
}

/**
 * Calcula desvio padrão amostral para medir estabilidade fora da amostra.
 */
function calcularDesvioPadrao(valores: number[]): number {
  if (valores.length <= 1) return 0;
  const media = valores.reduce((a, b) => a + b, 0) / valores.length;
  const variancia =
    valores.reduce((acc, v) => acc + Math.pow(v - media, 2), 0) / (valores.length - 1);
  return Math.sqrt(variancia);
}

/**
 * Simulador Walk-Forward cronológico estrito (sem vazamento de dados futuros).
 * Separa claramente Treinamento inicial -> Validação -> Teste fora da amostra.
 * Utiliza exclusivamente concursos com status 'oficial' quando filtrarOficiais = true (padrão).
 */
export function executarSimulacaoWalkForward(
  concursos: Concurso[],
  estrategia: ZeroPontosStrategyId,
  janelaConcursos: number = 200, // 0 = histórico completo
  pesosPersonalizados?: Partial<PesosHibridos>,
  opcoes?: { exigirStatusOficial?: boolean }
): SimulacaoResultado {
  const exigirOficial = opcoes?.exigirStatusOficial ?? true;
  const base = exigirOficial ? obterConcursosOficiais(concursos) : ordenarConcursosCronologicamente(concursos);
  const totalHistorico = base.length;
  const probZeroTeorica = probabilidadeZeroAcertos().probabilidade * 100;

  if (totalHistorico < MIN_CONCURSOS_VALIDACAO) {
    return {
      estrategia,
      dataExecucao: new Date().toISOString(),
      janela: janelaConcursos,
      totalConcursos: 0,
      acertos0: 0,
      acertos1: 0,
      acertos2: 0,
      acertos3: 0,
      acertos4Mais: 0,
      mediaAcertos: 0,
      melhorResultado: 0,
      percentualZero: 0,
      referenciaAleatoriaMedia: 10,
      referenciaAleatoriaZeroPct: Number(probZeroTeorica.toFixed(6)),
      estabilidadeForaAmostra: 0,
      treinamentoCount: totalHistorico,
      validacaoCount: 0,
      testeForaAmostraCount: 0,
      aguardandoDados: true,
      pesosUtilizados: { ...PESOS_HIBRIDOS_PADRAO, ...pesosPersonalizados },
      historicoEvolucao: []
    };
  }

  const treinoMinimo = Math.max(20, Math.min(50, Math.floor(totalHistorico * 0.25)));
  const inicioIndex =
    janelaConcursos <= 0
      ? treinoMinimo
      : Math.max(treinoMinimo, totalHistorico - janelaConcursos);

  const totalAvaliados = Math.max(0, totalHistorico - inicioIndex);
  const pontoCorteTeste = inicioIndex + Math.floor(totalAvaliados / 2);

  let acertos0 = 0;
  let acertos1 = 0;
  let acertos2 = 0;
  let acertos3 = 0;
  let acertos4Mais = 0;
  let somaAcertos = 0;
  let melhorResultado = 20;

  const acertosValidacao: number[] = [];
  const acertosTeste: number[] = [];
  const historicoEvolucao: SimulacaoResultado['historicoEvolucao'] = [];

  for (let i = inicioIndex; i < totalHistorico; i++) {
    // Regra estrita: usa APENAS os concursos estritamente anteriores a i
    const dadosAnteriores = base.slice(0, i);
    const concursoAlvo = base[i];

    const { conjuntoA } = gerarConjuntoZeroPontos(dadosAnteriores, estrategia, pesosPersonalizados);
    const alvoSet = new Set(concursoAlvo.dezenas);

    let acertosNoConcurso = 0;
    for (const d of conjuntoA) {
      if (alvoSet.has(d)) acertosNoConcurso++;
    }

    somaAcertos += acertosNoConcurso;
    const testesRealizados = i - inicioIndex + 1;

    if (acertosNoConcurso === 0) acertos0++;
    else if (acertosNoConcurso === 1) acertos1++;
    else if (acertosNoConcurso === 2) acertos2++;
    else if (acertosNoConcurso === 3) acertos3++;
    else acertos4Mais++;

    if (acertosNoConcurso < melhorResultado) melhorResultado = acertosNoConcurso;

    const fase: 'validacao' | 'teste' = i < pontoCorteTeste ? 'validacao' : 'teste';
    if (fase === 'validacao') acertosValidacao.push(acertosNoConcurso);
    else acertosTeste.push(acertosNoConcurso);

    historicoEvolucao.push({
      concurso: concursoAlvo.numero,
      acertos: acertosNoConcurso,
      taxaZeroAcumulada: Number(((acertos0 / testesRealizados) * 100).toFixed(2)),
      fase
    });
  }

  const testesRealizados = totalAvaliados;
  const mediaAcertos = testesRealizados > 0 ? Number((somaAcertos / testesRealizados).toFixed(2)) : 0;
  const percentualZero = testesRealizados > 0 ? Number(((acertos0 / testesRealizados) * 100).toFixed(2)) : 0;

  const val0 = acertosValidacao.filter(a => a === 0).length;
  const valMedia =
    acertosValidacao.length > 0
      ? Number((acertosValidacao.reduce((s, v) => s + v, 0) / acertosValidacao.length).toFixed(2))
      : 0;
  const valTaxaZero =
    acertosValidacao.length > 0 ? Number(((val0 / acertosValidacao.length) * 100).toFixed(2)) : 0;

  const test0 = acertosTeste.filter(a => a === 0).length;
  const testMedia =
    acertosTeste.length > 0
      ? Number((acertosTeste.reduce((s, v) => s + v, 0) / acertosTeste.length).toFixed(2))
      : 0;
  const testTaxaZero =
    acertosTeste.length > 0 ? Number(((test0 / acertosTeste.length) * 100).toFixed(2)) : 0;

  // Estabilidade real medida pela dispersão fora da amostra e consistência validação vs teste
  const stdTeste = calcularDesvioPadrao(acertosTeste);
  const diffValTeste = Math.abs(valMedia - testMedia);
  const estabilidadeForaAmostra =
    acertosTeste.length > 1
      ? Number(Math.max(0, Math.min(100, 100 - stdTeste * 10 - diffValTeste * 8)).toFixed(1))
      : 0;

  return {
    estrategia,
    dataExecucao: new Date().toISOString(),
    janela: janelaConcursos,
    totalConcursos: testesRealizados,
    acertos0,
    acertos1,
    acertos2,
    acertos3,
    acertos4Mais,
    mediaAcertos,
    melhorResultado: testesRealizados > 0 ? melhorResultado : 0,
    percentualZero,
    referenciaAleatoriaMedia: 10,
    referenciaAleatoriaZeroPct: Number(probZeroTeorica.toFixed(6)),
    estabilidadeForaAmostra,
    treinamentoCount: inicioIndex,
    validacaoCount: acertosValidacao.length,
    testeForaAmostraCount: acertosTeste.length,
    aguardandoDados: false,
    pesosUtilizados: { ...PESOS_HIBRIDOS_PADRAO, ...pesosPersonalizados },
    subPeriodos: {
      validacao: {
        concursos: acertosValidacao.length,
        acertos0: val0,
        mediaAcertos: valMedia,
        taxaZero: valTaxaZero
      },
      teste: {
        concursos: acertosTeste.length,
        acertos0: test0,
        mediaAcertos: testMedia,
        taxaZero: testTaxaZero
      }
    },
    historicoEvolucao
  };
}

/**
 * Compara diferentes combinações de pesos para a estratégia híbrida estritamente fora da amostra.
 */
export function compararPesosForaDaAmostra(
  concursos: Concurso[],
  combinacoes: { nome: string; pesos: PesosHibridos }[],
  janela: number = 100
): { nome: string; pesos: PesosHibridos; mediaTeste: number; taxaZeroTeste: number; estabilidade: number }[] {
  const oficiais = obterConcursosOficiais(concursos);
  if (oficiais.length < MIN_CONCURSOS_VALIDACAO) return [];

  return combinacoes
    .map(c => {
      const sim = executarSimulacaoWalkForward(oficiais, 'hibrida', janela, c.pesos);
      return {
        nome: c.nome,
        pesos: c.pesos,
        mediaTeste: sim.subPeriodos?.teste.mediaAcertos ?? sim.mediaAcertos,
        taxaZeroTeste: sim.subPeriodos?.teste.taxaZero ?? sim.percentualZero,
        estabilidade: sim.estabilidadeForaAmostra
      };
    })
    .sort((a, b) => a.mediaTeste - b.mediaTeste);
}

/**
 * Ranking real calculado exclusivamente com resultados simulados via Walk-Forward sobre concursos oficiais.
 */
export function obterRankingEstrategias(
  concursos: Concurso[],
  janelaConcursos: number = 200,
  pesosHibridos?: Partial<PesosHibridos>
): EstrategiaInfo[] {
  const ids: ZeroPontosStrategyId[] = [
    'frequencia',
    'ausencia',
    'repeticao',
    'distribuicao',
    'eliminacao',
    'hibrida'
  ];

  const nomes: Record<ZeroPontosStrategyId, { nome: string; desc: string }> = {
    frequencia: { nome: 'Frequência Histórica', desc: 'Analisa frequência acumulada e janelas recentes.' },
    ausencia: { nome: 'Ausência e Atraso', desc: 'Avalia intervalos reais entre ocorrências e atraso atual.' },
    repeticao: { nome: 'Repetição', desc: 'Mede repetições consecutivas reais entre concursos.' },
    distribuicao: { nome: 'Distribuição por Quadrantes', desc: 'Equilibra a matriz 10x10 (linhas, colunas, quadrantes e moldura).' },
    eliminacao: { nome: 'Eliminação Complementar', desc: 'Otimização conjunta do par complementar de 50 dezenas.' },
    hibrida: { nome: 'Híbrida Inteligente', desc: 'Combina indicadores reais com pesos configuráveis e testáveis.' }
  };

  const oficiais = obterConcursosOficiais(concursos);

  if (oficiais.length < MIN_CONCURSOS_VALIDACAO) {
    return ids.map(id => ({
      id,
      nome: nomes[id].nome,
      descricao: nomes[id].desc,
      taxaZeroAcertos: 0,
      mediaAcertos: 0,
      melhorResultado: 0,
      estabilidade: 0,
      estabilidadeForaAmostra: 0,
      comparacaoAleatoria: 0,
      concursosTestados: 0,
      acertos0Count: 0,
      acertos1Count: 0,
      acertos2Count: 0,
      acertos3Count: 0,
      acertos4MaisCount: 0,
      validacaoDisponivel: false
    }));
  }

  return ids
    .map(id => {
      const sim = executarSimulacaoWalkForward(
        oficiais,
        id,
        janelaConcursos,
        id === 'hibrida' ? pesosHibridos : undefined,
        { exigirStatusOficial: true }
      );
      // Comparação com referência aleatória: redução percentual na média de acertos em relação a 10.00
      const comparacaoAleatoria = Number((((10 - sim.mediaAcertos) / 10) * 100).toFixed(2));

      return {
        id,
        nome: nomes[id].nome,
        descricao: nomes[id].desc,
        taxaZeroAcertos: sim.percentualZero,
        mediaAcertos: sim.mediaAcertos,
        melhorResultado: sim.melhorResultado,
        estabilidade: sim.estabilidadeForaAmostra,
        estabilidadeForaAmostra: sim.estabilidadeForaAmostra,
        comparacaoAleatoria,
        concursosTestados: sim.totalConcursos,
        acertos0Count: sim.acertos0,
        acertos1Count: sim.acertos1,
        acertos2Count: sim.acertos2,
        acertos3Count: sim.acertos3,
        acertos4MaisCount: sim.acertos4Mais,
        validacaoDisponivel: true
      };
    })
    .sort((a, b) => {
      if (b.taxaZeroAcertos !== a.taxaZeroAcertos) return b.taxaZeroAcertos - a.taxaZeroAcertos;
      return a.mediaAcertos - b.mediaAcertos;
    });
}

export interface ResultadoConferenciaLoteItem {
  jogo: JogoLotomania;
  acertos: number;
  acertosEspelho: number;
  dezenasAcertadas: number[];
}

/**
 * Confere múltiplos jogos salvos em lote contra um único concurso, ordenando pelos menores acertos (foco em 0 pontos).
 */
export function conferirJogosEmLote(
  concurso: Concurso,
  jogos: JogoLotomania[]
): ResultadoConferenciaLoteItem[] {
  const sorteadasSet = new Set(concurso.dezenas);

  return jogos
    .map((jogo) => {
      const dezenasAcertadas = jogo.dezenas
        .filter((d) => sorteadasSet.has(d))
        .sort((a, b) => a - b);
      const acertos = dezenasAcertadas.length;
      const acertosEspelho = 20 - acertos;

      return {
        jogo,
        acertos,
        acertosEspelho,
        dezenasAcertadas
      };
    })
    .sort((a, b) => {
      if (a.acertos !== b.acertos) return a.acertos - b.acertos;
      return a.jogo.nome.localeCompare(b.jogo.nome);
    });
}
