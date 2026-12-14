import React, { useState } from 'react';
import { Concurso, JogoLotomania } from '../types';
import { exportarBackupJSON, importarBackupJSON } from '../utils/storage';
import { Settings, Download, Upload, Trash2, ShieldCheck, Database, Check } from 'lucide-react';

interface ConfiguracoesTabProps {
  concursos: Concurso[];
  jogosSalvos: JogoLotomania[];
  setConcursos: React.Dispatch<React.SetStateAction<Concurso[]>>;
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
}

export function ConfiguracoesTab({ concursos, jogosSalvos, setConcursos, setJogosSalvos }: ConfiguracoesTabProps) {
  const [mensagem, setMensagem] = useState<string>('');

  const exportarBackup = () => {
    const jsonStr = exportarBackupJSON(concursos, jogosSalvos, []);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zero_pontos_pro_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMensagem('Backup exportado com sucesso!');
    setTimeout(() => setMensagem(''), 3000);
  };

  const importarBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const res = importarBackupJSON(event.target?.result as string);
      if (res.success && res.concursos && res.jogos) {
        setConcursos(res.concursos);
        setJogosSalvos(res.jogos);
        setMensagem(res.message);
      } else {
        setMensagem(res.message);
      }
      setTimeout(() => setMensagem(''), 4000);
    };
    reader.readAsText(file);
  };

  const limparDados = () => {
    if (window.confirm('Tem certeza que deseja limpar todos os dados salvos?')) {
      localStorage.clear();
      window.location.reload();
    }
  };

  return (
    <div className="space-y-8 pb-12 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-7 h-7 text-purple-400" />
          <span>Configurações & Backup</span>
        </h2>
        <p className="text-slate-400 text-xs sm:text-sm mt-1">
          Gerenciamento de dados, exportação e restauração de backups em JSON.
        </p>
      </div>

      {mensagem && (
        <div className="p-4 rounded-2xl bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{mensagem}</span>
        </div>
      )}

      <div className="bg-slate-900/95 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
        <div className="flex items-center justify-between pb-6 border-b border-purple-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-300">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Exportar Backup JSON</h3>
              <p className="text-xs text-slate-400">Baixe um arquivo contendo todos os seus concursos e jogos salvos.</p>
            </div>
          </div>
          <button
            onClick={exportarBackup}
            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-all shadow"
          >
            Exportar Backup
          </button>
        </div>

        <div className="flex items-center justify-between pb-6 border-b border-purple-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Restaurar Backup JSON</h3>
              <p className="text-xs text-slate-400">Importe um arquivo de backup previamente salvo.</p>
            </div>
          </div>
          <label className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold cursor-pointer transition-all shadow">
            <span>Restaurar Backup</span>
            <input type="file" accept=".json" onChange={importarBackup} className="hidden" />
          </label>
        </div>

        <div className="flex items-center justify-between pb-6 border-b border-purple-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-300">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Limpar Dados Locais</h3>
              <p className="text-xs text-slate-400">Remove todos os dados e restaura o estado padrão.</p>
            </div>
          </div>
          <button
            onClick={limparDados}
            className="px-4 py-2.5 bg-red-600/20 hover:bg-red-600/30 text-red-300 rounded-xl border border-red-500/40 text-xs font-semibold transition-all"
          >
            Limpar Tudo
          </button>
        </div>

        <div className="flex items-center gap-3 p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 text-xs text-slate-300">
          <ShieldCheck className="w-5 h-5 text-purple-400 shrink-0" />
          <span>ZERO PONTOS PRO 2.0 opera com armazenamento persistente próprio e simulações Walk-Forward sem vazamento de dados.</span>
        </div>
      </div>
    </div>
  );
}
