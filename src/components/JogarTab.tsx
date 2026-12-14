import React, { useState } from 'react';
import { Concurso, JogoLotomania, ZeroPontosStrategyId } from '../types';
import { gerarConjuntoZeroPontos, probabilidadeZeroAcertos } from '../utils/zeroPontosEngine';
import { Sparkles, Trophy, Bookmark, ArrowRight, PlayCircle, Check, RefreshCw } from 'lucide-react';

interface JogarTabProps {
  concursos: Concurso[];
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
  setVolanteAtual: (dezenas: number[]) => void;
  setActiveTab: (tab: string) => void;
}

export function JogarTab({ concursos, setJogosSalvos, setVolanteAtual, setActiveTab }: JogarTabProps) {
  const [estrategia, setEstrategia] = useState<ZeroPontosStrategyId>('hibrida');
  const [nomeJogo, setNomeJogo] = useState<string>('Zero Pontos Pro - Gerado IA');
  const [resultadoAtual, setResultadoAtual] = useState(() => gerarConjuntoZeroPontos(concursos, 'hibrida'));
  const [mensagemSucesso, setMensagemSucesso] = useState<string>('');

  const probInfo = probabilidadeZeroAcertos();

  const gerarNovoJogo = () => {
    const res = gerarConjuntoZeroPontos(concursos, estrategia);
    setResultadoAtual(res);
    setMensagemSucesso('Novo conjunto de 50 dezenas gerado com sucesso!');
    setTimeout(() => setMensagemSucesso(''), 3000);
  };

  const salvarJogo = () => {
    const novoJogo: JogoLotomania = {
      id: Date.now().toString(),
      nome: nomeJogo || 'Aposta Zero Pontos',
      dezenas: [...resultadoAtual.conjuntoA],
      complementares: [...resultadoAtual.conjuntoB],
      dataCriacao: new Date().toISOString().split('T')[0],
      estrategiaOrigem: `Estratégia: ${estrategia}`
    };
    setJogosSalvos(prev => [novoJogo, ...prev]);
    setMensagemSucesso('Jogo salvo com sucesso em Meus Jogos!');
    setTimeout(() => setMensagemSucesso(''), 3500);
  };

  const enviarAoVolante = () => {
    setVolanteAtual(resultadoAtual.conjuntoA);
    setActiveTab('volante');
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <PlayCircle className="w-7 h-7 text-purple-400" />
            <span>JOGAR – ZERO PONTOS</span>
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Selecione a estratégia estatística, gere 50 dezenas candidatas a não aparecer e salve seus palpites.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 rounded-xl bg-purple-950/60 border border-purple-500/30 text-purple-200 text-xs font-semibold">
            Prob. Teórica: {probInfo.fracaoStr}
          </span>
        </div>
      </div>

      {mensagemSucesso && (
        <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {/* Controles de Geração */}
      <div className="bg-slate-900/95 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-semibold text-purple-300 uppercase tracking-wider mb-2">
              Escolher Estratégia
            </label>
            <select
              value={estrategia}
              onChange={(e) => {
                const est = e.target.value as ZeroPontosStrategyId;
                setEstrategia(est);
                setResultadoAtual(gerarConjuntoZeroPontos(concursos, est));
              }}
              className="w-full bg-slate-800 border border-purple-500/30 rounded-xl px-4 py-3 text-white text-xs font-semibold focus:outline-none focus:border-purple-500"
            >
              <option value="hibrida">Híbrida Inteligente (Recomendada)</option>
              <option value="frequencia">Frequência Histórica</option>
              <option value="ausencia">Ausência e Atraso</option>
              <option value="repeticao">Repetição</option>
              <option value="distribuicao">Distribuição por Quadrantes</option>
              <option value="eliminacao">Eliminação Complementar</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-purple-300 uppercase tracking-wider mb-2">
              Nome do Jogo
            </label>
            <input
              type="text"
              value={nomeJogo}
              onChange={(e) => setNomeJogo(e.target.value)}
              className="w-full bg-slate-800 border border-purple-500/30 rounded-xl px-4 py-3 text-white text-xs focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="flex items-end gap-3">
            <button
              onClick={gerarNovoJogo}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              <span>GERAR JOGO</span>
            </button>
          </div>
        </div>

        {/* Botões de Ação */}
        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-purple-900/30">
          <button
            onClick={salvarJogo}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 rounded-xl border border-emerald-500/40 text-xs font-semibold transition-all"
          >
            <Bookmark className="w-4 h-4" />
            <span>SALVAR JOGO</span>
          </button>
          <button
            onClick={enviarAoVolante}
            className="flex items-center gap-2 px-5 py-2.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 rounded-xl border border-purple-500/30 text-xs font-semibold transition-all"
          >
            <Sparkles className="w-4 h-4 text-pink-400" />
            <span>ENVIAR AO VOLANTE</span>
          </button>
          <button
            onClick={() => setActiveTab('conferidor')}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-purple-500/30 text-xs font-semibold transition-all"
          >
            <span>CONFERIR</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Visualização no Volante de 00 a 99 */}
      <div className="bg-slate-900/95 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-purple-900/30">
          <div>
            <h3 className="text-lg font-bold text-white">Visualização das Dezenas (Conjunto A vs Conjunto B)</h3>
            <p className="text-xs text-slate-400">As 50 dezenas selecionadas aparecem em destaque roxo/rosa; as 50 complementares em cinza escuro.</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-purple-600" /> Conjunto A (50)</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-slate-800 border border-slate-700" /> Complementar (50)</span>
          </div>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
            {Array.from({ length: 100 }, (_, i) => i).map((dez) => {
              const noConjuntoA = resultadoAtual.conjuntoA.includes(dez);
              return (
                <div
                  key={dez}
                  className={`h-9 sm:h-12 rounded-md sm:rounded-lg border flex items-center justify-center font-bold text-xs sm:text-sm transition-all ${
                    noConjuntoA
                      ? 'bg-gradient-to-tr from-purple-600 to-pink-600 border-pink-400 text-white shadow-md shadow-purple-600/30'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500'
                  }`}
                >
                  <span className="tabular-nums">{String(dez).padStart(2, '0')}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
