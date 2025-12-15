import { useEffect, useState } from "react";
import { api } from "../../api";
import "../../Styles/user/UserTables.css"; // Using consistent table styles

export default function TareasAseo() {
  const [tareas, setTareas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const cargarTareas = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get("/aseo/tareas/");
      setTareas(res.data);
    } catch (err) {
      console.error("Error cargando tareas de aseo", err);
      setError("No se pudieron cargar las tareas de aseo.");
    } finally {
      setLoading(false);
    }
  };

  const marcarComoLimpia = async (tareaId) => {
    try {
      await api.patch(`/aseo/tareas/${tareaId}/`, {
        estado_limpieza: "COMPLETADA",
      });
      cargarTareas(); // Refresh the list from the server to ensure consistency
    } catch (err) {
      console.error("Error marcando como limpia", err);
      // import dinámico correcto: await devuelve el módulo, no una promesa con .then
      try {
        const mod = await import('sweetalert2');
        const Swal = mod && (mod.default || mod);
        if (Swal && typeof Swal.fire === 'function') {
          Swal.fire({ title: 'Error', text: 'No se pudo marcar la sala como limpia.', icon: 'error' });
        } else {
          alert("No se pudo marcar la sala como limpia.");
        }
      } catch (e) {
        alert("No se pudo marcar la sala como limpia.");
      }
    }
  };

  useEffect(() => {
    cargarTareas();
  }, []);

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="page-title">Tareas de Aseo Pendientes</h1>
        <button className="btn-edit" onClick={cargarTareas}>
          Actualizar
        </button>
      </div>

      {loading && <p>Cargando tareas...</p>}
      {error && <p className="error">{error}</p>}

      <div className="card-table">
        <table>
          <thead>
            <tr>
              <th>Espacio</th>
              <th>Fecha</th>
              <th>Horario</th>
              <th>Reservado por</th>
              <th>Estado Limpieza</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {!loading && !error && tareas.length === 0 ? (
              <tr>
                <td colSpan="6">No hay tareas de limpieza pendientes.</td>
              </tr>
            ) : (
              tareas.map((t) => (
                <tr key={t.id}>
                  <td>{t.espacio?.nombre || "N/A"}</td>
                  <td>{t.fecha || "N/A"}</td>
                  <td>{`${t.hora_inicio.substring(0,5)} - ${t.hora_fin.substring(0,5)}`}</td>
                  <td>{t.usuario?.username || "N/A"}</td>
                  <td>
                    <span className={`estado estado-${t.estado_limpieza.toLowerCase()}`}>
                      {t.estado_limpieza}
                    </span>
                  </td>
                  <td>
                    {t.estado_limpieza === "COMPLETADA" ? (
                      <span style={{ color: 'green' }}>✔ Completada</span>
                    ) : (
                      <button
                        className="action-btn"
                        onClick={() => marcarComoLimpia(t.id)}
                      >
                        Marcar como Completa
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
