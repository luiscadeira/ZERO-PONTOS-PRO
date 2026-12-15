import React, { useMemo, useState, useEffect } from 'react';
import { Concurso, ConferenciaResultado, JogoLotomania } from '../types';
import { MENSAGEM_SEM_HISTORICO_OFICIAL, ordenarConcursosCronologicamente } from '../utils/lotomaniaData';
import { conferirJogosEmLote } from '../utils/zeroPontosEngine';
import {
  CheckSquare,
  Trophy,
  AlertCircle,
  Sparkles,
  Repeat,
  Award,
  Check,
  Bookmark,
  Layers
} from 'lucide-react';

interface ConferidorTabProps {
  concursos: Concurso[];
  jogosSalvos: JogoLotomania[];
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
  jogoInicialId?: string;
}

export function ConferidorTab({ concursos, jogosSalvos, setJogosSalvos, jogoInicialId }: ConferidorTabProps) {
  const concursosOrdenados = useMemo(
    () => ordenarConcursosCronologicamente(concursos).reverse(),
    [concursos]
  );

  const [buscaConcurso, setBuscaConcurso] = useState<string>('');
  const concursosDisponiveis = useMemo(() => {
    const q = buscaConcurso.trim();
    if (!q) return concursosOrdenados;
    return concursosOrdenados.filter(c => c.numero.toString().includes(q) || c.data.includes(q));
  }, [concursosOrdenados, buscaConcurso]);

  const [concursoSelecionadoId, setConcursoSelecionadoId] = useState<number>(
    concursosOrdenados[0]?.numero ?? 0
  );
  const [modoEntrada, setModoEntrada] = useState<'salvo' | 'lote' | 'manual'>(
    jogosSalvos.length > 0 ? 'salvo' : 'manual'
  );
  const [jogoSelecionadoId, setJogoSelecionadoId] = useState<string>(
    jogoInicialId || jogosSalvos[0]?.id || ''
  );
  const [dezenasManuaisStr, setDezenasManuaisStr] = useState<string>('');
  const [visualizacao, setVisualizacao] = useState<'principal' | 'espelho'>('principal');
  const [msgRegistro, setMsgRegistro] = useState<string>('');

  useEffect(() => {
    if (jogoInicialId && jogosSalvos.some(j => j.id === jogoInicialId)) {
      setJogoSelecionadoId(jogoInicialId);
      setModoEntrada('salvo');
    }
  }, [jogoInicialId, jogosSalvos]);

  useEffect(() => {
    if (concursosOrdenados.length > 0 && !concursosOrdenados.some(c => c.numero === concursoSelecionadoId)) {
      setConcursoSelecionadoId(concursosOrdenados[0].numero);
    }
  }, [concursosOrdenados, concursoSelecionadoId]);

  const concursoAtual =
    concursosOrdenados.find(c => c.numero === Number(concursoSelecionadoId)) || concursosOrdenados[0];

  const jogoAtual =
    modoEntrada === 'salvo'
      ? jogosSalvos.find(j => j.id === jogoSelecionadoId) || jogosSalvos[0]
      : undefined;

  const dezenasManuais = useMemo(() => {
    const nums = dezenasManuaisStr
      .split(/[\s,;|\-]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter(n => Number.isInteger(n) && n >= 0 && n <= 99);
    return Array.from(new Set(nums)).slice(0, 50).sort((a, b) => a - b);
  }, [dezenasManuaisStr]);

  const dezenasJogo = modoEntrada === 'salvo' ? (jogoAtual?.dezenas || []) : dezenasManuais;

  const dezenasSorteadasSet = useMemo(() => new Set(concursoAtual?.dezenas || []), [concursoAtual]);
  const dezenasAcertadas = useMemo(
    () => dezenasJogo.filter(d => dezenasSorteadasSet.has(d)),
    [dezenasJogo, dezenasSorteadasSet]
  );

  const acertos = dezenasAcertadas.length;
  const acertosEspelho = concursoAtual ? 20 - acertos : 0;

  const dezenasEspelho = useMemo(() => {
    const jogoSet = new Set(dezenasJogo);
    return Array.from({ length: 100 }, (_, i) => i)
      .filter(d => !jogoSet.has(d))
      .sort((a, b) => a - b);
  }, [dezenasJogo]);

  const dezenasExibidas = visualizacao === 'principal' ? dezenasJogo : dezenasEspelho;

  const resultadosLote = useMemo(() => {
    if (!concursoAtual || jogosSalvos.length === 0) return [];
    return conferirJogosEmLote(concursoAtual, jogosSalvos);
  }, [concursoAtual, jogosSalvos]);

  const resumoLote = useMemo(() => {
    if (resultadosLote.length === 0) {
      return { total: 0, zeroPts: 0, espelho20: 0, premiados15Mais: 0, menorAcertos: 0 };
    }
    return {
      total: resultadosLote.length,
      zeroPts: resultadosLote.filter(r => r.acertos === 0).length,
      espelho20: resultadosLote.filter(r => r.acertosEspelho === 20).length,
      premiados15Mais: resultadosLote.filter(r => r.acertos >= 15 || r.acertosEspelho >= 15).length,
      menorAcertos: resultadosLote[0].acertos
    };
  }, [resultadosLote]);

  const registrarConferencia = () => {
    if (!concursoAtual || modoEntrada !== 'salvo' || !jogoAtual) return;

    const novoRegistro: ConferenciaResultado = {
      id: `conf-${Date.now()}`,
      concursoNumero: concursoAtual.numero,
      dataConcurso: concursoAtual.data,
      dataConferencia: new Date().toISOString().split('T')[0],
      acertos,
      acertosEspelho,
      dezenasAcertadas
    };

    setJogosSalvos(prev =>
      prev.map(j => {
        if (j.id !== jogoAtual.id) return j;
        const existentes = (j.conferencias || []).filter(c => c.concursoNumero !== concursoAtual.numero);
        return {
          ...j,
          concursoSimulado: concursoAtual.numero,
          acertos,
          conferencias: [novoRegistro, ...existentes]
        };
      })
    );

    setMsgRegistro(`Conferência do Concurso #${concursoAtual.numero} registrada em "${jogoAtual.nome}".`);
    setTimeout(() => setMsgRegistro(''), 3500);
  };

  const registrarConferenciaEmLote = () => {
    if (!concursoAtual || resultadosLote.length === 0) return;

    const hoje = new Date().toISOString().split('T')[0];
    const porId = new Map(resultadosLote.map(r => [r.jogo.id, r]));

    setJogosSalvos(prev =>
      prev.map((j, idx) => {
        const res = porId.get(j.id);
        if (!res) return j;

        const novoRegistro: ConferenciaResultado = {
          id: `conf-lote-${Date.now()}-${idx}`,
          concursoNumero: concursoAtual.numero,
          dataConcurso: concursoAtual.data,
          dataConferencia: hoje,
          acertos: res.acertos,
          acertosEspelho: res.acertosEspelho,
          dezenasAcertadas: res.dezenasAcertadas
        };
        const existentes = (j.conferencias || []).filter(c => c.concursoNumero !== concursoAtual.numero);
        return {
          ...j,
          concursoSimulado: concursoAtual.numero,
          acertos: res.acertos,
          conferencias: [novoRegistro, ...existentes]
        };
      })
    );

    setMsgRegistro(
      `${resultadosLote.length} jogo(s) conferido(s) e registrado(s) no Concurso #${concursoAtual.numero} via IndexedDB.`
    );
    setTimeout(() => setMsgRegistro(''), 4000);
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <CheckSquare className="w-7 h-7 text-purple-500" />
          <span>Conferidor de Jogos</span>
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-1">
          Confira jogos individuais, digite manualmente ou execute a Conferência em Lote em todos os jogos salvos de uma só vez.
        </p>
      </div>

      {msgRegistro && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-500" />
          <span>{msgRegistro}</span>
        </div>
      )}

      {concursosOrdenados.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-10 border border-amber-500/40 text-center space-y-2">
          <p className="text-base font-bold text-slate-900 dark:text-white">{MENSAGEM_SEM_HISTORICO_OFICIAL}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Importe ou cadastre concursos na aba Histórico para realizar conferências.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Seletores */}
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1.5">
                Buscar e Selecionar Concurso ({concursosOrdenados.length} disponíveis)
              </label>
              <input
                type="text"
                placeholder="Filtrar nº ou data..."
                value={buscaConcurso}
                onChange={(e) => setBuscaConcurso(e.target.value)}
                className="w-full mb-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2 text-slate-900 dark:text-white text-xs"
              />
              <select
                value={concursoSelecionadoId}
                onChange={(e) => setConcursoSelecionadoId(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white text-xs font-mono"
              >
                {concursosDisponiveis.map(c => (
                  <option key={c.numero} value={c.numero}>
                    #{c.numero} ({c.data}) · {c.status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1.5">
                Modo de Conferência
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs">
                <button
                  type="button"
                  onClick={() => setModoEntrada('salvo')}
                  className={`py-1.5 rounded-lg font-semibold ${modoEntrada === 'salvo' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  Individual ({jogosSalvos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModoEntrada('lote')}
                  className={`py-1.5 rounded-lg font-semibold ${modoEntrada === 'lote' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  Em Lote
                </button>
                <button
                  type="button"
                  onClick={() => setModoEntrada('manual')}
                  className={`py-1.5 rounded-lg font-semibold ${modoEntrada === 'manual' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  Manual
                </button>
              </div>
            </div>

            {modoEntrada === 'salvo' && (
              <div>
                <label className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1.5">
                  Selecione o Jogo (50 Dezenas)
                </label>
                {jogosSalvos.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-purple-900/30 text-center text-slate-500 dark:text-slate-400 text-xs">
                    Nenhum jogo salvo. Use o modo "Manual" ou crie um jogo em Jogar / Volante.
                  </div>
                ) : (
                  <select
                    value={jogoSelecionadoId}
                    onChange={(e) => setJogoSelecionadoId(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white text-xs"
                  >
                    {jogosSalvos.map(j => (
                      <option key={j.id} value={j.id}>
                        {j.nome} ({j.estrategiaOrigem || 'Manual'})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {modoEntrada === 'lote' && (
              <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-500/30 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-purple-900 dark:text-purple-200">
                  <Layers className="w-4 h-4 text-purple-500" />
                  <span>Conferência em Lote</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  Compara automaticamente todos os <strong>{jogosSalvos.length}</strong> jogo(s) salvos contra o Concurso #{concursoAtual?.numero}, ranqueando por zero acertos e espelho.
                </p>
              </div>
            )}

            {modoEntrada === 'manual' && (
              <div>
                <label className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1.5">
                  Cole até 50 dezenas (00 a 99)
                </label>
                <textarea
                  rows={4}
                  value={dezenasManuaisStr}
                  onChange={(e) => setDezenasManuaisStr(e.target.value)}
                  placeholder="00 02 05 08 ..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl p-3 text-slate-900 dark:text-white text-xs font-mono"
                />
                <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block tabular-nums">
                  {dezenasManuais.length} / 50 dezenas válidas identificadas
                </span>
              </div>
            )}

            {modoEntrada === 'salvo' && jogoAtual && concursoAtual && (
              <button
                type="button"
                onClick={registrarConferencia}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                <Bookmark className="w-4 h-4" />
                <span>Registrar Resultado da Conferência</span>
              </button>
            )}

            {modoEntrada === 'lote' && resultadosLote.length > 0 && concursoAtual && (
              <button
                type="button"
                onClick={registrarConferenciaEmLote}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                <Bookmark className="w-4 h-4" />
                <span>Registrar Todas no Histórico ({resultadosLote.length})</span>
              </button>
            )}
          </div>

          {/* Resultado da Conferência (Individual / Manual ou Em Lote) */}
          {modoEntrada === 'lote' ? (
            <div className="lg:col-span-2 bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-purple-900/30">
                <div>
                  <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                    Conferência em Lote · Ranqueamento por Zero Acertos
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                    Concurso #{concursoAtual?.numero} ({concursoAtual?.data})
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {resumoLote.total} jogo(s) avaliado(s)
                </span>
              </div>

              {resultadosLote.length === 0 ? (
                <div className="p-10 text-center rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-purple-900/30 space-y-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Nenhum jogo salvo para conferir em lote
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Gere e salve apostas na aba Jogar, Volante ou Gerador Espelho para compará-las aqui simultaneamente.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-purple-900/30">
                      <span className="text-slate-500 dark:text-slate-400 block">Menor Pontuação</span>
                      <span className="text-lg font-black text-purple-700 dark:text-purple-300 font-mono tabular-nums">
                        {resumoLote.menorAcertos} pts
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30">
                      <span className="text-emerald-700 dark:text-emerald-300 block">Zero Pontos</span>
                      <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                        {resumoLote.zeroPts}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30">
                      <span className="text-amber-700 dark:text-amber-300 block">20 pts (Espelho)</span>
                      <span className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                        {resumoLote.espelho20}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30">
                      <span className="text-indigo-700 dark:text-indigo-300 block">Faixas 15+ (Prin/Esp)</span>
                      <span className="text-lg font-black text-indigo-600 dark:text-indigo-400 font-mono tabular-nums">
                        {resumoLote.premiados15Mais}
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-purple-900/50 text-slate-500 dark:text-purple-300">
                          <th className="py-2.5 px-3">Jogo</th>
                          <th className="py-2.5 px-3">Estratégia</th>
                          <th className="py-2.5 px-3 text-right">Principal / Espelho</th>
                          <th className="py-2.5 px-3">Dezenas Acertadas</th>
                          <th className="py-2.5 px-3 text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-purple-900/30">
                        {resultadosLote.map((item) => (
                          <tr
                            key={item.jogo.id}
                            className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                              item.acertos === 0 ? 'bg-emerald-500/5' : ''
                            }`}
                          >
                            <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                              <span className="block">{item.jogo.nome}</span>
                              {item.acertos === 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                  <Sparkles className="w-3 h-3" /> ZERO PONTOS!
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                              {item.jogo.estrategiaOrigem || 'Manual'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                              <span className="font-bold text-purple-600 dark:text-purple-300">
                                {item.acertos} acerto{item.acertos !== 1 ? 's' : ''}
                              </span>
                              <span className="text-slate-400 mx-1">/</span>
                              <span className="font-bold text-indigo-600 dark:text-indigo-300">
                                {item.acertosEspelho}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 max-w-xs truncate">
                              {item.dezenasAcertadas.length === 0
                                ? 'Nenhuma (00)'
                                : item.dezenasAcertadas.map(d => String(d).padStart(2, '0')).join(' ')}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setJogoSelecionadoId(item.jogo.id);
                                  setModoEntrada('salvo');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-purple-600/15 hover:bg-purple-600/25 text-purple-700 dark:text-purple-300 font-semibold"
                              >
                                Detalhar
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="lg:col-span-2 bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-purple-900/30">
                <div>
                  <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">Resultado da Conferência</span>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                    Concurso #{concursoAtual?.numero} vs {modoEntrada === 'salvo' ? (jogoAtual?.nome || 'Nenhum Jogo') : 'Aposta Manual'}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {concursoAtual?.data} · {concursoAtual?.status}
                  </span>
                </div>

                <div className="text-left sm:text-right">
                  <div className="flex items-baseline sm:justify-end gap-2 tabular-nums">
                    <span className="text-3xl font-black text-purple-600 dark:text-purple-300">
                      {acertos} <span className="text-xs font-medium text-slate-500 dark:text-slate-400">acerto{acertos !== 1 ? 's' : ''}</span>
                    </span>
                    <span className="text-slate-400">/</span>
                    <span className="text-2xl font-black text-indigo-600 dark:text-indigo-300">
                      {acertosEspelho} <span className="text-xs font-medium text-indigo-500 dark:text-indigo-400">acerto{acertosEspelho !== 1 ? 's' : ''} (espelho)</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center sm:justify-end gap-2 mt-2 text-xs font-bold">
                    {dezenasJogo.length === 50 && acertos === 0 && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="w-3.5 h-3.5" /> ZERO PONTOS!
                      </span>
                    )}
                    {dezenasJogo.length === 50 && acertosEspelho === 20 && (
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                        <Trophy className="w-3.5 h-3.5" /> 20 PONTOS NO ESPELHO!
                      </span>
                    )}
                    {acertos >= 15 && (
                      <span className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-300">
                        <Award className="w-3.5 h-3.5" /> Faixa Premiada ({acertos} pts)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Dezenas sorteadas & Dezenas acertadas */}
              {dezenasAcertadas.length > 0 && (
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">Dezenas acertadas: </span>
                  <span className="font-mono tabular-nums">
                    {dezenasAcertadas.map(d => String(d).padStart(2, '0')).join(', ')}
                  </span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950/80 p-1 rounded-xl border border-slate-200 dark:border-purple-900/40">
                  <button
                    type="button"
                    onClick={() => setVisualizacao('principal')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      visualizacao === 'principal'
                        ? 'bg-purple-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Jogo Principal ({acertos})
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisualizacao('espelho')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      visualizacao === 'espelho'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    <span>Aposta Espelho ({acertosEspelho})</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {dezenasExibidas.map(dez => {
                  const sorteada = dezenasSorteadasSet.has(dez);
                  return (
                    <div
                      key={dez}
                      className={`aspect-square rounded-xl border flex items-center justify-center font-bold text-sm tabular-nums ${
                        sorteada
                          ? visualizacao === 'principal'
                            ? 'bg-purple-600 border-purple-400 text-white shadow-sm'
                            : 'bg-indigo-600 border-indigo-400 text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-purple-950/40 border-slate-200 dark:border-purple-900/40 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {String(dez).padStart(2, '0')}
                    </div>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-purple-900/30 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <AlertCircle className="w-4 h-4 text-purple-500 shrink-0" />
                <span>
                  A soma dos acertos do jogo principal de 50 dezenas e sua aposta-espelho é sempre igual a 20 ({acertos} + {acertosEspelho} = 20).
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
