import React, { useMemo, useState } from 'react';
import { Concurso, ConcursoStatus } from '../types';
import {
  gerarModeloImportacaoCSV,
  gerarModeloImportacaoExcel,
  ImportacaoPreviewResultado,
  MENSAGEM_SEM_HISTORICO_OFICIAL,
  obterConcursosOficiais,
  ordenarConcursosCronologicamente,
  parseConcursosCSV,
  parseConcursosExcel,
  parseConcursosJSON,
  validarConcurso
} from '../utils/lotomaniaData';
import {
  buscarConcursoCaixaIndividual,
  mesclarConcursosCaixa,
  SyncCaixaResultado,
  SyncStatusUI
} from '../utils/caixaSync';
import {
  History,
  Search,
  Calendar,
  Upload,
  PlusCircle,
  CheckCircle,
  AlertTriangle,
  FileText,
  Trash2,
  X,
  ShieldCheck,
  Download,
  RefreshCw,
  Loader2,
  CloudDownload
} from 'lucide-react';

interface HistoricoTabProps {
  concursos: Concurso[];
  setConcursos: React.Dispatch<React.SetStateAction<Concurso[]>>;
  onHistoricoAtualizado?: () => void;
  syncStatus?: SyncStatusUI;
  onSincronizarCaixa?: (opcoes?: {
    completo?: boolean;
    ultimos?: number;
    forcar?: boolean;
  }) => Promise<SyncCaixaResultado | null>;
}

export function HistoricoTab({
  concursos,
  setConcursos,
  onHistoricoAtualizado,
  syncStatus,
  onSincronizarCaixa
}: HistoricoTabProps) {
  const [numeroBuscaCaixa, setNumeroBuscaCaixa] = useState<string>('');
  const [buscandoIndividual, setBuscandoIndividual] = useState<boolean>(false);
  const [busca, setBusca] = useState<string>('');
  const [filtroStatus, setFiltroStatus] = useState<'todos' | ConcursoStatus>('todos');
  const [ordem, setOrdem] = useState<'desc' | 'asc'>('desc');
  const [modoManual, setModoManual] = useState<boolean>(false);
  const [novoNumero, setNovoNumero] = useState<number>(() => {
    const maxNum = concursos.reduce((m, c) => Math.max(m, c.numero), 0);
    return maxNum > 0 ? maxNum + 1 : 1;
  });
  const [novaData, setNovaData] = useState<string>(new Date().toISOString().split('T')[0]);
  const [novasDezenasStr, setNovasDezenasStr] = useState<string>('');
  const [statusManual, setStatusManual] = useState<ConcursoStatus>('manual');
  const [mensagem, setMensagem] = useState<{ texto: string; tipo: 'sucesso' | 'erro' } | null>(null);

  // Pré-visualização de importação antes de gravar
  const [previewImportacao, setPreviewImportacao] = useState<ImportacaoPreviewResultado | null>(null);
  const [marcarImportadosComoOficiais, setMarcarImportadosComoOficiais] = useState<boolean>(false);

  const concursosOficiais = useMemo(() => obterConcursosOficiais(concursos), [concursos]);

  const concursosFiltrados = useMemo(() => {
    const filtrados = concursos.filter(c => {
      const matchBusca = c.numero.toString().includes(busca.trim()) || c.data.includes(busca.trim());
      const matchStatus = filtroStatus === 'todos' ? true : c.status === filtroStatus;
      return matchBusca && matchStatus;
    });
    const ordenados = ordenarConcursosCronologicamente(filtrados);
    return ordem === 'desc' ? ordenados.reverse() : ordenados;
  }, [concursos, busca, filtroStatus, ordem]);

  const cadastrarManual = (e: React.FormEvent) => {
    e.preventDefault();
    const dezenas = novasDezenasStr
      .split(/[\s,;|\-]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .map(s => Number(s))
      .filter(n => !Number.isNaN(n));

    if (concursos.some(c => c.numero === Number(novoNumero))) {
      setMensagem({ texto: `Concurso #${novoNumero} já existe no histórico.`, tipo: 'erro' });
      return;
    }

    const novoConcurso: Partial<Concurso> = {
      numero: Number(novoNumero),
      data: novaData,
      dezenas: [...dezenas].sort((a, b) => a - b),
      status: statusManual,
      atualizadoEm: new Date().toISOString()
    };

    const validacao = validarConcurso(novoConcurso);
    if (!validacao.valido) {
      setMensagem({ texto: validacao.erros.join(' '), tipo: 'erro' });
      return;
    }

    setConcursos(prev => ordenarConcursosCronologicamente([...prev, novoConcurso as Concurso]));
    onHistoricoAtualizado?.();
    setMensagem({ texto: `Concurso #${novoNumero} cadastrado com sucesso.`, tipo: 'sucesso' });
    setModoManual(false);
    setNovasDezenasStr('');
    setNovoNumero(Number(novoNumero) + 1);
  };

  const lidarArquivoImportacao = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const nome = file.name.toLowerCase();

    if (nome.endsWith('.xlsx') || nome.endsWith('.xls')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const buffer = ev.target?.result as ArrayBuffer;
        const preview = parseConcursosExcel(buffer, concursos);
        setPreviewImportacao(preview);
      };
      reader.readAsArrayBuffer(file);
    } else if (nome.endsWith('.csv') || nome.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const texto = (ev.target?.result as string) || '';
        const preview = parseConcursosCSV(texto, concursos);
        setPreviewImportacao(preview);
      };
      reader.readAsText(file, 'utf-8');
    } else if (nome.endsWith('.json')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const texto = (ev.target?.result as string) || '';
        const preview = parseConcursosJSON(texto, concursos);
        setPreviewImportacao(preview);
      };
      reader.readAsText(file, 'utf-8');
    } else {
      setMensagem({
        texto: 'Formato não suportado. Utilize arquivos .csv, .xlsx, .xls ou .json.',
        tipo: 'erro'
      });
    }

    e.target.value = '';
  };

  const confirmarImportacao = () => {
    if (!previewImportacao) return;
    const validos = previewImportacao.validos
      .map(item => item.concurso!)
      .filter(Boolean)
      .map(c => ({
        ...c,
        status: (marcarImportadosComoOficiais ? 'oficial' : 'importado_pendente') as ConcursoStatus
      }));

    if (validos.length === 0) {
      setMensagem({ texto: 'Nenhum concurso válido disponível para importação.', tipo: 'erro' });
      setPreviewImportacao(null);
      return;
    }

    setConcursos(prev => {
      const mapa = new Map<number, Concurso>(prev.map(c => [c.numero, c]));
      for (const c of validos) {
        if (!mapa.has(c.numero)) {
          mapa.set(c.numero, c);
        }
      }
      return ordenarConcursosCronologicamente(Array.from(mapa.values()));
    });

    onHistoricoAtualizado?.();
    setMensagem({
      texto: `${validos.length} concurso(s) importado(s) como "${marcarImportadosComoOficiais ? 'Oficial confirmado' : 'Importado aguardando validação'}".`,
      tipo: 'sucesso'
    });
    setPreviewImportacao(null);
    setMarcarImportadosComoOficiais(false);
  };

  const confirmarComoOficial = (numero: number) => {
    const alvo = concursos.find(c => c.numero === numero);
    if (!alvo || !validarConcurso(alvo).valido) {
      setMensagem({ texto: `Concurso #${numero} possui dados inválidos e não pode ser oficializado.`, tipo: 'erro' });
      return;
    }
    setConcursos(prev =>
      prev.map(c =>
        c.numero === numero
          ? { ...c, status: 'oficial', atualizadoEm: new Date().toISOString() }
          : c
      )
    );
    onHistoricoAtualizado?.();
  };

  const excluirConcurso = (numero: number) => {
    setConcursos(prev => prev.filter(c => c.numero !== numero));
  };

  const statusBadge = (status?: ConcursoStatus) => {
    switch (status) {
      case 'oficial':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle className="w-3.5 h-3.5" /> Oficial confirmado
          </span>
        );
      case 'importado_pendente':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5" /> Importado aguardando validação
          </span>
        );
      case 'manual':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <FileText className="w-3.5 h-3.5" /> Manual
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
            <AlertTriangle className="w-3.5 h-3.5" /> Inválido
          </span>
        );
    }
  };

  const baixarModeloCSV = () => {
    const csv = `\uFEFF${gerarModeloImportacaoCSV()}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo_importacao_lotomania_caixa.csv';
    a.click();
    URL.revokeObjectURL(url);
    setMensagem({ texto: 'Modelo CSV baixado. Preencha e importe usando o botão acima.', tipo: 'sucesso' });
  };

  const baixarModeloExcel = () => {
    const buffer = gerarModeloImportacaoExcel();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo_importacao_lotomania_caixa.xlsx';
    a.click();
    URL.revokeObjectURL(url);
    setMensagem({ texto: 'Planilha modelo Excel (.xlsx) baixada no formato oficial Loterias Caixa.', tipo: 'sucesso' });
  };

  const sincronizarCaixaManual = async (completo: boolean) => {
    if (!onSincronizarCaixa) return;
    const res = await onSincronizarCaixa({ completo, forcar: true });
    if (res) {
      setMensagem({ texto: res.mensagem, tipo: 'sucesso' });
    }
  };

  const buscarIndividualCaixa = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = numeroBuscaCaixa.trim() ? Number(numeroBuscaCaixa.trim()) : undefined;
    if (numeroBuscaCaixa.trim() && (!Number.isInteger(num) || (num ?? 0) <= 0)) {
      setMensagem({ texto: 'Informe um número de concurso válido para buscar na Caixa.', tipo: 'erro' });
      return;
    }

    setBuscandoIndividual(true);
    try {
      const { concurso, fonte } = await buscarConcursoCaixaIndividual(num);
      const mesclado = mesclarConcursosCaixa(concursos, [concurso]);
      setConcursos(mesclado.concursos);
      onHistoricoAtualizado?.();
      setNumeroBuscaCaixa('');
      setMensagem({
        texto: `Concurso oficial #${concurso.numero} (${concurso.data}) baixado via ${fonte}.`,
        tipo: 'sucesso'
      });
    } catch (err) {
      setMensagem({
        texto: `Não foi possível baixar o concurso da Caixa: ${err instanceof Error ? err.message : 'erro desconhecido'}.`,
        tipo: 'erro'
      });
    } finally {
      setBuscandoIndividual(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="w-7 h-7 text-purple-500" />
            <span>Histórico &amp; Importação de Concursos</span>
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-1">
            Download automático dos resultados oficiais da Lotomania (Caixa) ou importação via planilhas (.xlsx/.csv) e JSON com validação rigorosa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSincronizarCaixa && (
            <button
              type="button"
              onClick={() => void sincronizarCaixaManual(concursos.length === 0)}
              disabled={syncStatus?.estado === 'sincronizando'}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-all shadow"
            >
              {syncStatus?.estado === 'sincronizando' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{syncStatus?.estado === 'sincronizando' ? 'Sincronizando...' : 'Sincronizar Caixa'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={baixarModeloCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-300 dark:border-purple-900/40 text-xs font-semibold transition-all"
          >
            <Download className="w-3.5 h-3.5 text-purple-500" />
            <span>Modelo CSV</span>
          </button>
          <button
            type="button"
            onClick={baixarModeloExcel}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-300 dark:border-purple-900/40 text-xs font-semibold transition-all"
          >
            <Download className="w-3.5 h-3.5 text-emerald-500" />
            <span>Modelo Excel</span>
          </button>
          <label className="flex items-center gap-2 px-4 py-2 bg-purple-600/15 hover:bg-purple-600/25 text-purple-700 dark:text-purple-200 rounded-xl border border-purple-500/30 text-xs font-semibold cursor-pointer transition-all">
            <Upload className="w-4 h-4" />
            <span>Importar CSV / Excel / JSON</span>
            <input
              type="file"
              accept=".csv,.txt,.json,.xlsx,.xls"
              onChange={lidarArquivoImportacao}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => setModoManual(!modoManual)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-all shadow"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Cadastrar Manual</span>
          </button>
        </div>
      </div>

      {/* Painel de Sincronização Oficial Caixa */}
      {onSincronizarCaixa && (
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-4 sm:p-5 border border-emerald-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-300 shrink-0">
              <CloudDownload className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-0.5">
              <strong className="text-sm text-slate-900 dark:text-white block">
                Download Automático Oficial — Loterias Caixa (Lotomania)
              </strong>
              <p className="text-slate-600 dark:text-slate-400">
                {syncStatus?.estado === 'sincronizando'
                  ? 'Baixando concursos oficiais atualizados e salvando no IndexedDB...'
                  : syncStatus?.mensagem ||
                    'Clique para baixar novos concursos ou o histórico oficial completo diretamente para o banco local.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <form onSubmit={buscarIndividualCaixa} className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                placeholder="Nº concurso (vazio=último)"
                value={numeroBuscaCaixa}
                onChange={(e) => setNumeroBuscaCaixa(e.target.value)}
                className="w-40 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-mono"
              />
              <button
                type="submit"
                disabled={buscandoIndividual}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl border border-slate-300 dark:border-purple-900/40 text-xs font-semibold"
              >
                {buscandoIndividual ? 'Buscando...' : 'Baixar Concurso'}
              </button>
            </form>
            <button
              type="button"
              onClick={() => void sincronizarCaixaManual(true)}
              disabled={syncStatus?.estado === 'sincronizando'}
              className="px-3.5 py-1.5 bg-purple-600/15 hover:bg-purple-600/25 disabled:opacity-50 text-purple-700 dark:text-purple-200 rounded-xl border border-purple-500/30 text-xs font-semibold"
            >
              Baixar Histórico Completo
            </button>
          </div>
        </div>
      )}

      {concursosOficiais.length === 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-xs flex items-center gap-3 text-amber-800 dark:text-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <strong className="block">{MENSAGEM_SEM_HISTORICO_OFICIAL}</strong>
            <span>Importe resultados reais ou confirme registros validados como Oficiais para habilitar os indicadores estatísticos.</span>
          </div>
        </div>
      )}

      {mensagem && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between gap-2 ${
            mensagem.tipo === 'sucesso'
              ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-500/15 border border-red-500/40 text-red-800 dark:text-red-200'
          }`}
        >
          <span>{mensagem.texto}</span>
          <button type="button" onClick={() => setMensagem(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Pré-visualização antes de confirmar a importação */}
      {previewImportacao && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-purple-500/50 shadow-lg space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-purple-900/40">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Pré-visualização de Importação ({previewImportacao.formato.toUpperCase()})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total lido: {previewImportacao.totalLido} registro(s). Registros inválidos, incompletos ou duplicados não serão importados.
              </p>
            </div>
            <button type="button" onClick={() => setPreviewImportacao(null)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <span className="text-slate-500 dark:text-slate-400 block">Válidos</span>
              <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {previewImportacao.validos.length}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
              <span className="text-slate-500 dark:text-slate-400 block">Duplicados</span>
              <span className="text-xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                {previewImportacao.duplicados.length}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/30">
              <span className="text-slate-500 dark:text-slate-400 block">Incompletos</span>
              <span className="text-xl font-extrabold text-orange-600 dark:text-orange-400 tabular-nums">
                {previewImportacao.incompletos.length}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30">
              <span className="text-slate-500 dark:text-slate-400 block">Inválidos</span>
              <span className="text-xl font-extrabold text-red-600 dark:text-red-400 tabular-nums">
                {previewImportacao.invalidos.length}
              </span>
            </div>
          </div>

          {(previewImportacao.invalidos.length > 0 || previewImportacao.incompletos.length > 0) && (
            <div className="max-h-36 overflow-y-auto rounded-xl bg-red-500/5 border border-red-500/20 p-3 text-xs space-y-1 text-red-700 dark:text-red-300">
              {[...previewImportacao.incompletos, ...previewImportacao.invalidos].slice(0, 15).map((item, i) => (
                <div key={i}>
                  Linha {item.linha} (#{item.numeroRaw || '?'}): {item.erros.join(' ')}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-200 dark:border-purple-900/30">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={marcarImportadosComoOficiais}
                onChange={(e) => setMarcarImportadosComoOficiais(e.target.checked)}
                className="accent-purple-600"
              />
              <span>Confirmar estes resultados válidos como <strong>Oficial confirmado</strong> (fonte oficial verificada)</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewImportacao(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarImportacao}
                disabled={previewImportacao.validos.length === 0}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold"
              >
                Confirmar Importação ({previewImportacao.validos.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Formulário de Cadastro Manual */}
      {modoManual && (
        <form
          onSubmit={cadastrarManual}
          className="bg-white dark:bg-slate-900/95 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 shadow-sm space-y-4"
        >
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Cadastrar Concurso Manualmente</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1">Número do Concurso</label>
              <input
                type="number"
                value={novoNumero}
                onChange={(e) => setNovoNumero(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2 text-slate-900 dark:text-white text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1">Data</label>
              <input
                type="date"
                value={novaData}
                onChange={(e) => setNovaData(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2 text-slate-900 dark:text-white text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1">Status</label>
              <select
                value={statusManual}
                onChange={(e) => setStatusManual(e.target.value as ConcursoStatus)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2 text-slate-900 dark:text-white text-xs"
              >
                <option value="manual">Manual</option>
                <option value="oficial">Oficial confirmado</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1">
              20 Dezenas (00 a 99, separadas por espaço ou vírgula)
            </label>
            <textarea
              value={novasDezenasStr}
              onChange={(e) => setNovasDezenasStr(e.target.value)}
              placeholder="Ex: 03, 12, 18, 25, 31, 38, 42, 49, 53, 58, 62, 67, 71, 75, 80, 84, 88, 92, 95, 99"
              rows={2}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl p-3 text-slate-900 dark:text-white text-xs font-mono"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModoManual(false)}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs"
            >
              Salvar Concurso
            </button>
          </div>
        </form>
      )}

      {/* Filtros e Busca */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-purple-500" />
            <input
              type="text"
              placeholder="Consultar número ou data..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-purple-500/30 rounded-xl pl-9 pr-3 py-2 text-slate-900 dark:text-white text-xs"
            />
          </div>
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value as 'todos' | ConcursoStatus)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="todos">Todos os status</option>
            <option value="oficial">Oficial confirmado</option>
            <option value="importado_pendente">Aguardando validação</option>
            <option value="manual">Manual</option>
            <option value="invalido">Inválido</option>
          </select>
          <select
            value={ordem}
            onChange={(e) => setOrdem(e.target.value as 'asc' | 'desc')}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="desc">Mais recentes primeiro</option>
            <option value="asc">Ordem cronológica crescente</option>
          </select>
        </div>

        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {concursosFiltrados.length} de {concursos.length} concurso(s)
        </span>
      </div>

      {/* Lista de Concursos */}
      {concursosFiltrados.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-10 border border-slate-200 dark:border-purple-900/40 text-center space-y-2">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {concursos.length === 0 ? MENSAGEM_SEM_HISTORICO_OFICIAL : 'Nenhum concurso corresponde aos filtros.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Importe um arquivo CSV, Excel ou JSON ou cadastre concursos manualmente acima.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {concursosFiltrados.slice(0, 100).map((concurso) => (
            <div
              key={concurso.numero}
              className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 border border-slate-200 dark:border-purple-900/40 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-purple-900/30">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                    Concurso #{concurso.numero}
                  </h3>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-purple-500" /> {concurso.data}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  {statusBadge(concurso.status)}
                </div>

                <div className="flex items-center gap-2">
                  {concurso.status !== 'oficial' && (
                    <button
                      type="button"
                      onClick={() => confirmarComoOficial(concurso.numero)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-semibold"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Confirmar Oficial</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => excluirConcurso(concurso.numero)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10"
                    title="Excluir concurso"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {concurso.dezenas.map((dez) => (
                  <div
                    key={dez}
                    className="py-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-500/20 text-center text-purple-900 dark:text-purple-200 font-bold text-xs sm:text-sm tabular-nums"
                  >
                    {String(dez).padStart(2, '0')}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
