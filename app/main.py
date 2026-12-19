from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.REST.web.router import product_router
from app.notifications.docs_app import notifications_docs_app
from app.REST.docs_app import product_docs_app
from app.notifications.web.router import router as notifications_router
from app.identity.web.router import router as identity_router
from app.identity.docs_app import identity_docs_app
from app.cart.web.router import router as cart_router
from app.cart.docs_app import cart_docs_app

from contextlib import asynccontextmanager
from threading import Thread
from app.notifications.service.notification_worker import run_worker

@asynccontextmanager
async def lifespan(app: FastAPI):
    thread = Thread(target=run_worker, daemon=True)
    thread.start()
    yield

app = FastAPI(
    title="Product CRUD",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(product_router, prefix="/api/v1")
app.include_router(notifications_router, prefix="/api/v1")
app.include_router(identity_router, prefix="/api/v1")
app.include_router(cart_router, prefix="/api/v1")

app.mount("/product-docs", product_docs_app)
app.mount("/notifications-docs", notifications_docs_app)
app.mount("/identity-docs", identity_docs_app)
app.mount("/cart-docs", cart_docs_app)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
