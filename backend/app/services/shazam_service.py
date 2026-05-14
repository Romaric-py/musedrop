from shazamio import Shazam

class ShazamService:
    def __init__(self):
        self.shazam = Shazam()

    async def identify_file(self, file_path: str) -> dict:
        try:
            out = await self.shazam.recognize(file_path)
            track = out.get('track', {})
            
            if not track:
                raise Exception("No track found in the audio file")
            
            title = track.get('title', 'Unknown Title')
            artist = track.get('subtitle', 'Unknown Artist')
            
            confidence = 1.0 # If we get a track, Shazam is usually very confident

            year = None
            youtube_url = None
            sections = track.get('sections', [])
            for section in sections:
                if section.get('type') == 'SONG':
                    for meta in section.get('metadata', []):
                        if meta.get('title') == 'Released':
                            year = meta.get('text')
                elif section.get('type') == 'VIDEO':
                    youtube_url = section.get('youtubeurl')
            
            thumbnail_url = track.get('images', {}).get('coverarthq')
            
            return {
                "title": title,
                "artist": artist,
                "year": year,
                "confidence": confidence,
                "thumbnail_url": thumbnail_url,
                "youtube_url": youtube_url
            }
        except Exception as e:
            raise Exception(f"Failed to identify audio: {e}")
