import { Concurso, EstrategiaInfo, SimulacaoResultado, EstatisticasDezena, ZeroPontosStrategyId } from '../types';

// Função auxiliar para combinatória C(n, k)
export function combinacao(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let c = 1;
  for (let i = 1; i <= k; i++) {
    c = (c * (n - (k - i))) / i;
  }
  return c;
}

// Probabilidade hipergeométrica P(X = k) para sorteio de 20 dezenas em 100, com aposta de 50 dezenas
// k é a quantidade de acertos na aposta de 50 (k de 0 a 20)
export function probabilidadeHipergeometrica(k: number): number {
  const favorable = combinacao(50, k) * combinacao(50, 20 - k);
  const total = combinacao(100, 20);
  return favorable / total;
}

export function probabilidadeZeroAcertos(): { probabilidade: number; fracaoStr: string } {
  const prob = probabilidadeHipergeometrica(0);
  const denom = Math.round(1 / prob);
  return {
    probabilidade: prob,
    fracaoStr: `1 em ${denom.toLocaleString('pt-BR')}`
  };
}

// Calcula estatísticas completas para as 100 dezenas (00 a 99)
export function calcularEstatisticasDezenas(concursos: Concurso[]): Map<number, EstatisticasDezena> {
  const statsMap = new Map<number, EstatisticasDezena>();

  for (let d = 0; d < 100; d++) {
    const linha = Math.floor(d / 10);
    const coluna = d % 10;
    const par = d % 2 === 0;
    const moldura = linha === 0 || linha === 9 || coluna === 0 || coluna === 9;
    const quadrante = (linha < 5 ? 0 : 2) + (coluna < 5 ? 0 : 1); // 0 a 3

    statsMap.set(d, {
      dezena: d,
      frequenciaTotal: 0,
      frequencia10: 0,
      frequencia20: 0,
      frequencia50: 0,
      frequencia100: 0,
      frequenciaPercentual: 0,
      atrasoAtual: 0,
      maiorAtraso: 0,
      menorAtraso: 999,
      intervaloMedio: 0,
      repeticoesUltimo: false,
      repeticoes10: 0,
      par,
      quadrante,
      moldura
    });
  }

  const sorted = [...concursos].sort((a, b) => a.numero - b.numero);
  const totalConcursos = sorted.length;
  if (totalConcursos === 0) return statsMap;

  const ultimaAparicao = new Map<number, number>();
  const atrasosHistoricos = new Map<number, number[]>();
  for (let d = 0; d < 100; d++) atrasosHistoricos.set(d, []);

  sorted.forEach((concurso, index) => {
    const dezenasSet = new Set(concurso.dezenas);

    for (let d = 0; d < 100; d++) {
      const stat = statsMap.get(d)!;
      const apareceu = dezenasSet.has(d);

      if (apareceu) {
        stat.frequenciaTotal++;
        if (totalConcursos - index <= 10) stat.frequencia10++;
        if (totalConcursos - index <= 20) stat.frequencia20++;
        if (totalConcursos - index <= 50) stat.frequencia50++;
        if (totalConcursos - index <= 100) stat.frequencia100++;

        const ultimo = ultimaAparicao.get(d);
        const atraso = ultimo !== undefined ? index - ultimo : index;
        const arr = atrasosHistoricos.get(d)!;
        arr.push(atraso);
        if (atraso > stat.maiorAtraso) stat.maiorAtraso = atraso;
        if (atraso < stat.menorAtraso) stat.menorAtraso = atraso;
        ultimaAparicao.set(d, index);
      }
    }
  });

  const ultimoIndex = sorted.length - 1;
  const ultimoConcursoSet = new Set(sorted[ultimoIndex]?.dezenas || []);

  for (let d = 0; d < 100; d++) {
    const stat = statsMap.get(d)!;
    const ultimo = ultimaAparicao.get(d);
    stat.atrasoAtual = ultimo !== undefined ? ultimoIndex - ultimo : ultimoIndex + 1;
    stat.frequenciaPercentual = Number(((stat.frequenciaTotal / totalConcursos) * 100).toFixed(1));
    stat.repeticoesUltimo = ultimoConcursoSet.has(d);

    const arr = atrasosHistoricos.get(d)!;
    if (arr.length > 0) {
      const soma = arr.reduce((a, b) => a + b, 0);
      stat.intervaloMedio = Math.round((soma / arr.length) * 10) / 10;
    } else {
      stat.intervaloMedio = 5;
    }
    if (stat.menorAtraso === 999) stat.menorAtraso = 0;
  }

  return statsMap;
}

// Gera o Conjunto A (50 dezenas) e Conjunto B (complementares) com base na estratégia escolhida
export function gerarConjuntoZeroPontos(
  concursos: Concurso[],
  estrategia: ZeroPontosStrategyId,
  pesosPersonalizados?: { freqWeight: number; atrasoWeight: number; repWeight: number }
): { conjuntoA: number[]; conjuntoB: number[] } {
  const stats = calcularEstatisticasDezenas(concursos);
  const dezenas: { dezena: number; score: number }[] = [];

  const fw = pesosPersonalizados?.freqWeight ?? 0.4;
  const aw = pesosPersonalizados?.atrasoWeight ?? 0.4;
  const rw = pesosPersonalizados?.repWeight ?? 0.2;

  stats.forEach((stat, d) => {
    let score = 0;
    switch (estrategia) {
      case 'frequencia':
        // Menor frequência histórica = maior score para 0 pontos
        score = 1000 - stat.frequenciaTotal * 10 - stat.frequencia50 * 5;
        break;
      case 'ausencia':
        // Maior atraso atual e menor freq recente
        score = stat.atrasoAtual * 6 - stat.frequencia10 * 4;
        break;
      case 'repeticao':
        // Evita dezenas que repetiram no último concurso
        score = stat.repeticoesUltimo ? -500 : 100 - stat.frequencia10 * 10;
        break;
      case 'distribuicao':
        // Balanceia quadrantes e moldura/miolo
        score = (d % 7) * 20 + (stat.atrasoAtual % 10) - (stat.moldura ? 15 : 0);
        break;
      case 'eliminacao':
        // Baseado em intervalo médio e ausência
        score = stat.intervaloMedio * 15 - stat.frequenciaTotal;
        break;
      case 'hibrida':
      default:
        // Híbrida Inteligente com pesos ponderados
        score = (500 - stat.frequenciaTotal) * fw + (stat.atrasoAtual * 3) * aw + (stat.repeticoesUltimo ? -100 : 50) * rw;
        break;
    }
    dezenas.push({ dezena: d, score });
  });

  dezenas.sort((a, b) => b.score - a.score);

  const conjuntoA = dezenas.slice(0, 50).map(item => item.dezena).sort((a, b) => a - b);
  const conjuntoASet = new Set(conjuntoA);

  const conjuntoB = Array.from({ length: 100 }, (_, i) => i)
    .filter(d => !conjuntoASet.has(d))
    .sort((a, b) => a - b);

  return { conjuntoA, conjuntoB };
}

// Simulador Walk-Forward cronológico rigoroso (sem data leakage)
export function executarSimulacaoWalkForward(
  concursos: Concurso[],
  estrategia: ZeroPontosStrategyId,
  janelaConcursos: number = 200
): SimulacaoResultado {
  const sorted = [...concursos].sort((a, b) => a.numero - b.numero);
  const totalHistorico = sorted.length;
  const inicioIndex = Math.max(50, totalHistorico - janelaConcursos);

  let acertos0 = 0;
  let acertos1 = 0;
  let acertos2 = 0;
  let acertos3 = 0;
  let acertos4Mais = 0;
  let somaAcertos = 0;
  let melhorResultado = 20;

  const historicoEvolucao: { concurso: number; acertos: number; taxaZeroAcumulada: number }[] = [];
  let testesRealizados = 0;

  for (let i = inicioIndex; i < totalHistorico; i++) {
    const dadosAnteriores = sorted.slice(0, i);
    const concursoAlvo = sorted[i];

    const { conjuntoA } = gerarConjuntoZeroPontos(dadosAnteriores, estrategia);
    const alvoSet = new Set(concursoAlvo.dezenas);

    let acertosNoConcurso = 0;
    conjuntoA.forEach(d => {
      if (alvoSet.has(d)) acertosNoConcurso++;
    });

    somaAcertos += acertosNoConcurso;
    testesRealizados++;

    if (acertosNoConcurso === 0) acertos0++;
    else if (acertosNoConcurso === 1) acertos1++;
    else if (acertosNoConcurso === 2) acertos2++;
    else if (acertosNoConcurso === 3) acertos3++;
    else acertos4Mais++;

    if (acertosNoConcurso < melhorResultado) melhorResultado = acertosNoConcurso;

    const taxaZeroAcumulada = Number(((acertos0 / testesRealizados) * 100).toFixed(1));
    historicoEvolucao.push({
      concurso: concursoAlvo.numero,
      acertos: acertosNoConcurso,
      taxaZeroAcumulada
    });
  }

  const mediaAcertos = testesRealizados > 0 ? Number((somaAcertos / testesRealizados).toFixed(2)) : 0;
  const percentualZero = testesRealizados > 0 ? Number(((acertos0 / testesRealizados) * 100).toFixed(1)) : 0;

  return {
    totalConcursos: testesRealizados,
    acertos0,
    acertos1,
    acertos2,
    acertos3,
    acertos4Mais,
    mediaAcertos,
    melhorResultado,
    percentualZero,
    historicoEvolucao
  };
}

// Ranking real calculado a partir das simulações Walk-Forward
export function obterRankingEstrategias(concursos: Concurso[]): EstrategiaInfo[] {
  const ids: ZeroPontosStrategyId[] = ['frequencia', 'ausencia', 'repeticao', 'distribuicao', 'eliminacao', 'hibrida'];
  
  const nomes: Record<ZeroPontosStrategyId, { nome: string; desc: string }> = {
    frequencia: { nome: 'Frequência Histórica', desc: 'Analisa frequência acumulada e janelas recentes.' },
    ausencia: { nome: 'Ausência e Atraso', desc: 'Foca em intervalos de ausência e comportamento histórico.' },
    repeticao: { nome: 'Repetição', desc: 'Avalia padrões de repetição entre concursos consecutivos.' },
    distribuicao: { nome: 'Distribuição por Quadrantes', desc: 'Analisa distribuição geométrica e moldura/miolo.' },
    eliminacao: { nome: 'Eliminação Complementar', desc: 'Avalia conjuntos complementares otimizados.' },
    hibrida: { nome: 'Híbrida Inteligente', desc: 'Combina múltiplos indicadores estatísticos ponderados.' }
  };

  if (concursos.length < 60) {
    return ids.map(id => ({
      id,
      nome: nomes[id].nome,
      descricao: nomes[id].desc,
      taxaZeroAcertos: 0,
      mediaAcertos: 0,
      melhorResultado: 0,
      estabilidade: 0,
      concursosTestados: 0,
      acertos0Count: 0,
      acertos1Count: 0,
      acertos2Count: 0,
      acertos3Count: 0,
      acertos4MaisCount: 0
    }));
  }

  return ids.map(id => {
    const sim = executarSimulacaoWalkForward(concursos, id, Math.min(200, concursos.length - 50));
    return {
      id,
      nome: nomes[id].nome,
      descricao: nomes[id].desc,
      taxaZeroAcertos: sim.percentualZero,
      mediaAcertos: sim.mediaAcertos,
      melhorResultado: sim.melhorResultado,
      estabilidade: Number((Math.max(50, 100 - sim.mediaAcertos * 15)).toFixed(0)),
      concursosTestados: sim.totalConcursos,
      acertos0Count: sim.acertos0,
      acertos1Count: sim.acertos1,
      acertos2Count: sim.acertos2,
      acertos3Count: sim.acertos3,
      acertos4MaisCount: sim.acertos4Mais
    };
  }).sort((a, b) => b.taxaZeroAcertos - a.taxaZeroAcertos);
}
