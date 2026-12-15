/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Concurso,
  ConfiguracoesSistema,
  ExecucaoLog,
  JogoLotomania,
  ResultadoSimulacaoSalvo
} from './types';
import {
  CONFIGURACOES_PADRAO,
  carregarPreferenciaUI,
  inicializarStorageEMigrar,
  salvarConcursosDB,
  salvarConfiguracoesDB,
  salvarJogosDB,
  salvarLogsDB,
  salvarPreferenciaUI,
  salvarSimulacoesDB
} from './utils/storage';
import {
  mesclarConcursosCaixa,
  sincronizarConcursosCaixa,
  SyncCaixaResultado,
  SyncStatusUI
} from './utils/caixaSync';
import { Header } from './components/Header';
import { InicioTab } from './components/InicioTab';
import { ZeroPontosTab } from './components/ZeroPontosTab';
import { JogarTab } from './components/JogarTab';
import { ConferidorTab } from './components/ConferidorTab';
import { MeusJogosTab } from './components/MeusJogosTab';
import { HistoricoTab } from './components/HistoricoTab';
import { VolanteTab } from './components/VolanteTab';
import { ConfiguracoesTab } from './components/ConfiguracoesTab';
import { GeradorEspelhoTab } from './components/GeradorEspelhoTab';
import { OfflineIndicator } from './components/PWAInstallButton';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>(() =>
    carregarPreferenciaUI<string>('active_tab', 'inicio')
  );
  const [temaEscuro, setTemaEscuro] = useState<boolean>(() =>
    carregarPreferenciaUI<boolean>('tema_escuro', true)
  );

  const [dadosCarregados, setDadosCarregados] = useState<boolean>(false);
  const [concursos, setConcursos] = useState<Concurso[]>([]);
  const [jogosSalvos, setJogosSalvos] = useState<JogoLotomania[]>([]);
  const [logs, setLogs] = useState<ExecucaoLog[]>([]);
  const [simulacoes, setSimulacoes] = useState<ResultadoSimulacaoSalvo[]>([]);
  const [configuracoes, setConfiguracoes] = useState<ConfiguracoesSistema>(CONFIGURACOES_PADRAO);
  const [volanteAtual, setVolanteAtual] = useState<number[]>([]);
  const [jogoConferenciaId, setJogoConferenciaId] = useState<string | undefined>(undefined);
  const [syncStatus, setSyncStatus] = useState<SyncStatusUI>({ estado: 'ocioso' });

  const concursosRef = useRef<Concurso[]>([]);
  concursosRef.current = concursos;
  const autoSyncExecutadoRef = useRef<boolean>(false);

  const executarSincronizacaoCaixa = useCallback(
    async (opcoes?: {
      completo?: boolean;
      ultimos?: number;
      forcar?: boolean;
      baseInicial?: Concurso[];
    }): Promise<SyncCaixaResultado | null> => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus({
          estado: 'erro',
          mensagem: 'Sem conexão com a internet. Os dados locais no IndexedDB continuam disponíveis.'
        });
        return null;
      }

      setSyncStatus({
        estado: 'sincronizando',
        mensagem: 'Baixando concursos oficiais da Lotomania (Caixa)...'
      });

      try {
        const base = opcoes?.baseInicial ?? concursosRef.current;
        const res = await sincronizarConcursosCaixa(base, opcoes);

        let ultimoFinal = res.ultimoConcurso;
        if (res.novos > 0 || res.atualizados > 0) {
          setConcursos((prev) => {
            const mesclado = mesclarConcursosCaixa(prev, res.concursos);
            ultimoFinal = Math.max(ultimoFinal, mesclado.ultimoConcurso);
            return mesclado.concursos;
          });
          setConfiguracoes((prev) => ({
            ...prev,
            ultimaAtualizacaoHistorico: new Date().toISOString(),
            ultimoConcursoSincronizado: ultimoFinal
          }));
        } else if (res.ultimoConcurso > 0) {
          setConfiguracoes((prev) => ({
            ...prev,
            ultimoConcursoSincronizado: res.ultimoConcurso
          }));
        }

        setSyncStatus({
          estado: 'sucesso',
          mensagem: res.mensagem,
          fonte: res.fonte,
          ultimoConcurso: ultimoFinal
        });
        return res;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao sincronizar com a Caixa.';
        setSyncStatus({
          estado: 'erro',
          mensagem: `Falha ao baixar jogos da Caixa: ${msg}`
        });
        return null;
      }
    },
    []
  );

  // Aplica classe dark no documento
  useEffect(() => {
    if (temaEscuro) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    salvarPreferenciaUI('tema_escuro', temaEscuro);
  }, [temaEscuro]);

  useEffect(() => {
    salvarPreferenciaUI('active_tab', activeTab);
  }, [activeTab]);

  // Carrega dados do IndexedDB, migra dados legados e dispara sincronização automática Caixa
  useEffect(() => {
    let ativo = true;
    inicializarStorageEMigrar()
      .then((estado) => {
        if (!ativo) return;
        setConcursos(estado.concursos);
        setJogosSalvos(estado.jogos);
        setLogs(estado.logs);
        setSimulacoes(estado.simulacoes);
        setConfiguracoes(estado.configuracoes);
        setDadosCarregados(true);

        const autoAtiva = estado.configuracoes.sincronizacaoAutomatica !== false;
        const online = typeof navigator === 'undefined' ? true : navigator.onLine;
        if (autoAtiva && online && !autoSyncExecutadoRef.current) {
          autoSyncExecutadoRef.current = true;
          void executarSincronizacaoCaixa({
            completo: estado.concursos.length === 0,
            baseInicial: estado.concursos
          });
        }
      })
      .catch((err) => {
        console.error('Erro ao inicializar IndexedDB:', err);
        if (ativo) setDadosCarregados(true);
      });
    return () => {
      ativo = false;
    };
  }, [executarSincronizacaoCaixa]);

  // Persiste no IndexedDB após carregamento inicial
  useEffect(() => {
    if (!dadosCarregados) return;
    salvarConcursosDB(concursos).catch(console.error);
  }, [concursos, dadosCarregados]);

  useEffect(() => {
    if (!dadosCarregados) return;
    salvarJogosDB(jogosSalvos).catch(console.error);
  }, [jogosSalvos, dadosCarregados]);

  useEffect(() => {
    if (!dadosCarregados) return;
    salvarLogsDB(logs).catch(console.error);
  }, [logs, dadosCarregados]);

  useEffect(() => {
    if (!dadosCarregados) return;
    salvarSimulacoesDB(simulacoes).catch(console.error);
  }, [simulacoes, dadosCarregados]);

  useEffect(() => {
    if (!dadosCarregados) return;
    salvarConfiguracoesDB(configuracoes).catch(console.error);
  }, [configuracoes, dadosCarregados]);

  const irParaConferidor = (jogoId?: string) => {
    if (jogoId) setJogoConferenciaId(jogoId);
    setActiveTab('conferidor');
  };

  const registrarAtualizacaoHistorico = () => {
    setConfiguracoes(prev => ({
      ...prev,
      ultimaAtualizacaoHistorico: new Date().toISOString()
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07070d] text-slate-900 dark:text-slate-100 flex flex-col transition-colors selection:bg-purple-600 selection:text-white">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        temaEscuro={temaEscuro}
        alternarTema={() => setTemaEscuro(prev => !prev)}
      />

      <OfflineIndicator />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!dadosCarregados ? (
          <div className="space-y-4 py-12 max-w-2xl mx-auto">
            <div className="h-8 w-56 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
            <div className="h-36 bg-slate-200 dark:bg-slate-900 rounded-2xl animate-pulse" />
          </div>
        ) : (
          <>
            {activeTab === 'inicio' && (
              <InicioTab
                concursos={concursos}
                jogosSalvos={jogosSalvos}
                configuracoes={configuracoes}
                setActiveTab={setActiveTab}
                syncStatus={syncStatus}
                onSincronizarCaixa={() => void executarSincronizacaoCaixa({ completo: concursos.length === 0, forcar: true })}
              />
            )}
            {activeTab === 'zero-pontos' && (
              <ZeroPontosTab
                concursos={concursos}
                configuracoes={configuracoes}
                setConfiguracoes={setConfiguracoes}
                setSimulacoes={setSimulacoes}
                setLogs={setLogs}
                setActiveTab={setActiveTab}
              />
            )}
            {activeTab === 'jogar' && (
              <JogarTab
                concursos={concursos}
                configuracoes={configuracoes}
                setJogosSalvos={setJogosSalvos}
                setLogs={setLogs}
                setVolanteAtual={setVolanteAtual}
                setActiveTab={setActiveTab}
                onIrParaConferidor={irParaConferidor}
              />
            )}
            {activeTab === 'gerador-espelho' && (
              <GeradorEspelhoTab
                jogosSalvos={jogosSalvos}
                setJogosSalvos={setJogosSalvos}
                setVolanteAtual={setVolanteAtual}
                setActiveTab={setActiveTab}
              />
            )}
            {activeTab === 'conferidor' && (
              <ConferidorTab
                concursos={concursos}
                jogosSalvos={jogosSalvos}
                setJogosSalvos={setJogosSalvos}
                jogoInicialId={jogoConferenciaId}
              />
            )}
            {activeTab === 'meus-jogos' && (
              <MeusJogosTab
                jogosSalvos={jogosSalvos}
                setJogosSalvos={setJogosSalvos}
                setActiveTab={setActiveTab}
                setVolanteAtual={setVolanteAtual}
                onConferirJogo={irParaConferidor}
              />
            )}
            {activeTab === 'historico' && (
              <HistoricoTab
                concursos={concursos}
                setConcursos={setConcursos}
                onHistoricoAtualizado={registrarAtualizacaoHistorico}
                syncStatus={syncStatus}
                onSincronizarCaixa={executarSincronizacaoCaixa}
              />
            )}
            {activeTab === 'volante' && (
              <VolanteTab
                volanteAtual={volanteAtual}
                setVolanteAtual={setVolanteAtual}
                setJogosSalvos={setJogosSalvos}
                setActiveTab={setActiveTab}
              />
            )}
            {activeTab === 'configuracoes' && (
              <ConfiguracoesTab
                concursos={concursos}
                jogosSalvos={jogosSalvos}
                logs={logs}
                simulacoes={simulacoes}
                configuracoes={configuracoes}
                setConcursos={setConcursos}
                setJogosSalvos={setJogosSalvos}
                setLogs={setLogs}
                setSimulacoes={setSimulacoes}
                setConfiguracoes={setConfiguracoes}
                setActiveTab={setActiveTab}
                syncStatus={syncStatus}
                onSincronizarCaixa={() => void executarSincronizacaoCaixa({ completo: concursos.length === 0, forcar: true })}
              />
            )}
          </>
        )}
      </main>

      <footer className="bg-white dark:bg-[#0b0b14] border-t border-slate-200 dark:border-purple-900/30 py-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 ZERO PONTOS PRO. Análise estatística e simulação para Lotomania.</p>
          <p className="text-purple-600 dark:text-purple-400 font-semibold">
            Armazenamento independente IndexedDB · Validação Walk-Forward
          </p>
        </div>
      </footer>
    </div>
  );
}
