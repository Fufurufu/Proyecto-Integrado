from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth.models import User
from .models import Profile


@receiver(post_save, sender=User)
def crear_perfil(sender, instance, created, **kwargs):
    if created:
        Profile.objects.get_or_create(user=instance)


# Crear notificación cuando se crea una reserva
from .models import Reserva, Notificacion


@receiver(post_save, sender=Reserva)
def notificar_reserva_creada(sender, instance, created, **kwargs):
    if created:
        usuario = instance.usuario
        espacio = instance.espacio
        mensaje = f"Reserva solicitada: {espacio.nombre} el {instance.fecha} ({instance.hora_inicio}). Estado: {instance.estado}"
        Notificacion.objects.create(mensaje=mensaje, usuario=usuario)

@receiver(post_save, sender=User)
def crear_perfil(sender, instance, created, **kwargs):
    if created:
        Profile.objects.get_or_create(user=instance)
