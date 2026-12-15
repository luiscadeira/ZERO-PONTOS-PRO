import React, { useMemo, useState } from 'react';
import { JogoLotomania } from '../types';
import {
  Bookmark,
  Trash2,
  ArrowRight,
  Plus,
  Copy,
  Check,
  Repeat,
  Pencil,
  CopyPlus,
  CheckSquare,
  Download
} from 'lucide-react';

interface MeusJogosTabProps {
  jogosSalvos: JogoLotomania[];
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
  setActiveTab: (tab: string) => void;
  setVolanteAtual: (dezenas: number[]) => void;
  onConferirJogo?: (jogoId: string) => void;
}

export function MeusJogosTab({
  jogosSalvos,
  setJogosSalvos,
  setActiveTab,
  setVolanteAtual,
  onConferirJogo
}: MeusJogosTabProps) {
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const [copiadoTodos, setCopiadoTodos] = useState<boolean>(false);
  const [separador, setSeparador] = useState<'espaco' | 'virgula'>('espaco');
  const [filtroEstrategia, setFiltroEstrategia] = useState<string>('todas');
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [novoNomeEdit, setNovoNomeEdit] = useState<string>('');
  const [mensagemSucesso, setMensagemSucesso] = useState<string>('');

  const estrategiasDisponiveis = useMemo(() => {
    const set = new Set<string>();
    for (const j of jogosSalvos) {
      set.add(j.estrategiaOrigem || 'Manual');
    }
    return Array.from(set).sort();
  }, [jogosSalvos]);

  const jogosFiltrados = useMemo(() => {
    if (filtroEstrategia === 'todas') return jogosSalvos;
    return jogosSalvos.filter(j => (j.estrategiaOrigem || 'Manual') === filtroEstrategia);
  }, [jogosSalvos, filtroEstrategia]);

  const excluirJogo = (id: string) => {
    setJogosSalvos(prev => prev.filter(j => j.id !== id));
  };

  const duplicarJogo = (jogo: JogoLotomania) => {
    const copia: JogoLotomania = {
      ...jogo,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nome: `${jogo.nome} (Cópia)`,
      dataCriacao: new Date().toISOString().split('T')[0],
      conferencias: []
    };
    setJogosSalvos(prev => [copia, ...prev]);
    setMensagemSucesso(`Jogo "${jogo.nome}" duplicado com sucesso.`);
    setTimeout(() => setMensagemSucesso(''), 3000);
  };

  const iniciarEdicao = (jogo: JogoLotomania) => {
    setEditandoId(jogo.id);
    setNovoNomeEdit(jogo.nome);
  };

  const salvarEdicaoNome = (id: string) => {
    const limpo = novoNomeEdit.trim();
    if (!limpo) return;
    setJogosSalvos(prev => prev.map(j => (j.id === id ? { ...j, nome: limpo } : j)));
    setEditandoId(null);
  };

  const enviarParaVolante = (dezenas: number[]) => {
    setVolanteAtual(dezenas);
    setActiveTab('volante');
  };

  const virarParaEspelho = (jogo: JogoLotomania) => {
    const originalSet = new Set(jogo.dezenas);
    const espelho = Array.from({ length: 100 }, (_, i) => i)
      .filter(d => !originalSet.has(d))
      .sort((a, b) => a - b);

    const nomeLimpo = jogo.nome.replace(/\s*\(Espelho\)/gi, '').trim();

    let baseEstrategia = (jogo.estrategiaOrigem || 'Estratégia: Manual').trim();
    if (!baseEstrategia.startsWith('Estratégia:')) {
      baseEstrategia = `Estratégia: ${baseEstrategia}`;
    }

    const jaTemEspelho = baseEstrategia.toLowerCase().includes('espelho');
    const estrategiaFinal = jaTemEspelho ? baseEstrategia : `${baseEstrategia} - Espelho`;

    const novoJogo: JogoLotomania = {
      id: Date.now().toString(),
      nome: nomeLimpo,
      dezenas: espelho,
      complementares: [...jogo.dezenas],
      dataCriacao: new Date().toISOString().split('T')[0],
      estrategiaOrigem: estrategiaFinal
    };

    setJogosSalvos(prev => [novoJogo, ...prev]);
    setMensagemSucesso(`Aposta-espelho criada: "${nomeLimpo}" · ${estrategiaFinal}`);
    setTimeout(() => setMensagemSucesso(''), 3500);
  };

  const formatarDezenas = (dezenas: number[]) => {
    const sep = separador === 'virgula' ? ', ' : ' ';
    return [...dezenas]
      .sort((a, b) => a - b)
      .map(d => String(d).padStart(2, '0'))
      .join(sep);
  };

  const copiarTextoParaAreaTransferencia = async (texto: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(texto);
        return;
      }
    } catch {
      // Fallback
    }
    const textArea = document.createElement('textarea');
    textArea.value = texto;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    textArea.remove();
  };

  const copiarDezenas = async (jogo: JogoLotomania) => {
    await copiarTextoParaAreaTransferencia(formatarDezenas(jogo.dezenas));
    setCopiadoId(jogo.id);
    setTimeout(() => setCopiadoId(null), 2500);
  };

  const copiarTodosOsJogos = async () => {
    if (jogosFiltrados.length === 0) return;
    const texto = jogosFiltrados.map(jogo => formatarDezenas(jogo.dezenas)).join('\n');
    await copiarTextoParaAreaTransferencia(texto);
    setCopiadoTodos(true);
    setTimeout(() => setCopiadoTodos(false), 2500);
  };

  const exportarJogosJSON = () => {
    const blob = new Blob([JSON.stringify(jogosFiltrados, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meus_jogos_zero_pontos_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bookmark className="w-7 h-7 text-purple-500" />
            <span>Meus Jogos Salvos</span>
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-1">
            Gerencie suas apostas armazenadas no IndexedDB, filtre por estratégia, edite nomes, duplique ou vire espelho.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filtroEstrategia}
            onChange={(e) => setFiltroEstrategia(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-purple-900/40 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="todas">Todas as estratégias ({jogosSalvos.length})</option>
            {estrategiasDisponiveis.map(est => (
              <option key={est} value={est}>{est}</option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-purple-900/40 rounded-xl p-1 text-xs">
            <button
              type="button"
              onClick={() => setSeparador('espaco')}
              className={`px-2.5 py-1 rounded-lg font-semibold ${separador === 'espaco' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}
            >
              00 01
            </button>
            <button
              type="button"
              onClick={() => setSeparador('virgula')}
              className={`px-2.5 py-1 rounded-lg font-semibold ${separador === 'virgula' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}
            >
              00, 01
            </button>
          </div>

          {jogosFiltrados.length > 0 && (
            <>
              <button
                type="button"
                onClick={copiarTodosOsJogos}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-purple-700 dark:text-purple-300 rounded-xl border border-slate-300 dark:border-purple-500/30 text-xs font-semibold"
              >
                {copiadoTodos ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiadoTodos ? 'Copiados!' : `Copiar Todos (${jogosFiltrados.length})`}</span>
              </button>
              <button
                type="button"
                onClick={exportarJogosJSON}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-300 dark:border-purple-500/30 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('volante')}
            className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl text-xs shadow"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Jogo</span>
          </button>
        </div>
      </div>

      {mensagemSucesso && (
        <div className="bg-indigo-500/15 border border-indigo-500/40 rounded-2xl p-3.5 text-xs text-indigo-800 dark:text-indigo-200 flex items-center justify-between">
          <span className="font-semibold">{mensagemSucesso}</span>
          <button type="button" onClick={() => setMensagemSucesso('')} className="font-bold ml-2">✕</button>
        </div>
      )}

      {jogosFiltrados.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-12 border border-slate-200 dark:border-purple-900/40 text-center space-y-4">
          <Bookmark className="w-10 h-10 text-purple-500 mx-auto opacity-60" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {jogosSalvos.length === 0 ? 'Nenhum jogo salvo' : 'Nenhum jogo nesta estratégia'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 text-xs max-w-md mx-auto">
            Utilize a aba Jogar ou monte sua aposta manualmente no Volante para salvar seus jogos no banco local IndexedDB.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('jogar')}
            className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl text-xs shadow"
          >
            Ir para Jogar
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {jogosFiltrados.map((jogo) => {
            const isEspelho =
              jogo.nome.includes('(Espelho)') ||
              (jogo.estrategiaOrigem ? jogo.estrategiaOrigem.toLowerCase().includes('espelho') : false);

            return (
              <div
                key={jogo.id}
                className={`rounded-2xl p-6 border space-y-4 flex flex-col justify-between transition-all ${
                  isEspelho
                    ? 'bg-indigo-50/70 dark:bg-gradient-to-br dark:from-slate-900 dark:via-indigo-950/40 dark:to-slate-900 border-indigo-300 dark:border-indigo-500/50'
                    : 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-purple-900/40'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-200 dark:border-purple-900/30">
                    <div className="min-w-0 flex-1">
                      {editandoId === jogo.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={novoNomeEdit}
                            onChange={(e) => setNovoNomeEdit(e.target.value)}
                            className="flex-1 bg-slate-50 dark:bg-slate-800 border border-purple-500 rounded-lg px-2.5 py-1 text-xs text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => salvarEdicaoNome(jogo.id)}
                            className="px-2.5 py-1 bg-purple-600 text-white rounded-lg text-xs font-bold"
                          >
                            Salvar
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">{jogo.nome}</h3>
                          {isEspelho && (
                            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                              ESPELHO
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span className="font-mono tabular-nums">{jogo.dataCriacao}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`${isEspelho ? 'text-indigo-700 dark:text-indigo-300' : 'text-purple-700 dark:text-purple-300'} font-semibold`}>
                          {jogo.estrategiaOrigem || 'Manual'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => iniciarEdicao(jogo)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300"
                        title="Editar nome"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicarJogo(jogo)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300"
                        title="Duplicar jogo"
                      >
                        <CopyPlus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => excluirJogo(jogo.id)}
                        className="p-1.5 rounded-lg hover:bg-red-500/15 text-red-500"
                        title="Excluir jogo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-10 gap-1 py-4">
                    {jogo.dezenas.map((dez) => (
                      <div
                        key={dez}
                        className={`py-1.5 rounded-md border text-center text-xs font-bold tabular-nums ${
                          isEspelho
                            ? 'bg-indigo-100 dark:bg-indigo-950/70 border-indigo-300 dark:border-indigo-500/30 text-indigo-900 dark:text-indigo-200'
                            : 'bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-500/30 text-purple-900 dark:text-purple-200'
                        }`}
                      >
                        {String(dez).padStart(2, '0')}
                      </div>
                    ))}
                  </div>

                  {/* Histórico de conferências deste jogo */}
                  {jogo.conferencias && jogo.conferencias.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-purple-900/30 text-xs space-y-1 mb-2">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">Conferências Registradas:</span>
                      {jogo.conferencias.slice(0, 3).map(conf => (
                        <div key={conf.id} className="flex justify-between text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                          <span>Concurso #{conf.concursoNumero} ({conf.dataConcurso})</span>
                          <strong className="text-purple-700 dark:text-purple-300">
                            {conf.acertos} / {conf.acertosEspelho} (espelho)
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-purple-900/30">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {jogo.dezenas.length} dezenas
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copiarDezenas(jogo)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-purple-700 dark:text-purple-200 text-xs font-bold border border-slate-300 dark:border-purple-500/30"
                    >
                      {copiadoId === jogo.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiadoId === jogo.id ? 'Copiado!' : 'Copiar'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => virarParaEspelho(jogo)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600/15 hover:bg-indigo-600/25 text-indigo-700 dark:text-indigo-300 text-xs font-semibold border border-indigo-500/30"
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      <span>Virar Espelho</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (onConferirJogo) onConferirJogo(jogo.id);
                        else setActiveTab('conferidor');
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-700 dark:text-emerald-300 text-xs font-semibold border border-emerald-500/30"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>Conferir</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => enviarParaVolante(jogo.dezenas)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-600/15 hover:bg-purple-600/25 text-purple-700 dark:text-purple-300 text-xs font-semibold border border-purple-500/30"
                    >
                      <span>Volante</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
