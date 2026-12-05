import bcrypt
from datetime import datetime, timedelta
from typing import Optional, List
from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app import models, schemas

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def get_current_user(request: Request, token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> models.User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_role = payload.get("role")
        token_data = schemas.TokenData(email=email, role=token_role)
    except JWTError:
        raise credentials_exception
        
    user = db.query(models.User).filter(models.User.email == token_data.email).first()
    if user is None:
        raise credentials_exception
        
    role_map = {
        "inspector": "INSPECTOR",
        "back office": "BACK_OFFICE",
        "backoffice": "BACK_OFFICE",
        "back_office": "BACK_OFFICE",
        "admin": "ADMIN",
        "bid intern": "BID_INTERN",
        "bid_intern": "BID_INTERN",
        "bewoner": "CLIENT",
        "client": "CLIENT"
    }
        
    # Determine active role from token or default to first assigned role
    raw_assigned = [r.strip() for r in user.role.split(",") if r.strip()] if user.role else []
    assigned_roles = [role_map.get(r.lower(), r.upper()) for r in raw_assigned]
    if not assigned_roles:
        assigned_roles = ["CLIENT"]
        
    # Respect X-Active-Role header if present
    x_active_role = request.headers.get("x-active-role")
    if x_active_role:
        mapped_header_role = role_map.get(x_active_role.lower(), x_active_role.upper())
        if mapped_header_role and mapped_header_role in assigned_roles:
            user.active_role = mapped_header_role
            return user

    norm_token_role = role_map.get(token_role.lower(), token_role.upper()) if token_role else None
    if norm_token_role and norm_token_role in assigned_roles:
        user.active_role = norm_token_role
    else:
        user.active_role = assigned_roles[0]
        
    return user

class RoleChecker:
    def __init__(self, allowed_roles: List[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, current_user: models.User = Depends(get_current_user)) -> models.User:
        active_role = getattr(current_user, "active_role", None)
        if not active_role or active_role not in self.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="U heeft geen toegang tot deze bron (onvoldoende rechten)"
            )
        return current_user
