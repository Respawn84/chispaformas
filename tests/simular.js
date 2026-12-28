// Jugador simulado: mira cuatro jugadas al azar y hace la mejor.
import * as L from '../chispaformas/logica.js';
export const azarFijo = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
export function jugarSolo(nivel, rnd, limite) {
  const t = L.crearTablero(nivel.tipos, rnd, nivel.obst?.join(''));
  const falta = { ...nivel.junta }, dormidas = new Set();
  nivel.mapa?.join('').split('').forEach((x, i) => x === 'o' && dormidas.add(i));
  const mapa = new Set(dormidas); let nubes = [...(nivel.nubes ?? [])];
  const rocas = () => (nivel.rompe ? t.filter((p) => p.tipo === L.ROCA).length : 0);
  const lista = () => !dormidas.size && !rocas() && Object.values(falta).every((n) => n <= 0);
  const valor = (r, f, d) => r.quitadas.reduce((s, { i, pieza }) => s + 1 + (d.has(i) ? 5 : 0) + (f[L.TIPOS[pieza.tipo]] > 0 ? 4 : 0), r.creadas.length * 5 + r.soltadas.length * 2 + (nivel.rompe ? 6 : 2) * r.golpeadas.length + r.quitadas.filter((q) => nubes.includes(q.i)).length * 6);
  for (let m = 1; m <= limite; m++) {
    const js = L.jugadas(t);
    // Jugador imperfecto: mira solo unas pocas jugadas y elige la mejor
    const vistas = Array.from({ length: 4 }, () => js[Math.floor(rnd() * js.length)]);
    const [a, b] = vistas.map((j) => {
      const c = t.map((p) => ({ ...p })); L.intercambiar(c, ...j);
      return [valor(L.activarPareja(c, ...j) ?? L.resolver(c, j), falta, dormidas), j];
    }).sort((x, y) => y[0] - x[0])[0][1];
    L.intercambiar(t, a, b);
    let r = L.activarPareja(t, a, b) ?? L.resolver(t, [b, a]);
    while (r) {
      nubes = nubes.filter((n) => !r.quitadas.some((q) => q.i === n));
      for (const { i, rota } of r.golpeadas) if (rota) dormidas.delete(i);
      for (const { i, pieza } of r.quitadas) { dormidas.delete(i); const k = L.TIPOS[pieza.tipo]; if (k in falta) falta[k]--; }
      L.caer(t, nivel.tipos, rnd);
      r = L.resolver(t);
    }
    if (lista()) return m;
    nubes = L.avanzarNubes(nubes, mapa, dormidas);
    if (!L.buscarJugada(t)) L.mezclar(t, nivel.tipos, rnd);
  }
  return 0;
}
