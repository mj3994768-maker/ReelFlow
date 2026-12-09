'use strict';

function groupedExportCsv(rows) {
  const quote=value=>{
    let text=String(value??'');
    if(/^[=+\-@\t\r]/.test(text)) text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  };
  const headers=['文案预设','Drive 素材','Drive 链接','序号','标题','背景视频','成品路径','状态'];
  return new Blob(['\uFEFF',[headers,...rows].map(row=>row.map(quote).join(',')).join('\r\n')],
    {type:'text/csv;charset=utf-8'});
}

function groupedProjectBundle(project,entries,backgrounds) {
  const clips=entries.map((entry,index)=>{
    const {id,resourceKey,name}=backgrounds[index];
    return {title:entry.title,body:entry.body,textOverrides:entry.textOverrides,wordColors:entry.wordColors,
      background:{kind:'drive',id,resourceKey},name};
  });
  return cloudProjectBundle(project.state,clips,true,new Map(),project.art,project.music?.blob);
}

function initGroupExport() {
  const dialog=$('#group-export-dialog');
  const groups=$('#export-groups');
  const planList=$('#group-export-plan');
  const message=$('#group-export-status');
  const check=$('#group-check');
  const submit=$('#group-start');
  const cancel=$('#group-cancel');
  const close=$('#group-close');
  const pickFolder=$('#group-output-folder');
  const useZip=$('#group-output-zip');
  const add=$('#add-export-group');
  let records=[];
  let plan=[];
  let issues=[];
  let controller;
  let folder;
  let busy=false;

  function report(text='',error=false) {
    message.textContent=text;
    message.hidden=!text;
    message.classList.toggle('error',error);
  }
  function setBusy(value,rendering=false) {
    busy=value;
    groups.inert=value;
    planList.inert=value;
    add.disabled=check.disabled=pickFolder.disabled=useZip.disabled=close.disabled=value;
    submit.disabled=value||!plan.length;
    cancel.hidden=!rendering;
    cancel.disabled=!rendering;
  }
  function clearPlan() {
    plan=[];
    issues=[];
    planList.replaceChildren();
    planList.hidden=true;
    submit.disabled=true;
    report();
  }
  function refreshGroups() {
    const blocks=[...groups.children];
    blocks.forEach((block,index)=>{
      block.querySelector('legend').textContent='文案组 '+(index+1);
      block.querySelector('.remove-export-group').hidden=blocks.length===1;
    });
  }
  function refreshSelect(select) {
    const selected=select.value;
    select.replaceChildren(new Option('选择整套预设',''),...records.map(item=>new Option(item.name,item.id)));
    select.value=records.some(item=>item.id===selected)?selected:'';
  }
  function addGroup() {
    const block=$('#export-group-template').content.firstElementChild.cloneNode(true);
    refreshSelect(block.querySelector('select'));
    block.addEventListener('input',clearPlan);
    block.querySelector('button').onclick=()=>{
      block.remove();
      refreshGroups();
      clearPlan();
    };
    groups.append(block);
    refreshGroups();
    return block;
  }

  function showPlan() {
    planList.replaceChildren();
    for(const set of plan) {
      const item=document.createElement('li');
      const details=document.createElement('details');
      const headline=document.createElement('summary');
      const reused=Math.max(0,set.entries.length-set.files.length);
      headline.textContent=set.project.name+' / '+set.name+' · '+set.entries.length+' 条'+(reused?'（循环复用 '+reused+' 条）':'');
      details.append(headline);
      for(const [index,entry] of set.entries.entries()) {
        const label=document.createElement('label');
        const select=document.createElement('select');
        label.textContent=(index+1)+'. '+(entry.title||'无标题');
        select.replaceChildren(...set.files.map((video,i)=>new Option(video.name,i)));
        select.value=index%set.files.length;
        select.onchange=()=>{set.picks[index]=Number(select.value);};
        label.append(select);
        details.append(label);
      }
      item.append(details);
      planList.append(item);
    }
    for(const row of issues) {
      const item=document.createElement('li');
      item.textContent=[row[0],row[1],row[7]].filter(Boolean).join(' · ');
      planList.append(item);
    }
    planList.hidden=!planList.childElementCount;
  }

  async function checkGroups() {
    if(busy) return;
    clearPlan();
    const inputs=[...groups.children].map(block=>({
      id:block.querySelector('select').value,
      links:[...new Set(block.querySelector('textarea').value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean))],
    }));
    if(inputs.some(group=>!group.id||!group.links.length)) {
      report('请为每组选择整套预设，并至少粘贴一个 Drive 文件夹链接。',true);
      return;
    }
    setBusy(true);
    try {
      for(const [groupIndex,input] of inputs.entries()) {
        const project=await projectRecord('get',input.id);
        if(!project) {
          issues.push(['第 '+(groupIndex+1)+' 组','','','','','','','找不到所选预设。']);
          continue;
        }
        const entries=project.state.batch?.entries?.length?project.state.batch.entries:[project.state.copy];
        if(entries.length>100||entries.every(entry=>!entry.title.trim()&&!entry.body.trim())) {
          issues.push([project.name,'','','','','','','预设需包含 1–100 条可导出的文案。']);
          continue;
        }
        for(const [index,url] of input.links.entries()) {
          report('读取第 '+(groupIndex+1)+' 组 · '+(index+1)+' / '+input.links.length+' 个链接…');
          try {
            const {files,name}=await cloudExportRequest('/api/drive-videos?'+new URLSearchParams({url,details:'1'}),
              {signal:AbortSignal.timeout(150000)});
            if(!Array.isArray(files)||!files.length) throw new Error('这个链接里没有可用的视频。');
            const groupDir=String(groupIndex+1).padStart(2,'0')+'-'+exportName(project.name);
            const folderName=name||'Drive 素材 '+(index+1);
            const setDir=String(index+1).padStart(2,'0')+'-'+exportName(folderName);
            plan.push({project,entries,url,files,name:folderName,groupDir,setDir,picks:entries.map((_,i)=>i%files.length)});
          } catch(error) {
            issues.push([project.name,'链接 '+(index+1),url,'','','','','读取失败：'+error.message]);
          }
        }
      }
      showPlan();
      report('已准备 '+plan.length+' 套'+(issues.length?'，'+issues.length+' 项需修正。可先导出配对成功的套组。':'。可展开查看并调整配对。'),
        Boolean(issues.length));
    } catch(error) {
      report(error.message||'无法读取整套预设。',true);
    } finally {setBusy(false);}
  }

  async function runGroups() {
    if(busy||exporting||!plan.length) return;
    controller=new AbortController();
    const {signal}=controller;
    const currentPlan=[...plan];
    const rows=[...issues];
    let completed=0,failed=issues.length;
    const runName='祷文成品-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'-'+crypto.randomUUID().slice(0,6);
    let archive,target;
    setBusy(true,true);
    exporting=true;
    media.pause();
    syncBackgroundMusic();
    updatePlayer();
    try {
      if(folder) target=await folder.getDirectoryHandle(runName,{create:true});
      else archive=videoArchive();
      for(const [index,set] of currentPlan.entries()) {
        if(signal.aborted) {
          rows.push([set.project.name,set.name,set.url,'','','','','未开始，已停止']);
          continue;
        }
        const backgrounds=set.picks.map(pick=>set.files[pick]);
        const prefix='第 '+(index+1)+' / '+currentPlan.length+' 套 · '+set.name+' · ';
        const row=(i,path,status)=>[set.project.name,set.name,set.url,i+1,set.entries[i].title,backgrounds[i].name,path,status];
        let written=0;
        try {
          const base=await runCloudRenderJob(groupedProjectBundle(set.project,set.entries,backgrounds),signal,
            text=>report(prefix+text));
          const {files}=await cloudExportRequest(base+'/files',{signal});
          if(files.length!==set.entries.length) throw new Error('成片数量与配对不一致。');
          const output=target&&await (await target.getDirectoryHandle(set.groupDir,{create:true}))
            .getDirectoryHandle(set.setDir,{create:true});
          for(const [i,file] of files.entries()) {
            report(prefix+'保存第 '+(i+1)+' / '+files.length+' 条…');
            const result=await fetch(base+'/files/'+i,{signal});
            if(!result.ok||!result.headers.get('Content-Type')?.startsWith('video/mp4')) throw new Error('无法保存成片。');
            const name=String(i+1).padStart(2,'0')+'-'+exportName(file.name.replace(/^\d+-/,'').replace(/\.mp4$/i,''))+'.mp4';
            const path=set.groupDir+'/'+set.setDir+'/'+name;
            if(output) {
              const handle=await output.getFileHandle(name,{create:true});
              await result.body.pipeTo(await handle.createWritable(),{signal});
            } else {
              await archive.add(await result.blob(),path,signal);
            }
            rows.push(row(i,path,'完成'));
            written++;
          }
          completed++;
        } catch(error) {
          failed+=!signal.aborted;
          const reason=signal.aborted?'已停止':(error.message||'导出失败');
          for(let i=written;i<set.entries.length;i++) rows.push(row(i,'',reason));
        }
      }
      const csv=groupedExportCsv(rows);
      const summary='完成 '+completed+' 套'+(failed?'，'+failed+' 项未完成':'')+(signal.aborted?'，已停止后续导出':'')+'。';
      if(target) {
        const csvFile=await target.getFileHandle('导出清单.csv',{create:true});
        await csv.stream().pipeTo(await csvFile.createWritable());
        report(summary+'文件夹：'+runName,Boolean(failed));
      } else if(rows.length) {
        await archive.add(csv,'导出清单.csv',new AbortController().signal);
        const result={blob:archive.finish(),name:runName+'.zip'};
        dialog.close();
        showExportResult(summary+' ZIP 已生成。',result);
      } else report(summary,Boolean(failed));
    } catch(error) {
      report(error.message||'导出未完成。',true);
    } finally {
      controller=null;
      exporting=false;
      setBusy(false);
      syncBackgroundMusic();
      updateFit();
      if(state.decorations.some(item=>item.animated)&&!animation) animate();
    }
  }

  $('#open-group-export').onclick=async()=>{
    if(exporting||busy) return;
    dialog.showModal();
    setBusy(true);
    try {
      records=(await projectRecord('getAll'))
        .filter(item=>![projectDraftId,projectRecoveryId].includes(item.id))
        .sort((a,b)=>b.updated-a.updated);
      if(!groups.children.length) addGroup();
      else groups.querySelectorAll('select').forEach(refreshSelect);
      clearPlan();
      if(!records.length) report('请先在「整套预设」中保存需要导出的文案和样式。');
    } catch(error) {report(error.message,true);}
    finally {setBusy(false);}
  };
  add.onclick=()=>{clearPlan();addGroup().querySelector('select').focus();};
  check.onclick=checkGroups;
  submit.onclick=runGroups;
  cancel.onclick=()=>{
    controller?.abort(new Error('已停止后续导出。'));
    cancel.disabled=true;
  };
  close.onclick=()=>dialog.close();
  dialog.oncancel=event=>{if(busy) event.preventDefault();};
  pickFolder.hidden=!window.showDirectoryPicker;
  pickFolder.onclick=async()=>{
    try {
      folder=await window.showDirectoryPicker({mode:'readwrite'});
      $('#group-output-label').textContent='保存到：'+folder.name;
      useZip.hidden=false;
    } catch(error) {
      if(error.name!=='AbortError') report('无法选择目录。仍可下载一个 ZIP。',true);
    }
  };
  useZip.onclick=()=>{
    folder=undefined;
    useZip.hidden=true;
    $('#group-output-label').textContent='默认下载一个 ZIP';
  };
}
