import React, { useEffect, useState } from "react";
import { api } from "../../api";
import Swal from 'sweetalert2';
import "../../Styles/user/UserTables.css";
import "../../Styles/admin/DashboardAdmin.css";
import "../../Styles/admin/Modal.css";

// Reusable Modal Component
const Modal = ({ children, onClose }) => (
  <div className="modal-backdrop">
    <div className="modal-content">
      <button className="modal-close" onClick={onClose}>×</button>
      {children}
    </div>
  </div>
);

// Form for editing a user
function UserForm({ user, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    username: user?.username || '',
    email: user?.email || '',
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    is_staff: user?.is_staff || false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="espacio-form">
      <h2>Editar Usuario</h2>
      <div className="input-group">
        <label>Username</label>
        <input type="text" name="username" value={formData.username} onChange={handleChange} required />
      </div>
      <div className="input-group">
        <label>Email</label>
        <input type="email" name="email" value={formData.email} onChange={handleChange} required />
      </div>
      <div className="input-group">
        <label>Nombre</label>
        <input type="text" name="first_name" value={formData.first_name} onChange={handleChange} />
      </div>
      <div className="input-group">
        <label>Apellido</label>
        <input type="text" name="last_name" value={formData.last_name} onChange={handleChange} />
      </div>
      <div className="input-group" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <label htmlFor="is_staff_checkbox">¿Es Administrador?</label>
        <input id="is_staff_checkbox" type="checkbox" name="is_staff" checked={formData.is_staff} onChange={handleChange} />
      </div>
      <div className="form-actions">
        <button type="button" className="btn-cancel" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="btn-save">Guardar Cambios</button>
      </div>
    </form>
  );
}

export default function GestionUsuarios() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get("/users/");
      setUsers(response.data);
    } catch (err) {
      console.error("Error al obtener los usuarios:", err);
      setError("No se pudieron cargar los usuarios. El acceso puede estar restringido a administradores.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);
  
  const handleDelete = async (userId) => {
    const res = await Swal.fire({
      title: '¿Eliminar usuario?',
      text: 'Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (!res.isConfirmed) return;

    try {
      await api.delete(`/users/${userId}/`);
      fetchUsers(); // Refresh the list
      Swal.fire({ title: 'Eliminado', text: 'Usuario eliminado correctamente', icon: 'success' });
    } catch (err) {
      console.error('Error al eliminar el usuario:', err);
      Swal.fire({ title: 'Error', text: 'No se pudo eliminar el usuario.', icon: 'error' });
    }
  };

  const handleOpenModal = (user) => {
    setCurrentUser(user);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCurrentUser(null);
  };

  const handleSave = async (formData) => {
    try {
        await api.patch(`/users/${currentUser.id}/`, formData);
        fetchUsers();
        handleCloseModal();
    } catch (err) {
        console.error('Error al actualizar el usuario:', err);
        setError('No se pudo guardar la información del usuario.');
    }
  };

  if (loading) return <div className="admin-section-container"><p>Cargando usuarios...</p></div>;
  if (error) return <div className="admin-section-container"><p className="error">{error}</p></div>;

  return (
    <div className="admin-section-container">
      <h1 className="page-title">Gestión de Usuarios</h1>
      <div className="card-table">
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Email</th>
              <th>Nombre</th>
              <th>Rol</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.length > 0 ? (
              users.map((user) => (
                <tr key={user.id}>
                  <td>{user.username}</td>
                  <td>{user.email || 'N/A'}</td>
                  <td>{`${user.first_name || ''} ${user.last_name || ''}`.trim()}</td>
                  <td>
                    <span className={`role ${user.is_staff ? 'admin' : 'user'}`}>
                      {user.is_staff ? "Admin" : "Usuario"}
                    </span>
                  </td>
                  <td>
                    <button className="action-btn" onClick={() => handleOpenModal(user)}>Editar</button>
                    <button className="action-btn-danger" onClick={() => handleDelete(user.id)}>Eliminar</button>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan="5">No se encontraron usuarios.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <Modal onClose={handleCloseModal}>
          <UserForm
            user={currentUser}
            onSave={handleSave}
            onCancel={handleCloseModal}
          />
        </Modal>
      )}
    </div>
  );
}
