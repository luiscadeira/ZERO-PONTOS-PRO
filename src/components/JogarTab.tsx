import React, { useMemo, useState, useEffect } from 'react';
import {
  Concurso,
  ConfiguracoesSistema,
  ExecucaoLog,
  JogoLotomania,
  ZeroPontosStrategyId
} from '../types';
import { MENSAGEM_SEM_HISTORICO_OFICIAL, obterConcursosOficiais } from '../utils/lotomaniaData';
import { gerarMultiplosJogosZeroPontos, probabilidadeZeroAcertos } from '../utils/zeroPontosEngine';
import {
  Sparkles,
  Bookmark,
  ArrowRight,
  PlayCircle,
  Check,
  RefreshCw,
  Copy,
  CheckCircle,
  X,
  Download,
  AlertTriangle
} from 'lucide-react';

interface JogarTabProps {
  concursos: Concurso[];
  configuracoes: ConfiguracoesSistema;
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
  setLogs: React.Dispatch<React.SetStateAction<ExecucaoLog[]>>;
  setVolanteAtual: (dezenas: number[]) => void;
  setActiveTab: (tab: string) => void;
  onIrParaConferidor?: (jogoId?: string) => void;
}

export function JogarTab({
  concursos,
  configuracoes,
  setJogosSalvos,
  setLogs,
  setVolanteAtual,
  setActiveTab,
  onIrParaConferidor
}: JogarTabProps) {
  const concursosOficiais = useMemo(() => obterConcursosOficiais(concursos), [concursos]);

  const [estrategia, setEstrategia] = useState<ZeroPontosStrategyId>('hibrida');
  const [quantidadeJogos, setQuantidadeJogos] = useState<number>(1);
  const [nomeJogo, setNomeJogo] = useState<string>('Zero Pontos Pro - Gerado IA');
  const [jogosGerados, setJogosGerados] = useState<{ conjuntoA: number[]; conjuntoB: number[] }[]>(() =>
    gerarMultiplosJogosZeroPontos(concursosOficiais, 'hibrida', 1, configuracoes.pesosHibridos)
  );
  const [indiceSelecionado, setIndiceSelecionado] = useState<number>(0);
  const [mensagemSucesso, setMensagemSucesso] = useState<string>('');
  const [copiado, setCopiado] = useState<boolean>(false);
  const [jogoSalvoRecently, setJogoSalvoRecently] = useState<boolean>(false);
  const [alertaSalvo, setAlertaSalvo] = useState<{
    visivel: boolean;
    nomeJogo: string;
    quantidadeDezenas: number;
    quantidadeJogos: number;
    ultimoId: string;
  } | null>(null);

  const probInfo = useMemo(() => probabilidadeZeroAcertos(), []);

  useEffect(() => {
    if (alertaSalvo?.visivel) {
      const timer = setTimeout(() => setAlertaSalvo(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [alertaSalvo]);

  const resultadoAtual = jogosGerados[indiceSelecionado] || jogosGerados[0];

  const gerarJogos = (estOverride?: ZeroPontosStrategyId, qtdOverride?: number) => {
    const est = estOverride ?? estrategia;
    const qtd = qtdOverride ?? quantidadeJogos;
    const gerados = gerarMultiplosJogosZeroPontos(
      concursosOficiais,
      est,
      qtd,
      est === 'hibrida' ? configuracoes.pesosHibridos : undefined
    );
    setJogosGerados(gerados);
    setIndiceSelecionado(0);

    if (gerados.length > 0) {
      const log: ExecucaoLog = {
        id: `gen-${Date.now()}`,
        dataHora: new Date().toISOString(),
        estrategia: est,
        concursosUtilizados: concursosOficiais.length,
        janelaEstatistica: configuracoes.janelaPadrao,
        dezenasGeradas: gerados[0].conjuntoA
      };
      setLogs(prev => [log, ...prev].slice(0, 100));
    }

    setMensagemSucesso(`${gerados.length} jogo(s) de 50 dezenas únicas gerado(s) com sucesso.`);
    setTimeout(() => setMensagemSucesso(''), 3000);
  };

  const salvarJogoAtual = () => {
    const baseNome = nomeJogo.trim() || 'Zero Pontos Pro - Gerado IA';
    const id = Date.now().toString();
    const novoJogo: JogoLotomania = {
      id,
      nome: jogosGerados.length > 1 ? `${baseNome} #${indiceSelecionado + 1}` : baseNome,
      dezenas: [...resultadoAtual.conjuntoA],
      complementares: [...resultadoAtual.conjuntoB],
      dataCriacao: new Date().toISOString().split('T')[0],
      estrategiaOrigem: `Estratégia: ${estrategia}`
    };

    setJogosSalvos(prev => [novoJogo, ...prev]);
    setJogoSalvoRecently(true);
    setTimeout(() => setJogoSalvoRecently(false), 4000);

    setAlertaSalvo({
      visivel: true,
      nomeJogo: novoJogo.nome,
      quantidadeDezenas: novoJogo.dezenas.length,
      quantidadeJogos: 1,
      ultimoId: id
    });
  };

  const salvarTodosGerados = () => {
    const baseNome = nomeJogo.trim() || 'Zero Pontos Pro - Gerado IA';
    const dataHoje = new Date().toISOString().split('T')[0];
    const baseTs = Date.now();
    const novos: JogoLotomania[] = jogosGerados.map((jg, i) => ({
      id: `${baseTs}-${i}`,
      nome: jogosGerados.length > 1 ? `${baseNome} #${i + 1}` : baseNome,
      dezenas: [...jg.conjuntoA],
      complementares: [...jg.conjuntoB],
      dataCriacao: dataHoje,
      estrategiaOrigem: `Estratégia: ${estrategia}`
    }));

    setJogosSalvos(prev => [...novos, ...prev]);
    setAlertaSalvo({
      visivel: true,
      nomeJogo: baseNome,
      quantidadeDezenas: 50,
      quantidadeJogos: novos.length,
      ultimoId: novos[0].id
    });
  };

  const exportarJogosTXT = () => {
    const conteudo = jogosGerados
      .map((jg, i) => {
        const dezA = jg.conjuntoA.map(d => String(d).padStart(2, '0')).join(' ');
        const dezB = jg.conjuntoB.map(d => String(d).padStart(2, '0')).join(' ');
        return `Jogo ${i + 1} (${estrategia}): ${dezA}\nComplemento ${i + 1}: ${dezB}`;
      })
      .join('\n\n');

    const blob = new Blob([conteudo], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zero_pontos_pro_jogos_${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const enviarAoVolante = () => {
    setVolanteAtual(resultadoAtual.conjuntoA);
    setActiveTab('volante');
  };

  const copiarDezenas = async () => {
    const texto = [...resultadoAtual.conjuntoA]
      .sort((a, b) => a - b)
      .map(d => String(d).padStart(2, '0'))
      .join(' ');
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(texto);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = texto;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
    } catch {
      // ignore
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <PlayCircle className="w-7 h-7 text-purple-500" />
            <span>JOGAR – ZERO PONTOS</span>
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-1">
            Selecione a estratégia, defina a quantidade de jogos e visualize as 50 dezenas selecionadas e suas 50 complementares.
          </p>
        </div>
        <div className="text-xs font-mono text-purple-700 dark:text-purple-300 tabular-nums">
          Prob. Teórica (0 pts): {probInfo.fracaoStr}
        </div>
      </div>

      {concursosOficiais.length === 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              <strong>{MENSAGEM_SEM_HISTORICO_OFICIAL}:</strong> Sem histórico oficial importado, a seleção utiliza distribuição estrutural neutra na matriz 10x10. Nenhuma seleção representa garantia de resultado.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('historico')}
            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-semibold shrink-0"
          >
            Importar Histórico
          </button>
        </div>
      )}

      {/* Alerta quando Jogo for Salvo */}
      {alertaSalvo?.visivel && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/50 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <strong className="block text-sm text-slate-900 dark:text-white">
                {alertaSalvo.quantidadeJogos > 1
                  ? `${alertaSalvo.quantidadeJogos} jogos salvos em Meus Jogos!`
                  : `Jogo "${alertaSalvo.nomeJogo}" salvo com sucesso!`}
              </strong>
              <span className="text-slate-600 dark:text-slate-300">
                Persistido no IndexedDB com {alertaSalvo.quantidadeDezenas} dezenas únicas.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAlertaSalvo(null);
                setActiveTab('meus-jogos');
              }}
              className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold"
            >
              Ver em Meus Jogos
            </button>
            <button
              type="button"
              onClick={() => setAlertaSalvo(null)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {mensagemSucesso && !alertaSalvo?.visivel && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-500" />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {/* Controles de Geração */}
      <div className="bg-white dark:bg-slate-900/95 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1.5">
              Estratégia Estatística
            </label>
            <select
              value={estrategia}
              onChange={(e) => {
                const est = e.target.value as ZeroPontosStrategyId;
                setEstrategia(est);
                gerarJogos(est, quantidadeJogos);
              }}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white text-xs font-semibold"
            >
              <option value="hibrida">Híbrida Inteligente</option>
              <option value="frequencia">Frequência Histórica</option>
              <option value="ausencia">Ausência e Atraso</option>
              <option value="repeticao">Repetição</option>
              <option value="distribuicao">Distribuição por Quadrantes</option>
              <option value="eliminacao">Eliminação Complementar</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1.5">
              Quantidade de Jogos
            </label>
            <select
              value={quantidadeJogos}
              onChange={(e) => {
                const q = Number(e.target.value);
                setQuantidadeJogos(q);
                gerarJogos(estrategia, q);
              }}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white text-xs font-semibold font-mono"
            >
              {[1, 2, 3, 5, 8, 10].map(q => (
                <option key={q} value={q}>
                  {q} {q === 1 ? 'jogo' : 'jogos'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1.5">
              Nome do Jogo
            </label>
            <input
              type="text"
              value={nomeJogo}
              onChange={(e) => setNomeJogo(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white text-xs"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => gerarJogos()}
              className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs shadow-md transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{jogosGerados.length > 0 ? 'GERAR NOVAMENTE' : 'GERAR JOGO'}</span>
            </button>
          </div>
        </div>

        {/* Seletor de qual jogo gerado visualizar quando quantidade > 1 */}
        {jogosGerados.length > 1 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-200 dark:border-purple-900/30">
            <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Visualizando:</span>
            {jogosGerados.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setIndiceSelecionado(idx)}
                className={`px-3 py-1 rounded-lg text-xs font-bold tabular-nums transition-all ${
                  indiceSelecionado === idx
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Jogo {idx + 1}
              </button>
            ))}
          </div>
        )}

        {/* Botões de Ação */}
        <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-200 dark:border-purple-900/30">
          <button
            type="button"
            onClick={salvarJogoAtual}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition-all ${
              jogoSalvoRecently
                ? 'bg-emerald-600/25 text-emerald-700 dark:text-emerald-300 border-emerald-500/50'
                : 'bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>SALVAR JOGO</span>
          </button>

          {jogosGerados.length > 1 && (
            <button
              type="button"
              onClick={salvarTodosGerados}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all"
            >
              <Bookmark className="w-4 h-4" />
              <span>SALVAR TODOS ({jogosGerados.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={copiarDezenas}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600/15 hover:bg-purple-600/25 text-purple-700 dark:text-purple-200 rounded-xl border border-purple-500/40 text-xs font-bold transition-all"
          >
            {copiado ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            <span>{copiado ? 'COPIADO!' : 'COPIAR DEZENAS'}</span>
          </button>

          <button
            type="button"
            onClick={exportarJogosTXT}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl border border-slate-300 dark:border-purple-500/30 text-xs font-semibold transition-all"
          >
            <Download className="w-4 h-4" />
            <span>EXPORTAR JOGOS</span>
          </button>

          <button
            type="button"
            onClick={enviarAoVolante}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600/15 hover:bg-indigo-600/25 text-indigo-700 dark:text-indigo-300 rounded-xl border border-indigo-500/30 text-xs font-semibold transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>ENVIAR AO VOLANTE</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onIrParaConferidor) onIrParaConferidor();
              else setActiveTab('conferidor');
            }}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl border border-slate-300 dark:border-purple-500/30 text-xs font-semibold transition-all"
          >
            <span>CONFERIR</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Volante 00 a 99 + Lista do Conjunto Complementar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900/95 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-purple-900/30">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Volante 00 a 99 — 50 Selecionadas vs 50 Complementares
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Seleção de candidatas a não aparecer no sorteio (não constitui previsão garantida).
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs shrink-0">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-purple-600 inline-block" /> Selecionadas ({resultadoAtual.conjuntoA.length})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-300 dark:bg-slate-800 border border-slate-400 dark:border-slate-700 inline-block" /> Complementares ({resultadoAtual.conjuntoB.length})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-10 gap-1 sm:gap-1.5 max-w-2xl mx-auto">
            {Array.from({ length: 100 }, (_, i) => i).map((dez) => {
              const noConjuntoA = resultadoAtual.conjuntoA.includes(dez);
              return (
                <div
                  key={dez}
                  className={`h-9 sm:h-11 rounded-lg border flex items-center justify-center font-bold text-xs sm:text-sm tabular-nums ${
                    noConjuntoA
                      ? 'bg-purple-600 border-purple-400 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-950/70 border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  {String(dez).padStart(2, '0')}
                </div>
              );
            })}
          </div>
        </div>

        {/* Painel do Conjunto Complementar (50 dezenas) */}
        <div className="bg-white dark:bg-slate-900/95 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Conjunto Complementar (50 Dezenas)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            As 50 dezenas complementares formam a aposta-espelho automática (interseção vazia e união 00–99).
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {resultadoAtual.conjuntoB.map((dez) => (
              <div
                key={dez}
                className="py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-500/30 text-center text-xs font-bold text-indigo-800 dark:text-indigo-200 tabular-nums"
              >
                {String(dez).padStart(2, '0')}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
