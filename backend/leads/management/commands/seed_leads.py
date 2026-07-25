from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from leads.models import Lead, FollowUp
import random

class Command(BaseCommand):
    help = 'Seed the database with initial leads data'

    def handle(self, *args, **kwargs):
        Lead.objects.all().delete()
        FollowUp.objects.all().delete()

        centres = ['Downtown', 'Westside', 'East End', 'North Hills']
        owners = ['Alice', 'Bob', 'Charlie', 'Diana']
        statuses = ['New', 'Contacted', 'Demo Scheduled', 'Demo Completed', 'Converted', 'Lost']
        sources = ['Website', 'Referral', 'Walk-in', 'Social Media']

        for i in range(1, 21):
            status = random.choice(statuses)
            next_follow_up = timezone.now() + timedelta(days=random.randint(-5, 5)) if status not in ['Converted', 'Lost'] else None
            
            lead = Lead.objects.create(
                parent_name=f'Parent {i}',
                child_name=f'Child {i}',
                child_age=random.randint(3, 15),
                phone=f'98765432{i:02d}',
                email=f'parent{i}@example.com',
                preferred_centre=random.choice(centres),
                source=random.choice(sources),
                assigned_owner=random.choice(owners),
                status=status,
                next_follow_up_date=next_follow_up,
                notes=f'Initial notes for lead {i}.',
                is_archived=False
            )

            if status in ['Contacted', 'Demo Scheduled', 'Demo Completed', 'Converted', 'Lost']:
                FollowUp.objects.create(
                    lead=lead,
                    date_time=timezone.now() - timedelta(days=random.randint(1, 10)),
                    channel=random.choice(['Phone', 'Email', 'In-person']),
                    outcome='Discussed programs',
                    notes='Follow up note.',
                    next_follow_up_date=next_follow_up
                )

        self.stdout.write(self.style.SUCCESS('Successfully seeded database with 20 leads'))
