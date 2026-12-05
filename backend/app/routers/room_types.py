from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app import models, schemas, auth

router = APIRouter(tags=["Room Components & Types Catalog"])

allowed_admin_roles = ["BACK_OFFICE", "ADMIN"]
check_admin = auth.RoleChecker(allowed_admin_roles)

# --- Room Component Endpoints ---

@router.get("/api/admin/room-components", response_model=List[schemas.RoomComponentResponse])
def get_room_components(
    db: Session = Depends(get_db)
):
    return db.query(models.RoomComponent).all()

@router.post("/api/admin/room-components", response_model=schemas.RoomComponentResponse, status_code=status.HTTP_201_CREATED)
def create_room_component(
    payload: schemas.RoomComponentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    exists = db.query(models.RoomComponent).filter(models.RoomComponent.code == payload.code.upper()).first()
    if exists:
        raise HTTPException(status_code=400, detail=f"Component code '{payload.code}' already exists")

    comp = models.RoomComponent(
        name=payload.name,
        code=payload.code.upper()
    )
    db.add(comp)
    db.commit()
    db.refresh(comp)
    return comp

@router.put("/api/admin/room-components/{comp_id}", response_model=schemas.RoomComponentResponse)
def update_room_component(
    comp_id: str,
    payload: schemas.RoomComponentUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    comp = db.query(models.RoomComponent).filter(models.RoomComponent.id == comp_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Room component not found")

    if payload.name is not None:
        comp.name = payload.name
    if payload.code is not None:
        exists = db.query(models.RoomComponent).filter(
            models.RoomComponent.code == payload.code.upper(),
            models.RoomComponent.id != comp_id
        ).first()
        if exists:
            raise HTTPException(status_code=400, detail=f"Component code '{payload.code}' already exists")
        comp.code = payload.code.upper()

    db.commit()
    db.refresh(comp)
    return comp

@router.delete("/api/admin/room-components/{comp_id}")
def delete_room_component(
    comp_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    comp = db.query(models.RoomComponent).filter(models.RoomComponent.id == comp_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Room component not found")

    db.delete(comp)
    db.commit()
    return {"message": "Room component deleted successfully"}


# --- Room Type Endpoints ---

@router.get("/api/admin/room-types", response_model=List[schemas.RoomTypeResponse])
def get_room_types(
    db: Session = Depends(get_db)
):
    return db.query(models.RoomType).all()

@router.post("/api/admin/room-types", response_model=schemas.RoomTypeResponse, status_code=status.HTTP_201_CREATED)
def create_room_type(
    payload: schemas.RoomTypeCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    exists = db.query(models.RoomType).filter(models.RoomType.code == payload.code.upper()).first()
    if exists:
        raise HTTPException(status_code=400, detail=f"Room type code '{payload.code}' already exists")

    rt = models.RoomType(
        name=payload.name,
        code=payload.code.upper()
    )
    db.add(rt)
    db.commit()
    db.refresh(rt)
    return rt

@router.put("/api/admin/room-types/{rt_id}", response_model=schemas.RoomTypeResponse)
def update_room_type(
    rt_id: str,
    payload: schemas.RoomTypeUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    rt = db.query(models.RoomType).filter(models.RoomType.id == rt_id).first()
    if not rt:
        raise HTTPException(status_code=404, detail="Room type not found")

    if payload.name is not None:
        rt.name = payload.name
    if payload.code is not None:
        exists = db.query(models.RoomType).filter(
            models.RoomType.code == payload.code.upper(),
            models.RoomType.id != rt_id
        ).first()
        if exists:
            raise HTTPException(status_code=400, detail=f"Room type code '{payload.code}' already exists")
        rt.code = payload.code.upper()

    db.commit()
    db.refresh(rt)
    return rt

@router.delete("/api/admin/room-types/{rt_id}")
def delete_room_type(
    rt_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    rt = db.query(models.RoomType).filter(models.RoomType.id == rt_id).first()
    if not rt:
        raise HTTPException(status_code=404, detail="Room type not found")

    db.delete(rt)
    db.commit()
    return {"message": "Room type deleted successfully"}


# --- Room Component & Room Type Linking ---

@router.post("/api/admin/room-types/{room_type_id}/components", response_model=schemas.RoomTypeResponse)
def link_component_to_room_type(
    room_type_id: str,
    payload: schemas.RoomComponentLinkRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    rt = db.query(models.RoomType).filter(models.RoomType.id == room_type_id).first()
    if not rt:
        raise HTTPException(status_code=404, detail="Room type not found")

    comp = db.query(models.RoomComponent).filter(models.RoomComponent.id == payload.component_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Room component not found")

    # Check if already linked
    exists = db.query(models.RoomComponentLink).filter(
        models.RoomComponentLink.room_type_id == room_type_id,
        models.RoomComponentLink.component_id == payload.component_id
    ).first()
    
    if not exists:
        link = models.RoomComponentLink(room_type_id=room_type_id, component_id=payload.component_id)
        db.add(link)
        db.commit()
        db.refresh(rt)

    return rt

@router.delete("/api/admin/room-types/{room_type_id}/components/{component_id}", response_model=schemas.RoomTypeResponse)
def unlink_component_from_room_type(
    room_type_id: str,
    component_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    rt = db.query(models.RoomType).filter(models.RoomType.id == room_type_id).first()
    if not rt:
        raise HTTPException(status_code=404, detail="Room type not found")

    link = db.query(models.RoomComponentLink).filter(
        models.RoomComponentLink.room_type_id == room_type_id,
        models.RoomComponentLink.component_id == component_id
    ).first()

    if link:
        db.delete(link)
        db.commit()
        db.refresh(rt)

    return rt
