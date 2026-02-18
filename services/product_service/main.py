from fastapi import FastAPI, Depends, HTTPException, Header
from sqlalchemy import create_engine, Column, Integer, String, Float
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from pydantic import BaseModel
from services.config import config
from typing import List, Optional
from .database import Product, get_db, SessionLocal


# --- App ---
app = FastAPI()

class ProductSchema(BaseModel):
    name: str
    description: str
    price: float

@app.get("/", response_model=List[ProductSchema]) # Root path for the service
def list_products(db: Session = Depends(get_db)):
    return db.query(Product).all()

@app.post("/")
def create_product(
    product: ProductSchema, 
    db: Session = Depends(get_db),
    x_user_id: Optional[str] = Header(None), # Injected by Gateway
    x_user_role: Optional[str] = Header(None)
):
    if x_user_role != "seller":
        raise HTTPException(status_code=403, detail="Only sellers can add products")
    
    db_product = Product(**product.dict(), seller_id=int(x_user_id))
    db.add(db_product)
    db.commit()
    return {"message": "Product created"}