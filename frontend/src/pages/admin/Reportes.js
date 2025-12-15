import React, { useEffect, useState } from "react";
import { api } from "../../api";
import "../../Styles/admin/DashboardAdmin.css";
import "../../Styles/admin/Reportes.css";

function getLastMonths(n = 6) {
  const res = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    res.push({ key: `${d.getFullYear()}-${d.getMonth() + 1}`, label: d.toLocaleString('default', { month: 'short', year: 'numeric' }) });
  }
  return res;
}

export default function Reportes() {
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({ reservas: 0, pendientes: 0, espacios_disponibles: 0, notificaciones: 0 });
  const [reservasPerMonth, setReservasPerMonth] = useState([]);
  const [topEspacios, setTopEspacios] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [rRes, eRes, nRes] = await Promise.all([
          api.get('/reservas/'),
          api.get('/espacios/'),
          api.get('/notificaciones/'),
        ]);

        const reservas = Array.isArray(rRes.data) ? rRes.data : [];
        const espacios = Array.isArray(eRes.data) ? eRes.data : [];
        const notifs = Array.isArray(nRes.data) ? nRes.data : [];

        const pendientes = reservas.filter(r => r.estado && r.estado.toLowerCase() === 'pendiente').length;
        const espaciosDisponibles = espacios.filter(s => s.estado && s.estado.toLowerCase() === 'disponible').length;

        setCounts({ reservas: reservas.length, pendientes, espacios_disponibles: espaciosDisponibles, notificaciones: notifs.length });

        // reservas por mes (últimos 6 meses)
        const months = getLastMonths(6);
        const monthMap = {};
        months.forEach(m => monthMap[m.key] = 0);
        reservas.forEach(rv => {
          if (!rv.fecha) return;
          const d = new Date(rv.fecha);
          const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
          if (key in monthMap) monthMap[key] += 1;
        });
        setReservasPerMonth(months.map(m => ({ label: m.label, value: monthMap[m.key] || 0 })));

        // top espacios por reservas
        const spaceCount = {};
        reservas.forEach(rv => {
          const name = rv.espacio_details ? rv.espacio_details.nombre : (rv.espacio && rv.espacio.nombre) || 'Desconocido';
          spaceCount[name] = (spaceCount[name] || 0) + 1;
        });
        const top = Object.entries(spaceCount).sort((a,b) => b[1]-a[1]).slice(0,5).map(([name,count]) => ({ name, count }));
        setTopEspacios(top);

      } catch (err) {
        console.error('Error cargando reportes', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const maxMonth = reservasPerMonth.reduce((m, v) => Math.max(m, v.value), 0) || 1;
  const maxSpace = topEspacios.reduce((m, s) => Math.max(m, s.count), 0) || 1;

  return (
    <div className="admin-section-container">
      <h1 className="page-title">Reportes y Estadísticas</h1>

      <div className="reports-grid">
        <div className="stat-card">
          <div className="stat-title">Mis Reservas (total)</div>
          <div className="stat-value">{loading ? '...' : counts.reservas}</div>
          <div className="stat-sub">Pendientes: {loading ? '...' : counts.pendientes}</div>
        </div>

        <div className="stat-card">
          <div className="stat-title">Espacios disponibles</div>
          <div className="stat-value">{loading ? '...' : counts.espacios_disponibles}</div>
          <div className="stat-sub">Total espacios</div>
        </div>

        <div className="stat-card">
          <div className="stat-title">Notificaciones</div>
          <div className="stat-value">{loading ? '...' : counts.notificaciones}</div>
          <div className="stat-sub">Últimas alertas del sistema</div>
        </div>

        <div className="chart-card">
          <div className="chart-header">Reservas - Últimos 6 meses</div>
          <div className="chart-area">
            <svg viewBox={`0 0 600 160`} preserveAspectRatio="none" className="line-chart">
              {/* draw grid lines */}
              {[0,1,2,3,4].map(i => (
                <line key={i} x1={0} y1={32 + i*26} x2={600} y2={32 + i*26} stroke="#eee" strokeWidth={1} />
              ))}
              {reservasPerMonth.map((m, idx) => {
                const x = 40 + (idx * (520 / Math.max(1, reservasPerMonth.length - 1)));
                const h = (m.value / maxMonth) * 80;
                const y = 120 - h;
                return (
                  <g key={idx}>
                    <rect x={x-12} y={y} width={24} height={h} fill="#c00000" rx={6} />
                    <text x={x} y={140} fontSize={11} textAnchor="middle" fill="#444">{m.label.split(' ')[0]}</text>
                    <text x={x} y={y-6} fontSize={11} textAnchor="middle" fill="#222">{m.value}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="bar-card">
          <div className="chart-header">Top espacios por reservas</div>
          <div className="bar-list">
            {topEspacios.length === 0 && <div className="muted">Sin datos</div>}
            {topEspacios.map((s, idx) => (
              <div className="bar-row" key={idx}>
                <div className="bar-label">{s.name}</div>
                <div className="bar-track"><div className="bar-fill" style={{width: `${(s.count/maxSpace)*100}%`}}></div></div>
                <div className="bar-count">{s.count}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
