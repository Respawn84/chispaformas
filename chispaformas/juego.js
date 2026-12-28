import * as L from './logica.js';
import { NIVELES, MODOS, nivelPara } from './niveles.js';
import * as FX from './efectos.js';
import * as S from './sonido.js';
const { N, TIPOS } = L;
const $ = (s) => document.querySelector(s);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// --- Progreso: se guarda solo en este dispositivo ---
let datos = { modo: 'normal', progreso: {}, sonido: true, musica: true };
try { datos = { ...datos, ...JSON.parse(localStorage.getItem('chispaformas')) }; } catch { /* sin guardado */ }
if (!MODOS[datos.modo]) datos.modo = 'normal';
// Lo ganado antes de que hubiera dificultades cuenta como Normal
if (datos.estrellas) { datos.progreso.normal ??= datos.estrellas; delete datos.estrellas; }
const estrellas = (modo = datos.modo) => (datos.progreso[modo] ??= []);
const guardar = () => { try { localStorage.setItem('chispaformas', JSON.stringify(datos)); } catch { /* sin guardado */ } };

// --- Efectos de sonido ---
const nota = (...a) => { if (datos.sonido) S.nota(...a); };
const ESCALA = [294, 330, 370, 440, 494, 587, 659, 740];
const sonar = {
  cadena: (n) => { const k = Math.min(n, 5); nota(ESCALA[k]); nota(ESCALA[k + 2], 0.07); },
  no: () => nota(150, 0, 0.12, 'sine'),
  especial: () => [440, 659, 880].forEach((f, i) => nota(f, i * 0.05, 0.25)),
  cohete: (i) => nota(ESCALA[i % 8] * 2, 0, 0.3),
  gana: () => [294, 440, 370, 587, 740].forEach((f, i) => nota(f, i * 0.13, 0.3)),
};

// --- Pantalla de niveles ---
function filaEstrellas(n) {
  const d = document.createElement('div');
  d.className = 'estrellas'; d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${n} de 3 estrellas`);
  for (let i = 0; i < 3; i++) {
    const m = new Image(); m.src = 'img/estrella.png'; m.alt = ''; if (i >= n) m.className = 'no'; d.append(m);
  }
  return d;
}
function mostrarInicio() {
  E = null; clearTimeout(relojPista);
  $('#juego').hidden = true; $('#inicio').hidden = false;
  $('#modos').replaceChildren(...Object.entries(MODOS).map(([clave, m]) => {
    const b = document.createElement('button');
    b.textContent = m.nombre; b.setAttribute('aria-pressed', clave === datos.modo);
    b.onclick = () => { datos.modo = clave; guardar(); mostrarInicio(); $('#modos [aria-pressed=true]').focus(); };
    return b;
  }));
  $('#detalle').textContent = MODOS[datos.modo].detalle;
  $('#lista').replaceChildren(...NIVELES.map((n, i) => {
    const b = document.createElement('button'), num = document.createElement('b'), nom = document.createElement('span');
    num.textContent = i + 1; nom.textContent = n.nombre;
    b.append(num, nom, filaEstrellas(estrellas()[i] ?? 0));
    b.disabled = i > 0 && !estrellas()[i - 1];
    b.onclick = () => empezar(i);
    return b;
  }));
}

// --- Partida ---
let E = null, relojPista;
const els = new Map(); // id de pieza -> elemento
let elsNubes = [];

function empezar(num) {
  const modo = datos.modo, nivel = nivelPara(num, modo);
  E = {
    num, nivel, modo, t: L.crearTablero(nivel.tipos, Math.random, nivel.obst?.join('')), mov: nivel.mov, puntos: 0,
    falta: { ...nivel.junta }, dormidas: new Set(), elegida: null, ocupado: false,
  };
  nivel.mapa?.join('').split('').forEach((x, i) => x === 'o' && E.dormidas.add(i));
  E.mapa = new Set(E.dormidas);
  E.nubes = [...(nivel.nubes ?? [])];
  $('#inicio').hidden = true; $('#juego').hidden = false;
  $('#titulo').textContent = `${num + 1}. ${nivel.nombre}`;
  $('#aviso').textContent = nivel.aviso ?? (nivel.mapa ? 'Haz combinaciones sobre las casillas oscuras para encenderlas.' : 'Junta las formas de arriba.');
  $('#casillas').replaceChildren(...E.t.map((_, i) => {
    const c = document.createElement('i'); if (E.dormidas.has(i)) c.className = 'dormida'; return c;
  }));
  els.clear(); $('#piezas').replaceChildren();
  E.t.forEach((p, i) => crearPieza(p, i));
  elsNubes = E.nubes.map((i) => {
    const el = document.createElement('div'), m = new Image();
    el.className = 'nube'; m.src = 'img/nube.svg'; m.alt = ''; el.append(m);
    el.style.setProperty('--c', i % N); el.style.setProperty('--f', Math.floor(i / N));
    $('#piezas').append(el); return el;
  });
  pintarMarcador(); programarPista();
}
// Las nubes tocadas se deshacen; las demás avanzan una casilla.
function deshacerNubes(e, quitadas) {
  for (let k = e.nubes.length - 1; k >= 0; k--) {
    if (!quitadas.some((q) => q.i === e.nubes[k])) continue;
    const el = elsNubes[k];
    e.nubes.splice(k, 1); elsNubes.splice(k, 1);
    el.classList.add('fuera'); setTimeout(() => el.remove(), 250);
  }
}
function moverNubes(e) {
  if (!e.nubes.length) return;
  e.nubes = L.avanzarNubes(e.nubes, e.mapa, e.dormidas);
  e.nubes.forEach((i, k) => {
    const el = elsNubes[k];
    el.classList.toggle('salta', i % N === 0); // al dar la vuelta no cruza el tablero
    el.style.setProperty('--c', i % N);
    if (e.dormidas.has(i)) $('#casillas').children[i].className = 'dormida';
  });
  pintarMarcador();
}
function crearPieza(p, i, fila = Math.floor(i / N)) {
  const el = document.createElement('div'), dentro = document.createElement('div');
  el.className = `pieza ${p.especial ?? ''}`;
  if (p.tipo >= 0) { const m = new Image(); m.src = `img/${TIPOS[p.tipo]}.png`; m.alt = ''; m.draggable = false; dentro.append(m); }
  if (p.tipo === L.ROCA) {
    const m = new Image(); m.src = `img/roca${Math.min(2, p.golpes)}.png`; m.alt = ''; m.draggable = false; dentro.append(m);
    el.classList.add('roca');
  }
  if (p.atada) el.classList.add('atada');
  if (p.especial === 'rayo' || p.especial === 'sol') {
    const m = new Image(); m.src = 'img/chispa.png'; m.alt = ''; m.className = 'marca'; dentro.append(m);
  }
  el.append(dentro); el.style.setProperty('--c', i % N); el.style.setProperty('--f', fila);
  $('#piezas').append(el); els.set(p.id, el);
  return el;
}
function colocar(tiempo) {
  E.t.forEach((p, i) => {
    const s = els.get(p.id).style;
    s.setProperty('--t', tiempo + 's'); s.setProperty('--c', i % N); s.setProperty('--f', Math.floor(i / N));
  });
}
function pintarMarcador() {
  $('#mov').textContent = E.mov; $('#puntos').textContent = E.puntos;
  const meta = (icono, n, nombre) => {
    const d = document.createElement('div'), s = document.createElement('span');
    s.textContent = n > 0 ? n : '✓'; d.className = 'meta' + (n > 0 ? '' : ' hecha');
    d.setAttribute('aria-label', `${nombre}: faltan ${Math.max(0, n)}`); d.append(icono, s); return d;
  };
  const metas = Object.entries(E.falta).map(([k, n]) => { const m = new Image(); m.src = `img/${k}.png`; m.alt = ''; return meta(m, n, k); });
  if (E.nivel.mapa) metas.push(meta(document.createElement('i'), E.dormidas.size, 'casillas'));
  if (E.nivel.rompe) {
    const m = new Image(); m.src = 'img/roca1.png'; m.alt = '';
    metas.push(meta(m, rocas(E), 'rocas'));
  }
  $('#metas').replaceChildren(...metas);
}
const rocas = (e) => (e.nivel.rompe ? e.t.filter((p) => p?.tipo === L.ROCA).length : 0);
const completo = (e) => !e.dormidas.size && !rocas(e) && Object.values(e.falta).every((n) => n <= 0);

// --- Luces del tablero ---
function centro(i) {
  const r = tab.getBoundingClientRect(), k = r.width / N;
  return { x: r.left + (i % N + 0.5) * k, y: r.top + (Math.floor(i / N) + 0.5) * k, k, r };
}
function iluminar(r, puntos) {
  const n = r.quitadas.length > 20 ? 3 : 6;
  for (const { i, pieza } of r.quitadas) {
    const { x, y, k, r: caja } = centro(i), tono = FX.color(pieza.tipo);
    FX.chispas(x, y, tono, n);
    if (pieza.especial === 'rayo') {
      FX.linea(caja.left, y, caja.right, y, tono, k * 0.45); FX.linea(x, caja.top, x, caja.bottom, tono, k * 0.45);
    } else if (pieza.especial === 'estallido') FX.aro(x, y, k * 2, tono);
    else if (pieza.especial === 'sol') {
      FX.aro(x, y, k * 4, '#ffd166');
      for (const q of r.quitadas) { const d = centro(q.i); FX.linea(x, y, d.x, d.y, FX.color(q.pieza.tipo), 6); }
    }
  }
  for (const { i } of r.creadas) { const { x, y, k } = centro(i); FX.aro(x, y, k, '#ffffff'); }
  // Puntos que suben desde el centro de lo que se quitó
  const media = (f) => r.quitadas.reduce((s, q) => s + f(q.i), 0) / r.quitadas.length;
  const s = document.createElement('span');
  s.className = 'flota'; s.textContent = `+${puntos}`;
  s.style.left = `${Math.min(84, Math.max(16, (media((i) => i % N) + 0.5) * 12.5))}%`;
  s.style.top = `${(media((i) => Math.floor(i / N)) + 0.5) * 12.5}%`;
  tab.append(s); setTimeout(() => s.remove(), 900);
  if (r.quitadas.length >= 12) { tab.classList.remove('tiembla'); void tab.offsetWidth; tab.classList.add('tiembla'); }
}
// Al ganar, cada movimiento sobrante es un fuego artificial (hasta 10).
async function celebrar(e) {
  $('#aviso').textContent = '¡Noche de fuegos artificiales!';
  sonar.gana();
  e.t.forEach((p, i) => {
    const d = els.get(p.id).firstChild;
    d.style.animationDelay = `${(i % N + Math.floor(i / N)) * 45}ms`; els.get(p.id).classList.add('fiesta');
  });
  const r = tab.getBoundingClientRect(), cohetes = Math.max(3, Math.min(10, e.mov));
  for (let i = 0; i < cohetes; i++) {
    FX.fuego(r.left + r.width * (0.1 + Math.random() * 0.8), r.top + r.height * (0.1 + Math.random() * 0.7), FX.color(i % 6));
    sonar.cohete(i); await espera(150);
    if (E !== e) return;
  }
  await espera(450);
}

function negar(i) { // roca o nudo: un meneo que dice "esta no se mueve"
  const el = els.get(E.t[i].id);
  sonar.no(); el.classList.add('niega'); setTimeout(() => el.classList.remove('niega'), 320);
}
async function mover(a, b) {
  const e = E; // si se sale del nivel a mitad de animación, se abandona
  if (!e || e.ocupado) return;
  const quieta = [a, b].find((i) => L.fija(e.t[i]));
  if (quieta != null) { elegir(null); negar(quieta); return; }
  e.ocupado = true; elegir(null); clearTimeout(relojPista);
  const vale = L.esValida(e.t, a, b);
  L.intercambiar(e.t, a, b); colocar(0.18); await espera(190);
  if (E !== e) return;
  if (!vale) {
    sonar.no(); L.intercambiar(e.t, a, b); colocar(0.18); await espera(190);
    if (E === e) { e.ocupado = false; programarPista(); }
    return;
  }
  e.mov--; $('#aviso').textContent = '';
  let r = L.activarPareja(e.t, a, b) ?? L.resolver(e.t, [b, a]), cadena = 0;
  while (r) {
    if (r.creadas.length || r.quitadas.some((q) => q.pieza.especial)) sonar.especial(); else sonar.cadena(cadena);
    cadena++;
    for (const { i, pieza } of r.quitadas) {
      els.get(pieza.id).classList.add('fuera');
      const k = TIPOS[pieza.tipo]; if (k in e.falta) e.falta[k]--;
      if (e.dormidas.delete(i)) $('#casillas').children[i].className = 'encendida';
    }
    deshacerNubes(e, r.quitadas);
    for (const { pieza } of r.soltadas) els.get(pieza.id).classList.remove('atada');
    for (const { i, pieza, rota } of r.golpeadas) {
      const el = els.get(pieza.id), { x, y } = centro(i);
      FX.chispas(x, y, '#cfd6e6', rota ? 10 : 5);
      if (!rota) { el.querySelector('img').src = `img/roca${Math.min(2, pieza.golpes)}.png`; continue; }
      el.classList.add('fuera');
      if (e.dormidas.delete(i)) $('#casillas').children[i].className = 'encendida';
    }
    const ganados = r.quitadas.length * 10 * cadena;
    e.puntos += ganados; if (r.quitadas.length) iluminar(r, ganados);
    for (const { i, pieza } of r.creadas) crearPieza(pieza, i).classList.add('nace');
    if (cadena > 2) $('#aviso').textContent = `¡Cadena de ${cadena}!`;
    pintarMarcador(); await espera(250);
    if (E !== e) return;
    for (const { pieza } of [...r.quitadas, ...r.golpeadas.filter((q) => q.rota)]) { els.get(pieza.id).remove(); els.delete(pieza.id); }
    for (const n of L.caer(e.t, e.nivel.tipos)) crearPieza(n.pieza, n.i, n.desde);
    $('#piezas').getBoundingClientRect(); // fija la posición de salida antes de animar
    colocar(0.32); await espera(340);
    if (E !== e) return;
    r = L.resolver(e.t);
  }
  if (completo(e)) {
    // Se guarda antes de la fiesta, por si se sale a mitad
    const n = anotar(e); await celebrar(e);
    if (E === e) terminar(true, n);
    return;
  }
  moverNubes(e);
  if (e.mov <= 0) return terminar(false);
  if (!L.buscarJugada(e.t)) {
    $('#aviso').textContent = 'No quedaban jugadas: ¡a mezclar!';
    L.mezclar(e.t, e.nivel.tipos);
    const ids = new Set(e.t.map((p) => p.id));
    for (const [id, el] of els) if (!ids.has(id)) { el.remove(); els.delete(id); }
    e.t.forEach((p, i) => els.has(p.id) || crearPieza(p, i));
    colocar(0.5); await espera(520);
    if (E !== e) return;
  }
  e.ocupado = false; programarPista();
}

function anotar(e) {
  const sobra = e.mov / e.nivel.mov, n = sobra >= 0.3 ? 3 : sobra >= 0.1 ? 2 : 1;
  const lista = estrellas(e.modo);
  lista[e.num] = Math.max(lista[e.num] ?? 0, n); guardar();
  return n;
}
function terminar(gana, n) {
  const e = E, d = $('#final'), botones = d.querySelector('.botones');
  d.querySelector('.estrellas')?.remove(); botones.replaceChildren();
  const boton = (texto, hacer) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => { d.close(); FX.llevarA(document.body); hacer(); }; botones.append(b); };
  if (gana) {
    FX.llevarA(d); FX.confeti();
    d.querySelector('h2').textContent = '¡Lo lograste!';
    d.querySelector('p').textContent = `${e.puntos} puntos, y te sobraron ${e.mov} movimientos.`;
    botones.before(filaEstrellas(n));
    if (NIVELES[e.num + 1]) boton('Siguiente nivel', () => empezar(e.num + 1));
    boton('Niveles', mostrarInicio);
  } else {
    d.querySelector('h2').textContent = '¡Casi!';
    d.querySelector('p').textContent = 'Se acabaron los movimientos. Puedes seguir con 5 más o empezar de nuevo.';
    boton('Seguir con 5 más', () => { e.mov = 5; e.ocupado = false; pintarMarcador(); programarPista(); });
    boton('Empezar de nuevo', () => empezar(e.num));
  }
  d.showModal();
}
$('#final').addEventListener('cancel', (ev) => ev.preventDefault());

function programarPista() {
  clearTimeout(relojPista);
  const e = E;
  relojPista = setTimeout(() => {
    if (E !== e || e.ocupado) return;
    for (const i of L.buscarJugada(e.t) ?? []) {
      const el = els.get(e.t[i].id); el.classList.add('pista'); setTimeout(() => el.classList.remove('pista'), 2100);
    }
    programarPista();
  }, MODOS[e.modo].pista * 1000);
}

// --- Dedo o ratón: deslizar, o tocar una pieza y luego su vecina ---
function elegir(i) {
  if (E.elegida != null) els.get(E.t[E.elegida].id)?.classList.remove('elegida');
  E.elegida = i;
  if (i != null) els.get(E.t[i].id).classList.add('elegida');
}
const tab = $('#tablero');
let toque = null;
tab.addEventListener('pointerdown', (ev) => {
  if (!E || E.ocupado || !ev.isPrimary) return;
  const r = tab.getBoundingClientRect(), lado = r.width / N;
  const c = Math.floor((ev.clientX - r.left) / lado), f = Math.floor((ev.clientY - r.top) / lado);
  if (c < 0 || f < 0 || c >= N || f >= N) return;
  const i = f * N + c;
  if (E.elegida != null && L.vecinas(E.elegida, i)) { mover(E.elegida, i); return; }
  if (L.fija(E.t[i])) { elegir(null); negar(i); return; }
  const misma = E.elegida === i;
  elegir(misma ? null : i);
  tab.setPointerCapture(ev.pointerId);
  toque = { i, c, f, x: ev.clientX, y: ev.clientY, lado };
});
tab.addEventListener('pointermove', (ev) => {
  if (!toque || !ev.isPrimary) return;
  const dx = ev.clientX - toque.x, dy = ev.clientY - toque.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < toque.lado * 0.35) return;
  const lateral = Math.abs(dx) > Math.abs(dy);
  const c = toque.c + (lateral ? Math.sign(dx) : 0), f = toque.f + (lateral ? 0 : Math.sign(dy)), desde = toque.i;
  toque = null;
  if (c >= 0 && f >= 0 && c < N && f < N) mover(desde, f * N + c);
});
for (const tipo of ['pointerup', 'pointercancel']) tab.addEventListener(tipo, () => { toque = null; });

function interruptor(boton, clave, nombre, alCambiar) {
  const pintar = () => { boton.setAttribute('aria-pressed', datos[clave]); boton.title = `${nombre}: ${datos[clave] ? 'sí' : 'no'}`; };
  boton.onclick = () => { datos[clave] = !datos[clave]; guardar(); pintar(); alCambiar?.(); };
  pintar();
}
interruptor($('#sonido'), 'sonido', 'Efectos de sonido');
interruptor($('#musica'), 'musica', 'Música', () => S.musica(datos.musica));
$('#volver').onclick = mostrarInicio;
// El navegador solo permite sonar después del primer toque.
addEventListener('click', () => { if (datos.musica && !S.estado().sonando) S.musica(true); });
mostrarInicio();

// Jugar sin conexión. El navegador solo lo permite con HTTPS (o en localhost).
navigator.serviceWorker?.register('sw.js').catch(() => {});
