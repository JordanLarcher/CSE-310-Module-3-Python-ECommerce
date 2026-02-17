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
