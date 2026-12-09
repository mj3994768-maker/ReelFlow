'use strict';

let exportResultUrl='';

function hideExportResult() {
  $('#export-result').hidden=true;
  $('#export-download').removeAttribute('href');
  if(exportResultUrl) URL.revokeObjectURL(exportResultUrl);
  exportResultUrl='';
}

function showExportResult(text,file=null,cloudScope=null) {
  hideExportResult();
  $('#export-result-status').textContent=text;
  const link=$('#export-download');
  const cloud=$('#retry-cloud-export');
  cloud.hidden=cloudScope===null;
  cloud.onclick=cloudScope?()=>openCloudExport(cloudScope):null;
  link.hidden=!file;
  $('#export-result').hidden=false;
  if(file) {
    if(file.blob) exportResultUrl=URL.createObjectURL(file.blob);
    link.href=file.url||exportResultUrl;
    link.download=file.name;
    link.textContent=file.name.endsWith('.zip')?'下载 ZIP':'下载视频';
    link.click();
  }
}

function exportName(name) {
  return Array.from(name.trim().replace(/[\u0000-\u001f<>:"/\\|?*]+/g,'-').replace(/[. ]+$/g,'')).slice(0,64).join('')||'祷文视频';
}
function recordedExtension(blob) {
  return blob.type.startsWith('video/mp4')?'mp4':'webm';
}
function canCaptureMedia(video) {
  return Boolean(video.captureStream||video.mozCaptureStream);
}

class ExportEncodingError extends Error {
  constructor(phase,error) {
    const code=error?.name||'NoEncodedData';
    super(phase+'：'+code);
    this.code=code;
  }
}

function exportEncodingProfiles() {
  const normalFormats=['video/mp4;codecs=avc1.420034,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2',
    'video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'];
  const isSupported=type=>MediaRecorder.isTypeSupported(type);
  const format=normalFormats.find(isSupported);
  if(!format) return [];
  const compatibility=['video/webm;codecs=vp8,opus','video/mp4','video/webm']
    .find(type=>type!==format&&isSupported(type))||format;
  return [
    {format,fps:0,bitrate:8_000_000},
    {format:compatibility,fps:24,bitrate:4_000_000},
    {format:compatibility,fps:18,bitrate:2_500_000}
  ];
}

function waitForExportFrame(video,signal) {
  if(video.readyState>=2) return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const loaded=()=>finish();
    const error=()=>finish(new Error('背景视频读取失败，请检查文件或 Drive 权限。'));
    const abort=()=>finish(signal.reason);
    const timer=setTimeout(()=>finish(new Error('背景视频加载超时，请稍后再试。')),30000);
    function finish(failure) {
      clearTimeout(timer);
      video.removeEventListener('loadeddata',loaded);
      video.removeEventListener('error',error);
      signal.removeEventListener('abort',abort);
      if(failure) reject(failure); else resolve();
    }
    if(signal.aborted) return abort();
    video.addEventListener('loadeddata',loaded);
    video.addEventListener('error',error);
    signal.addEventListener('abort',abort,{once:true});
  });
}

function disposeExportVideo(video,asset) {
  video.pause();
  video.removeAttribute('src');
  video.load();
  if(asset.objectUrl) URL.revokeObjectURL(asset.url);
}

function recordComposedVideo(video,profile,signal,onProgress,mix,useNativeCapture) {
  const {format,fps,bitrate}=profile;
  return new Promise((resolve,reject)=>{
    let picture,pictureTrack,source,recorder,frame,timer,settled=false,started=false;
    const outputCanvas=fps?document.createElement('canvas'):canvas;
    const outputContext=fps?outputCanvas.getContext('2d',{alpha:false}):null;
    if(outputContext) {
      outputCanvas.width=canvas.width;
      outputCanvas.height=canvas.height;
    }
    let lastFrame=-Infinity;
    const chunks=[];
    const originalMuted=video.muted;
    const abort=()=>finish(signal.reason);
    const mediaError=()=>finish(new Error('录制过程中背景视频读取失败。'));
    const drawFrame=()=>{
      render();
      outputContext?.drawImage(canvas,0,0);
      pictureTrack?.requestFrame?.();
    };
    const ended=()=>{
      drawFrame();
      if(recorder?.state==='recording') {
        try {recorder.stop();}
        catch(error) {finish(new ExportEncodingError('结束编码失败',error));}
      }
    };
    function finish(error,blob) {
      if(settled) return;
      settled=true;
      clearTimeout(timer);
      signal.removeEventListener('abort',abort);
      video.removeEventListener('ended',ended);
      video.removeEventListener('error',mediaError);
      video.removeEventListener('timeupdate',onProgress);
      if(frame!==undefined) {
        if(video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame);
        else cancelAnimationFrame(frame);
      }
      if(recorder&&recorder.state!=='inactive') {
        try {recorder.stop();} catch {}
      }
      mix?.pause();
      video.pause();
      video.muted=originalMuted;
      picture?.getTracks().forEach(track=>track.stop());
      source?.getTracks().forEach(track=>track.stop());
      if(error) reject(error); else resolve(blob);
    }
    function tick(now=performance.now()) {
      if(settled) return;
      if(!fps||now-lastFrame>=1000/fps-2) {
        drawFrame();
        lastFrame=now;
      }
      frame=video.requestVideoFrameCallback?video.requestVideoFrameCallback(tick):requestAnimationFrame(tick);
    }
    function start() {
      if(started||settled) return;
      started=true;
      try {
        const audio=source?.getAudioTracks()||[];
        mix?.connectOriginal(audio[0]);
        const tracks=mix?[mix.track]:audio;
        const stream=new MediaStream([pictureTrack,...tracks]);
        try {recorder=new MediaRecorder(stream,{mimeType:format,videoBitsPerSecond:bitrate});}
        catch(error) {throw new ExportEncodingError('打开编码器失败',error);}
        recorder.ondataavailable=(event)=>{if(event.data.size) chunks.push(event.data);};
        recorder.onerror=(event)=>finish(new ExportEncodingError('录制过程中编码失败',event.error));
        recorder.onstop=()=>{
          const blob=new Blob(chunks,{type:recorder.mimeType||format});
          if(blob.size) finish(null,blob);
          else finish(new ExportEncodingError('浏览器没有生成视频文件'));
        };
        try {recorder.start(300);}
        catch(error) {throw new ExportEncodingError('启动编码失败',error);}
        mix?.start().catch(()=>finish(new Error('无法录制音频。请检查背景音乐，或使用电脑上的 Chrome 或 Edge。')));
        tick();
      } catch(error) {finish(error);}
    }
    try {
      if(signal.aborted) return abort();
      drawFrame();
      picture=outputCanvas.captureStream(fps);
      pictureTrack=picture.getVideoTracks()[0];
      if(!pictureTrack||(!fps&&typeof pictureTrack.requestFrame!=='function')) {
        picture.getTracks().forEach(track=>track.stop());
        picture=outputCanvas.captureStream(fps||30);
        pictureTrack=picture.getVideoTracks()[0];
      }
      if(!pictureTrack) throw new Error('浏览器无法从画面生成视频。');
      video.muted=true;
      const capture=video.captureStream||video.mozCaptureStream;
      if(useNativeCapture) source=capture?.call(video);
      signal.addEventListener('abort',abort,{once:true});
      video.addEventListener('ended',ended,{once:true});
      video.addEventListener('error',mediaError,{once:true});
      video.addEventListener('timeupdate',onProgress);
      timer=setTimeout(()=>finish(new Error('录制超时，请检查视频加载情况并保持网页在前台。')),
        video.duration*1000+24000);
      if(!mix&&source?.getAudioTracks().length) start();
      video.play().then(start).catch(()=>finish(new Error('浏览器阻止了视频播放。请先播放一次，再重新导出。')));
    } catch(error) {finish(error);}
  });
}

async function captureExportClip(profiles,signal,engine,onProgress,onRetry) {
  for(const [index,profile] of profiles.entries()) {
    await waitForExportFrame(media,signal);
    await seekTo(0);
    if(signal.aborted) throw signal.reason;
    const originalVolume=originalAudioGain();
    const originalOn=originalVolume>0;
    const musicOn=backgroundMusic&&state.musicVolume>0;
    const useNativeCapture=originalOn&&canCaptureMedia(media)&&(!profile.fps||!engine);
    const originalUrl=useNativeCapture?'':media.currentSrc||media.src;
    const needsMix=musicOn||(originalOn&&(!useNativeCapture||originalVolume<1));
    const mix=engine&&needsMix?createExportMusicMix(engine.context,originalUrl):null;
    try {
      if(mix) await engine.resumed;
      let clip=await recordComposedVideo(media,profile,signal,onProgress,mix,useNativeCapture);
      if(clip.type.startsWith('video/webm')&&!signal.aborted) {
        clip=await window.ysFixWebmDuration(clip,media.duration*1000,{logger:false});
      }
      return clip;
    } catch(error) {
      if(signal.aborted||!(error instanceof ExportEncodingError)) throw error;
      if(document.hidden) throw new Error('浏览器编码中断（'+error.code+'）。请让此页面保持在前台，再点导出。');
      const next=profiles[index+1];
      if(!next) throw new Error('兼容模式重试后，浏览器仍无法编码（'+error.code+'）。请在电脑上的 Chrome 或 Edge 重试。');
      onRetry(next);
    } finally {
      mix?.close();
    }
  }
}

function videoArchive() {
  const chunks=[];
  let total=0, failure;
  let complete=0;
  const zip=new window.fflate.Zip((error,data)=>{
    if(error) failure=error;
    else if(data.length) {
      total+=data.length;
      if(total>0xffffffff) failure=new Error('这一批超过了单个 ZIP 的大小上限，请分批导出。');
      else chunks.push(data);
    }
  });
  return {
    get completed() {return complete;},
    async add(clip,name,signal) {
      if(total+clip.size+65536>0xffffffff) throw new Error('这一批超过了单个 ZIP 的大小上限，请分批导出。');
      if(signal.aborted) throw signal.reason;
      const entry=new window.fflate.ZipPassThrough(name);
      zip.add(entry);
      // Finish the current file before honoring cancellation so the ZIP stays readable.
      const stream=clip.stream().getReader();
      try {
        for(;;) {
          const part=await stream.read();
          entry.push(part.value||new Uint8Array(),part.done);
          if(failure) throw failure;
          if(part.done) break;
        }
      } finally {stream.releaseLock();}
      complete++;
    },
    finish() {
      zip.end();
      if(failure) throw failure;
      return new Blob(chunks,{type:'application/zip'});
    }
  };
}

async function startVideoExport(batchMode) {
  if(exporting) return;
  if(!window.MediaRecorder||!canvas.captureStream) {
    showExportResult('这个浏览器无法录制画面，可以改用本地导出。',null,batchMode?'batch':'single');
    return;
  }
  const profiles=exportEncodingProfiles();
  if(!profiles.length) {
    showExportResult('这个浏览器没有可用的视频编码器，可以改用本地导出。',null,batchMode?'batch':'single');
    return;
  }
  updateFit();
  const entries=batchMode?(state.batch?.entries||[]):[];
  if(batchMode&&!entries.length) return;
  if(!batchMode&&$('#export').disabled) return;
  if(batchMode&&!window.fflate) {
    showExportResult('打包工具没有加载成功，请刷新页面再导出。');
    return;
  }
  if(batchMode) {
    const missing=entries.flatMap((entry,index)=>describeBackground(entry.background)?[]:[index+1]);
    if(missing.length) {
      showExportResult('第 '+missing.slice(0,6).join('、')+(missing.length>6?' 等':'')+' 条缺少可用的背景视频。请先配对，或重新导入对应的本地视频。');
      return;
    }
    cancelPendingBackground();
  }
  const dialog=$('#export-dialog'),progress=dialog.querySelector('progress'),cancel=$('#cancel-export');
  const status=$('#export-status'), controller=new AbortController();
  const {signal}=controller;
  const stop=()=>controller.abort(new Error('已取消导出。'));
  const previous={video:media,time:media.currentTime,ready,copy:state.copy};
  const archive=batchMode?videoArchive():null;
  let engine,result,failure;
  try {
    const musicOn=backgroundMusic&&state.musicVolume>0;
    const originalVolume=originalAudioGain();
    if(originalVolume||musicOn) {
      try {engine=exportAudioContext();}
      catch(error) {if(musicOn||originalVolume<1||!canCaptureMedia(media)) throw error;}
    }
    hideExportResult();
    exporting=true;
    $('#export-heading').textContent=batchMode?'正在导出全部成片':'正在导出视频';
    status.textContent='正在准备素材…';
    progress.value=0;
    cancel.addEventListener('click',stop);
    dialog.oncancel=(event)=>{event.preventDefault();stop();};
    dialog.showModal();
    media.pause();
    syncBackgroundMusic();
    updatePlayer();
    await document.fonts.ready;
    if(batchMode) await loadTextFonts(entries.flatMap(textFontRequests));
    await sceneRestore;
    const artwork=await Promise.allSettled(state.decorations.map(item=>prepareSceneAsset(item.id)));
    if(artwork.some(item=>item.status==='rejected')) throw new Error('有装饰图片无法读取，请重新导入或移除后再导出。');
    if(signal.aborted) throw signal.reason;
    if(batchMode) {
      const layouts=entries.map(entry=>fitText(entry,entry));
      const invalid=layouts.findIndex(item=>!item.ok);
      if(invalid!==-1) throw new Error('第 '+(invalid+1)+' 条文案仍放不下，请缩短文案后再导出。');
      for(const [index,entry] of entries.entries()) {
        if(signal.aborted) throw signal.reason;
        const label='第 '+(index+1)+' / '+entries.length+' 条';
        progress.value=index/entries.length;
        status.textContent=label+' · 加载背景视频…';
        const asset=backgroundForKey(entry.background);
        const clip=document.createElement('video');
        clip.preload='auto';
        clip.muted=true;
        clip.playsInline=true;
        clip.src=asset.url;
        media=clip;
        ready=true;
        layout=layouts[index];
        try {
          const rendered=await captureExportClip(profiles,signal,engine,()=>{
            progress.value=(index+clip.currentTime/clip.duration)/entries.length;
            status.textContent=label+' · '+formatTime(clip.currentTime)+' / '+formatTime(clip.duration)+' · 请保持页面在前台';
          },next=>{
            progress.value=index/entries.length;
            status.textContent=label+' · 编码中断，正在用 '+next.fps+' 帧兼容模式重试…';
          });
          status.textContent=label+' · 写入 ZIP…';
          const number=String(index+1).padStart(String(entries.length).length, '0');
          const name=exportName(entry.title.trim()||asset.name.replace(/\.[^.]+$/,''));
          await archive.add(rendered,number+'-'+name+'.'+recordedExtension(rendered),signal);
        } finally {disposeExportVideo(clip,asset);}
      }
    } else {
      const blob=await captureExportClip(profiles,signal,engine,()=>{
        progress.value=media.currentTime/media.duration;
        status.textContent=formatTime(media.currentTime)+' / '+formatTime(media.duration)+' · 请保持页面在前台';
      },next=>{
        progress.value=0;
        status.textContent='编码中断，正在用 '+next.fps+' 帧兼容模式重试…';
      });
      if(signal.aborted) throw signal.reason;
      result={blob,name:exportName(mediaName.replace(/\.[^.]+$/,''))+'-祷文影像.'+recordedExtension(blob)};
    }
  } catch(error) {
    failure=error?.message||'导出失败，请重试。';
  } finally {
    if(engine) engine.context.close().catch(()=>{});
    cancel.removeEventListener('click',stop);
    media=previous.video;
    ready=previous.ready;
    state.copy=previous.copy;
    if(!batchMode) {
      try {await seekTo(previous.time);} catch {}
    }
    exporting=false;
    syncBackgroundMusic();
    if(dialog.open) dialog.close();
    updateFit();
    if(state.decorations.some(item=>item.animated)&&!animation) animate();
  }
  if(archive?.completed) {
    try {
      result={blob:archive.finish(),name:(failure?'祷文成片-已完成部分':'祷文成片')+'.zip'};
    } catch(error) {failure=error.message;}
  }
  if(result) {
    const text=batchMode?'已完成 '+archive.completed+' / '+entries.length+' 条。':'成片已生成。';
    showExportResult(text+(failure?' '+failure:' 如果没有自动下载，请点下面的下载按钮。'),result);
  } else if(failure) showExportResult(failure,null,failure.includes('浏览器')?(batchMode?'batch':'single'):null);
}
