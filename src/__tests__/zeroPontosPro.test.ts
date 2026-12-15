import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import * as XLSX from 'xlsx';
import { Concurso, JogoLotomania, ZeroPontosStrategyId } from '../types';
import {
  validarConcurso,
  parseConcursosCSV,
  parseConcursosJSON,
  parseConcursosExcel,
  obterConcursosOficiais,
  gerarModeloImportacaoCSV,
  gerarModeloImportacaoExcel
} from '../utils/lotomaniaData';
import { mesclarConcursosCaixa } from '../utils/caixaSync';
import {
  combinacaoBigInt,
  probabilidadeHipergeometrica,
  probabilidadeZeroAcertos,
  calcularEstatisticasDezenas,
  calcularDistribuicaoGlobal,
  gerarConjuntoZeroPontos,
  gerarMultiplosJogosZeroPontos,
  executarSimulacaoWalkForward,
  obterRankingEstrategias,
  obterPosicaoMatriz10x10,
  conferirJogosEmLote
} from '../utils/zeroPontosEngine';
import {
  inicializarStorageEMigrar,
  salvarConcursosDB,
  carregarConcursosDB,
  salvarJogosDB,
  carregarJogosDB,
  salvarSimulacaoDB,
  carregarSimulacoesDB,
  limparDadosSeletivo,
  exportarBackupJSON,
  importarBackupJSON
} from '../utils/storage';

function criarConcursoDeterministico(numero: number, baseOffset: number = 0): Concurso {
  const dezenas: number[] = [];
  for (let i = 0; i < 20; i++) {
    dezenas.push((baseOffset + numero * 7 + i * 5) % 100);
  }
  const unicas = Array.from(new Set(dezenas));
  let candidato = 0;
  while (unicas.length < 20) {
    if (!unicas.includes(candidato)) unicas.push(candidato);
    candidato++;
  }
  unicas.sort((a, b) => a - b);

  const dt = new Date(Date.UTC(2025, 0, 1 + numero));
  const data = dt.toISOString().split('T')[0];

  return {
    numero,
    data,
    dezenas: unicas,
    status: 'oficial'
  };
}

function criarHistoricoConcursos(qtd: number): Concurso[] {
  return Array.from({ length: qtd }, (_, i) => criarConcursoDeterministico(1000 + i));
}

describe('ZERO PONTOS PRO 2.1 — Suite Completa', () => {
  it('1. Validação de concursos (válidos, datas inválidas, duplicidades e incompletos)', () => {
    const valido: Partial<Concurso> = {
      numero: 3001,
      data: '2026-03-15',
      dezenas: Array.from({ length: 20 }, (_, i) => i * 2)
    };
    expect(validarConcurso(valido).valido).toBe(true);

    // Data inexistente (30 de fevereiro)
    const dataInvalida = { ...valido, data: '2026-02-30' };
    expect(validarConcurso(dataInvalida).valido).toBe(false);

    // Dezena duplicada
    const duplicada = { ...valido, dezenas: [0, 0, ...Array.from({ length: 18 }, (_, i) => i + 2)] };
    expect(validarConcurso(duplicada).valido).toBe(false);

    // Registro incompleto (19 dezenas)
    const incompleto = { ...valido, dezenas: Array.from({ length: 19 }, (_, i) => i) };
    const resIncompleto = validarConcurso(incompleto);
    expect(resIncompleto.valido).toBe(false);
    expect(resIncompleto.incompleto).toBe(true);

    // Dezena fora de 00..99
    const foraRange = { ...valido, dezenas: [...Array.from({ length: 19 }, (_, i) => i), 100] };
    expect(validarConcurso(foraRange).valido).toBe(false);
  });

  it('2. Importação CSV (separador ;, data BR, detecção de duplicados e inválidos)', () => {
    const existentes: Concurso[] = [
      {
        numero: 100,
        data: '2026-01-01',
        dezenas: Array.from({ length: 20 }, (_, i) => i),
        status: 'oficial'
      }
    ];

    const linhaValida = `101;15/01/2026;${Array.from({ length: 20 }, (_, i) => String(i + 10).padStart(2, '0')).join(';')}`;
    const linhaDuplicada = `100;01/01/2026;${Array.from({ length: 20 }, (_, i) => String(i).padStart(2, '0')).join(';')}`;
    const linhaIncompleta = `102;18/01/2026;01;02;03`;
    const csv = `Concurso;Data;${Array.from({ length: 20 }, (_, i) => `B${i + 1}`).join(';')}\n${linhaValida}\n${linhaDuplicada}\n${linhaIncompleta}`;

    const preview = parseConcursosCSV(csv, existentes);
    expect(preview.validos).toHaveLength(1);
    expect(preview.validos[0].concurso?.numero).toBe(101);
    expect(preview.validos[0].concurso?.data).toBe('2026-01-15');
    expect(preview.validos[0].concurso?.status).toBe('importado_pendente');
    expect(preview.duplicados).toHaveLength(1);
    expect(preview.incompletos).toHaveLength(1);
  });

  it('3. Importação JSON e Excel (.xlsx) sem importar inválidos', () => {
    const jsonPayload = JSON.stringify([
      {
        numero: 200,
        data: '2026-02-10',
        dezenas: Array.from({ length: 20 }, (_, i) => i * 3)
      },
      {
        numero: 201,
        data: '2026-02-31', // data inválida
        dezenas: Array.from({ length: 20 }, (_, i) => i)
      }
    ]);

    const resJson = parseConcursosJSON(jsonPayload, []);
    expect(resJson.validos).toHaveLength(1);
    expect(resJson.invalidos).toHaveLength(1);

    // Excel via xlsx
    const wb = XLSX.utils.book_new();
    const wsData = [
      ['Concurso', 'Data', 'Dezenas'],
      ['300', '2026-05-01', Array.from({ length: 20 }, (_, i) => String(i).padStart(2, '0')).join(' ')]
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, 'Lotomania');
    const arrayBuffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

    const resExcel = parseConcursosExcel(arrayBuffer, []);
    expect(resExcel.validos).toHaveLength(1);
    expect(resExcel.validos[0].concurso?.numero).toBe(300);
  });

  it('4, 5 e 6. Seleção de 50 dezenas, complemento exato de 50 dezenas e ausência de duplicidades', () => {
    const historico = criarHistoricoConcursos(60);
    const estrategias: ZeroPontosStrategyId[] = [
      'frequencia',
      'ausencia',
      'repeticao',
      'distribuicao',
      'eliminacao',
      'hibrida'
    ];

    for (const est of estrategias) {
      const { conjuntoA, conjuntoB } = gerarConjuntoZeroPontos(historico, est);
      expect(conjuntoA).toHaveLength(50);
      expect(conjuntoB).toHaveLength(50);

      const setA = new Set(conjuntoA);
      const setB = new Set(conjuntoB);
      expect(setA.size).toBe(50);
      expect(setB.size).toBe(50);

      // Interseção vazia e união completa 00..99
      for (const d of conjuntoA) {
        expect(setB.has(d)).toBe(false);
        expect(d).toBeGreaterThanOrEqual(0);
        expect(d).toBeLessThanOrEqual(99);
      }
      expect(new Set([...conjuntoA, ...conjuntoB]).size).toBe(100);
    }

    const multiplos = gerarMultiplosJogosZeroPontos(historico, 'hibrida', 5);
    expect(multiplos).toHaveLength(5);
    for (const m of multiplos) {
      expect(new Set(m.conjuntoA).size).toBe(50);
      expect(new Set([...m.conjuntoA, ...m.conjuntoB]).size).toBe(100);
    }
  });

  it('7. Cálculo de acertos e soma exata jogo + espelho = 20', () => {
    const sorteio = Array.from({ length: 20 }, (_, i) => i * 5); // 20 dezenas
    const jogo = Array.from({ length: 50 }, (_, i) => i * 2); // pares (0,2,4...98)
    const espelho = Array.from({ length: 50 }, (_, i) => i * 2 + 1); // ímpares

    const sorteioSet = new Set(sorteio);
    const acertosPrincipal = jogo.filter(d => sorteioSet.has(d)).length;
    const acertosEspelho = espelho.filter(d => sorteioSet.has(d)).length;

    expect(acertosPrincipal).toBe(10);
    expect(acertosEspelho).toBe(10);
    expect(acertosPrincipal + acertosEspelho).toBe(20);
  });

  it('8. Probabilidade hipergeométrica com BigInt exato (soma = 1.0 e 0 acertos exato)', () => {
    const c100_20 = combinacaoBigInt(100, 20);
    const c50_20 = combinacaoBigInt(50, 20);
    expect(c100_20).toBe(535983370403809682970n);
    expect(c50_20).toBe(47129212243960n);

    const zeroInfo = probabilidadeZeroAcertos();
    expect(zeroInfo.denominadorExato).toBe(11372636);
    expect(zeroInfo.probabilidade).toBeCloseTo(47129212243960 / 535983370403809682970, 14);

    // Soma de todas as probabilidades P(X=k) para k=0..20 deve ser 1.0
    let soma = 0;
    for (let k = 0; k <= 20; k++) {
      soma += probabilidadeHipergeometrica(k);
    }
    expect(soma).toBeCloseTo(1.0, 12);
  });

  it('9, 10 e 11. Frequência, intervalos reais (sem contar 1ª aparição) e repeticoes10 reais', () => {
    // 12 concursos controlados:
    // Dezena 00 aparece nos índices: 2, 5, 10, 11 (intervalos entre ocorrências = 3, 5, 1; média = 3.0)
    // Consecutiva entre índices 10 e 11 -> repeticoes10 = 1 e frequenciaRepeticaoConsecutiva = 1
    // Dezena 99 nunca aparece -> semOcorrencia = true, intervaloMedio = 0
    const concursos: Concurso[] = Array.from({ length: 12 }, (_, idx) => {
      const base = Array.from({ length: 19 }, (_, k) => k + 10); // 10..28
      const inclui00 = idx === 2 || idx === 5 || idx === 10 || idx === 11;
      const dezenas = inclui00 ? [0, ...base] : [...base, 29];
      return {
        numero: 1 + idx,
        data: `2026-01-${String(idx + 1).padStart(2, '0')}`,
        dezenas: dezenas.sort((a, b) => a - b),
        status: 'oficial'
      };
    });

    const stats = calcularEstatisticasDezenas(concursos);

    const st00 = stats.get(0)!;
    expect(st00.frequenciaTotal).toBe(4);
    expect(st00.frequencia10).toBe(4); // últimos 10 concursos = índices 2..11 (inclui 2, 5, 10, 11)
    expect(st00.semOcorrencia).toBe(false);
    expect(st00.distribuicaoIntervalos).toEqual([3, 5, 1]); // Primeira aparição (idx 2) NÃO entra!
    expect(st00.intervaloMedio).toBe(3);
    expect(st00.repeticoes10).toBe(1); // idx 10 -> 11 dentro dos últimos 10
    expect(st00.frequenciaRepeticaoConsecutiva).toBe(1);
    expect(st00.repeticoesUltimo).toBe(true);

    const st99 = stats.get(99)!;
    expect(st99.frequenciaTotal).toBe(0);
    expect(st99.semOcorrencia).toBe(true);
    expect(st99.intervaloMedio).toBe(0);
    expect(st99.atrasoAtual).toBe(12);
  });

  it('12. Distribuição real na matriz 10x10 (linhas, colunas, quadrantes e moldura)', () => {
    expect(obterPosicaoMatriz10x10(0)).toEqual({ linha: 0, coluna: 0, quadrante: 0, moldura: true });
    expect(obterPosicaoMatriz10x10(49)).toEqual({ linha: 4, coluna: 9, quadrante: 1, moldura: true });
    expect(obterPosicaoMatriz10x10(55)).toEqual({ linha: 5, coluna: 5, quadrante: 3, moldura: false });
    expect(obterPosicaoMatriz10x10(90)).toEqual({ linha: 9, coluna: 0, quadrante: 2, moldura: true });

    const historico = criarHistoricoConcursos(20);
    const global = calcularDistribuicaoGlobal(historico);
    expect(global.totalConcursos).toBe(20);
    expect(global.paresMedia + global.imparesMedia).toBeCloseTo(20, 1);
    expect(global.baixas00a49Media + global.altas50a99Media).toBeCloseTo(20, 1);
    expect(global.molduraMedia + global.mioloMedia).toBeCloseTo(20, 1);
    const somaQuadrantes = global.quadrantesMedia.reduce((a, b) => a + b, 0);
    expect(somaQuadrantes).toBeCloseTo(20, 1);
  });

  it('13. Simulador Walk-Forward cronológico sem vazamento de dados futuros e separação Treino/Val/Teste', () => {
    const historico = criarHistoricoConcursos(80);

    // Executa com histórico original
    const simOriginal = executarSimulacaoWalkForward(historico, 'hibrida', 40);
    expect(simOriginal.aguardandoDados).toBe(false);
    expect(simOriginal.treinamentoCount).toBe(40);
    expect(simOriginal.validacaoCount + simOriginal.testeForaAmostraCount).toBe(40);

    // Altera apenas os 5 últimos concursos (futuros em relação aos primeiros 35 testes)
    const historicoAlteradoFuturo = historico.map((c, idx) =>
      idx >= 75
        ? { ...c, dezenas: Array.from({ length: 20 }, (_, i) => i) }
        : c
    );
    const simFuturoAlterado = executarSimulacaoWalkForward(historicoAlteradoFuturo, 'hibrida', 40);

    // Os primeiros 35 pontos avaliados DEVEM ser idênticos (prova ausência de vazamento futuro)
    for (let k = 0; k < 35; k++) {
      expect(simFuturoAlterado.historicoEvolucao[k].acertos).toBe(
        simOriginal.historicoEvolucao[k].acertos
      );
    }

    // Concursos não oficiais não devem alimentar o Walk-Forward oficial
    const pendentes = historico.map(c => ({ ...c, status: 'importado_pendente' as const }));
    expect(obterConcursosOficiais(pendentes)).toHaveLength(0);
    const rankingSemOficial = obterRankingEstrategias(pendentes);
    expect(rankingSemOficial[0].validacaoDisponivel).toBe(false);
  });

  describe('14 e 15. Persistência IndexedDB, Migração e Backup/Restauração', () => {
    beforeEach(async () => {
      const store = new Map<string, string>();
      (globalThis as unknown as { localStorage: Storage }).localStorage = {
        get length() {
          return store.size;
        },
        clear: () => store.clear(),
        getItem: (k: string) => store.get(k) ?? null,
        key: (i: number) => Array.from(store.keys())[i] ?? null,
        removeItem: (k: string) => {
          store.delete(k);
        },
        setItem: (k: string, v: string) => {
          store.set(k, v);
        }
      };

      await limparDadosSeletivo({
        concursos: true,
        jogos: true,
        logs: true,
        simulacoes: true,
        preferencias: true
      });
    });

    it('CRUD IndexedDB e migração preservando jogos do usuário sem localStorage.clear()', async () => {
      const jogoLegado: JogoLotomania = {
        id: 'user-game-1',
        nome: 'Meu Jogo Preservado',
        dezenas: Array.from({ length: 50 }, (_, i) => i),
        complementares: Array.from({ length: 50 }, (_, i) => i + 50),
        dataCriacao: '2026-10-10',
        estrategiaOrigem: 'Manual'
      };

      // Simula chave de outro app que NÃO pode ser apagada
      localStorage.setItem('outro_app_chave', 'intacta');
      localStorage.setItem('zero_pontos_pro_jogos_v2', JSON.stringify([jogoLegado]));

      const estado = await inicializarStorageEMigrar();
      expect(estado.jogos.some(j => j.id === 'user-game-1')).toBe(true);
      expect(estado.concursos).toHaveLength(0); // Sem concursos fictícios automáticos
      expect(localStorage.getItem('outro_app_chave')).toBe('intacta');
      expect(localStorage.getItem('zero_pontos_pro_jogos_v2')).toBeNull();

      // CRUD direto no IndexedDB
      const c1 = criarConcursoDeterministico(500);
      await salvarConcursosDB([c1]);
      const lidos = await carregarConcursosDB();
      expect(lidos).toHaveLength(1);
      expect(lidos[0].numero).toBe(500);

      await salvarJogosDB([jogoLegado]);
      const jogosLidos = await carregarJogosDB();
      expect(jogosLidos).toHaveLength(1);

      const sim = executarSimulacaoWalkForward(criarHistoricoConcursos(40), 'frequencia', 20);
      await salvarSimulacaoDB({
        id: 'sim-1',
        estrategia: 'frequencia',
        janela: 20,
        dataExecucao: new Date().toISOString(),
        concursosAnalisados: 40,
        resultado: sim
      });
      const sims = await carregarSimulacoesDB();
      expect(sims).toHaveLength(1);
    });

    it('Backup e restauração JSON validada', () => {
      const concursos = criarHistoricoConcursos(5);
      const jogo: JogoLotomania = {
        id: 'j-backup',
        nome: 'Jogo Backup',
        dezenas: Array.from({ length: 50 }, (_, i) => i * 2),
        complementares: Array.from({ length: 50 }, (_, i) => i * 2 + 1),
        dataCriacao: '2026-12-15',
        estrategiaOrigem: 'Híbrida'
      };

      const backupStr = exportarBackupJSON(concursos, [jogo], []);
      const restaurado = importarBackupJSON(backupStr);
      expect(restaurado.success).toBe(true);
      expect(restaurado.concursos).toHaveLength(5);
      expect(restaurado.jogos).toHaveLength(1);

      // Rejeita backup inválido
      const invalido = importarBackupJSON('{"foo": "bar"}');
      expect(invalido.success).toBe(false);
    });
  });

  it('16. Parser oficial Loterias Caixa (cabeçalho deslocado + valores BR) e modelos CSV/Excel', () => {
    // Simula planilha Excel oficial da Caixa com linha de título acima do cabeçalho e colunas de rateio/arrecadação
    const wb = XLSX.utils.book_new();
    const headerCaixa = [
      'Concurso',
      'Data Sorteio',
      ...Array.from({ length: 20 }, (_, i) => `Bola${i + 1}`),
      'Arrecadacao Total',
      'Ganhadores 20 acertos',
      'Ganhadores 0 acertos',
      'Rateio 20 acertos'
    ];
    const rowCaixa = [
      '2710',
      '22/12/2025',
      ...Array.from({ length: 20 }, (_, i) => String(i * 4 + 1).padStart(2, '0')),
      'R$ 6.123.450,75',
      '2',
      '1',
      'R$ 1.850.000,50'
    ];
    const ws = XLSX.utils.aoa_to_sheet([
      ['Loterias Caixa - Resultados Lotomania'],
      headerCaixa,
      rowCaixa
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'Resultados');
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

    const previewCaixa = parseConcursosExcel(buf, []);
    expect(previewCaixa.validos).toHaveLength(1);
    const c = previewCaixa.validos[0].concurso!;
    expect(c.numero).toBe(2710);
    expect(c.data).toBe('2025-12-22');
    expect(c.dezenas).toHaveLength(20);
    expect(c.arrecadacao).toBeCloseTo(6123450.75, 2);
    expect(c.ganhadores20).toBe(2);
    expect(c.ganhadores0).toBe(1);
    expect(c.premio20).toBeCloseTo(1850000.5, 2);

    // Round-trip dos modelos CSV e Excel baixáveis pelo usuário
    const modeloCsv = gerarModeloImportacaoCSV();
    const parsedModeloCsv = parseConcursosCSV(modeloCsv, []);
    expect(parsedModeloCsv.validos).toHaveLength(1);

    const modeloXlsx = gerarModeloImportacaoExcel();
    const parsedModeloXlsx = parseConcursosExcel(modeloXlsx, []);
    expect(parsedModeloXlsx.validos).toHaveLength(1);
  });

  it('17. Conferência em Lote ranqueada por zero acertos com cálculo complementar espelho', () => {
    const concurso: Concurso = {
      numero: 2800,
      data: '2026-06-01',
      dezenas: Array.from({ length: 20 }, (_, i) => i), // 00..19 sorteadas
      status: 'oficial'
    };

    const jogoZeroPontos: JogoLotomania = {
      id: 'j-zero',
      nome: 'Jogo Zero',
      dezenas: Array.from({ length: 50 }, (_, i) => i + 50), // 50..99 -> 0 acertos!
      complementares: Array.from({ length: 50 }, (_, i) => i),
      dataCriacao: '2026-06-01'
    };

    const jogoMisto: JogoLotomania = {
      id: 'j-misto',
      nome: 'Jogo Misto',
      dezenas: [...Array.from({ length: 5 }, (_, i) => i), ...Array.from({ length: 45 }, (_, i) => i + 50)],
      complementares: [],
      dataCriacao: '2026-06-01'
    };

    const resultados = conferirJogosEmLote(concurso, [jogoMisto, jogoZeroPontos]);
    expect(resultados).toHaveLength(2);
    expect(resultados[0].jogo.id).toBe('j-zero');
    expect(resultados[0].acertos).toBe(0);
    expect(resultados[0].acertosEspelho).toBe(20);

    expect(resultados[1].jogo.id).toBe('j-misto');
    expect(resultados[1].acertos).toBe(5);
    expect(resultados[1].acertosEspelho).toBe(15);
  });

  it('18. Mesclagem e validação de concursos oficiais baixados da Caixa sem duplicar nem aceitar inválidos', () => {
    const existentes: Concurso[] = [
      {
        numero: 3000,
        data: '2026-11-20',
        dezenas: Array.from({ length: 20 }, (_, i) => i),
        status: 'importado_pendente'
      }
    ];

    const recebidos: Concurso[] = [
      {
        numero: 3000,
        data: '2026-11-20',
        dezenas: Array.from({ length: 20 }, (_, i) => i),
        status: 'oficial'
      },
      {
        numero: 3001,
        data: '2026-11-23',
        dezenas: Array.from({ length: 20 }, (_, i) => i * 2),
        status: 'oficial'
      },
      {
        numero: 3002,
        data: '2026-02-30', // Data inválida deve ser rejeitada
        dezenas: Array.from({ length: 20 }, (_, i) => i),
        status: 'oficial'
      }
    ];

    const res = mesclarConcursosCaixa(existentes, recebidos);
    expect(res.concursos).toHaveLength(2);
    expect(res.novos).toBe(1);
    expect(res.atualizados).toBe(1);
    expect(res.ultimoConcurso).toBe(3001);
    expect(res.concursos.find((c) => c.numero === 3000)?.status).toBe('oficial');
  });
});
