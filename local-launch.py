"""Start the portable workbench on this computer."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib import error, request
import argparse
import importlib
import os
import shutil
import subprocess
import sys
import tempfile
import webbrowser

ROOT = Path(__file__).resolve().parent
PORT = 38123
RELEASE = 'prayer-studio-local-43'
LOCAL_MARKER = 'X-Prayer-Studio-Local'


def find_browser():
    configured = os.environ.get('STUDIO_CHROMIUM_PATH')
    if configured and Path(configured).is_file():
        return configured
    paths = []
    if sys.platform == 'win32':
        for key in ('LOCALAPPDATA', 'ProgramFiles', 'ProgramFiles(x86)'):
            if directory := os.environ.get(key):
                paths += [Path(directory)/'Google/Chrome/Application/chrome.exe',
                          Path(directory)/'Microsoft/Edge/Application/msedge.exe']
    elif sys.platform == 'darwin':
        for directory in (Path('/Applications'), Path.home()/'Applications'):
            paths += [directory/'Google Chrome.app/Contents/MacOS/Google Chrome',
                      directory/'Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
                      directory/'Chromium.app/Contents/MacOS/Chromium']
    for path in paths:
        if path.is_file():
            return str(path)
    for name in ('google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge'):
        if browser := shutil.which(name):
            return browser
    return None


def configure_runtime():
    runtime = ROOT/'runtime'
    for app, variable in (('node', 'STUDIO_NODE_PATH'), ('ffmpeg', 'STUDIO_FFMPEG_PATH')):
        executable = runtime/'bin'/(app+'.exe') if sys.platform=='win32' else shutil.which(app)
        if executable is None or not Path(executable).is_file():
            raise RuntimeError(f'找不到 {app}。请完整解压压缩包后再启动。')
        os.environ[variable] = str(Path(executable).resolve())
    for name in ('NODE_OPTIONS', 'NODE_PATH', 'FFREPORT'):
        os.environ.pop(name, None)
    browser = find_browser()
    if not browser:
        raise RuntimeError('没有找到 Chrome 或 Edge。请先安装一个浏览器，再重新启动。')
    os.environ['STUDIO_CHROMIUM_PATH'] = browser
    return browser


def open_browser(browser, url):
    try:
        subprocess.Popen([browser, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except OSError:
        webbrowser.open(url)


def workbench_is_running(url):
    try:
        opener = request.build_opener(request.ProxyHandler({}))
        with opener.open(url, timeout=2) as response:
            return response.headers.get(LOCAL_MARKER) == RELEASE
    except (error.URLError, OSError):
        return False


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    browser = configure_runtime()
    studio = importlib.import_module('studio-server')

    class LocalHandler(studio.StudioHandler):
        def end_headers(self):
            self.send_header(LOCAL_MARKER, RELEASE)
            super().end_headers()

    url = f'http://127.0.0.1:{PORT}/'
    handler = partial(LocalHandler, directory=str(ROOT/'studio'))
    try:
        server = ThreadingHTTPServer(('127.0.0.1', PORT), handler)
    except OSError as exc:
        if not workbench_is_running(url):
            raise RuntimeError(f'端口 {PORT} 被其他程序占用。请关闭旧版控制台窗口后重试。') from exc
        if not args.no_browser:
            open_browser(browser, url)
        return
    print(f'ReelFlow 已启动 {url}', flush=True)
    print('使用期间请保留此窗口。按 Ctrl+C 可关闭。', flush=True)
    with server, tempfile.TemporaryDirectory(prefix='prayer-studio-local-',ignore_cleanup_errors=True) as temp:
        os.environ['STUDIO_JOB_TEMP'] = temp
        if not args.no_browser:
            open_browser(browser, url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            importlib.import_module('studio_render_jobs').shutdown_jobs()


if __name__ == '__main__':
    try:
        main()
    except (RuntimeError, OSError) as exc:
        print(f'启动失败。{exc}', file=sys.stderr)
        sys.exit(1)
