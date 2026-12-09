'use strict';

function detectCopyDelimiter(text) {
  let quoted=false, comma=false;
  let atFieldStart=true;
  for(let i=0;i<text.length;i++) {
    const char=text[i];
    if(char==='"' && (quoted||atFieldStart)) {
      if(quoted&&text[i+1]==='"') i++;
      else quoted=!quoted;
      atFieldStart=false;
    } else if(!quoted) {
      if(char==='\t') return '\t';
      if(char==='\n') return ',';
      if(char===',') comma=true;
      atFieldStart=char===',';
    }
  }
  return comma?',':'\t';
}

function parseCopyBatch(source) {
  const text=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const delimiter=detectCopyDelimiter(text.replace(/^(?:[ \t]*\n)+/,''));
  const entries=[];
  let cells=[], value='', line=1, rowLine=1, quoted=false, closedQuote=false, first=true;
  function addCell() {
    cells.push(value.trim());
    value='';
    closedQuote=false;
  }
  function addRow() {
    addCell();
    if(cells.some(Boolean)) {
      if(cells.length!==2) throw new Error('第 '+rowLine+' 行需要两列，第一列标题，第二列正文。');
      const [title,body]=cells;
      const header=first && /^(标题|title)$/iu.test(title) && /^(正文|文案|正文文案|body|copy|text|content)$/iu.test(body);
      if(!header) entries.push({title,body});
      first=false;
    }
    cells=[];
  }
  for(let i=0;i<text.length;i++) {
    const char=text[i];
    if(quoted) {
      if(char==='"') {
        if(text[i+1]==='"') { value+='"';i++; }
        else { quoted=false;closedQuote=true; }
      } else {
        value+=char;
        if(char==='\n') line++;
      }
    } else if(char===delimiter) addCell();
    else if(char==='\n') { addRow();rowLine=++line; }
    else if(char==='"'&&!value&&!closedQuote) quoted=true;
    else if(!closedQuote) value+=char;
    else if(char!==' ') throw new Error('第 '+line+' 行的引号后需要分隔符或换行。');
  }
  if(quoted) throw new Error('第 '+rowLine+' 行有未闭合的双引号。');
  addRow();
  if(!entries.length) throw new Error('请添加至少一行文案。');
  return entries;
}

async function readCopyFile(file) {
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(bytes[0]===0xff&&bytes[1]===0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if(bytes[0]===0xfe&&bytes[1]===0xff) return new TextDecoder('utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
  catch { return new TextDecoder('gb18030',{fatal:true}).decode(bytes); }
}
