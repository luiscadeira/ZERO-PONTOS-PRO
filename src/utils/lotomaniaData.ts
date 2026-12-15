import * as XLSX from 'xlsx';
import { Concurso, ConcursoStatus } from '../types';

export const MENSAGEM_SEM_HISTORICO_OFICIAL = 'NENHUM HISTÓRICO OFICIAL CADASTRADO';

export interface ValidacaoConcursoResultado {
  valido: boolean;
  incompleto: boolean;
  erros: string[];
}

export interface ImportacaoItemPreview {
  linha: number;
  concurso?: Concurso;
  numeroRaw?: string;
  dataRaw?: string;
  dezenasRaw?: number[];
  categoria: 'valido' | 'duplicado' | 'incompleto' | 'invalido';
  erros: string[];
}

export interface ImportacaoPreviewResultado {
  formato: 'csv' | 'json' | 'excel';
  totalLido: number;
  validos: ImportacaoItemPreview[];
  duplicados: ImportacaoItemPreview[];
  incompletos: ImportacaoItemPreview[];
  invalidos: ImportacaoItemPreview[];
}

/**
 * Valida se uma string AAAA-MM-DD representa uma data real de calendário.
 */
export function validarDataCalendario(dataStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataStr)) return false;
  const [anoStr, mesStr, diaStr] = dataStr.split('-');
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);

  if (ano < 1999 || ano > 2100 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return false;
  }

  const dt = new Date(Date.UTC(ano, mes - 1, dia));
  return (
    dt.getUTCFullYear() === ano &&
    dt.getUTCMonth() === mes - 1 &&
    dt.getUTCDate() === dia
  );
}

/**
 * Converte formatos comuns de data (AAAA-MM-DD, DD/MM/AAAA, DD-MM-AAAA) para AAAA-MM-DD.
 */
export function normalizarData(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (!str) return null;

  // Já em AAAA-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return validarDataCalendario(str) ? str : null;
  }

  // DD/MM/AAAA ou DD-MM-AAAA
  const brMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (brMatch) {
    const dia = brMatch[1].padStart(2, '0');
    const mes = brMatch[2].padStart(2, '0');
    const ano = brMatch[3];
    const iso = `${ano}-${mes}-${dia}`;
    return validarDataCalendario(iso) ? iso : null;
  }

  // AAAA/MM/DD
  const isoSlashMatch = str.match(/^(\d{4})[\/](\d{1,2})[\/](\d{1,2})$/);
  if (isoSlashMatch) {
    const ano = isoSlashMatch[1];
    const mes = isoSlashMatch[2].padStart(2, '0');
    const dia = isoSlashMatch[3].padStart(2, '0');
    const iso = `${ano}-${mes}-${dia}`;
    return validarDataCalendario(iso) ? iso : null;
  }

  return null;
}

/**
 * Validador rigoroso de concurso da Lotomania.
 */
export function validarConcurso(concurso: Partial<Concurso>): ValidacaoConcursoResultado {
  const erros: string[] = [];
  let incompleto = false;

  if (
    typeof concurso.numero !== 'number' ||
    !Number.isInteger(concurso.numero) ||
    concurso.numero <= 0
  ) {
    erros.push('Número do concurso inválido.');
  }

  if (!concurso.data || !validarDataCalendario(concurso.data)) {
    erros.push('Data do concurso inválida (formato AAAA-MM-DD válido obrigatório).');
  }

  if (!Array.isArray(concurso.dezenas)) {
    erros.push('Lista de dezenas ausente.');
    incompleto = true;
  } else {
    if (concurso.dezenas.length < 20) {
      erros.push(`Registro incompleto: ${concurso.dezenas.length} de 20 dezenas informadas.`);
      incompleto = true;
    } else if (concurso.dezenas.length > 20) {
      erros.push(`Excesso de dezenas: ${concurso.dezenas.length} informadas (exige exatamente 20).`);
    }

    const unicas = new Set(concurso.dezenas);
    if (unicas.size !== concurso.dezenas.length) {
      erros.push('Existem dezenas duplicadas no concurso.');
    }

    for (const d of concurso.dezenas) {
      if (typeof d !== 'number' || !Number.isInteger(d) || d < 0 || d > 99) {
        erros.push(`Dezena inválida encontrada: "${d}". Dezenas devem ser inteiros entre 00 e 99.`);
        break;
      }
    }
  }

  return {
    valido: erros.length === 0,
    incompleto,
    erros
  };
}

export function ordenarConcursosCronologicamente(concursos: Concurso[]): Concurso[] {
  return [...concursos].sort((a, b) => {
    if (a.numero !== b.numero) return a.numero - b.numero;
    return a.data.localeCompare(b.data);
  });
}

/**
 * Retorna exclusivamente concursos oficialmente confirmados e válidos, ordenados cronologicamente.
 */
export function obterConcursosOficiais(concursos: Concurso[]): Concurso[] {
  return ordenarConcursosCronologicamente(
    concursos.filter(c => c.status === 'oficial' && validarConcurso(c).valido)
  );
}

function normalizarTextoCabecalho(valor: string): string {
  return valor
    .trim()
    .replace(/^["']|["']$/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

interface MapeamentoColunasTabular {
  headerRowIndex: number;
  numeroIdx: number;
  dataIdx: number;
  bolaIndices: number[];
  dezenasTextoIdx: number;
  arrecadacaoIdx: number;
  ganhadores20Idx: number;
  ganhadores0Idx: number;
  premio20Idx: number;
}

function extrairIndiceBola(headerNorm: string): number | null {
  const m = headerNorm.match(/^(?:bola|dezena|dez|dz|numero|num|b|d|n)[\s_-]*(\d{1,2})$/);
  if (m) {
    const idx = Number(m[1]);
    return idx >= 1 && idx <= 20 ? idx : null;
  }
  const ord = headerNorm.match(/^(\d{1,2})(?:a|ª)?\s*(?:bola|dezena)$/);
  if (ord) {
    const idx = Number(ord[1]);
    return idx >= 1 && idx <= 20 ? idx : null;
  }
  return null;
}

function detectarMapeamentoCabecalho(rows: string[][]): MapeamentoColunasTabular | null {
  const maxLinhasScan = Math.min(rows.length, 10);

  for (let r = 0; r < maxLinhasScan; r++) {
    const row = rows[r];
    if (!row || row.length < 2) continue;

    let numeroIdx = -1;
    let dataIdx = -1;
    let dezenasTextoIdx = -1;
    let arrecadacaoIdx = -1;
    let ganhadores20Idx = -1;
    let ganhadores0Idx = -1;
    let premio20Idx = -1;
    const bolasMap = new Map<number, number>();

    row.forEach((cell, colIdx) => {
      const h = normalizarTextoCabecalho(cell);
      if (!h) return;

      if (
        numeroIdx === -1 &&
        (h === 'concurso' || h === 'numero' || h === 'no' || h === 'nº' || h === 'conc' || h === 'conc.' || h === 'id')
      ) {
        numeroIdx = colIdx;
        return;
      }

      if (
        dataIdx === -1 &&
        (h === 'data' || h.startsWith('data sorteio') || h === 'data_sorteio' || h === 'datasorteio' || h.startsWith('data apuracao') || h === 'dt sorteio')
      ) {
        dataIdx = colIdx;
        return;
      }

      const numBola = extrairIndiceBola(h);
      if (numBola !== null && !bolasMap.has(numBola)) {
        bolasMap.set(numBola, colIdx);
        return;
      }

      if (dezenasTextoIdx === -1 && (h === 'dezenas' || h === 'numeros' || h === 'listadezenas')) {
        dezenasTextoIdx = colIdx;
        return;
      }

      if (arrecadacaoIdx === -1 && (h.includes('arrecadacao') || h.includes('arrecad'))) {
        arrecadacaoIdx = colIdx;
        return;
      }

      if (
        ganhadores20Idx === -1 &&
        (h.includes('ganhadores 20') || h === 'ganhadores20' || h === '20 acertos' || (h.includes('ganhadores') && h.includes('faixa 1')))
      ) {
        ganhadores20Idx = colIdx;
        return;
      }

      if (
        ganhadores0Idx === -1 &&
        (h.includes('ganhadores 0') || h === 'ganhadores0' || h === '0 acertos' || h === '0 acerto')
      ) {
        ganhadores0Idx = colIdx;
        return;
      }

      if (
        premio20Idx === -1 &&
        (h.includes('rateio 20') || h.includes('premio 20') || h === 'premio20')
      ) {
        premio20Idx = colIdx;
      }
    });

    const bolaIndices: number[] = [];
    for (let b = 1; b <= 20; b++) {
      const col = bolasMap.get(b);
      if (col !== undefined) bolaIndices.push(col);
    }

    // Só aceita como cabeçalho estruturado se identificou concurso + (20 bolas OU coluna dezenas OU coluna data)
    if (numeroIdx !== -1 && (bolaIndices.length === 20 || dezenasTextoIdx !== -1 || dataIdx !== -1)) {
      return {
        headerRowIndex: r,
        numeroIdx,
        dataIdx: dataIdx !== -1 ? dataIdx : numeroIdx + 1,
        bolaIndices,
        dezenasTextoIdx,
        arrecadacaoIdx,
        ganhadores20Idx,
        ganhadores0Idx,
        premio20Idx
      };
    }
  }

  return null;
}

function parseNumeroOpcional(raw: string | undefined, inteiro: boolean = false): number | undefined {
  if (!raw) return undefined;
  let limpo = raw.trim().replace(/^["']|["']$/g, '');
  if (!limpo) return undefined;

  // Remove prefixo R$ e espaços
  limpo = limpo.replace(/R\$/gi, '').replace(/\s+/g, '');

  // Formato brasileiro: "1.234.567,89" -> "1234567.89"
  if (limpo.includes(',')) {
    limpo = limpo.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    // Ex: "1.024" inteiro com separador de milhar
    limpo = limpo.replace(/\./g, '');
  }

  const val = Number(limpo);
  if (!Number.isFinite(val) || val < 0) return undefined;
  return inteiro ? Math.round(val) : val;
}

function extrairDezenasDeTokens(tokens: string[]): { dezenas: number[]; erroSintaxe?: string } {
  const dezenas: number[] = [];
  for (const tk of tokens) {
    const limpo = tk.trim();
    if (!limpo) continue;
    if (!/^\d{1,3}$/.test(limpo)) {
      return { dezenas, erroSintaxe: `Valor não numérico nas dezenas: "${limpo}".` };
    }
    dezenas.push(Number(limpo));
  }
  return { dezenas };
}

function avaliarLinhaTabular(
  colunas: string[],
  linhaNumero: number,
  numerosExistentes: Set<number>,
  numerosNoLote: Set<number>,
  mapeamento?: MapeamentoColunasTabular | null
): ImportacaoItemPreview {
  const limpas = colunas.map(c => c.trim().replace(/^["']|["']$/g, ''));

  const numeroIdx = mapeamento ? mapeamento.numeroIdx : 0;
  const dataIdx = mapeamento ? mapeamento.dataIdx : 1;

  const numeroRaw = limpas[numeroIdx] || '';
  const dataRaw = limpas[dataIdx] || '';
  const numero = /^\d+$/.test(numeroRaw) ? Number(numeroRaw) : NaN;
  const dataNormalizada = normalizarData(dataRaw);

  let dezenasRaw: number[] = [];
  let erroSintaxe: string | undefined;

  if (mapeamento && mapeamento.bolaIndices.length === 20) {
    const candidatas = mapeamento.bolaIndices.map(idx => limpas[idx] || '');
    const res = extrairDezenasDeTokens(candidatas);
    dezenasRaw = res.dezenas;
    erroSintaxe = res.erroSintaxe;
  } else if (mapeamento && mapeamento.dezenasTextoIdx !== -1) {
    const rawStr = limpas[mapeamento.dezenasTextoIdx] || '';
    const tokens = rawStr.split(/[\s,;|\-]+/).filter(Boolean);
    const res = extrairDezenasDeTokens(tokens);
    dezenasRaw = res.dezenas;
    erroSintaxe = res.erroSintaxe;
  } else if (limpas.length >= 22) {
    // Formato colunar: numero, data, d1..d20
    const candidatas = limpas.slice(2, 22);
    const res = extrairDezenasDeTokens(candidatas);
    dezenasRaw = res.dezenas;
    erroSintaxe = res.erroSintaxe;
  } else if (limpas.length === 3) {
    // Formato compacto: numero, data, "01 02 ... 20"
    const tokens = limpas[2].split(/[\s,;|\-]+/).filter(Boolean);
    const res = extrairDezenasDeTokens(tokens);
    dezenasRaw = res.dezenas;
    erroSintaxe = res.erroSintaxe;
  } else {
    const resto = limpas.slice(2).join(' ').split(/[\s,;|\-]+/).filter(Boolean);
    const res = extrairDezenasDeTokens(resto);
    dezenasRaw = res.dezenas;
    erroSintaxe = res.erroSintaxe;
  }

  const erros: string[] = [];
  if (erroSintaxe) erros.push(erroSintaxe);

  const candidato: Partial<Concurso> = {
    numero: Number.isInteger(numero) ? numero : undefined,
    data: dataNormalizada ?? undefined,
    dezenas: dezenasRaw
  };

  const validacao = validarConcurso(candidato);
  if (!validacao.valido) {
    erros.push(...validacao.erros);
  }

  if (erros.length > 0) {
    return {
      linha: linhaNumero,
      numeroRaw,
      dataRaw,
      dezenasRaw,
      categoria: validacao.incompleto ? 'incompleto' : 'invalido',
      erros
    };
  }

  if (numerosExistentes.has(numero) || numerosNoLote.has(numero)) {
    return {
      linha: linhaNumero,
      numeroRaw,
      dataRaw,
      dezenasRaw,
      categoria: 'duplicado',
      erros: [`Concurso #${numero} duplicado (já cadastrado ou repetido no arquivo).`]
    };
  }

  numerosNoLote.add(numero);

  const arrecadacao =
    mapeamento && mapeamento.arrecadacaoIdx !== -1
      ? parseNumeroOpcional(limpas[mapeamento.arrecadacaoIdx], false)
      : undefined;
  const ganhadores20 =
    mapeamento && mapeamento.ganhadores20Idx !== -1
      ? parseNumeroOpcional(limpas[mapeamento.ganhadores20Idx], true)
      : undefined;
  const ganhadores0 =
    mapeamento && mapeamento.ganhadores0Idx !== -1
      ? parseNumeroOpcional(limpas[mapeamento.ganhadores0Idx], true)
      : undefined;
  const premio20 =
    mapeamento && mapeamento.premio20Idx !== -1
      ? parseNumeroOpcional(limpas[mapeamento.premio20Idx], false)
      : undefined;

  const dezenasOrdenadas = [...dezenasRaw].sort((a, b) => a - b);
  return {
    linha: linhaNumero,
    numeroRaw,
    dataRaw,
    dezenasRaw: dezenasOrdenadas,
    categoria: 'valido',
    erros: [],
    concurso: {
      numero,
      data: dataNormalizada!,
      dezenas: dezenasOrdenadas,
      arrecadacao,
      ganhadores20,
      ganhadores0,
      premio20,
      status: 'importado_pendente',
      atualizadoEm: new Date().toISOString()
    }
  };
}

function splitCSVLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function detectarDelimitadorCSV(linhas: string[]): string {
  const amostra = linhas.slice(0, 5).join('\n');
  const counts = {
    ';': (amostra.match(/;/g) || []).length,
    ',': (amostra.match(/,/g) || []).length,
    '\t': (amostra.match(/\t/g) || []).length
  };
  if (counts[';'] >= counts[','] && counts[';'] >= counts['\t']) return ';';
  if (counts['\t'] >= counts[',']) return '\t';
  return ',';
}

function ehLinhaCabecalho(colunas: string[]): boolean {
  const primeira = (colunas[0] || '').trim().replace(/^["']|["']$/g, '').toLowerCase();
  return (
    primeira === 'concurso' ||
    primeira === 'numero' ||
    primeira === 'número' ||
    primeira === 'nº' ||
    primeira === 'id' ||
    !/^\d+$/.test(primeira)
  );
}

/**
 * Leitor dedicado e validador de arquivos CSV para pré-visualização (compatível com planilhas da Caixa).
 */
export function parseConcursosCSV(
  csvText: string,
  existentes: Concurso[] = []
): ImportacaoPreviewResultado {
  const linhas = csvText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0);

  const resultado: ImportacaoPreviewResultado = {
    formato: 'csv',
    totalLido: 0,
    validos: [],
    duplicados: [],
    incompletos: [],
    invalidos: []
  };

  if (linhas.length === 0) return resultado;

  const delimiter = detectarDelimitadorCSV(linhas);
  const matriz = linhas.map(l => splitCSVLine(l, delimiter));
  const mapeamento = detectarMapeamentoCabecalho(matriz);

  const existentesSet = new Set(existentes.map(c => c.numero));
  const loteSet = new Set<number>();

  let startIndex = mapeamento ? mapeamento.headerRowIndex + 1 : 0;
  if (!mapeamento && ehLinhaCabecalho(matriz[0])) {
    const firstLower = matriz[0][0].trim().toLowerCase();
    if (
      firstLower.includes('concurso') ||
      firstLower.includes('numero') ||
      firstLower.includes('número') ||
      firstLower.includes('sorteio') ||
      firstLower.includes('lotomania')
    ) {
      startIndex = 1;
    }
  }

  for (let i = startIndex; i < matriz.length; i++) {
    const cols = matriz[i];
    if (cols.every(c => !c.trim())) continue;
    resultado.totalLido++;
    const preview = avaliarLinhaTabular(cols, i + 1, existentesSet, loteSet, mapeamento);
    if (preview.categoria === 'valido') resultado.validos.push(preview);
    else if (preview.categoria === 'duplicado') resultado.duplicados.push(preview);
    else if (preview.categoria === 'incompleto') resultado.incompletos.push(preview);
    else resultado.invalidos.push(preview);
  }

  return resultado;
}

/**
 * Leitor dedicado e validador de arquivos JSON para pré-visualização.
 */
export function parseConcursosJSON(
  jsonText: string,
  existentes: Concurso[] = []
): ImportacaoPreviewResultado {
  const resultado: ImportacaoPreviewResultado = {
    formato: 'json',
    totalLido: 0,
    validos: [],
    duplicados: [],
    incompletos: [],
    invalidos: []
  };

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    resultado.totalLido = 1;
    resultado.invalidos.push({
      linha: 1,
      categoria: 'invalido',
      erros: [`JSON malformado: ${(err as Error).message}`]
    });
    return resultado;
  }

  const lista = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { concursos?: unknown[] }).concursos)
      ? (parsed as { concursos: unknown[] }).concursos
      : null;

  if (!lista) {
    resultado.totalLido = 1;
    resultado.invalidos.push({
      linha: 1,
      categoria: 'invalido',
      erros: ['Estrutura JSON inválida. Esperado um array de concursos ou objeto com propriedade "concursos".']
    });
    return resultado;
  }

  const existentesSet = new Set(existentes.map(c => c.numero));
  const loteSet = new Set<number>();

  lista.forEach((rawItem, idx) => {
    resultado.totalLido++;
    const item = (rawItem || {}) as Record<string, unknown>;
    const rawNum = item.numero ?? item.concurso;
    const numero = typeof rawNum === 'number' ? rawNum : typeof rawNum === 'string' && /^\d+$/.test(rawNum.trim()) ? Number(rawNum.trim()) : NaN;

    const rawData = item.data ?? item.dataApuracao ?? item.dataSorteio;
    const dataNorm = normalizarData(rawData);

    const rawDezenas = item.dezenas ?? item.listaDezenas ?? item.numeros;
    let dezenas: number[] = [];
    if (Array.isArray(rawDezenas)) {
      dezenas = rawDezenas.map(d => Number(d)).filter(n => !Number.isNaN(n));
    } else if (typeof rawDezenas === 'string') {
      dezenas = rawDezenas.split(/[\s,;|\-]+/).filter(Boolean).map(Number).filter(n => !Number.isNaN(n));
    }

    const candidato: Partial<Concurso> = {
      numero: Number.isInteger(numero) ? numero : undefined,
      data: dataNorm ?? undefined,
      dezenas
    };

    const val = validarConcurso(candidato);
    if (!val.valido) {
      const preview: ImportacaoItemPreview = {
        linha: idx + 1,
        numeroRaw: rawNum !== undefined ? String(rawNum) : '',
        dataRaw: rawData !== undefined ? String(rawData) : '',
        dezenasRaw: dezenas,
        categoria: val.incompleto ? 'incompleto' : 'invalido',
        erros: val.erros
      };
      if (preview.categoria === 'incompleto') resultado.incompletos.push(preview);
      else resultado.invalidos.push(preview);
      return;
    }

    if (existentesSet.has(numero) || loteSet.has(numero)) {
      resultado.duplicados.push({
        linha: idx + 1,
        numeroRaw: String(numero),
        dataRaw: dataNorm!,
        dezenasRaw: dezenas,
        categoria: 'duplicado',
        erros: [`Concurso #${numero} duplicado.`]
      });
      return;
    }

    loteSet.add(numero);
    const statusPermitido: ConcursoStatus =
      item.status === 'oficial' || item.status === 'manual' || item.status === 'importado_pendente'
        ? item.status
        : 'importado_pendente';

    resultado.validos.push({
      linha: idx + 1,
      numeroRaw: String(numero),
      dataRaw: dataNorm!,
      dezenasRaw: [...dezenas].sort((a, b) => a - b),
      categoria: 'valido',
      erros: [],
      concurso: {
        numero,
        data: dataNorm!,
        dezenas: [...dezenas].sort((a, b) => a - b),
        arrecadacao: typeof item.arrecadacao === 'number' ? item.arrecadacao : undefined,
        ganhadores20: typeof item.ganhadores20 === 'number' ? item.ganhadores20 : undefined,
        ganhadores0: typeof item.ganhadores0 === 'number' ? item.ganhadores0 : undefined,
        premio20: typeof item.premio20 === 'number' ? item.premio20 : undefined,
        status: statusPermitido,
        atualizadoEm: new Date().toISOString()
      }
    });
  });

  return resultado;
}

/**
 * Leitor dedicado e validador de arquivos Excel (.xlsx / .xls), incluindo planilhas oficiais das Loterias Caixa.
 */
export function parseConcursosExcel(
  buffer: ArrayBuffer,
  existentes: Concurso[] = []
): ImportacaoPreviewResultado {
  const resultado: ImportacaoPreviewResultado = {
    formato: 'excel',
    totalLido: 0,
    validos: [],
    duplicados: [],
    incompletos: [],
    invalidos: []
  };

  try {
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      resultado.totalLido = 1;
      resultado.invalidos.push({
        linha: 1,
        categoria: 'invalido',
        erros: ['Planilha Excel vazia (nenhuma aba encontrada).']
      });
      return resultado;
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: '' });
    if (rows.length === 0) return resultado;

    const matriz = rows.map(row => row.map(c => String(c ?? '')));
    const mapeamento = detectarMapeamentoCabecalho(matriz);

    const existentesSet = new Set(existentes.map(c => c.numero));
    const loteSet = new Set<number>();

    let startIndex = mapeamento ? mapeamento.headerRowIndex + 1 : 0;
    if (!mapeamento && ehLinhaCabecalho(matriz[0])) {
      const firstLower = matriz[0][0].trim().toLowerCase();
      if (
        firstLower.includes('concurso') ||
        firstLower.includes('numero') ||
        firstLower.includes('número') ||
        firstLower.includes('sorteio') ||
        firstLower.includes('lotomania')
      ) {
        startIndex = 1;
      }
    }

    for (let i = startIndex; i < matriz.length; i++) {
      const cols = matriz[i];
      if (cols.every(c => !c.trim())) continue;
      resultado.totalLido++;
      const preview = avaliarLinhaTabular(cols, i + 1, existentesSet, loteSet, mapeamento);
      if (preview.categoria === 'valido') resultado.validos.push(preview);
      else if (preview.categoria === 'duplicado') resultado.duplicados.push(preview);
      else if (preview.categoria === 'incompleto') resultado.incompletos.push(preview);
      else resultado.invalidos.push(preview);
    }
  } catch (err) {
    resultado.totalLido = 1;
    resultado.invalidos.push({
      linha: 1,
      categoria: 'invalido',
      erros: [`Erro ao ler arquivo Excel: ${(err as Error).message}`]
    });
  }

  return resultado;
}

/**
 * Exporta concursos em formato CSV padrão compatível com Excel e reimportação.
 */
export function exportarConcursosCSV(concursos: Concurso[]): string {
  const header = ['Concurso', 'Data', ...Array.from({ length: 20 }, (_, i) => `Bola${i + 1}`), 'Status'].join(';');
  const ordenados = ordenarConcursosCronologicamente(concursos);
  const lines = ordenados.map(c => {
    const dezenasFmt = c.dezenas.map(d => String(d).padStart(2, '0'));
    return [c.numero, c.data, ...dezenasFmt, c.status].join(';');
  });
  return [header, ...lines].join('\n');
}

const CABECALHO_MODELO_LOTOMANIA = [
  'Concurso',
  'Data Sorteio',
  ...Array.from({ length: 20 }, (_, i) => `Bola${i + 1}`),
  'Arrecadacao Total',
  'Ganhadores 20 acertos',
  'Ganhadores 0 acertos',
  'Rateio 20 acertos'
];

const LINHA_EXEMPLO_MODELO = [
  '2700',
  '15/12/2025',
  '02', '05', '11', '14', '19', '23', '28', '31', '36', '42',
  '47', '51', '56', '62', '68', '73', '79', '84', '90', '96',
  '5200000,00',
  '1',
  '2',
  '3450000,00'
];

/**
 * Gera modelo CSV pronto para preenchimento no formato padrão Loterias Caixa.
 */
export function gerarModeloImportacaoCSV(): string {
  return [
    CABECALHO_MODELO_LOTOMANIA.join(';'),
    LINHA_EXEMPLO_MODELO.join(';')
  ].join('\n');
}

/**
 * Gera planilha modelo Excel (.xlsx) no formato padrão Loterias Caixa.
 */
export function gerarModeloImportacaoExcel(): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    CABECALHO_MODELO_LOTOMANIA,
    LINHA_EXEMPLO_MODELO
  ]);
  XLSX.utils.book_append_sheet(wb, ws, 'Lotomania');
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
}
