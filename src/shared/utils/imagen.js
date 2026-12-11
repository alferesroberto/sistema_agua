const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANO_MAX_ORIGINAL = 15 * 1024 * 1024;
const LADO_MAX = 1280; // suficiente para leer el medidor y liviana para señal débil
const CALIDAD_JPEG = 0.72;

/**
 * Valida y comprime una foto antes de subirla.
 * Al volver a dibujarla en un canvas se descartan los metadatos EXIF (incluido el GPS
 * embebido de la cámara) y el archivo queda mucho más liviano para datos móviles.
 * Si se da `etiqueta`, se imprime en una franja al pie (servicio, medidor, fecha y hora),
 * así la foto nunca se confunde con otra aunque se suba después.
 * Devuelve un Blob JPEG, o null si no hay archivo.
 */
export async function prepararFoto(archivo, etiqueta = '') {
  if (!archivo) return null;
  if (!TIPOS_PERMITIDOS.includes(archivo.type)) throw new Error('FOTO_TIPO_INVALIDO');
  if (archivo.size > TAMANO_MAX_ORIGINAL) throw new Error('FOTO_MUY_GRANDE');

  let bitmap;
  try {
    bitmap = await createImageBitmap(archivo);
  } catch {
    throw new Error('FOTO_INVALIDA');
  }

  const escala = Math.min(1, LADO_MAX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();

  if (etiqueta) {
    const contexto = canvas.getContext('2d');
    const alto = Math.max(22, Math.round(canvas.height * 0.045));
    contexto.fillStyle = 'rgba(0, 0, 0, 0.6)';
    contexto.fillRect(0, canvas.height - alto, canvas.width, alto);
    contexto.fillStyle = '#ffffff';
    contexto.font = `bold ${Math.round(alto * 0.6)}px sans-serif`;
    contexto.textBaseline = 'middle';
    contexto.fillText(etiqueta, Math.round(alto * 0.4), canvas.height - alto / 2, canvas.width - alto * 0.8);
  }

  const blob = await new Promise((resolver) => canvas.toBlob(resolver, 'image/jpeg', CALIDAD_JPEG));
  if (!blob) throw new Error('FOTO_INVALIDA');
  return blob;
}
