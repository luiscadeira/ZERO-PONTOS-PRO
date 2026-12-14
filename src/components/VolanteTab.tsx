import React, { useState, useEffect } from 'react';
import { JogoLotomania } from '../types';
import { Target, RotateCcw, Sparkles, Bookmark, Check } from 'lucide-react';

interface VolanteTabProps {
  volanteAtual: number[];
  setVolanteAtual: React.Dispatch<React.SetStateAction<number[]>>;
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
  setActiveTab: (tab: string) => void;
}

export function VolanteTab({ volanteAtual, setVolanteAtual, setJogosSalvos, setActiveTab }: VolanteTabProps) {
  const [nomeJogo, setNomeJogo] = useState<string>('Meu Jogo Volante 1');
  const [mensagemSucesso, setMensagemSucesso] = useState<string>('');

  const toggleDezena = (dez: number) => {
    if (volanteAtual.includes(dez)) {
      setVolanteAtual(prev => prev.filter(d => d !== dez));
    } else {
      if (volanteAtual.length >= 50) {
        alert('A Lotomania exige exatamente 50 dezenas por aposta.');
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
    // Embaralha
    for (let i = todos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [todos[i], todos[j]] = [todos[j], todos[i]];
    }
    const selecionados = todos.slice(0, 50).sort((a, b) => a - b);
    setVolanteAtual(selecionados);
  };

  const salvarJogo = () => {
    if (volanteAtual.length !== 50) {
      alert('Para salvar na Lotomania, o volante precisa ter exatamente 50 dezenas.');
      return;
    }

    const volanteSet = new Set(volanteAtual);
    const complementares = Array.from({ length: 100 }, (_, i) => i).filter(d => !volanteSet.has(d));

    const novoJogo: JogoLotomania = {
      id: Date.now().toString(),
      nome: nomeJogo || 'Volante Personalizado',
      dezenas: [...volanteAtual],
      complementares,
      dataCriacao: new Date().toISOString().split('T')[0],
      estrategiaOrigem: 'Volante Manual / Automático'
    };

    setJogosSalvos(prev => [novoJogo, ...prev]);
    setMensagemSucesso('Jogo salvo com sucesso! Você pode conferi-lo na aba Meus Jogos.');
    setTimeout(() => setMensagemSucesso(''), 4000);
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Target className="w-7 h-7 text-purple-400" />
            <span>Volante Lotomania</span>
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Selecione exatamente 50 dezenas no volante de 00 a 99 ou utilize a seleção automática.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={limparVolante}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-purple-500/30 text-xs font-semibold transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Limpar</span>
          </button>
          <button
            onClick={selecionarAutomatico}
            className="flex items-center gap-2 px-4 py-2.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 rounded-xl border border-purple-500/30 text-xs font-semibold transition-all"
          >
            <Sparkles className="w-4 h-4 text-pink-400" />
            <span>Surpresinha (50 Dezenas)</span>
          </button>
        </div>
      </div>

      {mensagemSucesso && (
        <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      <div className="bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-purple-900/30">
          <div>
            <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">Contador de Dezenas</span>
            <div className="text-3xl font-extrabold text-white mt-1 tabular-nums">
              {volanteAtual.length} <span className="text-sm font-normal text-slate-400">/ 50 Dezenas</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={nomeJogo}
              onChange={(e) => setNomeJogo(e.target.value)}
              placeholder="Nome do Jogo..."
              className="bg-slate-800 border border-purple-500/30 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-purple-500"
            />
            <button
              onClick={salvarJogo}
              disabled={volanteAtual.length !== 50}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg ${
                volanteAtual.length === 50
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:scale-105'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>Salvar Jogo</span>
            </button>
          </div>
        </div>

        {/* Grade de 100 dezenas (00 a 99) - Compacta */}
        <div className="max-w-2xl mx-auto">
          <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
            {Array.from({ length: 100 }, (_, i) => i).map((dez) => {
              const selecionada = volanteAtual.includes(dez);
              return (
                <button
                  key={dez}
                  onClick={() => toggleDezena(dez)}
                  className={`h-9 sm:h-12 rounded-md sm:rounded-lg border flex items-center justify-center font-bold text-xs sm:text-sm transition-all transform active:scale-95 ${
                    selecionada
                      ? 'bg-gradient-to-tr from-purple-600 to-pink-600 border-pink-400 text-white shadow-md shadow-purple-600/30 scale-105'
                      : 'bg-slate-950/60 border-purple-900/40 text-slate-300 hover:border-purple-500/50 hover:bg-slate-800'
                  }`}
                >
                  <span className="tabular-nums">{String(dez).padStart(2, '0')}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
