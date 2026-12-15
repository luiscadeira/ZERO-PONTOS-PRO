import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Concurso,
  ConfiguracoesSistema,
  EstrategiaInfo,
  ExecucaoLog,
  PesosHibridos,
  ResultadoSimulacaoSalvo,
  SimulacaoResultado,
  ZeroPontosStrategyId
} from '../types';
import { MENSAGEM_SEM_HISTORICO_OFICIAL, obterConcursosOficiais } from '../utils/lotomaniaData';
import {
  calcularDistribuicaoGlobal,
  calcularEstatisticasDezenas,
  calcularTabelaProbabilidades,
  compararPesosForaDaAmostra,
  executarSimulacaoWalkForward,
  MENSAGEM_AGUARDANDO_VALIDACAO,
  MIN_CONCURSOS_VALIDACAO,
  obterRankingEstrategias,
  probabilidadeZeroAcertos
} from '../utils/zeroPontosEngine';
import type {
  WalkForwardWorkerRequest,
  WalkForwardWorkerResponse
} from '../workers/walkForwardWorker';
import {
  Trophy,
  BarChart3,
  Play,
  Award,
  ArrowRight,
  AlertTriangle,
  Sliders,
  Save,
  Check,
  Grid,
  Calculator,
  Loader2
} from 'lucide-react';

interface ZeroPontosTabProps {
  concursos: Concurso[];
  configuracoes: ConfiguracoesSistema;
  setConfiguracoes: React.Dispatch<React.SetStateAction<ConfiguracoesSistema>>;
  setSimulacoes: React.Dispatch<React.SetStateAction<ResultadoSimulacaoSalvo[]>>;
  setLogs: React.Dispatch<React.SetStateAction<ExecucaoLog[]>>;
  setActiveTab: (tab: string) => void;
}

export function ZeroPontosTab({
  concursos,
  configuracoes,
  setConfiguracoes,
  setSimulacoes,
  setLogs,
  setActiveTab
}: ZeroPontosTabProps) {
  const [subSecao, setSubSecao] = useState<'painel' | 'mapa' | 'comparador' | 'simulador' | 'ranking'>('painel');
  const [estrategiaSelecionada, setEstrategiaSelecionada] = useState<ZeroPontosStrategyId>('hibrida');
  const [janelaSimulacao, setJanelaSimulacao] = useState<number>(configuracoes.janelaPadrao ?? 200);
  const [pesosLocal, setPesosLocal] = useState<PesosHibridos>(configuracoes.pesosHibridos);
  const [metricaHeatmap, setMetricaHeatmap] = useState<'frequencia' | 'atraso' | 'repeticoes10'>('frequencia');
  const [salvoMsg, setSalvoMsg] = useState<string>('');
  const [comparacaoPesos, setComparacaoPesos] = useState<
    ReturnType<typeof compararPesosForaDaAmostra> | null
  >(null);

  const concursosOficiais = useMemo(() => obterConcursosOficiais(concursos), [concursos]);

  const statsDezenas = useMemo(
    () => calcularEstatisticasDezenas(concursosOficiais),
    [concursosOficiais]
  );

  const distribuicaoGlobal = useMemo(
    () => calcularDistribuicaoGlobal(concursosOficiais),
    [concursosOficiais]
  );

  const probInfo = useMemo(() => probabilidadeZeroAcertos(), []);
  const tabelaProbabilidades = useMemo(() => calcularTabelaProbabilidades(), []);

  // Estado inicial instantâneo sem bloqueio na renderização
  const [ranking, setRanking] = useState<EstrategiaInfo[]>(() =>
    obterRankingEstrategias([], janelaSimulacao, pesosLocal)
  );
  const [resultadoSimulacao, setResultadoSimulacao] = useState<SimulacaoResultado>(() =>
    executarSimulacaoWalkForward([], estrategiaSelecionada, janelaSimulacao, pesosLocal)
  );
  const [processandoWorker, setProcessandoWorker] = useState<boolean>(false);
  const [comparandoPesos, setComparandoPesos] = useState<boolean>(false);
  const workerRef = useRef<Worker | null>(null);
  const simRequestIdRef = useRef<number>(0);
  const compRequestIdRef = useRef<number>(0);

  // Gerencia ciclo de vida do Web Worker para Walk-Forward e Ranking
  useEffect(() => {
    if (typeof Worker === 'undefined') {
      return;
    }

    try {
      const worker = new Worker(
        new URL('../workers/walkForwardWorker.ts', import.meta.url),
        { type: 'module' }
      );
      worker.onmessage = (event: MessageEvent<WalkForwardWorkerResponse>) => {
        const msg = event.data;

        if (msg.tipo === 'simular_e_ranquear') {
          if (msg.requestId !== simRequestIdRef.current) return;
          if (msg.ranking) setRanking(msg.ranking);
          if (msg.simulacao) setResultadoSimulacao(msg.simulacao);
          setProcessandoWorker(false);
        } else if (msg.tipo === 'comparar_pesos') {
          if (msg.requestId !== compRequestIdRef.current) return;
          if (msg.comparacaoPesos) setComparacaoPesos(msg.comparacaoPesos);
          setComparandoPesos(false);
        }
      };
      worker.onerror = () => {
        setProcessandoWorker(false);
        setComparandoPesos(false);
      };
      workerRef.current = worker;

      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      return;
    }
  }, []);

  // Dispara cálculo assíncrono em Web Worker sempre que parâmetros ou histórico mudam
  useEffect(() => {
    if (concursosOficiais.length < MIN_CONCURSOS_VALIDACAO) {
      setRanking(obterRankingEstrategias(concursosOficiais, janelaSimulacao, pesosLocal));
      setResultadoSimulacao(
        executarSimulacaoWalkForward(
          concursosOficiais,
          estrategiaSelecionada,
          janelaSimulacao,
          estrategiaSelecionada === 'hibrida' ? pesosLocal : undefined
        )
      );
      setProcessandoWorker(false);
      return;
    }

    const reqId = ++simRequestIdRef.current;

    if (workerRef.current) {
      setProcessandoWorker(true);
      const payload: WalkForwardWorkerRequest = {
        requestId: reqId,
        tipo: 'simular_e_ranquear',
        concursos: concursosOficiais,
        estrategia: estrategiaSelecionada,
        janela: janelaSimulacao,
        pesosHibridos: pesosLocal
      };
      workerRef.current.postMessage(payload);
    } else {
      // Fallback síncrono se Worker não estiver disponível no ambiente
      setRanking(obterRankingEstrategias(concursosOficiais, janelaSimulacao, pesosLocal));
      setResultadoSimulacao(
        executarSimulacaoWalkForward(
          concursosOficiais,
          estrategiaSelecionada,
          janelaSimulacao,
          estrategiaSelecionada === 'hibrida' ? pesosLocal : undefined
        )
      );
    }
  }, [concursosOficiais, estrategiaSelecionada, janelaSimulacao, pesosLocal]);

  const salvarPesosERegistrarSimulacao = () => {
    setConfiguracoes(prev => ({
      ...prev,
      janelaPadrao: janelaSimulacao,
      pesosHibridos: pesosLocal
    }));

    if (!resultadoSimulacao.aguardandoDados) {
      const agora = new Date().toISOString();
      const registroSim: ResultadoSimulacaoSalvo = {
        id: `sim-${Date.now()}`,
        estrategia: estrategiaSelecionada,
        janela: janelaSimulacao,
        dataExecucao: agora,
        concursosAnalisados: concursosOficiais.length,
        resultado: resultadoSimulacao
      };
      setSimulacoes(prev => [registroSim, ...prev].slice(0, 50));

      const log: ExecucaoLog = {
        id: `log-${Date.now()}`,
        dataHora: agora,
        estrategia: estrategiaSelecionada,
        concursosUtilizados: concursosOficiais.length,
        janelaEstatistica: janelaSimulacao,
        dezenasGeradas: [],
        resultadoSimulacao: `${resultadoSimulacao.acertos0} zero acertos (${resultadoSimulacao.percentualZero}%) em ${resultadoSimulacao.totalConcursos} testes | Média ${resultadoSimulacao.mediaAcertos}`
      };
      setLogs(prev => [log, ...prev].slice(0, 100));
    }

    setSalvoMsg('Simulação e pesos salvos no IndexedDB.');
    setTimeout(() => setSalvoMsg(''), 3000);
  };

  const testarCombinacoesPesos = () => {
    const combinacoes = [
      { nome: 'Equilibrada Atual', pesos: pesosLocal },
      { nome: 'Foco Frequência', pesos: { freqWeight: 0.5, atrasoWeight: 0.2, repWeight: 0.15, quadWeight: 0.15 } },
      { nome: 'Foco Repetição + Freq', pesos: { freqWeight: 0.35, atrasoWeight: 0.15, repWeight: 0.35, quadWeight: 0.15 } },
      { nome: 'Foco Quadrantes 10x10', pesos: { freqWeight: 0.25, atrasoWeight: 0.2, repWeight: 0.2, quadWeight: 0.35 } }
    ];

    if (workerRef.current) {
      const reqId = ++compRequestIdRef.current;
      setComparandoPesos(true);
      const payload: WalkForwardWorkerRequest = {
        requestId: reqId,
        tipo: 'comparar_pesos',
        concursos: concursosOficiais,
        estrategia: 'hibrida',
        janela: janelaSimulacao,
        combinacoes
      };
      workerRef.current.postMessage(payload);
    } else {
      const res = compararPesosForaDaAmostra(concursosOficiais, combinacoes, janelaSimulacao);
      setComparacaoPesos(res);
    }
  };

  const maxHeatmapVal = useMemo(() => {
    let m = 1;
    statsDezenas.forEach(s => {
      const v =
        metricaHeatmap === 'frequencia'
          ? s.frequenciaTotal
          : metricaHeatmap === 'atraso'
            ? s.atrasoAtual
            : s.repeticoes10;
      if (v > m) m = v;
    });
    return m;
  }, [statsDezenas, metricaHeatmap]);

  const dataUltimaSimulacaoFmt = useMemo(() => {
    try {
      return new Date(resultadoSimulacao.dataExecucao).toLocaleString('pt-BR');
    } catch {
      return resultadoSimulacao.dataExecucao;
    }
  }, [resultadoSimulacao.dataExecucao]);

  return (
    <div className="space-y-8 pb-12">
      {/* Cabeçalho analítico */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-950 via-[#150e28] to-[#0a0a12] p-6 sm:p-10 border border-purple-700/30 shadow-xl text-white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-purple-300">
              ZERO PONTOS PRO · Motor Matemático &amp; Validação Out-of-Sample
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Análise Estatística &amp; Simulação Walk-Forward
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 pt-1">
              <span>Estratégia: <strong className="text-white">{estrategiaSelecionada}</strong></span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Concursos oficiais analisados: <strong className="text-white">{concursosOficiais.length}</strong></span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Última simulação: {dataUltimaSimulacaoFmt}</span>
              {processandoWorker && (
                <span className="inline-flex items-center gap-1.5 ml-2 text-purple-300 font-semibold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Processando Walk-Forward...
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-slate-950/70 p-4 rounded-2xl border border-purple-900/40 shrink-0">
            <div>
              <span className="text-[11px] text-purple-300 block font-semibold">Hipergeométrica (0 pts)</span>
              <span className="text-base sm:text-lg font-extrabold text-white tabular-nums">{probInfo.fracaoStr}</span>
              <span className="text-[11px] text-slate-400 block font-mono tabular-nums">{probInfo.percentualStr}</span>
            </div>
            <div className="border-l border-purple-900/40 pl-4">
              <span className="text-[11px] text-emerald-300 block font-semibold">Referência Aleatória</span>
              <span className="text-base sm:text-lg font-extrabold text-emerald-300 tabular-nums">10,00 acertos</span>
              <span className="text-[11px] text-slate-400 block">média esperada em 50 dez.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Aviso quando não há histórico oficial suficiente */}
      {concursosOficiais.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{MENSAGEM_SEM_HISTORICO_OFICIAL}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Apenas concursos confirmados com status Oficial alimentam as estatísticas e simulações. Importe o histórico para liberar o motor Walk-Forward.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('historico')}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold whitespace-nowrap shrink-0"
          >
            Importar Histórico
          </button>
        </div>
      ) : concursosOficiais.length < MIN_CONCURSOS_VALIDACAO ? (
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 border border-amber-500/40 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            <div className="text-xs">
              <strong className="text-slate-900 dark:text-white block">{MENSAGEM_AGUARDANDO_VALIDACAO}</strong>
              <span className="text-slate-600 dark:text-slate-400">
                Existem {concursosOficiais.length} concursos oficiais. São necessários ao menos {MIN_CONCURSOS_VALIDACAO} concursos oficiais para validação Walk-Forward fora da amostra.
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {/* Sub-navegação */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-purple-900/40">
        {[
          { id: 'painel', label: 'Painel & Probabilidades', icon: BarChart3 },
          { id: 'mapa', label: 'Mapa de Calor 10x10', icon: Grid },
          { id: 'comparador', label: 'Comparador Real', icon: Trophy },
          { id: 'simulador', label: 'Simulador Walk-Forward', icon: Play },
          { id: 'ranking', label: 'Ranking Real', icon: Award }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = subSecao === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubSecao(tab.id as typeof subSecao)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-purple-900/30'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUB-ABA 1: PAINEL GLOBAL E PROBABILIDADE HIPERGEOMÉTRICA */}
      {subSecao === 'painel' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-purple-900/30">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Resumo Walk-Forward ({estrategiaSelecionada})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Desempenho calculado cronologicamente sem dados futuros.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('jogar')}
                  className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-all"
                >
                  <span>Jogar Agora</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {resultadoSimulacao.aguardandoDados ? (
                <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-purple-900/30 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {concursosOficiais.length === 0 ? MENSAGEM_SEM_HISTORICO_OFICIAL : MENSAGEM_AGUARDANDO_VALIDACAO}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nenhum percentual fictício é exibido sem validação histórica real.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                  <div className="p-6 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-500/30 text-center">
                    <span className="text-xs font-semibold text-purple-700 dark:text-purple-300">Taxa Real de 0 Acertos</span>
                    <div className="text-4xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                      {resultadoSimulacao.percentualZero}%
                    </div>
                    <span className="text-xs text-slate-600 dark:text-slate-400 mt-1 block tabular-nums">
                      {resultadoSimulacao.acertos0} de {resultadoSimulacao.totalConcursos} concursos testados
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Média de Acertos:</span>
                      <span className="font-bold text-slate-900 dark:text-white font-mono tabular-nums">{resultadoSimulacao.mediaAcertos}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Melhor Resultado:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">{resultadoSimulacao.melhorResultado} acertos</span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>1 Acerto / 2 Acertos / 3+:</span>
                      <span className="font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                        {resultadoSimulacao.acertos1} / {resultadoSimulacao.acertos2} / {resultadoSimulacao.acertos3 + resultadoSimulacao.acertos4Mais}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Estabilidade Fora da Amostra:</span>
                      <span className="font-bold text-purple-600 dark:text-purple-300 font-mono tabular-nums">{resultadoSimulacao.estabilidadeForaAmostra}%</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Distribuição Global Real 10x10 */}
              {concursosOficiais.length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-purple-900/30 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400 block">Pares / Ímpares</span>
                    <span className="font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                      {distribuicaoGlobal.paresMedia} / {distribuicaoGlobal.imparesMedia}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400 block">00–49 / 50–99</span>
                    <span className="font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                      {distribuicaoGlobal.baixas00a49Media} / {distribuicaoGlobal.altas50a99Media}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400 block">Moldura / Miolo</span>
                    <span className="font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                      {distribuicaoGlobal.molduraMedia} / {distribuicaoGlobal.mioloMedia}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400 block">Repetição Consecutiva</span>
                    <span className="font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                      {distribuicaoGlobal.repeticoesConsecutivasMedia} dez./concurso
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Probabilidades Teóricas (Hipergeométrica BigInt) */}
            <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-4">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-purple-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Probabilidades Teóricas (BigInt)
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                P(X=k) = C(50,k) × C(50,20-k) / C(100,20). Desempenho histórico não altera a probabilidade teórica futura.
              </p>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 dark:divide-purple-900/30 text-xs">
                {tabelaProbabilidades
                  .filter(f => f.acertos === 0 || (f.acertos >= 6 && f.acertos <= 14) || f.acertos >= 15)
                  .map(faixa => (
                    <div key={faixa.acertos} className="py-2 flex items-center justify-between">
                      <span className={`font-semibold tabular-nums ${faixa.acertos === 0 || faixa.acertos === 20 ? 'text-purple-600 dark:text-purple-300' : 'text-slate-700 dark:text-slate-300'}`}>
                        {faixa.acertos} {faixa.acertos === 1 ? 'acerto' : 'acertos'}
                      </span>
                      <div className="text-right font-mono tabular-nums">
                        <span className="block text-slate-900 dark:text-white font-semibold">{faixa.fracaoStr}</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">{faixa.percentualStr}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA 2: MAPA DE CALOR 10x10 */}
      {subSecao === 'mapa' && (
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-purple-900/30">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Mapa de Calor &amp; Matriz 10x10 (00 a 99)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Distribuição real por linhas, colunas, quadrantes Q1–Q4 e moldura sobre {concursosOficiais.length} concursos oficiais.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {[
                { id: 'frequencia', label: 'Frequência' },
                { id: 'atraso', label: 'Atraso Atual' },
                { id: 'repeticoes10', label: 'Repetições (10)' }
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetricaHeatmap(m.id as typeof metricaHeatmap)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    metricaHeatmap === m.id
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {concursosOficiais.length === 0 ? (
            <div className="py-12 text-center text-sm font-bold text-amber-600 dark:text-amber-400">
              {MENSAGEM_SEM_HISTORICO_OFICIAL}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-10 gap-1.5 max-w-3xl mx-auto">
                {Array.from({ length: 100 }, (_, d) => {
                  const st = statsDezenas.get(d)!;
                  const val =
                    metricaHeatmap === 'frequencia'
                      ? st.frequenciaTotal
                      : metricaHeatmap === 'atraso'
                        ? st.atrasoAtual
                        : st.repeticoes10;
                  const ratio = maxHeatmapVal > 0 ? val / maxHeatmapVal : 0;
                  const bgClass =
                    ratio >= 0.75
                      ? 'bg-purple-600 text-white border-purple-400'
                      : ratio >= 0.5
                        ? 'bg-purple-600/60 text-white border-purple-500/50'
                        : ratio >= 0.25
                          ? 'bg-purple-600/25 text-slate-900 dark:text-purple-100 border-purple-500/30'
                          : 'bg-slate-100 dark:bg-slate-950/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800';

                  return (
                    <div
                      key={d}
                      title={`Dezena ${String(d).padStart(2, '0')} | Q${st.quadrante + 1} | Freq: ${st.frequenciaTotal} (${st.frequenciaPercentual}%) | Atraso: ${st.atrasoAtual} | Int. Médio: ${st.semOcorrencia ? 'Sem ocorrência' : st.intervaloMedio} | Rep(10): ${st.repeticoes10}`}
                      className={`p-1.5 sm:p-2 rounded-lg border text-center transition-colors ${bgClass}`}
                    >
                      <span className="block text-xs sm:text-sm font-extrabold tabular-nums">
                        {String(d).padStart(2, '0')}
                      </span>
                      <span className="block text-[10px] opacity-85 font-mono tabular-nums">{val}</span>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-200 dark:border-purple-900/30 text-xs">
                {distribuicaoGlobal.quadrantesMedia.map((media, qIdx) => (
                  <div key={qIdx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-purple-900/30">
                    <span className="text-slate-500 dark:text-slate-400 block">Quadrante Q{qIdx + 1} (25 dez.)</span>
                    <span className="text-base font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                      {media} dez./concurso
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* SUB-ABA 3: COMPARADOR DE ESTRATÉGIAS */}
      {subSecao === 'comparador' && (
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Comparador de Estratégias Walk-Forward</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Métricas reais calculadas fora da amostra e comparadas à referência aleatória (10,00 acertos médios).
              </p>
            </div>
            <select
              value={janelaSimulacao}
              onChange={(e) => setJanelaSimulacao(Number(e.target.value))}
              className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
            >
              <option value={100}>Últimos 100</option>
              <option value={200}>Últimos 200</option>
              <option value={500}>Últimos 500</option>
              <option value={0}>Histórico Completo</option>
            </select>
          </div>

          {!ranking[0]?.validacaoDisponivel ? (
            <div className="p-10 text-center rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-purple-900/30 text-sm font-bold text-amber-600 dark:text-amber-400">
              {MENSAGEM_AGUARDANDO_VALIDACAO}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-purple-900/50 text-slate-500 dark:text-purple-300">
                    <th className="py-3 px-3">Estratégia</th>
                    <th className="py-3 px-3 text-right">Testes</th>
                    <th className="py-3 px-3 text-right">0 pts</th>
                    <th className="py-3 px-3 text-right">1 pt</th>
                    <th className="py-3 px-3 text-right">2 pts</th>
                    <th className="py-3 px-3 text-right">3 pts</th>
                    <th className="py-3 px-3 text-right">4+ pts</th>
                    <th className="py-3 px-3 text-right">Média</th>
                    <th className="py-3 px-3 text-right">% Zero</th>
                    <th className="py-3 px-3 text-right">vs Aleatório</th>
                    <th className="py-3 px-3 text-right">Estab. OOS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-purple-900/30">
                  {ranking.map(est => (
                    <tr key={est.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">{est.nome}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{est.concursosTestados}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">{est.acertos0Count}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{est.acertos1Count}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{est.acertos2Count}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{est.acertos3Count}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{est.acertos4MaisCount}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">{est.mediaAcertos}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-purple-600 dark:text-purple-300">{est.taxaZeroAcertos}%</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {est.comparacaoAleatoria >= 0 ? `+${est.comparacaoAleatoria}%` : `${est.comparacaoAleatoria}%`}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{est.estabilidadeForaAmostra}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-ABA 4: SIMULADOR WALK-FORWARD & PESOS */}
      {subSecao === 'simulador' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-purple-900/30">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Simulador Walk-Forward Cronológico
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Separação estrita entre Treinamento inicial, Validação e Teste fora da amostra (sem dados futuros).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={estrategiaSelecionada}
                  onChange={(e) => setEstrategiaSelecionada(e.target.value as ZeroPontosStrategyId)}
                  className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  {ranking.map(est => (
                    <option key={est.id} value={est.id}>{est.nome}</option>
                  ))}
                </select>
                <select
                  value={janelaSimulacao}
                  onChange={(e) => setJanelaSimulacao(Number(e.target.value))}
                  className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value={100}>Últimos 100</option>
                  <option value={200}>Últimos 200</option>
                  <option value={500}>Últimos 500</option>
                  <option value={0}>Histórico Completo</option>
                </select>
                <button
                  type="button"
                  onClick={salvarPesosERegistrarSimulacao}
                  className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar Simulação</span>
                </button>
              </div>
            </div>

            {salvoMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>{salvoMsg}</span>
              </div>
            )}

            {/* Pesos configuráveis para Estratégia Híbrida */}
            {estrategiaSelecionada === 'hibrida' && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-purple-900/30 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Sliders className="w-4 h-4 text-purple-500" />
                    <span>Pesos Configuráveis da Estratégia Híbrida (Testáveis Out-of-Sample)</span>
                  </div>
                  <button
                    type="button"
                    onClick={testarCombinacoesPesos}
                    disabled={concursosOficiais.length < MIN_CONCURSOS_VALIDACAO || comparandoPesos}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg text-xs font-semibold"
                  >
                    {comparandoPesos && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{comparandoPesos ? 'Comparando...' : 'Comparar Combinações Fora da Amostra'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  {[
                    { key: 'freqWeight', label: 'Frequência' },
                    { key: 'atrasoWeight', label: 'Ausência/Atraso' },
                    { key: 'repWeight', label: 'Repetição' },
                    { key: 'quadWeight', label: 'Quadrantes 10x10' }
                  ].map(item => (
                    <div key={item.key}>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                        <span className="font-mono font-bold tabular-nums">
                          {pesosLocal[item.key as keyof PesosHibridos].toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={pesosLocal[item.key as keyof PesosHibridos]}
                        onChange={(e) =>
                          setPesosLocal(prev => ({ ...prev, [item.key]: Number(e.target.value) }))
                        }
                        className="w-full accent-purple-600"
                      />
                    </div>
                  ))}
                </div>

                {comparacaoPesos && comparacaoPesos.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 dark:border-purple-900/30 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    {comparacaoPesos.map(cp => (
                      <div key={cp.nome} className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-purple-900/30">
                        <span className="font-bold text-slate-900 dark:text-white block">{cp.nome}</span>
                        <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums block mt-1">
                          Média Teste: {cp.mediaTeste} · 0 pts: {cp.taxaZeroTeste}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {resultadoSimulacao.aguardandoDados ? (
              <div className="p-10 text-center rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-purple-900/30 text-sm font-bold text-amber-600 dark:text-amber-400">
                {MENSAGEM_AGUARDANDO_VALIDACAO}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-purple-900/30">
                    <span className="text-slate-500 dark:text-slate-400 font-semibold block">1. Treinamento Inicial</span>
                    <span className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1 block">
                      {resultadoSimulacao.treinamentoCount} concursos
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 mt-1 block">Base inicial estritamente anterior aos testes</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-500/30">
                    <span className="text-purple-700 dark:text-purple-300 font-semibold block">2. Validação</span>
                    <span className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1 block">
                      {resultadoSimulacao.subPeriodos?.validacao.mediaAcertos ?? 0} acertos/jogo
                    </span>
                    <span className="text-slate-600 dark:text-slate-400 mt-1 block tabular-nums">
                      {resultadoSimulacao.validacaoCount} concursos · {resultadoSimulacao.subPeriodos?.validacao.acertos0 ?? 0} zero pts ({resultadoSimulacao.subPeriodos?.validacao.taxaZero ?? 0}%)
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30">
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold block">3. Teste Fora da Amostra</span>
                    <span className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1 block">
                      {resultadoSimulacao.subPeriodos?.teste.mediaAcertos ?? 0} acertos/jogo
                    </span>
                    <span className="text-slate-600 dark:text-slate-400 mt-1 block tabular-nums">
                      {resultadoSimulacao.testeForaAmostraCount} concursos · Estabilidade {resultadoSimulacao.estabilidadeForaAmostra}%
                    </span>
                  </div>
                </div>

                {/* Gráfico de evolução de acertos por concurso */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Evolução de Acertos (Validação vs Teste Fora da Amostra)</span>
                    <span className="font-mono tabular-nums">Ref. Aleatória: 10,00 acertos</span>
                  </div>
                  <div className="h-32 flex items-end gap-0.5 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-purple-900/30 overflow-x-auto">
                    {resultadoSimulacao.historicoEvolucao.slice(-120).map((item) => {
                      const heightPct = Math.max(8, (item.acertos / 20) * 100);
                      const barColor =
                        item.acertos === 0
                          ? 'bg-emerald-500'
                          : item.fase === 'teste'
                            ? 'bg-purple-500'
                            : 'bg-indigo-400';
                      return (
                        <div
                          key={item.concurso}
                          title={`Concurso #${item.concurso} (${item.fase}): ${item.acertos} acertos`}
                          style={{ height: `${heightPct}%` }}
                          className={`flex-1 min-w-[3px] rounded-t ${barColor}`}
                        />
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* SUB-ABA 5: RANKING REAL */}
      {subSecao === 'ranking' && (
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-purple-500" />
              <span>Ranking Real das Estratégias</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Classificação calculada exclusivamente sobre concursos oficiais validados via Walk-Forward. Desempenho passado não garante resultados futuros.
            </p>
          </div>

          {!ranking[0]?.validacaoDisponivel ? (
            <div className="p-10 text-center rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-purple-900/30 text-sm font-bold text-amber-600 dark:text-amber-400">
              {MENSAGEM_AGUARDANDO_VALIDACAO}
            </div>
          ) : (
            <div className="space-y-3">
              {ranking.map((est, idx) => (
                <div
                  key={est.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-purple-900/30"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-xs shrink-0 tabular-nums">
                      #{idx + 1}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{est.nome}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{est.descricao}</p>
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 font-mono tabular-nums">
                        {est.concursosTestados} testes · 0 pts: {est.acertos0Count} · Média: {est.mediaAcertos} · Estab. OOS: {est.estabilidadeForaAmostra}%
                      </div>
                    </div>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-xl font-black text-purple-700 dark:text-purple-300 font-mono tabular-nums">
                      {est.taxaZeroAcertos}%
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      vs Aleatório (10,00): {est.comparacaoAleatoria >= 0 ? `+${est.comparacaoAleatoria}%` : `${est.comparacaoAleatoria}%`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
