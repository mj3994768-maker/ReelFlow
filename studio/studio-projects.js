'use strict';

const activeProjectKey='prayer-studio-active-set';
const suppressedProjectBackgroundKey='prayer-studio-cleared-preset-background';
const projectStore='presets';
const projectDraftId='before-switch';
const projectRecoveryId='active-after-delete';
let projectDatabase;
let editingProjectId='';
try {editingProjectId=localStorage.getItem(activeProjectKey)||'';} catch {}

function setEditingProject(id) {
  editingProjectId=id;
  try {
    localStorage.setItem(activeProjectKey,id);
    localStorage.removeItem(suppressedProjectBackgroundKey);
  } catch {}
}

function projectStorage() {
  projectDatabase??=new Promise((resolve,reject)=>{
    const open=indexedDB.open('prayer-studio-projects',1);
    open.onupgradeneeded=()=>open.result.createObjectStore(projectStore,{keyPath:'id'});
    open.onsuccess=()=>resolve(open.result);
    open.onerror=()=>reject(new Error('浏览器中无法保存整套预设。'));
  });
  return projectDatabase;
}
async function projectRecord(operation,value) {
  const db=await projectStorage();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(projectStore,['put','delete'].includes(operation)?'readwrite':'readonly');
    const request=tx.objectStore(projectStore)[operation](value);
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error||new Error('预设库无法读取或写入。'));
  });
}
async function writeProjectRecords(records,{clear=false}={}) {
  const db=await projectStorage();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(projectStore,'readwrite');
    const store=tx.objectStore(projectStore);
    if(clear) store.clear();
    for(const record of records) store.put(record);
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error||new Error('预设库无法写入。'));
  });
}
async function updateProjectRecord(record,expectedUpdate) {
  const db=await projectStorage();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(projectStore,'readwrite');
    const store=tx.objectStore(projectStore);
    const request=store.get(record.id);
    let unchanged=false;
    request.onsuccess=()=>{
      const existing=request.result;
      unchanged=existing?.updated===expectedUpdate;
      if(!unchanged) {
        tx.abort();
        return;
      }
      record.updated=Math.max(record.updated,existing.updated+1);
      store.put(record);
    };
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error||new Error(unchanged?'预设更新失败。':'这套预设已在其他窗口修改或删除，请重新打开「整套预设」后确认。'));
  });
}
async function visibleProjectRecords() {
  return (await projectRecord('getAll'))
    .filter(item=>item.id!==projectRecoveryId)
    .sort((a,b)=>b.updated-a.updated);
}
function projectNotice(message='') {
  const status=$('#project-status');
  status.textContent=message;
  status.hidden=!message;
}
async function snapshotProject(name,id=crypto.randomUUID()) {
  const snapshot=structuredClone(state);
  const local=[...localBackgrounds];
  const drive=new Map(driveImports);
  const keys=new Set([activeBackground,...(snapshot.batch?.entries||[]).map(entry=>entry.background)]);
  if([...keys].some(key=>driveBackgrounds.has(key))) {
    const catalog=await fetch('assets/backgrounds/catalog.json').then(res=>res.ok?res.json():[]).catch(()=>[]);
    for(const item of catalog) if(keys.has(item.key)) drive.set(item.key,item);
  }
  await sceneRestore;
  const art=[...new Set(snapshot.decorations.map(item=>item.id))].flatMap(id=>{
    const item=studioSceneAssets.get(id);
    return item?.group==='custom'&&item.blob?[{id,name:item.name,blob:item.blob,motion:Boolean(item.motion)}]:[];
  });
  const music=backgroundMusic?{
    name:musicName,blob:await fetch(backgroundMusic.src).then(res=>res.blob())
  }:null;
  return {id,name,updated:Date.now(),state:snapshot,local,drive:[...drive.values()],
    latestDriveImport:[...latestDriveImport],background:activeBackground,art,music};
}
function restoreProjectMedia(project,{replace=false,includeBackgrounds=true}={}) {
  if(replace) {
    localBackgrounds.clear();
    driveImports.clear();
    latestDriveImport=project.latestDriveImport;
    musicImportVersion++;
    disposeBackgroundMusic();
    updateMusicControls();
  }
  if(includeBackgrounds) {
    for(const [key,file] of project.local) localBackgrounds.set(key,file);
    for(const asset of project.drive) {
      if(!driveBackgrounds.has(asset.key)) driveImports.set(asset.key,asset);
    }
  }
  const localGroup=$('#local-backgrounds');
  localGroup.replaceChildren(...[...localBackgrounds].map(([key,file])=>new Option(file.name,key)));
  localGroup.hidden=!localBackgrounds.size;
  try {localStorage.setItem('prayer-studio-drive-v1',JSON.stringify({assets:[...driveImports.values()],latest:latestDriveImport}));} catch {}
  renderImportedBackgrounds();
  for(const item of project.art) {
    if(!studioSceneAssets.has(item.id)) {
      studioSceneAssets.set(item.id,{...item,group:'custom'});
      prepareSceneAsset(item.id).then(render).catch(()=>{});
    }
  }
  if(project.music) loadMusic(new File([project.music.blob],project.music.name,{type:project.music.blob.type}));
  rebuildScenePicker();
  renderSceneLibrary(sceneLibraryGroup);
}
async function applyProject(project) {
  const scratch=await snapshotProject('切换前草稿',projectDraftId);
  await projectRecord('put',scratch);
  cancelPendingBackground();
  resetBackgroundPreview();
  state=structuredClone(project.state);
  selectedScene=state.decorations.length-1;
  renderBuiltinBackgrounds();
  restoreProjectMedia(project,{replace:true});
  syncCopy();
  syncPresets();
  refreshBatchPicker();
  syncOverlay();
  syncGuides();
  showTextControls();
  save();
  setEditingProject(project.id);
  if(!loadPairedBackground()&&project.background) selectBackground(project.background);
  scheduleFit();
}
async function restoreActiveProjectAssets() {
  try {
    const id=editingProjectId;
    if(!id) return '';
    const project=await projectRecord('get',id);
    if(!project) return '';
    await sceneRestore;
    const includeBackgrounds=localStorage.getItem(suppressedProjectBackgroundKey)!==id;
    restoreProjectMedia(project,{includeBackgrounds});
    return includeBackgrounds?project.background:'';
  } catch {return '';}
}
async function appendProjectArchive(archive,project,signal,prefix='') {
  const {local,art,music,...metadata}=project;
  const blobs=[];
  const manifest={version:1,kind:'prayer-studio-project',...metadata,
    local:local.map(([key,file],i)=>{
      const asset='video-'+i;
      blobs.push([asset,file]);
      return {key,asset,name:file.name,type:file.type,lastModified:file.lastModified};
    }),
    art:art.map(({blob,...item},i)=>{
      const asset='art-'+i;
      blobs.push([asset,blob]);
      return {...item,asset,type:blob.type};
    }),
    music:music?{name:music.name,type:music.blob.type,asset:'music'}:null
  };
  if(music) blobs.push(['music',music.blob]);
  await archive.add(new Blob([JSON.stringify(manifest)],{type:'application/json'}),prefix+'project.json',signal);
  for(const [name,blob] of blobs) await archive.add(blob,prefix+name,signal);
}
function saveProjectArchive(archive,filename) {
  const href=URL.createObjectURL(archive.finish());
  const link=document.createElement('a');
  link.href=href;
  link.download=filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(href),60000);
}
async function downloadProject(project) {
  const archive=videoArchive();
  await appendProjectArchive(archive,project,new AbortController().signal);
  saveProjectArchive(archive,exportName(project.name)+'-预设.zip');
}
async function downloadProjectLibrary(records) {
  const archive=videoArchive();
  const signal=new AbortController().signal;
  const projects=records.map((_,i)=>'preset-'+(i+1));
  const manifest={kind:'prayer-studio-project-library',version:1,projects};
  await archive.add(new Blob([JSON.stringify(manifest)],{type:'application/json'}),'library.json',signal);
  for(const [index,project] of records.entries()) await appendProjectArchive(archive,project,signal,projects[index]+'/');
  saveProjectArchive(archive,'祷文影像-预设库.zip');
}
function projectManifest(data,key) {
  try {return JSON.parse(new TextDecoder().decode(data[key]));}
  catch {throw new Error('预设 ZIP 的配置不完整或无法读取。');}
}
function parseProjectArchive(data,prefix='',updated=Date.now()) {
  const input=projectManifest(data,prefix+'project.json');
  const settings=input?.state;
  if(input?.kind!=='prayer-studio-project'||input.version!==1||typeof input.name!=='string'||
    !presets[settings?.index]||typeof settings.copy?.title!=='string'||typeof settings.copy?.body!=='string'||
    !Array.isArray(input.local)||!Array.isArray(input.art)||!Array.isArray(input.drive)||
    !Array.isArray(input.latestDriveImport)) throw new Error('这不是有效的整套预设包。');
  const asBlob=(item)=>{
    if(!item||!/^(video-\d+|art-\d+|music)$/.test(item.asset)||!data[prefix+item.asset]) {
      throw new Error('预设包缺少素材。');
    }
    return new Blob([data[prefix+item.asset]],{type:item.type});
  };
  return {...input,id:crypto.randomUUID(),updated,
    local:input.local.map(item=>[item.key,new File([asBlob(item)],item.name,{type:item.type,lastModified:item.lastModified})]),
    art:input.art.map(item=>({id:item.id,name:item.name,blob:asBlob(item),motion:item.motion===true})),
    music:input.music?{name:input.music.name,blob:asBlob(input.music)}:null};
}
async function readProjectArchives(file) {
  let data;
  let total=0;
  const seen=new Set();
  const maxArchiveBytes=0xffffffff;
  if(file.size>maxArchiveBytes) throw new Error('预设 ZIP 超过可导入的大小上限。');
  try {
    data=window.fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{
      filter:entry=>{
        if(!/^(library\.json|(preset-\d+\/)?(project\.json|video-\d+|art-\d+|music))$/.test(entry.name)) return false;
        if(seen.has(entry.name)) throw new RangeError('预设 ZIP 含有重名条目，请重新导出。');
        seen.add(entry.name);
        const limit=entry.name.endsWith('.json')?8*1024*1024:1024*1024*1024;
        if(!Number.isSafeInteger(entry.originalSize)||entry.originalSize<0||entry.originalSize>limit||
          (total+=entry.originalSize)>maxArchiveBytes) {
          throw new RangeError('预设 ZIP 解压后的素材过大。请分批导出再导入。');
        }
        return true;
      }
    });
  } catch(error) {
    if(error instanceof RangeError&&error.message.startsWith('预设 ZIP')) throw error;
    throw new Error('无法打开预设 ZIP，请检查文件是否下载完整。');
  }
  if(!data['library.json']) return [parseProjectArchive(data)];
  const manifest=projectManifest(data,'library.json');
  const projects=manifest?.projects;
  if(manifest?.kind!=='prayer-studio-project-library'||manifest.version!==1||!Array.isArray(projects)||
    !projects.length||new Set(projects).size!==projects.length||projects.some(name=>!/^preset-\d+$/.test(name))) {
    throw new Error('这不是有效的整库预设包。');
  }
  const importedAt=Date.now();
  return projects.map((name,index)=>parseProjectArchive(data,name+'/',importedAt-index));
}
function initProjectPresets() {
  const dialog=$('#projects-dialog');
  const picker=$('#project-picker');
  const cards=$('#project-presets');
  const sidebarStatus=$('#project-list-status');
  const confirmation=$('#project-delete-confirm');
  const clearConfirmation=$('#project-clear-confirm');
  const clearButton=$('#clear-project-library');
  const clearSidebar=$('#clear-project-library-sidebar');
  const exportAll=$('#export-all-projects');
  const deleteButton=$('#delete-project');
  const updateConfirmation=$('#project-update-confirm');
  const selectionActions=[$('#load-project'),$('#download-project'),deleteButton];
  let pendingDelete='';
  let pendingAction;
  let editingProject;
  function sidebarNotice(message='') {
    sidebarStatus.textContent=message;
    sidebarStatus.hidden=!message;
  }
  function notice(message='') {
    const modalErrors=[[confirmation,'#project-delete-error'],[clearConfirmation,'#project-clear-error'],
      [updateConfirmation,'#project-update-error']];
    const modal=modalErrors.find(([item])=>item.open);
    if(modal) {
      const error=$(modal[1]);
      error.textContent=message;
      error.hidden=!message;
    } else if(dialog.open) projectNotice(message);
    else sidebarNotice(message);
  }
  function syncSelection() {
    for(const button of selectionActions) button.disabled=!picker.value;
  }
  async function refreshProjectPicker(preferred=picker.value) {
    const records=await visibleProjectRecords();
    const active=editingProjectId;
    const current=records.find(item=>item.id===active&&item.id!==projectDraftId);
    editingProject=current?{id:current.id,name:current.name,updated:current.updated}:undefined;
    picker.replaceChildren(...records.map(item=>{
      const count=item.state.batch?.entries.length;
      return new Option(item.name+(count?' · '+count+' 条':''),item.id);
    }));
    if(!records.length) picker.add(new Option('还没有整套预设',''));
    if(records.some(item=>item.id===preferred)) picker.value=preferred;
    syncSelection();
    exportAll.disabled=clearButton.disabled=clearSidebar.disabled=!records.length;
    cards.replaceChildren(...records.map(item=>{
      const card=document.createElement('div');
      card.className='project-preset-card';
      const button=document.createElement('button');
      button.type='button';
      button.className='preset';
      button.title=item.name;
      setPressed(button,item.id===active);
      button.innerHTML='<span class="thumb" aria-hidden="true"><b>Aa</b><i></i><i></i></span><span class="preset-text"><strong></strong><small></small></span><span class="preset-check">'+icon('check')+'</span>';
      const {state:settings}=item;
      const title=settings.batch?.entries?.[settings.batch.active]?.textOverrides?.title;
      const style={...settings.title,...title};
      const thumb=button.querySelector('.thumb');
      if(style.font) thumb.style.setProperty('--thumb-font','"'+style.font+'", sans-serif');
      if(style.color) thumb.style.setProperty('--thumb-fg',style.color);
      if(style.mask!=='none'&&style.maskColor) thumb.style.setProperty('--thumb-bg',style.maskColor);
      button.querySelector('strong').textContent=item.name;
      const count=settings.batch?.entries.length;
      button.querySelector('small').textContent=count?count+' 条文案':settings.copy.title||'单条文案';
      button.onclick=()=>loadProject(item.id);
      const download=document.createElement('button');
      download.type='button';
      download.className='secondary';
      download.textContent='导出';
      download.setAttribute('aria-label','导出「'+item.name+'」');
      download.onclick=()=>exportProject(item.id);
      const remove=document.createElement('button');
      remove.type='button';
      remove.className='secondary remove-project-card';
      remove.textContent='删除';
      remove.setAttribute('aria-label','删除「'+item.name+'」');
      remove.onclick=()=>requestDelete(item.id,item.name);
      const actions=document.createElement('div');
      actions.className='project-card-actions';
      actions.append(download);
      if(item.id===editingProject?.id) {
        const update=document.createElement('button');
        update.type='button';
        update.id='update-project';
        update.className='secondary';
        update.textContent='更新';
        update.setAttribute('aria-label','更新当前预设「'+item.name+'」');
        update.onclick=openUpdate;
        actions.append(update);
      }
      actions.append(remove);
      card.append(button,actions);
      return card;
    }));
    sidebarNotice(records.length?'':'还没有整套预设。可导入 ZIP，或在「管理整套预设」中保存。');
  }
  function run(action,{enqueue=false}={}) {
    if(pendingAction&&!enqueue) return;
    const next=(pendingAction||Promise.resolve()).then(async()=>{
      projectNotice();
      try {await action();}
      catch(error) {notice(error.message||'未能完成预设操作。');}
    });
    pendingAction=next;
    return next.finally(()=>{if(pendingAction===next) pendingAction=null;});
  }
  function openProjects(focusName=false) {
    dialog.showModal();
    if(focusName) $('#project-name').focus();
    run(()=>refreshProjectPicker());
  }
  function loadProject(id) {
    run(async()=>{
      const project=await projectRecord('get',id);
      if(!project) throw new Error('找不到所选预设。');
      await applyProject(project);
      await refreshProjectPicker(project.id);
      if(dialog.open) dialog.close();
      sidebarNotice('已载入「'+project.name+'」。');
    });
  }
  function exportProject(id) {
    run(async()=>{
      const project=await projectRecord('get',id);
      if(!project) throw new Error('找不到所选预设。');
      notice('正在打包「'+project.name+'」…');
      await downloadProject(project);
      notice('已生成「'+project.name+'」的预设 ZIP。');
    });
  }
  $('#open-projects').onclick=$('#manage-projects').onclick=()=>openProjects();
  $('#save-project-as-sidebar').onclick=()=>openProjects(true);
  $('#preset-projects').addEventListener('click',()=>run(()=>refreshProjectPicker()));
  picker.onchange=syncSelection;
  $('#close-projects').onclick=()=>dialog.close();
  $('#save-project-form').onsubmit=event=>{
    event.preventDefault();
    const name=$('#project-name').value.trim();
    if(!name) return;
    run(async()=>{
      const project=await snapshotProject(name);
      await projectRecord('put',project);
      setEditingProject(project.id);
      await refreshProjectPicker(project.id);
      $('#project-name').value='';
      projectNotice('整套预设已保存。');
    });
  };
  function openUpdate() {
    if(pendingAction||!editingProject) return;
    $('#project-update-name').textContent='用当前文案、样式和素材更新「'+editingProject.name+'」？';
    $('#project-update-error').hidden=true;
    updateConfirmation.showModal();
  }
  $('#cancel-update-project').onclick=()=>updateConfirmation.close();
  $('#confirm-update-project').onclick=()=>run(async()=>{
    if(!updateConfirmation.open||!editingProject) return;
    const {id,name,updated}=editingProject;
    const snapshot=await snapshotProject(name,id);
    await updateProjectRecord(snapshot,updated);
    setEditingProject(id);
    await refreshProjectPicker(id);
    updateConfirmation.close();
    $('#update-project')?.focus();
    notice('已更新「'+name+'」。');
  });
  $('#load-project').onclick=()=>loadProject(picker.value);
  function requestDelete(id,name) {
    if(pendingAction||!id) return;
    pendingDelete=id;
    $('#project-delete-name').textContent='删除「'+name+'」？当前编辑中的内容会保留。';
    $('#project-delete-error').hidden=true;
    confirmation.showModal();
  }
  deleteButton.onclick=()=>requestDelete(picker.value,picker.selectedOptions[0]?.textContent);
  $('#cancel-delete-project').onclick=()=>confirmation.close();
  confirmation.addEventListener('close',()=>{pendingDelete='';});
  $('#confirm-delete-project').onclick=()=>run(async()=>{
    const id=pendingDelete;
    if(!id) return;
    if(editingProjectId===id) {
      const current=await snapshotProject('当前编辑',projectRecoveryId);
      await projectRecord('put',current);
      setEditingProject(projectRecoveryId);
    }
    await projectRecord('delete',id);
    await refreshProjectPicker();
    confirmation.close();
    if(dialog.open) picker.focus();
    else $('#manage-projects').focus();
    notice('所选预设已删除。');
  });
  clearButton.onclick=clearSidebar.onclick=()=>{
    if(pendingAction||clearButton.disabled) return;
    $('#project-clear-error').hidden=true;
    clearConfirmation.showModal();
  };
  $('#cancel-clear-project-library').onclick=()=>clearConfirmation.close();
  $('#confirm-clear-project-library').onclick=()=>run(async()=>{
    if(!clearConfirmation.open) return;
    const current=await snapshotProject('当前编辑',projectRecoveryId);
    await writeProjectRecords([current],{clear:true});
    setEditingProject(projectRecoveryId);
    await refreshProjectPicker();
    clearConfirmation.close();
    if(dialog.open) picker.focus();
    else $('#manage-projects').focus();
    notice('已清空预设库，当前编辑内容已保留。');
  });
  exportAll.onclick=()=>run(async()=>{
    const records=await visibleProjectRecords();
    if(!records.length) throw new Error('还没有可导出的整套预设。');
    notice('正在打包 '+records.length+' 套预设…');
    await downloadProjectLibrary(records);
    notice('已生成整库 ZIP，共 '+records.length+' 套预设。');
  });
  $('#download-project').onclick=()=>exportProject(picker.value);
  const importZip=event=>{
    const file=event.target.files[0];
    event.target.value='';
    if(file) run(async()=>{
      notice('正在读取预设 ZIP…');
      const projects=await readProjectArchives(file);
      await writeProjectRecords(projects);
      await refreshProjectPicker(projects[0].id);
      notice(projects.length===1?'已加入预设库。选择这套即可载入。':'已导入 '+projects.length+' 套预设。');
    },{enqueue:true});
  };
  $('#import-project').onchange=$('#import-project-sidebar').onchange=importZip;
}
