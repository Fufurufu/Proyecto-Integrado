from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes, APIView, action
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken
from django.core.files.storage import default_storage
from rest_framework.exceptions import ValidationError
from django.core.mail import send_mail
from django.conf import settings


from django.contrib.auth.models import User
from .models import Espacio, Reserva, Notificacion, ConfiguracionSistema
from .serializers import (
    EspacioSerializer,
    ReservaSerializer,
    NotificacionSerializer,
    UserProfileSerializer,
    TareaAseoSerializer,
    ConfiguracionSistemaSerializer,
)


# ==================== CRUD USUARIOS (ADMIN) ====================
class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('id')
    serializer_class = UserProfileSerializer
    permission_classes = [IsAdminUser]


# ==================== CRUD ESPACIOS ====================
class EspacioViewSet(viewsets.ModelViewSet):
    queryset = Espacio.objects.all().order_by('nombre')
    serializer_class = EspacioSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'destroy']:
            return [IsAdminUser()]
        return [AllowAny()]


# ==================== CRUD RESERVAS ====================
class ReservaViewSet(viewsets.ModelViewSet):
    serializer_class = ReservaSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """
        Filtra las reservas. Los administradores ven todas, los usuarios
        normales solo ven las suyas.
        """
        if self.request.user.is_staff:
            return Reserva.objects.all().order_by('-fecha')
        return Reserva.objects.filter(usuario=self.request.user).order_by('-fecha')

    def perform_create(self, serializer):
        """
        Al crear una reserva desde el frontend asignamos el usuario actual,
        calculamos `hora_fin` por defecto si no se envía y comprobamos
        el límite de reservas activas por usuario según la configuración.
        """
        user = self.request.user

        # Validar límite de reservas activas por usuario
        config = ConfiguracionSistema.load()
        active_count = Reserva.objects.filter(usuario=user).exclude(estado__iexact='CANCELADA').count()
        if active_count >= config.max_reservas_por_usuario:
            raise ValidationError({"error": "Has alcanzado el número máximo de reservas activas."})

        # Obtener campos necesarios
        from datetime import datetime, timedelta, date

        espacio = serializer.validated_data.get('espacio')
        fecha = serializer.validated_data.get('fecha')
        hora_inicio = serializer.validated_data.get('hora_inicio', None)
        hora_fin = serializer.validated_data.get('hora_fin', None)

        # Si no viene hora_fin, por defecto añadir 1 hora
        if hora_inicio and not hora_fin:
            tmp_dt = datetime.combine(date.today(), hora_inicio) + timedelta(hours=1)
            hora_fin = tmp_dt.time()

        # Validar que hora_fin sea posterior a hora_inicio
        if hora_inicio and hora_fin and hora_fin <= hora_inicio:
            raise ValidationError({"hora_fin": "La hora de fin debe ser posterior a la hora de inicio."})

        # Validar duración máxima
        if hora_inicio and hora_fin:
            start_dt = datetime.combine(date.today(), hora_inicio)
            end_dt = datetime.combine(date.today(), hora_fin)
            duration_hours = (end_dt - start_dt).total_seconds() / 3600.0
            if duration_hours > config.horas_max_reserva:
                raise ValidationError({"error": f"La duración máxima por reserva es de {config.horas_max_reserva} horas."})

        # Validar horario apertura/cierre del sistema
        apertura = config.horario_apertura
        cierre = config.horario_cierre
        if hora_inicio and (hora_inicio < apertura or hora_fin > cierre):
            raise ValidationError({"error": f"Las reservas deben estar dentro del horario {apertura.strftime('%H:%M')} - {cierre.strftime('%H:%M')}"})

        # Validar solapamiento de reservas en el mismo espacio y fecha
        if espacio and fecha and hora_inicio and hora_fin:
            overlaps = Reserva.objects.filter(
                espacio=espacio,
                fecha=fecha
            ).exclude(estado__iexact='CANCELADA')

            for other in overlaps:
                # other start/end
                other_start = datetime.combine(date.today(), other.hora_inicio)
                other_end = datetime.combine(date.today(), other.hora_fin)
                this_start = datetime.combine(date.today(), hora_inicio)
                this_end = datetime.combine(date.today(), hora_fin)

                if this_start < other_end and this_end > other_start:
                    raise ValidationError({"error": "El espacio ya está reservado en ese horario."})

        # Forzar usuario y estado inicial, guardar reserva
        serializer.save(usuario=user, hora_fin=hora_fin, estado=serializer.validated_data.get('estado', 'PENDIENTE'))

    @action(detail=True, methods=['post'], permission_classes=[IsAdminUser])
    def approve(self, request, pk=None):
        try:
            reserva = Reserva.objects.get(pk=pk)
        except Reserva.DoesNotExist:
            return Response({'error': 'Reserva no encontrada'}, status=404)

        # Validar que no haya solapamientos con otras reservas aprobadas
        from datetime import datetime, date
        overlaps = Reserva.objects.filter(
            espacio=reserva.espacio,
            fecha=reserva.fecha,
            estado__iexact='APROBADA'
        ).exclude(pk=reserva.pk)

        for other in overlaps:
            other_start = datetime.combine(date.today(), other.hora_inicio)
            other_end = datetime.combine(date.today(), other.hora_fin)
            this_start = datetime.combine(date.today(), reserva.hora_inicio)
            this_end = datetime.combine(date.today(), reserva.hora_fin)
            if this_start < other_end and this_end > other_start:
                return Response({'error': 'No es posible aprobar: existe solapamiento con otra reserva aprobada.'}, status=400)

        reserva.estado = 'APROBADA'
        reserva.save()

        # Crear notificación al usuario
        Notificacion.objects.create(mensaje=f"Tu reserva para {reserva.espacio.nombre} el {reserva.fecha} ha sido APROBADA.", usuario=reserva.usuario)

        # Intentar enviar email si está configurado
        try:
            if hasattr(settings, 'EMAIL_HOST') and settings.EMAIL_HOST:
                subject = 'Reserva aprobada'
                message = f"Hola {reserva.usuario.username},\n\nTu reserva para {reserva.espacio.nombre} el {reserva.fecha} ha sido APROBADA.\nHora: {reserva.hora_inicio} - {reserva.hora_fin}\n\nSaludos"
                from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', None)
                recipient_list = [reserva.usuario.email] if reserva.usuario.email else []
                if from_email and recipient_list:
                    send_mail(subject, message, from_email, recipient_list, fail_silently=True)
        except Exception:
            pass

        return Response({'message': 'Reserva aprobada correctamente'})

    @action(detail=True, methods=['post'], permission_classes=[IsAdminUser])
    def reject(self, request, pk=None):
        try:
            reserva = Reserva.objects.get(pk=pk)
        except Reserva.DoesNotExist:
            return Response({'error': 'Reserva no encontrada'}, status=404)

        reserva.estado = 'RECHAZADA'
        reserva.save()

        Notificacion.objects.create(mensaje=f"Tu reserva para {reserva.espacio.nombre} el {reserva.fecha} ha sido RECHAZADA.", usuario=reserva.usuario)

        # Intentar enviar email si está configurado
        try:
            if hasattr(settings, 'EMAIL_HOST') and settings.EMAIL_HOST:
                subject = 'Reserva rechazada'
                message = f"Hola {reserva.usuario.username},\n\nTu reserva para {reserva.espacio.nombre} el {reserva.fecha} ha sido RECHAZADA.\n\nSaludos"
                from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', None)
                recipient_list = [reserva.usuario.email] if reserva.usuario.email else []
                if from_email and recipient_list:
                    send_mail(subject, message, from_email, recipient_list, fail_silently=True)
        except Exception:
            pass

        return Response({'message': 'Reserva rechazada correctamente'})

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def cancel(self, request, pk=None):
        try:
            reserva = Reserva.objects.get(pk=pk)
        except Reserva.DoesNotExist:
            return Response({'error': 'Reserva no encontrada'}, status=404)

        # Solo puede cancelar el propietario o un admin
        user = request.user
        if not (user.is_staff or reserva.usuario == user):
            return Response({'error': 'No tienes permisos para cancelar esta reserva.'}, status=403)

        reserva.estado = 'CANCELADA'
        reserva.save()

        Notificacion.objects.create(mensaje=f"Tu reserva para {reserva.espacio.nombre} el {reserva.fecha} ha sido CANCELADA.", usuario=reserva.usuario)

        return Response({'message': 'Reserva cancelada correctamente'})


# ==================== CRUD NOTIFICACIONES ====================
class NotificacionViewSet(viewsets.ModelViewSet):
    serializer_class = NotificacionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """
        Filtra las notificaciones para que un usuario solo vea las suyas.
        """
        # Si es admin, mostrar todas las notificaciones
        if self.request.user.is_staff:
            return Notificacion.objects.all().order_by('-fecha_envio')
        return Notificacion.objects.filter(usuario=self.request.user).order_by('-fecha_envio')


# ==================== LOGIN JWT ====================
@api_view(['POST'])
@permission_classes([AllowAny])
def login_user(request):
    username = request.data.get('username')
    password = request.data.get('password')

    user = authenticate(username=username, password=password)

    if user:
        refresh = RefreshToken.for_user(user)
        return Response({
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'username': user.username,
            'role': 'admin' if user.is_staff else 'user'
        })

    return Response({'error': 'Credenciales inválidas'}, status=401)


# ==================== PERFIL - OBTENER DATOS ====================
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def perfil_usuario(request):
    user = request.user
    serializer = UserProfileSerializer(user)
    return Response(serializer.data)


# ==================== PERFIL - ACTUALIZAR ====================
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def actualizar_perfil(request):
    user = request.user
    data = request.data

    # --- Actualizar usuario ---
    user.username = data.get('username', user.username)
    user.email = data.get('email', user.email)
    user.first_name = data.get('first_name', user.first_name)
    user.last_name = data.get('last_name', user.last_name)
    user.save()

    # --- Actualizar perfil ---
    profile = user.profile

    profile.telefono = data.get('telefono', profile.telefono)
    profile.facultad = data.get('facultad', profile.facultad)
    profile.departamento = data.get('departamento', profile.departamento)

    # --- Fecha de nacimiento: validar y no romper ---
    fecha = data.get('fecha_nacimiento')
    if fecha and fecha not in ["null", "", "None"]:
        try:
            from datetime import datetime
            profile.fecha_nacimiento = datetime.strptime(fecha, "%Y-%m-%d").date()
        except:
            pass  # si viene mala, ignorar y no crashear

    # --- Avatar ---
    if 'avatar' in request.FILES:
        profile.avatar = request.FILES['avatar']

    profile.save()

    return Response({"message": "Perfil actualizado correctamente"})


# ==================== CAMBIAR CONTRASEÑA ====================
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cambiar_contrasena(request):
    user = request.user
    old_password = request.data.get("old_password")
    new_password = request.data.get("new_password")

    if not user.check_password(old_password):
        return Response({"error": "La contraseña actual es incorrecta."}, status=400)

    user.set_password(new_password)
    user.save()

    return Response({"message": "Contraseña actualizada correctamente"})


# ==================== TAREAS DE ASEO ====================
class TareasAseoView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        tareas = Reserva.objects.filter(
            estado="APROBADA",
            requiere_aseo=True,
            estado_limpieza="PENDIENTE"
        )

        serializer = ReservaSerializer(tareas, many=True)
        return Response(serializer.data)

    def patch(self, request, tarea_id):
        try:
            tarea = Reserva.objects.get(id=tarea_id)
            tarea.estado_limpieza = "COMPLETADA"
            tarea.save()
            return Response({"message": "Limpieza marcada como completada"})
        except Reserva.DoesNotExist:
            return Response({"error": "Tarea no encontrada"}, status=404)


# ======= VISTA DE CONFIGURACIÓN DEL SISTEMA =======
class ConfiguracionSistemaView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        config = ConfiguracionSistema.load()
        serializer = ConfiguracionSistemaSerializer(config)
        return Response(serializer.data)

    def patch(self, request):
        config = ConfiguracionSistema.load()
        serializer = ConfiguracionSistemaSerializer(config, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


