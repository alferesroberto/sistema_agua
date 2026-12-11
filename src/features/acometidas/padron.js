import { compararOrdenRuta } from './ordenRuta';

/**
 * Une acometidas con beneficiario, caserío, zona y lectura del período en curso.
 * Usa Maps (búsqueda directa) en lugar de .find() dentro de .map(), que era O(n²).
 */
export function unirPadron({ zonas, caserios, beneficiarios, acometidas, lecturas }) {
  const zonaPorId = new Map(zonas.map((z) => [z.id, z]));
  const caserioPorId = new Map(caserios.map((c) => [c.id, c]));
  const beneficiarioPorId = new Map(beneficiarios.map((b) => [b.id, b]));
  const lecturaPorAcometida = new Map(lecturas.map((l) => [l.acometida_id, l]));

  return acometidas
    .map((a) => {
      const beneficiario = beneficiarioPorId.get(a.beneficiario_id);
      const caserio = caserioPorId.get(a.caserio_id);
      const zona = caserio ? zonaPorId.get(caserio.zona_id) : undefined;

      return {
        ...a,
        nombre_beneficiario: beneficiario?.nombre_completo ?? 'Sin Nombre',
        nombre_caserio: caserio?.nombre_caserio ?? 'Sin Caserío',
        zona_id: caserio?.zona_id ?? null,
        nombre_zona: zona?.nombre_zona ?? 'Sin Zona',
        lectura_periodo: lecturaPorAcometida.get(a.id) ?? null
      };
    })
    .sort(compararOrdenRuta);
}

export function requiereAtencion(acometida) {
  const lectura = acometida.lectura_periodo;
  if (!lectura) return false;
  return Boolean(
    lectura.requiere_atencion ||
      (lectura.estado_medidor_reportado && lectura.estado_medidor_reportado !== 'BUENO')
  );
}

export function resumenAvance(acometidas) {
  const activas = acometidas.filter((a) => a.activo !== false);
  const leidos = activas.filter((a) => a.lectura_periodo).length;
  const total = activas.length;

  return {
    activas,
    totalActivos: total,
    totalLeidos: leidos,
    totalPendientes: total - leidos,
    porcentajeAvance: total > 0 ? Math.round((leidos / total) * 100) : 0,
    casosAtencion: activas.filter(requiereAtencion)
  };
}

export function avancePorCaserio(acometidas) {
  const porClave = new Map();

  for (const a of acometidas) {
    const clave = a.caserio_id ?? a.nombre_caserio;
    if (!porClave.has(clave)) {
      porClave.set(clave, { id: clave, nombre: a.nombre_caserio, zona: a.nombre_zona, total: 0, leidos: 0 });
    }
    const item = porClave.get(clave);
    item.total += 1;
    if (a.lectura_periodo) item.leidos += 1;
  }

  return [...porClave.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export function filtrarAcometidas(acometidas, filtroZona, busqueda) {
  const termino = busqueda.toLowerCase().trim();

  return acometidas
    .filter((a) => {
      const cumpleZona = filtroZona === 'TODAS' || String(a.zona_id) === String(filtroZona);
      const cumpleBusqueda =
        !termino ||
        String(a.numero_servicio).includes(termino) ||
        a.nombre_beneficiario.toLowerCase().includes(termino) ||
        String(a.medidor_numero || '').toLowerCase().includes(termino) ||
        a.nombre_caserio.toLowerCase().includes(termino);

      return cumpleZona && cumpleBusqueda;
    })
    .sort(compararOrdenRuta);
}
