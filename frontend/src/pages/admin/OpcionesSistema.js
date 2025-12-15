import React, { useState, useEffect } from "react";
import { api } from "../../api";
import "../../Styles/admin/OpcionesSistema.css";
import Swal from 'sweetalert2';

export default function OpcionesSistema() {
  const [config, setConfig] = useState({
    max_reservas_por_usuario: 0,
    dias_max_anticipacion: 0,
    duracion_max_reserva_horas: 0,
    horario_apertura: "00:00:00",
    horario_cierre: "00:00:00",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        setLoading(true);
        const response = await api.get("/configuracion/");
        setConfig(response.data);
        setError(null);
      } catch (error) {
        setError("Error al cargar la configuración del sistema.");
        console.error("Error fetching config:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setConfig((prevConfig) => ({
      ...prevConfig,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const confirmed = await Swal.fire({
      title: 'Guardar cambios',
      text: '¿Deseas guardar los cambios en la configuración del sistema?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, guardar',
      cancelButtonText: 'Cancelar'
    });
    if (!confirmed.isConfirmed) return;
    try {
      setLoading(true);
      setSuccess(null);
      setError(null);
      const response = await api.patch("/configuracion/", config);
      setConfig(response.data);
      setSuccess("¡Configuración guardada exitosamente!");
      Swal.fire('Guardado', 'La configuración fue guardada.', 'success');
    } catch (error) {
      setError("Error al guardar la configuración.");
      console.error("Error updating config:", error);
      Swal.fire('Error', 'No se pudo guardar la configuración.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreDefaults = async () => {
    const defaults = {
      max_reservas_por_usuario: 3,
      dias_max_anticipacion: 30,
      duracion_max_reserva_horas: 4,
      horario_apertura: '08:00:00',
      horario_cierre: '21:00:00'
    };
    const confirmed = await Swal.fire({
      title: 'Restaurar valores por defecto',
      text: 'Esto reemplazará la configuración actual con los valores por defecto. ¿Continuar? ',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, restaurar',
      cancelButtonText: 'Cancelar'
    });
    if (!confirmed.isConfirmed) return;
    try {
      setLoading(true);
      const response = await api.patch('/configuracion/', defaults);
      setConfig(response.data);
      setSuccess('Valores por defecto restaurados.');
      Swal.fire('Restaurado', 'Se aplicaron los valores por defecto.', 'success');
    } catch (err) {
      console.error('Error restoring defaults', err);
      Swal.fire('Error', 'No se pudo restaurar los valores por defecto.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-section-container">
      <h1 className="page-title">Opciones del Sistema</h1>
      {loading && <p>Cargando...</p>}
      {error && <p className="error-message">{error}</p>}
      {success && <p className="success-message">{success}</p>}
      {!loading && !error && (
        <form onSubmit={handleSubmit} className="opciones-form card">
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="max_reservas_por_usuario">
                Máximo de Reservas por Usuario
              </label>
              <input
                type="number"
                id="max_reservas_por_usuario"
                name="max_reservas_por_usuario"
                value={config.max_reservas_por_usuario}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="form-group">
              <label htmlFor="dias_max_anticipacion">
                Días Máximos de Anticipación para Reservar
              </label>
              <input
                type="number"
                id="dias_max_anticipacion"
                name="dias_max_anticipacion"
                value={config.dias_max_anticipacion}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="form-group">
              <label htmlFor="duracion_max_reserva_horas">
                Duración Máxima de Reserva (horas)
              </label>
              <input
                type="number"
                id="duracion_max_reserva_horas"
                name="duracion_max_reserva_horas"
                value={config.duracion_max_reserva_horas}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="form-group">
              <label htmlFor="horario_apertura">Horario de Apertura</label>
              <input
                type="time"
                id="horario_apertura"
                name="horario_apertura"
                value={config.horario_apertura}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="form-group">
              <label htmlFor="horario_cierre">Horario de Cierre</label>
              <input
                type="time"
                id="horario_cierre"
                name="horario_cierre"
                value={config.horario_cierre}
                onChange={handleChange}
                className="form-control"
              />
            </div>
          </div>

          <div style={{display:'flex', gap: '10px', marginTop: '10px'}}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Guardando..." : "Guardar Cambios"}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => { setConfig({
              max_reservas_por_usuario: 0,
              dias_max_anticipacion: 0,
              duracion_max_reserva_horas: 0,
              horario_apertura: '00:00:00',
              horario_cierre: '00:00:00'
            }); setSuccess(null); setError(null); }}>Limpiar</button>
            <button type="button" className="btn btn-danger" onClick={handleRestoreDefaults}>Restaurar por defecto</button>
          </div>
        </form>
      )}
    </div>
  );
}
