from ninja import ModelSchema, Schema
from django.contrib.auth.models import User
from pydantic import validator, Field
from typing import Optional
from .models import Item  # Import the Item model
from typing import List
from datetime import datetime
from typing import List, Optional

class ProgrammeSchema(Schema):
    id: int
    name: str
    description: Optional[str] = None
    department: Optional[str] = None
    duration: Optional[str] = None
    category: Optional[str] = None

class ProgrammesResponse(Schema):
    success: bool
    data: List[ProgrammeSchema]
    message: Optional[str] = None
    count: Optional[int] = None

# Department Schema
class DepartmentSchema(Schema):
    id: int
    name: str
    code: str
    description: Optional[str] = None
    head_of_department: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    established_date: Optional[str] = None
    is_active: Optional[bool] = True

class DepartmentsResponse(Schema):
    success: bool
    data: List[DepartmentSchema]
    message: Optional[str] = None
    count: Optional[int] = None

# Item Schema
class ItemSchema(ModelSchema):
    class Meta:
        model = Item
        fields = ['id', 'name', 'description']

# Auth Schemas
class UserRegistrationSchema(Schema):
    username: str = Field(..., min_length=4, max_length=150)
    email: str
    password: str = Field(..., min_length=8)
    password_confirm: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None

    @validator('username')
    def username_alphanumeric(cls, v):
        if not v.replace('_', '').replace('.', '').isalnum():
            raise ValueError('Username must be alphanumeric')
        return v

    @validator('password_confirm')
    def passwords_match(cls, v, values):
        if 'password' in values and v != values['password']:
            raise ValueError('Passwords do not match')
        return v

class UserResponseSchema(Schema):
    id: int
    username: str
    email: str
    first_name: str
    last_name: str

class LoginSchema(Schema):
    username: str
    password: str

class AuthResponseSchema(Schema):
    success: bool
    message: str
    user: Optional[UserResponseSchema] = None

# Fix: Create a proper response schema for the /me/ endpoint
class CurrentUserResponseSchema(Schema):
    id: Optional[int] = None
    username: Optional[str] = None
    email: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    is_authenticated: bool

class ApplicantSchema(Schema):
    id: int
    firstname: str
    lastname: str
    email: str
    phone: Optional[str] = None
    program: str
    status: str
    application_date: Optional[datetime] = None

class ApplicantsResponse(Schema):
    success: bool
    data: List[ApplicantSchema]
    message: Optional[str] = None
    count: Optional[int] = None