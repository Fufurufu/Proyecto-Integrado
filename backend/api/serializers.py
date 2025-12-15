from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Espacio, Reserva, Notificacion, Profile, TareaAseo, ConfiguracionSistema


# ======= USER SIMPLE =======
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email']


# ======= ESPACIOS =======
class EspacioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Espacio
        fields = '__all__'


# ======= RESERVAS =======
class ReservaSerializer(serializers.ModelSerializer):
    usuario = UserSerializer(read_only=True)
    espacio_details = EspacioSerializer(source='espacio', read_only=True)

    espacio = serializers.PrimaryKeyRelatedField(
        queryset=Espacio.objects.all(),
        write_only=True
    )

    class Meta:
        model = Reserva
        fields = [
            'id', 'usuario', 'espacio', 'espacio_details',
            'fecha', 'hora_inicio', 'hora_fin', 'estado',
            'requiere_aseo', 'estado_limpieza'
        ]


# ======= NOTIFICACIONES =======
class NotificacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notificacion
        fields = '__all__'


# ======= PROFILE =======
class ProfileSerializer(serializers.ModelSerializer):
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = ['avatar', 'telefono', 'facultad', 'departamento', 'fecha_nacimiento']

    def get_avatar(self, obj):
        if obj.avatar:
            return obj.avatar.url  # <-- DEVUELVE URL COMPLETA
        return None


# ======= PERFIL COMPLETO PARA FRONTEND =======
class UserProfileSerializer(serializers.ModelSerializer):
    profile = ProfileSerializer()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'is_staff', 'profile']

# ======= TAREAS DE ASEO =======
class TareaAseoSerializer(serializers.ModelSerializer):
    class Meta:
        model = TareaAseo
        fields = '__all__'


# ======= CONFIGURACIÓN DEL SISTEMA =======
class ConfiguracionSistemaSerializer(serializers.ModelSerializer):
    class Meta:
        model = ConfiguracionSistema
        fields = '__all__'

