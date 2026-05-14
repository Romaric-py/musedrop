from pydantic import BaseModel
from typing import List, Optional

class IdentifyResponse(BaseModel):
    title: str
    artist: str
    year: Optional[str] = None
    confidence: Optional[float] = None
    thumbnail_url: Optional[str] = None
    youtube_url: Optional[str] = None

class SearchResultItem(BaseModel):
    id: str
    url: str
    title: str
    channel: str
    duration: Optional[int] = None
    view_count: Optional[int] = None
    thumbnail_url: Optional[str] = None

class SearchResponse(BaseModel):
    results: List[SearchResultItem]

class FormatItem(BaseModel):
    format_id: str
    ext: str
    resolution: Optional[str] = None
    filesize: Optional[int] = None
    note: Optional[str] = None

class FormatsResponse(BaseModel):
    title: str
    formats: List[FormatItem]

class DownloadRequest(BaseModel):
    url: str
    format_id: str
