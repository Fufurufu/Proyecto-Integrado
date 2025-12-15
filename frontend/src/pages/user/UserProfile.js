import React, { useEffect, useState } from "react";
import { api } from "../../api";
import "../../Styles/user/UserProfile.css";

export default function UserProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get("/perfil/");
      // Flatten the data for easier form handling
      setProfile({
        username: response.data.username,
        email: response.data.email,
        first_name: response.data.first_name,
        last_name: response.data.last_name,
        telefono: response.data.profile.telefono,
        facultad: response.data.profile.facultad,
        departamento: response.data.profile.departamento,
        fecha_nacimiento: response.data.profile.fecha_nacimiento,
        avatar: response.data.profile.avatar,
      });
    } catch (err) {
      console.error("Error al obtener el perfil:", err);
      setError("No se pudo cargar el perfil.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    try {
      await api.patch("/perfil/actualizar/", profile);
      setSuccessMessage("¡Perfil actualizado con éxito!");
      setIsEditing(false);
    } catch (err) {
      console.error("Error al actualizar el perfil:", err);
      setError("Hubo un error al guardar los cambios.");
    }
  };

  if (loading) return <div className="user-profile-container"><p>Cargando perfil...</p></div>;
  if (error && !profile) return <div className="user-profile-container"><p className="error">{error}</p></div>;

  return (
    <div className="user-profile-container">
      <h1 className="profile-title">Mi Perfil</h1>
      {successMessage && <p className="success-message">{successMessage}</p>}
      {error && <p className="error">{error}</p>}

      {profile && (
        <form className="profile-card" onSubmit={handleSubmit}>
          <div className="profile-left">
            <img
              src={profile.avatar || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
              className="profile-photo"
              alt="Usuario"
            />
            <h2>{profile.username}</h2>
            <p className="role">{localStorage.getItem("role") === "admin" ? "Administrador" : "Usuario"}</p>
          </div>

          <div className="profile-right">
            <div className="input-row">
              <div className="input-group">
                <label>Nombre de Usuario</label>
                <input type="text" name="username" value={profile.username} onChange={handleInputChange} readOnly={!isEditing} />
              </div>
              <div className="input-group">
                <label>Correo Electrónico</label>
                <input type="email" name="email" value={profile.email} onChange={handleInputChange} readOnly={!isEditing} />
              </div>
            </div>

            <div className="input-row">
              <div className="input-group">
                <label>Nombre</label>
                <input type="text" name="first_name" value={profile.first_name || ''} onChange={handleInputChange} readOnly={!isEditing} />
              </div>
              <div className="input-group">
                <label>Apellido</label>
                <input type="text" name="last_name" value={profile.last_name || ''} onChange={handleInputChange} readOnly={!isEditing} />
              </div>
            </div>

            <div className="input-row">
              <div className="input-group">
                <label>Facultad</label>
                <input type="text" name="facultad" value={profile.facultad || ''} onChange={handleInputChange} readOnly={!isEditing} />
              </div>
              <div className="input-group">
                <label>Departamento</label>
                <input type="text" name="departamento" value={profile.departamento || ''} onChange={handleInputChange} readOnly={!isEditing} />
              </div>
            </div>

            <div className="input-row">
                <div className="input-group">
                    <label>Teléfono</label>
                    <input type="tel" name="telefono" value={profile.telefono || ''} onChange={handleInputChange} readOnly={!isEditing} />
                </div>
                <div className="input-group">
                    <label>Fecha de Nacimiento</label>
                    <input type="date" name="fecha_nacimiento" value={profile.fecha_nacimiento || ''} onChange={handleInputChange} readOnly={!isEditing} />
                </div>
            </div>
            
            <div className="profile-actions">
              {isEditing ? (
                <>
                  <button type="submit" className="btn-save">Guardar Cambios</button>
                  <button type="button" className="btn-cancel" onClick={() => { setIsEditing(false); fetchProfile(); }}>Cancelar</button>
                </>
              ) : (
                <button type="button" className="btn-edit" onClick={() => setIsEditing(true)}>Editar Perfil</button>
              )}
              <button type="button" className="btn-password">Cambiar Contraseña</button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
