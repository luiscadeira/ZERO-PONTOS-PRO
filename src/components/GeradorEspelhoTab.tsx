import React, { useState } from 'react';
import { JogoLotomania } from '../types';
import { Repeat, Copy, Check, Bookmark, ArrowRight, AlertTriangle } from 'lucide-react';

interface GeradorEspelhoTabProps {
  jogosSalvos: JogoLotomania[];
  setJogosSalvos: React.Dispatch<React.SetStateAction<JogoLotomania[]>>;
  setVolanteAtual: (dezenas: number[]) => void;
  setActiveTab: (tab: string) => void;
}

export function GeradorEspelhoTab({
  jogosSalvos,
  setJogosSalvos,
  setVolanteAtual,
  setActiveTab
}: GeradorEspelhoTabProps) {
  const [textoEntrada, setTextoEntrada] = useState<string>('');
  const [jogosGerados, setJogosGerados] = useState<{ id: string; nome: string; original: number[]; espelho: number[] }[]>([]);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const [copiadoTodos, setCopiadoTodos] = useState<boolean>(false);
  const [mensagem, setMensagem] = useState<{ texto: string; tipo: 'sucesso' | 'aviso' } | null>(null);

  const gerarEspelhos = () => {
    if (!textoEntrada.trim()) {
      setMensagem({ texto: 'Cole ao menos um jogo de 50 dezenas no campo abaixo.', tipo: 'aviso' });
      setTimeout(() => setMensagem(null), 3500);
      return;
    }

    const linhas = textoEntrada.split('\n').filter(l => l.trim().length > 0);
    const novosResultados: { id: string; nome: string; original: number[]; espelho: number[] }[] = [];

    linhas.forEach((linha, index) => {
      const dezenas = linha
        .split(/[\s,;-]+/)
        .map(s => parseInt(s.trim(), 10))
        .filter(n => !isNaN(n) && n >= 0 && n <= 99);

      const dezenasUnicas = Array.from(new Set(dezenas)).sort((a, b) => a - b);

      if (dezenasUnicas.length > 0) {
        const original50 = dezenasUnicas.slice(0, 50);
        const originalSet = new Set(original50);

        const espelho = Array.from({ length: 100 }, (_, i) => i)
          .filter(d => !originalSet.has(d))
          .sort((a, b) => a - b);

        novosResultados.push({
          id: `${Date.now()}-${index}`,
          nome: `Jogo ${index + 1} (Espelho)`,
          original: original50,
          espelho
        });
      }
    });

    setJogosGerados(novosResultados);
    setMensagem({ texto: `${novosResultados.length} espelho(s) gerado(s) com sucesso.`, tipo: 'sucesso' });
    setTimeout(() => setMensagem(null), 3000);
  };

  const copiarTexto = async (texto: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(texto);
        return;
      }
    } catch {
      // ignore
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

  const copiarEspelho = async (id: string, espelho: number[]) => {
    await copiarTexto(espelho.map(d => String(d).padStart(2, '0')).join(' '));
    setCopiadoId(id);
    setTimeout(() => setCopiadoId(null), 2500);
  };

  const copiarTodosEspelhos = async () => {
    if (jogosGerados.length === 0) return;
    const texto = jogosGerados
      .map(item => item.espelho.map(d => String(d).padStart(2, '0')).join(' '))
      .join('\n');
    await copiarTexto(texto);
    setCopiadoTodos(true);
    setTimeout(() => setCopiadoTodos(false), 2500);
  };

  const salvarEspelhoEmMeusJogos = (item: { nome: string; original: number[]; espelho: number[] }) => {
    const novoJogo: JogoLotomania = {
      id: Date.now().toString(),
      nome: item.nome,
      dezenas: item.espelho,
      complementares: item.original,
      dataCriacao: new Date().toISOString().split('T')[0],
      estrategiaOrigem: 'Estratégia: Inversão - Espelho'
    };
    setJogosSalvos(prev => [novoJogo, ...prev]);
    setMensagem({ texto: `"${item.nome}" salvo com sucesso em Meus Jogos.`, tipo: 'sucesso' });
    setTimeout(() => setMensagem(null), 3500);
  };

  const enviarParaVolante = (dezenas: number[]) => {
    setVolanteAtual(dezenas);
    setActiveTab('volante');
  };

  const carregarJogoSalvoNoCampo = (jogo: JogoLotomania) => {
    const texto = jogo.dezenas.map(d => String(d).padStart(2, '0')).join(' ');
    setTextoEntrada(prev => (prev ? `${prev}\n${texto}` : texto));
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Repeat className="w-7 h-7 text-purple-500" />
          <span>Gerador de Aposta-Espelho</span>
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-1">
          Cole seus jogos de Lotomania abaixo para gerar instantaneamente o espelho (as 50 dezenas complementares).
        </p>
      </div>

      {mensagem && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 ${
            mensagem.tipo === 'sucesso'
              ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
              : 'bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-200'
          }`}
        >
          {mensagem.tipo === 'sucesso' ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{mensagem.texto}</span>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900/95 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Colar Jogos para Gerar Espelho</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Cole um jogo por linha (ex: 01 03 05 ...).</p>
          </div>
          {jogosSalvos.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-purple-700 dark:text-purple-300">Carregar dos salvos:</span>
              <select
                onChange={(e) => {
                  const jogo = jogosSalvos.find(j => j.id === e.target.value);
                  if (jogo) carregarJogoSalvoNoCampo(jogo);
                  e.target.value = '';
                }}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-purple-500/30 rounded-xl px-3 py-1.5 text-slate-900 dark:text-white text-xs"
              >
                <option value="">Selecione um jogo...</option>
                {jogosSalvos.map(j => (
                  <option key={j.id} value={j.id}>{j.nome}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <textarea
          value={textoEntrada}
          onChange={(e) => setTextoEntrada(e.target.value)}
          placeholder="Cole seus jogos aqui (um por linha)..."
          rows={5}
          className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-purple-500/30 rounded-xl p-4 text-slate-900 dark:text-white text-xs font-mono"
        />

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setTextoEntrada('')}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
          >
            Limpar Campo
          </button>
          <button
            type="button"
            onClick={gerarEspelhos}
            className="flex items-center gap-2 px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs shadow"
          >
            <Repeat className="w-4 h-4" />
            <span>GERAR ESPELHOS</span>
          </button>
        </div>
      </div>

      {jogosGerados.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Espelhos Gerados ({jogosGerados.length})</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">Inversão exata para 50 dezenas complementares</span>
            </div>
            <button
              type="button"
              onClick={copiarTodosEspelhos}
              className="flex items-center gap-1.5 px-4 py-2 bg-purple-600/15 hover:bg-purple-600/25 text-purple-700 dark:text-purple-200 rounded-xl border border-purple-500/40 text-xs font-bold"
            >
              {copiadoTodos ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              <span>{copiadoTodos ? 'Todos Copiados!' : `Copiar Todos os Jogos (${jogosGerados.length})`}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {jogosGerados.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 border border-slate-200 dark:border-purple-900/40 space-y-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-purple-900/30">
                    <div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">{item.nome}</h4>
                      <span className="text-xs text-slate-500 dark:text-slate-400">Espelho de {item.original.length} dezenas</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copiarEspelho(item.id, item.espelho)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-purple-700 dark:text-purple-300 border border-slate-300 dark:border-purple-500/30 text-xs font-bold"
                    >
                      {copiadoId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiadoId === item.id ? 'Copiado!' : 'Copiar'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-10 gap-1 py-4">
                    {item.espelho.map((dez) => (
                      <div
                        key={dez}
                        className="py-1.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-500/30 text-center text-xs font-bold text-indigo-800 dark:text-indigo-200 tabular-nums"
                      >
                        {String(dez).padStart(2, '0')}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-purple-900/30">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">50 dezenas</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => salvarEspelhoEmMeusJogos(item)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-700 dark:text-emerald-300 rounded-lg border border-emerald-500/40 text-xs font-semibold"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>Salvar Jogo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => enviarParaVolante(item.espelho)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600/15 hover:bg-purple-600/25 text-purple-700 dark:text-purple-300 rounded-lg border border-purple-500/30 text-xs font-semibold"
                    >
                      <span>Volante</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
