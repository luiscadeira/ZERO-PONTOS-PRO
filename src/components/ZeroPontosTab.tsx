import React, { useState } from 'react';
import { Concurso, JogoLotomania, ZeroPontosStrategyId } from '../types';
import { obterListaEstrategias, gerarConjuntoZeroPontos, executarSimulacaoWalkForward } from '../utils/zeroPontosEngine';
import { Trophy, BarChart3, Sliders, Play, Award, History, Sparkles, Check, ArrowRight, ShieldCheck } from 'lucide-react';

interface ZeroPontosTabProps {
  concursos: Concurso[];
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
  setVolanteAtual: (dezenas: number[]) => void;
  setActiveTab: (tab: string) => void;
}

export function ZeroPontosTab({ concursos, setJogosSalvos, setVolanteAtual, setActiveTab }: ZeroPontosTabProps) {
  const [subSecao, setSubSecao] = useState<'painel' | 'gerador' | 'comparador' | 'simulador' | 'ranking' | 'historico'>('painel');
  const [estrategiaSelecionada, setEstrategiaSelecionada] = useState<ZeroPontosStrategyId>('frequencia');
  const [janelaSimulacao, setJanelaSimulacao] = useState<number>(200);

  // Estado do gerador
  const resultadoGeracao = gerarConjuntoZeroPontos(concursos, estrategiaSelecionada);
  const [mensagemSucesso, setMensagemSucesso] = useState<string>('');
  const [historicoExecucoes, setHistoricoExecucoes] = useState<{ id: string; data: string; estrategia: string; conjunto: number[] }[]>([
    { id: '1', data: '2026-12-14', estrategia: 'Frequência Histórica', conjunto: resultadoGeracao.conjuntoA.slice(0, 10) }
  ]);

  const estrategias = obterListaEstrategias(concursos);
  const resultadoSimulacao = executarSimulacaoWalkForward(concursos, estrategiaSelecionada, janelaSimulacao);

  const usarNoVolante = (dezenas: number[]) => {
    setVolanteAtual(dezenas);
    setActiveTab('volante');
  };

  const salvarJogoGerado = () => {
    const novoJogo: JogoLotomania = {
      id: Date.now().toString(),
      nome: `Zero Pontos Pro (${estrategias.find(e => e.id === estrategiaSelecionada)?.nome || 'Estratégia'})`,
      dezenas: [...resultadoGeracao.conjuntoA],
      dataCriacao: new Date().toISOString().split('T')[0],
      estrategiaOrigem: `Zero Pontos - ${estrategiaSelecionada}`
    };
    setJogosSalvos(prev => [novoJogo, ...prev]);

    // Adiciona ao histórico de execuções
    setHistoricoExecucoes(prev => [
      { id: Date.now().toString(), data: new Date().toISOString().split('T')[0], estrategia: estrategias.find(e => e.id === estrategiaSelecionada)?.nome || 'Estratégia', conjunto: [...resultadoGeracao.conjuntoA.slice(0, 10)] },
      ...prev
    ]);

    setMensagemSucesso('Conjunto A de 50 dezenas salvo com sucesso!');
    setTimeout(() => setMensagemSucesso(''), 4000);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 p-8 sm:p-10 border border-purple-700/30 shadow-2xl">
        <div className="absolute right-0 top-0 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 text-xs font-semibold">
              <Trophy className="w-3.5 h-3.5 text-yellow-300" />
              <span>ZERO PONTOS PRO · Módulo Avançado</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Análise Estatística & Simulação Walk-Forward
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Ferramenta analítica projetada para selecionar 50 dezenas otimizadas para o objetivo de zero acertos na Lotomania, com validação cronológica estrita sem vazamento de dados.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-slate-950/60 p-4 rounded-2xl border border-purple-900/40">
            <div className="text-center sm:text-left px-2">
              <span className="text-[11px] text-purple-300 block uppercase font-semibold">Probabilidade Teórica</span>
              <span className="text-lg font-black text-white">1 em 11.372.636</span>
              <span className="text-[10px] text-slate-400 block">de fazer exatamente 0 acertos</span>
            </div>
            <div className="hidden sm:block w-px h-10 bg-purple-900/50" />
            <div className="text-center sm:text-left px-2">
              <span className="text-[11px] text-emerald-400 block uppercase font-semibold">Sistema Validado</span>
              <span className="text-lg font-black text-emerald-300">Walk-Forward</span>
              <span className="text-[10px] text-slate-400 block">Testado sem data leakage</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-purple-900/40">
        {[
          { id: 'painel', label: 'Painel de Análise', icon: BarChart3 },
          { id: 'gerador', label: 'Gerador Inteligente', icon: Sliders },
          { id: 'comparador', label: 'Comparador de Estratégias', icon: Trophy },
          { id: 'simulador', label: 'Simulador Histórico', icon: Play },
          { id: 'ranking', label: 'Ranking', icon: Award },
          { id: 'historico', label: 'Histórico de Execuções', icon: History }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = subSecao === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubSecao(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-900/30'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800 border border-purple-900/30'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-purple-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* PAINEL DE ANÁLISE */}
      {subSecao === 'painel' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Desempenho Geral Card */}
            <div className="lg:col-span-2 bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-purple-900/30">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-purple-400" />
                  <span>Painel de Desempenho Global</span>
                </h3>
                <span className="text-xs text-purple-300 bg-purple-950/60 px-3 py-1 rounded-full border border-purple-500/30">
                  {resultadoSimulacao.totalConcursos} Concursos Testados
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-gradient-to-br from-purple-950/60 to-indigo-950/60 border border-purple-500/30 text-center">
                  <span className="text-xs font-semibold text-purple-300 uppercase tracking-wider">Taxa de Zero Acertos</span>
                  <div className="text-4xl sm:text-5xl font-black text-white mt-2 tabular-nums">
                    {resultadoSimulacao.percentualZero}%
                  </div>
                  <span className="text-xs text-slate-400 mt-1">({resultadoSimulacao.acertos0} de {resultadoSimulacao.totalConcursos} concursos)</span>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Média de Acertos:</span>
                    <span className="font-bold text-white font-mono">{resultadoSimulacao.mediaAcertos} dezenas</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Melhor Resultado:</span>
                    <span className="font-bold text-emerald-400 font-mono">{resultadoSimulacao.melhorResultado} acertos</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>1 Acerto:</span>
                    <span className="font-bold text-white font-mono">{resultadoSimulacao.acertos1} ({Number((resultadoSimulacao.acertos1 / resultadoSimulacao.totalConcursos * 100).toFixed(1))}%)</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>2 Acertos:</span>
                    <span className="font-bold text-white font-mono">{resultadoSimulacao.acertos2} ({Number((resultadoSimulacao.acertos2 / resultadoSimulacao.totalConcursos * 100).toFixed(1))}%)</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>3+ Acertos:</span>
                    <span className="font-bold text-white font-mono">{resultadoSimulacao.acertos3 + resultadoSimulacao.acertos4Mais} ({Number(((resultadoSimulacao.acertos3 + resultadoSimulacao.acertos4Mais) / resultadoSimulacao.totalConcursos * 100).toFixed(1))}%)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Ranking Resumo */}
            <div className="bg-slate-900/90 rounded-3xl p-6 border border-purple-900/40 shadow-xl space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-400" />
                <span>Ranking das Estratégias</span>
              </h3>
              <div className="space-y-3">
                {estrategias.slice(0, 5).map((est, idx) => (
                  <div key={est.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-800/50 border border-purple-900/30 text-xs">
                    <div className="flex items-center gap-3">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${idx === 0 ? 'bg-yellow-500 text-slate-950' : idx === 1 ? 'bg-slate-300 text-slate-950' : 'bg-purple-900 text-purple-200'}`}>
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-white">{est.nome}</span>
                    </div>
                    <span className="font-bold text-purple-300 font-mono">{est.taxaZeroAcertos}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GERADOR INTELIGENTE */}
      {subSecao === 'gerador' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-purple-900/30">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-purple-400" />
                  <span>Gerador Inteligente & Eliminador de 50 Dezenas</span>
                </h3>
                <p className="text-slate-400 text-xs mt-1">
                  Selecione a estratégia analítica para construir o Conjunto A (50 dezenas) e o Conjunto B (complementar).
                </p>
              </div>

              <select
                value={estrategiaSelecionada}
                onChange={(e) => setEstrategiaSelecionada(e.target.value as ZeroPontosStrategyId)}
                className="bg-slate-800 border border-purple-500/30 rounded-xl px-4 py-2.5 text-white text-xs font-semibold focus:outline-none focus:border-purple-500"
              >
                {estrategias.map(est => (
                  <option key={est.id} value={est.id}>{est.nome}</option>
                ))}
              </select>
            </div>

            {mensagemSucesso && (
              <div className="p-4 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>{mensagemSucesso}</span>
              </div>
            )}

            {/* Conjunto A & B */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Conjunto A */}
              <div className="space-y-4 p-6 rounded-2xl bg-purple-950/30 border border-purple-500/30">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-base font-bold text-white">Conjunto A (50 Dezenas Selecionadas)</h4>
                    <span className="text-xs text-purple-300">Foco em maximizar 0 acertos</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => usarNoVolante(resultadoGeracao.conjuntoA)}
                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold transition-all shadow"
                    >
                      Usar no Volante
                    </button>
                    <button
                      onClick={salvarJogoGerado}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-all shadow"
                    >
                      Salvar Jogo
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-10 gap-1.5 pt-2">
                  {resultadoGeracao.conjuntoA.map(dez => (
                    <div key={dez} className="aspect-square rounded-lg bg-purple-900/50 border border-purple-400/30 flex items-center justify-center text-xs font-bold text-purple-200 tabular-nums">
                      {String(dez).padStart(2, '0')}
                    </div>
                  ))}
                </div>
              </div>

              {/* Conjunto B */}
              <div className="space-y-4 p-6 rounded-2xl bg-slate-950/40 border border-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-base font-bold text-white">Conjunto B (50 Dezenas Complementares)</h4>
                    <span className="text-xs text-slate-400">Restante exato do volante</span>
                  </div>
                  <button
                    onClick={() => usarNoVolante(resultadoGeracao.conjuntoB)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition-all border border-slate-700"
                  >
                    Usar Complementar
                  </button>
                </div>

                <div className="grid grid-cols-10 gap-1.5 pt-2">
                  {resultadoGeracao.conjuntoB.map(dez => (
                    <div key={dez} className="aspect-square rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-xs font-bold text-slate-400 tabular-nums">
                      {String(dez).padStart(2, '0')}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMPARADOR DE ESTRATÉGIAS */}
      {subSecao === 'comparador' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span>Comparador Avançado de Estratégias</span>
            </h3>
            <p className="text-slate-400 text-xs">
              Compare o desempenho estatístico fora da amostra de todas as 6 estratégias do módulo Zero Pontos Pro.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-purple-900/50 text-xs text-purple-300 uppercase">
                    <th className="py-3 px-4">Estratégia</th>
                    <th className="py-3 px-4">Taxa 0 Acertos</th>
                    <th className="py-3 px-4">Média de Acertos</th>
                    <th className="py-3 px-4">Estabilidade</th>
                    <th className="py-3 px-4">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-900/30 text-xs text-slate-300">
                  {estrategias.map(est => (
                    <tr key={est.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-4 px-4 font-semibold text-white">{est.nome}</td>
                      <td className="py-4 px-4 font-bold text-purple-300 font-mono">{est.taxaZeroAcertos}%</td>
                      <td className="py-4 px-4 font-mono">{est.mediaAcertos}</td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-slate-800 rounded-full h-2 overflow-hidden">
                            <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-full" style={{ width: `${est.estabilidade}%` }} />
                          </div>
                          <span className="font-mono text-[11px]">{est.estabilidade}%</span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <button
                          onClick={() => {
                            setEstrategiaSelecionada(est.id);
                            setSubSecao('gerador');
                          }}
                          className="px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 rounded-lg font-semibold transition-all border border-purple-500/30"
                        >
                          Usar Estratégia
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SIMULADOR HISTÓRICO */}
      {subSecao === 'simulador' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-purple-900/30">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Play className="w-5 h-5 text-purple-400" />
                  <span>Simulador Walk-Forward Avançado</span>
                </h3>
                <p className="text-slate-400 text-xs mt-1">
                  Validação cronológica sem data leakage testando concursos passados passo a passo.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={estrategiaSelecionada}
                  onChange={(e) => setEstrategiaSelecionada(e.target.value as ZeroPontosStrategyId)}
                  className="bg-slate-800 border border-purple-500/30 rounded-xl px-4 py-2 text-white text-xs font-semibold focus:outline-none"
                >
                  {estrategias.map(est => <option key={est.id} value={est.id}>{est.nome}</option>)}
                </select>

                <select
                  value={janelaSimulacao}
                  onChange={(e) => setJanelaSimulacao(Number(e.target.value))}
                  className="bg-slate-800 border border-purple-500/30 rounded-xl px-4 py-2 text-white text-xs font-semibold focus:outline-none"
                >
                  <option value={100}>Últimos 100</option>
                  <option value={200}>Últimos 200</option>
                  <option value={500}>Últimos 500</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-500/30 text-center">
                <span className="text-xs text-purple-300 block font-semibold">Concursos Testados</span>
                <span className="text-2xl font-black text-white mt-1 block font-mono">{resultadoSimulacao.totalConcursos}</span>
              </div>
              <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-500/30 text-center">
                <span className="text-xs text-purple-300 block font-semibold">Zero Acertos</span>
                <span className="text-2xl font-black text-emerald-300 mt-1 block font-mono">{resultadoSimulacao.acertos0} ({resultadoSimulacao.percentualZero}%)</span>
              </div>
              <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-500/30 text-center">
                <span className="text-xs text-purple-300 block font-semibold">Média de Acertos</span>
                <span className="text-2xl font-black text-white mt-1 block font-mono">{resultadoSimulacao.mediaAcertos}</span>
              </div>
              <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-500/30 text-center">
                <span className="text-xs text-purple-300 block font-semibold">Melhor Resultado</span>
                <span className="text-2xl font-black text-yellow-300 mt-1 block font-mono">{resultadoSimulacao.melhorResultado} acertos</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RANKING */}
      {subSecao === 'ranking' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-yellow-400" />
              <span>Ranking Oficial das Estratégias Pro</span>
            </h3>
            <p className="text-slate-400 text-xs">
              Classificação baseada em taxa de zero acertos fora da amostra, estabilidade e consistência histórica.
            </p>

            <div className="space-y-3">
              {estrategias.map((est, idx) => (
                <div key={est.id} className="flex items-center justify-between p-4 rounded-2xl bg-slate-800/60 border border-purple-900/30">
                  <div className="flex items-center gap-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${idx === 0 ? 'bg-yellow-500 text-slate-950' : idx === 1 ? 'bg-slate-300 text-slate-950' : 'bg-purple-900 text-purple-200'}`}>
                      #{idx + 1}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{est.nome}</h4>
                      <p className="text-xs text-slate-400">{est.descricao}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black text-purple-300 font-mono">{est.taxaZeroAcertos}%</span>
                    <span className="text-[10px] text-slate-400 block">Taxa Zero Acertos</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* HISTÓRICO DE EXECUÇÕES */}
      {subSecao === 'historico' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <History className="w-5 h-5 text-purple-400" />
              <span>Histórico de Execuções Recentes</span>
            </h3>
            <p className="text-slate-400 text-xs">
              Registro de todas as execuções e gerações realizadas nesta sessão.
            </p>

            <div className="space-y-3">
              {historicoExecucoes.map(exec => (
                <div key={exec.id} className="p-4 rounded-2xl bg-slate-800/50 border border-purple-900/30 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white">{exec.estrategia}</span>
                    <span className="text-slate-400 block mt-0.5">Executado em: {exec.data}</span>
                  </div>
                  <div className="flex gap-1">
                    {exec.conjunto.map((d, i) => (
                      <span key={i} className="w-6 h-6 rounded bg-purple-950 text-purple-200 font-mono text-[10px] flex items-center justify-center border border-purple-500/30">
                        {String(d).padStart(2, '0')}
                      </span>
                    ))}
                    <span className="text-slate-400 self-center px-1">...</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
