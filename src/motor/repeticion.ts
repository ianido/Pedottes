/** Tiempo fijo en pasos de 10 ms. Las entradas se anotan al llegar a la autoridad. */
export const versionMotor = '3.1.0';
export function aleatorio(semilla: number) {
  return () => (semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0) / 4294967296;
}
export interface Cinta<C, A> {
  version: string;
  config: C;
  pasos: number;
  entradas: { paso: number; accion: A }[];
  controles: { paso: number; marca: string }[];
}
interface Destino<A> {
  ejecutar(a: A): void;
  avanzar(): void;
  marca(): string;
}
export function marca(datos: unknown) {
  const texto = JSON.stringify(datos);
  let valor = 0;
  for (let i = 0; i < texto.length; i++) valor = (Math.imul(31, valor) + texto.charCodeAt(i)) >>> 0;
  return valor.toString(16);
}
export class Grabador<C, A> {
  readonly cinta: Cinta<C, A>;
  constructor(
    config: C,
    private destino: Destino<A>,
  ) {
    this.cinta = {
      config: structuredClone(config),
      version: versionMotor,
      pasos: 0,
      entradas: [],
      controles: [],
    };
  }
  ejecutar(accion: A) {
    this.destino.ejecutar(accion);
    this.cinta.entradas.push({ paso: this.cinta.pasos, accion: structuredClone(accion) });
  }
  avanzar() {
    this.destino.avanzar();
    if (++this.cinta.pasos % 500 === 0)
      this.cinta.controles.push({ paso: this.cinta.pasos, marca: this.destino.marca() });
  }
  guardar() {
    const copia = structuredClone(this.cinta);
    copia.controles.push({ paso: copia.pasos, marca: this.destino.marca() });
    return copia;
  }
}
export class Reproductor<C, A> {
  paso = 0;
  private indice = 0;
  private control = 0;
  constructor(
    readonly cinta: Cinta<C, A>,
    private destino: Destino<A>,
  ) {
    if (
      cinta.version !== versionMotor ||
      !Number.isSafeInteger(cinta.pasos) ||
      cinta.pasos < 0 ||
      cinta.pasos > 360000 ||
      !Array.isArray(cinta.entradas) ||
      !Array.isArray(cinta.controles) ||
      cinta.controles.at(-1)?.paso !== cinta.pasos
    )
      throw Error('Grabación incompatible o incompleta');
    let previo = 0;
    for (const e of cinta.entradas) {
      if (!Number.isSafeInteger(e.paso) || e.paso < previo || e.paso > cinta.pasos)
        throw Error('Orden fuera de secuencia');
      previo = e.paso;
    }
    this.verificar();
  }
  get fin() {
    return this.paso === this.cinta.pasos;
  }
  private verificar() {
    const { controles, entradas } = this.cinta;
    const comprobar = () => {
      if (controles[this.control++].marca !== this.destino.marca())
        throw Error('Divergencia en paso ' + this.paso);
    };
    if (this.control < controles.length - 1 && controles[this.control].paso === this.paso)
      comprobar();
    while (entradas[this.indice]?.paso === this.paso)
      this.destino.ejecutar(entradas[this.indice++].accion);
    if (this.fin) {
      if (this.control !== controles.length - 1) throw Error('Controles desordenados');
      comprobar();
    }
  }
  avanzar() {
    if (this.fin) return;
    this.destino.avanzar();
    this.paso++;
    this.verificar();
  }
}
