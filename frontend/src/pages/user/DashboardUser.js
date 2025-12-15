import React, { useEffect, useState } from "react";
import { api } from "../../api";
import Swal from 'sweetalert2';
import { useNavigate } from "react-router-dom";
import "../../Styles/user/UserDashboard.css";

export default function DashboardUser() {
  const navigate = useNavigate();
  const [counts, setCounts] = useState({ reservas: 0, espacios: 0, notificaciones: 0 });
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        setLoading(true);
        const [rRes, eRes, nRes] = await Promise.all([
          api.get('/reservas/'),
          api.get('/espacios/'),
          api.get('/notificaciones/'),
        ]);

        const reservasCount = Array.isArray(rRes.data) ? rRes.data.length : 0;
        // contar solo espacios disponibles
        const espaciosCount = Array.isArray(eRes.data) ? eRes.data.filter(s => s.estado && s.estado.toLowerCase() === 'disponible').length : 0;
        const notificacionesCount = Array.isArray(nRes.data) ? nRes.data.length : 0;

        setCounts({ reservas: reservasCount, espacios: espaciosCount, notificaciones: notificacionesCount });
        // Calcular próximas reservas (fecha >= hoy), ordenadas
        if (Array.isArray(rRes.data)) {
          const today = new Date();
          const upcomingList = rRes.data
            .map(rv => ({
              ...rv,
              datetime: new Date(`${rv.fecha}T${rv.hora_inicio}`)
            }))
            .filter(rv => rv.datetime >= new Date(today.toISOString().split('T')[0] + 'T00:00:00'))
            .sort((a,b) => a.datetime - b.datetime)
            .slice(0,3);

          setUpcoming(upcomingList);
        }
      } catch (err) {
        console.error('Error fetching dashboard counts', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCounts();
  }, []);

  return (
    <div className="dashboard-user">

      <div className="dashboard-header">
        <h1>Panel de Usuario</h1>
        <p>Bienvenido a tu espacio personal dentro del sistema</p>
      </div>

      <div className="dashboard-grid">

        <div className="dashboard-card">
          <div className="card-icon">📅</div>
          <h3>Mis Reservas</h3>
          <p>Consulta y administra tus reservas activas.</p>
          <div className="card-meta">{loading ? '...' : `${counts.reservas} reservas`}</div>
          {upcoming.length > 0 ? (
            <ul className="upcoming-list">
              {upcoming.map(u => {
                const duration = u.hora_inicio && u.hora_fin ? (() => {
                  const toMin = (t) => { const [hh,mm] = t.split(':'); return parseInt(hh)*60 + parseInt(mm); };
                  const mins = toMin(u.hora_fin) - toMin(u.hora_inicio);
                  return `${Math.max(0, mins/60)}h`;
                })() : '';

                return (
                  <li key={u.id} style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                    <span>{u.fecha} {u.hora_inicio ? u.hora_inicio.substring(0,5) : ''} - {u.espacio_details ? u.espacio_details.nombre : (u.espacio && u.espacio.nombre)} {u.estado ? `(${u.estado})` : ''} {duration ? `· ${duration}` : ''}</span>
                    {u.estado !== 'CANCELADA' && (
                      <button className="cancel-btn" onClick={async () => {
                        const res = await Swal.fire({
                          title: '¿Cancelar esta reserva?',
                          text: 'Esta acción cancelará la reserva seleccionada.',
                          icon: 'warning',
                          showCancelButton: true,
                          confirmButtonText: 'Sí, cancelar',
                          cancelButtonText: 'No'
                        });
                        if (!res.isConfirmed) return;
                        try {
                          const apiRes = await api.post(`/reservas/${u.id}/cancel/`);
                          // refrescar conteos y próximas
                          const [rRes] = await Promise.all([api.get('/reservas/')]);
                          const reservasCount = Array.isArray(rRes.data) ? rRes.data.length : 0;
                          setCounts(c => ({...c, reservas: reservasCount}));
                          const today = new Date();
                          const upcomingList = rRes.data
                            .map(rv => ({ ...rv, datetime: new Date(`${rv.fecha}T${rv.hora_inicio}`) }))
                            .filter(rv => rv.datetime >= new Date(today.toISOString().split('T')[0] + 'T00:00:00'))
                            .sort((a,b) => a.datetime - b.datetime)
                            .slice(0,3);
                          setUpcoming(upcomingList);
                          Swal.fire({ title: 'Cancelada', text: apiRes.data.message || 'Reserva cancelada', icon: 'success' });
                        } catch (err) {
                          console.error(err);
                          const msg = err.response && err.response.data && (err.response.data.error || JSON.stringify(err.response.data));
                          Swal.fire({ title: 'Error', text: msg || 'Error al cancelar', icon: 'error' });
                        }
                      }}>Cancelar</button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="card-meta small">No hay próximas reservas</div>
          )}

          <div className="card-actions">
            <button className="cancel-btn" onClick={() => navigate('/user/reservas')}>Ver Reservas</button>
            <button className="action-btn" onClick={() => navigate('/user/crear-reserva')}>Crear Reserva</button>
          </div>
        </div>

        <div className="dashboard-card">
          <div className="card-icon">📍</div>
          <h3>Espacios Disponibles</h3>
          <p>Explora los espacios que puedes utilizar.</p>
          <div className="card-meta">{loading ? '...' : `${counts.espacios} disponibles`}</div>
          <button className="action-btn" onClick={() => navigate('/user/espacios')}>Ver Espacios</button>
        </div>

        <div className="dashboard-card">
          <div className="card-icon">🔔</div>
          <h3>Notificaciones</h3>
          <p>Últimas novedades y avisos del sistema.</p>
          <div className="card-meta">{loading ? '...' : `${counts.notificaciones} notificaciones`}</div>
          <button className="action-btn" onClick={() => navigate('/user/notificaciones')}>Ver Notificaciones</button>
        </div>

        <div className="dashboard-card">
          <div className="card-icon">👤</div>
          <h3>Mi Perfil</h3>
          <p>Revisa y administra tu información personal.</p>
          <button className="action-btn" onClick={() => navigate('/user/perfil')}>Ver Perfil</button>
        </div>

      </div>
    </div>
  );
}
