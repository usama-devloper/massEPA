from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    email_clean = form_data.username.strip().lower()

    # Ensure demo accounts exist with password test1234
    demo_accounts = {
        "inspector@test.com": ("Inspector Test", "INSPECTOR", "+31611112222"),
        "bidintern@test.com": ("Bid Intern", "CLIENT", "+31622223333"),
        "backoffice@test.com": ("Back Office Demo", "BACK_OFFICE", "+31633334444"),
        "bewoner@test.com": ("Demo Bewoner", "CLIENT", "+31612345678"),
        "beowner@test.com": ("Demo Owner (alias)", "CLIENT", "+31612345678"),
        "bolacaciahof1@test.com": ("Bewoner Bolacaciahof 1", "CLIENT", "+31612345678"),
    }
    if email_clean in demo_accounts:
        d_name, d_role, d_phone = demo_accounts[email_clean]
        demo_user = db.query(models.User).filter(models.User.email.ilike(email_clean)).first()
        if not demo_user:
            import uuid
            demo_user = models.User(
                id=str(uuid.uuid4()),
                email=email_clean,
                hashed_password=auth.get_password_hash("test1234"),
                full_name=d_name,
                phone_number=d_phone,
                role=d_role
            )
            db.add(demo_user)
            db.commit()
            db.refresh(demo_user)
        else:
            if not auth.verify_password("test1234", demo_user.hashed_password) and not auth.verify_password(form_data.password, demo_user.hashed_password):
                demo_user.hashed_password = auth.get_password_hash("test1234")
                db.commit()

    user = db.query(models.User).filter(models.User.email.ilike(email_clean)).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect email or password"
        )
    
    assigned_roles = [r.strip() for r in user.role.split(",") if r.strip()]
    default_role = assigned_roles[0] if assigned_roles else "CLIENT"
    
    access_token = auth.create_access_token(data={"sub": user.email, "role": default_role})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": default_role,
        "email": user.email
    }

@router.post("/switch-role", response_model=schemas.Token)
def switch_role(
    request_data: schemas.SwitchRoleRequest,
    current_user: models.User = Depends(auth.get_current_user)
):
    assigned_roles = [r.strip() for r in current_user.role.split(",") if r.strip()]
    if request_data.role not in assigned_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Rol '{request_data.role}' is niet toegewezen aan deze gebruiker"
        )
    
    access_token = auth.create_access_token(data={"sub": current_user.email, "role": request_data.role})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": request_data.role,
        "email": current_user.email
    }

@router.get("/profile", response_model=schemas.UserResponse)
def get_profile(current_user: models.User = Depends(auth.get_current_user)):
    client = current_user.clients[0] if current_user.clients else None
    if client:
        current_user.address = client.address
        current_user.straatnaam = client.straatnaam
        current_user.house_number = client.house_number
        current_user.toev = client.toev
        current_user.postcode = client.postcode
        current_user.woonplaats = client.woonplaats
    return current_user

@router.put("/profile", response_model=schemas.UserResponse)
def update_profile(
    profile_data: schemas.UserUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    client = current_user.clients[0] if current_user.clients else None
    
    # If the user is a CLIENT, they cannot modify profile fields directly.
    # We serialize their requested changes into profile_change_request.
    if "CLIENT" in current_user.role:
        import json
        
        # Check if they explicitly passed a profile_change_request (e.g. to clear it)
        if profile_data.profile_change_request is not None:
            current_user.profile_change_request = profile_data.profile_change_request
            if client:
                client.profile_change_request = profile_data.profile_change_request
        else:
            change_dict = {}
            if profile_data.full_name is not None and profile_data.full_name != current_user.full_name:
                change_dict["full_name"] = profile_data.full_name
            if profile_data.phone_number is not None and profile_data.phone_number != current_user.phone_number:
                change_dict["phone_number"] = profile_data.phone_number
            if profile_data.email is not None and profile_data.email.strip().lower() != (current_user.email or "").strip().lower():
                change_dict["email"] = profile_data.email
            
            # Client fields
            if client:
                if profile_data.straatnaam is not None and profile_data.straatnaam != client.straatnaam:
                    change_dict["straatnaam"] = profile_data.straatnaam
                if profile_data.house_number is not None and profile_data.house_number != client.house_number:
                    change_dict["house_number"] = profile_data.house_number
                if profile_data.toev is not None and profile_data.toev != client.toev:
                    change_dict["toev"] = profile_data.toev
                if profile_data.postcode is not None and profile_data.postcode != client.postcode:
                    change_dict["postcode"] = profile_data.postcode
                if profile_data.woonplaats is not None and profile_data.woonplaats != client.woonplaats:
                    change_dict["woonplaats"] = profile_data.woonplaats
                if profile_data.address is not None and profile_data.address != client.address:
                    change_dict["address"] = profile_data.address
            else:
                if profile_data.straatnaam is not None: change_dict["straatnaam"] = profile_data.straatnaam
                if profile_data.house_number is not None: change_dict["house_number"] = profile_data.house_number
                if profile_data.toev is not None: change_dict["toev"] = profile_data.toev
                if profile_data.postcode is not None: change_dict["postcode"] = profile_data.postcode
                if profile_data.woonplaats is not None: change_dict["woonplaats"] = profile_data.woonplaats
                if profile_data.address is not None: change_dict["address"] = profile_data.address
            
            if change_dict:
                req_json = json.dumps(change_dict)
                current_user.profile_change_request = req_json
                if client:
                    client.profile_change_request = req_json
        
        # They can still update password or profile picture directly
        if profile_data.password is not None:
            current_user.hashed_password = auth.get_password_hash(profile_data.password)
        if profile_data.profile_picture is not None:
            current_user.profile_picture = profile_data.profile_picture
            
        db.commit()
        db.refresh(current_user)
        return current_user

    # Non-CLIENT (BACKOFFICE, etc.) direct update logic
    if profile_data.email is not None:
        email_clean = profile_data.email.strip().lower()
        current_email_clean = current_user.email.strip().lower() if current_user.email else ""
        if email_clean != current_email_clean:
            existing_user = db.query(models.User).filter(models.User.email.ilike(email_clean)).first()
            if existing_user:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already registered"
                )
            current_user.email = email_clean
        
    if profile_data.password is not None:
        current_user.hashed_password = auth.get_password_hash(profile_data.password)
        
    if profile_data.full_name is not None:
        current_user.full_name = profile_data.full_name
        
    if profile_data.phone_number is not None:
        current_user.phone_number = profile_data.phone_number
        
    if profile_data.role is not None:
        assigned_roles = [r.strip() for r in current_user.role.split(",") if r.strip()]
        if "ADMIN" not in assigned_roles and profile_data.role != current_user.role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="U bent niet gemachtigd om uw rol te wijzigen"
            )
        current_user.role = profile_data.role

    if profile_data.profile_picture is not None:
        current_user.profile_picture = profile_data.profile_picture

    if profile_data.company_name is not None:
        current_user.company_name = profile_data.company_name
    if profile_data.company_address is not None:
        current_user.company_address = profile_data.company_address
    if profile_data.company_postcode is not None:
        current_user.company_postcode = profile_data.company_postcode
    if profile_data.company_city is not None:
        current_user.company_city = profile_data.company_city

    # Sync and update associated Client record if it exists
    client = current_user.clients[0] if current_user.clients else None
    if not client and ("CLIENT" in current_user.role or "CLIENT" in (profile_data.role or "")):
        client = models.Client(
            user_id=current_user.id,
            full_name=current_user.full_name or "Client",
            email=current_user.email,
            phone=current_user.phone_number
        )
        db.add(client)
        db.commit()
        db.refresh(client)
        
    if client:
        if profile_data.straatnaam is not None:
            client.straatnaam = profile_data.straatnaam
        if profile_data.house_number is not None:
            client.house_number = profile_data.house_number
        if profile_data.toev is not None:
            client.toev = profile_data.toev
        if profile_data.postcode is not None:
            client.postcode = profile_data.postcode
        if profile_data.woonplaats is not None:
            client.woonplaats = profile_data.woonplaats
        
        # Calculate full address string
        from app.routers.clients import format_address_string, sync_client_address_to_audits
        client.address = format_address_string(
            client.straatnaam, client.house_number, client.toev, client.postcode, client.woonplaats
        )
        
        client.full_name = current_user.full_name or client.full_name
        client.email = current_user.email
        client.phone = current_user.phone_number
        
        # Synchronize this new address across all this client's audits
        sync_client_address_to_audits(db, client)
        
        # If client has no audits yet, automatically create a default audit dossier
        if not client.audits:
            from app.routers.audits import create_default_audit
            create_default_audit(db, client)

    db.commit()
    db.refresh(current_user)

    # Attach properties back to current_user so schemas can serialize them
    if client:
        current_user.address = client.address
        current_user.straatnaam = client.straatnaam
        current_user.house_number = client.house_number
        current_user.toev = client.toev
        current_user.postcode = client.postcode
        current_user.woonplaats = client.woonplaats
        
    return current_user

@router.post("/forgot-password")
def forgot_password(request_data: schemas.ForgotPasswordRequest, db: Session = Depends(get_db)):
    import secrets
    from datetime import datetime, timedelta
    
    user = db.query(models.User).filter(models.User.email == request_data.email).first()
    if not user:
        return {"message": "Als dit e-mailadres bekend is, is er een herstellink verstuurd."}
    
    token = secrets.token_urlsafe(32)
    user.reset_token = token
    user.reset_token_expires = datetime.utcnow() + timedelta(hours=1)
    db.commit()
    
    # Simulate sending email by printing the reset URL
    print(f"\n========================================\n[SIMULATED EMAIL] Password reset requested for: {user.email}\nReset Link: http://localhost:3001/?token={token}\n========================================\n")
    
    return {"message": "Als dit e-mailadres bekend is, is er een herstellink verstuurd."}

@router.post("/reset-password")
def reset_password(request_data: schemas.ResetPasswordRequest, db: Session = Depends(get_db)):
    from datetime import datetime
    
    user = db.query(models.User).filter(models.User.reset_token == request_data.token).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ongeldige of verlopen herstelcode."
        )
    
    if user.reset_token_expires and user.reset_token_expires < datetime.utcnow():
        user.reset_token = None
        user.reset_token_expires = None
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Herstelcode is verlopen."
        )
        
    user.hashed_password = auth.get_password_hash(request_data.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    db.commit()
    
    return {"message": "Wachtwoord succesvol gewijzigd."}

@router.post("/register")
def register_user(user_data: schemas.UserRegister, db: Session = Depends(get_db)):
    email_clean = user_data.email.strip().lower()
    existing_user = db.query(models.User).filter(models.User.email.ilike(email_clean)).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
        
    hashed_pwd = auth.get_password_hash(user_data.password)
    user = models.User(
        email=email_clean,
        hashed_password=hashed_pwd,
        full_name=user_data.full_name,
        phone_number=user_data.phone_number,
        role="CLIENT"
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Create client profile
    client = models.Client(
        user_id=user.id,
        full_name=user.full_name,
        email=user.email,
        phone=user.phone_number,
        address=user_data.address
    )
    db.add(client)
    db.commit()
    db.refresh(client)
    
    # Create default audit dossier
    from app.routers.audits import create_default_audit
    create_default_audit(db, client)
    db.commit()
    
    return {"message": "Registration successful"}

