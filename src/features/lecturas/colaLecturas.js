import { borrarRegistro, guardarRegistro, listarRegistros, obtenerRegistro } from '../../shared/offline/idb';
import { enviarLectura, subirFoto } from './api';
import { esErrorDeRed, esErrorDeSesion, mensajeDeError } from '../../shared/lib/errores';
import { PERIODO } from '../../shared/lib/config';

/**
 * Cola de lecturas guardadas en el teléfono. Cada registro lleva la lectura, sus fotos (ya
 * comprimidas y etiquetadas) y el período en que se tomó; se envía cuando hay conexión.
 */
export async function encolarLectura({ acometida, lecturaActual, estadoMedidor, requiereAtencion, observaciones, fotos, gps }) {
  const registro = {
    id: crypto.randomUUID(),
    acometidaId: acometida.id,
    numeroServicio: acometida.numero_servicio,
    beneficiario: acometida.nombre_beneficiario,
    lecturaBase: Number(acometida.lectura_base) || 0,
    lecturaActual,
    estadoMedidor,
    requiereAtencion,
    observaciones,
    gps,
    fotos, // [Blob|null, Blob|null]
    rutasFotos: [null, null],
    periodo: { mes: PERIODO.mes, anio: PERIODO.anio, clave: PERIODO.clave },
    estado: 'pendiente', // 'pendiente' | 'error'
    ultimoError: null,
    creadoEn: Date.now()
  };

  await guardarRegistro(registro);
  // Pide al navegador que no borre estos datos por falta de espacio.
  navigator.storage?.persist?.();
  return registro;
}

export const listarPendientes = () => listarRegistros();

export async function reactivarPendiente(id) {
  const registro = await obtenerRegistro(id);
  if (registro) await guardarRegistro({ ...registro, estado: 'pendiente', ultimoError: null });
}

export const descartarPendiente = (id) => borrarRegistro(id);

async function enviarRegistro(registro) {
  const rutas = [...registro.rutasFotos];

  for (let i = 0; i < 2; i++) {
    if (registro.fotos[i] && !rutas[i]) {
      rutas[i] = await subirFoto(registro.fotos[i], `${registro.periodo.clave}/${registro.acometidaId}/${registro.id}_${i + 1}.jpg`);
      // Si se corta la señal después, no se vuelve a subir esta foto.
      await guardarRegistro({ ...registro, rutasFotos: rutas });
    }
  }

  await enviarLectura({
    acometidaId: registro.acometidaId,
    periodo: registro.periodo,
    lecturaActual: registro.lecturaActual,
    estadoMedidor: registro.estadoMedidor,
    requiereAtencion: registro.requiereAtencion,
    observaciones: registro.observaciones,
    ruta1: rutas[0],
    ruta2: rutas[1],
    gps: registro.gps,
    tomadaEn: registro.creadoEn
  });
}

/**
 * Envía en orden todo lo pendiente. Se detiene si no hay red o venció la sesión (se reintenta
 * después); si una lectura falla por un error del servidor, la marca como "error" y sigue con las demás.
 */
export async function sincronizarCola() {
  const resultado = { enviadas: 0, duplicadas: 0, conError: 0, sinRed: false, sinSesion: false };
  const pendientes = (await listarRegistros()).filter((r) => r.estado !== 'error').sort((a, b) => a.creadoEn - b.creadoEn);

  for (const registro of pendientes) {
    try {
      await enviarRegistro(registro);
      await borrarRegistro(registro.id);
      resultado.enviadas++;
    } catch (error) {
      if (String(error?.message).includes('LECTURA_DUPLICADA')) {
        // Ya estaba registrada en el servidor (por ejemplo, el envío anterior sí llegó).
        await borrarRegistro(registro.id);
        resultado.duplicadas++;
      } else if (esErrorDeSesion(error)) {
        resultado.sinSesion = true;
        break;
      } else if (esErrorDeRed(error)) {
        resultado.sinRed = true;
        break;
      } else {
        const actual = (await obtenerRegistro(registro.id)) ?? registro;
        await guardarRegistro({ ...actual, estado: 'error', ultimoError: mensajeDeError(error, 'El servidor rechazó la lectura.') });
        resultado.conError++;
      }
    }
  }

  return resultado;
}
