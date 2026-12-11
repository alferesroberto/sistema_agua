// Almacén local en el teléfono (IndexedDB) para guardar lecturas y fotos mientras no hay señal.
const NOMBRE_DB = 'sistema_agua_offline';
const TABLA = 'lecturas_pendientes';

let promesaDb = null;

function abrir() {
  if (!promesaDb) {
    promesaDb = new Promise((resolver, rechazar) => {
      const peticion = indexedDB.open(NOMBRE_DB, 1);
      peticion.onupgradeneeded = () => {
        peticion.result.createObjectStore(TABLA, { keyPath: 'id' });
      };
      peticion.onsuccess = () => resolver(peticion.result);
      peticion.onerror = () => {
        promesaDb = null;
        rechazar(peticion.error);
      };
    });
  }
  return promesaDb;
}

async function transaccion(modo, operacion) {
  const db = await abrir();
  return new Promise((resolver, rechazar) => {
    const tx = db.transaction(TABLA, modo);
    const peticion = operacion(tx.objectStore(TABLA));
    tx.oncomplete = () => resolver(peticion?.result);
    tx.onerror = () => rechazar(tx.error);
    tx.onabort = () => rechazar(tx.error);
  });
}

export const guardarRegistro = (registro) => transaccion('readwrite', (t) => t.put(registro));
export const listarRegistros = () => transaccion('readonly', (t) => t.getAll());
export const obtenerRegistro = (id) => transaccion('readonly', (t) => t.get(id));
export const borrarRegistro = (id) => transaccion('readwrite', (t) => t.delete(id));
