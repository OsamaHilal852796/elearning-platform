from django.conf.urls.static import static
from django.conf import settings
from django.contrib import admin
from django.urls import path, include
from django.views.generic import TemplateView
from django.http import FileResponse, Http404
from pathlib import Path


def service_worker(request):
    worker_file = settings.BASE_DIR.parent / 'frontend' / 'dist' / 'sw.js'
    if not worker_file.is_file():
        raise Http404('Service worker not found')
    response = FileResponse(open(worker_file, 'rb'), content_type='application/javascript')
    response['Service-Worker-Allowed'] = '/'
    return response

urlpatterns = [
    path('sw.js', service_worker, name='service_worker'),
    path('', TemplateView.as_view(template_name='index.html'), name='home'),
    path('admin/', admin.site.urls),
    path('api/', include('api.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
