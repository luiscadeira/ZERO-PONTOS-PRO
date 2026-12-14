/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { HISTORICO_LOTOMANIA } from './utils/lotomaniaData';
import { JogoLotomania } from './types';
import { Header } from './components/Header';
import { InicioTab } from './components/InicioTab';
import { ConferidorTab } from './components/ConferidorTab';
import { MeusJogosTab } from './components/MeusJogosTab';
import { HistoricoTab } from './components/HistoricoTab';
import { VolanteTab } from './components/VolanteTab';
import { ZeroPontosTab } from './components/ZeroPontosTab';
import { ConfiguracoesTab } from './components/ConfiguracoesTab';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('inicio');
  const [jogosSalvos, setJogosSalvos] = useState<JogoLotomania[]>(() => {
    try {
      const salvo = localStorage.getItem('lotomania_jogos_salvos');
      if (salvo) return JSON.parse(salvo);
    } catch {
      // ignore
    }
    return [
      {
        id: '1',
        nome: 'Jogo Modelo 0 Pontos',
        dezenas: Array.from({ length: 50 }, (_, i) => i * 2), // 50 dezenas pares
        dataCriacao: '2026-12-01',
        estrategiaOrigem: 'Frequência Histórica'
      }
    ];
  });

  const [volanteAtual, setVolanteAtual] = useState<number[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem('lotomania_jogos_salvos', JSON.stringify(jogosSalvos));
    } catch {
      // ignore
    }
  }, [jogosSalvos]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-purple-600 selection:text-white">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'inicio' && <InicioTab concursos={HISTORICO_LOTOMANIA} setActiveTab={setActiveTab} />}
        {activeTab === 'conferidor' && <ConferidorTab concursos={HISTORICO_LOTOMANIA} jogosSalvos={jogosSalvos} />}
        {activeTab === 'meus-jogos' && <MeusJogosTab jogosSalvos={jogosSalvos} setJogosSalvos={setJogosSalvos} setActiveTab={setActiveTab} setVolanteAtual={setVolanteAtual} />}
        {activeTab === 'historico' && <HistoricoTab concursos={HISTORICO_LOTOMANIA} />}
        {activeTab === 'volante' && <VolanteTab volanteAtual={volanteAtual} setVolanteAtual={setVolanteAtual} setJogosSalvos={setJogosSalvos} setActiveTab={setActiveTab} />}
        {activeTab === 'zero-pontos' && <ZeroPontosTab concursos={HISTORICO_LOTOMANIA} setJogosSalvos={setJogosSalvos} setVolanteAtual={setVolanteAtual} setActiveTab={setActiveTab} />}
        {activeTab === 'configuracoes' && <ConfiguracoesTab />}
      </main>

      <footer className="bg-slate-900 border-t border-purple-900/30 py-6 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Lotomania - Zero Pontos Pro. Análise estatística e simulação avançada.</p>
          <p className="text-purple-400 font-semibold">Planejamento inteligente para jogar melhor!</p>
        </div>
      </footer>
    </div>
  );
}
