/** Ilustraciones SVG y sprites de la portada. */

import { datos } from '../base/recursos.ts';
// Ilustraciones de la portada y de las tarjetas.
const sprites = datos.figuras.map((f) => f[0]);
const img = (i: number, h: number) => '<img height="' + h + '" src="' + sprites[i] + '" alt="">';
const order = [0, 2, 1, 3, 1];
const pics: Record<string, string> = {
  cup: '<path d="M30 24H9Q9 57 42 56M70 24H91Q91 57 58 56" fill="none" stroke="#ffab37" stroke-width="10"/><path d="M45 60H55V78H45Z" fill="#ffb631"/><path d="M23 14H77Q76 66 50 66Q24 66 23 14Z" fill="#ffcd35"/><path d="M29 18Q31 48 39 50" stroke="#fff58f" stroke-width="6"/><path d="M50 21L55 32L67 33L58 41L60 53L50 47L40 53L42 41L33 33L45 32Z" fill="#ff8333"/><path d="M37 75H63L70 87H30Z" fill="#ffa928"/><rect x="23" y="85" width="54" height="8" rx="3" fill="#7653ab"/>',
  book: '<path d="M6 23Q24 15 50 27Q75 15 94 23V82Q70 76 50 87Q30 76 6 82Z" fill="#6364d2"/><path d="M10 16Q31 10 50 22Q74 10 90 16V74Q70 68 50 80Q27 68 10 74Z" fill="#fff9d9"/><path d="M50 22V78M19 31L40 34M19 43L40 46M19 55L37 57" fill="none" stroke="#796ebf"/><text x="59" y="59" fill="#ee6144" stroke="none" font-size="40">?</text>',
  flag: '<path d="M23 90H76L71 80H28Z" fill="#65c966"/><path d="M35 79V11" stroke-width="7"/><path d="M35 13Q51 4 62 13T91 14V51Q73 60 62 51T35 51Z" fill="#ff6553"/><path d="M57 15L57 36L37 34M57 36L74 40L74 53" fill="white" stroke="none"/><circle cx="35" cy="10" r="6" fill="#ffdd47"/>',
  party:
    '<path d="M10 89L29 30L71 72Z" fill="#ffce38"/><path d="M20 59L42 80M26 42L58 74" stroke="#ff6b87" stroke-width="8"/><ellipse cx="50" cy="50" rx="30" ry="10" transform="rotate(45 50 50)" fill="#68368c"/><path d="M48 42Q50 9 61 18T77 6M56 53Q80 30 92 44" stroke="#26c4c6" stroke-width="6" fill="none"/><circle cx="83" cy="23" r="6" fill="#ff6679"/><circle cx="28" cy="12" r="5" fill="#fd6b8b"/><circle cx="85" cy="66" r="5" fill="#ffce38"/>',
  math: '<rect x="17" y="5" width="66" height="90" rx="12" fill="#62c9e8"/><rect x="26" y="14" width="48" height="25" rx="4" fill="#fff7cd"/><g fill="#fff"><rect x="27" y="49" width="18" height="14" rx="4"/><rect x="54" y="49" width="18" height="14" rx="4"/><rect x="27" y="70" width="18" height="14" rx="4"/><rect x="54" y="70" width="18" height="14" rx="4" fill="#ff7583"/></g><text x="35" y="34" font-size="20" stroke="none" fill="#27234a">3+5</text>',
  earth:
    '<circle cx="50" cy="50" r="42" fill="#48c9fa"/><path d="M22 19L32 33L30 48L47 54L53 67L37 88L32 64L11 51Q8 33 22 19M57 9L47 27L65 30L48 44L71 64L90 44Q86 14 57 9" fill="#9df266" stroke-width="2"/>',
  bulb: '<path d="M35 70Q35 63 24 49A32 32 0 1 1 76 49Q65 62 65 70Z" fill="#ffda46"/><rect x="34" y="70" width="32" height="12" rx="6" fill="#6ce3ff"/><rect x="40" y="82" width="20" height="9" rx="5" fill="#ab8bd8"/><text x="37" y="53" font-size="42" stroke="none" fill="#aa543c">?</text>',
};

export function icon(k: string, h: number) {
  return (
    '<svg height="' +
    h +
    '" viewBox="0 0 100 100" stroke="#302244" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' +
    pics[k] +
    '</svg>'
  );
}

export function art(k: string, h: number) {
  return (
    '<div class="art">' +
    (k === 'solo' ? img(0, h) : k === 'multi' ? img(2, h * 0.9) + img(1, h * 0.9) : icon(k, h)) +
    '</div>'
  );
}

export function park() {
  let svg =
    '<svg class="world" viewBox="0 0 1280 768"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#69d9ff"/><stop offset="1" stop-color="#fffacb"/></linearGradient></defs><rect width="1280" height="768" fill="url(#sky)"/><g transform="translate(627 130)"><circle class="rayos" r="101" stroke="#fff9ad" stroke-width="18" stroke-dasharray="8 31.66" fill="none"/><circle r="81" fill="#fff8b1"/></g>';
  for (let [x, y] of [
    [41, 100],
    [355, 65],
    [658, 257],
    [934, 62],
    [1198, 272],
  ]) {
    const duracion = 36 + (y % 7) * 5;
    // Desfases independientes para recorrer todo el cielo sin saltos en los bordes.
    const desfase = (duracion * (x + 120)) / 1520;
    svg +=
      `<g transform="translate(0 ${y})"><g class="nubecita" fill="white" opacity=".92" transform="translate(${x} 0)" style="animation-duration:${duracion}s;animation-delay:-${desfase}s">` +
      '<rect x="-104" width="206" height="40" rx="20"/><circle r="45"/><circle cx="48" r="32"/><circle cx="-52" r="26"/></g></g>';
  }
  svg +=
    '<path d="M0 390Q120 240 308 385Q500 240 665 385Q980 202 1280 348V768H0" fill="#79c5a0"/><path d="M0 431Q280 330 649 433T1280 380V768H0" fill="#a7df70"/><ellipse cx="440" cy="485" rx="508" ry="63" fill="#55d9ea"/><path d="M0 512Q470 589 786 491T1280 491V768H0" fill="#8bd451"/><path d="M0 660Q361 578 720 673T1280 643V768H0" fill="#71c555"/>';
  for (let [x, y, s] of [
    [34, 504, 1.4],
    [175, 429, 0.51],
    [677, 441, 0.84],
    [763, 448, 1.2],
    [1210, 485, 1.5],
  ]) {
    svg +=
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') scale(' +
      s +
      ')" stroke="#275849" stroke-width="4"><rect x="-16" y="-92" width="32" height="94" rx="8" fill="#a46138"/><g fill="#4fb65a"><circle cx="-35" cy="-94" r="47"/><circle cx="35" cy="-94" r="47"/><circle cy="-141" r="54" fill="#7ad549"/></g><circle cx="-26" cy="-107" r="9" fill="#ff7457"/><circle cx="31" cy="-131" r="9" fill="#ff7457"/></g>';
  }
  for (let i = 0; i < 48; i++) {
    svg +=
      '<text x="' +
      ((i * 191) % 1270) +
      '" y="' +
      (565 + ((i * 43) % 211)) +
      '" fill="' +
      (i % 2 ? '#ffedad' : '#fff') +
      '" font-size="' +
      (16 + (i % 6) * 3) +
      '">✿</text>';
  }
  return svg + '</svg>';
}
export { img, order };
