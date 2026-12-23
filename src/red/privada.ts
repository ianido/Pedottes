/** Solo el organizador escribe el destino. Las invitaciones nunca seleccionan un servidor remoto. */
export function hostRender(texto: string) {
  const coincidencia = /^(?:https:\/\/)?([a-z0-9][a-z0-9-]{0,62}\.onrender\.com)\/?$/i.exec(
    texto.trim(),
  );
  return coincidencia?.[1].toLowerCase() ?? '';
}

export function invitacionActual() {
  const tipo = document.documentElement?.dataset?.piloto;
  if (tipo !== 'invitado' && tipo !== 'local') return;
  const parametros = new URLSearchParams(location.hash.slice(1));
  const codigo = parametros.get('sala') ?? '',
    invitacion = parametros.get('pase') ?? '';
  if (/^\d{5}$/.test(codigo) && /^[a-f0-9-]{36}$/.test(invitacion)) return { codigo, invitacion };
}

export function enlaceSala(codigo: string, pase: string, destino: string) {
  const base = destino
    ? 'https://' + destino + '/invitado'
    : location.origin + (location.protocol === 'https:' ? '/invitado' : '/');
  return base + '#' + new URLSearchParams({ sala: codigo, pase });
}
