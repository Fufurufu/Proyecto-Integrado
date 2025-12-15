import React, { useEffect, useState } from 'react';
import { api } from '../../api';
import Swal from 'sweetalert2';
import '../../Styles/admin/DashboardAdmin.css';

export default function ReservasAdmin() {
  const [reservas, setReservas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReservas = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reservas/');
      setReservas(res.data);
    } catch (err) {
      console.error(err);
      setError('No se pudieron cargar las reservas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservas();
  }, []);

  const handleAction = async (id, action) => {
    const confirm = await Swal.fire({
      title: `¿Confirmar ${action}?`,
      text: `Se va a ${action} la reserva #${id}`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí',
      cancelButtonText: 'Cancelar',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await api.post(`/reservas/${id}/${action}/`);
      await fetchReservas();
      Swal.fire({ title: 'Hecho', text: res.data.message || `Reserva ${action}ada`, icon: 'success' });
    } catch (err) {
      console.error(err);
      const msg = err.response && err.response.data && (err.response.data.error || JSON.stringify(err.response.data));
      Swal.fire({ title: 'Error', text: msg || 'Error al procesar la acción', icon: 'error' });
    }
  };

  if (loading) return <div className="page-container"><p>Cargando reservas...</p></div>;
  if (error) return <div className="page-container"><p className="error">{error}</p></div>;

  return (
    <div className="admin-section-container">
      <h1 className="page-title">Gestión de Reservas</h1>
      <div className="card-table">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Espacio</th>
              <th>Usuario</th>
              <th>Email</th>
              <th>Fecha</th>
              <th>Inicio</th>
              <th>Fin</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {reservas.length > 0 ? reservas.map(r => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td>{r.espacio_details ? r.espacio_details.nombre : (r.espacio && r.espacio.nombre)}</td>
                <td>{r.usuario ? r.usuario.username : ''}</td>
                <td>{r.usuario ? r.usuario.email : ''}</td>
                <td>{r.fecha}</td>
                <td>{r.hora_inicio ? r.hora_inicio.substring(0,5) : ''}</td>
                <td>{r.hora_fin ? r.hora_fin.substring(0,5) : ''}</td>
                <td>{r.estado}</td>
                <td>
                  {r.estado === 'PENDIENTE' && (
                    <>
                      <button className="action-btn" onClick={() => handleAction(r.id, 'approve')}>Aprobar</button>
                      <button className="cancel-btn" onClick={() => handleAction(r.id, 'reject')}>Rechazar</button>
                    </>
                  )}
                </td>
              </tr>
            )) : (
              <tr><td colSpan="8">No hay reservas.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
