export function compararOrdenRuta(a, b) {
  const ordenA = Number(a.orden_ruta);
  const ordenB = Number(b.orden_ruta);
  const aSinOrden = a.orden_ruta == null || Number.isNaN(ordenA);
  const bSinOrden = b.orden_ruta == null || Number.isNaN(ordenB);

  if (aSinOrden && bSinOrden) {
    return Number(a.numero_servicio) - Number(b.numero_servicio);
  }
  if (aSinOrden) return 1;
  if (bSinOrden) return -1;
  if (ordenA !== ordenB) return ordenA - ordenB;
  return Number(a.numero_servicio) - Number(b.numero_servicio);
}

export function acometidasDeLaZona(acometidas, zonaId) {
  return acometidas
    .filter((a) => String(a.zona_id) === String(zonaId))
    .sort(compararOrdenRuta);
}
