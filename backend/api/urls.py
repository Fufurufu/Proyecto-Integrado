from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    UserViewSet,
    EspacioViewSet,
    ReservaViewSet,
    NotificacionViewSet,
    login_user,
    perfil_usuario,
    actualizar_perfil,
    cambiar_contrasena,
    TareasAseoView,
    ConfiguracionSistemaView,
)

router = DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'espacios', EspacioViewSet)
router.register(r'reservas', ReservaViewSet, basename='reserva')
router.register(r'notificaciones', NotificacionViewSet, basename='notificacion')

urlpatterns = [
    path('', include(router.urls)),
    path('login/', login_user, name='login_user'),
    path('perfil/', perfil_usuario, name='perfil_usuario'),
    path('perfil/actualizar/', actualizar_perfil, name='actualizar_perfil'),
    path('perfil/cambiar-password/', cambiar_contrasena, name='cambiar_contrasena'),
    path("aseo/tareas/", TareasAseoView.as_view()),
    path("aseo/tareas/<int:tarea_id>/", TareasAseoView.as_view()),
    path('configuracion/', ConfiguracionSistemaView.as_view(), name='configuracion_sistema'),
]
