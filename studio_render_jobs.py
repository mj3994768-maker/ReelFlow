from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Event, Lock, Thread
from urllib.parse import quote
from zipfile import ZipFile
import json
import os
import re
import secrets
import shutil
import signal
import subprocess
import tempfile
import time

JOBS = {}
LOCK = Lock()
RUNNER = ThreadPoolExecutor(max_workers=1)
JOB_TTL = 7200
WORKER = Path(__file__).with_name('studio-render-worker.cjs')
KEY = re.compile(r'[a-z][a-z0-9_-]{0,40}\Z')
DRIVE_ID = re.compile(r'[A-Za-z0-9_-]{10,128}\Z')
RESOURCE_KEY = re.compile(r'[A-Za-z0-9_-]{3,160}\Z')
FILE_LIMIT = 1024 * 1024 * 1024
MIME = re.compile(r'(?:video|audio)/[a-z0-9.+-]+\Z', re.I)


def human_name(value, fallback):
    name = re.sub(r'[\x00-\x1f<>:"/\\|?*]+', '-', value.strip()).rstrip('. ')[:64]
    return name or fallback


def validate_project(project):
    if not isinstance(project, dict):
        raise ValueError('制作配置格式不正确。')
    clips, state, assets = project.get('clips'), project.get('state'), project.get('assets')
    art, music = project.get('art'), project.get('music')
    if not isinstance(clips, list) or not 1 <= len(clips) <= 100:
        raise ValueError('每次本地导出支持 1–100 条成片。')
    if not isinstance(state, dict) or not isinstance(state.get('decorations'), list):
        raise ValueError('制作样式无效，请刷新后重试。')
    if not isinstance(assets, dict) or len(assets) > 160 or not isinstance(art, list):
        raise ValueError('素材配置无效。')
    for key, asset in assets.items():
        mime = asset.get('mime', '') if isinstance(asset, dict) else ''
        size = asset.get('size') if isinstance(asset, dict) else None
        if not KEY.fullmatch(key) or (mime not in ('image/png', 'image/gif', 'image/webp', 'application/octet-stream') and not MIME.fullmatch(mime)):
            raise ValueError('素材格式无效。')
        if type(size) is not int or not 0 < size <= FILE_LIMIT:
            raise ValueError('单个本地素材不能超过 1 GB。')
    if sum(asset['size'] for asset in assets.values()) > 2 * FILE_LIMIT:
        raise ValueError('本次本地素材超过 2 GB，请分批导出。')
    if music is not None and (not isinstance(music, str) or music not in assets):
        raise ValueError('背景音乐配置无效。')
    for image in art:
        if not isinstance(image, dict) or image.get('upload') not in assets or not isinstance(image.get('id'), str):
            raise ValueError('自定义装饰配置无效。')
    for clip in clips:
        if not isinstance(clip, dict) or not all(isinstance(clip.get(key), str) for key in ('title', 'body', 'name')):
            raise ValueError('文案格式不正确。')
        if len(clip['title']) + len(clip['body']) > 10000:
            raise ValueError('有文案放不进安全框，请精简后再导出。')
        background = clip.get('background')
        if not isinstance(background, dict):
            raise ValueError('有文案缺少背景。')
        kind = background.get('kind')
        if kind == 'builtin':
            if not re.fullmatch(r'snow-(0[1-9]|10)', str(background.get('key', ''))):
                raise ValueError('雪景背景不存在。')
        elif kind == 'drive':
            key = str(background.get('resourceKey', ''))
            if not DRIVE_ID.fullmatch(str(background.get('id', ''))) or key and not RESOURCE_KEY.fullmatch(key):
                raise ValueError('Drive 文件链接无效。')
        elif kind != 'upload' or background.get('upload') not in assets:
            raise ValueError('视频素材配置无效。')
    return project


class RenderJob:
    def __init__(self, project):
        self.id = secrets.token_hex(20)
        self.directory = Path(tempfile.mkdtemp(prefix='studio-render-',dir=os.environ.get('STUDIO_JOB_TEMP')))
        self.project = project
        self.state = 'uploading'
        self.error = ''
        self.process = None
        self.finished = time.monotonic()
        self.cancelled = Event()
        self.active_uploads = set()
        self.directory.joinpath('project.json').write_text(json.dumps(project, ensure_ascii=False), encoding='utf-8')

    def asset(self, key):
        if key not in self.project['assets']:
            raise ValueError('找不到素材。')
        return self.directory / ('asset-' + key), self.project['assets'][key]

    def reserve_upload(self, key, length):
        destination, asset = self.asset(key)
        with LOCK:
            if self.state != 'uploading' or length != asset['size']:
                raise ValueError('素材大小发生变化，或任务已经结束。')
            if key in self.active_uploads:
                raise ValueError('同一份素材正在上传，请完成后再试。')
            self.active_uploads.add(key)
        return destination

    def commit_upload(self, buffer, destination):
        with LOCK:
            if self.state != 'uploading':
                raise ValueError('任务已结束，请重新导出。')
            buffer.replace(destination)

    def release_upload(self, key):
        with LOCK:
            self.active_uploads.discard(key)

    def status(self):
        current = {'status': self.state, 'error': self.error, 'total': len(self.project['clips'])}
        try:
            current.update(json.loads(self.directory.joinpath('progress.json').read_text()))
        except (OSError, ValueError):
            pass
        return current

    def wait_to_render(self, origin):
        with LOCK:
            if self.state != 'uploading':
                raise ValueError('这次导出已经开始。')
            if self.active_uploads or any(not self.asset(key)[0].is_file() for key in self.project['assets']):
                raise ValueError('本地素材尚未上传完整。')
            self.state = 'queued'
        RUNNER.submit(self.run, origin)

    def stop(self):
        with LOCK:
            if self.state in ('done', 'failed', 'cancelled'):
                return
            self.cancelled.set()
            self.state = 'cancelled'
            self.finished = time.monotonic()
            if self.process is not None:
                try:
                    if os.name=='nt':
                        killer=Path(os.environ.get('SYSTEMROOT',r'C:\Windows'))/'System32'/'taskkill.exe'
                        subprocess.run([str(killer),'/PID',str(self.process.pid),'/T','/F'],
                                       stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=False)
                    else:
                        os.killpg(self.process.pid, signal.SIGTERM)
                except ProcessLookupError:
                    pass

    def run(self, origin):
        with LOCK:
            if self.cancelled.is_set():
                return
            self.state = 'running'
            try:
                self.process = subprocess.Popen([os.environ.get('STUDIO_NODE_PATH','node'), str(WORKER), str(self.directory), origin, self.id],
                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=os.name!='nt')
            except OSError:
                self.error = '本地渲染服务未能启动。'
                self.state = 'failed'
                self.finished = time.monotonic()
                return
        try:
            code = self.process.wait(timeout=3600)
            if self.cancelled.is_set():
                return
            if code:
                detail = self.directory / 'message.txt'
                raise ValueError(detail.read_text(encoding='utf-8') if detail.exists() else '本地编码失败，请重新导出。')
            clips = self.project['clips']
            if self.project.get('batch'):
                with ZipFile(self.directory/'result.zip', 'w') as output:
                    for index, clip in enumerate(clips):
                        if self.cancelled.is_set():
                            return
                        name = human_name(clip['title'] or clip['name'], '祷文视频')
                        output.write(self.directory/f'clip-{index}.mp4', f'{index+1:02d}-{name}.mp4')
                self.filename = '祷文成片.zip'
                self.output = self.directory / 'result.zip'
            else:
                self.filename = human_name(clips[0]['name'], '祷文视频')+'-祷文影像.mp4'
                self.output = self.directory / 'clip-0.mp4'
            if not self.cancelled.is_set():
                self.state = 'done'
        except subprocess.TimeoutExpired:
            self.stop()
            self.error = '本地导出超时，请减少本次导出的条数。'
            self.state = 'failed'
        except (OSError, ValueError) as exc:
            if not self.cancelled.is_set():
                self.error = str(exc) if isinstance(exc, ValueError) else '本地无法写出成片，请重试。'
                self.state = 'failed'
        finally:
            self.finished = time.monotonic()
            self.process = None
            for item in self.directory.iterdir():
                if item.name.startswith(('asset-', 'recording-', 'clip-', 'drive-cache-')) and item != getattr(self, 'output', None):
                    try:
                        item.unlink(missing_ok=True)
                    except PermissionError:
                        # Windows may still be closing a video stream. Expiry removes the job folder.
                        pass


def clean_jobs():
    while True:
        time.sleep(120)
        with LOCK:
            expired = [key for key, job in JOBS.items() if job.state in ('uploading', 'done', 'failed', 'cancelled')
                       and time.monotonic() - job.finished > JOB_TTL]
            for key in expired:
                shutil.rmtree(JOBS.pop(key).directory, ignore_errors=True)


def create_job(project):
    validate_project(project)
    with LOCK:
        if sum(job.state in ('uploading', 'queued', 'running') for job in JOBS.values()) >= 5:
            raise ValueError('本地导出任务较多，请稍后再试。')
        job = RenderJob(project)
        JOBS[job.id] = job
    return job


def find_job(key):
    with LOCK:
        return JOBS.get(key)


def shutdown_jobs():
    with LOCK:
        jobs=list(JOBS.values())
    for job in jobs:
        job.stop()
    RUNNER.shutdown(wait=True,cancel_futures=True)


def download_header(filename):
    fallback = 'prayer-videos.zip' if filename.endswith('.zip') else 'prayer-video.mp4'
    return f"attachment; filename=\"{fallback}\"; filename*=UTF-8''{quote(filename)}"


Thread(target=clean_jobs,daemon=True).start()
