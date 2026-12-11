/**
 * Crea un elemento DOM con texto seguro (textContent, nunca innerHTML).
 * Se usa para armar popups de Leaflet con datos que vienen de la base de datos.
 */
export function el(etiqueta, { texto, estilo, hijos = [] } = {}) {
  const nodo = document.createElement(etiqueta);
  if (texto !== undefined) nodo.textContent = String(texto);
  if (estilo) Object.assign(nodo.style, estilo);
  hijos.forEach((hijo) => nodo.append(hijo));
  return nodo;
}
