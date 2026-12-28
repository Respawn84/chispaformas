import test from 'node:test';
import assert from 'node:assert/strict';
import { NIVELES, MODOS, nivelPara } from '../chispaformas/niveles.js';
import { jugarSolo, azarFijo } from './simular.js';

test('cada modo se puede ganar, y cuesta más que el anterior', () => {
  const total = {};
  for (const modo of Object.keys(MODOS)) {
    const pct = NIVELES.map((_, k) => {
      const n = nivelPara(k, modo); let g = 0;
      for (let s = 0; s < 40; s++) if (jugarSolo(n, azarFijo(s * 131 + k + 9), n.mov)) g++;
      assert.ok(g > 0, `${modo} ${n.nombre}`);
      return Math.round(g / 0.4);
    });
    total[modo] = pct.reduce((a, b) => a + b) / 24;
    console.log(modo.padEnd(10), pct.join(' '), '| media', Math.round(total[modo]));
  }
  assert.ok(total.tranquilo > total.normal && total.normal > total.reto);
});
