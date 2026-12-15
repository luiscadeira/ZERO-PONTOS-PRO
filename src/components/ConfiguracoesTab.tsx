import React, { useState } from 'react';
import {
  Concurso,
  ConfiguracoesSistema,
  ExecucaoLog,
  JogoLotomania,
  ResultadoSimulacaoSalvo
} from '../types';
import { exportarConcursosCSV } from '../utils/lotomaniaData';
import type { SyncStatusUI } from '../utils/caixaSync';
import {
  CONFIGURACOES_PADRAO,
  exportarBackupJSON,
  importarBackupJSON,
  limparDadosSeletivo
} from '../utils/storage';
import {
  Settings,
  Download,
  Upload,
  Trash2,
  ShieldCheck,
  Check,
  FileSpreadsheet,
  AlertTriangle,
  History,
  RefreshCw,
  Loader2
} from 'lucide-react';

interface ConfiguracoesTabProps {
  concursos: Concurso[];
  jogosSalvos: JogoLotomania[];
  logs: ExecucaoLog[];
  simulacoes: ResultadoSimulacaoSalvo[];
  configuracoes: ConfiguracoesSistema;
  setConcursos: React.Dispatch<React.SetStateAction<Concurso[]>>;
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
  setLogs: React.Dispatch<React.SetStateAction<ExecucaoLog[]>>;
  setSimulacoes: React.Dispatch<React.SetStateAction<ResultadoSimulacaoSalvo[]>>;
  setConfiguracoes: React.Dispatch<React.SetStateAction<ConfiguracoesSistema>>;
  setActiveTab: (tab: string) => void;
  syncStatus?: SyncStatusUI;
  onSincronizarCaixa?: () => void;
}

export function ConfiguracoesTab({
  concursos,
  jogosSalvos,
  logs,
  simulacoes,
  configuracoes,
  setConcursos,
  setJogosSalvos,
  setLogs,
  setSimulacoes,
  setConfiguracoes,
  setActiveTab,
  syncStatus,
  onSincronizarCaixa
}: ConfiguracoesTabProps) {
  const [mensagem, setMensagem] = useState<{ texto: string; tipo: 'sucesso' | 'erro' } | null>(null);
  const [opcoesLimpeza, setOpcoesLimpeza] = useState({
    concursos: false,
    jogos: false,
    logs: true,
    simulacoes: true,
    preferencias: false
  });
  const [confirmandoLimpeza, setConfirmandoLimpeza] = useState<boolean>(false);

  const exportarBackup = () => {
    const jsonStr = exportarBackupJSON(concursos, jogosSalvos, logs, simulacoes, configuracoes);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zero_pontos_pro_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMensagem({ texto: 'Backup JSON completo exportado com sucesso.', tipo: 'sucesso' });
  };

  const exportarCSV = () => {
    if (concursos.length === 0) {
      setMensagem({ texto: 'Não há concursos cadastrados para exportar em CSV.', tipo: 'erro' });
      return;
    }
    const csvStr = exportarConcursosCSV(concursos);
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zero_pontos_pro_concursos_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMensagem({ texto: `${concursos.length} concurso(s) exportado(s) para CSV.`, tipo: 'sucesso' });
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
        if (res.logs) setLogs(res.logs);
        if (res.simulacoes) setSimulacoes(res.simulacoes);
        if (res.configuracoes) setConfiguracoes(res.configuracoes);
        setMensagem({ texto: res.message, tipo: 'sucesso' });
      } else {
        setMensagem({ texto: res.message, tipo: 'erro' });
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const executarLimpezaSeletiva = async () => {
    await limparDadosSeletivo(opcoesLimpeza);
    if (opcoesLimpeza.concursos) setConcursos([]);
    if (opcoesLimpeza.jogos) setJogosSalvos([]);
    if (opcoesLimpeza.logs) setLogs([]);
    if (opcoesLimpeza.simulacoes) setSimulacoes([]);
    if (opcoesLimpeza.preferencias) setConfiguracoes(CONFIGURACOES_PADRAO);

    setConfirmandoLimpeza(false);
    setMensagem({
      texto: 'Limpeza seletiva concluída apenas para as categorias selecionadas do ZERO PONTOS PRO.',
      tipo: 'sucesso'
    });
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-7 h-7 text-purple-500" />
          <span>Configurações, Backup &amp; Armazenamento</span>
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-1">
          Armazenamento independente via IndexedDB, exportação CSV, backup/restauração JSON e limpeza seletiva segura.
        </p>
      </div>

      {mensagem && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between gap-2 ${
            mensagem.tipo === 'sucesso'
              ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-500/15 border border-red-500/40 text-red-800 dark:text-red-200'
          }`}
        >
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4" />
            {mensagem.texto}
          </span>
          <button type="button" onClick={() => setMensagem(null)}>✕</button>
        </div>
      )}

      {/* Sincronização Automática Oficial Caixa */}
      <div className="bg-white dark:bg-slate-900/95 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-300 shrink-0">
            <RefreshCw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Sincronização Automática Loterias Caixa
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Baixa novos concursos oficiais da Lotomania automaticamente ao abrir o aplicativo.
            </p>
            <label className="inline-flex items-center gap-2 mt-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={configuracoes.sincronizacaoAutomatica !== false}
                onChange={(e) =>
                  setConfiguracoes((prev) => ({
                    ...prev,
                    sincronizacaoAutomatica: e.target.checked
                  }))
                }
                className="accent-emerald-600"
              />
              <span>Atualizar base oficial da Caixa automaticamente ao iniciar</span>
            </label>
          </div>
        </div>
        {onSincronizarCaixa && (
          <button
            type="button"
            onClick={onSincronizarCaixa}
            disabled={syncStatus?.estado === 'sincronizando'}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-xl text-xs font-bold shrink-0"
          >
            {syncStatus?.estado === 'sincronizando' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>{syncStatus?.estado === 'sincronizando' ? 'Sincronizando...' : 'Sincronizar Agora'}</span>
          </button>
        )}
      </div>

      {/* Ações de Backup e Exportação */}
      <div className="bg-white dark:bg-slate-900/95 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-purple-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/15 border border-purple-500/30 flex items-center justify-center text-purple-600 dark:text-purple-300">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Backup Completo JSON</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Exporta concursos ({concursos.length}), jogos ({jogosSalvos.length}), logs ({logs.length}), simulações ({simulacoes.length}) e pesos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={exportarBackup}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold shrink-0"
          >
            Exportar Backup JSON
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-purple-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Restaurar Backup JSON</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Valida rigorosamente concursos e jogos antes de restaurar no IndexedDB.
              </p>
            </div>
          </div>
          <label className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold cursor-pointer shrink-0 text-center">
            <span>Restaurar JSON</span>
            <input type="file" accept=".json" onChange={importarBackup} className="hidden" />
          </label>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-purple-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-300">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Exportar Histórico CSV &amp; Importar</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Baixe o histórico cadastrado em CSV ou acesse o importador CSV/Excel/JSON.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={exportarCSV}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold"
            >
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('historico')}
              className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl border border-slate-300 dark:border-purple-500/30 text-xs font-semibold"
            >
              Importar Histórico
            </button>
          </div>
        </div>

        {/* Limpeza Seletiva Segura */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600/15 border border-red-500/30 flex items-center justify-center text-red-600 dark:text-red-300">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Limpeza Seletiva de Dados</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Escolha exatamente quais dados deste aplicativo remover (dados de outras aplicações permanecem intactos).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {[
              { key: 'logs', label: `Logs de Execução (${logs.length})` },
              { key: 'simulacoes', label: `Simulações Salvas (${simulacoes.length})` },
              { key: 'concursos', label: `Concursos (${concursos.length})` },
              { key: 'jogos', label: `Jogos Salvos (${jogosSalvos.length})` },
              { key: 'preferencias', label: 'Preferências e Pesos' }
            ].map(item => (
              <label
                key={item.key}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-purple-900/30 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={opcoesLimpeza[item.key as keyof typeof opcoesLimpeza]}
                  onChange={(e) =>
                    setOpcoesLimpeza(prev => ({ ...prev, [item.key]: e.target.checked }))
                  }
                  className="accent-red-600"
                />
                <span className="text-slate-700 dark:text-slate-200">{item.label}</span>
              </label>
            ))}
          </div>

          {!confirmandoLimpeza ? (
            <button
              type="button"
              onClick={() => setConfirmandoLimpeza(true)}
              disabled={!Object.values(opcoesLimpeza).some(Boolean)}
              className="px-4 py-2 bg-red-600/15 hover:bg-red-600/25 disabled:opacity-40 text-red-700 dark:text-red-300 rounded-xl border border-red-500/40 text-xs font-semibold"
            >
              Limpar Itens Selecionados...
            </button>
          ) : (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 text-red-800 dark:text-red-200 font-semibold">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                Confirmar exclusão permanente dos itens selecionados?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmandoLimpeza(false)}
                  className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={executarLimpezaSeletiva}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold"
                >
                  Confirmar Exclusão
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Histórico de Execuções Persistido */}
      <div className="bg-white dark:bg-slate-900/95 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-purple-500" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Histórico de Execuções ({logs.length})
          </h3>
        </div>
        {logs.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Nenhuma execução registrada ainda. Gere jogos ou salve simulações Walk-Forward para registrar aqui.
          </p>
        ) : (
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-200 dark:divide-purple-900/30 text-xs">
            {logs.slice(0, 20).map(log => (
              <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">{log.estrategia}</span>
                  <span className="text-slate-500 dark:text-slate-400 ml-2 font-mono tabular-nums">
                    ({log.concursosUtilizados} concursos · janela {log.janelaEstatistica === 0 ? 'completa' : log.janelaEstatistica})
                  </span>
                  {log.resultadoSimulacao && (
                    <span className="block text-purple-700 dark:text-purple-300 mt-0.5">{log.resultadoSimulacao}</span>
                  )}
                </div>
                <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {new Date(log.dataHora).toLocaleString('pt-BR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 p-4 rounded-2xl bg-purple-600/10 border border-purple-500/30 text-xs text-slate-700 dark:text-slate-300">
        <ShieldCheck className="w-5 h-5 text-purple-500 shrink-0" />
        <span>
          ZERO PONTOS PRO opera de forma independente com IndexedDB próprio (concursos, jogos, simulações, logs e configurações) e validação estrita.
        </span>
      </div>
    </div>
  );
}
