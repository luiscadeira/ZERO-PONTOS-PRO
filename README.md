# ZERO PONTOS PRO 2.0 🍀

Plataforma avançada de análise estatística, seleção de dezenas e simulação histórica para buscar exatamente **0 acertos** na Lotomania.

Repositório oficial: [https://github.com/luiscadeira/ZERO-PONTOS-PRO](https://github.com/luiscadeira/ZERO-PONTOS-PRO)

---

## 🎯 Sobre o Projeto

O **ZERO PONTOS PRO 2.0** é uma aplicação web independente desenvolvida em React 19, TypeScript, Vite e Tailwind CSS, projetada para explorar rigorosamente o universo de dezenas da Lotomania (00 a 99) com foco na busca de **zero acertos** (que na Lotomania premia de forma equivalente a 20 acertos).

---

## ✨ Principais Funcionalidades

- 🏆 **Módulo Zero Pontos Pro**:
  - **Painel de Desempenho**: Indicadores de frequência, atrasos, repetições e probabilidade hipergeométrica.
  - **Gerador Inteligente**: Constrói o *Conjunto A* (50 dezenas candidatas a não aparecer) e o *Conjunto B* (50 dezenas complementares) usando 6 estratégias matemáticas.
  - **Estratégias Inteligentes**: Frequência Histórica, Ausência e Atraso, Repetição, Distribuição por Quadrantes, Eliminação Complementar e Híbrida Inteligente.
  - **Simulador Walk-Forward**: Validação cronológica estrita sem vazamento de dados (*data leakage*).
  - **Ranking Real**: Classificação baseada estritamente em simulações Walk-Forward out-of-sample.

- 🎲 **Tela Jogar**: Página dedicada para gerar apostas individuais ou em lote, visualizar o volante com destaque para os conjuntos A e B, e salvar ou enviar diretamente ao volante.
- 🎯 **Volante Inteligente**: Grade compacta de 00 a 99 para montagem e conferência de apostas.
- 🔍 **Conferidor Automático**: Validação de apostas salvas contra concursos oficiais.
- 📚 **Histórico & Importação**: Gerenciamento completo de concursos, com suporte a importação JSON/CSV e cadastro manual.
- ⚙️ **Backup & Restauração**: Exportação e importação de backups completos em JSON.

---

## 🚀 Como Executar o Projeto Localmente

```bash
git clone https://github.com/luiscadeira/ZERO-PONTOS-PRO.git
cd ZERO-PONTOS-PRO
npm install
npm run dev
```

Acesse no navegador: `http://localhost:3000`

---

## 📜 Licença

Distribuído sob a licença Apache-2.0.
