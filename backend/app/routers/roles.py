from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/roles", tags=["Role Management"])

# Helper list of protected system roles
SYSTEM_ROLES = ["ADMIN", "BACK_OFFICE", "INSPECTOR", "BID_INTERN", "CLIENT"]

# Require log in for reading roles
get_user = auth.get_current_user

# Require ADMIN role for mutating roles
check_admin = auth.RoleChecker(["ADMIN"])

@router.get("", response_model=List[schemas.RoleResponse])
def list_roles(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_user)
):
    return db.query(models.Role).all()

@router.post("", response_model=schemas.RoleResponse, status_code=status.HTTP_201_CREATED)
def create_role(
    role_data: schemas.RoleCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    role_name = role_data.name.strip().upper()
    if not role_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rolnaam mag niet leeg zijn"
        )
        
    existing = db.query(models.Role).filter(models.Role.name == role_name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rol met deze naam bestaat al"
        )
        
    role = models.Role(
        name=role_name,
        description=role_data.description
    )
    db.add(role)
    db.commit()
    db.refresh(role)
    return role

@router.put("/{role_id}", response_model=schemas.RoleResponse)
def update_role(
    role_id: str,
    role_data: schemas.RoleUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    role = db.query(models.Role).filter(models.Role.id == role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rol niet gevonden"
        )
        
    role.description = role_data.description
    db.commit()
    db.refresh(role)
    return role

@router.delete("/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_role(
    role_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    role = db.query(models.Role).filter(models.Role.id == role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rol niet gevonden"
        )
        
    if role.name in SYSTEM_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Systeemrollen kunnen niet worden verwijderd"
        )
        
    # Check if the role is currently assigned to any users
    # In SQLite, users.role contains comma-separated roles, e.g. "BACK_OFFICE,INSPECTOR"
    users_with_role = db.query(models.User).filter(models.User.role.like(f"%{role.name}%")).all()
    in_use = False
    for user in users_with_role:
        assigned = [r.strip() for r in user.role.split(",") if r.strip()]
        if role.name in assigned:
            in_use = True
            break
            
    if in_use:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Deze rol is in gebruik door een of meer gebruikers en kan niet worden verwijderd"
        )
        
    db.delete(role)
    db.commit()
    return None
