'use strict';

const studioSceneAssets=new Map([
  ['prayer-emoji','合掌表情 🙏','faith'],
  ['cross','金色十字架','faith'], ['candle','祷告烛光','faith'],
  ['bible','翻开的圣经','faith'], ['dove','和平鸽','faith'],
  ['beads','木雕念珠','faith'], ['lantern','复古灯笼','faith'],
  ['hands','合掌祷告','faith'], ['heart','彩窗爱心','faith'],
  ['star','伯利恒之星','christmas'], ['bells','圣诞铃铛','christmas'],
  ['wreath','冬青花环','christmas'], ['snow','冰晶雪花','christmas'],
  ['bauble','红玻璃挂球','christmas'], ['gift','缎带礼物','christmas'],
  ['tree','雪松小树','christmas'], ['holly','松果冬青','christmas'],
  ['wire-wreath','金丝蝴蝶结花环','filigree'], ['wire-tree','金线圣诞树','filigree'],
  ['wire-bells','点灯双铃','filigree'], ['wire-star','微光圣诞星','filigree'],
  ['wire-bauble','镂空金丝挂球','filigree'], ['wire-snow','金线雪花','filigree']
].map(([id,name,group])=>[id,{id,name,group,url:'assets/decorations/'+id+'.webp'}]));

const sceneDatabase='prayer-studio-elements';
const sceneStore='elements';
let sceneDBPromise;

function openSceneStorage() {
  if(!sceneDBPromise) sceneDBPromise=new Promise((resolve,reject)=>{
    const request=indexedDB.open(sceneDatabase,1);
    request.onupgradeneeded=()=>request.result.createObjectStore(sceneStore,{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('元素库暂时无法访问'));
  });
  return sceneDBPromise;
}

async function restoreSceneLibrary() {
  const database=await openSceneStorage();
  const records=await new Promise((resolve,reject)=>{
    const tx=database.transaction(sceneStore,'readonly');
    const request=tx.objectStore(sceneStore).getAll();
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  records.sort((a,b)=>a.created-b.created);
  for(const record of records) studioSceneAssets.set(record.id,{...record,group:'custom'});
}

async function storeSceneAsset(record) {
  const database=await openSceneStorage();
  await new Promise((resolve,reject)=>{
    const tx=database.transaction(sceneStore,'readwrite');
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error);
    tx.objectStore(sceneStore).put(record);
  });
}

function prepareSceneAsset(id) {
  const asset=studioSceneAssets.get(id);
  if(!asset) return Promise.reject(new Error('找不到装饰素材'));
  if(asset.bitmap) return Promise.resolve(asset.bitmap);
  if(!asset.pending) {
    asset.pending=asset.motion ? decodeSceneMotion(asset.blob).then(animation=>{
      asset.animation=animation;
      return animation.frames[0].bitmap;
    }) : asset.blob ? createImageBitmap(asset.blob) : new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>resolve(img);
      img.onerror=()=>reject(new Error('无法加载 '+asset.name));
      img.src=asset.url;
    });
    asset.pending=asset.pending.then(bitmap=>{
      asset.bitmap=bitmap;
      return bitmap;
    }).finally(()=>{asset.pending=null;});
  }
  return asset.pending;
}

async function decodeSceneMotion(blob,allowStatic=false) {
  if(!window.ImageDecoder||!await ImageDecoder.isTypeSupported(blob.type)) {
    if(allowStatic&&blob.type!=='image/gif') return null;
    throw new Error('请用新版 Chrome 或 Edge 导入动态素材。');
  }
  const decoder=new ImageDecoder({type:blob.type,data:blob.stream(),preferAnimation:true});
  const frames=[];
  let duration=0;
  try {
    await decoder.completed;
    const count=decoder.tracks.selectedTrack?.frameCount||0;
    if(count===1&&allowStatic&&blob.type!=='image/gif') return null;
    const cap=Math.min(count,240);
    for(let index=0;index<cap&&duration<15;index++) {
      const {image}=await decoder.decode({frameIndex:index});
      try {
        const {displayWidth:w,displayHeight:h}=image;
        const factor=Math.min(1,480/Math.max(w,h),Math.sqrt(36_000_000/(cap*w*h)));
        const bitmap=await createImageBitmap(image,{resizeWidth:Math.max(1,Math.round(w*factor)),
          resizeHeight:Math.max(1,Math.round(h*factor)),resizeQuality:'high'});
        duration+=Math.max(.016,(image.duration||100_000)/1_000_000);
        frames.push({bitmap,end:duration});
      } finally {image.close();}
    }
    if(!frames.length) throw new Error('没有可读取的动画帧。');
    return {frames,duration};
  } catch(error) {
    for(const frame of frames) frame.bitmap.close();
    throw error;
  } finally {decoder.close();}
}

async function importSceneAsset(file) {
  if(file.size>100*1024*1024) throw new Error('单个素材不能超过 100 MB。');
  const header=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const tag=(start,end)=>String.fromCharCode(...header.subarray(start,end));
  const png=header[0]===137&&tag(1,4)==='PNG';
  const jpeg=header[0]===255&&header[1]===216&&header[2]===255;
  const webp=tag(0,4)==='RIFF'&&tag(8,12)==='WEBP';
  const gif=tag(0,3)==='GIF';
  const mov=/\.mov$/i.test(file.name)||file.type==='video/quicktime';
  if(!png&&!jpeg&&!webp&&!gif&&!mov) throw new Error('格式不支持。');
  let blob,animation,bitmap;
  if(mov) {
    const response=await fetch('/api/decoration-motion',{method:'POST',
      headers:{'Content-Type':'application/octet-stream'},body:file,signal:AbortSignal.timeout(150000)});
    if(!response.ok||!response.headers.get('Content-Type')?.startsWith('image/png')) {
      const error=await response.json().catch(()=>null);
      throw new Error(error?.error||'MOV 转换服务没有响应。');
    }
    blob=await response.blob();
    animation=await decodeSceneMotion(blob);
  } else if(png||webp||gif) {
    blob=file.slice(0,file.size,png?'image/png':webp?'image/webp':'image/gif');
    animation=await decodeSceneMotion(blob,true);
  }
  if(animation) {
    bitmap=animation.frames[0].bitmap;
  } else {
    const input=await createImageBitmap(file);
    try {
      const scale=Math.min(1,960/Math.max(input.width,input.height));
      bitmap=await createImageBitmap(input,{resizeWidth:Math.max(1,Math.round(input.width*scale)),
        resizeHeight:Math.max(1,Math.round(input.height*scale)),resizeQuality:'high'});
      const image=document.createElement('canvas');
      image.width=bitmap.width;
      image.height=bitmap.height;
      image.getContext('2d').drawImage(bitmap,0,0);
      blob=await new Promise((resolve,reject)=>image.toBlob(
        result=>result ? resolve(result) : reject(new Error('无法读取图片')),'image/png'));
    } finally {input.close();}
  }
  const record={id:'custom-'+crypto.randomUUID(),name:file.name.replace(/\.[^.]+$/,'')||'自定义元素',
    created:Date.now(),blob,motion:Boolean(animation)};
  const asset={...record,group:'custom',bitmap,animation};
  let persisted=true;
  try { await storeSceneAsset(record); } catch { persisted=false; }
  studioSceneAssets.set(asset.id,asset);
  return {asset,persisted};
}
