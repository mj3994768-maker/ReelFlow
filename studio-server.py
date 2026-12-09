from contextlib import closing
from html.parser import HTMLParser
from html import unescape
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib import error, parse, request
import argparse
import json
import mimetypes
import os
import re
import subprocess
import tempfile
from threading import BoundedSemaphore
from zipfile import ZipFile
from studio_render_jobs import create_job, find_job, download_header

FILE_ID = re.compile(r'[A-Za-z0-9_-]{10,128}\Z')
RESOURCE_KEY = re.compile(r'[A-Za-z0-9_-]{3,160}\Z')
RANGE = re.compile(r'bytes=([0-9]{0,18})-([0-9]{0,18})\Z')
VIDEO_EXTENSIONS = ('.mp4', '.mov', '.m4v', '.webm', '.mkv', '.avi')
FOLDER_PREFIX = '/drive/folders/'
FILES_PREFIX = '/file/d/'
EMBED = 'https://drive.google.com/embeddedfolderview'
DOWNLOAD = 'https://drive.usercontent.google.com/download'
CHUNK_SIZE = 128 * 1024
DECORATION_LIMIT = 100 * 1024 * 1024
DECORATION_ENCODER = BoundedSemaphore(1)
if os.name == 'nt':
    # Older Python releases also load knownfiles when given an empty file list.
    mimetypes.knownfiles.clear()
mimetypes.init(files=[])


class DriveRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        parts = parse.urlsplit(newurl)
        host = parts.hostname or ''
        try:
            secure_authority = parts.scheme == 'https' and parts.username is None and parts.port in (None, 443)
        except ValueError:
            secure_authority = False
        if not secure_authority or not (host in ('drive.google.com', 'drive.usercontent.google.com')
                                          or host.endswith(('.googleusercontent.com', '.googlevideo.com'))):
            raise PermissionError('Drive media requires different access')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


DRIVE_CLIENT = request.build_opener(DriveRedirect())


def read_drive_link(value):
    parts = parse.urlsplit(value.strip())
    if parts.scheme != 'https' or parts.netloc != 'drive.google.com':
        raise ValueError('请粘贴 drive.google.com 的文件或文件夹链接。')
    query = parse.parse_qs(parts.query)
    resource_key = query.get('resourcekey', query.get('resourceKey', ['']))[0]
    for kind, prefix in [('folder', FOLDER_PREFIX), ('video', FILES_PREFIX)]:
        if parts.path.startswith(prefix):
            file_id = parts.path[len(prefix):].split('/')[0]
            break
    else:
        if parts.path not in ('/open', '/uc', '/'):
            raise ValueError('链接里找不到 Drive 文件或文件夹。')
        kind, file_id = 'video', query.get('id', [''])[0]
    if not FILE_ID.fullmatch(file_id) or resource_key and not RESOURCE_KEY.fullmatch(resource_key):
        raise ValueError('Drive 链接格式不完整。')
    return kind, file_id, resource_key


class DriveFolder(HTMLParser):
    def __init__(self):
        super().__init__()
        self.files = []
        self.href = ''
        self.in_title = False
        self.title = []

    def handle_starttag(self, tag, pairs):
        attributes = dict(pairs)
        if tag == 'a':
            self.href = attributes.get('href', '')
        if tag == 'div' and 'flip-entry-title' in attributes.get('class', '').split():
            self.in_title = True
            self.title = []

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)

    def handle_endtag(self, tag):
        if tag == 'div' and self.in_title:
            self.in_title = False
            try:
                kind, file_id, resource_key = read_drive_link(self.href)
            except ValueError:
                return
            title = ''.join(self.title).strip()
            if kind == 'folder' or title.lower().endswith(VIDEO_EXTENSIONS):
                self.files.append((kind, file_id, resource_key, title))


def open_drive_video(file_id, resource_key, byte_range):
    args = {'id': file_id, 'export': 'download', 'confirm': 't'}
    if resource_key:
        args['resourcekey'] = resource_key
    upstream = DRIVE_CLIENT.open(request.Request(DOWNLOAD + '?' + parse.urlencode(args),
                                                headers={'Range': byte_range} if byte_range else {}), timeout=24)
    if upstream.status not in (200, 206) or upstream.headers.get_content_type() == 'text/html':
        upstream.close()
        raise PermissionError('Drive media is not publicly readable')
    if not (upstream.headers.get_content_type().startswith('video/')
            or upstream.headers.get_content_type() == 'application/octet-stream'):
        upstream.close()
        raise ValueError('该 Drive 文件不是支持的视频。')
    return upstream


def list_drive_videos(url):
    kind, file_id, resource_key = read_drive_link(url)
    if kind == 'video':
        with closing(open_drive_video(file_id, resource_key, 'bytes=0-1')) as upstream:
            name = upstream.headers.get_filename() or ('Drive 视频 ' + file_id[-5:] + '.mp4')
        return [{'id': file_id, 'resourceKey': resource_key, 'name': name}]

    folders = [(file_id, resource_key)]
    seen_folders = set()
    videos = {}
    while folders:
        folder, key = folders.pop(0)
        if folder in seen_folders:
            continue
        if len(seen_folders) >= 16:
            raise ValueError('这个文件夹层级较多，请粘贴下一级素材文件夹的链接。')
        seen_folders.add(folder)
        query = {'id': folder}
        if key:
            query['resourcekey'] = key
        with DRIVE_CLIENT.open(EMBED + '?' + parse.urlencode(query), timeout=15) as response:
            parser = DriveFolder()
            parser.feed(response.read(2_000_000).decode('utf-8'))
        for item_kind, item_id, item_key, name in parser.files:
            if item_kind == 'folder':
                folders.append((item_id, item_key))
            else:
                videos[item_id] = {'id': item_id, 'resourceKey': item_key, 'name': name}
    if not videos:
        raise ValueError('没看到可读取的视频，请检查链接分享权限或直接粘贴视频文件链接。')
    return sorted(videos.values(), key=lambda item: [
        (0, int(piece)) if piece.isdigit() else (1, piece.casefold())
        for piece in re.split(r'(\d+)', item['name'])
    ])


def drive_source_name(url, files):
    kind, file_id, key = read_drive_link(url)
    if kind == 'video':
        return files[0]['name'].rsplit('.', 1)[0]
    query = '?' + parse.urlencode({'resourcekey': key}) if key else ''
    try:
        with DRIVE_CLIENT.open('https://drive.google.com/drive/folders/' + file_id + query, timeout=8) as response:
            markup = response.read(256_000).decode('utf-8', errors='replace')
        title = re.search(r'<title[^>]*>([^<]+)</title>', markup, re.I)
        if title:
            name = unescape(title[1]).strip().removesuffix(' - Google Drive')
            if name and name not in ('Google Drive', 'Sign in'):
                return name[:120]
    except (error.URLError, OSError):
        pass
    return 'Drive 素材 ' + file_id[-6:]


class StudioHandler(SimpleHTTPRequestHandler):
    server_version = 'PrayerStudio'
    sys_version = ''

    def setup(self):
        self.request.settimeout(45)
        super().setup()

    def parse_request(self):
        if not super().parse_request():
            return False
        allowed = {f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'}
        hosts = self.headers.get_all('Host', [])
        origins = self.headers.get_all('Origin', [])
        if (len(hosts)!=1 or hosts[0].lower() not in allowed or
            (origins and origins != ['http://'+hosts[0].lower()]) or
            (self.path.startswith('/api/') and
             self.headers.get('Sec-Fetch-Site') in ('cross-site', 'same-site'))):
            self.send_error(HTTPStatus.FORBIDDEN)
            return False
        return True

    def static_asset(self, path):
        root=Path(self.directory).resolve()
        asset=Path(self.translate_path(path)).resolve()
        return asset if asset.is_relative_to(root) else None

    def send_head(self):
        if self.static_asset(self.path) is None:
            return self.send_error(HTTPStatus.NOT_FOUND)
        return super().send_head()

    def list_directory(self, path):
        return self.send_error(HTTPStatus.NOT_FOUND)

    def log_request(self, code='-', size='-'):
        # Avoid including Drive share links and resource keys in access logs.
        path = parse.urlsplit(self.path).path
        path = re.sub(r'^(/api/render-jobs/)[a-f0-9]{40}', r'\1<job>', path)
        path = re.sub(r'^(/downloads/)[A-Za-z0-9_-]{24}(?=/|$)', r'\1<download>', path)
        self.log_message('%s %s %s', self.command, path, code)

    def do_GET(self):
        try:
            path = parse.urlsplit(self.path)
            if self.serve_download_page_attachment(path.path):
                return
            if path.path.startswith('/api/render-jobs/'):
                return self.render_job_get(path.path)
            if path.path == '/api/drive-videos':
                return self.serve_drive_list(path)
            if path.path == '/api/drive-video':
                return self.serve_drive_video(path)
            if path.path.startswith('/assets/backgrounds/') and self.headers.get('Range'):
                return self.serve_static_range()
            super().do_GET()
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_HEAD(self):
        path = parse.urlsplit(self.path)
        if self.serve_download_page_attachment(path.path):
            return
        if path.path == '/api/drive-video':
            return self.serve_drive_video(path)
        if path.path.startswith('/api/render-jobs/'):
            return self.render_job_get(path.path)
        return super().do_HEAD()

    def serve_download_page_attachment(self, path):
        match = re.fullmatch(r'/downloads/[A-Za-z0-9_-]{24}/(prayer-videos\.zip|part-\d{2}\.zip|clip-\d{2}\.mp4)', path)
        if not match:
            return False
        asset = self.static_asset(path)
        if asset is None:
            self.send_error(HTTPStatus.NOT_FOUND)
            return True
        name = asset.name
        try:
            names = json.loads(asset.with_name('download-names.json').read_text(encoding='utf-8'))
            name = names.get(asset.name, name)
        except (OSError, ValueError):
            pass
        mime = 'application/zip' if asset.suffix == '.zip' else 'video/mp4'
        self.serve_render_file(asset,mime,download_header(name))
        return True

    def do_POST(self):
        path = parse.urlsplit(self.path).path
        try:
            if path == '/api/decoration-motion':
                return self.convert_decoration()
            if path == '/api/render-jobs':
                if self.headers.get_content_type() != 'application/json':
                    raise ValueError('制作配置必须使用 JSON 格式。')
                length = int(self.headers.get('Content-Length', 0))
                if not 0 < length <= 1024 * 1024:
                    raise ValueError('制作配置太大或为空。')
                project = json.loads(self.rfile.read(length))
                job = create_job(project)
                return self.send_json({'id': job.id}, HTTPStatus.CREATED)
            job, operation = self.render_job_path(path)
            if not job:
                return self.send_json({'error': '找不到导出任务。'}, HTTPStatus.NOT_FOUND)
            if operation == ['start']:
                job.wait_to_render(f'http://127.0.0.1:{self.server.server_port}')
                return self.send_json(job.status(), HTTPStatus.ACCEPTED)
            if operation == ['cancel']:
                job.stop()
                return self.send_json(job.status())
            self.send_json({'error': '不支持该导出操作。'}, HTTPStatus.NOT_FOUND)
        except (TypeError, RecursionError):
            self.send_json({'error': '制作配置格式不正确。'}, HTTPStatus.BAD_REQUEST)
        except ValueError as exc:
            self.send_json({'error': str(exc)}, HTTPStatus.BAD_REQUEST)

    def convert_decoration(self):
        self.close_connection = True
        length = int(self.headers.get('Content-Length', 0))
        if self.headers.get_content_type() != 'application/octet-stream' or not 0 < length <= DECORATION_LIMIT:
            return self.send_json({'error': '动态 MOV 最大支持 100 MB。'}, HTTPStatus.BAD_REQUEST)
        if not DECORATION_ENCODER.acquire(blocking=False):
            return self.send_json({'error': '正在处理另一段动态素材，请稍后重试。'}, HTTPStatus.SERVICE_UNAVAILABLE)
        try:
            self.connection.settimeout(45)
            with tempfile.TemporaryDirectory(prefix='studio-motion-') as directory:
                source = Path(directory) / 'source.mov'
                output = Path(directory) / 'output.png'
                with source.open('wb') as file:
                    while length:
                        data = self.rfile.read(min(length, CHUNK_SIZE))
                        if not data:
                            raise ValueError('动态素材上传中断。')
                        file.write(data)
                        length -= len(data)
                subprocess.run([
                    os.environ.get('STUDIO_FFMPEG_PATH', 'ffmpeg'), '-nostdin', '-v', 'error', '-threads', '2',
                    '-protocol_whitelist', 'file', '-f', 'mov', '-enable_drefs', '0', '-i', str(source),
                    '-map', '0:v:0', '-an', '-t', '15', '-filter_threads', '2',
                    '-vf', "fps=15,scale=w='min(iw,480)':h='min(ih,480)':force_original_aspect_ratio=decrease,format=rgba",
                    '-c:v', 'apng', '-plays', '0', '-f', 'apng', str(output)
                ], check=True, timeout=90, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                if not 0 < output.stat().st_size <= DECORATION_LIMIT:
                    raise ValueError('转换后的动态素材太大，请缩短视频后重试。')
                self.serve_render_file(output, 'image/png')
        except (subprocess.SubprocessError, OSError):
            self.send_json({'error': '无法转换这段 MOV，请检查视频是否可播放。'}, HTTPStatus.BAD_REQUEST)
        finally:
            DECORATION_ENCODER.release()

    def do_PUT(self):
        self.close_connection = True
        path = parse.urlsplit(self.path).path
        job, operation = self.render_job_path(path)
        if not job or len(operation) != 2 or operation[0] != 'assets':
            return self.send_json({'error': '找不到上传任务。'}, HTTPStatus.NOT_FOUND)
        buffer = None
        upload = operation[1]
        reserved = False
        try:
            length = int(self.headers.get('Content-Length', 0))
            dest = job.reserve_upload(upload, length)
            reserved = True
            self.connection.settimeout(60)
            with tempfile.NamedTemporaryFile(dir=job.directory, prefix='incoming-', delete=False) as file:
                buffer = Path(file.name)
                while length:
                    if job.cancelled.is_set():
                        raise ValueError('本地导出已取消。')
                    data = self.rfile.read(min(length, CHUNK_SIZE))
                    if not data:
                        raise ValueError('上传中断，请重试。')
                    file.write(data)
                    length -= len(data)
            job.commit_upload(buffer, dest)
            job.release_upload(upload)
            reserved = False
            return self.send_json({'uploaded': True})
        except (ValueError, OSError) as exc:
            response = str(exc) if isinstance(exc, ValueError) else '上传没有完成，请重试。'
            self.send_json({'error': response}, HTTPStatus.BAD_REQUEST)
        finally:
            try:
                if buffer is not None:
                    buffer.unlink(missing_ok=True)
            finally:
                if reserved:
                    job.release_upload(upload)

    @staticmethod
    def render_job_path(path):
        parts = path.strip('/').split('/')
        if len(parts) < 3 or parts[:2] != ['api', 'render-jobs']:
            return None, []
        return find_job(parts[2]), parts[3:]

    def render_job_get(self, path):
        job, operation = self.render_job_path(path)
        if not job:
            return self.send_json({'error': '找不到导出任务，或任务已过期。'}, HTTPStatus.NOT_FOUND)
        if not operation:
            return self.send_json(job.status())
        if operation == ['download'] and job.state == 'done':
            mime = 'application/zip' if job.output.suffix == '.zip' else 'video/mp4'
            return self.serve_render_file(job.output,mime,download_header(job.filename))
        if operation[:1] == ['files'] and job.state == 'done' and job.output.suffix == '.zip':
            return self.serve_batch_file(job.output, operation[1:])
        if len(operation) == 2 and operation[0] == 'assets' and self.client_address[0] == '127.0.0.1':
            try:
                key = operation[1]
                if key.startswith('drive-cache-'):
                    if job.state != 'running' or not re.fullmatch(r'drive-cache-[0-9]{1,2}', key):
                        return self.send_error(HTTPStatus.NOT_FOUND)
                    index = int(key.rsplit('-', 1)[-1])
                    clips = job.project['clips']
                    if index >= len(clips) or clips[index]['background']['kind'] != 'drive':
                        return self.send_error(HTTPStatus.NOT_FOUND)
                    return self.serve_render_file(job.directory / key, 'video/mp4')
                asset, info = job.asset(key)
            except ValueError:
                return self.send_error(HTTPStatus.NOT_FOUND)
            return self.serve_render_file(asset,info['mime'])
        return self.send_error(HTTPStatus.NOT_FOUND)

    def serve_batch_file(self, archive_path, entry):
        with ZipFile(archive_path) as archive:
            files = archive.infolist()
            if not entry:
                return self.send_json({'files': [{'name': item.filename, 'size': item.file_size} for item in files]})
            if len(entry) != 1 or not re.fullmatch(r'[0-9]{1,3}', entry[0]) or int(entry[0]) >= len(files):
                return self.send_error(HTTPStatus.NOT_FOUND)
            item = files[int(entry[0])]
            self.send_response(HTTPStatus.OK)
            self.render_file_headers('video/mp4', download_header(item.filename))
            self.send_header('Content-Length', str(item.file_size))
            self.end_headers()
            if self.command != 'HEAD':
                with archive.open(item) as stream:
                    self.copyfile(stream, self.wfile)

    def serve_render_file(self, asset, mime, disposition=None):
        if not asset.is_file():
            return self.send_error(HTTPStatus.NOT_FOUND)
        if self.headers.get('Range'):
            return self.serve_static_range(asset,mime,disposition)
        with asset.open('rb') as stream:
            self.send_response(HTTPStatus.OK)
            self.render_file_headers(mime,disposition)
            self.send_header('Content-Length',str(asset.stat().st_size))
            self.send_header('Accept-Ranges','bytes')
            self.end_headers()
            if self.command != 'HEAD':
                self.copyfile(stream,self.wfile)

    def render_file_headers(self, mime, disposition):
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','private, no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        if disposition:
            self.send_header('Content-Disposition',disposition)

    def end_headers(self):
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy',
                         "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; "
                         "form-action 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; "
                         "media-src 'self' blob:; connect-src 'self' blob:")
        if parse.urlsplit(self.path).path.startswith('/assets/backgrounds/'):
            self.send_header('Cache-Control', 'private, no-store')
        super().end_headers()

    def send_json(self, payload, status=HTTPStatus.OK):
        body = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def serve_drive_list(self, path):
        query = parse.parse_qs(path.query)
        url = query.get('url', [''])[0]
        try:
            files = list_drive_videos(url)
            result = {'files': files}
            if query.get('details') == ['1']:
                result['name'] = drive_source_name(url, files)
            self.send_json(result)
        except ValueError as exc:
            self.send_json({'error': str(exc)}, HTTPStatus.BAD_REQUEST)
        except (error.URLError, OSError):
            self.send_json({'error': 'Drive 拒绝读取该链接。请检查是否允许凭链接查看和下载。'},
                           HTTPStatus.BAD_GATEWAY)

    def serve_drive_video(self, path):
        query = parse.parse_qs(path.query)
        file_id = query.get('id', [''])[0]
        resource_key = query.get('resourceKey', [''])[0]
        byte_range = self.headers.get('Range', '')
        if not FILE_ID.fullmatch(file_id) or resource_key and not RESOURCE_KEY.fullmatch(resource_key):
            return self.send_error(HTTPStatus.BAD_REQUEST)
        if byte_range and not RANGE.fullmatch(byte_range):
            return self.send_error(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
        try:
            upstream = open_drive_video(file_id, resource_key, byte_range)
        except (ValueError, error.URLError, OSError):
            return self.send_error(HTTPStatus.BAD_GATEWAY, 'Drive video unavailable')
        with closing(upstream):
            self.send_response(upstream.status)
            mime = upstream.headers.get_content_type()
            self.send_header('Content-Type', mime if mime.startswith('video/') else 'video/mp4')
            for name in ('Content-Range', 'Content-Length', 'Accept-Ranges'):
                value = upstream.headers.get(name)
                if value:
                    self.send_header(name, value)
            self.send_header('Cache-Control', 'private, no-store')
            self.end_headers()
            if self.command == 'HEAD':
                return
            try:
                while chunk := upstream.read(CHUNK_SIZE):
                    self.wfile.write(chunk)
            except (TimeoutError, ConnectionResetError):
                self.close_connection = True

    def serve_static_range(self,asset=None,mime=None,disposition=None):
        asset = asset or self.static_asset(self.path)
        match = RANGE.fullmatch(self.headers['Range'])
        if asset is None or not asset.is_file():
            return self.send_error(HTTPStatus.NOT_FOUND)
        with asset.open('rb') as stream:
            size = asset.stat().st_size
            start_text, end_text = match.groups() if match else ('', '')
            start = int(start_text) if start_text else max(0, size - int(end_text or 0))
            end = min(size - 1, int(end_text)) if start_text and end_text else size - 1
            if start > end or not (start_text or end_text):
                self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                self.send_header('Content-Range', f'bytes */{size}')
                self.end_headers()
                return
            remaining = end - start + 1
            self.send_response(HTTPStatus.PARTIAL_CONTENT)
            if mime:
                self.render_file_headers(mime,disposition)
            else:
                self.send_header('Content-Type', self.guess_type(str(asset)))
            self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
            self.send_header('Content-Length', str(remaining))
            self.send_header('Accept-Ranges', 'bytes')
            self.end_headers()
            if self.command == 'HEAD':
                return
            stream.seek(start)
            while remaining:
                chunk = stream.read(min(CHUNK_SIZE, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=3000)
    parser.add_argument('--bind', choices=['127.0.0.1'], default='127.0.0.1')
    args = parser.parse_args()
    from functools import partial
    handler = partial(StudioHandler, directory=str(Path(__file__).with_name('studio')))
    ThreadingHTTPServer((args.bind, args.port), handler).serve_forever()
