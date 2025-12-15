from django.db import models
from django.contrib.auth.models import User

# ======= MODELO DE ESPACIOS =======
class Espacio(models.Model):
    nombre = models.CharField(max_length=100)
    tipo = models.CharField(max_length=100)
    capacidad = models.IntegerField()
    ubicacion = models.CharField(max_length=200)
    estado = models.CharField(max_length=20, default='Disponible')

    def __str__(self):
        return self.nombre


# ======= MODELO DE RESERVAS =======
class Reserva(models.Model):
    usuario = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reservas')
    espacio = models.ForeignKey(Espacio, on_delete=models.CASCADE, related_name='reservas')
    fecha = models.DateField()
    hora_inicio = models.TimeField()
    hora_fin = models.TimeField()
    estado = models.CharField(max_length=20, default='Pendiente')

    # --- Campos de Aseo ---
    requiere_aseo = models.BooleanField(default=True)
    estado_limpieza = models.CharField(
        max_length=20,
        choices=[
            ('PENDIENTE', 'Pendiente'),
            ('COMPLETADA', 'Completada'),
        ],
        default='PENDIENTE'
    )

    def __str__(self):
        return f"{self.usuario.username} - {self.espacio.nombre} ({self.fecha})"


# ======= MODELO DE NOTIFICACIONES =======
class Notificacion(models.Model):
    mensaje = models.TextField()
    fecha_envio = models.DateTimeField(auto_now_add=True)
    usuario = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notificaciones', null=True, blank=True)

    def __str__(self):
        return self.mensaje[:50]


# ======= PERFIL DE USUARIO =======
class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    avatar = models.ImageField(upload_to="avatars/", null=True, blank=True)
    facultad = models.CharField(max_length=200, blank=True, default="Ingeniería")
    departamento = models.CharField(max_length=200, blank=True, default="Sistemas")
    telefono = models.CharField(max_length=20, blank=True)
    fecha_nacimiento = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"Perfil de {self.user.username}"


# ======= MODELO DE TAREAS DE ASEO =======
class TareaAseo(models.Model):
    descripcion = models.CharField(max_length=255)
    fecha_programada = models.DateField()
    completada = models.BooleanField(default=False)

    def __str__(self):
        return self.descripcion


# ======= MODELO DE CONFIGURACIÓN DEL SISTEMA (SINGLETON) =======
class ConfiguracionSistema(models.Model):
    max_reservas_por_usuario = models.PositiveIntegerField(default=5, help_text="Máximo de reservas activas que un usuario puede tener.")
    horas_max_reserva = models.PositiveIntegerField(default=4, help_text="Duración máxima en horas para una sola reserva.")
    horario_apertura = models.TimeField(default='08:00:00', help_text="Hora en que se abren los espacios.")
    horario_cierre = models.TimeField(default='22:00:00', help_text="Hora de cierre de los espacios.")

    def save(self, *args, **kwargs):
        self.pk = 1
        super(ConfiguracionSistema, self).save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        pass # Impedir la eliminación

    @classmethod
    def load(cls):
        obj, created = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return "Configuración del Sistema"
