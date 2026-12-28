/* 내보내기: 늘 원본 파일을 새로 읽어 원본 해상도로 만든다. 원본 파일은 읽기만 한다.
   큰 사진도 다룰 수 있게 작은 조각으로 나눠 읽고, 계산과 JPG 만들기는 따로 도는 작업 공간(Worker)에 맡긴다 */
"use strict";
/* ---------- JPG 만들기 (한 띠씩 받아 이어 쓴다) ---------- */
function jpegWriter(W,H,quality){
  const ZZ=[0,1,8,16,9,2,3,10,17,24,32,25,18,11,4,5,12,19,26,33,40,48,41,34,27,20,13,6,7,14,21,28,35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63];
  const QY=[16,11,10,16,24,40,51,61,12,12,14,19,26,58,60,55,14,13,16,24,40,57,69,56,14,17,22,29,51,87,80,62,18,22,37,56,68,109,103,77,24,35,55,64,81,104,113,92,49,64,78,87,103,121,120,101,72,92,95,98,112,100,103,99];
  const QC=[17,18,24,47,99,99,99,99,18,21,26,66,99,99,99,99,24,26,56,99,99,99,99,99,47,66,99,99,99,99,99,99].concat(Array(32).fill(99));
  const sc=quality<50?5000/quality:200-quality*2,q=t=>t.map(v=>Math.max(1,Math.min(255,Math.floor((v*sc+50)/100)))),qy=q(QY),qc=q(QC);
  const af=[1,1.387039845,1.306562965,1.175875602,1,.785694958,.5411961,.275899379],div=t=>Float64Array.from(t,(v,i)=>1/(v*af[i>>3]*af[i&7]*8)),dy=div(qy),dc=div(qc);
  const DCY=[[0,1,5,1,1,1,1,1,1,0,0,0,0,0,0,0],[0,1,2,3,4,5,6,7,8,9,10,11]],DCC=[[0,3,1,1,1,1,1,1,1,1,1,0,0,0,0,0],[0,1,2,3,4,5,6,7,8,9,10,11]];
  const hex=s=>s.match(/../g).map(v=>parseInt(v,16));
  const ACY=[[0,2,1,3,3,2,4,3,5,5,4,4,0,0,1,125],hex("01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa")];
  const ACC=[[0,2,1,2,4,4,3,4,7,5,4,4,0,1,2,119],hex("0001020311040521310612415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa".replace(" ",""))];
  const huff=([n,v])=>{const c=new Uint32Array(256),l=new Uint8Array(256);let k=0,code=0;for(let i=0;i<16;i++){for(let j=0;j<n[i];j++){c[v[k]]=code++;l[v[k++]]=i+1}code<<=1}return{c,l}};
  const hy=huff(DCY),hc=huff(DCC),ay=huff(ACY),ac=huff(ACC);
  let out=new Uint8Array(1<<20),n=0,acc=0,cnt=0;const parts=[];
  const byte=b=>{if(n===out.length){parts.push(out);out=new Uint8Array(1<<20);n=0}out[n++]=b};
  const put=(v,l)=>{while(l>0){const t=Math.min(l,16);l-=t;acc=acc<<t|(v>>>l&(1<<t)-1);cnt+=t;while(cnt>=8){cnt-=8;const b=acc>>>cnt&255;byte(b);if(b===255)byte(0);acc&=(1<<cnt)-1}}};
  const seg=(m,d)=>{byte(255);byte(m);byte(d.length+2>>8);byte(d.length+2&255);d.forEach(byte)};
  seg(0xdb,[0,...ZZ.map(i=>qy[i]),1,...ZZ.map(i=>qc[i])]);
  seg(0xc0,[8,H>>8,H&255,W>>8,W&255,3,1,0x22,0,2,0x11,1,3,0x11,1]);
  seg(0xc4,[0,...DCY[0],...DCY[1],0x10,...ACY[0],...ACY[1],1,...DCC[0],...DCC[1],0x11,...ACC[0],...ACC[1]]);
  seg(0xda,[3,1,0,2,0x11,3,0x11,0,63,0]);
  const B=new Float64Array(64),K=new Int32Array(64),pass=(o,s)=>{ // 8점 DCT (AAN)
    const a=B[o],b=B[o+s],c=B[o+2*s],d=B[o+3*s],e=B[o+4*s],f=B[o+5*s],g=B[o+6*s],h=B[o+7*s];
    const t0=a+h,t7=a-h,t1=b+g,t6=b-g,t2=c+f,t5=c-f,t3=d+e,t4=d-e,u0=t0+t3,u3=t0-t3,u1=t1+t2,u2=t1-t2,z1=(u2+u3)*.707106781;
    B[o]=u0+u1;B[o+4*s]=u0-u1;B[o+2*s]=u3+z1;B[o+6*s]=u3-z1;
    const v0=t4+t5,v1=t5+t6,v2=t6+t7,z5=(v0-v2)*.382683433,z2=.5411961*v0+z5,z4=1.306562965*v2+z5,z3=v1*.707106781,z11=t7+z3,z13=t7-z3;
    B[o+5*s]=z13+z2;B[o+3*s]=z13-z2;B[o+s]=z11+z4;B[o+7*s]=z11-z4};
  const num=(v)=>{let a=v<0?-v:v,l=0;while(a){l++;a>>=1}return l};
  const block=(D,pred,hd,ha)=>{for(let i=0;i<64;i+=8)pass(i,1);for(let i=0;i<8;i++)pass(i,8);
    for(let i=0;i<64;i++){const j=ZZ[i];K[i]=Math.round(B[j]*D[j])}
    const df=K[0]-pred,l=num(df);put(hd.c[l],hd.l[l]);if(l)put(df<0?df+(1<<l)-1:df,l);
    let last=63;while(last&&!K[last])last--;let run=0;
    for(let i=1;i<=last;i++){const v=K[i];if(!v){run++;continue}while(run>15){put(ha.c[240],ha.l[240]);run-=16}const s=num(v),y=run<<4|s;put(ha.c[y],ha.l[y]);put(v<0?v+(1<<s)-1:v,s);run=0}
    if(last<63)put(ha.c[0],ha.l[0]);return K[0]};
  let py=0,pb=0,pr=0;const Y=new Float64Array(256),U=new Float64Array(64),V=new Float64Array(64);
  return{
    rows(D,h){ // D: 너비 W, 높이 h의 RGBA. 마지막 띠가 아니면 h는 16의 배수
      for(let y=0;y<h;y+=16)for(let x=0;x<W;x+=16){U.fill(0);V.fill(0);
        for(let j=0;j<16;j++){const yy=Math.min(h-1,y+j)*W;for(let i=0;i<16;i++){const p=(yy+Math.min(W-1,x+i))*4,r=D[p],g=D[p+1],b=D[p+2],k=(j>>1)*8+(i>>1);
          Y[j*16+i]=.299*r+.587*g+.114*b-128;U[k]+=(-.168736*r-.331264*g+.5*b)/4;V[k]+=(.5*r-.418688*g-.081312*b)/4}}
        for(let k=0;k<4;k++){const o=(k>>1)*128+(k&1)*8;for(let j=0;j<8;j++)for(let i=0;i<8;i++)B[j*8+i]=Y[o+j*16+i];py=block(dy,py,hy,ay)}
        B.set(U);pb=block(dc,pb,hc,ac);B.set(V);pr=block(dc,pr,hc,ac)}
    },
    end(){if(cnt)put((1<<8-cnt)-1,8-cnt);byte(255);byte(0xd9);parts.push(out.slice(0,n));return parts} // 앞의 시작 표시(FFD8)는 따로 붙인다
  };
}
function exportWorker(){ // 작업 공간에서 도는 부분
  let J,T,job,strip;
  onmessage=e=>{const d=e.data;
    if(d.job){job=d.job;F=job.F;T=tables(job.C);J=jpegWriter(job.W,job.H,95);return}
    if(d.tile){const{S,x,y,w,h}=d.tile,{W,H,box,m,map}=job,b={x:box.x+box.w*x/W,y:box.y+box.h*y/H,w:box.w*w/W,h:box.h*h/H};
      if(!strip||strip.length!==W*h*4)strip=new Uint8ClampedArray(W*h*4);
      const a=new Uint8ClampedArray(w*h*4),o=new Uint8ClampedArray(w*h*4);warp(S,a,w,h,0,h,m,b,lensOf(job.C));color(a,o,w,h,0,h,T,map,[x/W,y/H,w/W,h/H],b);
      for(let j=0;j<h;j++)strip.set(o.subarray(j*w*4,(j+1)*w*4),(j*W+x)*4);return}
    if(d.row){if(job.stamp)layStamp(strip,job.W,d.y,d.row,job.stamp);J.rows(strip,d.row);postMessage("ok")}
    if(d.end)postMessage(J.end())};
}
const WORK=()=>{ // 화면과 같은 계산 함수를 그대로 옮겨 쓴다
  const use={matrix,fwd,inv,warp,tap,curve5,layStamp,lin,gam,smooth,tables,noise,grainAt,color,jpegWriter};
  return`"use strict";const RAD=Math.PI/180;let F=1;const FILM=${JSON.stringify(FILM)};const lensOf=${lensOf};${Object.entries(use).map(([k,f])=>`const ${k}=${f};`).join("\n")}(${exportWorker})()`};
/* 원본의 한 부분을 읽는다. 사진 방향, 돌리기, 지운 자리까지 반영한 좌표를 쓴다 */
const spins=(n,w,h)=>{let M=new DOMMatrix();for(let i=0;i<(n%4+4)%4;i++){M=new DOMMatrix([0,1,-1,0,h,0]).multiply(M);[w,h]=[h,w]}return{M,w,h}};
async function openOriginal(item){
  const file=await fileOf(item),o=await read(file),im=o.im,N=spins(o.spin+turns,im.naturalWidth,im.naturalHeight),I=N.M.inverse(),pieces=[];
  if(!RAW.test(file.name)){const a=new Uint8Array(await file.slice(0,3e6).arrayBuffer()),d=a[0]===0xff&&a[1]===0xd8&&sofSize(a);if(d&&d.w*d.h>im.naturalWidth*im.naturalHeight*1.01)throw full0("줄여서 읽힘")} // 브라우저가 몰래 줄여서 열었는지 확인
  for(const f of fixes){const b=await f.ready,p=await decode(b),sp=spins(turns-f.t,f.W,f.H),k=N.w/sp.w;pieces.push({p,f,k,M:new DOMMatrix([k,0,0,N.h/sp.h,0,0]).multiply(sp.M)})}
  const read1=(x,y,w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;const t=c.getContext("2d",{willReadFrequently:true});t.fillStyle="#fff";t.fillRect(0,0,w,h);
    const a=I.transformPoint(new DOMPoint(x,y)),b=I.transformPoint(new DOMPoint(x+w,y+h)),sx=Math.round(Math.min(a.x,b.x)),sy=Math.round(Math.min(a.y,b.y)),sw=Math.round(Math.abs(a.x-b.x)),sh=Math.round(Math.abs(a.y-b.y));
    const back=new DOMMatrix([1,0,0,1,-x,-y]);t.imageSmoothingEnabled=false;t.setTransform(back.multiply(N.M));t.drawImage(im,sx,sy,sw,sh,sx,sy,sw,sh);
    for(const q of pieces){const f=q.f,u=q.M.transformPoint(new DOMPoint(f.x,f.y)),v=q.M.transformPoint(new DOMPoint(f.x+f.w,f.y+f.h));if(Math.max(u.x,v.x)<x||Math.min(u.x,v.x)>x+w||Math.max(u.y,v.y)<y||Math.min(u.y,v.y)>y+h)continue;
      t.imageSmoothingEnabled=Math.abs(q.k-1)>1e-6;t.imageSmoothingQuality="high";t.setTransform(back.multiply(q.M));t.drawImage(q.p,f.x,f.y,f.w,f.h)}
    const d=t.getImageData(0,0,w,h);c.width=c.height=1;return d.data};
  // 큰 사진이 하얗거나 까맣게 읽히지 않았는지 몇 곳을 견줘 본다
  let odd=0;for(const[u,v]of[[.5,.5],[.2,.2],[.8,.2],[.2,.8],[.8,.8]]){const s=Math.max(8,Math.round(N.w/40)),a=read1(Math.round(N.w*u-s/2),Math.round(N.h*v-s/2),s,s),r=src.width/N.w,z=Math.max(4,Math.round(s*r)),b=src.getContext("2d").getImageData(Math.round(src.width*u-z/2),Math.round(src.height*v-z/2),z,z).data,
    av=d=>{let t=0;for(let i=0;i<d.length;i+=4)t+=d[i]+d[i+1]+d[i+2];return t/d.length*4/3};if(Math.abs(av(a)-av(b))>25)odd++}
  if(odd>2)throw full0("빈 그림");
  return{w:N.w,h:N.h,read:read1,done(){im.src=""}};
}
const full0=t=>Object.assign(Error(t),{full:true});
function sofSize(a){for(let p=2;p+9<a.length&&a[p]===0xff;){const t=a[p+1];if(t===0xff){p++;continue}if(t>=0xc0&&t<=0xc2)return{h:a[p+5]<<8|a[p+6],w:a[p+7]<<8|a[p+8]};if(t===0xda)return null;p+=2+(a[p+2]<<8|a[p+3])}return null}
/* 지금 작업대에 올라와 있는 사진(item)을 만든다. small: 원본 크기가 안 될 때 사용자가 허락하면 줄인 크기로 */
async function make(tell=say,item=now,small=false,check=()=>{}){
  const m=matrix(A),box=frameBox(m),map=overall(m,box).map;
  const O=small?{w:src.width,h:src.height,read:(x,y,w,h)=>src.getContext("2d").getImageData(x,y,w,h).data,done(){}}:await openOriginal(item).catch(e=>{throw e.full||e.unread?e:full0(e.message)});
  const L=Math.max(O.w,O.h);
  if(!crop&&!ratio&&KEYS.every(k=>!A[k]))Object.assign(box,{x:-O.w/L/2,y:-O.h/L/2,w:O.w/L,h:O.h/L}); // 자르거나 돌리지 않았으면 원본과 가로세로가 한 점도 다르지 않게
  const W=Math.max(1,Math.round(box.w*L)),H=Math.max(1,Math.round(box.h*L)),url=URL.createObjectURL(new Blob([WORK()],{type:"text/javascript"})),w=new Worker(url);
  let ok,no;w.onmessage=e=>ok(e.data);w.onerror=e=>no(full0(e.message));const reply=()=>new Promise((a,b)=>{ok=a;no=b});
  try{
    await check();w.postMessage({job:{W,H,F,C:{...C},m,box,map,stamp:stampPixels(W,H)}});
    const TW=512,TH=256,Z=lensOf(C),pad=2+(Z?Math.ceil(L*(Z.soft+Z.ca*1.6)):0); // pad: 렌즈 느낌은 옆의 점까지 읽는다
    for(let y=0;y<H;y+=TH){const h=Math.min(TH,H-y);
      for(let x=0;x<W;x+=TW){await check();const n=Math.min(TW,W-x),q=[[0,0],[1,0],[1,1],[0,1]].map(p=>inv(m,box.x+box.w*(x+n*p[0])/W,box.y+box.h*(y+h*p[1])/H)),X=q.map(p=>p[0]*L+O.w/2),Y=q.map(p=>p[1]*L+O.h/2);
        const a=Math.max(0,Math.min(O.w-2,Math.floor(Math.min(...X))-pad)),b=Math.max(0,Math.min(O.h-2,Math.floor(Math.min(...Y))-pad)),c=Math.max(a+2,Math.min(O.w,Math.ceil(Math.max(...X))+pad)),d=Math.max(b+2,Math.min(O.h,Math.ceil(Math.max(...Y))+pad)),data=O.read(a,b,c-a,d-b);
        w.postMessage({tile:{S:{w:c-a,h:d-b,data,L,cx:O.w/2-a,cy:O.h/2-b},x,y,w:n,h}},[data.buffer])}
      const r=reply();w.postMessage({row:h,y});await r;tell(`사진을 만드는 중입니다… ${Math.round((y+h)/H*100)}%`,true)}
    const r=reply();w.postMessage({end:1});const parts=await r,head=[new Uint8Array([0xff,0xd8])];
    if(exif)try{head.push(writeExif(exif,false).seg)}catch(e){} // 위치 정보는 언제나 뺀다
    return{file:new File([...head,...parts],name+"_보정.jpg",{type:"image/jpeg"}),W,H};
  }finally{w.terminate();URL.revokeObjectURL(url);O.done()}
}
/* 만든 사진을 사진 앱(아이폰)이나 다운로드 폴더로 넘긴다 */
const canShare=f=>IOS&&!FRAMED&&!!navigator.canShare?.({files:f});
async function handOver(outs,many=""){
  const share=canShare(outs),one=outs.length===1;let why="";
  if(IOS&&!share){if(!one)why="이 화면에서는 한꺼번에 저장할 수 없어 파일로 내려받습니다.";else{if($("result").src)URL.revokeObjectURL($("result").src);$("result").src=URL.createObjectURL(made=outs[0]);$("bat").close();$("done").showModal();return null}}
  if(share&&navigator.userActivation?.isActive!==false)try{await navigator.share({files:outs});return true}catch(e){if(e.name==="AbortError"){if(one)return false;why="저장하지 않고 닫았습니다. 다시 하려면 아래 버튼을 누르세요."}}
  if(!share&&one){download(outs);return true}
  for(;;){
    box2((one?"사진이 준비됐습니다":`${outs.length}장이 준비됐습니다`)+many,why||(share?`아래 버튼을 누르고 ‘${one?"이미지 저장":outs.length+"개의 이미지 저장"}’을 고르세요.`:"아래 버튼을 누르면 다운로드 폴더에 저장됩니다."),share?"사진 앱에 저장":"내려받기",one?"닫기":"그만하기");
    if(!await answer())return false;
    if(!share){await download(outs);return true}
    try{await navigator.share({files:outs});return true}catch(e){why=e.name==="AbortError"?"저장하지 않고 닫았습니다. 다시 하려면 아래 버튼을 누르세요.":"저장 창이 열리지 않았습니다. 다시 눌러 보세요."}}
}
async function download(outs){for(const f of outs){const a=document.createElement("a"),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4);if(outs.length>1)await new Promise(r=>setTimeout(r,250))}}
let saving=false,made=null;
/* 저장할 사진 미리 만들기: 보정하다 손을 떼고 잠시 있으면 조용히 만들어 두어, 저장을 누르면 공유 창이 바로 뜬다. 화면을 만지면 멈추고 양보한다 */
let early=null,preT=0;
const same=j=>!!j&&!j.stop&&j.item===now&&j.key===stamp()&&j.px.length===fixes.length&&j.px.every((p,k)=>p===fixes[k].ready);
function stopPre(){clearTimeout(preT);if(early&&!early.o)early.stop=true}
function armPre(){clearTimeout(preT);preT=setTimeout(startPre,900)}
function startPre(){
  if(!src||!now||saving||opening||filling||comparing||stroke||drag||pull||daubs.length||framed()||tab==="fix"||tab==="crop"||fingers.size||!$("gal").hidden||document.hidden||document.querySelector("dialog[open]"))return;
  if(!touched(snap())||full&&full.w*full.h>26e6||same(early))return; // 보정하지 않은 사진과 아주 큰 사진은 누를 때 만든다
  const j=early={item:now,key:stamp(),px:fixes.map(f=>f.ready),stop:false,loud:false,o:null};
  j.done=make((t,k)=>{if(j.loud)say(t,k)},now,false,async()=>{if(!j.loud)await later(0);if(j.stop)throw Error("멈춤")}).then(o=>{if(!j.stop&&same(j))return j.o=o;j.stop=true;return null}).catch(()=>{j.stop=true;return null});
}
async function makeNow(){ // 미리 만든 것이 있으면 그것을, 만드는 중이면 마저 기다려서, 없으면 새로
  clearTimeout(preT);if(same(early)){const j=early;j.loud=true;const o=j.o||await j.done;if(o)return o}
  const j={item:now,key:stamp(),px:fixes.map(f=>f.ready),stop:false},o=await make();j.o=o;if(same(j))early=j;return o}
const onDown=e=>!!e.target.closest?.("#down");
for(const t of["pointerdown","keydown"])addEventListener(t,e=>{if(!onDown(e))stopPre()},true);
for(const t of["pointerup","pointercancel","keyup","input","change"])addEventListener(t,e=>{if(onDown(e))return;if(t==="input"||t==="change")stopPre();armPre()},true);
document.addEventListener("visibilitychange",()=>document.hidden?stopPre():armPre());
$("down").onclick=async()=>{ // 누르면 바로: 원본 크기로 만들어 위치 정보를 빼고 사진 앱으로
  if(saving||!src)return;saving=true;$("ed").inert=true;compare(false);render();
  try{
    let o;try{o=await makeNow()}catch(e){
      if(e.unread)throw e;say("");box2("원본 크기로 만들지 못했습니다",`이 휴대폰에서는 이 사진을 원본 크기로 처리할 수 없습니다. ${src.width}×${src.height} 크기로 줄여서 저장할까요?`,"줄여서 저장","저장하지 않기");
      if(!await answer()){say("저장하지 않았습니다.");return}$("bat").close();o=await make(say,now,true)}
    say("");const r=await handOver([o.file]);if(r!==null)say(r?`${o.W}×${o.H} 크기로 ${IOS?"사진 앱에 넘겼습니다":"다운로드 폴더에 저장했습니다"}. 위치 정보는 뺐습니다.`:"저장하지 않았습니다.");
  }catch(e){say("사진을 만들지 못했습니다. 다른 앱을 닫고 다시 해 보세요.")}
  finally{$("bat").close();saving=false;$("ed").inert=!$("gal").hidden}
};
$("close").onclick=()=>$("done").close();$("keep").onclick=()=>download([made]);
/* 선택한 사진 여러 장 한꺼번에 */
const box2=(t,m,go,no)=>{$("bt").textContent=t;$("bm").textContent=m;$("bgo").hidden=!go;$("bgo").textContent=go||"";$("bno").textContent=no;if(!$("bat").open)$("bat").showModal()};
const answer=()=>new Promise(r=>{$("bgo").onclick=()=>r(true);$("bno").onclick=()=>r(false);$("bat").oncancel=e=>{e.preventDefault();r(false)}});
async function each(items,title,work){ // 한 장씩 처리하고, 멈추면 거기까지만
  let stop=false;const fail=[];$("bp").hidden=false;$("bp").max=items.length;$("bp").value=0;
  answer().then(()=>{stop=true;$("bno").textContent="멈추는 중"});
  for(const[n,i]of items.entries()){
    if(stop)break;box2(title,`${n+1} / ${items.length}`,"","그만하기");await rest();
    try{await bring(i);await work(i)}catch(e){fail.push(i)}
    $("bp").value=n+1}
  $("bp").hidden=true;return{stop,fail};
}
async function together(job){ // 다른 사진 열기와 겹치지 않게
  if(opening||!chosen.size)return;
  const l=files.filter(i=>chosen.has(i));let free;opening=new Promise(r=>free=r);
  try{await job(l)}finally{release();crop=null;$("bat").close();opening=null;free();setPicking(false)}
}
const PACK=20; // 공유 창에 한 번에 넘길 사진 수
$("saveall").onclick=()=>together(async l=>{
  let did=0,bad=0,big=0;
  for(let at=0;at<l.length;at+=PACK){
    const part=l.slice(at,at+PACK),outs=[],names=new Set(),many=l.length>PACK?` (${at+1}~${at+part.length} / ${l.length})`:"";
    const{stop,fail}=await each(part,"사진을 만드는 중입니다"+many,async i=>{let f;try{f=(await make(()=>{},i)).file}catch(e){if(e.full)big++;throw e}let n=f.name;for(let k=2;names.has(n);k++)n=f.name.replace(/\.jpg$/,`_${k}.jpg`);names.add(n);outs.push(n===f.name?f:new File([f],n,{type:f.type}))});
    bad+=fail.length;if(stop)break;if(!outs.length)continue;
    const r=await handOver(outs,many);if(!r)break;did+=outs.length;
  }
  setTimeout(()=>say([did&&`${did}장을 저장했습니다. ${IOS?"사진 앱":"다운로드 폴더"}에서 확인하세요.`,bad&&(big?`${bad}장은 원본 크기로 만들지 못해 저장하지 않았습니다. 하나씩 열어 저장해 보세요.`:`${bad}장은 만들지 못했습니다.`)].filter(Boolean).join(" ")||"저장하지 않았습니다."));
});
$("autoall").onclick=()=>together(async l=>{
  const old=[];
  const{fail}=await each(l,"자동 보정하는 중입니다",async i=>{old.push([i,i.edit,i.thumb,i.ar]);renderPlain();C={...autoColor(),date:C.date,when:C.when};look="자동";await keepEdits()});
  if(!old.length)return;
  box2(`${old.length}장을 자동 보정했습니다`,(fail.length?`${fail.length}장은 열지 못했습니다. `:"")+"사진을 하나씩 열어 더 다듬을 수 있습니다.","확인","되돌리기");
  if(await answer())return;
  for(const[i,e,t,a]of old){i.edit=e;i.thumb=t;i.ar=a;tile(i);if(i.saved)await store("readwrite",x=>{x.put(infoOf(i))}).catch(()=>{})}
});
