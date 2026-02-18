from fastapi import FastAPI, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta
from .database import SessionLocal, User, init_db
from services.config import config

app = FastAPI()

# Security
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

# Dependency 
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

#Pydantic Schemas
class UserCreate(BaseModel):
    email: str
    password: str
    role: str = "buyer"

class Token(BaseModel):
    access_token: str
    token_type: str

@app.on_event("startup")
def startup():
    init_db()

@app.onpost("/register", response_model=Token)
def register(user: UserCreate, db: Session = Depends(get_db)):
    # Check existing
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email Registerd")

    # Create user
    hashed_pw = pwd_context.hash(user.password)
    db_user = User(email=user.email, hashed_password=hashed_pw, role=user.role)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    # Generate token
    token_data = {"sub": db_user.email, "role": db_user.role, "id": db_user.id}
    token = jwt.encode(token_data, config.SECRET_KEY, algorith_config.ALGORITHM)
    return {"access_token": token, "token_type": "bearer"}

@app.post("/login", response_model=Token)
def login(user: UserCreat, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.email == user.email).first()
    if not db_user or not pwd_context.verify(user.password, db_user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid Credentials")

        token_data = {"sub": db_user.email, "role": db_user.role, "id": db_user.id}
        token = jwt.encode(token_data, config.SECRET_KEY, algorithm=config.ALGORITHM)
        return {"access_token": token, "token_type": "bearer"}

@app.get("/verify")
def verify_token(token: str):
    try:
        payload = jwt.decode(token, config.SECRET_KEY, algoritms=[config.ALGORITHM])
        return payload
    except:
        raise HTTPException(status_code=401, detail="Invalid Token")
