'use strict';

const $ = (selector) => document.querySelector(selector);
const icons = {
  logo:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M12 6v8m-3-5h6m-6 9h6"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  grid:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  frame:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
  film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16m-14-11h4m10 0h4M3 15h4m10 0h4"/>',
  upload:'<path d="M12 16V4m-4 4 4-4 4 4M5 16v4h14v-4"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>', play:'<path d="m8 5 12 7-12 7z"/>', pause:'<path d="M9 5v14m6-14v14"/>',
  mute:'<path d="M11 5 6 9H3v6h3l5 4zm5 4 5 6m0-6-5 6"/>',
  volume:'<path d="M11 5 6 9H3v6h3l5 4zm4 4a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  type:'<path d="M4 6h16M12 6v13m-3 0h6M4 6v3m16-3v3"/>',
  sliders:'<path d="M4 7h6m4 0h6M4 17h10m4 0h2"/><circle cx="12" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
  layers:'<path d="m3 8 9-5 9 5-9 5-9-5zm0 4 9 5 9-5M3 16l9 5 9-5"/>',
  reset:'<path d="M4 12a8 8 0 1 1 2 5m-2-9v4h4"/>',
  sparkles:'<path d="M11 3c.5 5 2 6.5 7 7-5 .5-6.5 2-7 7-.5-5-2-6.5-7-7 5-.5 6.5-2 7-7zm8 11v6m-3-3h6"/>',
  trash:'<path d="M4 7h16m-10 0V4h4v3M6 7l1 13h10l1-13m-8 4v6m4-6v6"/>',
  shield:'<path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10z"/><path d="m9 12 2 2 4-4"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  alert:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
}
document.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML=icon(node.dataset.icon); });

const listPrayer = [
  'Heavenly Father, make me better.', 'Change my heart.', 'Renew my mind.', 'Calm my spirit.',
  'Guide my words.', 'Lead my steps.', 'Strengthen my faith.', 'Give me wisdom.',
  'Keep my home peaceful.', 'Make my efforts fruitful.'
].map((line,i) => (i+1)+'. '+line).join('\n');
const readToday = 'GOD LED YOU TO READ THIS TODAY, NOT TOMORROW.';
const morningPrayer = "Lord, You woke me up today, which means You still have a plan for me. I trust that You will never give me more than I can handle, because right where my strength ends, Your strength begins. Lord, please give me the courage to share this prayer with even just one person. In Jesus' name I pray, Amen.";
const morningConnected = [
  'Lord, You woke me up today,','which means You still have a','plan for me. I trust that You',
  'will never give me more than I','can handle, because right where','my strength ends, Your strength',
  'begins. Lord, please give me the','courage to share this prayer',
  'with even just one person. In',"Jesus' name I pray, Amen."
].join('\n');
const matthewVerse = 'Matthew 21:22: “And all things, whatever you shall ask in prayer, believing, you shall receive.” When you pray, God listens. When you listen, He speaks. When you believe, He works. I don’t know why people skip posts about God, but you’re not among them. If you believe this, pass this Bible verse to someone important. Share Amen.';
const psalmPrayer = 'PSALM 118:17: “I shall not die, but live, and declare the works of the Lord.” Many at your age have passed, but you are alive because God wants you to live. If you owe your entire life to God, thank Him with a grateful Amen! God, I love You. I promise to share this verse with at least one person.';
const baseStyle = { font:'Nunito', weight:600, size:63, line:1.18, align:'center', color:'#faf7ee',
  gradient:'none', gradientEnd:'#dfa83d',
  mask:'none', maskColor:'#090909', maskOpacity:100, radius:12, stroke:1.8, width:100 };
const titleBase = { font:'Barlow Condensed', weight:800, size:111, line:1.02 };
const black = { mask:'line', stroke:0, color:'#ffffff', radius:9 };
const serif = {font:'Playfair Display',weight:700};
const greenHeadline = {...black,font:'Archivo Black',weight:400,size:79,line:1.12,color:'#c2ff68',maskColor:'#161713',maskOpacity:89,radius:12,join:true};
const darkSerif = {...black,...serif,weight:600,size:59,line:1.28,width:90,maskColor:'#171717',maskOpacity:96,join:true};
const firstNewPreset=7;
// Preferred top of the composition and title-to-body gap from the reference frames.
const referenceLayouts=[
  [.18,88],[.15,75],[.21,14],[.19,66],[.16,112],[.16,16],[.153,83],
  [.125,12],[.138,90],[.158,90],[.232,12],[.253,44],[.515,12],[.185,25],[.125,95],
  [.2,24],[.183,48],[.18,50],
];
const presets = [
  { name:'柔光祷文', note:'居中 · 暖色画面', thumb:'#544438', sample:["TODAY’S PRAYER",
    "Dear God, it's not easy but I promise you, I won't give up. I have no idea what's happening in my life right now. But I still trust you. Even though I don't know where you're taking me, I do know you got me. If you love God and are not ashamed of him, send to your friends and see how God will work in your life. If God has been good to you, put Amen to disappoint Satan."],
    title:{font:'Patrick Hand', weight:400, size:108, stroke:2,width:91}, body:{size:67,width:100,line:1.23},
    overlay:{on:true,color:'#33180f',opacity:32} },
  { name:'粗体清单', note:'左对齐 · 粗体描边', thumb:'#93552e', sample:['WHETHER YOU GO TO\nCHURCH OR NOT. SAY\nTHESE THINGS TO GOD.',listPrayer+"\nI love You, God. I promise to share this prayer with at least one person. In the victorious name of Jesus Christ, Amen. Put Amen to disappoint Satan!"],
    title:{font:'Archivo Black',weight:400,size:62,align:'left',line:1.05}, body:{weight:800,align:'left',size:58,line:1.14},
    overlay:{on:true,color:'#6d2c0f',opacity:28} },
  { name:'红黑经文', note:'酒红标题 · 衬线正文', thumb:'#5d3a30', mark:'#681b1c', sample:[readToday,
    'PSALM 118:17 “I shall not die, but live, and declare the works of the Lord.” Many at your age have passed, but you are alive because God wants you to live. If you owe your entire life to God, thank Him with a grateful Amen! God, I love You. I promise to share this verse with at least one person.'],
    title:{...black,mask:'joined',maskColor:'#521215',radius:26,size:103,width:96}, body:{...black,mask:'joined',font:'Playfair Display',weight:700,size:62,radius:24,line:1.22} },
  { name:'黑底阶梯', note:'居中 · 黑色逐行底', thumb:'#475640', mark:'#111111', sample:[readToday,
    matthewVerse],
    title:{...black,mask:'joined',font:'DM Sans',weight:700,size:83,radius:3,line:1.1},body:{...black,mask:'joined',size:60,radius:3,line:1.2,width:98} },
  { name:'窄体清单', note:'高窄标题 · 圆角黑底', thumb:'#53544b', mark:'#171717', sample:['WHETHER YOU GO TO CHURCH OR\nNOT. SAY THESE THINGS TO GOD.',
    listPrayer+"\nI love You, God. I promise to pass this prayer on to my family and friends. If you are grateful to God for waking you up to see a new day, put Amen, and watch what He will do in your life!"],
    title:{...black,size:69,radius:5},body:{...black,mask:'joined',size:50,radius:23,maskOpacity:89,line:1.28} },
  { name:'手写晨祷', note:'左对齐 · 手写标题', thumb:'#45505a', mark:'#101010', sample:['Morning Prayer',
    morningPrayer],
    title:{...black,font:'Patrick Hand',weight:400,align:'left',size:111,radius:5,width:95},body:{...black,mask:'joined',align:'left',size:66,radius:5,line:1.26,width:95} },
  { name:'白底反色', note:'黑字白底 · 黑底正文', thumb:'#565751', mark:'#f5f2e7',fg:'#1d2118', sample:['GOD LED YOU TO\nREAD THIS TODAY,\nNOT TOMORROW.',
    'Isaiah 41:10 Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness. You have been through a lot, but you are still standing because God gives you strength. God, I love You; I promise to share this verse with at least one person. Take 3 seconds to thank Him–Amen!'],
    title:{...black,mask:'joined',font:'Archivo Black',weight:400,size:78,color:'#111111',maskColor:'#ffffff',radius:3,line:1.07},body:{...black,mask:'joined',font:'Patrick Hand',weight:400,size:67,radius:4,line:1.12} },
  { name:'合掌晨祷', note:'合掌表情 · 白边黑底', thumb:'#525e64', mark:'#090909', sample:['MORNING PRAYER',morningConnected],
    title:{...black,mask:'block',font:'Anton',weight:400,size:107,radius:29,border:4},body:{...black,...serif,mask:'joined',size:52,width:98,radius:25,line:1.5},
    layout:{position:0,gap:14,ornament:'prayer'} },
  { name:'荧光绿·马太福音', note:'荧光绿标题 · 黑底衬线', thumb:'#20293c', mark:'#171713', fg:'#c2ff68', sample:['GOD LED YOU TO READ\nTHIS TODAY, NOT\nTOMORROW.',matthewVerse],
    title:{...greenHeadline,size:64},body:darkSerif,layout:{position:0,gap:87} },
  { name:'暖暗衬线', note:'白色衬线 · 暖棕蒙版', thumb:'#4c3431', sample:['The most powerful\nprayer:',
    'Whatever happens, please do not close this video. Please stay for seven seconds and offer an amen. You and your family will receive unexpected good news. I ask God to remove three things from your life: worry, fear, and pain. If you have time, please share this message with at least one person. Twelve blessings will come upon your home.'],
    title:{...serif,size:90,line:1.07,width:96},body:{...serif,weight:600,size:60,line:1.22,width:94},
    overlay:{on:true,color:'#2b0e13',opacity:62},layout:{position:0.09,gap:92} },
  { name:'雪夜黑底提问', note:'粗白字 · 铃铛表情', thumb:'#5f5753', mark:'#10100f', sample:['IF YOU SUDDENLY\nBECOME A\nBILLIONAIRE WOULD\nYOU STILL WORSHIP\nGOD?!!!',''],
    title:{...black,font:'Archivo Black',weight:400,size:65,line:1.08,width:100,radius:22,join:true},
    layout:{position:0.15,gap:9,ornament:'bells'} },
  { name:'紫雾横幅', note:'半透明紫色横幅 · 居中', thumb:'#49415e', mark:'#332446', fg:'#ebddff', sample:["I'M SORRY, THIS MIGHT\nBREAK YOUR HEART, BUT GOD\nWANTS YOU TO READ THIS…",
    "No matter what happens, please do not close this video. Can I pray for you today? I am asking God to take three things out of your life today: your worry, your fear, and your pain, and replace them with peace, faith, and joy. You did not read this by accident. God heard your prayer. You are going to be okay. If you trust Him, send this prayer to someone who needs a blessing. Put Amen to shut the devil's mouth. Put Amen."],
    title:{...serif,size:54,line:1.2,color:'#ecdefa'},body:{font:'DM Sans',weight:400,size:51,line:1.32,width:94,color:'#fff7fa'},
    overlay:{on:true,scope:'band',color:'#342358',opacity:79},layout:{position:0.38,gap:40} },
  { name:'酒红下置经文', note:'下方构图 · 酒红圆角底', thumb:'#666262', mark:'#371b21', sample:['NOBODY WILL EVER BE AS FAITHFUL TO YOU AS JESUS IS. IF YOU LOVE JESUS AND ARE NOT ASHAMED OF HIM. AMEN',''],
    title:{...black,...serif,size:66,line:1.32,maskColor:'#35171c',maskOpacity:95,radius:34,width:96,join:true},layout:{position:1} },
  { name:'金字深青经文', note:'金色分隔线 · 正文左对齐', thumb:'#344747', mark:'#0b303b', fg:'#ffd04a', sample:['THEY SAY WHEN YOU READ TO THE END, YOU WILL FEEL PEACE.',
    "As you read this, the devil will immediately retreat.\nPeter walked out of the storm.\nDaniel walked out of the lion's den.\nLazarus walked out of the grave.\nIn the name of Jesus, you too will walk out of your current difficulty!\nIf you believe God still works miracles today, add Amen and share this with someone you want God to bless.\nShare this and expect a miracle to happen!"],
    title:{...black,...serif,size:70,line:1.15,color:'#ffcd3e',maskColor:'#0d313e',radius:20,join:true},
    body:{...black,...serif,weight:600,size:49,line:1.39,width:85,align:'left',color:'#ede9e6',maskColor:'#111820',maskOpacity:94,radius:13},
    layout:{position:0.12,gap:24,ornament:'divider'} },
  { name:'荧光绿·诗篇 118', note:'荧光绿标题 · 窄版衬线', thumb:'#2e3252', mark:'#171713', fg:'#c2ff68', sample:["IF YOU HAVEN'T\nPRAYED TODAY, LET'S\nPRAY REALLY QUICK.",psalmPrayer],
    title:{...greenHeadline,size:64},body:{...darkSerif,size:61,width:91},layout:{position:0,gap:105} },
  { name:'经典黑底连排', note:'圆角连底 · 白字衬线', thumb:'#4e5148', mark:'#121210', sample:['MORNING PRAYER',morningPrayer],
    title:{...black,mask:'block',font:'Anton',weight:400,size:102,radius:27,border:3},body:{...black,...serif,mask:'joined',size:61,width:94,radius:28,line:1.21} },
  { name:'酒红连底经文', note:'酒红连底 · 暖白衬线', thumb:'#50353a', mark:'#5c2329', sample:[readToday,psalmPrayer],
    title:{...black,mask:'joined',font:'Barlow Condensed',size:98,radius:23,maskColor:'#64262d'},body:{...black,...serif,mask:'joined',color:'#fff4e7',maskColor:'#3b181d',size:59,width:94,radius:21,line:1.24} },
  { name:'深青连底金字', note:'金字标题 · 左对齐正文', thumb:'#324b4e', mark:'#133c43', fg:'#ffda71', sample:['FIND PEACE IN PRAYER',matthewVerse],
    title:{...black,...serif,mask:'block',size:80,radius:18,color:'#ffda71',maskColor:'#15383f'},body:{...black,mask:'joined',align:'left',size:60,width:96,radius:19,line:1.25,maskColor:'#102a30',maskOpacity:93} }
].map((preset,index)=>({
  ...preset,layout:{...preset.layout,referenceWidth:.8,referenceTop:referenceLayouts[index][0],gap:referenceLayouts[index][1]}
}));
const overlayBase = {on:false,color:'#16110c',opacity:30,scope:'frame'};
const layoutBase = {position:0.45,gap:54,copyGap:null,ornament:'none'};
function applyPreset(settings,index) {
  const preset = presets[index];
  return {...settings,index,title:{...baseStyle,...titleBase,...preset.title},body:{...baseStyle,...preset.body},
    overlay:{...overlayBase,...preset.overlay},composition:{...layoutBase,...preset.layout}};
}
const storageKey = 'prayer-studio-v1';
const defaults = applyPreset({ copy:{title:presets[0].sample[0],body:presets[0].sample[1]}, videoFit:'cover',
  videoBrightness:100,musicVolume:32,musicLoop:true,originalAudio:true,videoVolume:100,guides:true,decorations:[] },0);
let state = defaults;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && presets[saved.index] && typeof saved.copy?.title==='string' && typeof saved.copy?.body==='string') {
    const preset=applyPreset(defaults,saved.index);
    state={...preset,...saved,title:{...preset.title,...saved.title},body:{...preset.body,...saved.body},
      overlay:{...preset.overlay,...saved.overlay},composition:{...preset.composition,referenceWidth:null,referenceTop:null,...saved.composition}};
  }
} catch {}
function save() {
  try {
    localStorage.setItem(storageKey,JSON.stringify(state));
    return true;
  } catch { return false; }
}

const fontGroups = [
  {label:'醒目标题 · 粗体与窄体',fonts:['Archivo Black','Barlow Condensed','Anton','Bebas Neue','Oswald']},
  {label:'清晰正文 · 无衬线',fonts:['Nunito','DM Sans','Montserrat','Poppins','Rubik']},
  {label:'经典经文 · 衬线',fonts:['Playfair Display','Cinzel','Libre Baskerville','Cormorant Garamond','Crimson Text','Merriweather','DM Serif Display']},
  {label:'手写',fonts:['Patrick Hand','Kalam','Caveat']},
  {label:'系统中文字体',fonts:['Noto Sans CJK SC','Noto Serif CJK SC','KaiTi']},
];
const fontLabels={'Noto Sans CJK SC':'中文黑体','Noto Serif CJK SC':'中文宋体','KaiTi':'中文楷体'};
const canvas = $('#canvas');
const ctx = canvas.getContext('2d',{alpha:false});
let media = document.createElement('video');
media.preload='auto';
media.playsInline=true;
media.muted=true;
const still = new Image();
still.src='assets/garden.jpg';
still.onload=() => render();
const safeInsets={left:10,right:10,top:5,bottom:3};
const safe={
  x:canvas.width*safeInsets.left/100,
  y:canvas.height*safeInsets.top/100,
  w:canvas.width*(100-safeInsets.left-safeInsets.right)/100,
  h:canvas.height*(100-safeInsets.top-safeInsets.bottom)/100
};
const attributionText='AI-Generated (Audio & Visuals)';
const attributionHeight=43;
const attributionMargin=24;
const wordSegmenter = typeof Intl.Segmenter==='function' ? new Intl.Segmenter(undefined,{granularity:'word'}) : null;
const graphemes = typeof Intl.Segmenter==='function' ? new Intl.Segmenter(undefined,{granularity:'grapheme'}) : null;
let layout = null, drawPending = false, mediaURL = '', ready = false, exporting = false, layer = 'title', animation = 0;
let textScope='global';
let mediaName = '', mediaVersion = 0, fontsReady = false;
let fontLoadSignature='';
const driveBackgrounds=new Map();
const localBackgrounds=new Map();
let activeBackground='';
let pendingBackground='';
let disposePendingBackground;
const driveImports=new Map();
let latestDriveImport=[];
try {
  const saved=JSON.parse(localStorage.getItem('prayer-studio-drive-v1')||'{}');
  for(const asset of saved.assets||[]) driveImports.set(asset.key,asset);
  latestDriveImport=(saved.latest||[]).filter(key=>driveImports.has(key));
} catch {}

function fontString(style,size) {
  const serif=fontGroups[2].fonts.includes(style.font)||style.font==='Noto Serif CJK SC'||style.font==='KaiTi';
  const fallback=serif ? '"Noto Serif CJK SC","Songti SC",SimSun,serif' : '"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
  return style.weight+' '+size+'px "'+style.font+'", '+fallback;
}
function effectiveTextStyle(key,entry) {
  const overrides=entry?.textOverrides?.[key];
  return overrides ? {...state[key],...overrides} : state[key];
}
function textFontRequests(entry) {
  return ['title','body'].map(key=>fontString(effectiveTextStyle(key,entry),16));
}
function loadTextFonts(requests) {
  return Promise.allSettled([...new Set(requests)].map(font=>document.fonts.load(font,'AéŁ')));
}
function prepareLayoutFonts() {
  const requests=textFontRequests(activeBatchEntry());
  const signature=requests.join('|');
  if(signature===fontLoadSignature) return;
  fontLoadSignature=signature;
  fontsReady=false;
  loadTextFonts(requests).then(()=>{
    if(fontLoadSignature!==signature) return;
    fontsReady=true;
    if(!exporting) updateFit();
  });
}
function wrapText(copy,maxWidth) {
  const width = (value) => {
    const m=ctx.measureText(value);
    return Math.max(m.width,m.actualBoundingBoxRight)+Math.max(0,m.actualBoundingBoxLeft);
  };
  const lines=[];
  for(const paragraph of copy.split(/\r\n|\r|\n/)) {
    let line='';
    const segments=wordSegmenter ? Array.from(wordSegmenter.segment(paragraph), (part)=>part.segment) : paragraph.match(/\s+|\S+/gu)||[];
    const words=[];
    for(const segment of segments) {
      const previous=words.at(-1);
      if(previous?.trim() && /^[,.!?;:%…，。！？；：、）》」』】”’]+$/u.test(segment)) words[words.length-1]+=segment;
      else words.push(segment);
    }
    for(const word of words) {
      if (width(line+word)<=maxWidth) { line+=word; continue; }
      if (line.trimEnd()) lines.push(line.trimEnd());
      line='';
      if (!word.trim()) continue;
      if (width(word)<=maxWidth) { line=word; continue; }
      const letters=graphemes ? Array.from(graphemes.segment(word),(part)=>part.segment) : Array.from(word);
      for(const letter of letters) {
        if (line && width(line+letter)>maxWidth) { lines.push(line); line=''; }
        line+=letter;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}
function measureLayer(key,copy,style,factor,boost) {
  const value=copy.trim();
  if (!value) return null;
  const size=Math.max(18,Math.floor(style.size*factor*boost));
  const font=fontString(style,size);
  ctx.font=font;
  const marked=style.mask!=='none' && style.maskOpacity>0;
  const px=marked ? Math.max(7,Math.round(size*.17)) : 3;
  const py=marked ? Math.max(4,Math.round(size*.1)) : 2;
  const edge=Math.ceil(Math.max(style.stroke,(style.border||0)/2))+2;
  const referenceWidth=state.composition.referenceWidth;
  const preferredWidth=referenceWidth?canvas.width*referenceWidth:safe.w;
  const width=Math.min(safe.w,preferredWidth*style.width/100);
  const maxWidth=width-2*(px+edge);
  const rows=wrapText(value,maxWidth).map((line)=>{
    const m=ctx.measureText(line);
    const inkWidth=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
    return {line,left:inkWidth>0?m.actualBoundingBoxLeft:0,width:inkWidth>0?inkWidth:m.width,
      ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent};
  });
  const ascent=Math.max(size*.67,...rows.map(row=>row.ascent));
  const descent=Math.max(size*.12,...rows.map(row=>row.descent));
  const step=Math.max(size*style.line,ascent+descent+2*edge);
  const height=(rows.length-1)*step+ascent+descent+2*(edge+py);
  return { key, style, font, size, rows, width, px, py, edge, step, ascent, descent, height, marked, tooWide:rows.some(row=>row.width>maxWidth) };
}
function makeOrnament(kind,factor) {
  if(kind==='divider') return {kind,height:22};
  const size=Math.max(38,Math.round((kind==='prayer'?128:102)*factor));
  const glyph=kind==='prayer'?'🙏':'🔔';
  const font=size+'px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
  ctx.font=font;
  const measured=ctx.measureText(glyph);
  const ascent=Math.max(measured.actualBoundingBoxAscent,size*.8);
  const descent=Math.max(measured.actualBoundingBoxDescent,size*.2);
  const left=measured.actualBoundingBoxLeft;
  const width=left+measured.actualBoundingBoxRight;
  return {kind,font,glyph,ascent,left,width,height:ascent+descent+8};
}
function buildLayout(copy,styles,boosts,titleFactor,bodyFactor) {
  const factor=Math.min(titleFactor,bodyFactor);
  const layers=[
    measureLayer('title',copy.title,styles.title,titleFactor,boosts[0]),
    measureLayer('body',copy.body,styles.body,bodyFactor,boosts[1])
  ].filter(Boolean);
  const items=[...layers];
  const {ornament,gap:preferredGap,copyGap}=state.composition;
  if(layers.length && ornament!=='none' && (ornament!=='divider'||layers.length===2)) {
    items.splice(ornament==='prayer'?0:1,0,makeOrnament(ornament,factor));
  }
  const presetGap=Math.max(8,Math.round(preferredGap*factor));
  const titleIndex=items.findIndex(item=>item.key==='title');
  const bodyIndex=items.findIndex(item=>item.key==='body');
  const hasTitleAndBody=titleIndex>=0&&bodyIndex>titleIndex;
  const between=hasTitleAndBody?bodyIndex-titleIndex:0;
  const space=copyGap??presetGap*(ornament==='divider'?2:1);
  const gaps=items.slice(1).map((_,index)=>hasTitleAndBody&&index>=titleIndex&&index<bodyIndex ? space/between : presetGap);
  const height=items.reduce((sum,block)=>sum+block.height,0)+gaps.reduce((sum,gap)=>sum+gap,0);
  return {layers,items,gaps,height,factor,copyGap:space,ok:height<=safe.h && !layers.some(block=>block.tooWide)};
}
function largestTextLayout(layoutAt,fits,low=0) {
  const full=layoutAt(1);
  if(fits(full)) return {value:1,layout:full};
  let high=1,best=layoutAt(low);
  if(!fits(best)) return {value:low,layout:best};
  for(let i=0;i<11;i++) {
    const factor=(low+high)/2;
    const candidate=layoutAt(factor);
    if(fits(candidate)) { best=candidate; low=factor; } else { high=factor; }
  }
  return {value:low,layout:best};
}
function fitText(copy=state.copy,entry=activeBatchEntry()) {
  const layout=fitTextLayout(copy,entry);
  addWordColorsToLayout(layout,copy,entry);
  return layout;
}
function fitTextLayout(copy,entry) {
  const {title,body}=copy;
  if(title.length+body.length>10000) return {ok:false,layers:[],factor:0};
  const lengthOf=text=>Array.from(text.trim()).reduce((length,char)=>length+(/\p{Script=Han}/u.test(char)?2:1),0);
  const shortness=(length,start,end)=>Math.min(1,Math.max(0,(end-length)/(end-start)));
  const brief=shortness(lengthOf(body),45,220);
  const boosts=[1+.24*brief*shortness(lengthOf(title),16,65),1+.16*brief];
  const styles={title:effectiveTextStyle('title',entry),body:effectiveTextStyle('body',entry)};
  const build=(t,b=t)=>buildLayout(copy,styles,boosts,t,b);
  const fillsComfortably=candidate=>candidate.ok&&(state.composition.referenceWidth||candidate.height<=Math.min(safe.h,canvas.height*.72));
  let fits=fillsComfortably;
  let shared=largestTextLayout(build,fits);
  if(!fits(shared.layout)) {
    fits=candidate=>candidate.ok;
    shared=largestTextLayout(build,fits);
  }
  if(shared.value===1||!shared.layout.ok||shared.layout.layers.length<2) return shared.layout;
  const bodyFloor=shared.value*.9;
  const titleFits=candidate=>fits(candidate)&&candidate.layers[0].height<=safe.h*.37;
  const titleLayout=largestTextLayout(scale=>build(scale,bodyFloor),titleFits);
  if(!titleFits(titleLayout.layout)) return shared.layout;
  return largestTextLayout(scale=>build(titleLayout.value,scale),fits,bodyFloor).layout;
}
function textFill(style,row) {
  const direction=style.gradient;
  if(!['vertical','horizontal','diagonal'].includes(direction)) return style.color;
  const right=direction==='vertical'?row.x:row.x+row.width;
  const bottom=direction==='horizontal'?row.y-row.ascent:row.y+row.descent;
  const gradient=ctx.createLinearGradient(row.x,row.y-row.ascent,right,bottom);
  const hex=/^#[0-9a-f]{6}$/i;
  gradient.addColorStop(0,hex.test(style.color)?style.color:baseStyle.color);
  gradient.addColorStop(1,hex.test(style.gradientEnd)?style.gradientEnd:baseStyle.gradientEnd);
  return gradient;
}
function joinedRowMask(style) {
  return style.mask==='joined'||(style.mask==='line'&&style.join);
}
function addRoundedOutline(points,radius) {
  const corners=points.filter(([x,y],i)=>{
    const [a,b]=points.at(i-1),[c,d]=points[(i+1)%points.length];
    return !(a===x&&x===c||b===y&&y===d);
  });
  const inset=(a,b,d)=>a+(b-a)*d;
  for(const [i,[x,y]] of corners.entries()) {
    const [a,b]=corners.at(i-1),[c,d]=corners[(i+1)%corners.length];
    const incoming=Math.hypot(a-x,b-y),outgoing=Math.hypot(c-x,d-y);
    const rounding=Math.min(radius,incoming/2,outgoing/2);
    const enter=[inset(x,a,rounding/incoming),inset(y,b,rounding/incoming)];
    const exit=[inset(x,c,rounding/outgoing),inset(y,d,rounding/outgoing)];
    if(i===0) ctx.moveTo(...enter);
    else ctx.lineTo(...enter);
    ctx.quadraticCurveTo(x,y,...exit);
  }
  ctx.closePath();
}
function addJoinedMask(rows,px,py,ascent,descent,radius) {
  const left=row=>row.x-px;
  const right=row=>row.x+row.width+px;
  const first=rows[0],last=rows.at(-1);
  const top=first.y-ascent-py,bottom=last.y+descent+py;
  const joint=i=>(rows[i].y+rows[i+1].y+descent-ascent)/2;
  const points=[[left(first),top],[right(first),top]];
  for(let i=0;i<rows.length-1;i++) {
    if(right(rows[i])!==right(rows[i+1])) points.push([right(rows[i]),joint(i)],[right(rows[i+1]),joint(i)]);
  }
  points.push([right(last),bottom],[left(last),bottom]);
  for(let i=rows.length-2;i>=0;i--) {
    if(left(rows[i])!==left(rows[i+1])) points.push([left(rows[i+1]),joint(i)],[left(rows[i]),joint(i)]);
  }
  addRoundedOutline(points,radius);
}
function drawLayer(block,y) {
  const {style,rows,px,py,edge,step,ascent,descent}=block;
  const contentX=safe.x+(safe.w-block.width)/2+px+edge;
  const contentWidth=block.width-2*(px+edge);
  const lines=rows.map((row,i)=> {
    const space=contentWidth-row.width;
    const offset=style.align==='left' ? 0 : style.align==='right' ? space : space/2;
    return {...row,x:contentX+offset,y:y+py+edge+ascent+i*step};
  });
  const filled=lines.filter(row=>row.line);
  if(block.marked && filled.length) {
    ctx.save();
    ctx.fillStyle=style.maskColor;
    ctx.globalAlpha=style.maskOpacity/100;
    ctx.beginPath();
    if(style.mask==='block') {
      const x=Math.min(...filled.map(row=>row.x))-px;
      const right=Math.max(...filled.map(row=>row.x+row.width))+px;
      ctx.roundRect(x,y+edge,right-x,block.height-2*edge,style.radius);
    } else if(joinedRowMask(style)) {
      let paragraph=[];
      for(const row of lines) {
        if(row.line) paragraph.push(row);
        else if(paragraph.length) {
          addJoinedMask(paragraph,px,py,ascent,descent,style.radius);
          paragraph=[];
        }
      }
      if(paragraph.length) addJoinedMask(paragraph,px,py,ascent,descent,style.radius);
    } else {
      const lineHeight=ascent+descent+2*py;
      for(const row of filled) ctx.roundRect(row.x-px,row.y-ascent-py,row.width+2*px,lineHeight,style.radius);
    }
    ctx.fill();
    if(style.border) {
      ctx.strokeStyle='#ffffff';
      ctx.lineWidth=style.border;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.font=block.font;
  ctx.strokeStyle='#110c09';
  ctx.lineWidth=style.stroke*2;
  ctx.lineJoin='round';
  for(const row of filled) {
    const origin=row.x+row.left;
    if(style.stroke>0) ctx.strokeText(row.line,origin,row.y);
    ctx.fillStyle=textFill(style,row);
    ctx.fillText(row.line,origin,row.y);
    for(const {left,right,color} of row.wordColors||[]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(origin+left,row.y-row.ascent-2,right-left,row.ascent+row.descent+4);
      ctx.clip();
      ctx.fillStyle=color;
      ctx.fillText(row.line,origin,row.y);
      ctx.restore();
    }
  }
}
function drawOrnament(item,y) {
  ctx.save();
  const center=safe.x+safe.w/2;
  if(item.kind==='divider') {
    const mid=y+item.height/2;
    ctx.fillStyle='#ffcd3e';
    ctx.fillRect(center-155,mid-1,132,2);
    ctx.fillRect(center+23,mid-1,132,2);
    ctx.translate(center,mid);
    ctx.rotate(Math.PI/4);
    ctx.fillRect(-6,-6,12,12);
  } else {
    ctx.font=item.font;
    ctx.fillStyle='#ffcc50';
    const left=item.kind==='bells' ? safe.x+safe.w-item.width-100 : center-item.width/2;
    ctx.fillText(item.glyph,left+item.left,y+4+item.ascent);
  }
  ctx.restore();
}
function drawMedia(source,width,height,fit) {
  if(!width||!height) return;
  const scale=(fit==='contain' ? Math.min : Math.max)(1080/width,1920/height);
  const w=width*scale,h=height*scale;
  const x=(1080-w)/2,y=(1920-h)/2;
  ctx.drawImage(source,x,y,w,h);
  const brightness=state.videoBrightness/100;
  if(brightness===1) return;
  ctx.save();
  if(brightness<1) {
    ctx.globalAlpha=1-brightness;
    ctx.fillStyle='#000000';
    ctx.fillRect(x,y,w,h);
  } else {
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=brightness-1;
    ctx.drawImage(source,x,y,w,h);
  }
  ctx.restore();
}
function drawAttribution() {
  const text=typeof state.attribution==='string'&&state.attribution.trim()?state.attribution.trim():attributionText;
  ctx.save();
  ctx.font='600 29px Arial, sans-serif';
  ctx.textAlign='left';
  ctx.textBaseline='middle';
  const padding=10;
  const maxInk=canvas.width-attributionMargin*2-padding*2;
  const measured=ctx.measureText(text).width;
  if(measured>maxInk) ctx.font='600 '+Math.max(18,Math.floor(29*maxInk/measured))+'px Arial, sans-serif';
  const ink=Math.min(maxInk,Math.ceil(ctx.measureText(text).width));
  const width=ink+2*padding;
  const x=canvas.width-attributionMargin-width;
  const y=attributionMargin;
  ctx.fillStyle='rgba(12, 14, 12, .76)';
  ctx.beginPath();
  ctx.roundRect(x,y,width,attributionHeight,6);
  ctx.fill();
  ctx.fillStyle='#fafafa';
  ctx.fillText(text,x+padding,y+attributionHeight/2,ink);
  ctx.restore();
}
function layoutTop(currentLayout) {
  const room=Math.max(0,safe.h-(currentLayout?.height||0));
  const reference=state.composition.referenceTop;
  const offset=Number.isFinite(reference)?reference*canvas.height-safe.y:room*state.composition.position;
  return safe.y+Math.min(room,Math.max(0,offset));
}
function render() {
  ctx.fillStyle='#171b12';
  ctx.fillRect(0,0,1080,1920);
  if(ready && media.readyState>=2) drawMedia(media,media.videoWidth,media.videoHeight,state.videoFit);
  else if(!ready && still.complete && still.naturalWidth) drawMedia(still,still.naturalWidth,still.naturalHeight,'cover');
  const visible=layout?.ok && layout.items.length;
  let y=visible ? layoutTop(layout) : 0;
  if(state.overlay.on && (state.overlay.scope==='frame'||visible)) {
    ctx.save();
    ctx.globalAlpha=state.overlay.opacity/100;
    ctx.fillStyle=state.overlay.color;
    if(state.overlay.scope==='band') ctx.fillRect(0,y-44,1080,layout.height+88);
    else ctx.fillRect(0,0,1080,1920);
    ctx.restore();
  }
  if(visible) {
    for(const [index,block] of layout.items.entries()) {
      if(block.kind) drawOrnament(block,y);
      else drawLayer(block,y);
      y+=block.height+(layout.gaps[index]||0);
    }
  }
  renderSceneElements(exporting||!media.paused ? media.currentTime : performance.now()/1000);
  drawAttribution();
}
function updateFit() {
  layout=fitText();
  syncCopyGap();
  syncCopyPosition();
  const fit=$('#fit-status');
  fit.classList.toggle('warn',!layout.ok);
  const fits = !layout.ok ? '文字过多，请缩短文案后再导出' : !layout.layers.length ? '填写标题或正文即可添加文字' :
    layout.factor<1 ? '已自动缩小 · 全部文字在安全框内' : '全部文字在安全框内';
  fit.innerHTML=icon(layout.ok?'shield':'alert')+'<span>'+fits+'</span>';
  const sizeLabel=$('#actual-size');
  if(sizeLabel) {
    const actual=layout.ok && layout.layers.find(block=>block.key===layer)?.size;
    sizeLabel.textContent=actual ? '有效字号 '+actual+' px' : '';
  }
  updatePlayer();
  render();
}
function syncCopyGap() {
  const setting=state.composition.copyGap;
  const gap=setting??layout?.copyGap??state.composition.gap;
  $('#copy-gap').value=gap;
  $('#copy-gap-value').textContent=gap+' px';
  $('#reset-copy-gap').disabled=setting===null;
}
$('#copy-gap').oninput=(event)=>{
  state.composition.copyGap=Number(event.target.value);
  save();
  scheduleFit();
};
$('#reset-copy-gap').onclick=()=>{
  state.composition.copyGap=null;
  save();
  scheduleFit();
};
function scheduleFit() {
  prepareLayoutFonts();
  if(drawPending) return;
  drawPending=true;
  requestAnimationFrame(()=>{ drawPending=false;updateFit(); });
}

function showPresets() {
  const container=$('#presets');
  presets.forEach((preset,index)=>{
    const button=document.createElement('button');
    button.className='preset';
    button.dataset.index=index;
    button.innerHTML='<span class="thumb" aria-hidden="true"><b>Aa</b><i></i><i></i></span><span class="preset-text"><strong></strong><small></small></span><span class="preset-check">'+icon('check')+'</span>';
    const thumb=button.querySelector('.thumb');
    thumb.style.setProperty('--thumb-bg',preset.thumb);
    thumb.style.setProperty('--thumb-fg',preset.fg||'#fff4de');
    thumb.style.setProperty('--thumb-mark',preset.mark||'transparent');
    thumb.style.setProperty('--thumb-font','"'+(preset.title.font||titleBase.font)+'", sans-serif');
    button.querySelector('strong').textContent=preset.name;
    button.querySelector('small').textContent=preset.note;
    button.onclick=()=>{
      state=applyPreset(state,index);
      syncPresets();
      syncOverlay();
      showTextControls();
      save();
      scheduleFit();
    };
    container.append(button);
  });
  $('#preset-count').textContent=presets.length;
  const filters=['#preset-all','#preset-new','#preset-projects'].map($);
  for(const filter of filters) {
    filter.onclick=()=>{
      for(const option of filters) setPressed(option,option===filter);
      const showProjects=filter.id==='preset-projects';
      container.hidden=showProjects;
      $('#project-presets-panel').hidden=!showProjects;
      if(!showProjects) container.querySelectorAll('.preset').forEach(button=>{
        button.hidden=filter.id==='preset-new' && Number(button.dataset.index)<firstNewPreset;
      });
      container.scrollTo(0,0);
    };
  }
  syncPresets();
}
function syncPresets() {
  document.querySelectorAll('#presets .preset').forEach((button)=>{
    const selected=Number(button.dataset.index)===state.index;
    button.classList.toggle('active',selected);
    button.setAttribute('aria-pressed',selected);
  });
}
function syncCopy() {
  for(const key of ['title','body']) {
    $('#'+key).value=state.copy[key];
    countCopy(key);
  }
  syncClearCopyButton();
}
function countCopy(key) {
  $('#'+key+'-count').textContent=Array.from(state.copy[key]).length+' 字符';
}
const batchSelect=$('#batch-select');
const batchDialog=$('#batch-dialog');
const batchInput=$('#batch-input');
const batchError=$('#batch-error');
const clearCopyDialog=$('#clear-copy-dialog');
let batchFileVersion=0;

function syncClearCopyButton() {
  $('#open-clear-copy').disabled=!Boolean(state.batch||state.copy.title||state.copy.body||batchInput.value);
}

function batchLabel(copy,index) {
  const summary=(copy.title.trim()||copy.body.trim()).replace(/\s+/gu,' ');
  const short=Array.from(summary).slice(0,52).join('');
  return (index+1)+'. '+(short||'空白文案')+(short.length<summary.length?'…':'');
}
function refreshBatchPicker() {
  const batch=state.batch;
  $('#batch-picker').hidden=!batch;
  $('#export-all').hidden=!batch?.entries.length;
  $('#example').hidden=Boolean(batch && batch.active>=0);
  $('#batch-count').textContent=batch ? batch.entries.length+' 条已导入' : '还没有批量文案';
  batchSelect.replaceChildren();
  syncPairingPanel();
  if(!batch) return;
  batchSelect.add(new Option('原有草稿','-1'));
  batch.entries.forEach((copy,index)=>batchSelect.add(new Option(batchLabel(copy,index),index)));
  batchSelect.value=batch.active;
  $('#batch-prev').disabled=batch.active<0;
  $('#batch-next').disabled=batch.active>=batch.entries.length-1;
}
function selectBatchCopy(index) {
  const batch=state.batch;
  if(!batch || index < -1 || index >= batch.entries.length) return;
  batch.active=index;
  const {title,body}=index<0 ? batch.draft : batch.entries[index];
  state.copy=index<0?{...batch.draft}:{title,body};
  syncCopy();
  refreshBatchPicker();
  showTextControls();
  if(!loadPairedBackground()&&pendingBackground) cancelPendingBackground();
  scheduleFit();
  return save();
}
function rememberActiveCopy() {
  const batch=state.batch;
  if(!batch) return;
  if(batch.active<0) batch.draft={...state.copy};
  else {
    Object.assign(batch.entries[batch.active],state.copy);
    batchSelect.options[batch.active+1].textContent=batchLabel(state.copy,batch.active);
  }
}
function activeBatchEntry() {
  return state.batch?.entries[state.batch.active];
}
function describeBackground(key) {
  return driveBackgrounds.get(key)?.label||driveImports.get(key)?.name||localBackgrounds.get(key)?.name||'';
}
function syncPairingPanel() {
  const batch=state.batch;
  const entry=activeBatchEntry();
  $('#batch-pair-panel').hidden=!batch;
  const source=$('#pair-source');
  source.options[0].disabled=!driveBackgrounds.size||Boolean(state.hideBuiltinBackgrounds);
  $('#pair-repeat').checked=state.repeatBackgrounds!==false;
  source.options[1].disabled=!localBackgrounds.size;
  source.options[2].disabled=!latestDriveImport.length;
  if(!source.selectedOptions.length||source.selectedOptions[0].disabled) {
    source.value=[...source.options].find(option=>!option.disabled)?.value||'';
  }
  $('#pair-in-order').disabled=!source.value;
  $('#batch-pair-note').textContent=!entry?'选择一条导入的文案开始配对':!entry.background?'未配对 · 选择一段背景可配给当前文案':
    describeBackground(entry.background)?('当前配对 · '+describeBackground(entry.background)):'本地背景待重新导入 · '+entry.backgroundName;
}
function pairEntry(entry,key) {
  if(!entry||!state.batch?.entries.includes(entry)) return;
  entry.background=key;
  entry.backgroundName=describeBackground(key);
  entry.backgroundPairMode='manual';
  syncPairingPanel();
  save();
}
function loadPairedBackground() {
  const key=activeBatchEntry()?.background;
  if(!key) return false;
  if(!describeBackground(key)) {
    cancelPendingBackground();
    media.pause();
    message('这条文案已配对本地视频，请重新导入同一个文件。');
    updatePlayer();
    return true;
  }
  selectBackground(key);
  return true;
}
$('#pair-repeat').onchange=event=>{
  state.repeatBackgrounds=event.target.checked;
  save();
};
$('#pair-in-order').onclick=()=>{
  if(!state.batch||exporting) return;
  const source=$('#pair-source').value;
  const backgrounds=source==='imported'?latestDriveImport:[...(source==='local'?localBackgrounds:driveBackgrounds).keys()];
  if(!backgrounds.length) return;
  const {entries,active}=state.batch;
  const repeat=state.repeatBackgrounds!==false;
  const count=repeat?entries.length:Math.min(entries.length,backgrounds.length);
  let reused=0,preserved=0;
  for(let index=0;index<count;index++){
    const entry=entries[index];
    if(entry.backgroundPairMode!=='order'&&describeBackground(entry.background)) {
      preserved++;
      continue;
    }
    const key=backgrounds[index%backgrounds.length];
    entry.background=key;
    entry.backgroundName=describeBackground(key);
    entry.backgroundPairMode='order';
    if(index>=backgrounds.length) reused++;
  }
  syncPairingPanel();
  if(active<0) selectBatchCopy(0);
  else {loadPairedBackground();save();}
  const status=$('#batch-status');
  status.hidden=false;
  const paired=entries.filter(entry=>describeBackground(entry.background)).length;
  const details=[];
  if(reused) details.push('循环补齐 '+reused+' 条');
  if(preserved) details.push('保留原配对 '+preserved+' 条');
  if(entries.length>paired) details.push('还有 '+(entries.length-paired)+' 条待配对');
  status.textContent='已配对 '+paired+' / '+entries.length+' 条'+(details.length?' · '+details.join(' · '):'');
};
batchSelect.onchange=()=>selectBatchCopy(Number(batchSelect.value));
$('#batch-prev').onclick=()=>selectBatchCopy(state.batch.active-1);
$('#batch-next').onclick=()=>selectBatchCopy(state.batch.active+1);
function showBatchError(message='') {
  batchError.hidden=!message;
  batchError.textContent=message;
}
$('#open-batch').onclick=()=>{
  showBatchError();
  batchDialog.showModal();
  batchInput.focus();
};
$('#batch-cancel').onclick=()=>batchDialog.close();
batchDialog.onclose=()=>{
  batchFileVersion++;
  $('#batch-submit').disabled=false;
};
batchInput.oninput=()=>{
  batchFileVersion++;
  $('#batch-submit').disabled=false;
  showBatchError();
  syncClearCopyButton();
};
$('#batch-file').onchange=async(event)=>{
  const file=event.target.files[0];
  event.target.value='';
  if(!file) return;
  const version=++batchFileVersion;
  showBatchError();
  $('#batch-submit').disabled=true;
  try {
    const content=await readCopyFile(file);
    if(version===batchFileVersion) {
      batchInput.value=content;
      syncClearCopyButton();
    }
  } catch {
    if(version===batchFileVersion) showBatchError('无法读取这个文件，请另存为 UTF-8 CSV 或直接粘贴两列表格。');
  } finally {
    if(version===batchFileVersion) $('#batch-submit').disabled=false;
  }
};
$('#batch-form').onsubmit=(event)=>{
  event.preventDefault();
  if($('#batch-submit').disabled) return;
  let entries;
  try { entries=parseCopyBatch(batchInput.value); }
  catch(error) { showBatchError(error.message);return; }
  state.batch??={draft:{...state.copy},entries:[],active:-1};
  const firstNew=state.batch.entries.length;
  state.batch.entries=state.batch.entries.concat(entries);
  const persisted=selectBatchCopy(firstNew);
  const status=$('#batch-status');
  status.hidden=false;
  status.textContent='已导入 '+entries.length+' 条文案'+(persisted?'':' · 浏览器无法保存，请在当前页面继续使用');
  batchInput.value='';
  batchDialog.close();
};
$('#open-clear-copy').onclick=()=>clearCopyDialog.showModal();
$('#cancel-clear-copy').onclick=()=>clearCopyDialog.close();
$('#confirm-clear-copy').onclick=()=>{
  batchFileVersion++;
  batchInput.value='';
  showBatchError();
  delete state.batch;
  state.copy={title:'',body:''};
  syncCopy();
  refreshBatchPicker();
  showTextControls();
  const persisted=save();
  const status=$('#batch-status');
  status.hidden=false;
  status.textContent=persisted?'已清空全部文案':'已清空当前页面的文案，浏览器未能保存这次更改';
  clearCopyDialog.close();
  $('#copy-title-fold').open=true;
  $('#title').focus();
  updateFit();
};
for(const key of ['title','body']) {
  $('#'+key).addEventListener('input',(event)=>{
    shiftSelectedWordColors(activeBatchEntry()||state.copy,key,state.copy[key],event.target.value);
    state.copy[key]=event.target.value;
    countCopy(key);
    rememberActiveCopy();
    syncWordColorControls();
    syncClearCopyButton();
    save();
    scheduleFit();
  });
}
$('#example').onclick=()=>{
  const [title,body]=presets[state.index].sample;
  state.copy={title,body};
  rememberActiveCopy();
  syncCopy();
  save();
  scheduleFit();
};

function setPressed(button,active) {
  button.classList.toggle('active',active);
  button.setAttribute('aria-pressed',active);
}
const tabs=document.querySelectorAll('[data-tab]');
function showEditorPanel(name) {
  for(const tab of tabs) {
    const open=tab.dataset.tab===name;
    setPressed(tab,open);
    tab.setAttribute('aria-expanded',open);
    $('#'+tab.getAttribute('aria-controls')).hidden=!open;
  }
  syncSceneHandles();
}
tabs.forEach(tab=>{
  tab.onclick=()=>showEditorPanel(tab.dataset.tab);
});
document.querySelectorAll('[data-collapse-panel]').forEach(button=>{
  button.onclick=()=>{
    showEditorPanel();
    document.querySelector('[data-tab="'+button.dataset.collapsePanel+'"]').focus();
  };
});
const layerButtons=document.querySelectorAll('[data-layer]');
layerButtons.forEach((button)=>{
  button.onclick=()=>{
    layer=button.dataset.layer;
    layerButtons.forEach((option)=>setPressed(option,option===button));
    showTextControls();
    scheduleFit();
  };
});
const textSettings=[
  {key:'font',label:'字体',groups:fontGroups},
  {key:'weight',label:'字重',options:{400:'常规',600:'半粗',700:'粗体',800:'特粗'}},
  {key:'size',label:'基础字号',min:18,max:180,unit:' px'},
  {key:'width',label:'文字宽度',min:65,max:100,unit:'%'},
  {key:'line',label:'行高',min:1,max:1.65,step:.01,unit:'×'},
  {key:'align',label:'对齐',options:{left:'左对齐',center:'居中',right:'右对齐'}},
  {key:'gradient',label:'文字填充',options:{none:'纯色',vertical:'上下渐变',horizontal:'左右渐变',diagonal:'斜向渐变'}},
  {key:'color',label:'文字颜色',color:true},
  {key:'gradientEnd',label:'渐变结束色',color:true,gradientOnly:true},
  {key:'stroke',label:'深色描边',min:0,max:8,step:.2,unit:' px'},
  {key:'mask',label:'底色模式',options:{none:'无底色',line:'逐行底色',joined:'逐行连底',block:'整段底色'}},
  {key:'maskColor',label:'底色颜色',color:true,maskOnly:true},
  {key:'maskOpacity',label:'底色不透明度',min:0,max:100,unit:'%',maskOnly:true},
  {key:'radius',label:'底色圆角',min:0,max:36,unit:' px',maskOnly:true}
];
function syncTextScope(entry,individual) {
  $('#text-scope').hidden=!entry;
  setPressed($('#text-scope-global'),!individual);
  setPressed($('#text-scope-entry'),individual);
  const layerName=layer==='title'?'标题':'正文';
  const adjusted=Boolean(Object.keys(entry?.textOverrides?.[layer]||{}).length);
  $('#text-scope-detail').textContent=individual
    ? (adjusted?'本条'+layerName+'有单独设置':'本条'+layerName+'沿用整批默认')
    : (adjusted?'当前预览的'+layerName+'使用单独设置':'整批文案的默认'+layerName+'样式');
  const reset=$('#reset-entry-text');
  reset.hidden=!individual;
  reset.disabled=!adjusted;
}
for(const scope of ['global','entry']) {
  $('#text-scope-'+scope).onclick=()=>{
    textScope=scope;
    showTextControls();
    updateFit();
  };
}
$('#reset-entry-text').onclick=()=>{
  const entry=activeBatchEntry();
  if(!entry?.textOverrides?.[layer]) return;
  delete entry.textOverrides[layer];
  if(!Object.keys(entry.textOverrides).length) delete entry.textOverrides;
  showTextControls();
  save();
  scheduleFit();
};
function showTextControls() {
  const container=$('#text-controls');
  const main=$('#text-main-controls');
  const masks=$('#text-mask-controls');
  const selectedLayer=layer;
  const entry=activeBatchEntry();
  const individual=Boolean(entry && textScope==='entry');
  const style=individual ? {...effectiveTextStyle(selectedLayer,entry)} : state[selectedLayer];
  syncTextScope(entry,individual);
  syncWordColorControls();
  main.replaceChildren();
  masks.replaceChildren();
  for(const setting of textSettings) {
    const {key,label,min,max,step,unit,options,groups,color,maskOnly,gradientOnly}=setting;
    const row=document.createElement('div');
    row.className=unit ? 'range-row' : 'control-row';
    row.hidden=Boolean(maskOnly && style.mask==='none'||gradientOnly && (!style.gradient||style.gradient==='none'));
    if(maskOnly) row.dataset.maskOnly='';
    if(gradientOnly) row.dataset.gradientOnly='';
    const caption=document.createElement('label');
    caption.textContent=key==='color'&&style.gradient&&style.gradient!=='none'?'渐变起始色':label;
    const control=document.createElement(options||groups?'select':'input');
    caption.htmlFor=control.id='setting-'+key;
    row.append(caption);
    if(options) for(const [value,name] of Object.entries(options)) control.add(new Option(name,value));
    if(groups) for(const {label,fonts} of groups) {
      const optgroup=document.createElement('optgroup');
      optgroup.label=label;
      for(const font of fonts) optgroup.append(new Option(fontLabels[font]||font,font));
      control.append(optgroup);
    }
    if(color) control.type='color';
    let output;
    if(unit) {
      control.type='range';
      control.min=min;
      control.max=max;
      control.step=step||1;
      output=document.createElement('output');
      output.textContent=style[key]+unit;
      row.append(output);
    }
    control.value=key==='mask'&&joinedRowMask(style)?'joined':style[key]??baseStyle[key];
    control.oninput=()=>{
      const value=unit||key==='weight' ? Number(control.value) : control.value;
      style[key]=value;
      if(key==='mask') style.join=false;
      if(individual) {
        const all=entry.textOverrides??={};
        const overrides=all[selectedLayer]??={};
        if(value===(state[selectedLayer][key]??baseStyle[key])) delete overrides[key];
        else overrides[key]=value;
        if(key==='mask') {
          if(state[selectedLayer].join) overrides.join=false;
          else delete overrides.join;
        }
        if(!Object.keys(overrides).length) delete all[selectedLayer];
        if(!Object.keys(all).length) delete entry.textOverrides;
        syncTextScope(entry,individual);
      }
      if(output) output.textContent=style[key]+unit;
      if(key==='mask') container.querySelectorAll('[data-mask-only]').forEach((element)=>{element.hidden=style.mask==='none';});
      if(key==='gradient') {
        const enabled=value!=='none';
        container.querySelector('[data-gradient-only]').hidden=!enabled;
        container.querySelector('label[for="setting-color"]').textContent=enabled?'渐变起始色':'文字颜色';
      }
      save();
      scheduleFit();
    };
    row.append(control);
    if(key==='mask'||maskOnly) masks.append(row);
    else main.append(row);
  }
}
function syncOverlay() {
  $('#overlay-on').checked=state.overlay.on;
  $('#overlay-scope').value=state.overlay.scope;
  $('#overlay-color').value=state.overlay.color;
  $('#overlay-opacity').value=state.overlay.opacity;
  $('#overlay-value').textContent=state.overlay.opacity+'%';
  $('#overlay-scope').disabled=$('#overlay-color').disabled=$('#overlay-opacity').disabled=!state.overlay.on;
  $('#video-fit').value=state.videoFit;
  $('#background-brightness').value=state.videoBrightness;
  $('#background-brightness-value').textContent=state.videoBrightness+'%';
  syncCopyPosition();
  $('#copy-ornament').value=state.composition.ornament;
}
function syncCopyPosition() {
  const room=Math.max(0,safe.h-(layout?.height||0));
  const percent=room?Math.round((layoutTop(layout)-safe.y)/room*100):0;
  $('#copy-position').value=percent;
  $('#copy-position-value').textContent=percent+'%';
}
for(const key of ['on','scope','color','opacity']) {
  $('#overlay-'+key).oninput=(event)=>{
    const input=event.target;
    state.overlay[key]=key==='on'?input.checked:key==='opacity'?Number(input.value):input.value;
    syncOverlay();
    save();
    render();
  };
}
$('#copy-position').oninput=(event)=>{
  state.composition.referenceTop=null;
  state.composition.position=Number(event.target.value)/100;
  syncOverlay();
  save();
  render();
};
const attributionDialog=$('#attribution-dialog');
const attributionInput=$('#attribution-input');
$('#open-attribution').onclick=()=>{
  attributionInput.value=state.attribution||attributionText;
  attributionDialog.showModal();
};
$('#cancel-attribution').onclick=()=>attributionDialog.close();
function setAttribution(text) {
  state.attribution=text.trim()||attributionText;
  save();
  render();
  attributionDialog.close();
}
$('#attribution-form').onsubmit=event=>{
  event.preventDefault();
  setAttribution(attributionInput.value);
};
$('#reset-attribution').onclick=()=>setAttribution(attributionText);
$('#copy-ornament').onchange=(event)=>{
  state.composition.ornament=event.target.value;
  save();
  scheduleFit();
};
$('#video-fit').onchange=(event)=>{state.videoFit=event.target.value;save();render();};
$('#background-brightness').oninput=(event)=>{
  state.videoBrightness=Number(event.target.value);
  $('#background-brightness-value').textContent=state.videoBrightness+'%';
  save();
  render();
};
$('#guides').onchange=(event)=>{state.guides=event.target.checked;syncGuides();save();};
function syncGuides() {
  const guide=$('#safe-box');
  $('#guides').checked=state.guides;
  for(const [edge,amount] of Object.entries(safeInsets)) guide.style[edge]=amount+'%';
  guide.hidden=!state.guides;
}

function formatTime(seconds) {
  const total=Math.max(0,Math.floor(seconds||0));
  return Math.floor(total/60)+':'+String(total%60).padStart(2,'0');
}
function updatePlayer() {
  const play=$('#play'), mute=$('#mute'), seek=$('#seek');
  play.disabled=mute.disabled=seek.disabled=!ready||exporting;
  const playLabel=media.paused?'播放':'暂停';
  const muteLabel=media.muted?'开启声音':'静音';
  play.innerHTML=icon(media.paused?'play':'pause');
  play.title=playLabel;
  play.setAttribute('aria-label',playLabel);
  mute.innerHTML=icon(media.muted?'mute':'volume');
  mute.title=muteLabel;
  mute.setAttribute('aria-label',muteLabel);
  $('#current').textContent=formatTime(media.currentTime);
  $('#duration').textContent=formatTime(ready?media.duration:0);
  seek.value=ready?media.currentTime/media.duration*1000:0;
  const pair=activeBatchEntry()?.background;
  $('#export').disabled=!fontsReady||!ready||exporting||!layout?.ok||Boolean(pendingBackground)||(pair&&pair!==activeBackground);
  document.body.classList.toggle('background-ready',ready);
  $('#final-play').hidden=!ready||exporting||!media.paused;
}
function message(value='') {
  const status=$('#media-status');
  status.hidden=!value;
  status.textContent=value;
  const finalStatus=$('#final-media-status');
  finalStatus.hidden=!value;
  finalStatus.textContent=value;
}
function setFinalView(enabled) {
  document.body.classList.toggle('final-preview',enabled);
  const button=$('#toggle-final-view');
  button.setAttribute('aria-pressed',enabled);
  button.textContent=enabled?'返回编辑':'成片预览';
}
$('#toggle-final-view').onclick=()=>{
  const enabled=!document.body.classList.contains('final-preview');
  setFinalView(enabled);
  const url=new URL(location.href);
  if(enabled) {
    url.searchParams.set('view','final');
    if(!ready&&driveBackgrounds.has('snow-05')&&!state.hideBuiltinBackgrounds&&!url.searchParams.has('background')&&!activeBatchEntry()?.background) url.searchParams.set('background','snow-05');
  } else url.searchParams.delete('view');
  history.replaceState(null,'',url);
  if(enabled&&!ready&&!loadPairedBackground()) loadLinkedBackground();
};
let lastPreviewFrame=0;
function animate(now=performance.now()) {
  animation=0;
  if(exporting) return;
  const playing=!media.paused&&!media.ended;
  const hasMotion=state.decorations.some(item=>item.animated);
  if(playing||!hasMotion||now-lastPreviewFrame>=31) {
    render();
    lastPreviewFrame=now;
  }
  if(playing||hasMotion) animation=requestAnimationFrame(animate);
}
function bindMedia() {
  const boundMedia=media;
  for(const event of ['loadeddata','canplay','play','playing','waiting','pause','volumechange','timeupdate','seeking','seeked','ended']) {
    boundMedia.addEventListener(event,(change)=>{
      if(media!==boundMedia) return;
      syncBackgroundMusic(change);
      updatePlayer();
      if(!exporting && !animation) animate();
    });
  }
  boundMedia.addEventListener('error',()=>{
    if(media!==boundMedia) return;
    ready=false;
    message('视频读取中断，请重新导入素材。');
    updatePlayer();
    render();
  });
}
function cancelPendingBackground() {
  mediaVersion++;
  disposePendingBackground?.();
  disposePendingBackground=null;
  pendingBackground='';
  syncBackgroundChoice(activeBackground);
  updatePlayer();
}
function loadVideo({url,name,objectUrl=false},key,entry) {
  if(exporting) return;
  cancelPendingBackground();
  const version=mediaVersion;
  pendingBackground=key;
  syncBackgroundChoice(key);
  updatePlayer();
  const candidate=document.createElement('video');
  candidate.preload='metadata';
  candidate.muted=media.muted;
  candidate.playsInline=true;
  message(objectUrl?'正在读取视频…':'正在加载云端背景视频…');
  function releaseCandidate() {
    clearTimeout(timer);
    candidate.onloadedmetadata=candidate.onerror=null;
    candidate.removeAttribute('src');
    candidate.load();
    if(objectUrl) URL.revokeObjectURL(url);
  }
  const finish=(success)=>{
    if(version!==mediaVersion) return;
    clearTimeout(timer);
    candidate.onloadedmetadata=candidate.onerror=null;
    pendingBackground='';
    disposePendingBackground=null;
    if(success && Number.isFinite(candidate.duration) && candidate.duration>0 && candidate.videoWidth) {
      media.pause();
      media.removeAttribute('src');
      media.load();
      if(mediaURL) URL.revokeObjectURL(mediaURL);
      media=candidate;
      media.preload='auto';
      mediaURL=objectUrl?url:'';
      mediaName=name;
      activeBackground=key;
      pairEntry(entry,key);
      syncBackgroundChoice(key);
      const address=new URL(location.href);
      if(objectUrl) address.searchParams.delete('background');
      else address.searchParams.set('background',key);
      history.replaceState(null,'',address);
      ready=true;
      bindMedia();
      syncBackgroundMusic();
      $('#file-label').textContent=name;
      $('#file-meta').textContent=media.videoWidth+' × '+media.videoHeight+' · '+formatTime(media.duration)+(objectUrl?'':' · 云端');
      message();
      updatePlayer();
      render();
      return;
    }
    releaseCandidate();
    syncBackgroundChoice(activeBackground);
    message('无法读取这段视频，请检查 Drive 分享权限或尝试 H.264 MP4。');
    updatePlayer();
  };
  const timer=setTimeout(()=>finish(false),25000);
  disposePendingBackground=releaseCandidate;
  candidate.onloadedmetadata=()=>finish(true);
  candidate.onerror=()=>finish(false);
  candidate.src=url;
}
function loadLinkedBackground(key=new URLSearchParams(location.search).get('background')) {
  if(driveBackgrounds.has(key)||driveImports.has(key)) {
    selectBackground(key);
  } else if(document.body.classList.contains('final-preview')) {
    message('请返回编辑选择背景视频。');
  }
}

function syncBackgroundChoice(key) {
  const select=$('#background-choice');
  select.value=key;
  $('#previous-background').disabled=select.selectedIndex<2;
  $('#next-background').disabled=select.selectedIndex>=select.options.length-1;
}
function selectBackground(key,assign=false) {
  if(!key||exporting||!describeBackground(key)) return;
  const entry=assign?activeBatchEntry():null;
  if(key===activeBackground&&ready) {
    cancelPendingBackground();
    pairEntry(entry,key);
    message();
    updatePlayer();
    return;
  }
  loadVideo(backgroundForKey(key),key,entry);
}
function backgroundForKey(key) {
  if(driveBackgrounds.has(key)) return {url:'assets/backgrounds/'+key+'.mp4',name:driveBackgrounds.get(key).name};
  if(driveImports.has(key)) {
    const asset=driveImports.get(key);
    const query=new URLSearchParams({id:asset.id});
    if(asset.resourceKey) query.set('resourceKey',asset.resourceKey);
    return {url:'/api/drive-video?'+query,name:asset.name};
  }
  const file=localBackgrounds.get(key);
  if(file) return {url:URL.createObjectURL(file),name:file.name,objectUrl:true};
}
function renderImportedBackgrounds() {
  const group=$('#imported-backgrounds');
  const keys=new Set([...latestDriveImport,...driveImports.keys()]);
  group.replaceChildren(...[...keys].map(key=>new Option(driveImports.get(key).name,key)));
  group.hidden=!driveImports.size;
  syncBackgroundChoice(pendingBackground||activeBackground);
  syncPairingPanel();
}
function initBackgroundPicker() {
  const select=$('#background-choice');
  select.options[0].disabled=true;
  const remote=document.createElement('optgroup');
  remote.label='Drive 雪景素材';
  remote.id='builtin-backgrounds';
  select.append(remote);
  for(const [id,label] of [['imported-backgrounds','导入的 Drive 视频'],['local-backgrounds','本次导入的本地视频']]){
    const group=document.createElement('optgroup');
    group.label=label;
    group.id=id;
    group.hidden=true;
    select.append(group);
  }
  select.onchange=()=>selectBackground(select.value,true);
  $('#previous-background').onclick=()=>selectBackground(select.options[select.selectedIndex-1]?.value,true);
  $('#next-background').onclick=()=>selectBackground(select.options[select.selectedIndex+1]?.value,true);
  renderBuiltinBackgrounds();
  renderImportedBackgrounds();
}
function renderBuiltinBackgrounds() {
  const group=$('#builtin-backgrounds');
  const shown=driveBackgrounds.size>0&&!state.hideBuiltinBackgrounds;
  group.replaceChildren(...(shown?[...driveBackgrounds].map(([key,asset])=>new Option(asset.label,key)):[]));
  group.hidden=!shown;
  $('#restore-demo-backgrounds').hidden=!driveBackgrounds.size||shown;
}
function resetBackgroundPreview() {
  media.pause();
  media.removeAttribute('src');
  media.load();
  if(mediaURL) URL.revokeObjectURL(mediaURL);
  mediaURL='';
  mediaName='';
  activeBackground='';
  ready=false;
  $('#file-label').textContent='导入背景视频';
  $('#file-meta').textContent='点击选择或拖入，可一次导入多段';
  const url=new URL(location.href);
  url.searchParams.delete('background');
  history.replaceState(null,'',url);
  syncBackgroundChoice('');
  updatePlayer();
  render();
}
const clearBackgroundDialog=$('#clear-background-dialog');
$('#open-clear-background').onclick=()=>clearBackgroundDialog.showModal();
$('#cancel-clear-background').onclick=()=>clearBackgroundDialog.close();
$('#confirm-clear-background').onclick=()=>{
  cancelPendingBackground();
  resetBackgroundPreview();
  localBackgrounds.clear();
  driveImports.clear();
  latestDriveImport=[];
  state.hideBuiltinBackgrounds=true;
  for(const entry of state.batch?.entries||[]) {
    delete entry.background;
    delete entry.backgroundName;
    delete entry.backgroundPairMode;
  }
  try {
    localStorage.removeItem('prayer-studio-drive-v1');
    if(editingProjectId) localStorage.setItem(suppressedProjectBackgroundKey,editingProjectId);
  } catch {}
  $('#local-backgrounds').replaceChildren();
  $('#local-backgrounds').hidden=true;
  renderBuiltinBackgrounds();
  renderImportedBackgrounds();
  refreshBatchPicker();
  save();
  clearBackgroundDialog.close();
  message('已清空当前背景和配对。');
};
$('#restore-demo-backgrounds').onclick=()=>{
  state.hideBuiltinBackgrounds=false;
  renderBuiltinBackgrounds();
  syncBackgroundChoice(activeBackground);
  syncPairingPanel();
  save();
};
function initDriveImport() {
  const dialog=$('#drive-import-dialog');
  const input=$('#drive-links');
  const submit=$('#submit-drive-import');
  const status=$('#drive-import-status');
  let importRequest;
  $('#open-drive-import').onclick=()=>{
    status.hidden=true;
    dialog.showModal();
    input.focus();
  };
  $('#cancel-drive-import').onclick=()=>dialog.close();
  dialog.onclose=()=>importRequest?.abort();
  $('#drive-import-form').onsubmit=async(event)=>{
    event.preventDefault();
    if(importRequest) return;
    const links=[...new Set(input.value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean))];
    if(!links.length) return;
    const controller=new AbortController();
    importRequest=controller;
    submit.disabled=true;
    status.hidden=false;
    status.textContent='正在读取 Drive 视频列表…';
    const candidates=new Map();
    const failures=[];
    try {
      for(const link of links){
        try {
          const response=await fetch('/api/drive-videos?'+new URLSearchParams({url:link}),{
            signal:controller.signal,
            headers:{Accept:'application/json'},
            cache:'no-store',
          });
          const contentType=response.headers.get('Content-Type')||'';
          if(!contentType.toLowerCase().startsWith('application/json')) {
            if([401,403].includes(response.status)) {
              throw new Error('本地服务没有返回 Drive 视频列表。请确认已从本地启动器打开控制台。');
            }
            throw new Error('导入接口没有返回视频列表（HTTP '+response.status+'）。请稍后重试。');
          }
          const result=await response.json().catch(()=>{
            throw new Error('导入接口返回的视频列表格式有误。请稍后重试。');
          });
          if(!response.ok) throw new Error(result.error||'Drive 暂时无法读取该链接。');
          result.files.forEach(file=>{
            const key='drive-'+file.id;
            candidates.set(key,{...file,key});
          });
        } catch(error) {
          if(controller.signal.aborted) return;
          failures.push(error.message);
        }
      }
      if(!candidates.size) {
        status.textContent=failures[0]||'没看到可导入的视频。';
        return;
      }
      for(const [key,file] of candidates) driveImports.set(key,file);
      latestDriveImport=[...candidates.keys()];
      try {
        localStorage.setItem('prayer-studio-drive-v1',JSON.stringify({assets:[...driveImports.values()],latest:latestDriveImport}));
      } catch {}
      renderImportedBackgrounds();
      $('#pair-source').value='imported';
      if(failures.length) {
        status.textContent='已读取 '+candidates.size+' 段视频，另有 '+failures.length+' 个链接未能读取。'+failures[0];
      } else {
        input.value='';
        dialog.close();
      }
      if(!activeBatchEntry()?.background) selectBackground(latestDriveImport[0]);
    } finally {
      importRequest=null;
      submit.disabled=false;
    }
  };
}
function addBackgroundFiles(files) {
  if(!files.length||exporting) return;
  const group=$('#local-backgrounds');
  let first;
  for(const file of files) {
    const key='local-'+JSON.stringify([file.name,file.size,file.lastModified]);
    first??=key;
    if(!localBackgrounds.has(key)) group.append(new Option(file.name,key));
    localBackgrounds.set(key,file);
  }
  group.hidden=false;
  syncPairingPanel();
  const desired=activeBatchEntry()?.background;
  if(!desired||!localBackgrounds.has(desired)) selectBackground(first);
  else loadPairedBackground();
}
$('#file').onchange=(event)=>{addBackgroundFiles(event.target.files);event.target.value='';};
const drop=$('#drop');
drop.ondragover=(event)=>{event.preventDefault();drop.classList.add('drag');};
drop.ondragleave=()=>drop.classList.remove('drag');
drop.ondrop=(event)=>{event.preventDefault();drop.classList.remove('drag');addBackgroundFiles(event.dataTransfer.files);};
$('#play').onclick=()=>{
  if(media.paused) media.play().catch(()=>message('无法播放此素材，请重新导入视频。'));
  else media.pause();
};
$('#final-play').onclick=()=>$('#play').click();
$('#mute').onclick=()=>{media.muted=!media.muted;};
$('#seek').oninput=(event)=>{if(ready) media.currentTime=Number(event.target.value)*media.duration/1000;};

function seekTo(time) {
  if(Math.abs(time-media.currentTime)<.001 && !media.seeking) return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const finish=(error)=>{
      clearTimeout(timer);
      media.removeEventListener('seeked',done);
      if(error) reject(error); else resolve();
    };
    const done=()=>finish();
    const timer=setTimeout(()=>finish(new Error('seek timeout')),5000);
    media.addEventListener('seeked',done,{once:true});
    media.currentTime=time;
  });
}
$('#export').onclick=()=>startVideoExport(false);
$('#export-all').onclick=()=>startVideoExport(true);
$('#dismiss-export-result').onclick=()=>hideExportResult();

showPresets();
showTextControls();
syncCopy();
refreshBatchPicker();
syncOverlay();
syncGuides();
initSceneEditor();
initBackgroundPicker();
initDriveImport();
initBackgroundMusic();
initCloudExport();
initProjectPresets();
initGroupExport();
initWordColors();
setFinalView(new URLSearchParams(location.search).get('view')==='final');
updateFit();
restoreActiveProjectAssets().then(previousBackground=>{
  if(!loadPairedBackground()) {
    const linked=new URLSearchParams(location.search).get('background');
    if(linked) loadLinkedBackground(linked);
    else if(previousBackground&&!activeBackground) selectBackground(previousBackground);
    else loadLinkedBackground();
  }
});
prepareLayoutFonts();
