from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class UserLogin(BaseModel):
    email: str
    password: str

class Kiosk(BaseModel):
    id: int
    kiosk_location: str
    is_active: bool

class KioskCreate(BaseModel):
    kiosk_location: str
    is_active: bool = True

class KioskUpdate(BaseModel):
    kiosk_location: Optional[str] = None
    is_active: Optional[bool] = None

class MediaItem(BaseModel):
    id: int
    kiosk_id: int
    format: str
    item_url: str
    order: int
    display_time: int

class MediaItemCreate(BaseModel):
    kiosk_id: int
    format: str
    item_url: str
    order: int
    display_time: int

class MediaItemUpdate(BaseModel):
    format: Optional[str] = None
    item_url: Optional[str] = None
    order: Optional[int] = None
    display_time: Optional[int] = None

class Announcement(BaseModel):
    id: int
    kiosk_id: int
    title: str
    announcement_text: str
    is_active: bool
    expires_at: datetime

class AnnouncementCreate(BaseModel):
    kiosk_id: int
    title: str
    announcement_text: str
    is_active: bool = True
    expires_at: datetime

class AnnouncementUpdate(BaseModel):
    title: Optional[str] = None
    announcement_text: Optional[str] = None
    is_active: Optional[bool] = None
    expires_at: Optional[datetime] = None

class AvatarSession(BaseModel):
    id: int
    kiosk_id: int
    started_at: datetime
    ended_at: Optional[datetime] = None
    token: str

class AvatarSessionCreate(BaseModel):
    kiosk_id: int

class AvatarMessage(BaseModel):
    id: int
    session_id: int
    sender: str
    message_text: str
    created_at: datetime

class AvatarMessageCreate(BaseModel):
    session_id: int
    sender: str  # 'user' or 'avatar'
    message_text: str

class SensorReading(BaseModel):
    id: int
    kiosk_id: int
    recorded_at: datetime
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    pressure: Optional[float] = None
    air_quality: Optional[float] = None
    current: Optional[float] = None
    voltage: Optional[float] = None

class SensorReadingCreate(BaseModel):
    kiosk_id: int
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    pressure: Optional[float] = None
    air_quality: Optional[float] = None
    current: Optional[float] = None
    voltage: Optional[float] = None

class AvatarConfig(BaseModel):
    system_prompt: str
    greeting_message: str

class GlobalSettings(BaseModel):
    default_display_time: int
    avatar_config: AvatarConfig