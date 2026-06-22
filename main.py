from pathlib import Path
from typing import List
import shutil
import uuid

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"}

app = FastAPI(title="Image Gallery API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/images")
def list_images():
    images = []
    for item in sorted(UPLOAD_DIR.iterdir()):
        if item.is_file() and item.suffix.lower() in ALLOWED_EXTENSIONS:
            images.append(
                {
                    "filename": item.name,
                    "url": f"/uploads/{item.name}",
                }
            )
    return images


@app.post("/api/images")
async def upload_images(files: List[UploadFile] = File(...)):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")

    saved = []
    for file in files:
        if not file.filename:
            continue

        file_ext = Path(file.filename).suffix.lower()
        if file_ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type: {file.filename}",
            )

        if file.content_type and not file.content_type.startswith("image/"):
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported content type for: {file.filename}",
            )

        unique_name = f"{uuid.uuid4().hex}{file_ext}"
        destination = UPLOAD_DIR / unique_name

        with destination.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        saved.append(
            {
                "filename": unique_name,
                "url": f"/uploads/{unique_name}",
            }
        )

    return {"images": saved}


@app.delete("/api/images/{filename}")
def delete_image(filename: str):
    file_path = UPLOAD_DIR / filename
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Image not found")

    file_path.unlink()
    return {"message": "Image deleted successfully"}


app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
app.mount("/", StaticFiles(directory=str(BASE_DIR), html=True), name="static")
