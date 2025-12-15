import React, { useEffect, useState } from "react";
import { api } from "../../api";
import Swal from 'sweetalert2';
import "../../Styles/user/UserTables.css";
import "../../Styles/user/UserNotifications.css";

export default function NotificacionesList() {
  const [notificaciones, setNotificaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchNotificaciones = async () => {
      try {
        setLoading(true);
        const response = await api.get("/notificaciones/");
        setNotificaciones(response.data);
      } catch (err) {
        console.error("Error al obtener las notificaciones:", err);
        setError("No se pudieron cargar las notificaciones.");
      } finally {
        setLoading(false);
      }
    };

    fetchNotificaciones();
  }, []);

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notificaciones/${id}/`, { leida: true });
      setNotificaciones(ns => ns.map(n => n.id === id ? { ...n, leida: true } : n));
    } catch (err) {
      console.error('Error marcando como leída', err);
      Swal.fire('Error', 'No se pudo marcar como leída.', 'error');
    }
  };

  const removeNotification = async (id) => {
    const conf = await Swal.fire({ title: 'Eliminar notificación', text: '¿Eliminar esta notificación?', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar' });
    if (!conf.isConfirmed) return;
    try {
      await api.delete(`/notificaciones/${id}/`);
      setNotificaciones(ns => ns.filter(n => n.id !== id));
    } catch (err) {
      console.error('Error eliminando notificacion', err);
      Swal.fire('Error', 'No se pudo eliminar.', 'error');
    }
  };

  const markAllRead = async () => {
    const unread = notificaciones.filter(n => !n.leida);
    if (unread.length === 0) return Swal.fire('Info', 'No hay notificaciones sin leer.', 'info');
    try {
      await Promise.all(unread.map(n => api.patch(`/notificaciones/${n.id}/`, { leida: true })));
      setNotificaciones(ns => ns.map(n => ({ ...n, leida: true })));
      Swal.fire('Hecho', 'Todas las notificaciones se marcaron como leídas.', 'success');
    } catch (err) {
      console.error('Error marcando todas', err);
      Swal.fire('Error', 'No se pudo marcar todas como leídas.', 'error');
    }
  };

  if (loading) {
    return <div className="page-container"><p>Cargando notificaciones...</p></div>;
  }

  if (error) {
    return <div className="page-container"><p className="error">{error}</p></div>;
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Notificaciones</h1>

      <div className="notifications-toolbar">
        <button className="action-btn" onClick={markAllRead}>Marcar todas como leídas</button>
      </div>

      <div className="notifications-list">
        {notificaciones.length === 0 && <div className="muted">No tienes notificaciones.</div>}
        {notificaciones.map(n => (
          <div key={n.id} className={`notification-card ${n.leida ? 'read' : 'unread'}`}>
            <div className="notification-body">
              <div className="notification-message">{n.mensaje}</div>
              <div className="notification-date">{formatDate(n.fecha_envio)}</div>
            </div>
            <div className="notification-actions">
              {!n.leida && <button className="btn-small" onClick={() => markAsRead(n.id)}>Marcar leída</button>}
              <button className="btn-small-outline" onClick={() => removeNotification(n.id)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
