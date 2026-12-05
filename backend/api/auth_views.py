import json

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from .models import UserProfile


@csrf_exempt
def register(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)

        username = data.get("username", "").strip()
        password = data.get("password", "")
        role = data.get("role", "student")

        if not username or not password:
            return JsonResponse(
                {"error": "Username and password are required"},
                status=400
            )

        if len(password) < 8:
            return JsonResponse(
                {"error": "Password must be at least 8 characters"},
                status=400
            )

        if role not in ["student", "instructor"]:
            return JsonResponse({"error": "Invalid role"}, status=400)

        if User.objects.filter(username=username).exists():
            return JsonResponse(
                {"error": "Username already exists"},
                status=400
            )

        user = User.objects.create_user(
            username=username,
            password=password
        )

        UserProfile.objects.create(user=user, role=role)

        login(request, user)

        return JsonResponse({
            "status": "success",
            "message": "Account created successfully",
            "user": {
                "id": user.id,
                "username": user.username,
                "role": role
            }
        }, status=201)

    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)


@csrf_exempt
def user_login(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)

        username = data.get("username", "").strip()
        password = data.get("password", "")

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is None:
            return JsonResponse(
                {"error": "Invalid username or password"},
                status=401
            )

        profile, created = UserProfile.objects.get_or_create(
            user=user,
            defaults={"role": "student"}
        )

        login(request, user)

        return JsonResponse({
            "status": "success",
            "message": "Login successful",
            "user": {
                "id": user.id,
                "username": user.username,
                "role": profile.role
            }
        })

    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)


@csrf_exempt
def user_logout(request):
    logout(request)
    return JsonResponse({
        "status": "success",
        "message": "Logged out successfully"
    })


def current_user(request):
    if not request.user.is_authenticated:
        return JsonResponse({
            "authenticated": False
        })

    profile, created = UserProfile.objects.get_or_create(
        user=request.user,
        defaults={"role": "student"}
    )

    return JsonResponse({
        "authenticated": True,
        "user": {
            "id": request.user.id,
            "username": request.user.username,
            "role": profile.role
        }
    })

@csrf_exempt
@login_required
@require_http_methods(["GET", "PUT"])
def update_profile(request):
    profile, created = UserProfile.objects.get_or_create(
        user=request.user,
        defaults={"role": "student"}
    )

    if request.method == "GET":
        return JsonResponse({
            "username": request.user.username,
            "phone": profile.phone,
            "bio": profile.bio,
            "profile_image": profile.profile_image,
            "role": profile.role
        })

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    profile.phone = str(data.get("phone", profile.phone))[:20]
    profile.bio = str(data.get("bio", profile.bio))
    profile.profile_image = str(
        data.get("profile_image", profile.profile_image)
    ).strip()

    if len(profile.profile_image) > 200:
        return JsonResponse(
            {"error": "Profile image URL is too long"},
            status=400
        )

    profile.save()

    return JsonResponse({
        "status": "success",
        "message": "Profile updated successfully",
        "user": {
            "id": request.user.id,
            "username": request.user.username,
            "role": profile.role,
            "phone": profile.phone,
            "bio": profile.bio,
            "profile_image": profile.profile_image
        }
    })