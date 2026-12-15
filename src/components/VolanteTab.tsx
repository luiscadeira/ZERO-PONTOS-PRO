import React, { useState } from 'react';
import { JogoLotomania } from '../types';
import { Target, RotateCcw, Sparkles, Bookmark, Check, AlertTriangle } from 'lucide-react';

interface VolanteTabProps {
  volanteAtual: number[];
  setVolanteAtual: React.Dispatch<React.SetStateAction<number[]>>;
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
  setActiveTab: (tab: string) => void;
}

export function VolanteTab({ volanteAtual, setVolanteAtual, setJogosSalvos, setActiveTab }: VolanteTabProps) {
  const [nomeJogo, setNomeJogo] = useState<string>('Meu Jogo Volante');
  const [mensagem, setMensagem] = useState<{ texto: string; tipo: 'sucesso' | 'aviso' } | null>(null);

  const toggleDezena = (dez: number) => {
    if (volanteAtual.includes(dez)) {
      setVolanteAtual(prev => prev.filter(d => d !== dez));
    } else {
      if (volanteAtual.length >= 50) {
        setMensagem({ texto: 'A Lotomania exige exatamente 50 dezenas por aposta.', tipo: 'aviso' });
        setTimeout(() => setMensagem(null), 3000);
        return;
      }
      setVolanteAtual(prev => [...prev, dez].sort((a, b) => a - b));
    }
  };

  const limparVolante = () => {
    setVolanteAtual([]);
  };

  const selecionarAutomatico = () => {
    const todos: number[] = Array.from({ length: 100 }, (_, i) => i);
    for (let i = todos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [todos[i], todos[j]] = [todos[j], todos[i]];
    }
    const selecionados = todos.slice(0, 50).sort((a, b) => a - b);
    setVolanteAtual(selecionados);
  };

  const salvarJogo = () => {
    if (volanteAtual.length !== 50) {
      setMensagem({ texto: 'Para salvar na Lotomania, o volante precisa ter exatamente 50 dezenas.', tipo: 'aviso' });
      setTimeout(() => setMensagem(null), 3000);
      return;
    }

    const volanteSet = new Set(volanteAtual);
    const complementares = Array.from({ length: 100 }, (_, i) => i).filter(d => !volanteSet.has(d));

    const novoJogo: JogoLotomania = {
      id: Date.now().toString(),
      nome: nomeJogo.trim() || 'Volante Personalizado',
      dezenas: [...volanteAtual],
      complementares,
      dataCriacao: new Date().toISOString().split('T')[0],
      estrategiaOrigem: 'Volante Manual'
    };

    setJogosSalvos(prev => [novoJogo, ...prev]);
    setMensagem({ texto: 'Jogo salvo com sucesso no IndexedDB! Confira na aba Meus Jogos.', tipo: 'sucesso' });
    setTimeout(() => setMensagem(null), 4000);
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="w-7 h-7 text-purple-500" />
            <span>Volante Lotomania</span>
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-1">
            Selecione exatamente 50 dezenas na matriz 00 a 99 ou utilize a marcação aleatória.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={limparVolante}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl border border-slate-300 dark:border-purple-500/30 text-xs font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Limpar</span>
          </button>
          <button
            type="button"
            onClick={selecionarAutomatico}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600/15 hover:bg-purple-600/25 text-purple-700 dark:text-purple-300 rounded-xl border border-purple-500/30 text-xs font-semibold"
          >
            <Sparkles className="w-4 h-4" />
            <span>Surpresinha (50)</span>
          </button>
        </div>
      </div>

      {mensagem && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center justify-between gap-2 ${
            mensagem.tipo === 'sucesso'
              ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
              : 'bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {mensagem.tipo === 'sucesso' ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {mensagem.texto}
          </span>
          {mensagem.tipo === 'sucesso' && (
            <button type="button" onClick={() => setActiveTab('meus-jogos')} className="underline font-bold">
              Ir para Meus Jogos
            </button>
          )}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-purple-900/30">
          <div>
            <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">Dezenas Selecionadas</span>
            <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">
              {volanteAtual.length} <span className="text-sm font-normal text-slate-500 dark:text-slate-400">/ 50</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <input
              type="text"
              value={nomeJogo}
              onChange={(e) => setNomeJogo(e.target.value)}
              placeholder="Nome do Jogo..."
              className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2 text-slate-900 dark:text-white text-xs"
            />
            <button
              type="button"
              onClick={salvarJogo}
              disabled={volanteAtual.length !== 50}
              className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                volanteAtual.length === 50
                  ? 'bg-purple-600 hover:bg-purple-500 text-white shadow'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>Salvar Jogo</span>
            </button>
          </div>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
            {Array.from({ length: 100 }, (_, i) => i).map((dez) => {
              const selecionada = volanteAtual.includes(dez);
              return (
                <button
                  key={dez}
                  type="button"
                  onClick={() => toggleDezena(dez)}
                  className={`h-9 sm:h-11 rounded-lg border flex items-center justify-center font-bold text-xs sm:text-sm transition-all tabular-nums ${
                    selecionada
                      ? 'bg-purple-600 border-purple-400 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-purple-900/40 text-slate-700 dark:text-slate-300 hover:border-purple-500/50'
                  }`}
                >
                  {String(dez).padStart(2, '0')}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
