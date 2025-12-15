import React, { useEffect, useState } from "react";
import { api } from "../../api";
import "../../Styles/admin/DashboardAdmin.css";
import "../../Styles/admin/Seguridad.css";

export default function Seguridad() {
  const [loading, setLoading] = useState(true);
  const [usersCount, setUsersCount] = useState(0);
  const [adminsCount, setAdminsCount] = useState(0);
  const [recentLogins, setRecentLogins] = useState([]);

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        const [uRes] = await Promise.all([api.get('/users/')]);
        const users = Array.isArray(uRes.data) ? uRes.data : [];
        setUsersCount(users.length);
        setAdminsCount(users.filter(u => u.is_staff).length);

        // mock recent logins from users last_login (best-effort)
        const logins = users
          .filter(u => u.last_login)
          .map(u => ({ username: u.username, last_login: u.last_login, ip: u.last_login_ip || '—' }))
          .sort((a,b) => new Date(b.last_login) - new Date(a.last_login))
          .slice(0,8);
        setRecentLogins(logins);
      } catch (err) {
        console.error('Error fetching security data', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  return (
    <div className="admin-section-container">
      <h1 className="page-title">Seguridad</h1>

      <div className="reports-grid security-grid">
        <div className="stat-card">
          <div className="stat-title">Usuarios registrados</div>
          <div className="stat-value">{loading ? '...' : usersCount}</div>
          <div className="stat-sub">Total de cuentas</div>
        </div>

        <div className="stat-card">
          <div className="stat-title">Administradores</div>
          <div className="stat-value">{loading ? '...' : adminsCount}</div>
          <div className="stat-sub">Cuentas con privilegios</div>
        </div>

        <div className="logins-card">
          <div className="chart-header">Últimos inicios de sesión</div>
          <div className="logins-list">
            {recentLogins.length === 0 && <div className="muted">No hay registros recientes</div>}
            {recentLogins.map((l, idx) => (
              <div className="login-row" key={idx}>
                <div className="login-user">{l.username}</div>
                <div className="login-time">{new Date(l.last_login).toLocaleString()}</div>
                <div className="login-ip">{l.ip}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="controls-card">
          <div className="chart-header">Controles</div>
          <div className="control-list">
            <button className="action-btn" onClick={() => window.location.reload()}>Forzar recarga</button>
            <button className="cancel-btn" onClick={() => alert('Exportar logs - función por implementar')}>Exportar registros</button>
          </div>
        </div>
      </div>
    </div>
  );
}
