import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    POSTGRES_USER = os.getenv("POSTGRES_USER", "admin")
    POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD", "admin_password")
    POSTGRES_SERVER = os.getenv("POSTGRES_SERVER", "localhost") # Use localhost for running outside docker
    POSTGRES_PORT = os.getenv("POSTGRES_PORT", "5432")
    
    REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
    REDIS_PORT = os.getenv("REDIS_PORT", "6379")
    
    KAFKA_BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
    
    SECRET_KEY = "super_secret_jwt_key" # In prod, get from env
    ALGORITHM = "HS256"

config = Config()
