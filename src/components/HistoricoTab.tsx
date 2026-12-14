import React, { useState } from 'react';
import { Concurso, ConcursoStatus } from '../types';
import { validarConcurso } from '../utils/lotomaniaData';
import { History, Search, Calendar, Trophy, Upload, PlusCircle, CheckCircle, AlertTriangle, FileText } from 'lucide-react';

interface HistoricoTabProps {
  concursos: Concurso[];
  setConcursos: React.Dispatch<React.SetStateAction<Concurso[]>>;
}

export function HistoricoTab({ concursos, setConcursos }: HistoricoTabProps) {
  const [busca, setBusca] = useState<string>('');
  const [modoManual, setModoManual] = useState<boolean>(false);
  const [novoNumero, setNovoNumero] = useState<number>(3011);
  const [novaData, setNovaData] = useState<string>(new Date().toISOString().split('T')[0]);
  const [novasDezenasStr, setNovasDezenasStr] = useState<string>('');
  const [mensagem, setMensagem] = useState<{ texto: string; tipo: 'sucesso' | 'erro' } | null>(null);

  const concursosFiltrados = concursos
    .filter(c => c.numero.toString().includes(busca) || c.data.includes(busca))
    .sort((a, b) => b.numero - a.numero);

  const cadastrarManual = (e: React.FormEvent) => {
    e.preventDefault();
    const dezenas = novasDezenasStr
      .split(/[\s,]+/)
      .map(s => parseInt(s.trim(), 10))
      .filter(n => !isNaN(n));

    const novoConcurso: Partial<Concurso> = {
      numero: Number(novoNumero),
      data: novaData,
      dezenas,
      status: 'manual'
    };

    const validacao = validarConcurso(novoConcurso);
    if (!validacao.valido) {
      setMensagem({ texto: validacao.erros.join(' '), tipo: 'erro' });
      return;
    }

    setConcursos(prev => [...prev, novoConcurso as Concurso]);
    setMensagem({ texto: `Concurso #${novoNumero} cadastrado manualmente com sucesso!`, tipo: 'sucesso' });
    setModoManual(false);
    setNovasDezenasStr('');
  };

  const importarJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (Array.isArray(json)) {
          let importados = 0;
          const novos = [...concursos];
          for (const item of json) {
            const val = validarConcurso(item);
            if (val.valido) {
              if (!novos.some(c => c.numero === item.numero)) {
                novos.push({ ...item, status: 'importado_pendente' });
                importados++;
              }
            }
          }
          setConcursos(novos);
          setMensagem({ texto: `${importados} concursos importados e marcados como aguardando validação!`, tipo: 'sucesso' });
        }
      } catch (err) {
        setMensagem({ texto: 'Erro ao ler arquivo JSON: ' + (err as Error).message, tipo: 'erro' });
      }
    };
    reader.readAsText(file);
  };

  const statusBadge = (status?: ConcursoStatus) => {
    switch (status) {
      case 'oficial':
        return <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/40"><CheckCircle className="w-3 h-3" /> Oficial</span>;
      case 'importado_pendente':
        return <span className="inline-flex items-center gap-1 text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/40"><AlertTriangle className="w-3 h-3" /> Pendente Validação</span>;
      case 'manual':
        return <span className="inline-flex items-center gap-1 text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-500/40"><FileText className="w-3 h-3" /> Manual</span>;
      default:
        return <span className="inline-flex items-center gap-1 text-[10px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">Desconhecido</span>;
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <History className="w-7 h-7 text-purple-400" />
            <span>Histórico Oficial & Gerenciamento de Concursos</span>
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Consulte sorteios, importe novos resultados via JSON/CSV ou cadastre concursos manualmente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 px-4 py-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 rounded-xl border border-purple-500/30 text-xs font-semibold cursor-pointer transition-all">
            <Upload className="w-4 h-4 text-pink-400" />
            <span>Importar JSON/CSV</span>
            <input type="file" accept=".json,.csv" onChange={importarJSON} className="hidden" />
          </label>
          <button
            onClick={() => setModoManual(!modoManual)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-all shadow"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Cadastrar Manual</span>
          </button>
        </div>
      </div>

      {mensagem && (
        <div className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2 ${mensagem.tipo === 'sucesso' ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-200' : 'bg-red-500/20 border border-red-500/40 text-red-200'}`}>
          <span>{mensagem.texto}</span>
        </div>
      )}

      {/* Formulário de Cadastro Manual */}
      {modoManual && (
        <form onSubmit={cadastrarManual} className="bg-slate-900/95 rounded-3xl p-6 sm:p-8 border border-purple-900/40 shadow-xl space-y-4 animate-fadeIn">
          <h3 className="text-lg font-bold text-white">Cadastrar Novo Concurso Manualmente</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-purple-300 mb-1">Número do Concurso</label>
              <input
                type="number"
                value={novoNumero}
                onChange={(e) => setNovoNumero(Number(e.target.value))}
                className="w-full bg-slate-800 border border-purple-500/30 rounded-xl px-4 py-2.5 text-white text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-purple-300 mb-1">Data</label>
              <input
                type="date"
                value={novaData}
                onChange={(e) => setNovaData(e.target.value)}
                className="w-full bg-slate-800 border border-purple-500/30 rounded-xl px-4 py-2.5 text-white text-xs"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-purple-300 mb-1">20 Dezenas (separadas por vírgula ou espaço, 00 a 99)</label>
            <textarea
              value={novasDezenasStr}
              onChange={(e) => setNovasDezenasStr(e.target.value)}
              placeholder="Ex: 03, 12, 18, 25, 31, 38, 42, 49, 53, 58, 62, 67, 71, 75, 80, 84, 88, 92, 95, 99"
              rows={3}
              className="w-full bg-slate-800 border border-purple-500/30 rounded-xl p-4 text-white text-xs font-mono"
              required
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModoManual(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs">Cancelar</button>
            <button type="submit" className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs">Salvar Concurso</button>
          </div>
        </form>
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-purple-400" />
          <input
            type="text"
            placeholder="Buscar por concurso ou data..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full bg-slate-900 border border-purple-500/30 rounded-xl pl-10 pr-4 py-2.5 text-white text-xs focus:outline-none focus:border-purple-500"
          />
        </div>
        <span className="text-xs text-slate-400">{concursos.length} concursos carregados</span>
      </div>

      <div className="space-y-4">
        {concursosFiltrados.slice(0, 50).map((concurso) => (
          <div
            key={concurso.numero}
            className="bg-slate-900/90 rounded-2xl p-6 border border-purple-900/40 shadow-xl space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-purple-900/30">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-white">Concurso #{concurso.numero}</h3>
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Calendar className="w-3.5 h-3.5 text-purple-400" /> {concurso.data}
                </span>
                {statusBadge(concurso.status)}
              </div>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {concurso.dezenas.map((dez) => (
                <div
                  key={dez}
                  className="aspect-square rounded-xl bg-purple-950/40 border border-purple-500/20 flex flex-col items-center justify-center text-purple-200 font-bold text-xs sm:text-sm tabular-nums"
                >
                  {String(dez).padStart(2, '0')}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
