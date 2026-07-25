from django.db import models
from django.utils import timezone


class Lead(models.Model):
    STATUS_CHOICES = (
        ('New', 'New'),
        ('Contacted', 'Contacted'),
        ('Demo Scheduled', 'Demo Scheduled'),
        ('Demo Completed', 'Demo Completed'),
        ('Converted', 'Converted'),
        ('Lost', 'Lost'),
    )

    parent_name = models.CharField(max_length=255)
    child_name = models.CharField(max_length=255)
    child_age = models.IntegerField()
    phone = models.CharField(max_length=20, db_index=True)
    email = models.EmailField(blank=True, null=True)
    preferred_centre = models.CharField(max_length=255)
    source = models.CharField(max_length=255)
    assigned_owner = models.CharField(max_length=255, db_index=True)
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='New', db_index=True)
    next_follow_up_date = models.DateTimeField(blank=True, null=True)
    notes = models.TextField(blank=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.child_name} (Parent: {self.parent_name})"

    @property
    def is_closed(self):
        return self.status in ['Converted', 'Lost']

class FollowUp(models.Model):
    lead = models.ForeignKey(Lead, related_name='follow_ups', on_delete=models.CASCADE)
    date_time = models.DateTimeField(default=timezone.now)
    channel = models.CharField(max_length=100)
    outcome = models.CharField(max_length=255)
    notes = models.TextField(blank=True)
    next_follow_up_date = models.DateTimeField(blank=True, null=True)

    def __str__(self):
        return f"FollowUp for {self.lead.child_name} at {self.date_time}"
    
    class Meta:
        ordering = ['-date_time']
