import asyncio
import yt_dlp
from typing import List, Dict, Any
from rich import print
from cachetools import cached, TTLCache
from urllib.parse import unquote

import os

class YTDLPService:
    @cached(cache=TTLCache(maxsize=100, ttl=3600))
    def search(self, query: str, max_results: int = 5) -> List[Dict[str, Any]]:
        ydl_opts = {
            'quiet': True,
            'extract_flat': True,
            'noplaylist': True,
            'remote_components': ['ejs:github', 'ejs:npm']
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
        """Retourner tous les formats vidéo et audio disponibles"""
        ydl_opts = {
            'quiet': True, 
            'noplaylist': True,
            'remote_components': ['ejs:github', 'ejs:npm']
        }
        if os.path.exists('cookies.txt'):
            ydl_opts['cookiefile'] = 'cookies.txt'
            
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            formats = []
            
            for f in info.get('formats', []):
                # Exclure les formats spéciaux
                if f.get('ext') == 'mhtml' or 'storyboard' in str(f.get('format_note', '')).lower():
                    continue
                
                # Exclure les flux HLS
                if 'm3u8' in str(f.get('protocol', '')).lower():
                    continue

                # Format resolution if available
                res = f.get('resolution')
                if not res and f.get('width') and f.get('height'):
                    res = f"{f['width']}x{f['height']}"
                
                # Déterminer le type (vidéo, audio, ou vidéo+audio)
                has_video = str(f.get('vcodec', 'none')).lower() != 'none'
                has_audio = str(f.get('acodec', 'none')).lower() != 'none'
                
                # ✅ Exclure les vidéos sans audio
                if has_video and not has_audio:
                    continue
                
                if has_video and has_audio:
                    format_type = "Vidéo + Audio"
                elif has_audio:
                    format_type = "Audio seul"
                else:
                    continue
                
                filesize = f.get('filesize') or f.get('filesize_approx')
                
                # Format la taille en MB
                filesize_str = ""
                if filesize:
                    filesize_mb = filesize / (1024 * 1024)
                    filesize_str = f"{filesize_mb:.1f} MB"
                
                formats.append({
                    'format_id': f.get('format_id'),
                    'ext': f.get('ext'),
                    'resolution': res or 'N/A',
                    'filesize': filesize,
                    'filesize_str': filesize_str,
                    'type': format_type,
                    'fps': f.get('fps'),
                    'vcodec': f.get('vcodec'),
                    'acodec': f.get('acodec'),
                    'note': f.get('format_note')
                })
            
            # Trier par résolution (vidéos d'abord, puis par résolution décroissante)
            def sort_key(fmt):
                # Priorité: vidéo+audio > vidéo > audio
                type_priority = {'Vidéo + Audio': 0, 'Vidéo seule': 1, 'Audio seul': 2}
                priority = type_priority.get(fmt['type'], 3)
                
                # Résolution en hauteur
                res = fmt['resolution']
                height = 0
                if isinstance(res, str) and 'x' in res:
                    try:
                        height = int(res.split('x')[1])
                    except:
                        pass
                
                return (priority, -height)
            
            formats.sort(key=sort_key)
            
            # ✅ Ajouter les formats de combinaison (bv+ba)
            # Chercher les meilleurs vidéo et audio
            best_videos = [f for f in formats if 'Vidéo' in f['type'] and f['type'] != 'Audio seul']
            best_audios = [f for f in formats if 'Audio' in f['type']]
            
            # combined_formats = [
            #     {
            #         'format_id': 'bv+ba/b',
            #         'ext': 'webm',
            #         'resolution': 'Meilleure',
            #         'filesize': None,
            #         'filesize_str': 'Variable',
            #         'type': 'Vidéo + Audio',
            #         'fps': None,
            #         'vcodec': 'auto',
            #         'acodec': 'auto',
            #         'note': '⭐ Meilleure qualité vidéo + meilleur audio (peut être lent)'
            #     }
            # ]
            combined_formats = []
            
            # Ajouter des présets courants
            if best_videos:
                combined_formats.append({
                    'format_id': 'bestvideo[height<=1080]+bestaudio/best[height<=1080]/best',
                    'ext': 'mp4',
                    'resolution': '1080p Full HD',
                    'filesize': None,
                    'filesize_str': 'Variable',
                    'type': 'Vidéo + Audio',
                    'fps': None,
                    'vcodec': 'auto',
                    'acodec': 'auto',
                    'note': '⭐ Haute définition 1080p (nécessite souvent un muxing)'
                })
                combined_formats.append({
                    'format_id': 'best[height<=720]/bv+ba/b',
                    'ext': 'mp4',
                    'resolution': 'Jusqu\'à 720p',
                    'filesize': None,
                    'filesize_str': 'Variable',
                    'type': 'Vidéo + Audio',
                    'fps': None,
                    'vcodec': 'auto',
                    'acodec': 'auto',
                    'note': 'Vidéo jusqu\'à 720p + meilleur audio (équilibre qualité/vitesse)'
                })
                
                combined_formats.append({
                    'format_id': 'best[height<=480]/bv+ba/b',
                    'ext': 'mp4',
                    'resolution': 'Jusqu\'à 480p',
                    'filesize': None,
                    'filesize_str': 'Variable',
                    'type': 'Vidéo + Audio',
                    'fps': None,
                    'vcodec': 'auto',
                    'acodec': 'auto',
                    'note': 'Vidéo jusqu\'à 480p + meilleur audio (téléchargement rapide)'
                })
            
            # Mettre les formats combinés en premier
            all_formats = combined_formats + formats
            
            return {
                "title": info.get('title', 'Unknown Title'),
                "formats": all_formats
            }

    async def stream_download(self, url: str, format_id: str):
        """Télécharger la vidéo avec le format spécifié"""
        # ✅ Décoder l'URL (convertir %2B en +, etc.)
        format_id = unquote(format_id)
        
        print(f"\n📥 Téléchargement: {url}")
        print(f"   Format: {format_id}")
        
        cmd = [
            "yt-dlp",
            "--remote-components", "ejs:github",
            "--remote-components", "ejs:npm",
            "-f", format_id,
            "--concurrent-fragments", "4",  # ✅ Paralléliser le téléchargement
            "-o", "-"
        ]
        
        if os.path.exists('cookies.txt'):
            cmd.extend(["--cookies", "cookies.txt"])
            
        cmd.append(url)
        
        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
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