from ninja import NinjaAPI
from django.http import HttpRequest
from django.middleware.csrf import get_token
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
import json
from typing import List, Optional

from django.core.exceptions import ObjectDoesNotExist
from .models import Applicant, Department  # Add Department import
from .schemas import ApplicantSchema, ApplicantsResponse

from .models import Item
from .schemas import (
    ItemSchema, UserRegistrationSchema, UserResponseSchema, 
    DepartmentSchema, DepartmentsResponse,  # Add Department schemas
    LoginSchema, AuthResponseSchema, CurrentUserResponseSchema
)

api = NinjaAPI()

# CSRF endpoint
@api.get("/csrf/")
def get_csrf_token(request: HttpRequest):
    return {"csrfToken": get_token(request)}

# Auth endpoints
@api.post("/register/", response=AuthResponseSchema)
def register(request: HttpRequest, payload: UserRegistrationSchema):
    # Check if username already exists
    if User.objects.filter(username=payload.username).exists():
        return {
            "success": False,
            "message": "Username already exists",
            "user": None
        }
    
    # Check if email already exists
    if User.objects.filter(email=payload.email).exists():
        return {
            "success": False, 
            "message": "Email already exists",
            "user": None
        }
    
    # Create user
    try:
        user = User.objects.create_user(
            username=payload.username,
            email=payload.email,
            password=payload.password,
            first_name=payload.first_name or '',
            last_name=payload.last_name or ''
        )
        
        # Auto-login after registration
        login(request, user)
        
        return {
            "success": True,
            "message": "Registration successful",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "first_name": user.first_name,
                "last_name": user.last_name
            }
        }
        
    except Exception as e:
        return {
            "success": False,
            "message": f"Registration failed: {str(e)}",
            "user": None
        }

@api.post("/login/", response=AuthResponseSchema)
def login_user(request: HttpRequest, payload: LoginSchema):
    user = authenticate(
        username=payload.username,
        password=payload.password
    )
    
    if user is not None:
        login(request, user)
        return {
            "success": True,
            "message": "Login successful",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "first_name": user.first_name,
                "last_name": user.last_name
            }
        }
    else:
        return {
            "success": False,
            "message": "Invalid credentials",
            "user": None
        }

@api.post("/logout/")
def logout_user(request: HttpRequest):
    logout(request)
    return {"success": True, "message": "Logged out successfully"}

@api.get("/me/", response=CurrentUserResponseSchema)
def get_current_user(request: HttpRequest):
    print(f"DEBUG: User authenticated: {request.user.is_authenticated}")
    print(f"DEBUG: User: {request.user}")
    print(f"DEBUG: Session key: {request.session.session_key}")
    
    if request.user.is_authenticated:
        return {
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "first_name": request.user.first_name,
            "last_name": request.user.last_name,
            "is_authenticated": True
        }
    else:
        # Return a proper response instead of raising an error
        return {
            "id": None,
            "username": None,
            "email": None,
            "first_name": None,
            "last_name": None,
            "is_authenticated": False
        }

@api.post("/update-role/")
def update_user_role(request: HttpRequest):
    """
    Update user's role in their profile
    """
    try:
        print(f"DEBUG: Update role - User authenticated: {request.user.is_authenticated}")
        
        if not request.user.is_authenticated:
            return {
                "success": False, 
                "message": "Not authenticated",
                "code": "NOT_AUTHENTICATED"
            }
        
        # Get role from request body
        body = json.loads(request.body)
        role = body.get('role')
        
        if not role:
            return {
                "success": False, 
                "message": "Role is required",
                "code": "MISSING_ROLE"
            }
        
        # Validate role
        valid_roles = ['odl', 'postgraduate', 'diploma', 'international', 'weekend', 'masters']
        if role not in valid_roles:
            return {
                "success": False, 
                "message": f"Invalid role: {role}",
                "code": "INVALID_ROLE"
            }
        
        # Update user's first_name field to store the role
        user = request.user
        user.first_name = role
        user.save()
        
        print(f"DEBUG: Role updated successfully for user {user.username}")
        
        return {
            "success": True, 
            "message": f"Application type updated to {role} successfully",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "first_name": user.first_name,
                "last_name": user.last_name,
            },
            "code": "SUCCESS"
        }
        
    except json.JSONDecodeError:
        return {
            "success": False, 
            "message": "Invalid JSON in request body",
            "code": "INVALID_JSON"
        }
    except Exception as e:
        print(f"DEBUG: Error in update_role: {str(e)}")
        return {
            "success": False, 
            "message": f"Error updating role: {str(e)}",
            "code": "SERVER_ERROR"
        }

# Item endpoints (keep your existing ones)
@api.get("/items/", response=list[ItemSchema])
def list_items(request):
    return Item.objects.all()

@api.get("/items/{item_id}/", response=ItemSchema)
def get_item(request, item_id: int):
    item = Item.objects.get(id=item_id)
    return item

@api.post("/items/", response=ItemSchema)
def create_item(request: HttpRequest, payload: ItemSchema):
    item = Item.objects.create(
        name=payload.name,
        description=payload.description
    )
    return item

@api.put("/items/{item_id}/", response=ItemSchema)
def update_item(request: HttpRequest, item_id: int, payload: ItemSchema):
    item = Item.objects.get(id=item_id)
    for attr, value in payload.dict().items():
        setattr(item, attr, value)
    item.save()
    return item

@api.delete("/items/{item_id}/")
def delete_item(request: HttpRequest, item_id: int):
    item = Item.objects.get(id=item_id)
    item.delete()
    return {"success": True}

# FIXED: Get ALL users from the database
@api.get("/applicants/", response=ApplicantsResponse)
def get_applicants(request: HttpRequest):
    """
    Get ALL users from the database - FIXED VERSION
    """
    try:
        print(f"DEBUG: Fetching ALL users - User: {request.user}, Authenticated: {request.user.is_authenticated}")
        
        if not request.user.is_authenticated:
            return {
                "success": False,
                "data": [],
                "message": "Authentication required",
                "count": 0
            }
        
        # Get ALL users (no filtering)
        all_users = User.objects.all().order_by('-date_joined')
        
        applicants_data = []
        
        for user in all_users:
            # Show the actual first_name value, don't filter it
            program = user.first_name if user.first_name else 'No program selected'
            
            # Determine status based on user properties
            if user.is_superuser:
                status = 'admin'
            elif user.is_staff:
                status = 'staff' 
            elif user.first_name in ['odl', 'postgraduate', 'diploma', 'international', 'weekend', 'masters']:
                status = 'applicant'
            else:
                status = 'user'
            
            # Use username if first_name is empty for display
            display_firstname = user.first_name if user.first_name else user.username
            display_lastname = user.last_name if user.last_name else ''
            
            applicants_data.append({
                "id": user.id,
                "firstname": display_firstname,
                "lastname": display_lastname,
                "email": user.email,
                "phone": "Not provided",  # You can add this field later
                "program": program,
                "status": status,
                "application_date": user.date_joined.isoformat() if user.date_joined else None
            })
        
        print(f"DEBUG: Found {len(applicants_data)} total users")
        print(f"DEBUG: Users found: {[user.username for user in all_users]}")
        
        return {
            "success": True,
            "data": applicants_data,
            "message": f"Found {len(applicants_data)} users",
            "count": len(applicants_data)
        }
                
    except Exception as e:
        print(f"DEBUG: Error fetching users: {str(e)}")
        return {
            "success": False,
            "data": [],
            "message": f"Error fetching users: {str(e)}",
            "count": 0
        }

# Department endpoints - FIXED: Renamed functions to avoid conflicts
@api.get("/admin/departments/", response=DepartmentsResponse)
def list_admin_departments(request: HttpRequest):  # CHANGED: Renamed function
    """
    Get all departments (admin endpoint)
    """
    try:
        print(f"DEBUG: Fetching departments (admin) - User: {request.user}, Authenticated: {request.user.is_authenticated}")
        
        if not request.user.is_authenticated:
            return {
                "success": False,
                "data": [],
                "message": "Authentication required",
                "count": 0
            }
        
        # Get all active departments
        departments = Department.objects.filter(is_active=True).order_by('name')
        
        departments_data = []
        
        for department in departments:
            departments_data.append({
                "id": department.id,
                "name": department.name,
                "code": department.code,
                "description": department.description,
                "head_of_department": department.head_of_department,
                "email": department.email,
                "phone": department.phone,
                "established_year": department.established_year,
                "is_active": department.is_active,
            })
        
        print(f"DEBUG: Found {len(departments_data)} departments (admin)")
        
        return {
            "success": True,
            "data": departments_data,
            "message": f"Found {len(departments_data)} departments",
            "count": len(departments_data)
        }
                
    except Exception as e:
        print(f"DEBUG: Error fetching departments (admin): {str(e)}")
        return {
            "success": False,
            "data": [],
            "message": f"Error fetching departments: {str(e)}",
            "count": 0
        }

@api.post("/admin/departments/", response=DepartmentsResponse)
def create_department(request: HttpRequest, payload: DepartmentSchema):
    """
    Create a new department
    """
    try:
        if not request.user.is_authenticated:
            return {
                "success": False,
                "data": [],
                "message": "Authentication required",
                "count": 0
            }
        
        # Check if department with same code already exists
        if Department.objects.filter(code=payload.code).exists():
            return {
                "success": False,
                "data": [],
                "message": f"Department with code '{payload.code}' already exists",
                "count": 0
            }
        
        # Check if department with same name already exists
        if Department.objects.filter(name=payload.name).exists():
            return {
                "success": False,
                "data": [],
                "message": f"Department with name '{payload.name}' already exists",
                "count": 0
            }
        
        # Create department
        department = Department.objects.create(
            name=payload.name,
            code=payload.code.upper(),  # Convert to uppercase
            description=payload.description,
            head_of_department=payload.head_of_department,
            email=payload.email,
            phone=payload.phone,
            established_year=payload.established_year,
            is_active=payload.is_active if payload.is_active is not None else True
        )
        
        return {
            "success": True,
            "data": [{
                "id": department.id,
                "name": department.name,
                "code": department.code,
                "description": department.description,
                "head_of_department": department.head_of_department,
                "email": department.email,
                "phone": department.phone,
                "established_year": department.established_year,
                "is_active": department.is_active,
            }],
            "message": "Department created successfully",
            "count": 1
        }
        
    except Exception as e:
        return {
            "success": False,
            "data": [],
            "message": f"Error creating department: {str(e)}",
            "count": 0
        }

@api.put("/admin/departments/{department_id}/", response=DepartmentsResponse)
def update_department(request: HttpRequest, department_id: int, payload: DepartmentSchema):
    """
    Update a department
    """
    try:
        if not request.user.is_authenticated:
            return {
                "success": False,
                "data": [],
                "message": "Authentication required",
                "count": 0
            }
        
        department = Department.objects.get(id=department_id)
        
        # Check if another department with same code already exists
        if Department.objects.filter(code=payload.code).exclude(id=department_id).exists():
            return {
                "success": False,
                "data": [],
                "message": f"Another department with code '{payload.code}' already exists",
                "count": 0
            }
        
        # Check if another department with same name already exists
        if Department.objects.filter(name=payload.name).exclude(id=department_id).exists():
            return {
                "success": False,
                "data": [],
                "message": f"Another department with name '{payload.name}' already exists",
                "count": 0
            }
        
        # Update department fields
        department.name = payload.name
        department.code = payload.code.upper()  # Convert to uppercase
        department.description = payload.description
        department.head_of_department = payload.head_of_department
        department.email = payload.email
        department.phone = payload.phone
        department.established_year = payload.established_year
        department.is_active = payload.is_active if payload.is_active is not None else department.is_active
        department.save()
        
        return {
            "success": True,
            "data": [{
                "id": department.id,
                "name": department.name,
                "code": department.code,
                "description": department.description,
                "head_of_department": department.head_of_department,
                "email": department.email,
                "phone": department.phone,
                "established_year": department.established_year,
                "is_active": department.is_active,
            }],
            "message": "Department updated successfully",
            "count": 1
        }
        
    except Department.DoesNotExist:
        return {
            "success": False,
            "data": [],
            "message": "Department not found",
            "count": 0
        }
    except Exception as e:
        return {
            "success": False,
            "data": [],
            "message": f"Error updating department: {str(e)}",
            "count": 0
        }

@api.delete("/admin/departments/{department_id}/")
def delete_department(request: HttpRequest, department_id: int):
    """
    Delete a department (soft delete by setting is_active=False)
    """
    try:
        if not request.user.is_authenticated:
            return {
                "success": False,
                "message": "Authentication required"
            }
        
        department = Department.objects.get(id=department_id)
        department_name = department.name
        department.is_active = False  # Soft delete
        department.save()
        
        return {
            "success": True,
            "message": f"Department '{department_name}' deleted successfully"
        }
        
    except Department.DoesNotExist:
        return {
            "success": False,
            "message": "Department not found"
        }
    except Exception as e:
        return {
            "success": False,
            "message": f"Error deleting department: {str(e)}"
        }

@api.get("/admin/departments/{department_id}/", response=DepartmentsResponse)
def get_department(request: HttpRequest, department_id: int):
    """
    Get a single department by ID
    """
    try:
        if not request.user.is_authenticated:
            return {
                "success": False,
                "data": [],
                "message": "Authentication required",
                "count": 0
            }
        
        department = Department.objects.get(id=department_id, is_active=True)
        
        return {
            "success": True,
            "data": [{
                "id": department.id,
                "name": department.name,
                "code": department.code,
                "description": department.description,
                "head_of_department": department.head_of_department,
                "email": department.email,
                "phone": department.phone,
                "established_year": department.established_year,
                "is_active": department.is_active,
            }],
            "message": "Department found",
            "count": 1
        }
        
    except Department.DoesNotExist:
        return {
            "success": False,
            "data": [],
            "message": "Department not found",
            "count": 0
        }
    except Exception as e:
        return {
            "success": False,
            "data": [],
            "message": f"Error fetching department: {str(e)}",
            "count": 0
        }

# Public endpoint for frontend dropdowns
@api.get("/departments/", response=DepartmentsResponse)
def list_departments_public(request: HttpRequest):  # CHANGED: Keep this name
    """
    Public endpoint to get all departments (for frontend dropdowns)
    """
    try:
        print(f"DEBUG: Fetching departments for frontend - User: {request.user}, Authenticated: {request.user.is_authenticated}")
        
        # Get all active departments
        departments = Department.objects.filter(is_active=True).order_by('name')
        
        departments_data = []
        
        for department in departments:
            departments_data.append({
                "id": department.id,
                "name": department.name,
                "code": department.code,
                "description": department.description,
                "head_of_department": department.head_of_department,
                "email": department.email,
                "phone": department.phone,
                "established_year": department.established_year,
                "is_active": department.is_active,
            })
        
        print(f"DEBUG: Found {len(departments_data)} departments for frontend")
        
        return {
            "success": True,
            "data": departments_data,
            "message": f"Found {len(departments_data)} departments",
            "count": len(departments_data)
        }
                
    except Exception as e:
        print(f"DEBUG: Error fetching departments for frontend: {str(e)}")
        return {
            "success": False,
            "data": [],
            "message": f"Error fetching departments: {str(e)}",
            "count": 0
        }