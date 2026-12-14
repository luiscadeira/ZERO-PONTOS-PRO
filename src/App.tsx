/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Concurso, JogoLotomania } from './types';
import { carregarConcursosStorage, salvarConcursosStorage, carregarJogosStorage, salvarJogosStorage, carregarLogsStorage, salvarLogsStorage } from './utils/storage';
import { Header } from './components/Header';
import { InicioTab } from './components/InicioTab';
import { ZeroPontosTab } from './components/ZeroPontosTab';
import { JogarTab } from './components/JogarTab';
import { ConferidorTab } from './components/ConferidorTab';
import { MeusJogosTab } from './components/MeusJogosTab';
import { HistoricoTab } from './components/HistoricoTab';
import { VolanteTab } from './components/VolanteTab';
import { ConfiguracoesTab } from './components/ConfiguracoesTab';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('inicio');
  const [concursos, setConcursos] = useState<Concurso[]>(() => carregarConcursosStorage());
  const [jogosSalvos, setJogosSalvos] = useState<JogoLotomania[]>(() => carregarJogosStorage());
  const [volanteAtual, setVolanteAtual] = useState<number[]>([]);

  useEffect(() => {
    salvarConcursosStorage(concursos);
  }, [concursos]);

  useEffect(() => {
    salvarJogosStorage(jogosSalvos);
  }, [jogosSalvos]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-purple-600 selection:text-white">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'inicio' && <InicioTab concursos={concursos} setActiveTab={setActiveTab} />}
        {activeTab === 'zero-pontos' && <ZeroPontosTab concursos={concursos} setJogosSalvos={setJogosSalvos} setVolanteAtual={setVolanteAtual} setActiveTab={setActiveTab} />}
        {activeTab === 'jogar' && <JogarTab concursos={concursos} setJogosSalvos={setJogosSalvos} setVolanteAtual={setVolanteAtual} setActiveTab={setActiveTab} />}
        {activeTab === 'conferidor' && <ConferidorTab concursos={concursos} jogosSalvos={jogosSalvos} />}
        {activeTab === 'meus-jogos' && <MeusJogosTab jogosSalvos={jogosSalvos} setJogosSalvos={setJogosSalvos} setActiveTab={setActiveTab} setVolanteAtual={setVolanteAtual} />}
        {activeTab === 'historico' && <HistoricoTab concursos={concursos} setConcursos={setConcursos} />}
        {activeTab === 'volante' && <VolanteTab volanteAtual={volanteAtual} setVolanteAtual={setVolanteAtual} setJogosSalvos={setJogosSalvos} setActiveTab={setActiveTab} />}
        {activeTab === 'configuracoes' && <ConfiguracoesTab concursos={concursos} jogosSalvos={jogosSalvos} setConcursos={setConcursos} setJogosSalvos={setJogosSalvos} />}
      </main>

      <footer className="bg-slate-900 border-t border-purple-900/30 py-6 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 ZERO PONTOS PRO 2.0. Análise estatística e simulação avançada para Lotomania.</p>
          <p className="text-purple-400 font-semibold">Planejamento inteligente para buscar zero acertos!</p>
        </div>
      </footer>
    </div>
  );
}
