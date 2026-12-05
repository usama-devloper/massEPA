from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/users", tags=["User Management"])

allowed_roles = ["ADMIN", "BACKOFFICE", "BACK_OFFICE"]
check_authorized = auth.RoleChecker(allowed_roles)

@router.get("", response_model=List[schemas.UserResponse])
def list_users(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_authorized)
):
    return db.query(models.User).all()

@router.post("", response_model=schemas.UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    user_data: schemas.UserCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_authorized)
):
    existing_user = db.query(models.User).filter(models.User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
        
    hashed_pwd = auth.get_password_hash(user_data.password)
    user = models.User(
        email=user_data.email,
        hashed_password=hashed_pwd,
        full_name=user_data.full_name,
        phone_number=user_data.phone_number,
        role=user_data.role,
        profile_picture=user_data.profile_picture
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_authorized)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
        
    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="U kunt uw eigen account niet verwijderen"
        )
        
    db.delete(user)
    db.commit()
    return None

@router.put("/{user_id}", response_model=schemas.UserResponse)
def update_user(
    user_id: str,
    user_data: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_authorized)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
        
    if user_data.email is not None and user_data.email != user.email:
        existing_user = db.query(models.User).filter(models.User.email == user_data.email).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        user.email = user_data.email
        
    if user_data.password is not None and user_data.password.strip() != "":
        user.hashed_password = auth.get_password_hash(user_data.password)
        
    if user_data.full_name is not None:
        user.full_name = user_data.full_name
        
    if user_data.phone_number is not None:
        user.phone_number = user_data.phone_number
        
    if user_data.role is not None:
        user.role = user_data.role
        
    if user_data.profile_picture is not None:
        user.profile_picture = user_data.profile_picture
        
    if user_data.address is not None:
        user.address = user_data.address
    if user_data.straatnaam is not None:
        user.straatnaam = user_data.straatnaam
    if user_data.house_number is not None:
        user.house_number = user_data.house_number
    if user_data.toev is not None:
        user.toev = user_data.toev
    if user_data.postcode is not None:
        user.postcode = user_data.postcode
    if user_data.woonplaats is not None:
        user.woonplaats = user_data.woonplaats
        
    if user_data.company_name is not None:
        user.company_name = user_data.company_name
    if user_data.company_address is not None:
        user.company_address = user_data.company_address
    if user_data.company_postcode is not None:
        user.company_postcode = user_data.company_postcode
    if user_data.company_city is not None:
        user.company_city = user_data.company_city
    if user_data.profile_change_request is not None:
        user.profile_change_request = user_data.profile_change_request
        
    # Sync to client if exists
    client = db.query(models.Client).filter(models.Client.user_id == user.id).first()
    if client:
        if user_data.full_name is not None:
            client.full_name = user_data.full_name
        if user_data.email is not None:
            client.email = user_data.email
        if user_data.phone_number is not None:
            client.phone = user_data.phone_number
        if user_data.address is not None:
            client.address = user_data.address
        if user_data.straatnaam is not None:
            client.straatnaam = user_data.straatnaam
        if user_data.house_number is not None:
            client.house_number = user_data.house_number
        if user_data.toev is not None:
            client.toev = user_data.toev
        if user_data.postcode is not None:
            client.postcode = user_data.postcode
        if user_data.woonplaats is not None:
            client.woonplaats = user_data.woonplaats
            
        from app.routers.clients import sync_client_address_to_audits
        sync_client_address_to_audits(db, client)
        
    db.commit()
    db.refresh(user)
    return user

