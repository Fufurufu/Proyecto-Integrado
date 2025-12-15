import React, { useEffect, useState } from 'react';
import { api } from '../../api';
import Swal from 'sweetalert2';
import '../../Styles/admin/DashboardAdmin.css';
import '../../Styles/admin/NotificacionesAdmin.css';

export default function NotificacionesAdmin() {
  const [notificaciones, setNotificaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterUser, setFilterUser] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');

  const fetchNotificaciones = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notificaciones/');
      setNotificaciones(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setError('No se pudieron cargar las notificaciones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotificaciones();
  }, []);

  const applyFilters = () => {
    let items = [...notificaciones];
    if (filterUser) items = items.filter(n => n.usuario && (n.usuario.username || n.usuario).toLowerCase().includes(filterUser.toLowerCase()));
    if (filterFrom) items = items.filter(n => new Date(n.fecha_envio) >= new Date(filterFrom));
    if (filterTo) items = items.filter(n => new Date(n.fecha_envio) <= new Date(filterTo));
    return items;
  };

  const markRead = async (id, read) => {
    try{
      await api.patch(`/notificaciones/${id}/`, { leida: read });
      setNotificaciones(ns => ns.map(n => n.id===id ? {...n, leida: read} : n ));
    }catch(err){ console.error(err); Swal.fire('Error','No se pudo actualizar','error'); }
  };

  const remove = async (id) => {
    const c = await Swal.fire({ title:'Eliminar', text:'Eliminar notificación?', showCancelButton:true, confirmButtonText:'Eliminar'});
    if(!c.isConfirmed) return;
    try{ await api.delete(`/notificaciones/${id}/`); setNotificaciones(ns => ns.filter(n=>n.id!==id)); }catch(err){ Swal.fire('Error','No se pudo eliminar','error'); }
  };

  const items = applyFilters();

  if (loading) return <div className="page-container"><p>Cargando notificaciones...</p></div>;
  if (error) return <div className="page-container"><p className="error">{error}</p></div>;

  return (
    <div className="admin-section-container">
      <h1 className="page-title">Historial de Notificaciones</h1>

      <div className="filters-row">
        <input placeholder="Usuario" value={filterUser} onChange={e=>setFilterUser(e.target.value)} />
        <input type="date" value={filterFrom} onChange={e=>setFilterFrom(e.target.value)} />
        <input type="date" value={filterTo} onChange={e=>setFilterTo(e.target.value)} />
        <button className="action-btn" onClick={()=>fetchNotificaciones()}>Refrescar</button>
      </div>

      <div className="admin-notifs-list">
        {!loading && items.length===0 && <div className="muted">Sin notificaciones</div>}
        {items.map(n => (
          <div key={n.id} className={`notif-card ${n.leida ? 'read' : ''}`}>
            <div className="notif-main">
              <div className="notif-msg">{n.mensaje}</div>
              <div className="notif-meta">{new Date(n.fecha_envio).toLocaleString()} • {n.usuario ? (n.usuario.username || n.usuario) : 'Sistema'}</div>
            </div>
            <div className="notif-actions">
              <button onClick={()=>markRead(n.id, !n.leida)} className="btn-small">{n.leida? 'Marcar no leída':'Marcar leída'}</button>
              <button onClick={()=>remove(n.id)} className="btn-small-outline">Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
