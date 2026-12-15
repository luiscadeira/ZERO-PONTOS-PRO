import React from 'react';
import {
  Trophy,
  CheckSquare,
  Bookmark,
  History,
  Target,
  Settings,
  Clover,
  PlayCircle,
  BarChart3,
  Repeat,
  Sun,
  Moon
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  temaEscuro: boolean;
  alternarTema: () => void;
}

export function Header({ activeTab, setActiveTab, temaEscuro, alternarTema }: HeaderProps) {
  const navItems = [
    { id: 'inicio', label: 'Início', icon: Clover },
    { id: 'zero-pontos', label: 'Análise Pro', icon: BarChart3 },
    { id: 'jogar', label: 'Jogar', icon: PlayCircle },
    { id: 'gerador-espelho', label: 'Espelho', icon: Repeat },
    { id: 'conferidor', label: 'Conferidor', icon: CheckSquare },
    { id: 'meus-jogos', label: 'Meus Jogos', icon: Bookmark },
    { id: 'historico', label: 'Histórico', icon: History },
    { id: 'volante', label: 'Volante', icon: Target },
    { id: 'configuracoes', label: 'Ajustes', icon: Settings }
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-[#0b0b14]/95 backdrop-blur-md border-b border-slate-200 dark:border-purple-900/40 text-slate-900 dark:text-white transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('inicio')}
          className="flex items-center gap-3 text-left shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-xl"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-700 via-purple-600 to-indigo-600 flex items-center justify-center shadow-md shadow-purple-600/20">
            <Trophy className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="block text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              ZERO PONTOS PRO
            </span>
            <span className="hidden sm:block text-[11px] text-slate-500 dark:text-purple-300/75 whitespace-nowrap">
              Lotomania · Estatística &amp; Walk-Forward
            </span>
          </div>
        </button>

        {/* Desktop Navigation Links */}
        <nav
          aria-label="Navegação principal"
          className="hidden xl:flex items-center gap-1 bg-slate-100 dark:bg-slate-900/80 p-1 rounded-xl border border-slate-200 dark:border-purple-900/30"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-purple-600 dark:text-purple-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={alternarTema}
            aria-label={temaEscuro ? 'Ativar modo claro' : 'Ativar modo escuro'}
            title={temaEscuro ? 'Ativar modo claro' : 'Ativar modo escuro'}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-purple-900/40 text-slate-700 dark:text-purple-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            {temaEscuro ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('jogar')}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-md shadow-purple-600/20 transition-all whitespace-nowrap shrink-0"
          >
            <PlayCircle className="w-4 h-4" />
            <span>Jogar</span>
          </button>
        </div>
      </div>

      {/* Tablet & Mobile Nav Bar */}
      <div className="xl:hidden flex items-center gap-1 bg-slate-50/95 dark:bg-[#08080f]/95 border-t border-slate-200 dark:border-purple-900/30 px-2 py-1.5 overflow-x-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
