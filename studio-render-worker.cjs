'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const [directory, origin, jobId] = process.argv.slice(2);
const project = JSON.parse(fs.readFileSync(path.join(directory,'project.json'),'utf8'));
function progress(stage, index, total) {
  const target=path.join(directory,'progress.json');
  fs.writeFileSync(target+'.part',JSON.stringify({stage,index,total}));
  fs.renameSync(target+'.part',target);
}

const driveCacheLimit=1024*1024*1024;
const driveReadError='无法完整读取 Drive 视频，请检查网络和链接权限后重试。';
const driveSizeError='本次导出的单个 Drive 视频超过 1 GB。';

async function downloadDriveSource(url,pending) {
  const signal=AbortSignal.timeout(300_000);
  const response=await fetch(url,{signal,redirect:'error'});
  const advertised=response.headers.get('content-length');
  if(response.status!==200||!response.body||!response.headers.get('content-type')?.startsWith('video/')) {
    await response.body?.cancel();
    throw new Error(driveReadError);
  }
  if(advertised!==null&&Number(advertised)>driveCacheLimit) {
    await response.body.cancel();
    throw new Error(driveSizeError);
  }
  let size=0;
  const limit=new Transform({
    transform(chunk,encoding,done) {
      size+=chunk.length;
      if(size>driveCacheLimit) return done(new Error(driveSizeError));
      done(null,chunk);
    }
  });
  await pipeline(response.body,limit,fs.createWriteStream(pending,{flags:'wx'}),{signal});
  if(!size||(advertised!==null&&size!==Number(advertised))) throw new Error(driveReadError);
}

async function prepareDriveVideo(source,index) {
  const name='drive-cache-'+index;
  const target=path.join(directory,name);
  const pending=target+'.part';
  const params=new URLSearchParams({id:source.id});
  if(source.resourceKey) params.set('resourceKey',source.resourceKey);
  const url=origin+'/api/drive-video?'+params;
  for(let attempt=1;attempt<=3;attempt++) {
    try {
      await downloadDriveSource(url,pending);
      await fs.promises.rename(pending,target);
      return {name,target};
    } catch(error) {
      await fs.promises.rm(pending,{force:true});
      if(error.message===driveSizeError) throw error;
      if(attempt===3) throw new Error(driveReadError);
    }
  }
}

async function run() {
  const browser=await chromium.launch({
    executablePath:process.env.STUDIO_CHROMIUM_PATH,
    chromiumSandbox:process.platform!=='linux',
    args:['--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage']
  });
  try {
    const page=await browser.newPage({acceptDownloads:true});
    page.on('pageerror',error=>process.stderr.write(error.name+'\n'));
    await page.addInitScript(snapshot=>localStorage.setItem('prayer-studio-v1',JSON.stringify(snapshot)),project.state);
    await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:30000});
    const jobBase='/api/render-jobs/'+jobId+'/assets/';
    await page.evaluate(async ({art,music,jobBase})=>{
      await sceneRestore;
      for(const image of art){
        const response=await fetch(jobBase+image.upload);
        if(!response.ok) throw new Error('自定义装饰无法读取。');
        const blob=await response.blob();
        studioSceneAssets.set(image.id,{id:image.id,name:image.id,blob,group:'custom',motion:image.motion===true});
      }
      await Promise.all(state.decorations.map(item=>prepareSceneAsset(item.id)));
      if(music) {
        const result=await fetch(jobBase+music);
        if(!result.ok) throw new Error('背景音乐无法读取。');
        const blob=await result.blob();
        backgroundMusic=new Audio(URL.createObjectURL(blob));
      }
      const engine=exportAudioContext();
      await engine.resumed;
      window.cloudExportEngine=engine;
    },{art:project.art,music:project.music,jobBase});

    for(const [index,clip] of project.clips.entries()) {
      const source=clip.background;
      let url, cached;
      if(source.kind==='builtin') url='/assets/backgrounds/'+source.key+'.mp4';
      else if(source.kind==='upload') url=jobBase+source.upload;
      else {
        progress('preparing',index,project.clips.length);
        cached=await prepareDriveVideo(source,index);
        url=jobBase+cached.name;
      }
      progress('rendering',index,project.clips.length);
      const downloadEvent=page.waitForEvent('download',{timeout:1_810_000});
      downloadEvent.catch(()=>{});
      const duration=await page.evaluate(async ({clip,url})=>{
        await loadTextFonts(textFontRequests(clip));
        layout=fitText(clip,clip);
        if(!layout.ok) throw new Error('文案超出文字安全区。');
        if(media.src) {
          media.pause();
          media.removeAttribute('src');
          media.load();
        }
        media=document.createElement('video');
        media.playsInline=true;
        media.muted=true;
        media.preload='auto';
        media.src=url;
        ready=true;
        exporting=true;
        const {signal}=new AbortController();
        await waitForExportFrame(media,signal);
        if(!Number.isFinite(media.duration)||media.duration<=0||media.duration>1800) {
          throw new Error('本地导出支持时长不超过 30 分钟的视频。');
        }
        const duration=media.duration;
        const out=await captureExportClip(exportEncodingProfiles(),signal,window.cloudExportEngine,()=>{},()=>{});
        showExportResult('本地视频生成完成',{blob:out,name:'clip.'+recordedExtension(out)});
        return duration;
      },{clip,url});
      const download=await downloadEvent;
      const intermediate=path.join(directory,'recording-'+index);
      await download.saveAs(intermediate);
      await download.delete();
      if(cached) {
        await page.evaluate(()=>{media.removeAttribute('src');media.load();});
        try {await fs.promises.unlink(cached.target);}
        catch(error) {if(!['ENOENT','EPERM','EBUSY','EACCES'].includes(error.code)) throw error;}
      }
      progress('encoding',index,project.clips.length);
      const mp4=path.join(directory,'clip-'+index+'.mp4');
      execFileSync(process.env.STUDIO_FFMPEG_PATH||'ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-protocol_whitelist','file','-i',intermediate,
        '-map','0:v:0','-map','0:a?','-c:v','libx264','-preset','veryfast','-crf','20','-threads','3',
        '-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',String(duration),'-movflags','+faststart',mp4],
      {stdio:['ignore','ignore','pipe'],timeout:600000});
      fs.unlinkSync(intermediate);
    }
  } finally {await browser.close();}
}

run().catch(error=>{
  const what=String(error.message||'');
  const known=[driveReadError,driveSizeError,'文案超出文字安全区。','背景视频读取失败，请检查文件或 Drive 权限。','背景视频加载超时，请稍后再试。','本地导出支持时长不超过 30 分钟的视频。','自定义装饰无法读取。','背景音乐无法读取。'];
  const message=known.find(text=>what.includes(text))||'本地没有完成编码，请检查素材后再试。';
  fs.writeFileSync(path.join(directory,'message.txt'),message);
  process.stderr.write(String(error.name||'RenderError')+'\n');
  process.exitCode=1;
});
