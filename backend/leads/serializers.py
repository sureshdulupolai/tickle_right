import re
from rest_framework import serializers
from leads.models import Lead, FollowUp

def get_canonical_phone(phone_str):
    if not phone_str:
        return ""
    cleaned = re.sub(r'\D', '', phone_str)
    if len(cleaned) > 10:
        return cleaned[-10:]
    return cleaned

class FollowUpSerializer(serializers.ModelSerializer):
    class Meta:
        model = FollowUp
        fields = '__all__'

class LeadSerializer(serializers.ModelSerializer):
    follow_ups = FollowUpSerializer(many=True, read_only=True)
    
    class Meta:
        model = Lead
        fields = '__all__'
    
    def validate(self, data):
        request = self.context.get('request')
        
        phone = data.get('phone')
        if phone:
            canonical_phone = get_canonical_phone(phone)
            data['phone'] = canonical_phone
            
            qs = Lead.objects.filter(phone=canonical_phone, is_archived=False)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            
            if qs.exists():
                raise serializers.ValidationError({"phone": "Active lead with this phone already exists."})

        if self.instance and self.instance.is_closed:
            allowed_fields = ['notes']
            for field in list(data.keys()):
                if field not in allowed_fields:
                    data.pop(field)
            
        return data
