from django.urls import path, include
from rest_framework.routers import DefaultRouter
from leads.views import LeadViewSet, FollowUpViewSet, dashboard_metrics

router = DefaultRouter()
router.register(r'leads', LeadViewSet)
router.register(r'followups', FollowUpViewSet)

urlpatterns = [
    path('dashboard/', dashboard_metrics, name='dashboard_metrics'),
    path('', include(router.urls)),
]
