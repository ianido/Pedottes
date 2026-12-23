/** Las piezas con # concuerdan con el personaje o el sustantivo elegido. */
const rasgos = [
  ['nico', 'flequillo', 'copete', 'petardo', 'remolino'],
  ['luna', 'chispa', 'trenza', 'estrella', 'cometa'],
  ['leo', 'rizo', 'cohete', 'bigote', 'trueno'],
  ['rosa', 'peca', 'flor', 'melena', 'burbuja'],
  ['agente', 'sargento', 'silbato', 'patín', 'casco'],
];
const finales = [
  'bell#',
  'brincón',
  'veloz',
  'conmocos',
  'conhipo',
  'dechicle',
  'risueñ#',
  'picante',
  'bailarín',
  'feliz',
  'aúlla',
  'conqueso',
  'saltarín',
  'enfuga',
  'sinfrijol',
  'volador',
  'enrollad#',
  'pelud#',
  'cosquillas',
  'despeinad#',
  'deplátano',
  'venenos#',
  'contodo',
  'degelatina',
  'conruedas',
  'aeróbic#',
  'conalas',
  'enpijama',
  'detaco',
  'depepino',
];
const femeninos = [
  'cara',
  'cabeza',
  'nariz',
  'panza',
  'oreja',
  'ceja',
  'nube',
  'patata',
  'chancla',
];
const masculinos = [
  'pedo',
  'eructo',
  'ombligo',
  'sobaco',
  'moco',
  'calcetín',
  'trompo',
  'donut',
  'pepino',
];
const comidas = [
  'papaya',
  'frijoles',
  'churros',
  'queso',
  'brócoli',
  'sandía',
  'tacos',
  'lentejas',
  'chicle',
  'tortillas',
  'palomitas',
];
const formas: Record<string, string> = {
  brincón: 'brincona',
  bailarín: 'bailarina',
  saltarín: 'saltarina',
  volador: 'voladora',
};
const elegir = (a: string[]) => a[Math.floor(Math.random() * a.length)];
export function nuevoApodo(perfil: number, anterior = '', personaje = false) {
  const piezas = rasgos[perfil] ?? rasgos[0];
  for (let intento = 0; intento < 15; intento++) {
    const tipo = personaje ? 0 : Math.floor(Math.random() * 10);
    let inicio = elegir(piezas),
      final = elegir(finales);
    let femenina = perfil === 1 || perfil === 3;
    if (tipo === 5) {
      inicio = elegir(femeninos);
      femenina = true;
      final = elegir([...finales, 'calva', 'depalo', 'peluda']);
    }
    if (tipo === 6) {
      inicio = elegir(masculinos);
      femenina = false;
      final = elegir([...finales, 'fuerte', 'mayor', 'atómico']);
    }
    if (tipo === 7) {
      inicio = elegir(['comí', 'trago', 'robo', 'lanzo', 'busco', 'huelo', 'pido']);
      final = elegir(comidas);
    }
    if (tipo === 8) {
      inicio = elegir(['vengo', 'ando', 'voy', 'corro', 'salto']);
      final = elegir([
        'contodo',
        'sinpantalón',
        'conhipo',
        'sinruedas',
        'enpatines',
        'conmocos',
        'enpijama',
        'conhambre',
      ]);
    }
    if (tipo === 9) {
      inicio = elegir(['ojos', 'pelos', 'pies', 'mocos', 'dedos', 'pedos']);
      final = elegir([
        'brincones',
        'peludos',
        'voladores',
        'traviesos',
        'apestosos',
        'dechicle',
        'conqueso',
        'bailarines',
      ]);
    }
    final = (femenina ? (formas[final] ?? final) : final).replace('#', femenina ? 'a' : 'o');
    const nombre = inicio + '-' + final;
    if (nombre.length <= 16 && nombre !== anterior) return nombre;
  }
  const base = piezas[0] + '-';
  return base + (anterior === base + 'feliz' ? 'veloz' : 'feliz');
}
