'use strict';

function openCloudExport(scope) {
  if(exporting) return;
  const hasBatch=Boolean(state.batch?.entries.length);
  const picker=$('#cloud-export-scope');
  picker.querySelector('option[value=batch]').disabled=!hasBatch;
  picker.value=scope==='batch'&&hasBatch?'batch':'single';
  $('#cloud-export-error').hidden=true;
  $('#cloud-export-dialog').showModal();
}

async function makeCloudProject(batchMode) {
  const files=new Map();
  const uploadedVideos=new Map();
  const entries=batchMode?state.batch?.entries||[]:[{...state.copy,...activeBatchEntry(),background:activeBackground}];
  if(!entries.length) throw new Error('请先导入文案并配对背景。');
  if(!batchMode&&(!ready||pendingBackground)) throw new Error('请先选择背景，等视频加载后再导出。');
  if(!batchMode&&activeBatchEntry()?.background&&activeBatchEntry().background!==activeBackground) {
    throw new Error('当前文案还没有加载好配对的背景。');
  }
  const missing=entries.flatMap((entry,index)=>describeBackground(entry.background)?[]:[index+1]);
  if(missing.length) throw new Error('第 '+missing.slice(0,6).join('、')+(missing.length>6?' 等':'')+' 条缺少背景，请先配对或重新导入对应文件。');
  const clips=entries.map((entry,index)=>{
    const key=entry.background;
    const name=describeBackground(key);
    let background;
    if(driveBackgrounds.has(key)) background={kind:'builtin',key};
    else if(driveImports.has(key)) {
      const {id,resourceKey}=driveImports.get(key);
      background={kind:'drive',id,resourceKey};
    } else {
      let upload=uploadedVideos.get(key);
      if(!upload) {
        upload='video-'+index;
        files.set(upload,localBackgrounds.get(key));
        uploadedVideos.set(key,upload);
      }
      background={kind:'upload',upload};
    }
    return {title:entry.title,body:entry.body,textOverrides:entry.textOverrides,wordColors:entry.wordColors,background,name};
  });
  await sceneRestore;
  const decorations=[...new Set(state.decorations.map(item=>item.id))].flatMap(id=>{
    const asset=studioSceneAssets.get(id);
    if(!asset) throw new Error('有自定义装饰无法读取，请重新导入或移除。');
    return asset.group==='custom'?[asset]:[];
  });
  let music=null;
  if(backgroundMusic) {
    const audio=await fetch(backgroundMusic.src);
    if(!audio.ok) throw new Error('无法读取本地背景音乐。');
    music=await audio.blob();
  }
  return cloudProjectBundle(state,clips,batchMode,files,decorations,music);
}

function cloudProjectBundle(projectState,clips,batchMode,files,decorations,music) {
  const art=decorations.map((asset,index)=>{
    const upload='art-'+index;
    files.set(upload,asset.blob);
    return {id:asset.id,upload,motion:Boolean(asset.motion)};
  });
  if(music) files.set('music',music);
  const {batch,copy,...settings}=projectState;
  const snapshot={...settings,copy:{title:clips[0].title,body:clips[0].body}};
  const assets=Object.fromEntries([...files].map(([key,file])=>[key,{size:file.size,mime:file.type||'application/octet-stream'}]));
  return {files,project:{state:snapshot,assets,art,clips,batch:batchMode,music:files.has('music')?'music':null}};
}

async function cloudExportRequest(path,options={}) {
  const response=await fetch(path,{cache:'no-store',...options});
  const result=await response.json().catch(()=>null);
  if(!response.ok||!result) throw new Error(result?.error||'本地导出服务没有响应，请刷新后再试。');
  return result;
}

function cloudPollDelay(signal) {
  return new Promise((resolve,reject)=>{
    const finish=()=>{
      signal.removeEventListener('abort',abort);
      resolve();
    };
    const abort=()=>{
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer=setTimeout(finish,1600);
    if(signal.aborted) abort();
    else signal.addEventListener('abort',abort,{once:true});
  });
}

async function runCloudRenderJob(bundle,signal,onStatus) {
  let base='';
  try {
    const {id}=await cloudExportRequest('/api/render-jobs',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(bundle.project),signal
    });
    base='/api/render-jobs/'+id;
    let sent=0;
    for(const [key,file] of bundle.files) {
      onStatus('正在准备本地素材 '+(++sent)+' / '+bundle.files.size+'…');
      await cloudExportRequest(base+'/assets/'+key,{method:'PUT',body:file,signal});
    }
    await cloudExportRequest(base+'/start',{method:'POST',signal});
    for(;;) {
      const job=await cloudExportRequest(base,{signal});
      if(job.status==='done') return base;
      if(job.status==='failed'||job.status==='cancelled') throw new Error(job.error||'导出中断，请重试。');
      if(job.index!==undefined) {
        const phase=job.stage==='preparing'?'读取 Drive 素材':job.stage==='encoding'?'编码 MP4':'渲染画面';
        onStatus('第 '+(job.index+1)+' / '+job.total+' 条 · '+phase+'…',
          (job.index+(job.stage==='encoding'?.8:0))/job.total);
      } else onStatus('等待渲染…');
      await cloudPollDelay(signal);
    }
  } catch(error) {
    if(base) cloudExportRequest(base+'/cancel',{method:'POST'}).catch(()=>{});
    throw error;
  }
}

async function startCloudExport() {
  if(exporting) return;
  const settings=$('#cloud-export-dialog');
  const batchMode=$('#cloud-export-scope').value==='batch';
  const button=$('#confirm-cloud-export');
  const errorLabel=$('#cloud-export-error');
  button.disabled=true;
  errorLabel.hidden=true;
  let bundle;
  try {bundle=await makeCloudProject(batchMode);}
  catch(error) {
    errorLabel.textContent=error.message;
    errorLabel.hidden=false;
    return;
  } finally {button.disabled=false;}
  if(!settings.open) return;
  settings.close();
  hideExportResult();
  const dialog=$('#export-dialog');
  const progress=dialog.querySelector('progress');
  const cancel=$('#cancel-export');
  const status=$('#export-status');
  const controller=new AbortController();
  const {signal}=controller;
  const stop=()=>controller.abort(new Error('已取消本地导出。'));
  let result,failure;
  cancel.addEventListener('click',stop);
  dialog.oncancel=event=>{event.preventDefault();stop();};
  $('#export-heading').textContent=batchMode?'正在本地导出整批成片':'正在本地导出视频';
  status.textContent='正在准备制作配置…';
  progress.value=0;
  exporting=true;
  media.pause();
  syncBackgroundMusic();
  updatePlayer();
  dialog.showModal();
  try {
    const base=await runCloudRenderJob(bundle,signal,(text,fraction=0)=>{
      status.textContent=text;
      progress.value=fraction;
    });
    result={url:base+'/download',name:batchMode?'祷文成片.zip':'祷文影像.mp4'};
  } catch(error) {
    failure=signal.aborted?'已取消本地导出。':error.message;
  } finally {
    exporting=false;
    cancel.removeEventListener('click',stop);
    dialog.close();
    syncBackgroundMusic();
    updateFit();
    if(state.decorations.some(item=>item.animated)&&!animation) animate();
  }
  if(result) showExportResult('本地已生成'+(batchMode?'整批 ZIP':' MP4')+'。如果没有自动下载，请点下面的下载按钮。',result);
  else if(failure) showExportResult(failure);
}

function initCloudExport() {
  $('#open-cloud-export').onclick=()=>openCloudExport(state.batch?.entries.length>1?'batch':'single');
  $('#cancel-cloud-export').onclick=()=>$('#cloud-export-dialog').close();
  $('#confirm-cloud-export').onclick=()=>startCloudExport();
}
