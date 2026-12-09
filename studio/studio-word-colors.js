'use strict';

const defaultProtectedWordColor='#2056a7';
const protectedWords=new Set(['god','lord','jesus']);
const wordColorToken=/^[\p{L}\p{M}\p{N}_]{1,48}$/u;
const wordColorHex=/^#[0-9a-f]{6}$/i;

function isNearBlack(color) {
  if(!wordColorHex.test(color)) return false;
  const rgb=color.slice(1).match(/../g).map(part=>parseInt(part,16));
  return Math.max(...rgb)<45;
}

function protectedWordColor() {
  const color=state.protectedWordColor;
  return wordColorHex.test(color)&&!isNearBlack(color)?color:defaultProtectedWordColor;
}

function wordColorProtectionEnabled() {
  return state.protectWordColor!==false;
}

function wordColorRules(value) {
  return Array.isArray(value)?value.filter(rule=>typeof rule?.word==='string'&&wordColorToken.test(rule.word)&&wordColorHex.test(rule.color)):[];
}

function addWordColorsToLayout(layout,copy,entry) {
  if(!layout.ok) return;
  const local=wordColorRules((entry||copy).wordColors);
  const general=new Map();
  for(const rule of [...wordColorRules(state.wordColors),...local]) {
    if(rule.field===undefined) general.set(rule.word.toLowerCase(),rule.color);
  }
  const protect=wordColorProtectionEnabled();
  const terms=[...new Set([...(protect?protectedWords:[]),...general.keys(),...local.map(rule=>rule.word.toLowerCase())])]
    .sort((a,b)=>b.length-a.length);
  if(!terms.length) return;
  const pattern=new RegExp(terms.map(term=>/\p{Script=Han}/u.test(term)?term:
    '(?<![\\p{L}\\p{M}\\p{N}_])'+term+'(?![\\p{L}\\p{M}\\p{N}_])').join('|'),'giu');
  ctx.save();
  try {
    for(const block of layout.layers) {
      const {style,key}=block;
      const dark=protect&&(isNearBlack(style.color)||(style.gradient&&style.gradient!=='none'&&isNearBlack(style.gradientEnd)));
      const oneOff=new Map(local.filter(rule=>rule.field===key).map(rule=>[rule.start,rule]));
      if(!dark&&!general.size&&!oneOff.size) continue;
      ctx.font=block.font;
      const source=copy[key];
      let cursor=0;
      for(const row of block.rows) {
        const start=source.indexOf(row.line,cursor);
        if(start>=0) cursor=start+row.line.length;
        const ranges=[];
        for(const match of row.line.matchAll(pattern)) {
          const word=match[0].toLowerCase(),end=match.index+match[0].length;
          const selected=start>=0?oneOff.get(start+match.index):undefined;
          let color=selected?.word.toLowerCase()===word?selected.color:general.get(word);
          if(protect&&protectedWords.has(word)&&(color?isNearBlack(color):dark)) color=protectedWordColor();
          if(!color) continue;
          const left=match.index?ctx.measureText(row.line.slice(0,match.index)).width:-row.left;
          const right=end===row.line.length?row.width-row.left:ctx.measureText(row.line.slice(0,end)).width;
          if(right>left) ranges.push({left,right,color});
        }
        if(ranges.length) row.wordColors=ranges;
      }
    }
  } finally {ctx.restore();}
}

function shiftSelectedWordColors(target,field,before,after) {
  const rules=target.wordColors;
  if(!Array.isArray(rules)||!rules.some(rule=>rule?.field===field)) return;
  let prefix=0,oldEnd=before.length,newEnd=after.length;
  while(prefix<Math.min(oldEnd,newEnd)&&before[prefix]===after[prefix]) prefix++;
  while(oldEnd>prefix&&newEnd>prefix&&before[oldEnd-1]===after[newEnd-1]) {
    oldEnd--;
    newEnd--;
  }
  target.wordColors=rules.flatMap(rule=>{
    if(rule?.field!==field||rule.start+rule.word.length<=prefix) return [rule];
    if(rule.start>=oldEnd) return [{...rule,start:rule.start+newEnd-oldEnd}];
    return [];
  });
}

function wordColorTarget() {
  const entry=activeBatchEntry();
  return entry&&textScope==='entry'?entry:state;
}

function syncWordColorControls() {
  const protect=wordColorProtectionEnabled();
  $('#protect-word-color').checked=protect;
  $('#protected-word-color-row').hidden=!protect;
  $('#protected-word-color').value=protectedWordColor();
  const target=wordColorTarget();
  const local=activeBatchEntry()||state.copy;
  const list=$('#word-color-list');
  list.replaceChildren();
  for(const source of new Set([target,local])) {
    if(!Array.isArray(source.wordColors)) continue;
    for(const [index,rule] of source.wordColors.entries()) {
      if(typeof rule?.word!=='string'||!wordColorToken.test(rule.word)||!wordColorHex.test(rule.color)||(source!==target&&!rule.field)) continue;
      const row=document.createElement('li');
      const color=document.createElement('input');
      const label=document.createElement('span');
      const remove=document.createElement('button');
      color.type='color';
      color.value=rule.color;
      color.setAttribute('aria-label',rule.word+' 的颜色');
      label.textContent=rule.word+(rule.field?' · 仅这一处':'');
      remove.type='button';
      remove.className='secondary';
      remove.textContent='移除';
      remove.setAttribute('aria-label','移除 '+rule.word+' 的颜色');
      color.oninput=()=>{
        rule.color=wordColorProtectionEnabled()&&protectedWords.has(rule.word.toLowerCase())&&isNearBlack(color.value)
          ?protectedWordColor():color.value;
        color.value=rule.color;
        save();
        scheduleFit();
      };
      remove.onclick=()=>{
        source.wordColors.splice(index,1);
        syncWordColorControls();
        save();
        scheduleFit();
      };
      row.append(color,label,remove);
      list.append(row);
    }
  }
}

function initWordColors() {
  const notice=$('#word-color-status');
  const protectedPicker=$('#protected-word-color');
  const dialog=$('#selected-word-dialog');
  let selected;
  function report(text='') {
    notice.textContent=text;
    notice.hidden=!text;
  }
  function upsert(target,rule) {
    const rules=wordColorRules(target.wordColors).filter(item=>item.field!==rule.field||
      (rule.field?item.start!==rule.start:item.word.toLowerCase()!==rule.word.toLowerCase()));
    const isProtected=wordColorProtectionEnabled()&&protectedWords.has(rule.word.toLowerCase());
    if(isProtected&&isNearBlack(rule.color)) rule.color=protectedWordColor();
    target.wordColors=[...rules,rule];
    syncWordColorControls();
    save();
    scheduleFit();
    report();
  }
  $('#protect-word-color').onchange=event=>{
    state.protectWordColor=event.target.checked;
    syncWordColorControls();
    save();
    scheduleFit();
    report();
  };
  protectedPicker.oninput=()=>{
    if(isNearBlack(protectedPicker.value)) {
      protectedPicker.value=protectedWordColor();
      report('GOD、Lord、Jesus 的替代色请选择非黑色。');
      return;
    }
    state.protectedWordColor=protectedPicker.value;
    save();
    scheduleFit();
    report();
  };
  $('#word-color-rule').onsubmit=event=>{
    event.preventDefault();
    const field=$('#word-color-term');
    const word=field.value.trim();
    if(!wordColorToken.test(word)) {
      report('请输入一个词语，可用英文字母、数字或中文。');
      field.focus();
      return;
    }
    upsert(wordColorTarget(),{word,color:$('#word-color-value').value});
    field.value='';
  };
  document.querySelectorAll('[data-word-field]').forEach(button=>{
    button.onclick=()=>{
      const field=button.dataset.wordField;
      const input=$('#'+field);
      const from=input.selectionStart,to=input.selectionEnd;
      const match=[...input.value.matchAll(/[\p{L}\p{M}\p{N}_]+/gu)]
        .find(token=>from>=token.index&&to<=token.index+token[0].length&&from<token.index+token[0].length);
      if(!match||!wordColorToken.test(match[0])) {
        input.focus();
        input.setCustomValidity('请先选中一个词，或把光标放进这个词里。');
        input.reportValidity();
        input.setCustomValidity('');
        return;
      }
      selected={field,start:match.index,word:match[0],target:activeBatchEntry()||state.copy};
      $('#selected-word-label').textContent=selected.word;
      const prior=wordColorRules(selected.target.wordColors).find(rule=>rule.field===field&&rule.start===selected.start);
      $('#selected-word-color').value=prior?.color||'#b34127';
      dialog.showModal();
    };
  });
  $('#cancel-selected-word').onclick=()=>dialog.close();
  $('#selected-word-form').onsubmit=event=>{
    event.preventDefault();
    if(!selected) return;
    const {target,...position}=selected;
    upsert(target,{...position,color:$('#selected-word-color').value});
    dialog.close();
  };
  syncWordColorControls();
}
