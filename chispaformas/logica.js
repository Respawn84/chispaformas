// Reglas del tablero, sin nada de interfaz: se pueden probar con Node.
export const N = 8;
export const TIPOS = ['corazon', 'estrella', 'gema', 'triangulo', 'circulo', 'cuadrado'];
export const SOL = -1; // la pieza "sol" no tiene forma propia
export const ROCA = -2; // ocupa su casilla y no se mueve

let siguienteId = 1;
export const pieza = (tipo, especial = null) => ({ id: siguienteId++, tipo, especial });
const azar = (rnd, n) => Math.floor(rnd() * n);
export const vecinas = (a, b) =>
  Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;

const roca = (golpes) => ({ ...pieza(ROCA), golpes });
export const fija = (p) => !p || p.tipo === ROCA || !!p.atada; // no se puede arrastrar

// Rellena sin combinaciones hechas. "previa(i)" da la roca que se conserva.
function construir(tipos, rnd, previa) {
  const t = [];
  for (let i = 0; i < N * N; i++) {
    const r = previa(i);
    if (r) { t.push(r); continue; }
    let k;
    do k = azar(rnd, tipos);
    while (
      (i % N > 1 && t[i - 1].tipo === k && t[i - 2].tipo === k) ||
      (i >= 2 * N && t[i - N].tipo === k && t[i - 2 * N].tipo === k)
    );
    t.push(pieza(k));
  }
  return t;
}
// obst: 64 letras. "1" y "2" son rocas (golpes que aguantan), "x" es un nudo.
export function crearTablero(tipos, rnd = Math.random, obst = '') {
  let t;
  do {
    t = construir(tipos, rnd, (i) => (Number(obst[i]) ? roca(Number(obst[i])) : null));
    t.forEach((p, i) => { if (obst[i] === 'x') p.atada = true; });
  } while (!buscarJugada(t));
  return t;
}

// Líneas de 3 o más; las que se cruzan se unen en un solo grupo.
export function buscarGrupos(t) {
  const lineas = [];
  for (const horizontal of [true, false]) {
    for (let a = 0; a < N; a++) {
      let linea = [];
      for (let b = 0; b <= N; b++) {
        const i = horizontal ? a * N + b : b * N + a;
        const p = b < N ? t[i] : null;
        if (p && p.tipo >= 0 && linea.length && t[linea[0]].tipo === p.tipo) linea.push(i);
        else {
          if (linea.length >= 3) lineas.push({ celdas: linea, largo: linea.length, h: horizontal, v: !horizontal });
          linea = p && p.tipo >= 0 ? [i] : [];
        }
      }
    }
  }
  const grupos = [];
  for (let g of lineas) {
    for (let k = grupos.length - 1; k >= 0; k--) {
      if (grupos[k].celdas.some((c) => g.celdas.includes(c))) {
        const o = grupos.splice(k, 1)[0];
        g = {
          celdas: [...new Set([...g.celdas, ...o.celdas])],
          largo: Math.max(g.largo, o.largo), h: g.h || o.h, v: g.v || o.v,
        };
      }
    }
    grupos.push(g);
  }
  return grupos;
}

function alcance(t, i, objetivo) {
  const f = Math.floor(i / N), c = i % N, r = [];
  const { especial } = t[i];
  for (let j = 0; j < N * N; j++) {
    const fj = Math.floor(j / N), cj = j % N;
    if (especial === 'rayo' && (fj === f || cj === c)) r.push(j);
    if (especial === 'estallido' && Math.abs(fj - f) <= 1 && Math.abs(cj - c) <= 1) r.push(j);
    if (especial === 'sol' && t[j] && t[j].tipo === objetivo) r.push(j);
  }
  return r;
}

function tipoMasComun(t) {
  const n = {};
  for (const p of t) if (p && p.tipo >= 0) n[p.tipo] = (n[p.tipo] || 0) + 1;
  return Number(Object.keys(n).sort((a, b) => n[b] - n[a])[0] ?? 0);
}

// Añade lo que alcanzan las piezas especiales, en cadena.
function expandir(t, inicio, objetivo) {
  const marcadas = new Set(inicio), cola = [...inicio];
  while (cola.length) {
    const i = cola.pop();
    if (!t[i]?.especial) continue;
    for (const j of alcance(t, i, objetivo ?? tipoMasComun(t)))
      if (t[j] && !marcadas.has(j)) { marcadas.add(j); cola.push(j); }
  }
  return marcadas;
}

// Las rocas reciben un golpe (directo o por algo quitado al lado) y las piezas
// atadas gastan el turno en soltarse: se quedan, pero ya libres.
function quitar(t, marcadas, creadas = []) {
  const quitadas = [], soltadas = [], rocas = new Set();
  for (const i of marcadas) {
    if (t[i].tipo === ROCA) rocas.add(i);
    else if (t[i].atada && !creadas.some((q) => q.i === i)) soltadas.push({ i, pieza: t[i] });
    else quitadas.push({ i, pieza: t[i] });
  }
  for (const { i } of quitadas)
    for (const j of [i - N, i + N, i - 1, i + 1]) if (t[j]?.tipo === ROCA && vecinas(i, j)) rocas.add(j);
  const golpeadas = [...rocas].map((i) => ({ i, pieza: t[i], rota: --t[i].golpes <= 0 }));
  for (const { pieza: p } of soltadas) p.atada = false;
  for (const { i } of quitadas) t[i] = null;
  for (const { i, rota } of golpeadas) if (rota) t[i] = null;
  for (const { i, pieza: p } of creadas) t[i] = p;
  return { quitadas, creadas, soltadas, golpeadas };
}

export function intercambiar(t, a, b) { [t[a], t[b]] = [t[b], t[a]]; }

export function esValida(t, a, b) {
  if (!vecinas(a, b) || fija(t[a]) || fija(t[b])) return false;
  if (t[a].tipo === SOL || t[b].tipo === SOL) return true;
  if (t[a].especial && t[b].especial) return true;
  intercambiar(t, a, b);
  const ok = buscarGrupos(t).length > 0;
  intercambiar(t, a, b);
  return ok;
}

// Tras intercambiar: efecto directo de un sol o de dos especiales juntas.
export function activarPareja(t, a, b) {
  const A = t[a], B = t[b];
  if (A.tipo === SOL && B.tipo === SOL) return quitar(t, new Set(t.keys()));
  if (A.tipo === SOL || B.tipo === SOL) return quitar(t, expandir(t, [a, b], A.tipo === SOL ? B.tipo : A.tipo));
  if (A.especial && B.especial) return quitar(t, expandir(t, [a, b]));
  return null;
}

export function resolver(t, preferidas = []) {
  const grupos = buscarGrupos(t);
  if (!grupos.length) return null;
  const creadas = [];
  for (const g of grupos) {
    const especial = g.largo >= 5 ? 'sol' : g.h && g.v ? 'estallido' : g.largo === 4 ? 'rayo' : null;
    if (!especial) continue;
    const i = preferidas.find((c) => g.celdas.includes(c)) ?? g.celdas[Math.floor(g.celdas.length / 2)];
    creadas.push({ i, pieza: pieza(especial === 'sol' ? SOL : t[i].tipo, especial) });
  }
  return quitar(t, expandir(t, grupos.flatMap((g) => g.celdas)), creadas);
}

// Baja las piezas y rellena; "desde" es la fila de salida (negativa = fuera).
// Las rocas parten la columna: debajo de ellas, lo nuevo sale de la propia roca.
export function caer(t, tipos, rnd = Math.random) {
  const nuevas = [];
  for (let c = 0; c < N; c++) {
    let destino = N - 1;
    const rellenar = (tope) => {
      const huecos = destino - tope + 1;
      for (let f = destino; f >= tope; f--) {
        const i = f * N + c, p = pieza(azar(rnd, tipos));
        t[i] = p;
        nuevas.push({ i, pieza: p, desde: tope ? tope - 1 : f - huecos });
      }
    };
    for (let f = N - 1; f >= 0; f--) {
      const p = t[f * N + c];
      if (!p) continue;
      if (p.tipo === ROCA) { rellenar(f + 1); destino = f - 1; continue; }
      t[f * N + c] = null;
      t[destino-- * N + c] = p;
    }
    rellenar(0);
  }
  return nuevas;
}

export function jugadas(t) {
  const r = [];
  for (let i = 0; i < N * N; i++) {
    if (i % N < N - 1 && esValida(t, i, i + 1)) r.push([i, i + 1]);
    if (i < N * (N - 1) && esValida(t, i, i + N)) r.push([i, i + N]);
  }
  return r;
}
export const buscarJugada = (t) => jugadas(t)[0] ?? null;

// Reordena conservando especiales y nudos; las rocas no se mueven.
export function mezclar(t, tipos, rnd = Math.random) {
  const libres = [...t.keys()].filter((i) => t[i].tipo !== ROCA);
  for (let intento = 0; intento < 200; intento++) {
    for (let k = libres.length - 1; k > 0; k--) intercambiar(t, libres[k], libres[azar(rnd, k + 1)]);
    if (!buscarGrupos(t).length && buscarJugada(t)) return;
  }
  // No salió nada jugable: formas nuevas, y sin nudos para que haya jugada
  let n;
  do n = construir(tipos, rnd, (i) => (t[i].tipo === ROCA ? t[i] : null)); while (!buscarJugada(n));
  n.forEach((p, i) => { t[i] = p; });
}

// Cada turno las nubes avanzan una casilla (y dan la vuelta por el otro lado).
// Si pasan sobre una casilla del mapa ya encendida, la vuelven a dormir.
export function avanzarNubes(nubes, mapa, dormidas) {
  return nubes.map((i) => {
    const j = i % N === N - 1 ? i - N + 1 : i + 1;
    if (mapa.has(j)) dormidas.add(j);
    return j;
  });
}
