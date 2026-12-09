'use strict';

let sceneLightHalo;

function makeSceneLightHalo() {
  const canvas=document.createElement('canvas');
  canvas.width=48;
  canvas.height=48;
  const painter=canvas.getContext('2d');
  const glow=painter.createRadialGradient(24,24,0,24,24,24);
  glow.addColorStop(0,'#ffffed');
  glow.addColorStop(.17,'rgba(255,239,174,.96)');
  glow.addColorStop(.4,'rgba(255,212,105,.39)');
  glow.addColorStop(1,'rgba(255,183,78,0)');
  painter.fillStyle=glow;
  painter.fillRect(0,0,48,48);
  return canvas;
}

function findFiligreeLights(image) {
  const sample=document.createElement('canvas');
  const ratio=96/Math.max(image.width,image.height);
  const width=sample.width=Math.round(image.width*ratio);
  const height=sample.height=Math.round(image.height*ratio);
  const painter=sample.getContext('2d',{willReadFrequently:true});
  painter.drawImage(image,0,0,width,height);
  const pixels=painter.getImageData(0,0,width,height).data;
  const candidates=[];
  for(let y=1;y<height-1;y++) {
    for(let x=1;x<width-1;x++) {
      const offset=(y*width+x)*4;
      const [r,g,b,a]=pixels.subarray(offset,offset+4);
      if(a<135||r<165||g<120||b>r+6) continue;
      const seed=Math.sin(x*78.21+y*37.37)*14347.65;
      const noise=seed-Math.floor(seed);
      candidates.push({x,y,noise,priority:r*.32+g*.32+a*.1+noise*90});
    }
  }
  candidates.sort((a,b)=>b.priority-a.priority);
  const lights=[];
  for(const point of candidates) {
    if(lights.some(other=>(point.x-other.x)**2+(point.y-other.y)**2<82)) continue;
    lights.push(point);
    if(lights.length===25) break;
  }
  return lights.map(({x,y,noise})=>({x:x/width-.5,y:y/height-.5,phase:noise*6.283}));
}

function drawFiligreeLights(ctx,asset,width,height,time) {
  asset.lights??=findFiligreeLights(asset.bitmap);
  sceneLightHalo??=makeSceneLightHalo();
  ctx.globalCompositeOperation='screen';
  for(const [index,light] of asset.lights.entries()) {
    const phase=time*(1.45+index%5*.16)+light.phase;
    const pulse=Math.pow((1+Math.sin(phase))/2,3);
    const diameter=Math.max(width,height)*(.022+pulse*.021);
    const x=light.x*width;
    const y=light.y*height;
    ctx.globalAlpha=.18+pulse*.72;
    ctx.drawImage(sceneLightHalo,x-diameter/2,y-diameter/2,diameter,diameter);
  }
}

function paintSceneElement(ctx,id,x,y,size,time=0,animated=false,opacity=1,loop=true,motionTime=time) {
  const asset=studioSceneAssets.get(id);
  const animation=animated&&asset?.animation;
  const progress=animation?(loop?motionTime%animation.duration:Math.min(motionTime,animation.duration)):0;
  const image=animation?.frames?.find(frame=>frame.end>progress)?.bitmap||
    animation?.frames?.at(-1)?.bitmap||asset?.bitmap;
  if(!image) return;
  const filigree=asset.group==='filigree';
  const floating=animated&&!filigree&&!asset.motion;
  const pulse=floating ? Math.sin(time*2.2) : 0;
  const sway=floating ? Math.cos(time*1.45) : 0;
  const scale=size/Math.max(image.width,image.height)*(1+pulse*.025);
  const width=image.width*scale;
  const height=image.height*scale;
  ctx.save();
  ctx.globalAlpha*=opacity;
  ctx.translate(x,y+pulse*size*.032);
  ctx.rotate(sway*.035);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,-width/2,-height/2,width,height);
  if(filigree&&animated) drawFiligreeLights(ctx,asset,width,height,time);
  ctx.restore();
}
