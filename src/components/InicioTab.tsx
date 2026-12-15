import React, { useMemo } from 'react';
import { Concurso, ConfiguracoesSistema, JogoLotomania } from '../types';
import { MENSAGEM_SEM_HISTORICO_OFICIAL, obterConcursosOficiais } from '../utils/lotomaniaData';
import { MIN_CONCURSOS_VALIDACAO, probabilidadeZeroAcertos } from '../utils/zeroPontosEngine';
import type { SyncStatusUI } from '../utils/caixaSync';
import {
  Trophy,
  CheckSquare,
  Target,
  ArrowRight,
  Upload,
  AlertTriangle,
  Database,
  BarChart3,
  Bookmark,
  Calendar,
  RefreshCw,
  Loader2,
  CheckCircle2
} from 'lucide-react';

interface InicioTabProps {
  concursos: Concurso[];
  jogosSalvos: JogoLotomania[];
  configuracoes: ConfiguracoesSistema;
  setActiveTab: (tab: string) => void;
  syncStatus?: SyncStatusUI;
  onSincronizarCaixa?: () => void;
}

export function InicioTab({
  concursos,
  jogosSalvos,
  configuracoes,
  setActiveTab,
  syncStatus,
  onSincronizarCaixa
}: InicioTabProps) {
  const concursosOficiais = useMemo(() => obterConcursosOficiais(concursos), [concursos]);
  const concursosPendentes = useMemo(
    () => concursos.filter(c => c.status === 'importado_pendente').length,
    [concursos]
  );
  const concursosManuais = useMemo(
    () => concursos.filter(c => c.status === 'manual').length,
    [concursos]
  );

  const ultimoOficial = concursosOficiais.length > 0 ? concursosOficiais[concursosOficiais.length - 1] : null;
  const probInfo = useMemo(() => probabilidadeZeroAcertos(), []);

  const ultimaAtualizacao =
    configuracoes.ultimaAtualizacaoHistorico
      ? new Date(configuracoes.ultimaAtualizacaoHistorico).toLocaleDateString('pt-BR')
      : ultimoOficial
        ? ultimoOficial.data
        : 'Sem registros';

  const situacaoHistorico =
    concursosOficiais.length === 0
      ? MENSAGEM_SEM_HISTORICO_OFICIAL
      : concursosOficiais.length < MIN_CONCURSOS_VALIDACAO
        ? `Base parcial (${concursosOficiais.length}/${MIN_CONCURSOS_VALIDACAO} oficiais para validação)`
        : `Base validada (${concursosOficiais.length} oficiais)`;

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-950 via-[#16102b] to-[#0a0a12] p-8 sm:p-12 border border-purple-700/30 shadow-2xl text-white">
        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="text-xs font-semibold text-purple-300 tracking-wide">
            ZERO PONTOS PRO · Modalidade Lotomania
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight text-balance">
            Busque Exatamente <span className="text-purple-400">0 Acertos</span> com Rigor Estatístico
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
            Plataforma independente de análise estatística para Lotomania com validação Walk-Forward cronológica, otimização complementar de 50 dezenas e probabilidade hipergeométrica exata.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('jogar')}
              className="flex items-center gap-2.5 px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow-lg shadow-purple-700/30 transition-all text-sm"
            >
              <Trophy className="w-4 h-4" />
              <span>Jogar Zero Pontos</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('zero-pontos')}
              className="flex items-center gap-2 px-5 py-3 bg-slate-900/90 hover:bg-slate-800 text-white font-semibold rounded-xl border border-purple-500/30 transition-all text-sm"
            >
              <BarChart3 className="w-4 h-4 text-purple-400" />
              <span>Análise Pro</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('historico')}
              className="flex items-center gap-2 px-5 py-3 bg-slate-900/90 hover:bg-slate-800 text-white font-semibold rounded-xl border border-purple-500/30 transition-all text-sm"
            >
              <Upload className="w-4 h-4 text-purple-400" />
              <span>Importar Histórico</span>
            </button>
            {onSincronizarCaixa && (
              <button
                type="button"
                onClick={onSincronizarCaixa}
                disabled={syncStatus?.estado === 'sincronizando'}
                className="flex items-center gap-2 px-5 py-3 bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-60 text-emerald-200 font-semibold rounded-xl border border-emerald-400/40 transition-all text-sm"
              >
                {syncStatus?.estado === 'sincronizando' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-300" />
                ) : (
                  <RefreshCw className="w-4 h-4 text-emerald-300" />
                )}
                <span>
                  {syncStatus?.estado === 'sincronizando' ? 'Baixando Caixa...' : 'Atualizar Oficial Caixa'}
                </span>
              </button>
            )}
          </div>
          {syncStatus && syncStatus.estado !== 'ocioso' && syncStatus.mensagem && (
            <div
              className={`mt-2 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                syncStatus.estado === 'sincronizando'
                  ? 'bg-purple-500/15 border-purple-400/40 text-purple-200'
                  : syncStatus.estado === 'sucesso'
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                    : 'bg-red-500/15 border-red-400/40 text-red-200'
              }`}
            >
              {syncStatus.estado === 'sincronizando' && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
              {syncStatus.estado === 'sucesso' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              {syncStatus.estado === 'erro' && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
              <span>{syncStatus.mensagem}</span>
            </div>
          )}
        </div>
      </section>

      {/* Indicadores Reais da Base */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 border border-slate-200 dark:border-purple-900/40">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Concursos Oficiais</span>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
            {concursosOficiais.length}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block tabular-nums">
            {concursosPendentes} pendentes · {concursosManuais} manuais
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 border border-slate-200 dark:border-purple-900/40">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Situação do Histórico</span>
          <div className={`text-sm font-bold mt-2 ${concursosOficiais.length === 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {situacaoHistorico}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 border border-slate-200 dark:border-purple-900/40">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-purple-500" /> Última Atualização
          </span>
          <div className="text-lg font-bold text-slate-900 dark:text-white mt-1 font-mono tabular-nums">
            {ultimaAtualizacao}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">
            {jogosSalvos.length} jogo{jogosSalvos.length !== 1 ? 's' : ''} salvo{jogosSalvos.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 border border-slate-200 dark:border-purple-900/40">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Probabilidade Teórica (0 pts)</span>
          <div className="text-lg font-extrabold text-purple-700 dark:text-purple-300 mt-1 tabular-nums">
            {probInfo.fracaoStr}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block font-mono tabular-nums">
            {probInfo.percentualStr}
          </span>
        </div>
      </section>

      {/* Último Concurso Oficial (ou aviso real de ausência) */}
      {ultimoOficial ? (
        <section className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-purple-900/30">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-600 dark:text-purple-400">
                <span>Último Concurso Oficial Confirmado</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{ultimoOficial.data}</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                Concurso #{ultimoOficial.numero}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('conferidor')}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600/15 hover:bg-purple-600/25 text-purple-700 dark:text-purple-300 rounded-xl border border-purple-500/30 text-xs font-semibold transition-all self-start sm:self-auto"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Conferir Meus Jogos</span>
            </button>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-3 pt-6">
            {ultimoOficial.dezenas.map((dez) => (
              <div
                key={dez}
                className="aspect-square rounded-xl bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-500/30 flex items-center justify-center text-purple-900 dark:text-purple-100 font-bold text-base sm:text-lg tabular-nums"
              >
                {String(dez).padStart(2, '0')}
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="bg-white dark:bg-slate-900/90 rounded-2xl p-8 border border-amber-500/40 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {MENSAGEM_SEM_HISTORICO_OFICIAL}
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
            O aplicativo não utiliza concursos artificiais nem resultados simulados. Importe o histórico oficial da Lotomania via arquivo CSV, Excel (.xlsx/.xls) ou JSON, ou cadastre concursos na aba Histórico.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onSincronizarCaixa && (
              <button
                type="button"
                onClick={onSincronizarCaixa}
                disabled={syncStatus?.estado === 'sincronizando'}
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-all shadow-md"
              >
                {syncStatus?.estado === 'sincronizando' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span>
                  {syncStatus?.estado === 'sincronizando'
                    ? 'Baixando Histórico Oficial...'
                    : 'Baixar Jogos Oficiais da Caixa'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('historico')}
              className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-md"
            >
              <Database className="w-4 h-4" />
              <span>Ir para Histórico &amp; Importação</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('volante')}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl border border-slate-300 dark:border-purple-900/40 text-xs font-semibold transition-all"
            >
              <Target className="w-4 h-4 text-purple-500" />
              <span>Montar Aposta no Volante</span>
            </button>
          </div>
        </section>
      )}

      {/* Quick Access Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('zero-pontos')}
          className="text-left bg-white dark:bg-slate-900/90 p-6 rounded-2xl border border-slate-200 dark:border-purple-800/40 hover:border-purple-500/60 transition-all group"
        >
          <div className="w-11 h-11 rounded-xl bg-purple-600/15 border border-purple-500/30 flex items-center justify-center text-purple-600 dark:text-purple-300 mb-4">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">Análise &amp; Walk-Forward</h3>
          <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed mb-4">
            Mapa de calor 10x10, cálculo exato em BigInt, seis estratégias e simulação cronológica sem vazamento de dados.
          </p>
          <span className="text-purple-600 dark:text-purple-400 text-xs font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
            Abrir Análise Pro <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('volante')}
          className="text-left bg-white dark:bg-slate-900/90 p-6 rounded-2xl border border-slate-200 dark:border-purple-800/40 hover:border-indigo-500/60 transition-all group"
        >
          <div className="w-11 h-11 rounded-xl bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-300 mb-4">
            <Target className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">Volante Lotomania</h3>
          <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed mb-4">
            Marque manualmente suas 50 dezenas na matriz 00–99 ou receba seleções geradas diretamente do motor estatístico.
          </p>
          <span className="text-indigo-600 dark:text-indigo-400 text-xs font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
            Abrir Volante <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('meus-jogos')}
          className="text-left bg-white dark:bg-slate-900/90 p-6 rounded-2xl border border-slate-200 dark:border-purple-800/40 hover:border-purple-500/60 transition-all group"
        >
          <div className="w-11 h-11 rounded-xl bg-purple-600/15 border border-purple-500/30 flex items-center justify-center text-purple-600 dark:text-purple-300 mb-4">
            <Bookmark className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">Meus Jogos &amp; Conferidor</h3>
          <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed mb-4">
            Armazenamento persistente em IndexedDB, criação instantânea de aposta-espelho e histórico de conferências.
          </p>
          <span className="text-purple-600 dark:text-purple-400 text-xs font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
            Ver Meus Jogos <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </section>
    </div>
  );
}
