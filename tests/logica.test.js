import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../chispaformas/logica.js';
import { NIVELES, MODOS, nivelPara } from '../chispaformas/niveles.js';
import { azarFijo } from './simular.js';
const { N } = L;
// Tablero sin combinaciones, con algunas casillas a medida
const base = (cambios) => {
  const t = Array.from({ length: 64 }, (_, i) => L.pieza(10 + ((i % N) + 2 * Math.floor(i / N)) % 5));
  for (const [i, k, e] of cambios) t[i] = L.pieza(k, e);
  return t;
};
test('tablero inicial: sin combinaciones y con jugada', () => {
  for (let s = 0; s < 100; s++) {
    const t = L.crearTablero(4 + (s % 3), azarFijo(s));
    assert.equal(L.buscarGrupos(t).length, 0); assert.ok(L.buscarJugada(t));
  }
});
test('tres se quitan sin crear especial', () => {
  const r = L.resolver(base([[0, 1], [1, 1], [2, 1]]));
  assert.equal(r.quitadas.length, 3); assert.equal(r.creadas.length, 0);
});
test('cuatro crean rayo donde se movió', () => {
  const r = L.resolver(base([[0, 1], [1, 1], [2, 1], [3, 1]]), [1]);
  assert.deepEqual([r.creadas[0].i, r.creadas[0].pieza.especial], [1, 'rayo']);
});
test('cinco crean sol y una L crea estallido', () => {
  assert.equal(L.resolver(base([0, 1, 2, 3, 4].map((i) => [i, 1]))).creadas[0].pieza.especial, 'sol');
  assert.equal(L.resolver(base([0, 1, 2, 8, 16].map((i) => [i, 1]))).creadas[0].pieza.especial, 'estallido');
});
test('el rayo limpia fila y columna; el estallido, 3x3', () => {
  assert.equal(L.resolver(base([[0, 1], [1, 1, 'rayo'], [2, 1]])).quitadas.length, 15);
  assert.equal(L.resolver(base([[8, 1], [9, 1, 'estallido'], [10, 1]])).quitadas.length, 9);
});
test('el sol limpia la forma con la que se cambia', () => {
  const t = base([[0, L.SOL, 'sol'], [1, 2], [30, 2], [50, 2]]);
  assert.ok(L.esValida(t, 0, 1)); L.intercambiar(t, 0, 1);
  assert.equal(L.activarPareja(t, 0, 1).quitadas.length, 4);
});
test('no hay cambio entre el final de una fila y el inicio de la siguiente', () => assert.equal(L.vecinas(7, 8), false));

const conRocas = (t, ...r) => { for (const [i, g] of r) t[i] = { ...L.pieza(L.ROCA), golpes: g }; return t; };
test('la roca se rompe por una combinación vecina, no se mueve y aguanta sus golpes', () => {
  const t = conRocas(base([[0, 1], [1, 1], [2, 1]]), [8, 1], [9, 2], [20, 1]);
  assert.equal(L.esValida(t, 8, 16), false);
  const r = L.resolver(t);
  assert.deepEqual(r.golpeadas.map((g) => [g.i, g.rota]), [[8, true], [9, false]]);
  assert.equal(t[9].golpes, 1); assert.equal(t[20].golpes, 1);
  // 7 y 8 no son vecinas aunque sean números seguidos
  assert.equal(L.resolver(conRocas(base([[5, 1], [6, 1], [7, 1]]), [8, 1])).golpeadas.length, 0);
});
test('las rocas no caen y la columna se llena por encima y por debajo', () => {
  const t = conRocas(base([]), [24, 1]), id = t[24].id;
  t[0] = t[40] = t[56] = null;
  const n = L.caer(t, 5, azarFijo(3));
  assert.equal(t[24].id, id); assert.ok(t.every(Boolean)); assert.equal(n.length, 3);
  assert.ok(n.filter((q) => q.i > 24).every((q) => q.desde === 3));
});
test('la pieza con nudo no se arrastra: primero se suelta y luego se quita', () => {
  const t = base([[0, 1], [1, 1], [2, 1]]); t[1].atada = true;
  assert.equal(L.esValida(t, 1, 9), false);
  const r = L.resolver(t);
  assert.deepEqual([r.quitadas.length, r.soltadas.length, t[1].atada], [2, 1, false]);
});
test('mezclar deja las rocas en su sitio', () => {
  const t = L.crearTablero(5, azarFijo(1), '.'.repeat(20) + '1'.repeat(8) + '.'.repeat(36));
  const antes = t.slice(20, 28).map((p) => p.id);
  L.mezclar(t, 5, azarFijo(2));
  assert.deepEqual(t.slice(20, 28).map((p) => p.id), antes); assert.ok(L.buscarJugada(t));
});
test('la nube avanza, da la vuelta y solo apaga casillas del mapa', () => {
  const d = new Set();
  assert.deepEqual(L.avanzarNubes([7, 9], new Set([0, 11]), d), [0, 10]);
  assert.deepEqual([...d], [0]);
});

test('niveles bien formados', () => {
  assert.equal(NIVELES.length, 24);
  for (const modo of Object.keys(MODOS)) NIVELES.forEach((_, k) => {
    const n = nivelPara(k, modo);
    if (n.mapa) assert.ok(n.mapa.length === 8 && n.mapa.every((f) => f.length === 8));
    if (n.obst) assert.ok(n.obst.length === 8 && n.obst.every((f) => /^[.12x]{8}$/.test(f)), n.nombre);
    for (const f of Object.keys(n.junta ?? {})) assert.ok(L.TIPOS.indexOf(f) >= 0 && L.TIPOS.indexOf(f) < n.tipos, n.nombre);
  });
});
