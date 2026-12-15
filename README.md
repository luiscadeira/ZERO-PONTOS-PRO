# ZERO PONTOS PRO 2.1 🍀

Plataforma estatística avançada de análise, simulação Walk-Forward em Web Worker e geração inteligente de dezenas para buscar exatamente **0 acertos** na Lotomania — construída com React 19, TypeScript, Vite, IndexedDB e suporte completo a **PWA Offline**.

Repositório oficial: [https://github.com/luiscadeira/ZERO-PONTOS-PRO](https://github.com/luiscadeira/ZERO-PONTOS-PRO)

---

## 📸 Capturas de Tela

### Painel Inicial & Situação do Histórico Oficial
![Tela Inicial — ZERO PONTOS PRO](./docs/screenshots/inicio.jpg)

### Análise Estatística, Matriz 10x10 & Simulador Walk-Forward
![Análise Pro & Walk-Forward](./docs/screenshots/analise-walkforward.jpg)

### Tela Jogar — Geração de 50 Dezenas e Conjunto Espelho
![Jogar & Volante Complementar](./docs/screenshots/jogar-volante.jpg)

### Conferidor em Lote, Aposta-Espelho & Importação Oficial Caixa
![Conferidor em Lote & Histórico](./docs/screenshots/conferidor-lote.jpg)

---

## ✨ Principais Recursos da Versão 2.1

- 🗄️ **Persistência Robusta com IndexedDB (`ZeroPontosProDB`)**:
  - Stores dedicadas para `concursos`, `jogos`, `logs`, `simulacoes` e `configuracoes`.
  - Migração automática e segura de jogos salvos legados, sem uso de `localStorage.clear()` e sem preenchimento artificial com sorteios fictícios.
- 📊 **Motor Estatístico & Probabilidade Hipergeométrica Exata (`BigInt`)**:
  - Cálculo exato de $P(X=k) = \frac{\binom{50}{k}\binom{50}{20-k}}{\binom{100}{20}}$ via `BigInt` (`1 em 11.372.636` para 0 acertos).
  - Análise real em matriz **10×10** (`00–99` por linhas, colunas, quadrantes Q1–Q4 e moldura/miolo), intervalos reais entre ocorrências e repetições consecutivas (`repeticoes10`).
  - Otimização conjunta complementar na estratégia **Eliminação Complementar** e pesos configuráveis testáveis fora da amostra na estratégia **Híbrida Inteligente**.
- ⚡ **Simulador Walk-Forward Cronológico em Web Worker**:
  - Execução assíncrona fora da thread principal (`src/workers/walkForwardWorker.ts`) com separação estrita entre **Treinamento**, **Validação** e **Teste fora da amostra** (sem vazamento futuro).
  - Ranking real das 6 estratégias exibindo `AGUARDANDO VALIDAÇÃO HISTÓRICA` quando há menos de 30 concursos oficiais confirmados.
- 📥 **Sincronização Automática Oficial Loterias Caixa + Planilhas (`.xlsx`, `.csv`, `.json`)**:
  - Proxy backend (`server.ts`) baixa automaticamente novos concursos e o histórico oficial completo da Lotomania diretamente para o IndexedDB com validação rigorosa de 20 dezenas (`00–99`).
  - Leitor inteligente com detecção automática de cabeçalhos das planilhas da Caixa (`Concurso`, `Data Sorteio`, `Bola1`–`Bola20`, arrecadação, ganhadores e rateio), pré-visualização antes de gravar e botões para baixar **Modelo CSV** e **Modelo Excel (.xlsx)**.
- ✅ **Conferidor Individual, Manual & em Lote + Gerador Espelho**:
  - **Conferência em Lote**: compara todos os jogos salvos simultaneamente contra qualquer concurso disponível, ranqueia por menor pontuação (`0 acertos` em destaque), exibe pontuação da **Aposta-Espelho** ($acertos + espelho = 20$) e registra todo o lote no IndexedDB.
  - **Gerador Espelho**: converte apostas em lote ou jogos salvos para o conjunto complementar (`- Espelho`).
- 📱 **Progressive Web App (PWA) Instalável & Offline**:
  - Service Worker com cache offline via `vite-plugin-pwa`, manifesto completo, ícones adaptáveis e banner automático de status offline.

---

## 🛠️ Stack Tecnológica

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + Lucide Icons
- **Build & PWA**: Vite 8 + `vite-plugin-pwa` (Workbox)
- **Planilhas**: SheetJS (`xlsx`)
- **Testes**: Vitest + `fake-indexeddb`

---

## 🚀 Como Executar Localmente

```bash
git clone https://github.com/luiscadeira/ZERO-PONTOS-PRO.git
cd ZERO-PONTOS-PRO
npm install
npm run dev
```

Acesse no navegador: `http://localhost:3000`

### Scripts Disponíveis

```bash
npm run test    # Executa a suíte de testes unitários (Vitest + fake-indexeddb)
npm run lint    # Verificação estática de tipos (tsc --noEmit)
npm run build   # Gera o bundle de produção + Service Worker PWA em dist/
```

---

## 📜 Licença

Distribuído sob a licença Apache-2.0.
