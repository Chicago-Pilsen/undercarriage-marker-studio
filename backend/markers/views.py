from rest_framework import viewsets
from .models import Marker
from .serializers import MarkerSerializer


class MarkerViewSet(viewsets.ModelViewSet):
    """
    Full CRUD for markers:
      GET    /api/markers/        list
      POST   /api/markers/        create
      GET    /api/markers/{id}/   retrieve
      PUT    /api/markers/{id}/   update
      DELETE /api/markers/{id}/   delete
    """
    queryset = Marker.objects.all()
    serializer_class = MarkerSerializer
