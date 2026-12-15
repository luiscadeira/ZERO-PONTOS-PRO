import {
  Concurso,
  ConfiguracoesSistema,
  ExecucaoLog,
  JogoLotomania,
  ResultadoSimulacaoSalvo
} from '../types';
import { validarConcurso } from './lotomaniaData';

const DB_NAME = 'ZeroPontosProDB';
const DB_VERSION = 1;

export const STORE_CONCURSOS = 'concursos';
export const STORE_JOGOS = 'jogos';
export const STORE_LOGS = 'logs';
export const STORE_SIMULACOES = 'simulacoes';
export const STORE_CONFIG = 'configuracoes';

// Chaves legadas da v2.0 para migração única (nunca usar localStorage.clear())
const LEGACY_KEY_CONCURSOS = 'zero_pontos_pro_concursos_v2';
const LEGACY_KEY_JOGOS = 'zero_pontos_pro_jogos_v2';
const LEGACY_KEY_LOGS = 'zero_pontos_pro_logs_v2';

// Prefixo exclusivo de preferências visuais simples no LocalStorage
const UI_PREF_PREFIX = 'zpp_ui_';

export const CONFIGURACOES_PADRAO: ConfiguracoesSistema = {
  key: 'sistema',
  janelaPadrao: 200,
  pesosHibridos: {
    freqWeight: 0.3,
    atrasoWeight: 0.25,
    repWeight: 0.25,
    quadWeight: 0.2
  },
  sincronizacaoAutomatica: true
};

function getIDB(): IDBFactory | null {
  if (typeof globalThis !== 'undefined' && 'indexedDB' in globalThis && globalThis.indexedDB) {
    return globalThis.indexedDB;
  }
  return null;
}

export function abrirBancoDados(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const idb = getIDB();
    if (!idb) {
      reject(new Error('IndexedDB indisponível neste ambiente.'));
      return;
    }

    const request = idb.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_CONCURSOS)) {
        db.createObjectStore(STORE_CONCURSOS, { keyPath: 'numero' });
      }
      if (!db.objectStoreNames.contains(STORE_JOGOS)) {
        db.createObjectStore(STORE_JOGOS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_LOGS)) {
        db.createObjectStore(STORE_LOGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SIMULACOES)) {
        db.createObjectStore(STORE_SIMULACOES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CONFIG)) {
        db.createObjectStore(STORE_CONFIG, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Erro ao abrir IndexedDB.'));
  });
}

async function lerTodosStore<T>(storeName: string): Promise<T[]> {
  const db = await abrirBancoDados();
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    } catch (err) {
      db.close();
      reject(err);
    }
  });
}

async function substituirStore<T>(storeName: string, itens: T[]): Promise<void> {
  const db = await abrirBancoDados();
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of itens) {
        store.put(item);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    } catch (err) {
      db.close();
      reject(err);
    }
  });
}

async function putItemStore<T>(storeName: string, item: T): Promise<void> {
  const db = await abrirBancoDados();
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    } catch (err) {
      db.close();
      reject(err);
    }
  });
}

async function deleteItemStore(storeName: string, key: IDBValidKey): Promise<void> {
  const db = await abrirBancoDados();
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    } catch (err) {
      db.close();
      reject(err);
    }
  });
}

/**
 * Detecta se um concurso veio da antiga geração pseudoaleatória v2.0 (seed 42, 510 itens de #2501 a #3010).
 * Assim preservamos concursos reais importados ou cadastrados manualmente e descartamos apenas os fictícios antigos.
 */
function gerarAssinaturaPrimeiroConcursoFake(): number[] {
  let seed = 42;
  const random = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const nums = Array.from({ length: 100 }, (_, idx) => idx);
  for (let j = nums.length - 1; j > 0; j--) {
    const k = Math.floor(random() * (j + 1));
    [nums[j], nums[k]] = [nums[k], nums[j]];
  }
  return nums.slice(0, 20).sort((a, b) => a - b);
}

function ehHistoricoFicticioLegado(concursos: Concurso[]): boolean {
  if (concursos.length !== 510) return false;
  const primeiro = concursos[0];
  const ultimo = concursos[concursos.length - 1];
  if (primeiro?.numero !== 2501 || ultimo?.numero !== 3010) return false;
  const assinatura = gerarAssinaturaPrimeiroConcursoFake();
  return (
    primeiro.dezenas.length === 20 &&
    primeiro.dezenas.every((d, idx) => d === assinatura[idx])
  );
}

// ========================
// CRUD: CONCURSOS
// ========================
export async function carregarConcursosDB(): Promise<Concurso[]> {
  try {
    const lista = await lerTodosStore<Concurso>(STORE_CONCURSOS);
    return lista.sort((a, b) => a.numero - b.numero);
  } catch (err) {
    console.error('Erro ao carregar concursos do IndexedDB:', err);
    return [];
  }
}

export async function salvarConcursosDB(concursos: Concurso[]): Promise<void> {
  // Garante unicidade por número de concurso (sem duplicar registros)
  const mapa = new Map<number, Concurso>();
  for (const c of concursos) {
    mapa.set(c.numero, c);
  }
  await substituirStore(STORE_CONCURSOS, Array.from(mapa.values()));
}

export async function adicionarOuAtualizarConcursoDB(concurso: Concurso): Promise<void> {
  await putItemStore(STORE_CONCURSOS, concurso);
}

export async function excluirConcursoDB(numero: number): Promise<void> {
  await deleteItemStore(STORE_CONCURSOS, numero);
}

// ========================
// CRUD: JOGOS SALVOS
// ========================
export async function carregarJogosDB(): Promise<JogoLotomania[]> {
  try {
    return await lerTodosStore<JogoLotomania>(STORE_JOGOS);
  } catch (err) {
    console.error('Erro ao carregar jogos do IndexedDB:', err);
    return [];
  }
}

export async function salvarJogosDB(jogos: JogoLotomania[]): Promise<void> {
  const mapa = new Map<string, JogoLotomania>();
  for (const j of jogos) {
    mapa.set(j.id, j);
  }
  await substituirStore(STORE_JOGOS, Array.from(mapa.values()));
}

export async function adicionarOuAtualizarJogoDB(jogo: JogoLotomania): Promise<void> {
  await putItemStore(STORE_JOGOS, jogo);
}

export async function excluirJogoDB(id: string): Promise<void> {
  await deleteItemStore(STORE_JOGOS, id);
}

// ========================
// CRUD: LOGS DE EXECUÇÃO
// ========================
export async function carregarLogsDB(): Promise<ExecucaoLog[]> {
  try {
    const logs = await lerTodosStore<ExecucaoLog>(STORE_LOGS);
    return logs.sort((a, b) => b.dataHora.localeCompare(a.dataHora));
  } catch (err) {
    console.error('Erro ao carregar logs do IndexedDB:', err);
    return [];
  }
}

export async function salvarLogsDB(logs: ExecucaoLog[]): Promise<void> {
  const mapa = new Map<string, ExecucaoLog>();
  for (const l of logs) {
    mapa.set(l.id, l);
  }
  await substituirStore(STORE_LOGS, Array.from(mapa.values()));
}

export async function adicionarLogDB(log: ExecucaoLog): Promise<void> {
  await putItemStore(STORE_LOGS, log);
}

// ========================
// CRUD: SIMULAÇÕES
// ========================
export async function carregarSimulacoesDB(): Promise<ResultadoSimulacaoSalvo[]> {
  try {
    const sims = await lerTodosStore<ResultadoSimulacaoSalvo>(STORE_SIMULACOES);
    return sims.sort((a, b) => b.dataExecucao.localeCompare(a.dataExecucao));
  } catch (err) {
    console.error('Erro ao carregar simulações do IndexedDB:', err);
    return [];
  }
}

export async function salvarSimulacaoDB(sim: ResultadoSimulacaoSalvo): Promise<void> {
  await putItemStore(STORE_SIMULACOES, sim);
}

export async function salvarSimulacoesDB(sims: ResultadoSimulacaoSalvo[]): Promise<void> {
  const mapa = new Map<string, ResultadoSimulacaoSalvo>();
  for (const s of sims) {
    mapa.set(s.id, s);
  }
  await substituirStore(STORE_SIMULACOES, Array.from(mapa.values()));
}

// ========================
// CRUD: CONFIGURAÇÕES
// ========================
export async function carregarConfiguracoesDB(): Promise<ConfiguracoesSistema> {
  try {
    const lista = await lerTodosStore<ConfiguracoesSistema>(STORE_CONFIG);
    const encontrado = lista.find(c => c.key === 'sistema');
    if (encontrado) return encontrado;
  } catch (err) {
    console.error('Erro ao carregar configurações do IndexedDB:', err);
  }
  return CONFIGURACOES_PADRAO;
}

export async function salvarConfiguracoesDB(config: ConfiguracoesSistema): Promise<void> {
  await putItemStore(STORE_CONFIG, { ...config, key: 'sistema' });
}

// ========================
// MIGRAÇÃO DO LOCALSTORAGE PARA INDEXEDDB
// ========================
export interface EstadoInicialCarregado {
  concursos: Concurso[];
  jogos: JogoLotomania[];
  logs: ExecucaoLog[];
  simulacoes: ResultadoSimulacaoSalvo[];
  configuracoes: ConfiguracoesSistema;
  migradoDoLocalStorage: boolean;
}

export async function inicializarStorageEMigrar(): Promise<EstadoInicialCarregado> {
  let migrado = false;

  // Carrega o que já existe no IndexedDB
  let concursos = await carregarConcursosDB();
  let jogos = await carregarJogosDB();
  let logs = await carregarLogsDB();
  const simulacoes = await carregarSimulacoesDB();
  const configuracoes = await carregarConfiguracoesDB();

  // Verifica dados legados no localStorage
  if (typeof localStorage !== 'undefined') {
    try {
      const legacyJogosRaw = localStorage.getItem(LEGACY_KEY_JOGOS);
      if (legacyJogosRaw) {
        const parsedJogos = JSON.parse(legacyJogosRaw);
        if (Array.isArray(parsedJogos) && parsedJogos.length > 0) {
          const mapaJogos = new Map<string, JogoLotomania>(jogos.map(j => [j.id, j]));
          for (const j of parsedJogos) {
            if (j && j.id && Array.isArray(j.dezenas) && !mapaJogos.has(j.id)) {
              const jSet = new Set<number>(j.dezenas);
              const comp = Array.isArray(j.complementares) && j.complementares.length === 50
                ? j.complementares
                : Array.from({ length: 100 }, (_, i) => i).filter(d => !jSet.has(d));
              mapaJogos.set(j.id, { ...j, complementares: comp });
            }
          }
          jogos = Array.from(mapaJogos.values());
          await salvarJogosDB(jogos);
          migrado = true;
        }
        localStorage.removeItem(LEGACY_KEY_JOGOS);
      }

      const legacyConcursosRaw = localStorage.getItem(LEGACY_KEY_CONCURSOS);
      if (legacyConcursosRaw) {
        const parsedConcursos = JSON.parse(legacyConcursosRaw);
        if (Array.isArray(parsedConcursos) && parsedConcursos.length > 0) {
          // Descarta apenas o bloco 100% fictício da v2.0; preserva concursos reais/manuais
          if (!ehHistoricoFicticioLegado(parsedConcursos)) {
            const mapaConcursos = new Map<number, Concurso>(concursos.map(c => [c.numero, c]));
            for (const c of parsedConcursos) {
              if (c && validarConcurso(c).valido && !mapaConcursos.has(c.numero)) {
                mapaConcursos.set(c.numero, c);
              }
            }
            concursos = Array.from(mapaConcursos.values()).sort((a, b) => a.numero - b.numero);
            await salvarConcursosDB(concursos);
            migrado = true;
          }
        }
        localStorage.removeItem(LEGACY_KEY_CONCURSOS);
      }

      const legacyLogsRaw = localStorage.getItem(LEGACY_KEY_LOGS);
      if (legacyLogsRaw) {
        const parsedLogs = JSON.parse(legacyLogsRaw);
        if (Array.isArray(parsedLogs) && parsedLogs.length > 0) {
          const mapaLogs = new Map<string, ExecucaoLog>(logs.map(l => [l.id, l]));
          for (const l of parsedLogs) {
            if (l && l.id && !mapaLogs.has(l.id)) {
              mapaLogs.set(l.id, l);
            }
          }
          logs = Array.from(mapaLogs.values()).sort((a, b) => b.dataHora.localeCompare(a.dataHora));
          await salvarLogsDB(logs);
          migrado = true;
        }
        localStorage.removeItem(LEGACY_KEY_LOGS);
      }
    } catch (err) {
      console.error('Erro durante migração do localStorage:', err);
    }
  }

  return {
    concursos,
    jogos,
    logs,
    simulacoes,
    configuracoes,
    migradoDoLocalStorage: migrado
  };
}

// ========================
// PREFERÊNCIAS SIMPLES DE UI (LOCALSTORAGE)
// ========================
export function carregarPreferenciaUI<T>(chave: string, padrao: T): T {
  try {
    if (typeof localStorage === 'undefined') return padrao;
    const raw = localStorage.getItem(`${UI_PREF_PREFIX}${chave}`);
    if (raw === null) return padrao;
    return JSON.parse(raw) as T;
  } catch {
    return padrao;
  }
}

export function salvarPreferenciaUI<T>(chave: string, valor: T): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(`${UI_PREF_PREFIX}${chave}`, JSON.stringify(valor));
  } catch {
    // ignore
  }
}

/**
 * Limpeza seletiva exclusiva dos dados do ZERO PONTOS PRO.
 * Nunca utiliza localStorage.clear().
 */
export async function limparDadosSeletivo(opcoes: {
  concursos?: boolean;
  jogos?: boolean;
  logs?: boolean;
  simulacoes?: boolean;
  preferencias?: boolean;
}): Promise<void> {
  if (opcoes.concursos) await substituirStore(STORE_CONCURSOS, []);
  if (opcoes.jogos) await substituirStore(STORE_JOGOS, []);
  if (opcoes.logs) await substituirStore(STORE_LOGS, []);
  if (opcoes.simulacoes) await substituirStore(STORE_SIMULACOES, []);

  if (opcoes.preferencias && typeof localStorage !== 'undefined') {
    const chavesParaRemover: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith(UI_PREF_PREFIX) || k.startsWith('zero_pontos_pro_'))) {
        chavesParaRemover.push(k);
      }
    }
    for (const k of chavesParaRemover) {
      localStorage.removeItem(k);
    }
  }
}

// ========================
// BACKUP E RESTAURAÇÃO JSON
// ========================
export function exportarBackupJSON(
  concursos: Concurso[],
  jogos: JogoLotomania[],
  logs: ExecucaoLog[],
  simulacoes: ResultadoSimulacaoSalvo[] = [],
  configuracoes: ConfiguracoesSistema = CONFIGURACOES_PADRAO
): string {
  const dados = {
    aplicativo: 'ZERO PONTOS PRO',
    versao: '2.1',
    dataBackup: new Date().toISOString(),
    concursos,
    jogos,
    logs,
    simulacoes,
    configuracoes
  };
  return JSON.stringify(dados, null, 2);
}

export interface ResultadoImportacaoBackup {
  success: boolean;
  message: string;
  concursos?: Concurso[];
  jogos?: JogoLotomania[];
  logs?: ExecucaoLog[];
  simulacoes?: ResultadoSimulacaoSalvo[];
  configuracoes?: ConfiguracoesSistema;
  errosIgnorados?: number;
}

export function importarBackupJSON(jsonStr: string): ResultadoImportacaoBackup {
  try {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object') {
      return { success: false, message: 'Arquivo JSON inválido.' };
    }
    if (!Array.isArray(parsed.concursos) || !Array.isArray(parsed.jogos)) {
      return { success: false, message: 'Estrutura incompatível: campos "concursos" e "jogos" são obrigatórios.' };
    }

    let errosIgnorados = 0;
    const concursosValidosMap = new Map<number, Concurso>();

    for (const c of parsed.concursos) {
      const val = validarConcurso(c);
      if (val.valido) {
        const status = c.status === 'oficial' || c.status === 'importado_pendente' || c.status === 'manual' || c.status === 'invalido'
          ? c.status
          : 'importado_pendente';
        concursosValidosMap.set(c.numero, { ...c, status });
      } else {
        errosIgnorados++;
      }
    }

    const jogosValidosMap = new Map<string, JogoLotomania>();
    for (const j of parsed.jogos) {
      if (
        j &&
        typeof j.id === 'string' &&
        typeof j.nome === 'string' &&
        Array.isArray(j.dezenas) &&
        j.dezenas.length === 50 &&
        new Set(j.dezenas).size === 50 &&
        j.dezenas.every((d: unknown) => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 99)
      ) {
        const setD = new Set<number>(j.dezenas);
        const comp = Array.isArray(j.complementares) && j.complementares.length === 50
          ? [...j.complementares].sort((a: number, b: number) => a - b)
          : Array.from({ length: 100 }, (_, i) => i).filter(d => !setD.has(d));

        jogosValidosMap.set(j.id, {
          ...j,
          dezenas: [...j.dezenas].sort((a: number, b: number) => a - b),
          complementares: comp
        });
      } else {
        errosIgnorados++;
      }
    }

    const concursosRestaurados = Array.from(concursosValidosMap.values()).sort((a, b) => a.numero - b.numero);
    const jogosRestaurados = Array.from(jogosValidosMap.values());
    const logsRestaurados = Array.isArray(parsed.logs) ? parsed.logs : [];
    const simulacoesRestauradas = Array.isArray(parsed.simulacoes) ? parsed.simulacoes : [];
    const configRestaurada = parsed.configuracoes && parsed.configuracoes.pesosHibridos
      ? parsed.configuracoes
      : CONFIGURACOES_PADRAO;

    return {
      success: true,
      message: `${concursosRestaurados.length} concursos e ${jogosRestaurados.length} jogos validados e restaurados${errosIgnorados > 0 ? ` (${errosIgnorados} registros inválidos ignorados)` : ''}.`,
      concursos: concursosRestaurados,
      jogos: jogosRestaurados,
      logs: logsRestaurados,
      simulacoes: simulacoesRestauradas,
      configuracoes: configRestaurada,
      errosIgnorados
    };
  } catch (e) {
    return { success: false, message: 'Erro ao processar JSON: ' + (e as Error).message };
  }
}
