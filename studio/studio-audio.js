'use strict';

let backgroundMusic=null;
let musicName='';
let musicImportVersion=0;
let videoBuffering=false;
let musicPlayRequest=false;

function showMusicStatus(message='') {
  const status=$('#music-status');
  status.textContent=message;
  status.hidden=!message;
}

function videoAudioVolume() {
  const volume=state.videoVolume;
  return Number.isFinite(volume)?Math.max(0,Math.min(100,Math.round(volume))):100;
}

function originalAudioGain() {
  return state.originalAudio===false?0:videoAudioVolume()/100;
}

function updateMusicControls() {
  $('#music-controls').hidden=!backgroundMusic;
  $('#music-name').textContent=musicName||'导入背景音乐';
  $('#music-meta').textContent=backgroundMusic?formatTime(backgroundMusic.duration)+' · 点击替换':'点击选择或拖入音频';
  $('#music-volume').value=state.musicVolume;
  $('#music-volume-value').textContent=state.musicVolume+'%';
  $('#music-loop').checked=state.musicLoop;
  const videoAudio=$('#video-audio');
  videoAudio.checked=state.originalAudio!==false;
  const volume=videoAudioVolume();
  const slider=$('#video-volume');
  slider.value=volume;
  slider.disabled=!videoAudio.checked;
  $('#video-volume-value').textContent=volume+'%';
}

function syncBackgroundMusic(event) {
  if(event?.type==='waiting') videoBuffering=true;
  if(['playing','canplay','seeked','loadeddata'].includes(event?.type)) videoBuffering=false;
  media.volume=originalAudioGain();
  if(!backgroundMusic) return;
  backgroundMusic.volume=state.musicVolume/100;
  backgroundMusic.muted=media.muted;
  backgroundMusic.loop=state.musicLoop;
  if(exporting||!ready) {
    backgroundMusic.pause();
    return;
  }
  const duration=backgroundMusic.duration;
  const target=state.musicLoop?media.currentTime%duration:Math.min(duration,media.currentTime);
  if(Math.abs(backgroundMusic.currentTime-target)>.24||event?.type==='seeked') backgroundMusic.currentTime=target;
  const canPlay=!media.paused&&!media.ended&&!media.seeking&&!videoBuffering&&(state.musicLoop||target<duration);
  if(!canPlay) {
    backgroundMusic.pause();
  } else if(backgroundMusic.paused&&!musicPlayRequest) {
    musicPlayRequest=true;
    backgroundMusic.play().catch(error=>{
      if(error.name!=='AbortError') showMusicStatus('音乐没能自动播放，请暂停视频后再点播放。');
    }).finally(()=>{musicPlayRequest=false;});
  }
}

function loadMusic(file) {
  if(!file||exporting) return;
  const version=++musicImportVersion;
  const audio=new Audio();
  const url=URL.createObjectURL(file);
  audio.preload='auto';
  let timer;
  showMusicStatus('正在读取音频…');
  function complete(success) {
    clearTimeout(timer);
    audio.onloadedmetadata=audio.onerror=null;
    if(version===musicImportVersion&&success&&Number.isFinite(audio.duration)&&audio.duration>0) {
      disposeBackgroundMusic();
      backgroundMusic=audio;
      musicName=file.name;
      showMusicStatus();
      updateMusicControls();
      syncBackgroundMusic();
      return;
    }
    audio.removeAttribute('src');
    audio.load();
    URL.revokeObjectURL(url);
    if(version===musicImportVersion) showMusicStatus('无法读取这个音频，请尝试 MP3、WAV 或 M4A。');
  }
  audio.onloadedmetadata=()=>complete(true);
  audio.onerror=()=>complete(false);
  timer=setTimeout(()=>complete(false),12000);
  audio.src=url;
}

function disposeBackgroundMusic() {
  if(!backgroundMusic) return;
  const url=backgroundMusic.src;
  backgroundMusic.pause();
  backgroundMusic.removeAttribute('src');
  backgroundMusic.load();
  URL.revokeObjectURL(url);
  backgroundMusic=null;
  musicName='';
}

function initBackgroundMusic() {
  updateMusicControls();
  $('#music-file').onchange=(event)=>{
    loadMusic(event.target.files[0]);
    event.target.value='';
  };
  const drop=$('#music-drop');
  drop.ondragover=(event)=>{event.preventDefault();drop.classList.add('drag');};
  drop.ondragleave=()=>drop.classList.remove('drag');
  drop.ondrop=(event)=>{
    event.preventDefault();
    drop.classList.remove('drag');
    loadMusic(event.dataTransfer.files[0]);
  };
  $('#music-volume').oninput=(event)=>{
    state.musicVolume=Number(event.target.value);
    updateMusicControls();
    syncBackgroundMusic();
    save();
  };
  $('#music-loop').onchange=(event)=>{
    state.musicLoop=event.target.checked;
    syncBackgroundMusic();
    save();
  };
  $('#video-volume').oninput=(event)=>{
    state.videoVolume=Number(event.target.value);
    updateMusicControls();
    syncBackgroundMusic();
    save();
  };
  $('#video-audio').onchange=(event)=>{
    state.originalAudio=event.target.checked;
    updateMusicControls();
    syncBackgroundMusic();
    save();
  };
  $('#remove-music').onclick=()=>{
    musicImportVersion++;
    disposeBackgroundMusic();
    showMusicStatus();
    updateMusicControls();
    syncBackgroundMusic();
  };
}

function exportAudioContext() {
  const Engine=window.AudioContext||window.webkitAudioContext;
  if(!Engine) throw new Error('浏览器无法保留音频，请使用电脑上的 Chrome 或 Edge。');
  const context=new Engine();
  const resumed=context.resume();
  resumed.catch(()=>{});
  return {context,resumed};
}

function createExportMusicMix(context,originalUrl='') {
  const output=context.createMediaStreamDestination();
  const elements=[];
  const connectors=[];
  function connect(source,volume) {
    const gain=context.createGain();
    gain.gain.value=volume;
    source.connect(gain).connect(output);
    connectors.push(source,gain);
  }
  function addAudio(url,volume,loop=false) {
    const audio=new Audio(url);
    audio.preload='auto';
    audio.loop=loop;
    connect(context.createMediaElementSource(audio),volume);
    elements.push(audio);
  }
  const musicOn=backgroundMusic&&state.musicVolume>0;
  const originalGain=originalAudioGain()*(musicOn ? .85 : 1);
  if(originalUrl&&originalGain) addAudio(originalUrl,originalGain);
  if(musicOn) addAudio(backgroundMusic.src,state.musicVolume/100,state.musicLoop);
  return {
    track:output.stream.getAudioTracks()[0],
    connectOriginal(track) {
      if(track&&originalGain) connect(context.createMediaStreamSource(new MediaStream([track])),originalGain);
    },
    start() {
      return Promise.all(elements.map(audio=>audio.play()));
    },
    pause() {elements.forEach(audio=>audio.pause());},
    close() {
      for(const audio of elements) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      connectors.forEach(node=>node.disconnect());
      output.stream.getTracks().forEach(track=>track.stop());
    }
  };
}
