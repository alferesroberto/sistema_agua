import { PERIODO } from '../../shared/lib/config';

/**
 * Muestra como "leídas" las acometidas con una lectura guardada en el teléfono que aún no se
 * envía, para que el avance, las listas y el mapa reflejen el trabajo hecho sin esperar la señal.
 */
export function aplicarPendientes(acometidas, pendientes) {
  const porAcometida = new Map(
    pendientes.filter((p) => p.estado !== 'error' && p.periodo.clave === PERIODO.clave).map((p) => [p.acometidaId, p])
  );
  if (porAcometida.size === 0) return acometidas;

  return acometidas.map((a) => {
    const pendiente = porAcometida.get(a.id);
    if (!pendiente || a.lectura_periodo) return a;

    return {
      ...a,
      lectura_periodo: {
        id: `local-${pendiente.id}`,
        acometida_id: a.id,
        lectura_anterior: pendiente.lecturaBase,
        lectura_actual: pendiente.lecturaActual,
        consumo_m3: pendiente.lecturaActual - pendiente.lecturaBase,
        estado_medidor_reportado: pendiente.estadoMedidor,
        requiere_atencion: pendiente.requiereAtencion,
        observaciones: pendiente.observaciones || null,
        pendiente_envio: true
      }
    };
  });
}
