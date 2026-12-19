/** Cada paso evalúa de izquierda a derecha. Una acción consumida detiene el selector. */
export type Nodo<T> = (contexto: T) => boolean;
export function selector<T>(...hijos: Nodo<T>[]): Nodo<T> {
  return (contexto) => hijos.some((hijo) => hijo(contexto));
}
export function secuencia<T>(...hijos: Nodo<T>[]): Nodo<T> {
  return (contexto) => hijos.every((hijo) => hijo(contexto));
}
export function accion<T>(hacer: (contexto: T) => void): Nodo<T> {
  return (contexto) => {
    hacer(contexto);
    return true;
  };
}
