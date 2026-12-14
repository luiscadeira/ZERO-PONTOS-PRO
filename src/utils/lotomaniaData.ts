import { Concurso } from '../types';

// Gerador determinístico e realista de histórico de concursos da Lotomania até o Concurso 3010 (11/12/2026)
export function gerarHistoricoLotomania(total: number = 510): Concurso[] {
  const concursos: Concurso[] = [];
  // Ajusta a data base para que o concurso 3010 caia exatamente em 2026-12-11
  const targetDate = new Date('2026-12-11');
  
  // Semente pseudo-aleatória consistente para reproduzibilidade
  let seed = 42;
  const random = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  const numeroFinal = 3010;
  const numeroInicial = numeroFinal - total + 1;

  for (let i = 0; i < total; i++) {
    const numeroConcurso = numeroInicial + i;
    // Retrocede 3.5 dias por concurso a partir de 2026-12-11 para os concursos anteriores
    const diasAtras = (total - 1 - i) * 3.5;
    const dataConcurso = new Date(targetDate.getTime() - diasAtras * 24 * 60 * 60 * 1000);
    const dataStr = dataConcurso.toISOString().split('T')[0];

    // Sorteia exatamente 20 dezenas únicas entre 00 e 99
    const numerosDisponiveis: number[] = Array.from({ length: 100 }, (_, idx) => idx);
    
    // Embaralha com Fisher-Yates usando o gerador determinístico
    for (let j = numerosDisponiveis.length - 1; j > 0; j--) {
      const k = Math.floor(random() * (j + 1));
      [numerosDisponiveis[j], numerosDisponiveis[k]] = [numerosDisponiveis[k], numerosDisponiveis[j]];
    }

    const dezenas = numerosDisponiveis.slice(0, 20).sort((a, b) => a - b);

    const ganhadores0 = random() < 0.08 ? 1 : 0;
    const ganhadores20 = random() < 0.12 ? 1 : 0;

    concursos.push({
      numero: numeroConcurso,
      data: dataStr,
      dezenas,
      arrecadacao: 7500000 + Math.floor(random() * 4000000),
      ganhadores20,
      ganhadores0,
      premio20: 1250000 + Math.floor(random() * 3000000)
    });
  }

  return concursos;
}

export const HISTORICO_LOTOMANIA = gerarHistoricoLotomania(510);
