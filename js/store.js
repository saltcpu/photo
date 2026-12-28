/* 상태, 원본과 보정값 보관, 사진 읽기 */
"use strict";
const $=id=>document.getElementById(id);
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
const TOUCH=matchMedia("(pointer:coarse)").matches, PREVIEW=TOUCH?1000:1400, DETECT=900;
const MAXPX=IOS?16.7e6:TOUCH?25e6:50e6; // 아이폰 브라우저가 다룰 수 있는 그림 크기에 한계가 있음
const FRAMED=self!==top; // Claude 페이지 안에서는 아이폰 공유 창을 띄울 수 없다
const KEYS=["roll","pitch","yaw"], LIMIT={roll:45,pitch:30,yaw:30};
const GEO=[["pitch","위아래 원근",30],["yaw","좌우 원근",30]];
const COL=[["exp","밝기"],["con","대비"],["hl","밝은 부분"],["sh","어두운 부분"],["temp","따뜻함"],["tint","색조"],["vib","생동감"],["sat","채도"],["clar","또렷함"],["vig","가장자리 어둡게"],["grain","그레인 양"],["gsize","크기"],["grough","거칠기"]];
const GROUP={light:["exp","con","hl","sh"],color:["temp","tint","vib","sat"],fx:["clar","vig"],grain:["grain","gsize","grough"]};
const DEF={gsize:25,grough:50}; // 0이 아닌 처음 값. 그레인 양이 0이면 아무 효과가 없다
const LOOKS=[["원본",{}],["자동",null],["포지티브",{film:"pos",con:26,hl:-16,sh:-10,sat:12,vib:10,clar:24,vig:24,grain:14,gsize:12,grough:45}],["네거티브",{film:"neg",con:-14,hl:-22,sh:14,sat:-22,temp:4,grain:16,gsize:30,grough:55}],
  ["빈티지디카",{film:"ccd",exp:8,con:20,hl:22,sh:-8,temp:-12,tint:3,vib:18,sat:14,clar:-6}],["플래시스냅",{film:"flash",exp:8,con:22,hl:18,sh:-10,temp:-6,vib:20,sat:8,clar:12}],["맑게",{exp:12,con:10,hl:-20,sh:20,temp:-6,vib:30,clar:10}],["따뜻하게",{exp:6,hl:-15,sh:12,temp:28,tint:4,vib:15}],
  ["차분하게",{con:-15,hl:-25,sh:20,sat:-25,temp:-4}],["필름",{con:12,hl:-35,sh:25,temp:12,tint:-6,sat:-15,clar:-10}],["흑백",{con:25,hl:-10,sh:10,sat:-100,clar:20}]];
const RATIO=[["원본",0],["자유",-1],["1:1",1],["4:5",4/5],["9:16",9/16],["16:9",16/9]];
/* film: 필름·디카 느낌의 이름(render.js의 FILM). date: 날짜 각인 모양(0은 없음). when: 직접 고친 날짜 */
const zeroC=()=>({...Object.fromEntries(COL.map(c=>[c[0],DEF[c[0]]||0])),film:"",date:0,when:""}), colored=c=>!!c.film||COL.some(([k])=>!(k in DEF)&&c[k]), zeroA=()=>({roll:0,pitch:0,yaw:0});
let src=null,prev=null,name="사진",exif=null,segs=null,guides=[],base=null,drag=null,drawing=false,comparing=false;
let view=null; // 자르기 화면에서 사진을 키워 보는 정도와 자리
let zoom={k:1,x:0,y:0},zooming=false,whole=null,fixes=[],stroke=null,tool="spot",daubs=[],filling=false; // 확대한 정도와 가운데 자리, 지운 자리들
let full=null; // 원본의 크기(돌리기 전)
let crop=null,pressing=false,plain=false,prevMul=1; // crop: 직접 정한 자르기 틀
let A=zeroA(),C=zeroC(),ratio=0,look="원본",mode="",turns=0,files=[],now=null,tab="adj",opened="",past=[],mini=null,frame=null,cache=null,out=null;

/* 되돌리기: 바꾸기 직전의 상태를 쌓아 둔다 */
const snap=()=>({A:{...A},C:{...C},ratio,look,mode,turns,guides:[...guides],base,crop:crop&&{...crop},fixes,F});
const mark=()=>{past.push(snap());if(past.length>60)past.shift()};

/* ---------- 촬영 정보(날짜·위치) 옮겨 담기 ---------- */
function cleanExif(seg){
  const e=new DataView(seg.buffer),le=e.getUint16(10)===0x4949,p=10+e.getUint32(14,le);
  if(p+2>seg.length)return null;const c=e.getUint16(p,le);if(p+2+c*12+4>seg.length)return null;
  for(let k=0;k<c;k++){const q=p+2+k*12;if(e.getUint16(q,le)===0x112){seg.orient=e.getUint16(q+8,le);e.setUint16(q+8,1,le)}} // 방향: 이미 바로 세움
  e.setUint32(p+2+c*12,0,le); // 옛 미리보기 그림은 뺀다
  return seg;
}
function readExif(buf){
  const d=new DataView(buf);if(d.byteLength<16)return null;
  if(d.getUint32(4)===0x66747970){ // 아이폰 HEIC
    const a=new Uint8Array(buf);
    for(let i=a.indexOf(0x45);i>=0&&i+20<a.length;i=a.indexOf(0x45,i+1)){
      if(d.getUint32(i)!==0x45786966||d.getUint16(i+4)!==0)continue;
      const o=d.getUint32(i+6);if(o!==0x49492a00&&o!==0x4d4d002a)continue;
      const n=Math.min(65000,a.length-i),seg=new Uint8Array(n+4);
      seg.set([0xff,0xe1,n+2>>8,n+2&255]);seg.set(a.subarray(i,i+n),4);return cleanExif(seg)}
    return null}
  if(d.getUint16(0)!==0xffd8)return null;
  for(let i=2;i+4<d.byteLength;){const t=d.getUint16(i),n=d.getUint16(i+2);
    if((t&0xff00)!==0xff00||t===0xffda)return null;
    if(t===0xffe1&&n>16&&i+2+n<=d.byteLength&&d.getUint32(i+4)===0x45786966){
      return cleanExif(new Uint8Array(buf.slice(i,i+2+n)))}
    i+=2+n}
  return null;
}

// 저장할 촬영 정보를 새로 쓴다. 아래에 적힌 항목만 옮기므로 그 밖의 정보는 따라가지 않는다
const KEEP0=[0x10e,0x10f,0x110,0x112,0x132,0x13b,0x8298], KEEP1=[0x829a,0x829d,0x8822,0x8827,0x9000,0x9003,0x9004,0x9010,0x9011,0x9012,0x9201,0x9202,0x9203,0x9204,0x9205,0x9207,0x9208,0x9209,0x920a,0x9290,0x9291,0x9292,0xa001,0xa402,0xa403,0xa405,0xa406,0xa433,0xa434];
const UNIT=[0,1,1,2,4,8,1,1,2,4,8,4,8];
function writeExif(seg,withGps){
  const d=new DataView(seg.buffer),le=d.getUint16(10)===0x4949,at=o=>{const a=[],p=10+o;
    for(let k=0,c=d.getUint16(p,le);k<c;k++){const q=p+2+k*12,type=d.getUint16(q+2,le),n=d.getUint32(q+4,le),len=(UNIT[type]||0)*n;
      if(!len||len>4000)continue;const from=len>4?10+d.getUint32(q+8,le):q+8;if(from+len>seg.length)continue;
      a.push({tag:d.getUint16(q,le),type,n,v:seg.slice(from,from+len)})}
    return a};
  const root=at(d.getUint32(14,le)),sub=t=>{const e=root.find(x=>x.tag===t);if(!e||e.v.length!==4)return[];try{return at(new DataView(e.v.buffer).getUint32(0,le))}catch(x){return[]}};
  const gps=sub(0x8825),a=root.filter(e=>KEEP0.includes(e.tag)),b=sub(0x8769).filter(e=>KEEP1.includes(e.tag)),g=withGps?gps:[];
  const size=x=>x.reduce((s,e)=>s+12+(e.v.length>4?e.v.length+(e.v.length&1):0),6),ptr=tag=>({tag,type:4,n:1,v:new Uint8Array(4)});
  const pb=b.length?ptr(0x8769):null,pg=g.length?ptr(0x8825):null;if(pb)a.push(pb);if(pg)a.push(pg);
  const ob=8+size(a),og=ob+(pb?size(b):0),end=og+(pg?size(g):0);
  if(pb)new DataView(pb.v.buffer).setUint32(0,ob,le);if(pg)new DataView(pg.v.buffer).setUint32(0,og,le);
  const o=new Uint8Array(10+end),w=new DataView(o.buffer);
  w.setUint16(0,0xffe1);w.setUint16(2,8+end);w.setUint32(4,0x45786966);w.setUint16(10,le?0x4949:0x4d4d);w.setUint16(12,42,le);w.setUint32(14,8,le);
  const put=(x,s)=>{x.sort((m,n)=>m.tag-n.tag);w.setUint16(10+s,x.length,le);let data=s+6+x.length*12;
    x.forEach((e,i)=>{const q=12+s+i*12;w.setUint16(q,e.tag,le);w.setUint16(q+2,e.type,le);w.setUint32(q+4,e.n,le);
      if(e.v.length>4){w.setUint32(q+8,data,le);o.set(e.v,10+data);data+=e.v.length+(e.v.length&1)}else o.set(e.v,q+8)})};
  put(a,8);if(pb)put(b,ob);if(pg)put(g,og);
  return{seg:o,had:gps.length>0};
}

// 35mm로 환산한 초점거리에서 F를 구한다. 없으면 0
function lens(seg,w,h){try{const d=new DataView(seg.buffer),le=d.getUint16(10)===0x4949,find=(o,t)=>{const p=10+o;for(let k=0,c=d.getUint16(p,le);k<c;k++)if(d.getUint16(p+2+k*12,le)===t)return p+2+k*12;return 0};
  const e=find(d.getUint32(14,le),0x8769),q=e&&find(d.getUint32(e+8,le),0xa405),f=q?d.getUint16(q+8,le):0;return f>=10&&f<=600?f/43.27*Math.hypot(1,Math.min(w,h)/Math.max(w,h)):0}catch(x){return 0}}

// 화면에 보여 줄 촬영 정보. d의 at 자리에서 시작하는 TIFF 묶음을 읽는다
function shotInfo(d,at){
  const o={},le=d.getUint16(at)===0x4949;if(!le&&d.getUint16(at)!==0x4d4d)return o;
  const ifd=(p,f)=>{p+=at;for(let k=0,c=d.getUint16(p,le);k<c&&p+14+k*12<=d.byteLength;k++){const q=p+2+k*12,type=d.getUint16(q+2,le),n=d.getUint32(q+4,le),len=(UNIT[type]||0)*n,v=len>4?at+d.getUint32(q+8,le):q+8;if(!len||v+len>d.byteLength)continue;
    try{f(d.getUint16(q,le),{int:()=>type===3?d.getUint16(v,le):d.getUint32(v,le),text:()=>new TextDecoder().decode(new Uint8Array(d.buffer,d.byteOffset+v,Math.min(len,200))).split("\0")[0].trim(),
      real:()=>type===10?d.getInt32(v,le)/d.getInt32(v+4,le):type===5?d.getUint32(v,le)/d.getUint32(v+4,le):NaN})}catch(e){}}};
  let sub=0;ifd(d.getUint32(at+4,le),(t,x)=>{if(t===0x10f)o.make=x.text();if(t===0x110)o.model=x.text();if(t===0x132)o.saved=x.text();if(t===0x8769)sub=x.int();if(t===0x8825)o.gps=true});
  if(sub)ifd(sub,(t,x)=>{if(t===0x829a)o.time=x.real();if(t===0x829d)o.f=x.real();if(t===0x8827)o.iso=x.int();if(t===0x9003)o.date=x.text();if(t===0x9204)o.bias=x.real();if(t===0x920a)o.mm=x.real();if(t===0xa405)o.mm35=x.int();if(t===0xa434)o.lens=x.text()});
  return o;
}
function kindOf(a,name){ // 이름이 아니라 파일 내용으로 형식을 알아낸다
  const ext=(name.split(".").pop()||"").toUpperCase(),s=(i,n)=>String.fromCharCode(...a.subarray(i,i+n));
  if(RAW.test(name))return`RAW (${ext})`;if(a[0]===0xff&&a[1]===0xd8)return"JPG";if(s(1,3)==="PNG")return"PNG";if(s(4,4)==="ftyp")return/avif|avis/.test(s(8,4))?"AVIF":"HEIC";if(s(8,4)==="WEBP")return"WEBP";if(s(0,3)==="GIF")return"GIF";return name.includes(".")?ext:"알 수 없음"}

/* ---------- 카메라 원본(RAW) 안에 든 JPG 꺼내기 ---------- */
const RAW=/\.(cr2|cr3|crw|nef|nrw|arw|srf|sr2|dng|raf|rw2|orf|pef|srw|3fr|iiq|rwl|erf|mos)$/i, PHOTO=/\.(jpe?g|png|webp|hei[cf]|hif|gif|bmp|tiff?|avif)$/i;
function jpegAt(a,i){ // i에서 시작하는 JPG의 크기와 끝 위치
  let p=i+2,w=0,h=0;
  while(p+9<a.length){
    if(a[p]!==0xff)return null;const t=a[p+1];if(t===0xff){p++;continue}
    if(t<0xc0||t===0xd8||t===0xd9||t===0xc3)return null;
    const n=a[p+2]<<8|a[p+3];if(n<2)return null;
    if(t>=0xc0&&t<=0xc2){h=a[p+5]<<8|a[p+6];w=a[p+7]<<8|a[p+8]}
    p+=2+n;
    if(t===0xda){if(!w||!h)return null;
      for(p=a.indexOf(0xff,p);p>=0&&p+1<a.length;p=a.indexOf(0xff,p+1))if(a[p+1]===0xd9)return{i,w,h,end:p+2};
      return null}
  }
  return null;
}
function biggestJpeg(a){
  let best=null;
  for(let i=a.indexOf(0xff);i>=0;i=a.indexOf(0xff,i)){
    const j=a[i+1]===0xd8&&a[i+2]===0xff?jpegAt(a,i):null;
    if(j&&(!best||j.w*j.h>best.w*best.h))best=j;
    i=j?j.end:i+1}
  return best;
}
function rawOrient(a){
  let o=0;const d=new DataView(a.buffer);
  if(d.getUint32(4)===0x66747970){ // 캐논 CR3
    o=-1;for(let i=a.indexOf(0x43);i>=0&&i<1e6&&i+20<a.length;i=a.indexOf(0x43,i+1))if(d.getUint32(i)===0x434d5431){o=i+4;break}
    if(o<0)return 1}
  const m=d.getUint16(o);if(m!==0x4949&&m!==0x4d4d)return 1;
  const le=m===0x4949,p=o+d.getUint32(o+4,le);if(p+2>a.length)return 1;
  for(let k=0,c=d.getUint16(p,le);k<c&&p+14+k*12<=a.length;k++)if(d.getUint16(p+2+k*12,le)===0x112)return d.getUint16(p+10+k*12,le);
  return 1;
}

/* ---------- 열기와 저장 ---------- */
const free=c=>{if(c&&c.getContext)c.width=c.height=1}; // 다 쓴 그림판은 바로 비운다. 아이폰은 모두 합쳐 384MB까지만 쓸 수 있다
const later=ms=>new Promise(r=>setTimeout(r,ms));
async function decode(blob){for(let n=0;;n++){const url=URL.createObjectURL(blob);try{const im=new Image();im.src=url;await im.decode();return im}catch(e){if(n)throw e;await later(150)}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}}}
const patchOf=f=>f.data?new Blob([f.data],{type:"image/png"}):f.blob;
function turn(s){const c=document.createElement("canvas");c.width=s.height;c.height=s.width;const x=c.getContext("2d");x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(s,0,0);x.setTransform(1,0,0,1,0,0);s.width=s.height=1;return c}

/* ---------- 모든 사진: 가져온 사진을 이 기기 안(브라우저 저장소)에만 보관 ----------
   info에는 목록에 필요한 것만, file에는 원본을 따로 넣어 목록이 빨리 열리게 한다 */
const connect=()=>new Promise((ok,no)=>{const q=indexedDB.open("photo",1);
  q.onupgradeneeded=()=>{q.result.createObjectStore("info",{keyPath:"id"});q.result.createObjectStore("file")};
  q.onsuccess=()=>{q.result.onclose=()=>{db=null};ok(q.result)};q.onerror=()=>no(q.error)});
let db=connect();db.catch(()=>{});
async function store(mode,work){ // 아이폰은 앱이 뒤에 가 있는 동안 저장소 연결을 끊기도 한다. 그러면 새로 이어서 한 번 더 한다
  try{return await store1(mode,work)}catch(e){if(!/InvalidState|Unknown/.test(e?.name))throw e;db=null;await later(120);return store1(mode,work)}}
async function store1(mode,work){db??=connect();const mine=db;let d;try{d=await mine}catch(e){if(db===mine)db=null;throw e}return new Promise((ok,no)=>{const t=d.transaction(["info","file"],mode);const q=work(t.objectStore("info"),t.objectStore("file"));
  t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error||Object.assign(Error("abort"),{name:"UnknownError"}))})}
const infoOf=i=>({id:i.id,name:i.name,size:i.size,ar:i.ar,thumb:i.thumb,edit:i.edit,fav:!!i.fav});
const fileOf=async i=>i.file||await store("readonly",(a,f)=>f.get(i.id));
const touched=e=>!!e&&(KEYS.some(k=>Math.abs(e.A[k])>.05)||colored(e.C)||!!e.C.date||!!e.ratio||!!e.turns||!!e.crop||!!e.fixes?.length);
const small=c=>{const k=Math.min(1,720/Math.max(c.width||c.naturalWidth,c.height||c.naturalHeight)),n=document.createElement("canvas");
  n.width=Math.max(1,Math.round((c.naturalWidth||c.width)*k));n.height=Math.max(1,Math.round((c.naturalHeight||c.height)*k));
  const x=n.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,n.width,n.height);x.imageSmoothingQuality="high";x.drawImage(c,0,0,n.width,n.height);return n};
async function setThumb(i,c){const ar=c.width/c.height,b=await new Promise(r=>c.toBlob(r,"image/jpeg",.82));c.width=c.height=1;if(b){i.thumb=b;i.ar=ar;tile(i)}}
function renderPlain(){plain=true;render();plain=false} // 자르기 화면이어도 완성된 모습으로 그린다
let clean=""; // 마지막으로 읽거나 보관한 보정값. 그대로면 다시 보관하지 않는다
const stamp=()=>JSON.stringify([A,C,ratio,look,mode,turns,guides,base,crop,F,fixes.map(f=>[f.t,f.x,f.y,f.w,f.h,f.W,f.H])]);
function keepEdits(){ // 지금 고치던 내용과 보정된 작은 그림을 남긴다. 보관했으면 true, 못 했으면 false
  if(!now||!src)return Promise.resolve();
  const p=keep1();now.keeping=p;return p;
}
function keep1(){
  const i=now;compare(false);const key=stamp();if(i.saved&&key===clean)return Promise.resolve(true);renderPlain();i.edit=snap();const left=torn;
  const wait=[];i.edit.fixes=fixes.map(({t,x,y,w,h,W,H,ready})=>{const o={t,x,y,w,h,W,H};wait.push(ready.then(async b=>{o.blob=b;try{o.data=await b.arrayBuffer()}catch(e){}}));return o}).concat(left);
  return setThumb(i,small($("pic"))).then(()=>Promise.all(wait)).then(()=>{if(i.saved&&!i.gone&&files.includes(i))return store("readwrite",a=>{a.put(infoOf(i))}).then(()=>{if(now===i)clean=key;return true})}).catch(()=>false);
}
// 원본(file)에 쓰는 곳은 처음 넣는 add 한 곳뿐. add는 이미 있는 것을 덮어쓰지 못한다
const drop=l=>store("readwrite",(a,f)=>{for(const i of l){a.delete(i.id);f.delete(i.id)}});
function setPrev(q){const k=Math.min(1,PREVIEW*q/Math.max(src.width,src.height));prevMul=q;
  prev=shrink(Math.max(1,Math.round(src.width*k)),Math.max(1,Math.round(src.height*k)));cache=whole=null}
let torn=[]; // 읽지 못한 지운 자리. 버리지 않고 그대로 간직한다
function release(){stopPre();early=null;clean="";free(src);if(now)for(const f of fixes)f.px=null;now=src=prev=cache=whole=mini=exif=null;segs=null;fixes=[];past=[];kept=null} // 다음 사진을 열기 전에 앞 사진의 메모리를 비운다
function useSource(c){if(src!==c)free(src);src=c;zoom={k:1,x:0,y:0};view=null;daubs=[];setPrev(1);segs=null;guides=[];A=zeroA();mode="";mini=null}
async function read(file){ // 사진 파일 → 그림, 돌릴 횟수, 촬영 정보
  let info="",got=null,im,spin=1,buf;const soon=!RAW.test(file.name)&&!(/\.(hei[cf]|hif)$/i.test(file.name)&&!file.type)&&decode(file);if(soon)soon.catch(()=>{}); // 촬영 정보를 읽는 동안 그림도 함께 연다
  try{buf=await file.arrayBuffer()}catch(e){throw Object.assign(Error("read"),{unread:true})}
  if(RAW.test(file.name)){
    const a=new Uint8Array(buf),j=biggestJpeg(a);
    if(j&&j.w*j.h>3e5){const part=buf.slice(j.i,j.end);try{im=await decode(new Blob([part],{type:"image/jpeg"}));got=readExif(part);if(!got?.orient)spin=rawOrient(a);info=`RAW 안에 든 JPG를 열었습니다 (${j.w}×${j.h}).`}catch(e){im=null}}
  }
  if(!im){im=await(soon||decode(new Blob([buf],{type:"image/heic"})));try{got=readExif(buf)}catch(e){}}
  return{im,got,info,spin:{3:2,6:1,8:3}[spin]||0};
}
function takeEdit(e){({A,C,ratio,look,mode,turns,guides,base,crop=null}=e?{...e,A:{...e.A},C:{...zeroC(),...e.C},guides:[...e.guides]}:{A:zeroA(),C:zeroC(),ratio:0,look:"원본",mode:"",turns:0,guides:[],base:null})}
async function bring(item,tight=1){ // 사진과 그 사진의 보정 값을 작업대에 올린다. tight: 메모리가 모자랄 때 작업용 그림을 줄이는 정도
  release();const file=await fileOf(item);if(!file)throw Object.assign(Error("원본 없음"),{lost:true});
  const o=await read(file),im=o.im,w=im.naturalWidth,h=im.naturalHeight;o.dim=o.spin%2?{w:h,h:w}:{w,h};const k=Math.min(1,Math.sqrt(MAXPX*tight/(w*h)));
  let c=document.createElement("canvas");c.width=Math.floor(w*k);c.height=Math.floor(h*k);
  const x=c.getContext("2d");if(!x){free(c);throw Error("메모리 부족")}x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality="high";x.drawImage(im,0,0,c.width,c.height);im.src="";
  const e=item.edit;
  let at=0;const to=k=>{for(;at%4!==k;at++)c=turn(c)},done=[];for(let n=o.spin;n>0;n--)c=turn(c);
  const bad=[];let again;for(const f of e?.fixes||[]){ // 지운 자리를 차례대로 다시 얹는다
    let p=null,blob=patchOf(f);try{p=await decode(blob)}catch(x){ // 켜 둔 동안 못 읽게 됐으면 저장소에서 새로 꺼내 본다
      try{again??=await store("readonly",a=>a.get(item.id));const g=again?.edit?.fixes?.find(g=>g.t===f.t&&g.x===f.x&&g.y===f.y&&g.w===f.w&&g.h===f.h);blob=patchOf(g);p=await decode(blob)}catch(y){bad.push(f);continue}}
    to(f.t);const a=c.width/f.W,b=c.height/f.H,g={t:f.t,x:Math.round(f.x*a),y:Math.round(f.y*b),w:Math.max(1,Math.round(f.w*a)),h:Math.max(1,Math.round(f.h*b)),W:c.width,H:c.height,ready:Promise.resolve(blob)},z=c.getContext("2d");
    g.px=z.getImageData(g.x,g.y,g.w,g.h);z.drawImage(p,g.x,g.y,g.w,g.h);done.push(g)}
  to(e?.turns||0);
  useSource(c);fixes=done;torn=bad;if(bad.length)o.info=[o.info,`지운 자리 ${bad.length}곳은 불러오지 못했습니다. 그 자리는 다시 지워 주세요.`].filter(Boolean).join(" ");full=o.dim;now=item;exif=o.got;readShotAt();past=[];name=item.name.replace(/\.[^.]+$/,"")||"사진";
  takeEdit(e);
  const f=o.got?lens(o.got,c.width,c.height):0;lensKnown=!!f;F=e&&KEYS.some(k=>e.A[k])?e.F||.85:f||PHONE;clean=bad.length?"":stamp(); // 예전에 맞춰 둔 사진은 그때 값 그대로
  return o;
}
