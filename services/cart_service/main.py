from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
import redis
import json
from aiokafka import AIOKafkaProducer
import asyncio
from services.config import config

app = FastAPI()

# Redis Connection
r = redis.Redis(host=config.REDIS_HOST, port=config.REDIS_PORT, db=0, decode_responses=True)

# Kafka Producer
producer = None

@app.on_event("startup")
async def startup_event():
    global producer
    producer = AIOKafkaProducer(bootstrap_servers=config.KAFKA_BOOTSTRAP_SERVERS)
    await producer.start()

@app.on_event("shutdown")
async def shutdown_event():
    await producer.stop()

class CartItem(BaseModel):
    product_id: int
    name: str
    price: float
    qty: int

@app.post("/")
def add_to_cart(item: CartItem, x_user_id: str = Header(...)):
    # Key: cart:{user_id}
    key = f"cart:{x_user_id}"
    current_cart = r.get(key)
    cart = json.loads(current_cart) if current_cart else []
    
    # Check if item exists
    found = False
    for i in cart:
        if i['product_id'] == item.product_id:
            i['qty'] += item.qty
            found = True
            break
    if not found:
        cart.append(item.dict())
        
    r.set(key, json.dumps(cart))
    return {"cart": cart}

@app.get("/")
def get_cart(x_user_id: str = Header(...)):
    key = f"cart:{x_user_id}"
    data = r.get(key)
    return json.loads(data) if data else []

@app.post("/checkout")
async def checkout(x_user_id: str = Header(...)):
    key = f"cart:{x_user_id}"
    data = r.get(key)
    if not data:
        raise HTTPException(status_code=400, detail="Cart is empty")
    
    cart = json.loads(data)
    total = sum(item['price'] * item['qty'] for item in cart)
    
    # Create Order Event
    order_event = {
        "event": "order_created",
        "user_id": x_user_id,
        "items": cart,
        "total": total,
        "status": "pending"
    }
    
    # Push to Kafka
    await producer.send_and_wait("orders", json.dumps(order_event).encode("utf-8"))
    
    # Clear Cart
    r.delete(key)
    
    return {"message": "Order placed", "order_id": "temp_id"}
