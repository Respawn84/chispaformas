// Calcula los movimientos de cada nivel para que la dificultad suba poco a poco.
// Uso: node tests/calibrar.js [modo] [nivel]  (y copiar el resultado en niveles.js)
// Un modo por proceso permite lanzar los tres a la vez.
import { NIVELES, nivelPara } from '../chispaformas/niveles.js';
import { jugarSolo, azarFijo } from './simular.js';
// Porcentaje de partidas ganadas que se busca en el primer y el último nivel
const META = { tranquilo: [99, 96], normal: [98, 78], reto: [88, 50] };
const [soloModo, soloNivel] = process.argv.slice(2);
for (const [modo, [de, a]] of Object.entries(META)) {
  if (soloModo && soloModo !== modo) continue;
  const r = NIVELES.map((_, k) => {
    if (soloNivel && k !== soloNivel - 1) return '-';
    const n = nivelPara(k, modo), usados = [];
    for (let s = 0; s < 250; s++) usados.push(jugarSolo(n, azarFijo(s * 7919 + k * 31 + 5), 200) || 200);
    usados.sort((x, y) => x - y);
    const meta = (de + ((a - de) * k) / (NIVELES.length - 1)) / 100;
    return Math.max(8, usados[Math.ceil(meta * usados.length) - 1]);
  });
  console.log(`  ${modo}: [${r.join(', ')}],`);
}
