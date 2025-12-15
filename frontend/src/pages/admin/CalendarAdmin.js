import React, { useState, useEffect } from 'react';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { api } from '../../api';
import 'moment/locale/es'; // Import Spanish locale for moment
import Swal from 'sweetalert2';

// Setup the localizer by providing the moment object
moment.locale('es'); // Set moment to use Spanish
const localizer = momentLocalizer(moment);

const CalendarAdmin = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReservas = async () => {
    try {
      setLoading(true);
      const response = await api.get('/reservas/');
      const formattedEvents = response.data.map(reserva => {
        // Combine date and time strings and create Date objects
        const start = moment(`${reserva.fecha} ${reserva.hora_inicio}`).toDate();
        const end = moment(`${reserva.fecha} ${reserva.hora_fin}`).toDate();
        // Nombre del espacio y usuario con fallback
        const espacioName = reserva.espacio_details?.nombre || reserva.espacio?.nombre || 'Espacio';
        const usuarioName = reserva.usuario?.username || (reserva.usuario && reserva.usuario.email) || 'Usuario';
        // Añadir badge 'PENDIENTE' al título si corresponde
        const statusBadge = reserva.estado === 'PENDIENTE' ? ' (PENDIENTE)' : '';

        return {
          title: `${espacioName} - ${usuarioName}${statusBadge}`,
          start,
          end,
          allDay: false, // Reservations are not all-day events
          resource: reserva, // Include original reservation object
        };
      });
      setEvents(formattedEvents);
    } catch (err) {
      console.error("Error cargando reservas:", err);
      setError("No se pudieron cargar las reservas para el calendario.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReservas(); }, []);

  const onSelectEvent = async (event) => {
    const r = event.resource;
    const espacioName = r.espacio_details?.nombre || r.espacio?.nombre || 'Espacio';
    const usuarioName = r.usuario?.username || (r.usuario && r.usuario.email) || 'Usuario';

    const { value } = await Swal.fire({
      title: `${espacioName}`,
      html: `
        <b>Usuario:</b> ${usuarioName}<br/>
        <b>Fecha:</b> ${r.fecha}<br/>
        <b>Hora:</b> ${r.hora_inicio} – ${r.hora_fin || ''}<br/>
        <b>Estado:</b> ${r.estado || '—'}<br/>
        <p style="margin-top:.5rem;color:#444">${r.descripcion || ''}</p>
      `,
      showCancelButton: true,
      showDenyButton: r.estado === 'PENDIENTE',
      confirmButtonText: 'Cerrar',
      denyButtonText: 'Rechazar',
      cancelButtonText: 'Cancelar',
      focusDeny: true,
    });

    // If user clicked deny (Rechazar) we handle below via Swal.getDenyButton flow
    const result = Swal.getQueueStep ? Swal.getQueueStep() : null;
  };

  const handleApprove = async (reservaId) => {
    try {
      await api.post(`/reservas/${reservaId}/approve/`);
      await fetchReservas();
      Swal.fire('Aprobada', 'La reserva ha sido aprobada.', 'success');
    } catch (err) { Swal.fire('Error', 'No se pudo aprobar la reserva.', 'error'); }
  };

  const handleReject = async (reservaId) => {
    try {
      await api.post(`/reservas/${reservaId}/reject/`);
      await fetchReservas();
      Swal.fire('Rechazada', 'La reserva ha sido rechazada.', 'success');
    } catch (err) { Swal.fire('Error', 'No se pudo rechazar la reserva.', 'error'); }
  };
  
  if (loading) return <div className="page-container"><p>Cargando calendario...</p></div>;
  if (error) return <div className="page-container"><p className="error">{error}</p></div>;

  return (
    <div className="page-container">
        <h1 className="page-title">Calendario de Reservas</h1>
        <div style={{ height: '70vh', backgroundColor: 'white', padding: '1rem', borderRadius: '8px' }}>
            <Calendar
                localizer={localizer}
                events={events}
                startAccessor="start"
                endAccessor="end"
                onSelectEvent={async (event) => {
                  // Show modal with actions for admins
                  const r = event.resource;
                  const espacioName = r.espacio_details?.nombre || r.espacio?.nombre || 'Espacio';
                  const usuarioName = r.usuario?.username || (r.usuario && r.usuario.email) || 'Usuario';

                  const resp = await Swal.fire({
                    title: `${espacioName}`,
                    html: `
                      <b>Usuario:</b> ${usuarioName}<br/>
                      <b>Fecha:</b> ${r.fecha}<br/>
                      <b>Hora:</b> ${r.hora_inicio} – ${r.hora_fin || ''}<br/>
                      <b>Estado:</b> ${r.estado || '—'}<br/>
                      <p style="margin-top:.5rem;color:#444">${r.descripcion || ''}</p>
                    `,
                    showCancelButton: true,
                    showDenyButton: r.estado === 'PENDIENTE',
                    showConfirmButton: r.estado === 'PENDIENTE',
                    confirmButtonText: 'Aprobar',
                    denyButtonText: 'Rechazar',
                    cancelButtonText: 'Cerrar',
                  });

                  if (resp.isConfirmed) {
                    await handleApprove(r.id);
                  } else if (resp.isDenied) {
                    const { value: reason } = await Swal.fire({
                      input: 'text',
                      inputLabel: 'Motivo de rechazo (opcional)',
                      inputPlaceholder: 'Motivo',
                      showCancelButton: true,
                    });
                    await handleReject(r.id);
                  }
                }}
                eventPropGetter={(event) => {
                  const r = event.resource;
                  if (r && r.estado === 'PENDIENTE') {
                    return { style: { backgroundColor: '#fff0f0', borderLeft: '4px solid #c00000', color: '#222' } };
                  }
                  return {};
                }}
                style={{ height: '100%' }}
                messages={{
                  next: "Siguiente",
                  previous: "Anterior",
                  today: "Hoy",
                  month: "Mes",
                  week: "Semana",
                  day: "Día",
                  agenda: "Agenda",
                  date: "Fecha",
                  time: "Hora",
                  event: "Evento",
                }}
            />
        </div>
    </div>
  );
};

export default CalendarAdmin;
