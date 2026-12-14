import { Concurso, JogoLotomania, ExecucaoLog } from '../types';
import { HISTORICO_INICIAL } from './lotomaniaData';

const KEY_CONCURSOS = 'zero_pontos_pro_concursos_v2';
const KEY_JOGOS = 'zero_pontos_pro_jogos_v2';
const KEY_LOGS = 'zero_pontos_pro_logs_v2';

export function carregarConcursosStorage(): Concurso[] {
  try {
    const salvo = localStorage.getItem(KEY_CONCURSOS);
    if (salvo) {
      const parsed = JSON.parse(salvo);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return HISTORICO_INICIAL;
}

export function salvarConcursosStorage(concursos: Concurso[]): void {
  try {
    localStorage.setItem(KEY_CONCURSOS, JSON.stringify(concursos));
  } catch {
    // ignore
  }
}

export function carregarJogosStorage(): JogoLotomania[] {
  try {
    const salvo = localStorage.getItem(KEY_JOGOS);
    if (salvo) {
      const parsed = JSON.parse(salvo);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [
    {
      id: '1',
      nome: 'Modelo Zero Acertos 1',
      dezenas: Array.from({ length: 50 }, (_, i) => i * 2),
      complementares: Array.from({ length: 50 }, (_, i) => i * 2 + 1),
      dataCriacao: '2026-12-01',
      estrategiaOrigem: 'Frequência Histórica'
    }
  ];
}

export function salvarJogosStorage(jogos: JogoLotomania[]): void {
  try {
    localStorage.setItem(KEY_JOGOS, JSON.stringify(jogos));
  } catch {
    // ignore
  }
}

export function carregarLogsStorage(): ExecucaoLog[] {
  try {
    const salvo = localStorage.getItem(KEY_LOGS);
    if (salvo) {
      const parsed = JSON.parse(salvo);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function salvarLogsStorage(logs: ExecucaoLog[]): void {
  try {
    localStorage.setItem(KEY_LOGS, JSON.stringify(logs));
  } catch {
    // ignore
  }
}

export function exportarBackupJSON(concursos: Concurso[], jogos: JogoLotomania[], logs: ExecucaoLog[]): string {
  const dados = {
    versao: '2.0',
    dataBackup: new Date().toISOString(),
    concursos,
    jogos,
    logs
  };
  return JSON.stringify(dados, null, 2);
}

export function importarBackupJSON(jsonStr: string): { success: boolean; message: string; concursos?: Concurso[]; jogos?: JogoLotomania[] } {
  try {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || !Array.isArray(parsed.concursos) || !Array.isArray(parsed.jogos)) {
      return { success: false, message: 'Arquivo JSON inválido ou incompatível.' };
    }
    return {
      success: true,
      message: `${parsed.concursos.length} concursos e ${parsed.jogos.length} jogos importados com sucesso!`,
      concursos: parsed.concursos,
      jogos: parsed.jogos
    };
  } catch (e) {
    return { success: false, message: 'Erro ao processar JSON: ' + (e as Error).message };
  }
}
