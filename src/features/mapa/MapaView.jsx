import MapaMedidores from './MapaMedidores';

export default function MapaView({ zonas, totalActivas, acometidasFiltradas, filtroZona, setFiltroZona }) {
  return (
    <div>
      <div className="filtros">
        <select aria-label="Filtrar por zona" value={filtroZona} onChange={(e) => setFiltroZona(e.target.value)}>
          <option value="TODAS">Todas las Zonas ({totalActivas})</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nombre_zona}
            </option>
          ))}
        </select>
      </div>

      <MapaMedidores acometidas={acometidasFiltradas} />
    </div>
  );
}
