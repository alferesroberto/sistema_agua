const MENSAJES_CONOCIDOS = {
  LECTURA_DUPLICADA: 'Ya existe una lectura de este período para esta acometida.',
  PERIODO_NO_ABIERTO: 'No hay un período de lecturas configurado para esta fecha.',
  PERIODO_NO_INICIADO: 'Aún no inicia el período de lecturas.',
  PERIODO_CERRADO: 'El período de lecturas ya cerró; esta lectura se tomó fuera de fechas.',
  FACTURAS_CON_PAGOS: 'Ya hay pagos registrados en este período; no se puede rehacer.',
  FACTURA_CON_PAGOS: 'La factura ya tiene pagos y no se puede ajustar.',
  FACTURA_NO_ENCONTRADA: 'La factura no existe. Actualiza la lista.',
  PAGO_EXCEDE_SALDO: 'El pago es mayor que el saldo de la factura.',
  PAGO_NO_ENCONTRADO: 'El pago no existe.',
  LECTURA_NO_ENCONTRADA: 'La lectura ya no existe. Actualiza la ficha.',
  SIN_CAMBIO: 'La lectura nueva es igual a la registrada.',
  MOTIVO_REQUERIDO: 'Escribe el motivo de la corrección (mínimo 3 letras).',
  FACTURA_EXISTE: 'Ya hay factura de este período (o del siguiente). Bórralas en Facturas, corrige la lectura y vuelve a generarlas.',
  FECHA_ANTERIOR_APERTURA: 'La fecha es anterior a la apertura de la cuenta (los registros empiezan en la fecha del saldo inicial).',
  FECHA_INVALIDA: 'La fecha no es válida.',
  CATEGORIA_INVALIDA: 'La categoría no corresponde a un ingreso/gasto o no existe.',
  MONTO_INVALIDO: 'El monto debe ser mayor que cero.',
  MOVIMIENTO_NO_ENCONTRADO: 'El movimiento ya no existe. Actualiza la lista.',
  MOVIMIENTO_ANULADO: 'Ese movimiento ya está anulado.',
  ES_TRASLADO: 'Un traslado no se edita: anúlalo y regístralo de nuevo.',
  TRASLADO_MISMA_CUENTA: 'El traslado necesita dos cuentas distintas.',
  CUENTA_NO_ENCONTRADA: 'La cuenta no existe.',
  CUENTA_INACTIVA: 'La cuenta está inactiva.',
  SIN_CONCILIACION_CAJA: 'La caja chica no se concilia con el banco.',
  PERIODO_DIRECTIVA_SOLAPADO: 'Ese órgano ya tiene un período que se cruza con esas fechas.',
  miembros_directiva_firma_unica: 'Ya hay un presidente o tesorero (quien firma) en este período.',
  NO_AUTORIZADO: 'Tu cuenta no tiene permiso para realizar esta acción.',
  ACOMETIDA_NO_ENCONTRADA: 'La acometida ya no existe. Actualiza la lista.',
  SIN_ZONA: 'Esta acometida no tiene zona asignada para reordenar la ruta.',
  ESTADO_INVALIDO: 'El estado del medidor no es válido.',
  LECTURA_INVALIDA: 'La lectura ingresada no es válida.',
  DATOS_INVALIDOS: 'Revisa los datos ingresados.',
  NO_COBRADO: 'Solo se puede entregar el regalo a quien ya está cobrado.',
  YA_ENTREGADO: 'Este regalo ya fue entregado.',
  FOTO_TIPO_INVALIDO: 'La foto debe ser una imagen JPG, PNG o WebP.',
  FOTO_MUY_GRANDE: 'La foto es demasiado grande (máximo 15 MB).',
  FOTO_INVALIDA: 'No se pudo procesar la foto. Intenta tomarla de nuevo.'
};

/**
 * Convierte cualquier error en un mensaje seguro para mostrar al usuario.
 * El detalle técnico se deja solo en la consola.
 */
export function mensajeDeError(error, porDefecto = 'Ocurrió un error. Intenta de nuevo.') {
  console.error(error);

  const texto = String(error?.message ?? '');
  for (const [codigo, mensaje] of Object.entries(MENSAJES_CONOCIDOS)) {
    if (texto.includes(codigo)) return mensaje;
  }

  if (error?.code === '42501' || /row-level security|permission denied/i.test(texto)) {
    return MENSAJES_CONOCIDOS.NO_AUTORIZADO;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'Sin conexión. Revisa tu señal e intenta de nuevo.';
  }
  if (/failed to fetch|network|load failed/i.test(texto)) {
    return 'No se pudo conectar con el servidor. Revisa tu señal e intenta de nuevo.';
  }
  return porDefecto;
}

/** Falla de conexión o del servidor: vale la pena reintentar más tarde. */
export function esErrorDeRed(error) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  const texto = `${error?.name ?? ''} ${error?.message ?? ''}`;
  const estado = Number(error?.status ?? error?.statusCode);
  return /failed to fetch|network|load failed|abort|timeout|timed out/i.test(texto) || estado >= 500 || estado === 0;
}

/** La sesión venció: hay que volver a iniciar sesión antes de enviar. */
export function esErrorDeSesion(error) {
  return Number(error?.status ?? error?.statusCode) === 401 || error?.code === 'PGRST301' || /jwt/i.test(error?.message ?? '');
}
