import React, { useEffect, useState } from "react";
import { api } from "../../api";
import "../../Styles/user/UserTables.css";
import "../../Styles/admin/Modal.css";

export default function EspaciosList() {
  const [espacios, setEspacios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Estado para el modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEspacio, setSelectedEspacio] = useState(null);
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");

  useEffect(() => {
    const fetchEspacios = async () => {
      try {
        setLoading(true);
        const response = await api.get("/espacios/");
        setEspacios(response.data);
      } catch (err) {
        console.error("Error al obtener los espacios:", err);
        setError("No se pudieron cargar los espacios. Intente de nuevo más tarde.");
      } finally {
        setLoading(false);
      }
    };

    fetchEspacios();
  }, []);

  const openModal = (espacio) => {
    setSelectedEspacio(espacio);
    // Por defecto, la fecha es mañana y la hora es las 09:00
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setFecha(tomorrow.toISOString().split("T")[0]);
    setHora("09:00");
    setIsModalOpen(true);
    setError("");
    setSuccess("");
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedEspacio(null);
  };

  const handleReserva = async (e) => {
    e.preventDefault();
    if (!selectedEspacio) return;

    try {
      // Calcular hora_fin agregando 1 hora a la hora de inicio
      const [hh, mm] = hora.split(":");
      let finH = parseInt(hh, 10) + 1;
      let finM = mm;
      if (finH >= 24) finH = finH - 24;
      const hora_fin = `${finH.toString().padStart(2, '0')}:${finM}`;

      const reservaData = {
        espacio: selectedEspacio.id,
        fecha: fecha,
        hora_inicio: hora,
        hora_fin: hora_fin,
        estado: "PENDIENTE",
      };

      await api.post("/reservas/", reservaData);
      setSuccess("Reserva solicitada con éxito. Recibirás una notificación cuando sea aprobada.");
      closeModal();
    } catch (err) {
      console.error("Error al crear la reserva:", err);
      if (err.response && err.response.data) {
        const data = err.response.data;
        if (data.error) setError(data.error);
        else {
          try {
            const first = Object.values(data)[0];
            setError(typeof first === 'string' ? first : JSON.stringify(first));
          } catch {
            setError(JSON.stringify(data));
          }
        }
      } else {
        setError("No se pudo solicitar la reserva. Verifica los datos o intenta más tarde.");
      }
    }
  };

  if (loading) {
    return <div className="page-container"><p>Cargando espacios...</p></div>;
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Espacios Disponibles</h1>

      {error && <p className="error-message">{error}</p>}
      {success && <p className="success-message">{success}</p>}

      <div className="card-table">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Tipo</th>
              <th>Capacidad</th>
              <th>Ubicación</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {espacios.length > 0 ? (
              espacios.map((e) => (
                <tr key={e.id}>
                  <td>{e.nombre}</td>
                  <td>{e.tipo}</td>
                  <td>{e.capacidad}</td>
                  <td>{e.ubicacion}</td>
                  <td>
                    <span className={`estado estado-${e.estado.toLowerCase()}`}>
                      {e.estado}
                    </span>
                  </td>
                  <td>
                    <button className="action-btn" onClick={() => openModal(e)}>
                      Reservar
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6">No hay espacios disponibles en este momento.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <span className="close-button" onClick={closeModal}>&times;</span>
            <h2>Reservar {selectedEspacio?.nombre}</h2>
            <form onSubmit={handleReserva}>
              <div className="form-group">
                <label>Fecha</label>
                <input
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Hora</label>
                <input
                  type="time"
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  required
                />
              </div>
              <div className="modal-actions">
                <button type="submit" className="action-btn">Confirmar Reserva</button>
                <button type="button" className="cancel-btn" onClick={closeModal}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
