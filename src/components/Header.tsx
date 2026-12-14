import React from 'react';
import { Sparkles, Trophy, CheckSquare, Bookmark, History, Target, Settings, Clover, PlayCircle, BarChart3 } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function Header({ activeTab, setActiveTab }: HeaderProps) {
  const navItems = [
    { id: 'inicio', label: 'Início', icon: Clover },
    { id: 'zero-pontos', label: 'Análise Pro', icon: BarChart3 },
    { id: 'jogar', label: 'Jogar', icon: PlayCircle, badge: 'NOVO' },
    { id: 'conferidor', label: 'Conferidor', icon: CheckSquare },
    { id: 'meus-jogos', label: 'Meus Jogos', icon: Bookmark },
    { id: 'historico', label: 'Histórico & Importação', icon: History },
    { id: 'volante', label: 'Volante', icon: Target },
    { id: 'configuracoes', label: 'Configurações', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur border-b border-purple-900/40 text-white shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Brand Wordmark: ZERO PONTOS PRO (Lotomania) */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('inicio')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/25">
            <Trophy className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
              ZERO PONTOS PRO <span className="text-[10px] bg-purple-500/30 text-purple-300 px-2 py-0.5 rounded-full font-semibold border border-purple-500/40">2.0</span>
            </h1>
            <p className="text-[11px] text-purple-300/80 hidden sm:block">Lotomania · Análise Estatística & Simulação Walk-Forward</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-800/60 p-1.5 rounded-xl border border-purple-900/30">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 relative ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-900/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-purple-400'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full shadow">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Primary Action */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('jogar')}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/30 transition-all transform hover:scale-[1.02] whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4 text-pink-200" />
            <span>Gerar Jogos</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <div className="lg:hidden flex items-center justify-around bg-slate-950/90 border-t border-purple-900/30 px-2 py-2 overflow-x-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-medium transition-all whitespace-nowrap shrink-0 ${
                isActive ? 'text-purple-400 bg-purple-950/50' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
