import httpx
from fastapi import FastAPI, Request, HTTPException, Response
from services.config import config

app = FastAPI()

# Service URLs (Assuming localhost for now, replace with container names in Docker)
AUTH_URL = "http://localhost:8001"
PRODUCT_URL = "http://localhost:8002"
CART_URL = "http://localhost:8003"

async def verify_auth(request: Request):
    token = request.headers.get("Authorization")
    if not token:
        return None
    # Strip 'Bearer '
    token = token.split(" ")[1] if " " in token else token
    
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(f"{AUTH_URL}/verify", params={"token": token})
            if resp.status_code == 200:
                return resp.json() # Returns {sub, role, id}
        except:
            return None
    return None

@app.api_route("/{path_name:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def gateway(path_name: str, request: Request, response: Response):
    user_info = await verify_auth(request)
    
    headers = {}
    if user_info:
        headers["x-user-id"] = str(user_info["id"])
        headers["x-user-role"] = user_info["role"]
        headers["x-user-email"] = user_info["sub"]

    # Routing Logic
    target_url = None
    
    if path_name.startswith("auth"):
        target_url = f"{AUTH_URL}/{path_name.replace('auth/', '')}"
        
    elif path_name.startswith("products"):
        target_url = f"{PRODUCT_URL}/{path_name.replace('products', '')}"
        # Fix trailing slash issues in routing if needed
        if path_name == "products": target_url = f"{PRODUCT_URL}/"
            
    elif path_name.startswith("cart"):
        if not user_info:
            raise HTTPException(status_code=401, detail="Login required")
        target_url = f"{CART_URL}/{path_name.replace('cart', '')}"
        if path_name == "cart": target_url = f"{CART_URL}/"

    if not target_url:
        raise HTTPException(status_code=404, detail="Service not found")

    # Proxy Request
    async with httpx.AsyncClient() as client:
        try:
            proxy_req = await client.request(
                request.method,
                target_url,
                headers=headers,
                data=await request.body(),
                params=request.query_params
            )
            response.status_code = proxy_req.status_code
            return proxy_req.json()
        except httpx.ConnectError:
            raise HTTPException(status_code=503, detail="Service unavailable")