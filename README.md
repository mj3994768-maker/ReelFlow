# ReelFlow

ReelFlow 是 Windows 本地视频制作工具，支持文案与素材配对、版式预览、Google Drive 导入、原声音量调整和批量 MP4 导出。此源码对应 Windows 离线版 v43。

## 从源码运行

适用 Windows 10 / 11 x64。需要 Chrome 或 Edge、Python 3.14.11、Node.js 22.24.0，以及 FFmpeg 9.1 Essentials。内置的 HTTP 服务绑定本机 `127.0.0.1:38123`。

1. 克隆或解压源码。安装上述组件，详情见 [运行时来源](licenses/RUNTIME-SOURCES.txt)。
2. 在项目目录运行 `npm ci` 安装锁定的 Playwright 依赖。
3. 将 Windows x64 的 `node.exe` 和 `ffmpeg.exe` 放在项目的 `runtime/bin/`。
4. 运行 `py -3.14 -B -X utf8 .\local-launch.py`，或用已安装的 Python 3.14 运行 `python -B -X utf8 .\local-launch.py`。

Chrome 或 Edge 将打开本地控制台。使用电脑中的素材可离线制作。使用 Drive 素材时，需要联网，并具备文件的链接查看和下载权限。预设和当前编辑保存在浏览器里。

`start-prayer-studio.cmd` 是便携包的启动器。使用它时，将官方 Python 嵌入版放至 `runtime/python/`，并在 `python314._pth` 中保留 `python314.zip` 和 `.`，另加一行 `..\..` 让 Python 加载项目脚本。

## 目录

| 路径 | 用途 |
| --- | --- |
| `studio/` | 界面、排版、预设与视频导出 |
| `studio-server.py` | 本机 HTTP 服务、Drive API 与素材上传 |
| `studio_render_jobs.py` | 渲染任务与并发控制 |
| `studio-render-worker.cjs` | 浏览器渲染、Drive 暂存和 FFmpeg 编码 |

此仓库包含程序源码和界面资源。视频由使用者自行导入。随附的字体和第三方库保留各自的许可文件。
