import React, { useEffect, useState } from "react";
import { api } from "../../api";
import { useNavigate } from "react-router-dom";
import '../../Styles/user/CrearReserva.css';
import "../../Styles/user/UserTables.css";

export default function CrearReserva() {
  const [espacios, setEspacios] = useState([]);
  const [selectedEspacio, setSelectedEspacio] = useState("");
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("09:00");
  const [requiereAseo, setRequiereAseo] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    // Protege la página: si el role en localStorage es admin, redirige
    const role = localStorage.getItem('role');
    if (role === 'admin') {
      navigate('/admin/home');
      return;
    }

    const fetchEspacios = async () => {
      try {
        setLoading(true);
        const res = await api.get("/espacios/");
        setEspacios(res.data);
        // por defecto seleccionar el primero
        if (res.data.length > 0) setSelectedEspacio(res.data[0].id);

        // fecha por defecto mañana
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        setFecha(tomorrow.toISOString().split("T")[0]);
      } catch (err) {
        console.error(err);
        setError("No se pudieron cargar los espacios.");
      } finally {
        setLoading(false);
      }
    };

    fetchEspacios();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!selectedEspacio) {
      setError("Debes seleccionar un espacio.");
      return;
    }

    try {
      // calcular hora_fin +1 hora
      const [hh, mm] = hora.split(":");
      let finH = parseInt(hh, 10) + 1;
      let finM = mm;
      if (finH >= 24) finH = finH - 24;
      const hora_fin = `${finH.toString().padStart(2, '0')}:${finM}`;

      const payload = {
        espacio: selectedEspacio,
        fecha: fecha,
        hora_inicio: hora,
        hora_fin: hora_fin,
        requiere_aseo: requiereAseo,
        estado: "PENDIENTE",
      };

      await api.post("/reservas/", payload);
      setSuccess("Reserva solicitada con éxito.");
      // redirigir a mis reservas tras un corto delay
      setTimeout(() => navigate("/user/reservas"), 900);
    } catch (err) {
      console.error(err);
      // si la API devuelve detalle, extraer mensaje legible
      if (err.response && err.response.data) {
        const data = err.response.data;
        if (data.error) setError(data.error);
        else if (data.hora_fin) setError(data.hora_fin);
        else {
          try {
            // mostrar primer valor
            const first = Object.values(data)[0];
            setError(typeof first === 'string' ? first : JSON.stringify(first));
          } catch {
            setError(JSON.stringify(data));
          }
        }
      } else {
        setError("Error al crear la reserva.");
      }
    }
  };

  if (loading) return <div className="page-container"><p>Cargando...</p></div>;

  return (
    <div className="container">
      <h1 className="page-title">Crear Reserva</h1>

      {error && <p className="error-message">{error}</p>}
      {success && <p className="success-message">{success}</p>}

      <div className="card-table">
        <form onSubmit={handleSubmit} className="simple-form card" style={{padding: '1rem'}}>
          <div className="form-group">
            <label>Espacio</label>
            <select value={selectedEspacio} onChange={(e) => setSelectedEspacio(e.target.value)}>
              {espacios.map((esp) => (
                <option key={esp.id} value={esp.id}>{esp.nombre} - {esp.tipo} ({esp.capacidad})</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Fecha</label>
            <button type="button" className="cancel-btn" onClick={() => navigate('/user/reservas')}>Cancelar</button>
            <button type="submit" className="action-btn">Crear Reserva</button>
          </div>

          <div className="form-group">
            <label>Hora inicio</label>
            <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} required />
          </div>

          <div className="form-group checkbox">
            <label>
              <input type="checkbox" checked={requiereAseo} onChange={(e) => setRequiereAseo(e.target.checked)} /> Requiere aseo
            </label>
          </div>

          <div className="modal-actions">
            <button type="submit" className="action-btn">Crear Reserva</button>
            <button type="button" className="cancel-btn" onClick={() => navigate('/user/home')}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
