from rest_framework.test import APITestCase, APIClient
from django.urls import reverse
from django.contrib.auth.models import User
from .models import Espacio, Reserva, Notificacion
from datetime import date, time, timedelta


class ReservaAdminActionsTest(APITestCase):
	def setUp(self):
		# crear admin y usuario
		self.admin = User.objects.create_user(username='admin', password='admin123', is_staff=True, email='admin@example.com')
		self.user = User.objects.create_user(username='user1', password='user123', email='user1@example.com')

		# espacio
		self.esp = Espacio.objects.create(nombre='Sala Test', tipo='Sala', capacidad=5, ubicacion='Piso 1')

		# reserva pendiente para user
		tomorrow = date.today() + timedelta(days=1)
		self.reserva = Reserva.objects.create(usuario=self.user, espacio=self.esp, fecha=tomorrow, hora_inicio=time(9,0), hora_fin=time(10,0), estado='PENDIENTE')

		self.client = APIClient()

	def test_admin_can_approve_reservation(self):
		# login admin
		self.client.login(username='admin', password='admin123')
		url = f'/api/reservas/{self.reserva.id}/approve/'
		resp = self.client.post(url)
		self.assertEqual(resp.status_code, 200)
		self.reserva.refresh_from_db()
		self.assertEqual(self.reserva.estado, 'APROBADA')
		# notificacion creada
		self.assertTrue(Notificacion.objects.filter(usuario=self.user, mensaje__icontains='APROBADA').exists())

	def test_admin_can_reject_reservation(self):
		# login admin
		self.client.login(username='admin', password='admin123')
		url = f'/api/reservas/{self.reserva.id}/reject/'
		resp = self.client.post(url)
		self.assertEqual(resp.status_code, 200)
		self.reserva.refresh_from_db()
		self.assertEqual(self.reserva.estado, 'RECHAZADA')
		self.assertTrue(Notificacion.objects.filter(usuario=self.user, mensaje__icontains='RECHAZADA').exists())

