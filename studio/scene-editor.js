'use strict';

let selectedScene=-1;
let sceneDrag=null;
let sceneLibraryGroup='faith';
let sceneRestore;
const sceneSlots=[[.14,.035],[.86,.035],[.14,.94],[.86,.94],[.5,.035],[.5,.94]];
const sceneClamp=(number)=>Math.min(1,Math.max(0,number));

function isCustomElement(item) {
  return studioSceneAssets.get(item.id)?.group==='custom';
}

function sceneRect(item) {
  const size=canvas.width*item.size/100;
  if(item.freePlacement) return {size,x:item.x*canvas.width,y:item.y*canvas.height};
  const inset=size*.58+8;
  return {size,inset,x:inset+item.x*(canvas.width-2*inset),y:inset+item.y*(canvas.height-2*inset)};
}

function freeScenePlacement(item) {
  if(item.freePlacement||!isCustomElement(item)) return;
  const {x,y}=sceneRect(item);
  item.x=x/canvas.width;
  item.y=y/canvas.height;
  item.freePlacement=true;
}

function renderSceneElements(time) {
  for(const item of state.decorations) {
    const {x,y,size}=sceneRect(item);
    paintSceneElement(ctx,item.id,x,y,size,time,item.animated,(item.opacity??100)/100,item.loop!==false,
      ready?media.currentTime:time);
  }
}

function renderSceneLibrary(group) {
  sceneLibraryGroup=group;
  const library=$('#scene-library');
  library.replaceChildren();
  const assets=[...studioSceneAssets.values()].filter(item=>item.group===group);
  $('#scene-library-empty').hidden=assets.length>0;
  for(const asset of assets) {
    const button=document.createElement('button');
    const thumbnail=document.createElement('canvas');
    const label=document.createElement('span');
    button.type='button';
    button.className='scene-asset';
    button.dataset.sceneAsset=asset.id;
    button.setAttribute('aria-label','添加'+asset.name);
    button.title=asset.name;
    thumbnail.width=120;
    thumbnail.height=120;
    thumbnail.setAttribute('aria-hidden','true');
    button.disabled=true;
    label.textContent=asset.name;
    button.append(thumbnail,label);
    button.onclick=()=>addSceneElement(asset.id);
    library.append(button);
    prepareSceneAsset(asset.id).then(()=>{
      paintSceneElement(thumbnail.getContext('2d'),asset.id,60,60,112);
      button.disabled=false;
    }).catch(()=>{button.title=asset.name+'（图片无法加载）';});
  }
}

function selectSceneGroup(group) {
  document.querySelectorAll('[data-scene-group]').forEach(button=>setPressed(button,button.dataset.sceneGroup===group));
  renderSceneLibrary(group);
}

function rebuildScenePicker() {
  const select=$('#scene-current');
  const handles=$('#scene-handles');
  select.replaceChildren();
  handles.replaceChildren();
  state.decorations.forEach((item,index)=>{
    const name=studioSceneAssets.get(item.id)?.name||'找不到原图';
    select.add(new Option((index+1)+'. '+name,index));
    const button=document.createElement('button');
    button.type='button';
    button.className='scene-handle';
    button.dataset.sceneIndex=index;
    button.setAttribute('aria-label','选中并移动'+name);
    button.onclick=()=>selectSceneElement(index);
    handles.append(button);
  });
  selectSceneElement(selectedScene);
}

function selectSceneElement(index) {
  selectedScene=index;
  $('#scene-current').value=index;
  $('#scene-controls').hidden=index<0;
  syncSceneInputs();
  syncSceneHandles();
}

function syncSceneInputs() {
  const item=state.decorations[selectedScene];
  if(!item) return;
  const custom=isCustomElement(item);
  const {x,y}=sceneRect(item);
  const displayX=Math.round((custom?x/canvas.width:item.x)*100);
  const displayY=Math.round((custom?y/canvas.height:item.y)*100);
  const sizeSlider=$('#scene-size');
  sizeSlider.min=custom?1:4;
  sizeSlider.max=custom?400:36;
  $('#scene-size-exact-row').hidden=!custom;
  $('#scene-size-exact').value=item.size;
  for(const [key,value] of [['size',item.size],['x',displayX],['y',displayY]]) {
    const input=$('#scene-'+key);
    if(key!=='size') {
      input.min=custom?Math.min(-100,value):0;
      input.max=custom?Math.max(200,value):100;
    }
    input.value=value;
    $('#scene-'+key+'-value').textContent=value+'%';
  }
  $('#scene-animate').checked=item.animated;
  $('#scene-opacity').value=item.opacity??100;
  $('#scene-opacity-value').textContent=$('#scene-opacity').value+'%';
  $('#scene-loop-row').hidden=!studioSceneAssets.get(item.id)?.motion;
  $('#scene-loop').checked=item.loop!==false;
}

function syncSceneHandles() {
  const handles=$('#scene-handles');
  handles.hidden=$('#panel-scene').hidden||!state.decorations.length;
  if(handles.hidden) return;
  for(const button of handles.children) {
    const index=Number(button.dataset.sceneIndex);
    const item=state.decorations[index];
    const {x,y,size}=sceneRect(item);
    const oversized=item.freePlacement&&size>canvas.width;
    const grabSize=oversized?canvas.width*.22:size;
    const centerX=oversized?Math.min(canvas.width-grabSize/2,Math.max(grabSize/2,x)):x;
    const centerY=oversized?Math.min(canvas.height-grabSize/2,Math.max(grabSize/2,y)):y;
    button.classList.toggle('oversized',oversized);
    button.style.left=centerX/canvas.width*100+'%';
    button.style.top=centerY/canvas.height*100+'%';
    button.style.width=grabSize/canvas.width*100+'%';
    button.style.height=grabSize/canvas.height*100+'%';
    button.setAttribute('aria-pressed',index===selectedScene);
  }
}

function addSceneElement(id) {
  const asset=studioSceneAssets.get(id);
  const filigree=asset.group==='filigree';
  const slots=filigree ? [[.5,.007],...sceneSlots] : sceneSlots;
  const freeSlot=slots.find(([sx,sy])=>!state.decorations.some(item=>Math.abs(item.x-sx)<.07&&Math.abs(item.y-sy)<.05));
  const [x,y]=freeSlot||sceneSlots[state.decorations.length%sceneSlots.length];
  const animated=Boolean(asset.motion)||((filigree||['candle','star','bells','snow'].includes(id))&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const item={id,x,y,size:filigree?19:15,animated};
  freeScenePlacement(item);
  state.decorations=[...state.decorations,item];
  selectedScene=state.decorations.length-1;
  rebuildScenePicker();
  save();
  redrawSceneEditor();
}

function redrawSceneEditor() {
  render();
  if(!animation&&state.decorations.some(item=>item.animated)) animation=requestAnimationFrame(animate);
}

function initSceneEditor() {
  state.decorations=Array.isArray(state.decorations)
    ? state.decorations.filter(item=>item&&typeof item.id==='string') : [];
  selectedScene=state.decorations.length-1;
  document.querySelectorAll('[data-scene-group]').forEach(button=>{
    button.onclick=()=>selectSceneGroup(button.dataset.sceneGroup);
  });
  renderSceneLibrary('faith');
  rebuildScenePicker();
  initSceneImport();
  sceneRestore=restoreSceneLibrary().catch(()=>{}).then(()=>{
    rebuildScenePicker();
    if(sceneLibraryGroup==='custom') renderSceneLibrary('custom');
    return Promise.allSettled(state.decorations.map(item=>prepareSceneAsset(item.id)));
  }).then(redrawSceneEditor);
  $('#scene-current').onchange=(event)=>selectSceneElement(Number(event.target.value));
  $('#scene-remove').onclick=()=>{
    state.decorations=state.decorations.filter((_,index)=>index!==selectedScene);
    selectedScene=Math.min(selectedScene,state.decorations.length-1);
    rebuildScenePicker();
    if(selectedScene<0) $('#scene-library button')?.focus();
    else $('#scene-current').focus();
    save();
    redrawSceneEditor();
  };
  for(const key of ['size','x','y','animate','opacity','loop']) {
    $('#scene-'+key).oninput=(event)=>{
      const item=state.decorations[selectedScene];
      const input=event.target;
      if(key==='animate') item.animated=input.checked;
      else if(key==='loop') item.loop=input.checked;
      else {
        if(['size','x','y'].includes(key)) freeScenePlacement(item);
        item[key]=Number(input.value)/(['x','y'].includes(key)?100:1);
      }
      syncSceneInputs();
      syncSceneHandles();
      save();
      redrawSceneEditor();
    };
  }
  const exactSize=$('#scene-size-exact');
  exactSize.onchange=()=>{
    const item=state.decorations[selectedScene];
    if(!item||!isCustomElement(item)) return;
    const size=exactSize.valueAsNumber;
    if(size>=.1&&Number.isFinite(size*canvas.width)) {
      freeScenePlacement(item);
      item.size=size;
      save();
      syncSceneHandles();
      redrawSceneEditor();
    }
    syncSceneInputs();
  };
  exactSize.onkeydown=event=>{
    if(event.key!=='Enter') return;
    event.preventDefault();
    exactSize.blur();
  };
  const handles=$('#scene-handles');
  handles.onpointerdown=(event)=>{
    const button=event.target.closest('.scene-handle');
    if(!button||!event.isPrimary||event.button!==0) return;
    const index=Number(button.dataset.sceneIndex);
    const {x,y}=sceneRect(state.decorations[index]);
    const bounds=canvas.getBoundingClientRect();
    sceneDrag={button,index,pointer:event.pointerId,bounds,
      offsetX:(event.clientX-bounds.left)*canvas.width/bounds.width-x,
      offsetY:(event.clientY-bounds.top)*canvas.height/bounds.height-y};
    selectSceneElement(index);
    button.classList.add('dragging');
    button.setPointerCapture(event.pointerId);
  };
  handles.onpointermove=(event)=>{
    if(sceneDrag?.pointer!==event.pointerId) return;
    const {index,bounds,offsetX,offsetY}=sceneDrag;
    const item=state.decorations[index];
    freeScenePlacement(item);
    const {inset}=sceneRect(item);
    const x=(event.clientX-bounds.left)*canvas.width/bounds.width-offsetX;
    const y=(event.clientY-bounds.top)*canvas.height/bounds.height-offsetY;
    item.x=item.freePlacement?x/canvas.width:sceneClamp((x-inset)/(canvas.width-2*inset));
    item.y=item.freePlacement?y/canvas.height:sceneClamp((y-inset)/(canvas.height-2*inset));
    syncSceneInputs();
    syncSceneHandles();
    render();
  };
  handles.onlostpointercapture=(event)=>{
    if(sceneDrag?.pointer!==event.pointerId) return;
    sceneDrag.button.classList.remove('dragging');
    sceneDrag=null;
    save();
  };
  redrawSceneEditor();
}

function initSceneImport() {
  const dialog=$('#scene-import-dialog');
  const drop=$('#scene-import-drop');
  const input=$('#scene-import-files');
  const status=$('#scene-import-status');
  const notice=$('#scene-import-notice');
  let busy=false;
  function report(target,text,error=false) {
    target.textContent=text;
    target.hidden=!text;
    target.classList.toggle('error',error);
  }
  async function importFiles(files) {
    if(busy||!files.length) return;
    busy=true;
    input.disabled=true;
    report(status,'正在导入 '+files.length+' 个素材…');
    let count=0,temporary=0;
    const failed=[];
    await sceneRestore;
    for(const file of files) {
      try {
        const {persisted}=await importSceneAsset(file);
        count++;
        if(!persisted) temporary++;
      } catch(error) {
        failed.push(file.name+'：'+error.message);
      }
    }
    const summary=count ? '已导入 '+count+' 个素材'+(temporary?' · '+temporary+' 个只能在本次页面中使用':'') : '';
    if(count) {
      selectSceneGroup('custom');
      report(notice,summary,temporary>0);
    }
    if(failed.length) {
      report(status,[summary,'无法导入 '+failed.length+' 个素材（'+failed.slice(0,2).join('；')+(failed.length>2?'等':'')+'）'].filter(Boolean).join('。'),true);
    } else if(dialog.open) {
      dialog.close();
      $('#scene-library button')?.focus();
    }
    input.disabled=false;
    busy=false;
  }
  $('#open-scene-import').onclick=()=>{
    if(!busy) report(status,'');
    dialog.showModal();
  };
  $('#close-scene-import').onclick=()=>dialog.close();
  input.onchange=()=>{
    const files=[...input.files];
    input.value='';
    importFiles(files);
  };
  drop.ondragover=(event)=>{event.preventDefault();drop.classList.add('drag');};
  drop.ondragleave=()=>drop.classList.remove('drag');
  drop.ondrop=(event)=>{
    event.preventDefault();
    drop.classList.remove('drag');
    importFiles([...event.dataTransfer.files]);
  };
}
