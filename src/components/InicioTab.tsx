import React from 'react';
import { Concurso } from '../types';
import { Sparkles, Trophy, CheckSquare, Target, ArrowRight, ShieldCheck, TrendingUp, Dice5 } from 'lucide-react';

interface InicioTabProps {
  concursos: Concurso[];
  setActiveTab: (tab: string) => void;
}

export function InicioTab({ concursos, setActiveTab }: InicioTabProps) {
  const ultimoConcurso = concursos[concursos.length - 1] || {
    numero: 2750,
    data: '2026-12-12',
    dezenas: [3, 12, 18, 25, 31, 38, 42, 49, 53, 58, 62, 67, 71, 75, 80, 84, 88, 92, 95, 99],
    premio20: 2450000
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 p-8 sm:p-12 border border-purple-700/30 shadow-2xl">
        <div className="absolute -right-10 -bottom-10 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -top-20 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-pink-400" />
            <span>Módulo Zero Pontos Pro Atualizado</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Busque Exatamente <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-300">0 Acertos</span> na Lotomania
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Ferramenta estatística avançada com validação Walk-Forward, eliminador inteligente de 50 dezenas, simulação histórica rigorosa sem vazamento de dados e ranking de estratégias.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              onClick={() => setActiveTab('zero-pontos')}
              className="flex items-center gap-3 px-6 py-3.5 bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-purple-600/40 hover:scale-105 transition-all text-sm"
            >
              <Trophy className="w-5 h-5 text-yellow-300" />
              <span>Acessar Zero Pontos Pro</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('volante')}
              className="flex items-center gap-2 px-6 py-3.5 bg-slate-800/80 hover:bg-slate-700 text-white font-semibold rounded-xl border border-purple-500/30 transition-all text-sm"
            >
              <Target className="w-4 h-4 text-purple-400" />
              <span>Montar Volante</span>
            </button>
          </div>
        </div>
      </div>

      {/* Latest Draw Showcase */}
      <div className="bg-slate-900/90 rounded-2xl p-6 border border-purple-900/40 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-purple-900/30">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-purple-400 uppercase tracking-wider">
              <span>Último Concurso Oficial</span>
              <span>·</span>
              <span>{ultimoConcurso.data}</span>
            </div>
            <h2 className="text-2xl font-bold text-white mt-1">Concurso #{ultimoConcurso.numero}</h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('conferidor')}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 rounded-xl border border-purple-500/30 text-xs font-semibold transition-all"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Conferir Meus Jogos</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-3 py-6">
          {ultimoConcurso.dezenas.map((dez) => (
            <div
              key={dez}
              className="aspect-square rounded-xl bg-gradient-to-br from-purple-950 to-indigo-950 border border-purple-500/30 flex flex-col items-center justify-center text-white font-bold shadow-md hover:scale-105 transition-transform"
            >
              <span className="text-base sm:text-lg text-purple-200 tabular-nums">
                {String(dez).padStart(2, '0')}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Access Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div 
          onClick={() => setActiveTab('zero-pontos')}
          className="bg-gradient-to-br from-slate-900 to-purple-950/80 p-6 rounded-2xl border border-purple-800/40 shadow-xl hover:border-purple-500/60 transition-all cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-300 mb-4 group-hover:scale-110 transition-transform">
            <Trophy className="w-6 h-6 text-yellow-400" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Zero Pontos Pro</h3>
          <p className="text-slate-400 text-xs leading-relaxed mb-4">
            Estratégias avançadas, simulador Walk-Forward, eliminador de 50 dezenas e ranking estatístico completo.
          </p>
          <span className="text-purple-400 text-xs font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
            Explorar Módulo <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>

        <div 
          onClick={() => setActiveTab('volante')}
          className="bg-gradient-to-br from-slate-900 to-indigo-950/80 p-6 rounded-2xl border border-indigo-800/40 shadow-xl hover:border-indigo-500/60 transition-all cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 mb-4 group-hover:scale-110 transition-transform">
            <Target className="w-6 h-6 text-indigo-400" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Volante Inteligente</h3>
          <p className="text-slate-400 text-xs leading-relaxed mb-4">
            Monte suas apostas de 50 dezenas com recursos de fechamento, palpites automáticos e envio direto.
          </p>
          <span className="text-indigo-400 text-xs font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
            Montar Aposta <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>

        <div 
          onClick={() => setActiveTab('conferidor')}
          className="bg-gradient-to-br from-slate-900 to-pink-950/80 p-6 rounded-2xl border border-pink-800/40 shadow-xl hover:border-pink-500/60 transition-all cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-xl bg-pink-600/20 border border-pink-500/40 flex items-center justify-center text-pink-300 mb-4 group-hover:scale-110 transition-transform">
            <CheckSquare className="w-6 h-6 text-pink-400" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Conferidor Automático</h3>
          <p className="text-slate-400 text-xs leading-relaxed mb-4">
            Verifique seus jogos salvos contra os resultados oficiais da Lotomania em tempo real.
          </p>
          <span className="text-pink-400 text-xs font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
            Conferir Agora <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </div>
  );
}
