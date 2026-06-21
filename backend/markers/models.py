from django.db import models


class Marker(models.Model):
    """One annotated part on the photo. JSON fields hold the tool/step lists."""
    cat = models.CharField(max_length=40, default='driveline')
    name = models.CharField(max_length=200, default='New marker')
    x = models.FloatField(default=50)   # percent across the image
    y = models.FloatField(default=50)   # percent down the image
    fn = models.TextField(blank=True, default='')      # function / what it does
    note = models.TextField(blank=True, default='')    # field note / observation
    flag = models.CharField(max_length=80, blank=True, default='')
    ok = models.BooleanField(default=False)            # flag is "ok" (amber) vs "warn" (red)
    rm_tools = models.JSONField(default=list, blank=True)
    rm_steps = models.JSONField(default=list, blank=True)
    in_tools = models.JSONField(default=list, blank=True)
    in_steps = models.JSONField(default=list, blank=True)
    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created']

    def __str__(self):
        return self.name
