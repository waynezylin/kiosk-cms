from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import Depends, FastAPI, HTTPException, Cookie, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import bcrypt
from fastapi.responses import JSONResponse
from fastapi.encoders import jsonable_encoder
from dotenv import load_dotenv
from database import Database
import models
import secrets
import os
import shutil

load_dotenv()
host = os.getenv("API_HOST", "0.0.0.0")
port = os.getenv("API_PORT", 8000)

app = FastAPI(title="Kiosk CMS API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

database = Database()

# Create uploads directory if it doesn't exist
UPLOADS_DIR = "uploads"
os.makedirs(UPLOADS_DIR, exist_ok=True)

@app.get("/")
def root():
    return {"message": "Kiosk CMS API", "version": "1.0.0"}

# ========== Authentication ==========

@app.post("/admin/login")
def login(userLogin: models.UserLogin):
    user = database.get_user(userLogin.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    password_hash = user['password_hash']
    
    # Verify password
    if not bcrypt.checkpw(userLogin.password.encode('utf-8'), password_hash.encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create session token
    token = secrets.token_urlsafe(32)
    expires_at = datetime.now() + timedelta(hours=12)
    database.add_session(user['id'], token, expires_at)
    
    response = JSONResponse(content={"message": "Login successful"})
    response.set_cookie(
        key='session_id',
        value=token,
        max_age=43200,  # 12 hours
        httponly=True,
        secure=False,  # Set to True in production with HTTPS
        samesite='lax'
    )
    return response

@app.post("/admin/logout")
def logout():
    response = JSONResponse(content={"message": "Logout successful"})
    response.delete_cookie(key='session_id')
    return response

def verify_session(session_id: str):
    user_id = database.check_session(session_id)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    return user_id

def get_session_token(session_id: Optional[str] = Cookie(None)):
    if not session_id:
        raise HTTPException(status_code=401, detail="Missing session")
    user_id = verify_session(session_id)
    return user_id

# ========== Kiosk Management ==========

@app.get("/cms/kiosks", response_model=List[models.Kiosk])
def get_kiosks(user_id: int = Depends(get_session_token)):
    kiosks = database.get_all_kiosks()
    return [models.Kiosk(**kiosk) for kiosk in kiosks]

@app.get("/cms/kiosks/{kiosk_id}", response_model=models.Kiosk)
def get_kiosk(kiosk_id: int, user_id: int = Depends(get_session_token)):
    kiosk = database.get_kiosk(kiosk_id)
    if not kiosk:
        raise HTTPException(status_code=404, detail="Kiosk not found")
    return models.Kiosk(**kiosk)

@app.post("/cms/kiosks", response_model=models.Kiosk)
def create_kiosk(kiosk: models.KioskCreate, user_id: int = Depends(get_session_token)):
    kiosk_id = database.create_kiosk(kiosk.kiosk_location, kiosk.is_active)
    new_kiosk = database.get_kiosk(kiosk_id)
    return models.Kiosk(**new_kiosk)

@app.put("/cms/kiosks/{kiosk_id}", response_model=models.Kiosk)
def update_kiosk(kiosk_id: int, kiosk: models.KioskUpdate, user_id: int = Depends(get_session_token)):
    existing = database.get_kiosk(kiosk_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Kiosk not found")
    
    database.update_kiosk(kiosk_id, kiosk.kiosk_location, kiosk.is_active)
    updated_kiosk = database.get_kiosk(kiosk_id)
    return models.Kiosk(**updated_kiosk)

@app.delete("/cms/kiosks/{kiosk_id}")
def delete_kiosk(kiosk_id: int, user_id: int = Depends(get_session_token)):
    existing = database.get_kiosk(kiosk_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Kiosk not found")
    
    database.delete_kiosk(kiosk_id)
    return {"message": "Kiosk deleted successfully"}

# ========== Media Items ==========

@app.get("/cms/media", response_model=List[models.MediaItem])
def get_all_media(kiosk_id: Optional[int] = None, user_id: int = Depends(get_session_token)):
    items = database.get_media_items(kiosk_id)
    return [models.MediaItem(**item) for item in items]

@app.get("/cms/media/{item_id}", response_model=models.MediaItem)
def get_media_item(item_id: int, user_id: int = Depends(get_session_token)):
    item = database.get_media_item(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Media item not found")
    return models.MediaItem(**item)

@app.post("/cms/media", response_model=models.MediaItem)
def create_media_item(media: models.MediaItemCreate, user_id: int = Depends(get_session_token)):
    item_id = database.create_media_item(
        media.kiosk_id, media.format, media.item_url, media.order, media.display_time
    )
    new_item = database.get_media_item(item_id)
    return models.MediaItem(**new_item)

@app.put("/cms/media/{item_id}", response_model=models.MediaItem)
def update_media_item(item_id: int, media: models.MediaItemUpdate, user_id: int = Depends(get_session_token)):
    existing = database.get_media_item(item_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Media item not found")
    
    database.update_media_item(item_id, media.format, media.item_url, media.order, media.display_time)
    updated_item = database.get_media_item(item_id)
    return models.MediaItem(**updated_item)

@app.delete("/cms/media/{item_id}")
def delete_media_item(item_id: int, user_id: int = Depends(get_session_token)):
    existing = database.get_media_item(item_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Media item not found")
    
    database.delete_media_item(item_id)
    return {"message": "Media item deleted successfully"}

@app.post("/cms/upload")
async def upload_file(file: UploadFile = File(...), user_id: int = Depends(get_session_token)):
    # Generate unique filename
    file_extension = os.path.splitext(file.filename)[1]
    unique_filename = f"{secrets.token_urlsafe(16)}{file_extension}"
    file_path = os.path.join(UPLOADS_DIR, unique_filename)
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    return {"filename": unique_filename, "url": f"/uploads/{unique_filename}"}

# ========== Announcements ==========

@app.get("/cms/announcements", response_model=List[models.Announcement])
def get_all_announcements(kiosk_id: Optional[int] = None, active_only: bool = False, 
                         user_id: int = Depends(get_session_token)):
    announcements = database.get_announcements(kiosk_id, active_only)
    return [models.Announcement(**a) for a in announcements]

@app.get("/cms/announcements/{announcement_id}", response_model=models.Announcement)
def get_announcement(announcement_id: int, user_id: int = Depends(get_session_token)):
    announcement = database.get_announcement(announcement_id)
    if not announcement:
        raise HTTPException(status_code=404, detail="Announcement not found")
    return models.Announcement(**announcement)

@app.post("/cms/announcements", response_model=models.Announcement)
def create_announcement(announcement: models.AnnouncementCreate, user_id: int = Depends(get_session_token)):
    announcement_id = database.create_announcement(
        announcement.kiosk_id,
        announcement.title,
        announcement.announcement_text,
        announcement.is_active,
        announcement.expires_at
    )
    new_announcement = database.get_announcement(announcement_id)
    return models.Announcement(**new_announcement)

@app.put("/cms/announcements/{announcement_id}", response_model=models.Announcement)
def update_announcement(announcement_id: int, announcement: models.AnnouncementUpdate, 
                       user_id: int = Depends(get_session_token)):
    existing = database.get_announcement(announcement_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Announcement not found")
    
    database.update_announcement(
        announcement_id,
        announcement.title,
        announcement.announcement_text,
        announcement.is_active,
        announcement.expires_at
    )
    updated_announcement = database.get_announcement(announcement_id)
    return models.Announcement(**updated_announcement)

@app.delete("/cms/announcements/{announcement_id}")
def delete_announcement(announcement_id: int, user_id: int = Depends(get_session_token)):
    existing = database.get_announcement(announcement_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Announcement not found")
    
    database.delete_announcement(announcement_id)
    return {"message": "Announcement deleted successfully"}

# ========== Avatar Sessions & Messages ==========

@app.get("/cms/avatar-sessions", response_model=List[models.AvatarSession])
def get_all_avatar_sessions(kiosk_id: Optional[int] = None, user_id: int = Depends(get_session_token)):
    sessions = database.get_avatar_sessions(kiosk_id)
    return [models.AvatarSession(**s) for s in sessions]

@app.get("/cms/avatar-sessions/{session_id}", response_model=models.AvatarSession)
def get_avatar_session(session_id: int):
    session = database.get_avatar_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Avatar session not found")
    return models.AvatarSession(**session)

@app.get("/cms/avatar-sessions/{session_id}/messages", response_model=List[models.AvatarMessage])
def get_avatar_session_messages(session_id: int):
    messages = database.get_avatar_messages(session_id)
    return [models.AvatarMessage(**m) for m in messages]

# ========== Sensor Readings ==========

@app.get("/cms/sensor-readings/{kiosk_id}", response_model=List[models.SensorReading])
def get_sensor_readings(kiosk_id: int, limit: int = 100, user_id: int = Depends(get_session_token)):
    readings = database.get_sensor_readings(kiosk_id, limit)
    return [models.SensorReading(**r) for r in readings]

# ========== KIOSK PUBLIC ENDPOINTS (No Authentication) ==========

@app.get("/kiosk/{kiosk_id}/config")
def get_kiosk_config(kiosk_id: int):
    """Get kiosk configuration including status"""
    kiosk = database.get_kiosk(kiosk_id)
    if not kiosk:
        raise HTTPException(status_code=404, detail="Kiosk not found")
    return kiosk

@app.get("/kiosk/{kiosk_id}/media")
def get_kiosk_media(kiosk_id: int):
    """Get all media items for a specific kiosk"""
    items = database.get_media_items(kiosk_id)
    return items

@app.get("/kiosk/{kiosk_id}/announcements")
def get_kiosk_announcements(kiosk_id: int):
    """Get active announcements for a specific kiosk"""
    announcements = database.get_announcements(kiosk_id, active_only=True)
    return announcements

@app.post("/kiosk/{kiosk_id}/avatar/session", response_model=models.AvatarSession)
def start_avatar_session(session: models.AvatarSessionCreate):
    """Start a new avatar conversation session"""
    token = secrets.token_urlsafe(16)
    session_id = database.create_avatar_session(session.kiosk_id, token)
    new_session = database.get_avatar_session(session_id)
    return models.AvatarSession(**new_session)

@app.post("/kiosk/avatar/session/{session_id}/end")
def end_avatar_session(session_id: int):
    """End an avatar conversation session"""
    database.end_avatar_session(session_id)
    return {"message": "Session ended successfully"}

@app.post("/kiosk/avatar/message", response_model=models.AvatarMessage)
def send_avatar_message(message: models.AvatarMessageCreate):
    """Send a message in an avatar session"""
    message_id = database.create_avatar_message(
        message.session_id,
        message.sender,
        message.message_text
    )
    new_message = database.get_avatar_messages(message.session_id)
    return models.AvatarMessage(**new_message[-1])  # Return the latest message

@app.get("/kiosk/avatar/session/{session_id}/messages", response_model=List[models.AvatarMessage])
def get_kiosk_avatar_messages(session_id: int):
    """Get all messages from an avatar session"""
    messages = database.get_avatar_messages(session_id)
    return [models.AvatarMessage(**m) for m in messages]

@app.post("/kiosk/{kiosk_id}/sensor-reading", response_model=models.SensorReading)
def submit_sensor_reading(kiosk_id: int, reading: models.SensorReadingCreate):
    """Submit sensor data from a kiosk"""
    reading_id = database.create_sensor_reading(
        kiosk_id,
        reading.temperature,
        reading.humidity,
        reading.pressure,
        reading.air_quality,
        reading.current,
        reading.voltage
    )
    readings = database.get_sensor_readings(kiosk_id, limit=1)
    return models.SensorReading(**readings[0])

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=host, port=port)