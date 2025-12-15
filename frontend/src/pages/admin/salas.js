import React, { useState, useEffect } from 'react';
import { api } from '../../api';
import Swal from 'sweetalert2';
import "../../Styles/user/UserTables.css";
import "../../Styles/admin/DashboardAdmin.css";
import "../../Styles/admin/Modal.css";

// Simple Modal Component
const Modal = ({ children, onClose }) => (
  <div className="modal-backdrop">
    <div className="modal-content">
      <button className="modal-close" onClick={onClose}>×</button>
      {children}
    </div>
  </div>
);

export default function Salas() {
  const [espacios, setEspacios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentEspacio, setCurrentEspacio] = useState(null); // null for new, object for editing

  const fetchEspacios = async () => {
    try {
      setLoading(true);
      const res = await api.get('/espacios/');
      setEspacios(res.data);
    } catch (err) {
      setError('No se pudieron cargar los espacios.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEspacios();
  }, []);

  const handleDelete = async (id) => {
    const res = await Swal.fire({
      title: '¿Eliminar espacio?',
      text: '¿Estás seguro de que quieres eliminar este espacio?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (!res.isConfirmed) return;

    try {
      await api.delete(`/espacios/${id}/`);
      fetchEspacios(); // Refresh list
      Swal.fire({ title: 'Eliminado', text: 'Espacio eliminado correctamente', icon: 'success' });
    } catch (err) {
      setError('No se pudo eliminar el espacio.');
      console.error(err);
      Swal.fire({ title: 'Error', text: 'No se pudo eliminar el espacio.', icon: 'error' });
    }
  };

  const handleOpenModal = (espacio = null) => {
    setCurrentEspacio(espacio);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCurrentEspacio(null);
  };

  const handleSave = async (formData) => {
    try {
      if (currentEspacio) {
        // Update
        await api.patch(`/espacios/${currentEspacio.id}/`, formData);
      } else {
        // Create
        await api.post('/espacios/', formData);
      }
      fetchEspacios();
      handleCloseModal();
    } catch (err) {
      setError('No se pudo guardar el espacio.');
      console.error(err);
    }
  };
  
  return (
    <div className="admin-section-container">
      <div className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="page-title">Gestión de Salas y Espacios</h1>
        <button className="btn-save" onClick={() => handleOpenModal()}>+ Añadir Espacio</button>
      </div>
      
      {error && <p className="error">{error}</p>}
      {loading ? <p>Cargando espacios...</p> : (
        <div className="card-table">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Capacidad</th>
                <th>Ubicación</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {espacios.map(e => (
                <tr key={e.id}>
                  <td>{e.nombre}</td>
                  <td>{e.tipo}</td>
                  <td>{e.capacidad}</td>
                  <td>{e.ubicacion}</td>
                  <td><span className={`estado estado-${e.estado.toLowerCase()}`}>{e.estado}</span></td>
                  <td>
                    <button className="action-btn" onClick={() => handleOpenModal(e)}>Editar</button>
                    <button className="action-btn-danger" onClick={() => handleDelete(e.id)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isModalOpen && (
        <Modal onClose={handleCloseModal}>
          <EspacioForm
            espacio={currentEspacio}
            onSave={handleSave}
            onCancel={handleCloseModal}
          />
        </Modal>
      )}
    </div>
  );
}

// Form Component
function EspacioForm({ espacio, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    nombre: espacio?.nombre || '',
    tipo: espacio?.tipo || 'Sala',
    capacidad: espacio?.capacidad || 10,
    ubicacion: espacio?.ubicacion || '',
    estado: espacio?.estado || 'Disponible'
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="espacio-form">
      <h2>{espacio ? 'Editar Espacio' : 'Crear Nuevo Espacio'}</h2>
      <div className="input-group">
        <label>Nombre</label>
        <input type="text" name="nombre" value={formData.nombre} onChange={handleChange} required />
      </div>
      <div className="input-group">
        <label>Tipo</label>
        <input type="text" name="tipo" value={formData.tipo} onChange={handleChange} required />
      </div>
      <div className="input-group">
        <label>Capacidad</label>
        <input type="number" name="capacidad" value={formData.capacidad} onChange={handleChange} required min="1" />
      </div>
      <div className="input-group">
        <label>Ubicación</label>
        <input type="text" name="ubicacion" value={formData.ubicacion} onChange={handleChange} />
      </div>
      <div className="input-group">
        <label>Estado</label>
        <select name="estado" value={formData.estado} onChange={handleChange}>
          <option value="Disponible">Disponible</option>
          <option value="Ocupado">Ocupado</option>
          <option value="Mantenimiento">Mantenimiento</option>
        </select>
      </div>
      <div className="form-actions">
        <button type="button" className="btn-cancel" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="btn-save">Guardar</button>
      </div>
    </form>
  );
}
