import React, { useEffect, useState } from "react";
import { api } from "../../api";
import "../../Styles/user/UserTables.css";

export default function ReservasList() {
  const [reservas, setReservas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReservas = async () => {
      try {
        setLoading(true);
        const response = await api.get("/reservas/");
        setReservas(response.data);
      } catch (err) {
        console.error("Error al obtener las reservas:", err);
        setError("No se pudieron cargar las reservas. Intente de nuevo más tarde.");
      } finally {
        setLoading(false);
      }
    };

    fetchReservas();
  }, []);

  if (loading) {
    return <div className="page-container"><p>Cargando reservas...</p></div>;
  }

  if (error) {
    return <div className="page-container"><p className="error">{error}</p></div>;
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Mis Reservas</h1>

      <div className="card-table">
        <table>
          <thead>
            <tr>
              <th>Espacio</th>
              <th>Fecha</th>
              <th>Hora de Inicio</th>
              <th>Estado</th>
            </tr>
          </thead>

          <tbody>
            {reservas.length > 0 ? (
              reservas.map((r) => (
                <tr key={r.id}>
                  <td>{r.espacio_details ? r.espacio_details.nombre : ''}</td>
                  <td>{r.fecha}</td>
                  <td>{r.hora_inicio ? r.hora_inicio.substring(0, 5) : ''}</td>
                  <td>
                    <span className={`estado estado-${r.estado.toLowerCase()}`}>
                      {r.estado}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4">No tienes reservas.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
