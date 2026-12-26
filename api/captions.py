import json
import re
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlsplit
import yt_dlp



def captions(video):
    options = dict(cachedir=False, quiet=True, skip_download=True, retries=0, extractor_retries=0,
                   socket_timeout=6, ignore_no_formats_error=True, noplaylist=True)
    with yt_dlp.YoutubeDL(options) as ydl:
        info = ydl.extract_info('https://www.youtube.com/watch?v=' + video, download=False)
        for kind in ('subtitles', 'automatic_captions'):
            for lang, tracks in info.get(kind, {}).items():
                if not re.fullmatch('en(?:-US|-GB|-orig)?', lang):
                    continue
                for track in tracks:
                    if track['ext'] != 'json3':
                        continue
                    with ydl.urlopen(track['url']) as response:
                        events = json.load(response)['events']
                    cues = []
                    for event in events:
                        text = ''.join(s.get('utf8', '') for s in event.get('segs', [])).strip()
                        if text and 'tStartMs' in event and event.get('dDurationMs'):
                            cues.append(dict(text=text, offset=event['tStartMs']/1000,
                                             duration=event['dDurationMs']/1000))
                    if cues:
                        return cues
        return []


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        video = parse_qs(urlsplit(self.path).query).get('id', [''])[0]
        if not re.fullmatch(r'[A-Za-z0-9_-]{11}', video):
            return self.send_error(400)
        try:
            result = captions(video)
        except Exception as exc:
            print('Caption extraction failed:', type(exc).__name__)
            result = []
        self.send_response(200 if result else 502)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'private, max-age=3600' if result else 'no-store')
        self.end_headers()
        self.wfile.write(json.dumps(result).encode())
