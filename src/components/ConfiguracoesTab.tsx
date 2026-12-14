import React from 'react';
import { Settings, RefreshCw, Trash2, ShieldCheck, Database } from 'lucide-react';

export function ConfiguracoesTab() {
  const limparDadosLocais = () => {
    if (window.confirm('Tem certeza que deseja limpar todos os dados salvos no navegador?')) {
      localStorage.clear();
      window.location.reload();
    }
  };

  return (
    <div className="space-y-8 pb-12 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-7 h-7 text-purple-400" />
          <span>Configurações do Sistema</span>
        </h2>
        <p className="text-slate-400 text-xs sm:text-sm mt-1">
          Gerenciamento de armazenamento local, banco de dados e preferências do usuário.
        </p>
      </div>

      <div className="bg-slate-900/95 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
        <div className="flex items-center justify-between pb-6 border-b border-purple-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-300">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Base de Dados Histórica</h3>
              <p className="text-xs text-slate-400">500 concursos oficiais carregados com validação Walk-Forward.</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
            Ativo & Sincronizado
          </span>
        </div>

        <div className="flex items-center justify-between pb-6 border-b border-purple-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-300">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Limpar Dados Locais</h3>
              <p className="text-xs text-slate-400">Remove todos os jogos salvos e histórico local do navegador.</p>
            </div>
          </div>
          <button
            onClick={limparDadosLocais}
            className="px-4 py-2.5 bg-red-600/20 hover:bg-red-600/30 text-red-300 rounded-xl border border-red-500/40 text-xs font-semibold transition-all"
          >
            Limpar Dados
          </button>
        </div>

        <div className="flex items-center gap-3 p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 text-xs text-slate-300">
          <ShieldCheck className="w-5 h-5 text-purple-400 shrink-0" />
          <span>Lotomania - Zero Pontos Pro opera em conformidade com as regras oficiais de sorteio (00 a 99, 20 dezenas sorteadas, 50 dezenas por aposta).</span>
        </div>
      </div>
    </div>
  );
}
