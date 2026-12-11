import { MESES_ABREV } from '../../shared/lib/config';

export function formatearPeriodo(mes, anio) {
  return `${MESES_ABREV[mes - 1] || mes} ${anio}`;
}

/** Enmascara un DUI mostrando solo el último dígito (por si llega completo). */
export function enmascararDui(dui) {
  if (!dui) return null;
  const texto = String(dui);
  return '*'.repeat(Math.max(texto.length - 1, 0)) + texto.slice(-1);
}

/**
 * Diagnostica el último consumo frente al promedio de hasta 5 meses anteriores.
 * Recibe las lecturas ordenadas de la más reciente a la más antigua.
 */
export function analizarConsumo(lecturasOrdenadasDesc) {
  if (!lecturasOrdenadasDesc || lecturasOrdenadasDesc.length === 0) {
    return {
      estado: 'SIN_DATOS',
      tono: 'sin-datos',
      titulo: 'Sin historial de lecturas',
      detalle: 'Esta acometida aún no tiene lecturas mensuales registradas.',
      promedioAnterior: 0,
      ultimoConsumo: null,
      variacionPorcentaje: 0
    };
  }

  const ultima = lecturasOrdenadasDesc[0];
  const ultimoConsumo = Number(ultima.consumo_m3 ?? 0);

  // Hasta 5 meses anteriores a la última lectura forman su línea base.
  const anteriores = lecturasOrdenadasDesc
    .slice(1, 6)
    .map((l) => Number(l.consumo_m3))
    .filter((c) => Number.isFinite(c) && c >= 0);

  const baseCalculo = anteriores.length > 0 ? anteriores : [ultimoConsumo].filter((c) => Number.isFinite(c) && c >= 0);
  const suma = baseCalculo.reduce((acc, val) => acc + val, 0);
  const promedioAnterior = baseCalculo.length > 0 ? suma / baseCalculo.length : 0;

  // 1. Lectura negativa (error de digitación, cruce o cambio de medidor)
  if (ultimoConsumo < 0) {
    return {
      estado: 'NEGATIVO',
      tono: 'negativo',
      titulo: 'Anomalía crítica: Consumo negativo',
      detalle: `La lectura actual (${ultima.lectura_actual}) es menor que la anterior (${ultima.lectura_anterior}). Revisar cruce o cambio de medidor.`,
      promedioAnterior,
      ultimoConsumo,
      variacionPorcentaje: -100
    };
  }

  // Solo hay un mes registrado
  if (anteriores.length === 0) {
    return {
      estado: 'INICIAL',
      tono: 'inicial',
      titulo: 'Primer registro disponible',
      detalle: `Consumo inicial de ${ultimoConsumo} m³. Se requieren más meses para comparar tendencia.`,
      promedioAnterior: ultimoConsumo,
      ultimoConsumo,
      variacionPorcentaje: 0
    };
  }

  const diferencia = ultimoConsumo - promedioAnterior;
  const variacionPorcentaje =
    promedioAnterior > 0 ? Math.round((diferencia / promedioAnterior) * 100) : ultimoConsumo > 0 ? 100 : 0;

  // 2. Muy por encima del promedio (> +50% y al menos +5 m³ de diferencia real)
  if (variacionPorcentaje >= 50 && diferencia >= 5) {
    return {
      estado: 'ALTO',
      tono: 'alto',
      titulo: 'Consumo elevado respecto a su promedio',
      detalle: `Consumió ${ultimoConsumo} m³ frente a un promedio de ${promedioAnterior.toFixed(1)} m³ (+${variacionPorcentaje}%). Posible fuga interna o lectura mal tomada.`,
      promedioAnterior,
      ultimoConsumo,
      variacionPorcentaje
    };
  }

  // 3. Muy por debajo del promedio (< -50% cuando su promedio habitual es >= 5 m³)
  if (variacionPorcentaje <= -50 && promedioAnterior >= 5) {
    return {
      estado: 'BAJO',
      tono: 'bajo',
      titulo: 'Consumo inusualmente bajo',
      detalle: `Consumió ${ultimoConsumo} m³ frente a un promedio habitual de ${promedioAnterior.toFixed(1)} m³ (${variacionPorcentaje}%). Verificar medidor detenido o vivienda deshabitada.`,
      promedioAnterior,
      ultimoConsumo,
      variacionPorcentaje
    };
  }

  // 4. Dentro del rango normal
  return {
    estado: 'NORMAL',
    tono: 'normal',
    titulo: 'Consumo dentro de su promedio habitual',
    detalle: `El último consumo (${ultimoConsumo} m³) se mantiene acorde a su promedio histórico de ${promedioAnterior.toFixed(1)} m³.`,
    promedioAnterior,
    ultimoConsumo,
    variacionPorcentaje
  };
}
