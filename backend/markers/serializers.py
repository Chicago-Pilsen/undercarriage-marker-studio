from rest_framework import serializers
from .models import Marker


class MarkerSerializer(serializers.ModelSerializer):
    # The React app sends/receives camelCase (rmTools, rmSteps, inTools, inSteps).
    # Map those to the model's snake_case fields.
    rmTools = serializers.JSONField(source='rm_tools', required=False, default=list)
    rmSteps = serializers.JSONField(source='rm_steps', required=False, default=list)
    inTools = serializers.JSONField(source='in_tools', required=False, default=list)
    inSteps = serializers.JSONField(source='in_steps', required=False, default=list)

    class Meta:
        model = Marker
        fields = ['id', 'cat', 'name', 'x', 'y', 'fn', 'note', 'flag', 'ok',
                  'rmTools', 'rmSteps', 'inTools', 'inSteps']
        # id is a string in the React app; DRF returns an int id, which the app
        # accepts as-is (it only needs a stable unique value).
