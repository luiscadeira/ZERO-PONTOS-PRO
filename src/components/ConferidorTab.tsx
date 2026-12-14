import React, { useState } from 'react';
import { Concurso, JogoLotomania } from '../types';
import { CheckSquare, Search, Trophy, AlertCircle, Sparkles } from 'lucide-react';

interface ConferidorTabProps {
  concursos: Concurso[];
  jogosSalvos: JogoLotomania[];
}

export function ConferidorTab({ concursos, jogosSalvos }: ConferidorTabProps) {
  const [concursoSelecionadoId, setConcursoSelecionadoId] = useState<number>(concursos[concursos.length - 1]?.numero || 2750);
  const [jogoSelecionadoId, setJogoSelecionadoId] = useState<string>(jogosSalvos[0]?.id || '');

  const concursoAtual = concursos.find(c => c.numero === Number(concursoSelecionadoId)) || concursos[concursos.length - 1];
  const jogoAtual = jogosSalvos.find(j => j.id === jogoSelecionadoId) || jogosSalvos[0];

  // Calcula acertos
  const dezenasSorteadasSet = new Set(concursoAtual?.dezenas || []);
  const dezenasJogo = jogoAtual?.dezenas || [];
  const acertos = dezenasJogo.filter(d => dezenasSorteadasSet.has(d)).length;

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <CheckSquare className="w-7 h-7 text-purple-400" />
            <span>Conferidor de Jogos</span>
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Verifique o desempenho de suas apostas de 50 dezenas contra qualquer concurso oficial da Lotomania.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Seletores */}
        <div className="bg-slate-900/90 rounded-2xl p-6 border border-purple-900/40 shadow-xl space-y-6">
          <div>
            <label className="block text-xs font-semibold text-purple-300 uppercase tracking-wider mb-2">
              Selecione o Concurso
            </label>
            <select
              value={concursoSelecionadoId}
              onChange={(e) => setConcursoSelecionadoId(Number(e.target.value))}
              className="w-full bg-slate-800 border border-purple-500/30 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-purple-500"
            >
              {concursos.slice(-50).reverse().map(c => (
                <option key={c.numero} value={c.numero}>
                  Concurso #{c.numero} ({c.data})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-purple-300 uppercase tracking-wider mb-2">
              Selecione o Jogo (50 Dezenas)
            </label>
            {jogosSalvos.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-800/50 border border-purple-900/30 text-center text-slate-400 text-xs">
                Nenhum jogo salvo. Gere ou crie um jogo no módulo Zero Pontos ou Volante.
              </div>
            ) : (
              <select
                value={jogoSelecionadoId}
                onChange={(e) => setJogoSelecionadoId(e.target.value)}
                className="w-full bg-slate-800 border border-purple-500/30 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-purple-500"
              >
                {jogosSalvos.map(j => (
                  <option key={j.id} value={j.id}>
                    {j.nome} ({j.dezenas.length} dezenas)
                  </option>
                ))}
              </select>
            )}
          </div>

          {jogoAtual && (
            <div className="p-4 rounded-xl bg-purple-950/40 border border-purple-500/30 space-y-2">
              <span className="text-xs font-semibold text-purple-300">Estatísticas do Jogo</span>
              <div className="flex justify-between text-xs text-slate-300">
                <span>Criado em:</span>
                <span className="font-mono">{jogoAtual.dataCriacao}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-300">
                <span>Origem:</span>
                <span className="font-semibold text-purple-200">{jogoAtual.estrategiaOrigem || 'Manual'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Resultado da Conferência */}
        <div className="lg:col-span-2 bg-slate-900/90 rounded-2xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-6 border-b border-purple-900/30">
              <div>
                <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">Resultado da Conferência</span>
                <h3 className="text-xl font-bold text-white mt-1">
                  Concurso #{concursoAtual?.numero} vs {jogoAtual?.nome || 'Nenhum Jogo'}
                </h3>
              </div>
              <div className="text-right">
                <div className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 tabular-nums">
                  {acertos} <span className="text-sm font-normal text-slate-300">Acertos</span>
                </div>
                {acertos === 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold mt-1">
                    <Sparkles className="w-3 h-3" /> ZONA DE ZERO PONTOS!
                  </span>
                )}
              </div>
            </div>

            <div className="py-6 space-y-4">
              <h4 className="text-xs font-semibold text-purple-300 uppercase tracking-wider">
                Dezenas do Jogo (Destacadas as Sorteadas)
              </h4>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {dezenasJogo.map(dez => {
                  const sorteada = dezenasSorteadasSet.has(dez);
                  return (
                    <div
                      key={dez}
                      className={`aspect-square rounded-xl border flex flex-col items-center justify-center font-bold text-sm sm:text-base transition-all ${
                        sorteada
                          ? 'bg-pink-600/30 border-pink-500 text-pink-200 shadow-md shadow-pink-500/20'
                          : 'bg-purple-950/40 border-purple-900/50 text-slate-300'
                      }`}
                    >
                      <span className="tabular-nums">{String(dez).padStart(2, '0')}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-800/50 border border-purple-900/30 flex items-center gap-3 text-xs text-slate-300">
            <AlertCircle className="w-5 h-5 text-purple-400 shrink-0" />
            <span>Na Lotomania, acertar 0 dezenas paga um prêmio equivalente ao de 20 acertos. O módulo Zero Pontos Pro busca maximizar exatamente essa probabilidade.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
