import csv
from django.utils import timezone
from django.http import HttpResponse
from django.db.models import Count, Q
from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view
from rest_framework.response import Response

from leads.models import Lead, FollowUp
from leads.serializers import LeadSerializer, FollowUpSerializer

class LeadViewSet(viewsets.ModelViewSet):
    queryset = Lead.objects.all().order_by('-created_at')
    serializer_class = LeadSerializer

    def get_queryset(self):
        qs = self.queryset
        
        if 'pk' not in self.kwargs:
            is_archived = self.request.query_params.get('is_archived', 'false').lower() == 'true'
            qs = qs.filter(is_archived=is_archived)


        centre = self.request.query_params.get('preferred_centre')
        if centre:
            qs = qs.filter(preferred_centre__icontains=centre)
            
        owner = self.request.query_params.get('assigned_owner')
        if owner:
            qs = qs.filter(assigned_owner__icontains=owner)
            
        lead_status = self.request.query_params.get('status')
        if lead_status:
            qs = qs.filter(status=lead_status)
            
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        if start_date and end_date:
            qs = qs.filter(created_at__range=[start_date, end_date])

        return qs

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        lead = self.get_object()
        lead.is_archived = True
        lead.save()
        return Response({'status': 'Lead archived'})

    @action(detail=True, methods=['post'])
    def restore(self, request, pk=None):
        lead = Lead.objects.get(pk=pk)
        lead.is_archived = False
        lead.save()
        return Response({'status': 'Lead restored'})

    @action(detail=True, methods=['post'], url_path='revert-status')
    def revert_status(self, request, pk=None):
        lead = self.get_object()
        if lead.status == 'Converted':
            lead.status = 'Contacted'
            lead.save()
            return Response({'status': 'Lead status reverted to Contacted'})
        return Response({'error': 'Only Converted leads can be reverted.'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'])
    def export(self, request):
        qs = self.get_queryset()
        
        response = HttpResponse(
            content_type='text/csv',
            headers={'Content-Disposition': 'attachment; filename="leads_export.csv"'},
        )
        writer = csv.writer(response)
        writer.writerow(['ID', 'Parent Name', 'Child Name', 'Age', 'Phone', 'Email', 'Centre', 'Source', 'Owner', 'Status', 'Next Follow Up', 'Created At'])
        
        import datetime
        for lead in qs:
            if lead.next_follow_up_date:
                next_follow_up = lead.next_follow_up_date.astimezone(datetime.timezone.utc).isoformat().replace('+00:00', 'Z')
            else:
                next_follow_up = ''
                
            if lead.created_at:
                created_at = lead.created_at.astimezone(datetime.timezone.utc).isoformat().replace('+00:00', 'Z')
            else:
                created_at = ''
            
            writer.writerow([
                lead.id, lead.parent_name, lead.child_name, lead.child_age,
                lead.phone, lead.email, lead.preferred_centre, lead.source,
                lead.assigned_owner, lead.status, next_follow_up, created_at
            ])
            
        return response

class FollowUpViewSet(viewsets.ModelViewSet):
    queryset = FollowUp.objects.all().order_by('-date_time')
    serializer_class = FollowUpSerializer
    
    def perform_create(self, serializer):
        follow_up = serializer.save()
        lead = follow_up.lead
        if follow_up.next_follow_up_date:
            lead.next_follow_up_date = follow_up.next_follow_up_date
            lead.save()

@api_view(['GET'])
def dashboard_metrics(request):
    qs = Lead.objects.filter(is_archived=False)
    
    centre = request.query_params.get('preferred_centre')
    if centre:
        qs = qs.filter(preferred_centre__icontains=centre)
    owner = request.query_params.get('assigned_owner')
    if owner:
        qs = qs.filter(assigned_owner__icontains=owner)
    start_date = request.query_params.get('start_date')
    end_date = request.query_params.get('end_date')
    if start_date and end_date:
        qs = qs.filter(created_at__range=[start_date, end_date])

    total_active = qs.count()
    
    now = timezone.now()
    overdue_count = qs.exclude(status__in=['Converted', 'Lost']).filter(next_follow_up_date__lt=now).count()
    
    demos_scheduled = qs.filter(status='Demo Scheduled').count()
    conversions = qs.filter(status='Converted').count()
    
    status_counts = qs.values('status').annotate(count=Count('status'))
    
    return Response({
        'total_active': total_active,
        'overdue_count': overdue_count,
        'demos_scheduled': demos_scheduled,
        'conversions': conversions,
        'chart_data': {item['status']: item['count'] for item in status_counts}
    })
