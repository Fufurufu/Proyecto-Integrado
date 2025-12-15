from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import Espacio, Reserva
from django.utils import timezone
from datetime import date, time, timedelta

class Command(BaseCommand):
    help = 'Crear usuario de prueba "alumno" y un espacio de ejemplo y una reserva'

    def handle(self, *args, **options):
        username = 'alumno'
        password = 'alumno123'
        if not User.objects.filter(username=username).exists():
            user = User.objects.create_user(username=username, password=password, email='alumno@example.com')
            user.save()
            self.stdout.write(self.style.SUCCESS(f'Usuario creado: {username} / {password}'))
        else:
            user = User.objects.get(username=username)
            self.stdout.write(self.style.WARNING('Usuario "alumno" ya existe'))

        esp_name = 'Sala de Estudio A'
        if not Espacio.objects.filter(nombre=esp_name).exists():
            espacio = Espacio.objects.create(nombre=esp_name, tipo='Sala', capacidad=10, ubicacion='Piso 1')
            espacio.save()
            self.stdout.write(self.style.SUCCESS(f'Espacio creado: {esp_name}'))
        else:
            espacio = Espacio.objects.get(nombre=esp_name)
            self.stdout.write(self.style.WARNING('Espacio ya existe'))

        # Crear una reserva para mañana a las 09:00-10:00 si no existe
        tomorrow = date.today() + timedelta(days=1)
        hora_inicio = time(9, 0)
        hora_fin = time(10, 0)

        exists = Reserva.objects.filter(usuario=user, espacio=espacio, fecha=tomorrow, hora_inicio=hora_inicio).exists()
        if not exists:
            reserva = Reserva.objects.create(usuario=user, espacio=espacio, fecha=tomorrow, hora_inicio=hora_inicio, hora_fin=hora_fin, estado='PENDIENTE')
            reserva.save()
            self.stdout.write(self.style.SUCCESS('Reserva creada para usuario alumno (mañana 09:00-10:00)'))
        else:
            self.stdout.write(self.style.WARNING('Reserva de ejemplo ya existe'))

        self.stdout.write(self.style.SUCCESS('create_test_data completado.'))
