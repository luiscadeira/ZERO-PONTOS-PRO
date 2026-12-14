import React, { useState } from 'react';
import { Concurso } from '../types';
import { History, Search, Calendar, Trophy } from 'lucide-react';

interface HistoricoTabProps {
  concursos: Concurso[];
}

export function HistoricoTab({ concursos }: HistoricoTabProps) {
  const [busca, setBusca] = useState<string>('');

  const concursosFiltrados = concursos
    .filter(c => c.numero.toString().includes(busca) || c.data.includes(busca))
    .reverse();

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <History className="w-7 h-7 text-purple-400" />
            <span>Histórico Oficial de Concursos</span>
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Consulte todos os sorteios oficiais da Lotomania armazenados na base de dados.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-purple-400" />
          <input
            type="text"
            placeholder="Buscar por concurso ou data..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full bg-slate-900 border border-purple-500/30 rounded-xl pl-10 pr-4 py-2.5 text-white text-xs focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

      <div className="space-y-4">
        {concursosFiltrados.slice(0, 50).map((concurso) => (
          <div
            key={concurso.numero}
            className="bg-slate-900/90 rounded-2xl p-6 border border-purple-900/40 shadow-xl space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-purple-900/30">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-white">Concurso #{concurso.numero}</h3>
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Calendar className="w-3.5 h-3.5 text-purple-400" /> {concurso.data}
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs">
                {concurso.ganhadores0 !== undefined && (
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5" /> {concurso.ganhadores0} ganhador(es) de 0 pontos
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {concurso.dezenas.map((dez) => (
                <div
                  key={dez}
                  className="aspect-square rounded-xl bg-purple-950/40 border border-purple-500/20 flex flex-col items-center justify-center text-purple-200 font-bold text-xs sm:text-sm tabular-nums"
                >
                  {String(dez).padStart(2, '0')}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
