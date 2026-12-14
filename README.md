# Lotomania - Zero Pontos Pro 🍀

Ferramenta avançada de análise estatística, seleção de dezenas e simulação histórica projetada para buscar exatamente **0 acertos** na Lotomania.

---

## 🎯 Sobre o Projeto

A **Lotomania - Zero Pontos Pro** é uma aplicação web de alta performance desenvolvida em React, TypeScript e Tailwind CSS que transforma a forma como apostadores analisam o universo de dezenas da Lotomania (00 a 99). 

O objetivo principal é explorar estatisticamente as dezenas que maximizam a probabilidade de **não acertar nenhum número**, aproveitando a regra da Lotomania onde fazer zero pontos premia o apostador de forma equivalente a fazer 20 pontos.

---

## ✨ Principais Funcionalidades

- 🏆 **Módulo Zero Pontos Pro**:
  - **Painel de Análise**: Indicadores independentes de frequência histórica, atrasos atuais, repetições e distribuição geométrica.
  - **Gerador Inteligente**: Constrói o *Conjunto A* (50 dezenas principais) e o *Conjunto B* (50 dezenas complementares) com base em 6 estratégias analíticas.
  - **Estratégias Avançadas**: Frequência Histórica, Ausência e Atraso, Repetição, Distribuição por Quadrantes, Eliminação Complementar e Estratégia Híbrida Inteligente.
  - **Simulador Walk-Forward Avançado**: Simula os últimos concursos de forma cronológica estrita, sem vazamento de dados (*data leakage*).
  - **Ranking das Estratégias**: Classificação automática baseada na taxa de zero acertos fora da amostra e estabilidade.

- 🎯 **Volante Inteligente**:
  - Grade interativa de 00 a 99 para montagem e conferência de apostas de 50 dezenas, com opção de preenchimento automático ("Surpresinha").

- 🔍 **Conferidor Automático**:
  - Validação instantânea de jogos salvos contra qualquer concurso oficial da Lotomania (incluindo o Concurso 3010 de 11/12/2026).

- 📚 **Histórico Oficial de Concursos**:
  - Consulta completa ao histórico de sorteios com suporte a busca por número ou data.

---

## 🛠️ Tecnologias Utilizadas

- **React 19** & **TypeScript**
- **Tailwind CSS v4** & **Lucide React**
- **Vite** & **Express**

---

## 🚀 Como Executar o Projeto Localmente

1. Clone o repositório:
```bash
git clone https://github.com/luiscadeira/Lotomania.git
cd Lotomania
```

2. Instale as dependências:
```bash
npm install
```

3. Inicie o servidor de desenvolvimento:
```bash
npm run dev
```

4. Acesse no navegador:
```text
http://localhost:3000
```

---

## 📜 Licença

Distribuído sob a licença Apache-2.0. Consulte o arquivo `LICENSE` para mais detalhes.
