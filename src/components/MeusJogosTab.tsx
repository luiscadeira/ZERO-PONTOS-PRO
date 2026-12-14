import React from 'react';
import { JogoLotomania } from '../types';
import { Bookmark, Trash2, ArrowRight, Download, Plus } from 'lucide-react';

interface MeusJogosTabProps {
  jogosSalvos: JogoLotomania[];
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
  setActiveTab: (tab: string) => void;
  setVolanteAtual: (dezenas: number[]) => void;
}

export function MeusJogosTab({ jogosSalvos, setJogosSalvos, setActiveTab, setVolanteAtual }: MeusJogosTabProps) {
  const excluirJogo = (id: string) => {
    setJogosSalvos(prev => prev.filter(j => j.id !== id));
  };

  const enviarParaVolante = (dezenas: number[]) => {
    setVolanteAtual(dezenas);
    setActiveTab('volante');
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Bookmark className="w-7 h-7 text-purple-400" />
            <span>Meus Jogos Salvos</span>
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Gerencie seus jogos gerados pelo Zero Pontos Pro ou montados manualmente no Volante.
          </p>
        </div>
        <button
          onClick={() => setActiveTab('volante')}
          className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl text-xs shadow-lg transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Criar Novo Jogo</span>
        </button>
      </div>

      {jogosSalvos.length === 0 ? (
        <div className="bg-slate-900/90 rounded-2xl p-12 border border-purple-900/40 text-center space-y-4">
          <Bookmark className="w-12 h-12 text-purple-500 mx-auto opacity-50" />
          <h3 className="text-lg font-bold text-white">Nenhum jogo salvo ainda</h3>
          <p className="text-slate-400 text-xs max-w-md mx-auto">
            Utilize o Gerador Inteligente no módulo Zero Pontos Pro ou monte sua aposta no Volante para salvar seus jogos aqui.
          </p>
          <button
            onClick={() => setActiveTab('zero-pontos')}
            className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-xl text-xs shadow-lg transition-all"
          >
            Ir para Zero Pontos Pro
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {jogosSalvos.map((jogo) => (
            <div
              key={jogo.id}
              className="bg-slate-900/90 rounded-2xl p-6 border border-purple-900/40 shadow-xl space-y-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-purple-900/30">
                  <div>
                    <h3 className="text-lg font-bold text-white">{jogo.nome}</h3>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                      <span>{jogo.dataCriacao}</span>
                      <span>·</span>
                      <span className="text-purple-300 font-semibold">{jogo.estrategiaOrigem || 'Manual'}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => excluirJogo(jogo.id)}
                    className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                    title="Excluir Jogo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-10 gap-1.5 py-4">
                  {jogo.dezenas.map((dez) => (
                    <div
                      key={dez}
                      className="aspect-square rounded-lg bg-purple-950/50 border border-purple-500/30 flex items-center justify-center text-xs font-bold text-purple-200 tabular-nums"
                    >
                      {String(dez).padStart(2, '0')}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-purple-900/30">
                <span className="text-xs text-slate-400 font-mono">{jogo.dezenas.length} dezenas</span>
                <button
                  onClick={() => enviarParaVolante(jogo.dezenas)}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 rounded-xl border border-purple-500/30 text-xs font-semibold transition-all"
                >
                  <span>Usar no Volante</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
