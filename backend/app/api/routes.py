import tempfile
import os
import shutil
from urllib.parse import quote
from fastapi import APIRouter, File, UploadFile, Query, HTTPException
from fastapi.responses import StreamingResponse
from app.schemas.models import (
    IdentifyResponse,
    SearchResponse,
    FormatsResponse,
    DownloadRequest
)
from app.services.shazam_service import ShazamService
from app.services.ytdlp_service import YTDLPService

router = APIRouter()
shazam_service = ShazamService()
ytdlp_service = YTDLPService()

@router.post("/identify", response_model=IdentifyResponse)
async def identify_audio(file: UploadFile = File(...)):
    """
    Identifies an uploaded audio/video file.
    """
    temp_file_path = ""
    try:
        suffix = os.path.splitext(file.filename)[1] if file.filename else ".tmp"
        fd, temp_file_path = tempfile.mkstemp(suffix=suffix)
        with os.fdopen(fd, 'wb') as f:
            shutil.copyfileobj(file.file, f)
            
        result = await shazam_service.identify_file(temp_file_path)
        return IdentifyResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        if temp_file_path and os.path.exists(temp_file_path):
            os.remove(temp_file_path)

@router.get("/search", response_model=SearchResponse)
async def search(q: str = Query(..., description="Search query")):
    """
    Searches YouTube using yt-dlp.
    """
    try:
        results = ytdlp_service.search(q)
        return SearchResponse(results=results)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/formats", response_model=FormatsResponse)
async def get_formats(url: str = Query(..., description="Video URL")):
    """
    Lists available formats for a given URL.
    """
    try:
        result = ytdlp_service.get_formats(url)
        return FormatsResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/download")
async def download(url: str = Query(..., description="Video URL"), format_id: str = Query(..., description="Format ID")):
    """
    Triggers the download and streams the file.
    """
    try:
        formats_info = ytdlp_service.get_formats(url)
        ext = "mp4"
        for f in formats_info.get("formats", []):
            if f.get("format_id") == format_id:
                ext = f.get("ext", "mp4")
                break
                
        title = formats_info.get("title", "download")
        safe_title = "".join([c for c in title if c.isalnum() or c.isspace()]).rstrip()
        filename = f"{safe_title}.{ext}".replace(" ", "_")

        encoded_filename = quote(filename)
        return StreamingResponse(
            ytdlp_service.stream_download(url, format_id),
            media_type="application/octet-stream",
            headers={"Content-Disposition": f"attachment; filename*=utf-8''{encoded_filename}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
