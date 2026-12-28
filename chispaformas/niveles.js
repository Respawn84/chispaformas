// Para inventar niveles: copia uno y cambia los valores.
//  mov: movimientos · tipos: cuántas formas distintas (5 o 6; con 4 las cascadas juegan solas)
//  junta: cuántas de cada forma · mapa: las "o" son casillas dormidas
//  obst: "1" y "2" son rocas (golpes que aguantan) y "x" una pieza con nudo
//  rompe: true si hay que romper todas las rocas
//  nubes: casillas donde empiezan (0 a 63, de izquierda a derecha y hacia abajo)
//  aviso: el consejo que sale al empezar
const fila = (s) => s.trim().split(/\s+/);
export const NIVELES = [
  { nombre: 'Primeras chispas', mov: 18, tipos: 5, junta: { corazon: 15 } },
  { nombre: 'Lluvia de estrellas', mov: 24, tipos: 5, junta: { estrella: 20, gema: 20 } },
  { nombre: 'La ventana', mov: 24, tipos: 5, mapa: fila('........ ........ ..oooo.. ..oooo.. ..oooo.. ..oooo.. ........ ........') },
  { nombre: 'Triángulos al trote', mov: 22, tipos: 5, junta: { triangulo: 22, circulo: 22 } },
  { nombre: 'El camino', mov: 26, tipos: 5, mapa: fila('...oo... ...oo... ...oo... ...oo... ...oo... ...oo... ...oo... ...oo...') },
  { nombre: 'Tres deseos', mov: 25, tipos: 5, junta: { corazon: 20, estrella: 20, gema: 20 } },
  { nombre: 'La cruz del sur', mov: 28, tipos: 5, mapa: fila('...oo... ...oo... ...oo... oooooooo oooooooo ...oo... ...oo... ...oo...') },
  { nombre: 'Todos invitados', mov: 28, tipos: 6, junta: { cuadrado: 20, circulo: 20, triangulo: 20 } },
  { nombre: 'La cometa', mov: 32, tipos: 5, mapa: fila('...oo... ..oooo.. .oooooo. oooooooo .oooooo. ..oooo.. ...oo... ...oo...') },
  { nombre: 'Corazón despierto', mov: 34, tipos: 5, junta: { corazon: 25 }, mapa: fila('........ .oo..oo. oooooooo oooooooo .oooooo. ..oooo.. ...oo... ........') },
  { nombre: 'Marea alta', mov: 46, tipos: 5, junta: { gema: 25 }, mapa: fila('........ ........ ........ ........ ........ oooooooo oooooooo oooooooo') },
  { nombre: 'Noche encendida', mov: 42, tipos: 5, mapa: fila('oooooooo oooooooo oooooooo oooooooo oooooooo oooooooo oooooooo oooooooo') },

  // --- Rocas ---
  { nombre: 'Piedras en el camino', mov: 16, tipos: 5, rompe: true, aviso: 'Junta formas al lado de las rocas para romperlas.',
    obst: fila('........ ........ ..1..1.. ........ ........ ..1..1.. ........ ........') },
  { nombre: 'El muro', mov: 18, tipos: 5, rompe: true, junta: { estrella: 20 },
    obst: fila('........ ........ ........ ........ 11111111 ........ ........ ........') },
  { nombre: 'La cantera', mov: 20, tipos: 5, rompe: true, aviso: 'Las rocas oscuras aguantan dos golpes.',
    obst: fila('........ ........ .2....2. ...11... ...11... .2....2. ........ ........') },
  { nombre: 'Tesoro enterrado', mov: 22, tipos: 5, mapa: fila('........ ........ ........ ........ ..oooo.. ..oooo.. ..oooo.. ........'),
    obst: fila('........ ........ ........ ..1111.. ..1..1.. ..1..1.. ........ ........') },
  // --- Nudos ---
  { nombre: 'Cordones sueltos', mov: 18, tipos: 5, junta: { corazon: 20, triangulo: 20 }, aviso: 'Las piezas con nudo no se mueven: inclúyelas en una combinación.',
    obst: fila('........ .x....x. ........ ...xx... ...xx... ........ .x....x. ........') },
  { nombre: 'La red', mov: 26, tipos: 5, mapa: fila('........ ........ ..oooo.. ..oooo.. ..oooo.. ..oooo.. ........ ........'),
    obst: fila('........ ........ ..x.x... ...x.x.. ..x.x... ...x.x.. ........ ........') },
  { nombre: 'Nudo marinero', mov: 22, tipos: 5, rompe: true, junta: { gema: 25 },
    obst: fila('........ x......x .x....x. ..1..1.. ..1..1.. .x....x. x......x ........') },
  // --- Nubes ---
  { nombre: 'Pasa una nube', mov: 24, tipos: 5, nubes: [24], aviso: 'La nube apaga las casillas por donde pasa. ¡Junta formas debajo para deshacerla!',
    mapa: fila('........ ........ ..oooo.. ..oooo.. ..oooo.. ........ ........ ........') },
  { nombre: 'Cielo revuelto', mov: 25, tipos: 5, nubes: [16, 44],
    mapa: fila('........ .oo..oo. .oo..oo. ........ ........ .oo..oo. .oo..oo. ........') },
  // --- Todo junto ---
  { nombre: 'Niebla en la montaña', mov: 26, tipos: 5, nubes: [8], rompe: true,
    mapa: fila('...oo... ..oooo.. .oooooo. ........ ........ ........ ........ ........'),
    obst: fila('........ ........ ........ ........ ..1..1.. .1....1. 1......1 ........') },
  { nombre: 'El barco dormido', mov: 28, tipos: 5, nubes: [0, 28],
    mapa: fila('...o.... ...oo... ...ooo.. ...o.... .oooooo. ..oooo.. ........ ........'),
    obst: fila('........ x......x ........ x......x ........ ........ 1.1..1.1 ........') },
  { nombre: 'Gran amanecer', mov: 36, tipos: 5, nubes: [16, 39], rompe: true, junta: { estrella: 25 },
    mapa: fila('........ ...oo... ..oooo.. .oooooo. oooooooo ........ ........ ........'),
    obst: fila('x......x ........ ........ ........ ........ ........ .2.11.2. ........') },
];

// --- Dificultad ---
//  pista: segundos sin jugar hasta que aparece una ayuda
export const MODOS = {
  tranquilo: { nombre: 'Tranquilo', pista: 5, detalle: 'Muchos movimientos y menos obstáculos' },
  normal: { nombre: 'Normal', pista: 8, detalle: 'Empieza fácil y sube poco a poco' },
  reto: { nombre: 'Reto', pista: 15, detalle: 'Movimientos justos, rocas duras y más nubes' },
};
// Movimientos por nivel, calculados con tests/calibrar.js. Si un nivel no
// aparece aquí (uno que inventes), se usa su propio "mov".
const MOVIMIENTOS = {
  tranquilo: [17, 22, 27, 23, 31, 22, 41, 33, 37, 37, 50, 56, 9, 20, 12, 23, 22, 33, 23, 19, 29, 25, 24, 36],
  normal: [15, 20, 22, 21, 26, 19, 29, 29, 30, 31, 38, 48, 8, 15, 13, 17, 17, 24, 17, 14, 20, 18, 17, 24],
  reto: [11, 17, 16, 17, 19, 16, 25, 26, 23, 24, 29, 35, 8, 14, 11, 13, 14, 18, 14, 10, 16, 15, 12, 18],
};
export function nivelPara(k, modo) {
  const n = { ...NIVELES[k] };
  n.mov = MOVIMIENTOS[modo][k] ?? n.mov;
  if (modo === 'tranquilo') {
    n.obst = n.obst?.map((f) => f.replaceAll('2', '1'));
    n.nubes = n.nubes?.slice(0, 1);
  }
  if (modo === 'reto') {
    let r = 0; // una de cada dos rocas normales pasa a ser dura
    n.obst = n.obst?.map((f) => f.replace(/1/g, () => (r++ % 2 ? '1' : '2')));
    if (n.nubes) n.nubes = [...n.nubes, (n.nubes[0] + 20) % 64];
  }
  // El consejo habla de rocas duras solo si las hay
  const duras = n.obst?.join('').includes('2');
  if (n.aviso?.includes('dos golpes') && !duras) delete n.aviso;
  else if (n.aviso?.includes('al lado de las rocas') && duras) n.aviso += ' Las oscuras aguantan dos golpes.';
  return n;
}
