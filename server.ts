import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const CAIXA_OFICIAL_BASE = 'https://servicebus2.caixa.gov.br/portaldeloterias/api/lotomania';
const CAIXA_MIRROR_BASE = 'https://loteriascaixa-api.herokuapp.com/api/lotomania';
const CACHE_TTL_MS = 5 * 60 * 1000;

interface ConcursoNormalizado {
  numero: number;
  data: string;
  dezenas: number[];
  arrecadacao?: number;
  ganhadores20?: number;
  ganhadores0?: number;
  premio20?: number;
  status: 'oficial';
  atualizadoEm: string;
}

interface CacheHistoricoState {
  atualizadoEm: number;
  fonte: string;
  concursos: ConcursoNormalizado[];
}

let cacheHistorico: CacheHistoricoState | null = null;

function validarDataCalendario(dataStr: string): boolean {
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

function normalizarDataBRouISO(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const str = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return validarDataCalendario(str) ? str : null;
  }
  const brMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (brMatch) {
    const iso = `${brMatch[3]}-${brMatch[2].padStart(2, '0')}-${brMatch[1].padStart(2, '0')}`;
    return validarDataCalendario(iso) ? iso : null;
  }
  return null;
}

function normalizarConcursoUpstream(raw: unknown, agoraIso: string): ConcursoNormalizado | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;

  const numRaw = item.numero ?? item.concurso;
  const numero = typeof numRaw === 'number' ? numRaw : Number(numRaw);
  if (!Number.isInteger(numero) || numero <= 0) return null;

  const data = normalizarDataBRouISO(item.dataApuracao ?? item.data);
  if (!data) return null;

  const dezenasRaw = item.listaDezenas ?? item.dezenas;
  if (!Array.isArray(dezenasRaw)) return null;

  const dezenas = Array.from(
    new Set(
      dezenasRaw
        .map((d) => Number(d))
        .filter((n) => Number.isInteger(n) && n >= 0 && n <= 99)
    )
  ).sort((a, b) => a - b);

  if (dezenas.length !== 20) return null;

  let ganhadores20: number | undefined;
  let ganhadores0: number | undefined;
  let premio20: number | undefined;

  const rateios = Array.isArray(item.listaRateioPremio)
    ? item.listaRateioPremio
    : Array.isArray(item.premiacoes)
      ? item.premiacoes
      : [];

  for (const r of rateios) {
    if (!r || typeof r !== 'object') continue;
    const rec = r as Record<string, unknown>;
    const desc = String(rec.descricaoFaixa ?? rec.descricao ?? '').toLowerCase();
    const faixa = Number(rec.faixa);
    const ganhadores = Number(rec.numeroDeGanhadores ?? rec.ganhadores);
    const valor = Number(rec.valorPremio);

    if (faixa === 1 || desc.includes('20 acerto')) {
      if (Number.isFinite(ganhadores)) ganhadores20 = ganhadores;
      if (Number.isFinite(valor)) premio20 = valor;
    } else if (faixa === 7 || desc.includes('0 acerto')) {
      if (Number.isFinite(ganhadores)) ganhadores0 = ganhadores;
    }
  }

  const arrecadacaoRaw = Number(item.valorArrecadado);
  const arrecadacao = Number.isFinite(arrecadacaoRaw) && arrecadacaoRaw >= 0 ? arrecadacaoRaw : undefined;

  return {
    numero,
    data,
    dezenas,
    arrecadacao,
    ganhadores20,
    ganhadores0,
    premio20,
    status: 'oficial',
    atualizadoEm: agoraIso
  };
}

async function fetchJsonComTimeout(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'ZeroPontosPro/2.1 (+https://github.com/luiscadeira/ZERO-PONTOS-PRO)'
      },
      signal: controller.signal
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json') && !contentType.includes('text/plain')) {
      throw new Error(`Tipo de conteúdo inesperado: ${contentType}`);
    }
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

async function buscarConcursoOficial(numero?: number): Promise<{ concurso: ConcursoNormalizado; fonte: string }> {
  const agoraIso = new Date().toISOString();
  const sufixoOficial = numero ? `/${numero}` : '';
  const sufixoMirror = numero ? `/${numero}` : '/latest';

  // 1. Tenta API direta da Caixa
  try {
    const payload = await fetchJsonComTimeout(`${CAIXA_OFICIAL_BASE}${sufixoOficial}`, 5000);
    const norm = normalizarConcursoUpstream(payload, agoraIso);
    if (norm) {
      return { concurso: norm, fonte: 'Loterias Caixa (Direto)' };
    }
  } catch {
    // Fallback para espelho oficial Caixa abaixo
  }

  // 2. Fallback espelho oficial Caixa
  const payloadMirror = await fetchJsonComTimeout(`${CAIXA_MIRROR_BASE}${sufixoMirror}`, 8000);
  const normMirror = normalizarConcursoUpstream(payloadMirror, agoraIso);
  if (!normMirror) {
    throw new Error('Dados retornados não passaram na validação estrutural de 20 dezenas da Lotomania.');
  }
  return { concurso: normMirror, fonte: 'Base Oficial Caixa (Espelho)' };
}

async function obterHistoricoCompletoCaixa(forcarRefresh: boolean): Promise<CacheHistoricoState> {
  const agora = Date.now();
  if (!forcarRefresh && cacheHistorico && agora - cacheHistorico.atualizadoEm < CACHE_TTL_MS) {
    return cacheHistorico;
  }

  const rawList = await fetchJsonComTimeout(CAIXA_MIRROR_BASE, 15000);
  if (!Array.isArray(rawList)) {
    throw new Error('Formato inesperado ao consultar histórico oficial da Caixa.');
  }

  const agoraIso = new Date().toISOString();
  const mapa = new Map<number, ConcursoNormalizado>();

  for (const item of rawList) {
    const norm = normalizarConcursoUpstream(item, agoraIso);
    if (norm) {
      mapa.set(norm.numero, norm);
    }
  }

  const concursos = Array.from(mapa.values()).sort((a, b) => a.numero - b.numero);
  if (concursos.length === 0) {
    throw new Error('Nenhum concurso oficial válido retornado pela consulta.');
  }

  cacheHistorico = {
    atualizadoEm: agora,
    fonte: 'Loterias Caixa (Lotomania Oficial)',
    concursos
  };

  return cacheHistorico;
}

async function criarServidor() {
  const app = express();
  const httpServer = http.createServer(app);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, servico: 'ZERO PONTOS PRO API', timestamp: new Date().toISOString() });
  });

  app.get('/api/caixa/lotomania/ultimo', async (_req, res) => {
    try {
      const resultado = await buscarConcursoOficial();
      res.json({
        sucesso: true,
        fonte: resultado.fonte,
        concurso: resultado.concurso
      });
    } catch (err) {
      res.status(502).json({
        sucesso: false,
        erro: err instanceof Error ? err.message : 'Falha ao consultar último concurso oficial da Caixa.'
      });
    }
  });

  app.get('/api/caixa/lotomania/concurso/:numero', async (req, res) => {
    const numStr = String(req.params.numero || '').trim();
    if (!/^\d{1,6}$/.test(numStr) || Number(numStr) <= 0) {
      res.status(400).json({ sucesso: false, erro: 'Número de concurso inválido.' });
      return;
    }

    const numero = Number(numStr);
    try {
      const resultado = await buscarConcursoOficial(numero);
      res.json({
        sucesso: true,
        fonte: resultado.fonte,
        concurso: resultado.concurso
      });
    } catch (err) {
      res.status(502).json({
        sucesso: false,
        erro: err instanceof Error ? err.message : `Falha ao buscar concurso #${numero} da Caixa.`
      });
    }
  });

  app.get('/api/caixa/lotomania/historico', async (req, res) => {
    const desdeRaw = typeof req.query.desde === 'string' ? req.query.desde.trim() : '';
    const limiteRaw = typeof req.query.limite === 'string' ? req.query.limite.trim() : '';
    const force = req.query.force === '1' || req.query.force === 'true';

    const desde = /^\d{1,6}$/.test(desdeRaw) ? Number(desdeRaw) : 0;
    const limite = /^\d{1,5}$/.test(limiteRaw) ? Number(limiteRaw) : 0;

    try {
      const estado = await obterHistoricoCompletoCaixa(force);
      let filtrados = desde > 0
        ? estado.concursos.filter((c) => c.numero > desde)
        : estado.concursos;

      if (limite > 0 && filtrados.length > limite) {
        filtrados = filtrados.slice(-limite);
      }

      const ultimoDisponivel = estado.concursos[estado.concursos.length - 1]?.numero ?? 0;

      res.json({
        sucesso: true,
        fonte: estado.fonte,
        totalDisponivel: estado.concursos.length,
        ultimoConcursoDisponivel: ultimoDisponivel,
        quantidadeRetornada: filtrados.length,
        concursos: filtrados
      });
    } catch (err) {
      res.status(502).json({
        sucesso: false,
        erro: err instanceof Error ? err.message : 'Falha ao baixar histórico oficial da Caixa.'
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build de produção não encontrado. Execute npm run build.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ZERO PONTOS PRO servidor rodando em http://0.0.0.0:${PORT}`);
  });
}

criarServidor().catch((err) => {
  console.error('Erro fatal ao iniciar servidor:', err);
  process.exit(1);
});
