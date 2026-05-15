import asyncio
import yt_dlp
from typing import List, Dict, Any
from rich import print
from cachetools import cached, TTLCache

import os

class YTDLPService:
    @cached(cache=TTLCache(maxsize=100, ttl=3600))
    def search(self, query: str, max_results: int = 5) -> List[Dict[str, Any]]:
        ydl_opts = {
            'quiet': True,
            'extract_flat': True,
            'noplaylist': True,
            'remote_components': ['ejs:github', 'ejs:npm'],
            'extractor_args': {'youtube': ['player_client=tv,web']}
        }
        if os.path.exists('cookies.txt'):
            print("Using cookies.txt for authentication")
            ydl_opts['cookiefile'] = 'cookies.txt'
            
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            print(f"Received query: {query}")
            if query.startswith('http://') or query.startswith('https://'):
                search_query = query
            else:
                search_query = f"ytsearch{max_results}:{query}"
                
            info = ydl.extract_info(search_query, download=False)
            
            results = []
            entries = info.get('entries', [info]) if 'entries' in info or info.get('_type') == 'playlist' else [info]
            
            for entry in entries:
                if not entry:
                    continue
                thumbnail_url = entry.get('thumbnail')
                if not thumbnail_url and entry.get('thumbnails'):
                    thumbnail_url = entry['thumbnails'][0]['url']
                    
                video_url = entry.get('original_url') or entry.get('webpage_url') or entry.get('url')
                if not video_url and entry.get('id'):
                    video_url = f"https://www.youtube.com/watch?v={entry['id']}"
                    
                results.append({
                    'id': entry.get('id'),
                    'url': video_url,
                    'title': entry.get('title'),
                    'channel': entry.get('uploader'),
                    'duration': int(entry['duration']) if entry.get('duration') is not None else None,
                    'view_count': entry.get('view_count'),
                    'thumbnail_url': thumbnail_url
                })
            return results

    @cached(cache=TTLCache(maxsize=100, ttl=3600))
    def get_formats(self, url: str) -> Dict[str, Any]:
        ydl_opts = {
            'quiet': True, 
            'noplaylist': True,
            'remote_components': ['ejs:github', 'ejs:npm'],
            'extractor_args': {'youtube': ['player_client=tv,web']}
        }
        if os.path.exists('cookies.txt'):
            ydl_opts['cookiefile'] = 'cookies.txt'
            
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            formats = []
            for f in info.get('formats', []):
                if f.get('ext') == 'mhtml' or 'storyboard' in str(f.get('format_note', '')).lower():
                    continue
                
                # Exclure les formats vidéo qui n'ont pas de piste audio
                if str(f.get('acodec', 'none')).lower() == 'none':
                    continue
                
                # Exclure les flux HLS (playlists) car impossible à streamer en direct (donne 0 octet)
                if 'm3u8' in str(f.get('protocol', '')).lower():
                    continue

                # Format resolution if available
                res = f.get('resolution')
                if not res and f.get('width') and f.get('height'):
                    res = f"{f['width']}x{f['height']}"
                    
                formats.append({
                    'format_id': f.get('format_id'),
                    'ext': f.get('ext'),
                    'resolution': res,
                    'filesize': f.get('filesize') or f.get('filesize_approx'),
                    'note': f.get('format_note')
                })
            
            return {
                "title": info.get('title', 'Unknown Title'),
                "formats": formats
            }

    async def stream_download(self, url: str, format_id: str):
        cmd = [
            "yt-dlp",
            "--extractor-args", "youtube:player_client=tv,web",
            "--remote-components", "ejs:github",
            "--remote-components", "ejs:npm",
            "-f", format_id,
            "-o", "-",
            "--quiet"
        ]
        
        if os.path.exists('cookies.txt'):
            cmd.extend(["--cookies", "cookies.txt"])
            
        cmd.append(url)
        
        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=None
        )
        
        try:
            while True:
                chunk = await process.stdout.read(65536) # 64KB chunks
                if not chunk:
                    break
                yield chunk
        finally:
            if process.returncode is None:
                process.terminate()
            await process.wait()
