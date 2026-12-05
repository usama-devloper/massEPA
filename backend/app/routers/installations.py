from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import SessionLocal
from app import models, schemas

router = APIRouter(
    prefix="/api/installation-library",
    tags=["Installation Library"]
)

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# =====================================================================
# Verwarming Library Endpoints
# =====================================================================

@router.get("/verwarming", response_model=List[schemas.VerwarmingLibraryResponse])
def get_verwarming_items(db: Session = Depends(get_db)):
    return db.query(models.VerwarmingLibrary).order_by(models.VerwarmingLibrary.name).all()

@router.get("/verwarming/{item_id}", response_model=schemas.VerwarmingLibraryResponse)
def get_verwarming_item(item_id: str, db: Session = Depends(get_db)):
    item = db.query(models.VerwarmingLibrary).filter(models.VerwarmingLibrary.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Verwarming library item not found")
    return item

@router.post("/verwarming", response_model=schemas.VerwarmingLibraryResponse, status_code=status.HTTP_201_CREATED)
def create_verwarming_item(item: schemas.VerwarmingLibraryCreate, db: Session = Depends(get_db)):
    db_item = models.VerwarmingLibrary(**item.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/verwarming/{item_id}", response_model=schemas.VerwarmingLibraryResponse)
def update_verwarming_item(item_id: str, item_update: schemas.VerwarmingLibraryUpdate, db: Session = Depends(get_db)):
    db_item = db.query(models.VerwarmingLibrary).filter(models.VerwarmingLibrary.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Verwarming library item not found")
    
    update_data = item_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_item, key, value)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.delete("/verwarming/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_verwarming_item(item_id: str, db: Session = Depends(get_db)):
    db_item = db.query(models.VerwarmingLibrary).filter(models.VerwarmingLibrary.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Verwarming library item not found")
    
    db.delete(db_item)
    db.commit()
    return None


# =====================================================================
# Ventilatie Library Endpoints
# =====================================================================

@router.get("/ventilatie", response_model=List[schemas.VentilatieLibraryResponse])
def get_ventilatie_items(db: Session = Depends(get_db)):
    return db.query(models.VentilatieLibrary).order_by(models.VentilatieLibrary.name).all()

@router.get("/ventilatie/{item_id}", response_model=schemas.VentilatieLibraryResponse)
def get_ventilatie_item(item_id: str, db: Session = Depends(get_db)):
    item = db.query(models.VentilatieLibrary).filter(models.VentilatieLibrary.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Ventilatie library item not found")
    return item

@router.post("/ventilatie", response_model=schemas.VentilatieLibraryResponse, status_code=status.HTTP_201_CREATED)
def create_ventilatie_item(item: schemas.VentilatieLibraryCreate, db: Session = Depends(get_db)):
    db_item = models.VentilatieLibrary(**item.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/ventilatie/{item_id}", response_model=schemas.VentilatieLibraryResponse)
def update_ventilatie_item(item_id: str, item_update: schemas.VentilatieLibraryUpdate, db: Session = Depends(get_db)):
    db_item = db.query(models.VentilatieLibrary).filter(models.VentilatieLibrary.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Ventilatie library item not found")
    
    update_data = item_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_item, key, value)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.delete("/ventilatie/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ventilatie_item(item_id: str, db: Session = Depends(get_db)):
    db_item = db.query(models.VentilatieLibrary).filter(models.VentilatieLibrary.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Ventilatie library item not found")
    
    db.delete(db_item)
    db.commit()
    return None


# =====================================================================
# Tapwater Library Endpoints
# =====================================================================

@router.get("/tapwater", response_model=List[schemas.TapwaterLibraryResponse])
def get_tapwater_items(db: Session = Depends(get_db)):
    return db.query(models.TapwaterLibrary).order_by(models.TapwaterLibrary.name).all()

@router.get("/tapwater/{item_id}", response_model=schemas.TapwaterLibraryResponse)
def get_tapwater_item(item_id: str, db: Session = Depends(get_db)):
    item = db.query(models.TapwaterLibrary).filter(models.TapwaterLibrary.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Tapwater library item not found")
    return item

@router.post("/tapwater", response_model=schemas.TapwaterLibraryResponse, status_code=status.HTTP_201_CREATED)
def create_tapwater_item(item: schemas.TapwaterLibraryCreate, db: Session = Depends(get_db)):
    db_item = models.TapwaterLibrary(**item.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/tapwater/{item_id}", response_model=schemas.TapwaterLibraryResponse)
def update_tapwater_item(item_id: str, item_update: schemas.TapwaterLibraryUpdate, db: Session = Depends(get_db)):
    db_item = db.query(models.TapwaterLibrary).filter(models.TapwaterLibrary.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Tapwater library item not found")
    
    update_data = item_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_item, key, value)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.delete("/tapwater/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_tapwater_item(item_id: str, db: Session = Depends(get_db)):
    db_item = db.query(models.TapwaterLibrary).filter(models.TapwaterLibrary.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Tapwater library item not found")
    
    db.delete(db_item)
    db.commit()
    return None


# =====================================================================
# Koeling Library Endpoints
# =====================================================================

@router.get("/koeling", response_model=List[schemas.KoelingLibraryResponse])
def get_koeling_items(db: Session = Depends(get_db)):
    return db.query(models.KoelingLibrary).order_by(models.KoelingLibrary.name).all()

@router.get("/koeling/{item_id}", response_model=schemas.KoelingLibraryResponse)
def get_koeling_item(item_id: str, db: Session = Depends(get_db)):
    item = db.query(models.KoelingLibrary).filter(models.KoelingLibrary.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Koeling library item not found")
    return item

@router.post("/koeling", response_model=schemas.KoelingLibraryResponse, status_code=status.HTTP_201_CREATED)
def create_koeling_item(item: schemas.KoelingLibraryCreate, db: Session = Depends(get_db)):
    db_item = models.KoelingLibrary(**item.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/koeling/{item_id}", response_model=schemas.KoelingLibraryResponse)
def update_koeling_item(item_id: str, item_update: schemas.KoelingLibraryUpdate, db: Session = Depends(get_db)):
    db_item = db.query(models.KoelingLibrary).filter(models.KoelingLibrary.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Koeling library item not found")
    
    update_data = item_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_item, key, value)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.delete("/koeling/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_koeling_item(item_id: str, db: Session = Depends(get_db)):
    db_item = db.query(models.KoelingLibrary).filter(models.KoelingLibrary.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Koeling library item not found")
    
    db.delete(db_item)
    db.commit()
    return None


# =====================================================================
# Zonnepanelen Library Endpoints
# =====================================================================

@router.get("/zonnepanelen", response_model=List[schemas.ZonnepanelenLibraryResponse])
def get_zonnepanelen_items(db: Session = Depends(get_db)):
    return db.query(models.ZonnepanelenLibrary).order_by(models.ZonnepanelenLibrary.name).all()

@router.get("/zonnepanelen/{item_id}", response_model=schemas.ZonnepanelenLibraryResponse)
def get_zonnepanelen_item(item_id: str, db: Session = Depends(get_db)):
    item = db.query(models.ZonnepanelenLibrary).filter(models.ZonnepanelenLibrary.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Zonnepanelen library item not found")
    return item

@router.post("/zonnepanelen", response_model=schemas.ZonnepanelenLibraryResponse, status_code=status.HTTP_201_CREATED)
def create_zonnepanelen_item(item: schemas.ZonnepanelenLibraryCreate, db: Session = Depends(get_db)):
    db_item = models.ZonnepanelenLibrary(**item.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/zonnepanelen/{item_id}", response_model=schemas.ZonnepanelenLibraryResponse)
def update_zonnepanelen_item(item_id: str, item_update: schemas.ZonnepanelenLibraryUpdate, db: Session = Depends(get_db)):
    db_item = db.query(models.ZonnepanelenLibrary).filter(models.ZonnepanelenLibrary.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Zonnepanelen library item not found")
    
    update_data = item_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_item, key, value)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.delete("/zonnepanelen/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_zonnepanelen_item(item_id: str, db: Session = Depends(get_db)):
    db_item = db.query(models.ZonnepanelenLibrary).filter(models.ZonnepanelenLibrary.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Zonnepanelen library item not found")
    
    db.delete(db_item)
    db.commit()
    return None
