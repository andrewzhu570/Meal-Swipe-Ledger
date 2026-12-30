from datetime import datetime, timezone, timedelta
import os
import select

from dotenv import load_dotenv
from fastapi import APIRouter, Request, Response, status, Depends, HTTPException
import jwt
from pwdlib import PasswordHash
from pydantic import BaseModel, ConfigDict, EmailStr
from .database import get_db
from typing import Annotated
from sqlalchemy.orm import Session
from .models import User
from sqlmodel import select


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    created_at: datetime

load_dotenv()
SECRET_KEY = os.environ.get("SECRET_KEY")
ALGORITHM = "HS256"
COOKIE_NAME = "ledger_session"
TOKEN_EXPIRATION = 7
IS_PROD = os.getenv("ENV", "development") == "production"


if not SECRET_KEY:
    raise ValueError("SECRET_KEY is not set in the environment variables.")

password_hash = PasswordHash.recommended()
router = APIRouter(prefix="/auth", tags=["auth"])




def hash_password(password: str) -> str:
    return password_hash.hash(password)

def verify_password(password: str, hashed_password: str) -> bool:
    return password_hash.verify(password, hashed_password)

def create_access_token(user_id: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(days=TOKEN_EXPIRATION)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def decode_access_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        subject = payload.get("sub")
        return str(subject) if subject is not None else None
    except jwt.PyJWTError:
        return None

def set_auth_cookie(response: Response, token: str, *, is_prod: bool) -> None:
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=is_prod,
        samesite="none" if is_prod else "lax",
        max_age=TOKEN_EXPIRATION * 24 * 60 * 60,
        path="/"
    )

def clear_auth_cookie(response: Response, *, is_prod: bool) -> None:
    response.delete_cookie(
        key=COOKIE_NAME,
        httponly=True,
        secure=is_prod,
        samesite="none" if is_prod else "lax",
        path="/"
    )

def get_current_user(request: Request, db = Annotated[Session, Depends(get_db)]) -> User:
    token = request.cookies.get(COOKIE_NAME)

    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    subject = decode_access_token(token)
    if not subject:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    
    try:
        user_id = int(subject)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    user = db.scalar(select(User).where(User.id == user_id))
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user

CurrentUser = Annotated[User, Depends(get_current_user)]
   


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, response: Response, db = Annotated[Session, Depends(get_db)]) -> User:
    email = payload.email.strip().lower()
    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")
    user = User(
        email=email,
        password=hash_password(payload.password)
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id)
    set_auth_cookie(response, token, is_prod=IS_PROD)
    return user

@router.post("/login", response_model=UserOut)
def login(payload: LoginRequest, response: Response, db = Annotated[Session, Depends(get_db)]) -> User:
    email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    if not user or not verify_password(payload.password, user.password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    token = create_access_token(user.id)
    set_auth_cookie(response, token, is_prod=IS_PROD)
    return user

@router.post("/logout")
def logout(response: Response) -> None:
    clear_auth_cookie(response, is_prod=IS_PROD)

@router.get("/me", response_model=UserOut)
def me(current_user: CurrentUser) -> User:
    return current_user