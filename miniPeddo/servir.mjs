// Servidor estático de desarrollo. No recibe órdenes del juego ni coordina WebRTC.
// Ejecutar con Node 20+ desde cualquier directorio. Solo escucha en esta computadora.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const tipos = {
  html: 'text/html',
  css: 'text/css',
  mjs: 'text/javascript',
  js: 'text/javascript',
  svg: 'image/svg+xml',
  txt: 'text/plain',
  md: 'text/plain',
};
const puerto = Number(process.argv[2] || 4173);
createServer(async (req, res) => {
  const ruta = req.url.split('?')[0];
  const archivo = ruta.endsWith('/') ? ruta + 'index.html' : ruta;
  const tipo = tipos[archivo.split('.').at(-1)];
  try {
    if (!tipo || !/^\/(?:[\w-]+\/)*[\w.-]+$/.test(archivo)) throw Error();
    const contenido = await readFile(new URL('.' + archivo, import.meta.url));
    res.writeHead(200, { 'Content-Type': tipo + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(contenido);
  } catch {
    res.writeHead(404);
    res.end('Recurso no encontrado');
  }
}).listen(puerto, '127.0.0.1', () => console.log('miniPeddo en http://127.0.0.1:' + puerto + '/'));
