"use strict";
/* ---------- 잡티 제거: 둘레와 가장 비슷한 자리를 찾아 옮겨 심고 밝기를 이어 붙인다 ---------- */
let brush=14;
$("size").innerHTML='<div class="sl"><label for="bs">붓 크기</label><input type="range" id="bs" min="4" max="50" value="14"><output for="bs" id="bv" style="text-align:right">14</output></div><div id="wipe" hidden><button id="wno">다시 칠하기</button><button id="wgo" class="k">칠한 곳 지우기</button></div>';
$("bs").oninput=e=>{brush=+e.target.value;$("bv").textContent=brush;if(frame){const b=frame;stroke=[[b.cw/2,b.ch/2]];overlay();stroke=null}};$("bs").onchange=()=>overlay();
function swap(f){const x=src.getContext("2d"),k=x.getImageData(f.x,f.y,f.w,f.h);x.putImageData(f.px,f.x,f.y);f.px=k}
function setFixes(t){ // 지운 자리 목록을 t로 바꾼다. 돌리기 전에 지운 것은 그때 방향으로 돌려서 바꾼다
  let n=0,at=turns;while(n<fixes.length&&n<t.length&&fixes[n]===t[n])n++;
  const l=[...fixes.slice(n).reverse(),...t.slice(n)],to=k=>{for(;at!==k;at=(at+1)%4)src=turn(src)};
  for(const f of l){to(f.t);swap(f)}to(turns);fixes=t;if(l.length){setPrev(prevMul);mini=null}
}
function addFix(x,y,w,h,px){ // px: 새 그림(ImageData)
  mark();const f={t:turns,x,y,w,h,W:src.width,H:src.height,px},c=document.createElement("canvas");c.width=w;c.height=h;
  const old=src.getContext("2d").getImageData(x,y,w,h).data,q=new ImageData(new Uint8ClampedArray(px.data),w,h); // 실제로 바뀐 점만 남기고 나머지는 비워 둔다
  for(let i=0;i<old.length;i+=4)q.data[i+3]=old[i]===px.data[i]&&old[i+1]===px.data[i+1]&&old[i+2]===px.data[i+2]?0:255;
  c.getContext("2d").putImageData(q,0,0);
  f.ready=new Promise(r=>c.toBlob(b=>{free(c);r(b)},"image/png"));
  setFixes([...fixes,f]);paint();
}
const segDist=(P,x,y)=>{let d=1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[i+1]||a,u=b[0]-a[0],v=b[1]-a[1],l=u*u+v*v,t=l?Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*v)/l)):0;d=Math.min(d,(x-a[0]-u*t)**2+(y-a[1]-v*t)**2)}return Math.sqrt(d)};
function healStroke(s){
  if(!frame)return;const{m,box,cw,ch}=frame,L=Math.max(src.width,src.height),to=p=>{const q=inv(m,box.x+p[0]/cw*box.w,box.y+p[1]/ch*box.h);return[q[0]*L+src.width/2,q[1]*L+src.height/2]};
  const a=to(s[0]),b=to([s[0][0]+1,s[0][1]]),r=Math.max(2,brush*Math.hypot(a[0]-b[0],a[1]-b[1]));
  const P=[a];for(const p of s.slice(1)){const q=to(p),l=P.at(-1),d=Math.hypot(q[0]-l[0],q[1]-l[1]);for(let i=1;i<=d/r;i++)P.push([l[0]+(q[0]-l[0])*i*r/d,l[1]+(q[1]-l[1])*i*r/d])}
  const g=Math.max(3,r*.4),pad=Math.ceil(r*7+g+4),X=P.map(p=>p[0]),Y=P.map(p=>p[1]),x0=Math.max(0,Math.floor(Math.min(...X)-pad)),y0=Math.max(0,Math.floor(Math.min(...Y)-pad)),w=Math.min(src.width,Math.ceil(Math.max(...X)+pad))-x0,h=Math.min(src.height,Math.ceil(Math.max(...Y)+pad))-y0;
  if(w<8||h<8)return;
  const im=src.getContext("2d").getImageData(x0,y0,w,h),Q=P.map(p=>[p[0]-x0,p[1]-y0]),bad=new Uint8Array(w*h);
  for(const q of Q)for(let y=Math.max(0,Math.floor(q[1]-r));y<=Math.min(h-1,q[1]+r);y++)for(let x=Math.max(0,Math.floor(q[0]-r));x<=Math.min(w-1,q[0]+r);x++)if((x-q[0])**2+(y-q[1])**2<=r*r)bad[y*w+x]=1;
  for(let i=0;i<Q.length;i+=2)patch(im.data,w,h,bad,Q.slice(i,i+3),r,g); // 길게 그은 자리는 짧게 나눠 차례로
  const e=Math.ceil(r+g+1),bx=Math.max(0,Math.floor(Math.min(...X)-e)-x0),by=Math.max(0,Math.floor(Math.min(...Y)-e)-y0),bw=Math.min(w,Math.ceil(Math.max(...X)+e)-x0)-bx,bh=Math.min(h,Math.ceil(Math.max(...Y)+e)-y0)-by;
  if(bw<1||bh<1)return;const cut=new ImageData(bw,bh);for(let y=0;y<bh;y++)cut.data.set(im.data.subarray(((y+by)*w+bx)*4,((y+by)*w+bx+bw)*4),y*bw*4);
  addFix(x0+bx,y0+by,bw,bh,cut);
}
function patch(D,w,h,bad,P,r,g){
  const X=P.map(p=>p[0]),Y=P.map(p=>p[1]),e=r+g,ax=Math.max(0,Math.floor(Math.min(...X)-e)),ay=Math.max(0,Math.floor(Math.min(...Y)-e)),bx=Math.min(w-1,Math.ceil(Math.max(...X)+e)),by=Math.min(h-1,Math.ceil(Math.max(...Y)+e)),bw=bx-ax+1,bh=by-ay+1;
  if(bw<1||bh<1)return;
  const dist=new Float32Array(bw*bh),ring=[],core=[],step=Math.max(1,Math.floor(Math.sqrt(bw*bh/3000)));
  for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const d=dist[y*bw+x]=segDist(P,x+ax,y+ay);if(x%step||y%step||d>e)continue;
    if(d<=r)core.push(x+ax,y+ay);else if(!bad[(y+ay)*w+x+ax])ring.push(x+ax,y+ay)}
  let best=null,bs=1e18;const span=Math.max(bw,bh)/2;
  if(ring.length)for(const far of[1,1.35,1.8,2.4])for(let a=0;a<32;a++){
    const t=(a+far)*Math.PI/16,R=(r+span)*far,ox=Math.round(Math.cos(t)*R),oy=Math.round(Math.sin(t)*R);let ok=true,n=0;const u=[0,0,0],q=[0,0,0];let ls=0,lq=0;
    for(let i=0;i<ring.length;i+=2){const x=ring[i]+ox,y=ring[i+1]+oy;if(x<0||y<0||x>=w||y>=h||bad[y*w+x]){ok=false;break}
      const p=(ring[i+1]*w+ring[i])*4,k=(y*w+x)*4;for(let c=0;c<3;c++){const d=D[p+c]-D[k+c];u[c]+=d;q[c]+=d*d}const l=D[k]*.3+D[k+1]*.59+D[k+2]*.11;ls+=l;lq+=l*l;n++}
    if(!ok)continue;const mean=ls/n,sd=Math.sqrt(Math.max(0,lq/n-mean*mean));let odd=0,cn=0;
    for(let i=0;i<core.length;i+=2){const x=core[i]+ox,y=core[i+1]+oy;if(x<0||y<0||x>=w||y>=h||bad[y*w+x]){ok=false;break}
      const k=(y*w+x)*4,d=Math.abs(D[k]*.3+D[k+1]*.59+D[k+2]*.11-mean)-2.2*sd-4;if(d>0)odd+=d*d;cn++} // 옮겨 올 자리에도 잡티가 있으면 피한다
    if(!ok)continue;
    let sc=odd/(cn||1)*6;for(let c=0;c<3;c++){const v=u[c]/n;sc+=q[c]/n-v*v+.12*v*v}
    sc*=1+.05*far;if(sc<bs){bs=sc;best=[ox,oy]}}
  const o=best?(best[1]*w+best[0])*4:0;
  // 둘레에서 잰 밝기·색 차이를 안쪽으로 매끄럽게 퍼뜨린다
  const z=Math.max(1,Math.ceil(Math.max(bw,bh)/72)),gw=Math.ceil(bw/z)+1,gh=Math.ceil(bh/z)+1,G=new Float32Array(gw*gh*3),N=new Float32Array(gw*gh);let av=[0,0,0],an=0;
  for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const i=(y+ay)*w+x+ax,d=dist[y*bw+x];if(d<=r||d>e||bad[i])continue;const j=(y/z|0)*gw+(x/z|0);
    const k=i*4+o;if(best&&(x+ax+best[0]<0||x+ax+best[0]>=w||k<0||k+2>=D.length))continue;
    for(let c=0;c<3;c++){const v=D[i*4+c]-(best?D[k+c]:0);G[j*3+c]+=v;av[c]+=v}N[j]++;an++}
  if(!an)return;av=av.map(v=>v/an);
  for(let j=0;j<N.length;j++)for(let c=0;c<3;c++)G[j*3+c]=N[j]?G[j*3+c]/N[j]:av[c];
  for(let it=0;it<160;it++)for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const j=y*gw+x;if(N[j]>0)continue;
    for(let c=0;c<3;c++){const v=G[j*3+c],a=x?G[j*3-3+c]:v,b=x<gw-1?G[j*3+3+c]:v,t=y?G[(j-gw)*3+c]:v,f=y<gh-1?G[(j+gw)*3+c]:v;G[j*3+c]=v+1.7*((a+b+t+f)/4-v)}}
  const fill=[];
  for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const d=dist[y*bw+x],i=(y+ay)*w+x+ax;if(d>e||d>r&&bad[i])continue;const al=d<=r?1:1-smooth(r,r+g*.8,d);if(al<=0)continue;
    const X=Math.max(0,Math.min(gw-1.001,(x+.5)/z-.5)),Y=Math.max(0,Math.min(gh-1.001,(y+.5)/z-.5)),xi=X|0,yi=Y|0,fx=X-xi,fy=Y-yi,j=(yi*gw+xi)*3,k=i*4+o;if(best&&(k<0||k+2>=D.length))continue;
    const v=[i,al];for(let c=0;c<3;c++)v.push((best?D[k+c]:0)+(G[j+c]*(1-fx)+G[j+3+c]*fx)*(1-fy)+(G[j+gw*3+c]*(1-fx)+G[j+gw*3+3+c]*fx)*fy);fill.push(v)}
  for(const[i,al,...v]of fill){for(let c=0;c<3;c++)D[i*4+c]=D[i*4+c]*(1-al)+v[c]*al+.0;if(al===1)bad[i]=0}
}
/* ---------- 물건 지우기: 칠한 곳을 사진 안의 비슷한 무늬 조각들로 채운다 ----------
   작은 그림에서 시작해 점점 키우며, 자리마다 가장 비슷한 조각을 찾고(찾기) 겹친 조각을 섞는(섞기) 일을 되풀이한다 */
const FAR=35; // 먼 곳의 무늬일수록 덜 고르게 하는 정도
const HINT={spot:"지울 점을 톡 누르세요. 두 손가락으로 벌리면 확대되고, 꾹 누르면 원본이 보입니다.",obj:"지울 물건을 그림자까지 넉넉히 칠하세요. 빙 둘러 그리면 안쪽까지 칠해집니다. 꾹 누르면 원본이 보입니다."};
function daub(l){
  const{m,box,cw,ch}=frame,to=p=>inv(m,box.x+p[0]/cw*box.w,box.y+p[1]/ch*box.h),a=to(l[0]),b=to([l[0][0]+1,l[0][1]]);
  let area=0;l.forEach((p,i)=>{const q=l[(i+1)%l.length];area+=p[0]*q[1]-q[0]*p[1]});let len=0;for(let i=1;i<l.length;i++)len+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);
  const gap=Math.hypot(l[0][0]-l.at(-1)[0],l[0][1]-l.at(-1)[1]),fill=len>brush*4&&gap<Math.max(24,brush*2.5,len*.12)&&Math.abs(area)/2>len*len*.03;
  daubs.push({p:l.map(to),r:brush*Math.hypot(a[0]-b[0],a[1]-b[1]),fill});paint();
}
async function wipe(){
  if(filling||!daubs.length)return;filling=true;$("ed").inert=true;const l=daubs;
  try{const p=await fillIn(l,n=>say(`칠한 곳을 채우는 중입니다… ${n}%`,true));
    if(p){daubs=[];addFix(p.x,p.y,p.im.width,p.im.height,p.im);say("지웠습니다. 어색하면 그 자리를 한 번 더 칠해 지워 보세요.")}else say("주변에 남은 부분이 너무 적습니다. 조금 더 좁게 칠해 주세요.")}
  catch(e){say("지우지 못했습니다. 조금 더 좁게 칠해 주세요.")}
  finally{filling=false;$("ed").inert=!$("gal").hidden;paint()}
}
async function fillIn(l,tell){
  const L=Math.max(src.width,src.height),X0=src.width/2,Y0=src.height/2;let a=1e9,b=1e9,c=-1e9,d=-1e9;
  for(const o of l)for(const p of o.p){a=Math.min(a,p[0]-o.r);b=Math.min(b,p[1]-o.r);c=Math.max(c,p[0]+o.r);d=Math.max(d,p[1]+o.r)}
  a=Math.max(0,a*L+X0);b=Math.max(0,b*L+Y0);c=Math.min(src.width,c*L+X0);d=Math.min(src.height,d*L+Y0);if(c-a<2||d-b<2)return null;
  const pad=Math.max(64,Math.max(c-a,d-b)*1.1),x0=Math.max(0,Math.floor(a-pad)),y0=Math.max(0,Math.floor(b-pad)),w=Math.min(src.width,Math.ceil(c+pad))-x0,h=Math.min(src.height,Math.ceil(d+pad))-y0;
  const cv=(W,H)=>{const e=document.createElement("canvas");e.width=W;e.height=H;return e};
  const mc=cv(w,h),q=mc.getContext("2d",{willReadFrequently:true});q.lineCap=q.lineJoin="round";q.strokeStyle=q.fillStyle="#fff";
  for(const o of l){q.lineWidth=o.r*L*2+Math.max(4,o.r*L*.2);q.beginPath();o.p.forEach((p,i)=>q[i?"lineTo":"moveTo"](p[0]*L+X0-x0,p[1]*L+Y0-y0));const e=o.p.at(-1);q.lineTo(e[0]*L+X0-x0+.01,e[1]*L+Y0-y0);q.stroke();if(o.fill)q.fill()}
  const M=q.getImageData(0,0,w,h).data;free(mc);let n=0;for(let i=3;i<M.length;i+=4)n+=M[i]>0;
  const z=Math.max(1,Math.max(w,h)/640,Math.sqrt(n/11000)),R=3;
  // 크기별 그림 묶음: 0번이 가장 크다
  const lv=[];for(let k=z;;k*=2){const W=Math.max(8,Math.round(w/k)),H=Math.max(8,Math.round(h/k)),e=cv(W,H),t=e.getContext("2d",{willReadFrequently:true});
    t.imageSmoothingQuality="high";t.drawImage(src,x0,y0,w,h,0,0,W,H);const D=t.getImageData(0,0,W,H).data;free(e);const I=new Float32Array(W*H*3),hole=new Uint8Array(W*H);for(let i=0;i<W*H;i++)for(let j=0;j<3;j++)I[i*3+j]=D[i*4+j];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(M[(y*w+x)*4+3]>0)hole[Math.min(H-1,y*H/h|0)*W+Math.min(W-1,x*W/w|0)]=1;
    // 줄이면서 물건 색이 번진 가장자리도 함께 채운다
    if(k>1){const o=hole.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(o[y*W+x])for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]])if(x+u>=0&&x+u<W&&y+v>=0&&y+v<H)hole[(y+v)*W+x+u]=1}
    // 끝점(조각 전체가 멀쩡한 자리)과 고칠 점(조각이 구멍에 걸치는 자리)
    const near=new Uint8Array(W*H),tmp=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(hole[y*W+x])for(let u=Math.max(0,x-R);u<=Math.min(W-1,x+R);u++)tmp[y*W+u]=1;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(tmp[y*W+x])for(let v=Math.max(0,y-R);v<=Math.min(H-1,y+R);v++)near[v*W+x]=1;
    const T=[],S=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(near[i])T.push(i);else if(x>=R&&y>=R&&x<W-R&&y<H-R)S.push(i)}
    const ok=new Uint8Array(W*H);for(const i of S)ok[i]=1;
    // 믿을 수 있는 정도: 원래 있던 곳은 1, 구멍 속으로 갈수록 낮게. 가장자리부터 주변과 이어지게 한다
    const wt=new Float32Array(W*H).fill(1),deep=new Uint16Array(W*H);let edge=[];for(let i=0;i<W*H;i++)if(!hole[i]&&near[i])edge.push(i);
    for(let g=1;edge.length;g++){const nx=[];for(const i of edge){const x=i%W;for(const j of[x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<W*H&&hole[j]&&!deep[j]){deep[j]=g;wt[j]=Math.max(.12,.8**g);nx.push(j)}}edge=nx}
    let hx=0,hy=0;{let l=W,r=0,t=H,b=0;for(let i=0;i<hole.length;i++)if(hole[i]){const x=i%W,y=i/W|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}hx=r-l;hy=b-t}
    if(lv.length&&S.length<60)break;
    lv.push({W,H,I,hole,T,S,ok,wt,deep,far:FAR*49/Math.max(6,hx,hy)**2});if(Math.min(hx,hy)<=11||Math.min(W,H)<34)break}
  if(!lv[0].S.length)return null;
  let up=null;const steps=lv.reduce((t,v,i)=>t+v.T.length*(i===lv.length-1?14*(lv.length>1?5:1):i?5:4),0);let did=0;
  const runs=lv.length>1?5:1,tail=lv.length-1,keep=lv.map(v=>v.I.slice());let top=null;
  for(let k=tail,run=0;k>=0;k--){
    if(k===tail)lv[k].I.set(keep[k]);
    const v=lv[k],{W,H,I,hole,T,S,ok,wt,far}=v,N=new Int32Array(W*H).fill(-1),E=new Float32Array(W*H),last=k===lv.length-1;
    const cost=(t,s,lim)=>{const tx=t%W,ty=t/W|0,ex=s%W-tx,ey=(s/W|0)-ty;let e=far*(ex*ex+ey*ey);if(e>=lim)return e;
      for(let y=-R;y<=R;y++){if(ty+y<0||ty+y>=H)continue;const from=Math.max(-R,-tx),end=Math.min(R,W-1-tx);let o=t+y*W+from,p=o*3,q=(s+y*W+from)*3;
        for(let x=from;x<=end;x++,o++,p+=3,q+=3){const a=I[p]-I[q],b=I[p+1]-I[q+1],c=I[p+2]-I[q+2];e+=(a*a+b*b+c*c)*wt[o]}
        if(e>=lim)return e}
      return e};
    const any=()=>S[Math.random()*S.length|0];
    if(last){ // 처음에는 둘레 색을 안쪽으로 번지게 해 둔다
      const o=[...hole.keys()].filter(i=>hole[i]),avg=[0,0,0];let c=0;for(let i=0;i<hole.length;i++)if(!hole[i]){c++;for(let j=0;j<3;j++)avg[j]+=I[i*3+j]}
      for(const i of o)for(let j=0;j<3;j++)I[i*3+j]=avg[j]/c;
      for(let t=0;t<200;t++)for(const i of o){const x=i%W,y=i/W|0;for(let j=0;j<3;j++){const f=I[i*3+j];I[i*3+j]=((x?I[i*3-3+j]:f)+(x<W-1?I[i*3+3+j]:f)+(y?I[(i-W)*3+j]:f)+(y<H-1?I[(i+W)*3+j]:f))/4}}}
    for(const t of T){let s=-1;if(up){const x=t%W,y=t/W|0,ux=Math.min(up.W-1,x*up.W/W|0),uy=Math.min(up.H-1,y*up.H/H|0),g=up.N[uy*up.W+ux];
        if(g>=0){const X=Math.round(x+(g%up.W-ux)*W/up.W),Y=Math.round(y+((g/up.W|0)-uy)*H/up.H);if(X>=0&&Y>=0&&X<W&&Y<H&&ok[Y*W+X])s=Y*W+X}}
      N[t]=s<0?any():s}
    const vote=sharp=>{const A=new Float32Array(W*H*3),Q=new Float32Array(W*H),pick=[];for(let i=0;i<T.length;i+=Math.max(1,T.length>>9))pick.push(E[T[i]]);pick.sort((a,b)=>a-b);const sg=Math.max(60,pick[pick.length*(sharp?.4:.75)|0]);
      for(const t of T){const f=(Math.exp(-E[t]/sg)+1e-6)*wt[t],s=N[t],tx=t%W,ty=t/W|0;for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){if(tx+x<0||tx+x>=W||ty+y<0||ty+y>=H)continue;const p=t+y*W+x;if(!hole[p])continue;const q=s+y*W+x,g=f*(sharp?1/(1+x*x+y*y):1);Q[p]+=g;A[p*3]+=I[q*3]*g;A[p*3+1]+=I[q*3+1]*g;A[p*3+2]+=I[q*3+2]*g}}
      for(let p=0;p<Q.length;p++)if(Q[p])for(let j=0;j<3;j++)I[p*3+j]=A[p*3+j]/Q[p]};
    if(up){E.fill(0);vote(true)}
    const rounds=last?14:k?5:4;
    for(let it=0;it<rounds;it++){
      for(const t of T)E[t]=cost(t,N[t],Infinity);
      for(let pass=0;pass<2;pass++){const back=pass&1,g=back?1:-1;
        for(let n=0;n<T.length;n++){const t=T[back?T.length-1-n:n],x=t%W,y=t/W|0;let best=N[t],e=E[t];const test=s=>{if(s===best||!ok[s])return;const v=cost(t,s,e);if(v<e){e=v;best=s}};
          if(x+g>=0&&x+g<W&&N[t+g]>=0){const s=N[t+g]-g;if(s>=0&&s<ok.length)test(s)}
          if(y+g>=0&&y+g<H&&N[t+g*W]>=0){const s=N[t+g*W]-g*W;if(s>=0&&s<ok.length)test(s)}
          for(let q=Math.max(W,H);q>=1;q/=2.5){const X=Math.round(best%W+(Math.random()*2-1)*q),Y=Math.round((best/W|0)+(Math.random()*2-1)*q);if(X>=0&&Y>=0&&X<W&&Y<H)test(Y*W+X)}
          N[t]=best;E[t]=e}}
      vote(it>=rounds-1);did+=T.length;tell(Math.min(90,Math.round(did/steps*90)));await new Promise(r=>setTimeout(r))}
    v.N=N;up=v;
    if(k===tail){let e=0;for(const t of T)e+=cost(t,N[t],Infinity);if(!top||e<top.e)top={e,N,I:I.slice()};if(++run<runs){up=null;k++;continue}v.N=top.N;I.set(top.I)}
  }
  /* 조각을 섞기만 하면 흐려지므로, 여기서부터는 사진을 큰 덩어리째 옮겨 붙인다.
     1) 옮길 거리 후보를 모으고  2) 덩어리끼리 가장 티 안 나게 만나는 선을 찾아 자르고  3) 밝기를 매끄럽게 잇는다 */
  const{W,H,I,hole}=lv[0],rl=lv.length>1&&W*H>150000?1:0,K0=keep[0],N0=lv[0].N,sx=w/W,sy=h/H,node=[],id=new Int32Array(W*H).fill(-1);for(let i=0;i<hole.length;i++)if(hole[i]){id[i]=node.length;node.push(i);for(let j=0;j<3;j++)K0[i*3+j]=I[i*3+j]}
  const shifts=[],seen=new Set(),addShift=(x,y)=>{const k=x+","+y;if(!seen.has(k)&&(x||y)){seen.add(k);shifts.push([x,y])}};
  const good=(i,s)=>{const x=i%W+s[0],y=(i/W|0)+s[1];return x>=0&&y>=0&&x<W&&y<H&&!hole[y*W+x]};
  {const c=new Map();for(const i of node){const s=N0[i],k=(s%W-i%W)+","+((s/W|0)-(i/W|0));c.set(k,(c.get(k)||0)+1)}[...c].sort((a,b)=>b[1]-a[1]).slice(0,26).forEach(([k])=>addShift(...k.split(",").map(Number)))}
  {const f=W/lv[rl].W,R=repeats(lv[rl],keep[rl]).map(([x,y])=>[x*f,y*f]),A=[...R],T=R.slice(0,10);for(const p of T){for(const k of[2,3,4])A.push([p[0]*k,p[1]*k]);for(const q of T)if(p!==q)A.push([p[0]+q[0],p[1]+q[1]],[p[0]*2+q[0],p[1]*2+q[1]])} // 구멍이 한 칸보다 크면 몇 칸 건너에서 가져온다
    let left=64;const pick=node.filter((_,i)=>i%Math.max(1,node.length>>8)===0);for(const[x,y]of A){const s=[Math.round(x),Math.round(y)];if(left&&!shifts.some(o=>Math.abs(o[0]-s[0])<3&&Math.abs(o[1]-s[1])<3)&&pick.filter(i=>good(i,s)).length>pick.length*.3){addShift(...s);left--}}}tell(93);await new Promise(r=>setTimeout(r));
  for(const i of node)if(!shifts.some(s=>good(i,s))){const s=N0[i];addShift(s%W-i%W,(s/W|0)-(i/W|0))}
  const lab=seams({W,H,I:K0,G:I,hole,node,id,shifts,good});tell(96);await new Promise(r=>setTimeout(r));
  // 밝기 잇기: 덩어리 안의 무늬(이웃과의 차이)는 그대로 두고 둘레 색에 맞춘다
  const U=K0.slice(),off=node.map((i,n)=>shifts[lab[n]][1]*W+shifts[lab[n]][0]);node.forEach((i,n)=>{for(let j=0;j<3;j++)U[i*3+j]=K0[(i+off[n])*3+j]});
  const nbs=[],gr=[],wg=[];node.forEach((i,n)=>{const x=i%W,y=i/W|0;for(const[u,v]of[[-1,0],[1,0],[0,-1],[0,1]]){if(x+u<0||y+v<0||x+u>=W||y+v>=H){nbs.push(-1);wg.push(0);gr.push(0,0,0);continue}
    const q=i+v*W+u,o=[];if(good(q,shifts[lab[n]]))o.push(off[n]);if(id[q]>=0&&lab[id[q]]!==lab[n]&&good(i,shifts[lab[id[q]]]))o.push(off[id[q]]);let f=1;if(id[q]<0){const e=o.length?Math.hypot(K0[(q+off[n])*3]-K0[q*3],K0[(q+off[n])*3+1]-K0[q*3+1],K0[(q+off[n])*3+2]-K0[q*3+2]):99;f=1/(1+(e/34)**4)}wg.push(f);nbs.push(q);for(let j=0;j<3;j++){let t=0;for(const e of o)t+=K0[(i+e)*3+j]-K0[(q+e)*3+j];gr.push(o.length?t/o.length:0)}}});
  for(let it=0;it<320;it++){const back=it&1;for(let m=0;m<node.length;m++){const n=back?node.length-1-m:m,i=node[n];for(let j=0;j<3;j++){let t=0,c=0;for(let k=0;k<4;k++){const q=nbs[n*4+k];const f=wg[n*4+k];if(q<0||f<.01)continue;t+=f*(U[q*3+j]+gr[(n*4+k)*3+j]);c+=f}if(c)U[i*3+j]+=1.8*(t/c-U[i*3+j])}}}
  const lo=new Float32Array(W*H*3);node.forEach((i,n)=>{for(let j=0;j<3;j++)lo[i*3+j]=Math.max(-45,Math.min(45,U[i*3+j]-K0[(i+off[n])*3+j]))});tell(98);await new Promise(r=>setTimeout(r));
  // 원래 크기의 사진에서 덩어리마다 정확한 거리를 다시 잰다
  const ax=Math.max(0,Math.floor(a-x0-3*z)),ay=Math.max(0,Math.floor(b-y0-3*z)),bw=Math.min(w,Math.ceil(c-x0+3*z))-ax,bh=Math.min(h,Math.ceil(d-y0+3*z))-ay;
  const all=src.getContext("2d").getImageData(x0,y0,w,h).data,im=new ImageData(bw,bh),used=[...new Set(lab)],fine=[],ring=[];
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!hole[i]&&(hole[i-1]||hole[i+1]||hole[i-W]||hole[i+W]))for(let k=0;k<2;k++)ring.push([Math.min(w-1,(x+Math.random())*sx|0),Math.min(h-1,(y+Math.random())*sy|0),i])}
  for(const l of used){const s=shifts[l],bx=Math.round(s[0]*sx),by=Math.round(s[1]*sy),R=z>1?Math.ceil(z*.8):0,p=ring.filter(r=>good(r[2],s));let best=[bx,by],e=Infinity;
    if(R&&p.length>20){const step=Math.max(1,p.length/700);for(let v=-R;v<=R;v++)for(let u=-R;u<=R;u++){let t=(u*u+v*v)*.5,n=0;for(let q=0;q<p.length;q+=step){const[x,y]=p[q|0],X=x+bx+u,Y=y+by+v;if(X<0||Y<0||X>=w||Y>=h)continue;const i=(y*w+x)*4,k=(Y*w+X)*4;t+=Math.min(90,Math.abs(all[i]-all[k])+Math.abs(all[i+1]-all[k+1])+Math.abs(all[i+2]-all[k+2]));n++}t/=n||1;if(n&&t<e){e=t;best=[bx+u,by+v]}}}
    fine[l]=best}
  for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const o=(y*bw+x)*4,X=x+ax,Y=y+ay,i=(Y*w+X)*4;im.data[o+3]=255;
    const u=Math.max(0,Math.min(W-1.001,(X+.5)/sx-.5)),v=Math.max(0,Math.min(H-1.001,(Y+.5)/sy-.5)),p=u|0,q=v|0,f=u-p,g=v-q,k=q*W+p,al=M[i+3]?1:(hole[k]*(1-f)+hole[k+1]*f)*(1-g)+(hole[k+W]*(1-f)+hole[k+W+1]*f)*g;
    let t=0,A=0,B=0,C=0;if(al>0)for(const[n,e]of[[k,(1-f)*(1-g)],[k+1,f*(1-g)],[k+W,(1-f)*g],[k+W+1,f*g]]){if(id[n]<0||e<1e-4)continue;
      const s=fine[lab[id[n]]],r=(Math.max(0,Math.min(h-1,Y+s[1]))*w+Math.max(0,Math.min(w-1,X+s[0])))*4;t+=e;A+=e*(all[r]+lo[n*3]);B+=e*(all[r+1]+lo[n*3+1]);C+=e*(all[r+2]+lo[n*3+2])}
    if(!t){for(let j=0;j<3;j++)im.data[o+j]=all[i+j];continue}
    im.data[o]=all[i]*(1-al)+A/t*al;im.data[o+1]=all[i+1]*(1-al)+B/t*al;im.data[o+2]=all[i+2]*(1-al)+C/t*al}
  return{x:x0+ax,y:y0+ay,im};
}
/* 자리마다 견줄 값 다섯 가지: 색은 조금만, 가로세로로 밝기가 바뀌는 정도는 많이. 그늘과 양지처럼 밝기만 다르면 같은 무늬로 본다 */
function traits(W,H,I){const F5=new Float32Array(W*H*5),l=i=>I[i*3]*.3+I[i*3+1]*.59+I[i*3+2]*.11;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,o=i*5;for(let j=0;j<3;j++)F5[o+j]=I[i*3+j]*.7;F5[o+3]=(l(x<W-1?i+1:i)-l(x?i-1:i))*.9;F5[o+4]=(l(y<H-1?i+W:i)-l(y?i-W:i))*.9}return F5}
/* 사진 속에서 무늬가 되풀이되는 거리를 찾는다 (격자, 벽돌, 물결처럼): 멀쩡한 자리마다 닮은 자리를 찾아 가장 흔한 거리를 모은다 */
function repeats(v,I){
  const{W,H,S,ok}=v,Q=traits(W,H,I),P=2,far=Math.max(6,Math.max(W,H)/16),N=new Int32Array(W*H).fill(-1),E=new Float32Array(W*H),L=S.filter(i=>i%W%2===(i/W&1));if(L.length<80)return[];
  const cost=(t,s,lim)=>{let e=0;for(let y=-P;y<=P;y++){let p=(t+y*W-P)*5,q=(s+y*W-P)*5;for(let x=0;x<(2*P+1)*5;x++,p++,q++){const d=Q[p]-Q[q];e+=d*d}if(e>=lim)return e}return e};
  const try1=(t,s)=>{if(s<0||s>=ok.length||!ok[s])return;const dx=s%W-t%W,dy=(s/W|0)-(t/W|0);if(dx*dx+dy*dy<far*far)return;const e=cost(t,s,E[t]);if(e<E[t]){E[t]=e;N[t]=s}};
  for(const t of L){E[t]=1e12;for(let k=0;k<4;k++)try1(t,S[Math.random()*S.length|0])}
  for(let it=0;it<4;it++){const g=it&1?1:-1;for(let n=0;n<L.length;n++){const t=L[it&1?L.length-1-n:n];for(const o of[g*2,g*W*2,g*W+1,g*W-1]){const m=t+o;if(m>=0&&m<N.length&&N[m]>=0)try1(t,N[m]-o)}
    for(let q=Math.max(W,H)/2;q>=1&&N[t]>=0;q/=3){const X=Math.round(N[t]%W+(Math.random()*2-1)*q),Y=Math.round((N[t]/W|0)+(Math.random()*2-1)*q);if(X>=0&&Y>=0&&X<W&&Y<H)try1(t,Y*W+X)}}}
  const bw=2*W+1,h=new Float32Array(bw*(2*H+1)),rough=t=>{let a=0;for(let j=0;j<3;j++)a+=Math.abs(I[(t+1)*3+j]-I[(t-1)*3+j])+Math.abs(I[(t+W)*3+j]-I[(t-W)*3+j]);return a}; // 밋밋한 곳은 어디와도 닮아서 덜 믿는다
  for(const t of L)if(N[t]>=0){const x=N[t]%W-t%W+W,y=(N[t]/W|0)-(t/W|0)+H,f=Math.min(1,rough(t)/60)+.05;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const k=(y+v)*bw+x+u;if(k>=0&&k<h.length)h[k]+=f*(u||v?.5:1)}}
  const top=[];for(let i=0;i<h.length;i++)if(h[i]>1)top.push(i);top.sort((a,b)=>h[b]-h[a]);const out=[];
  for(const i of top){const x=i%bw-W,y=(i/bw|0)-H;if(out.some(o=>Math.abs(o[0]-x)<3&&Math.abs(o[1]-y)<3))continue;out.push([x,y],[-x,-y]);if(out.length>=44)break}
  return out;
}
/* 자리마다 어느 덩어리를 쓸지 정한다: 덩어리가 만나는 선의 어긋남이 가장 작아지도록 후보를 하나씩 넓혀 본다 */
function seams({W,H,I,G,hole,node,id,shifts,good}){
  const busy=new Float32Array(W*H);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;let t=0;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const k=(i+v*W+u)*3;t+=Math.abs(I[k+1]-I[i*3+1])}busy[i]=t/8}{const o=busy.slice();for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){let t=0;for(let v=-2;v<=2;v+=2)for(let u=-2;u<=2;u+=2)t+=o[(y+v)*W+x+u];busy[y*W+x]=t/9}}
  const n=node.length,K=shifts.length,off=shifts.map(s=>s[1]*W+s[0]),BIG=1e6,Q=traits(W,H,I),dif=(a,b)=>{a*=5;b*=5;const c=Q[a]-Q[b],d=Q[a+1]-Q[b+1],e=Q[a+2]-Q[b+2],f=Q[a+3]-Q[b+3],g=Q[a+4]-Q[b+4],h=(Math.min(40,busy[a/5])-Math.min(40,busy[b/5]))*2;return Math.sqrt(c*c+d*d+e*e+f*f+g*g+h*h)/(1+Math.min(busy[a/5],busy[b/5])/14)};
  const nb=new Int32Array(n*4).fill(-1);const own=[];
  for(let k=0;k<K;k++){const c=new Float32Array(n);own.push(c);for(let m=0;m<n;m++){const i=node[m];if(!good(i,shifts[k])){c[m]=BIG;continue}const s=i+off[k];c[m]=.12*Math.sqrt((I[s*3]-G[i*3])**2+(I[s*3+1]-G[i*3+1])**2+(I[s*3+2]-G[i*3+2])**2)}}
  node.forEach((i,m)=>{const x=i%W,y=i/W|0;[[-1,0],[1,0],[0,-1],[0,1]].forEach(([u,v],d)=>{if(x+u<0||y+v<0||x+u>=W||y+v>=H)return;const q=i+v*W+u;if(id[q]>=0)nb[m*4+d]=id[q];else for(let k=0;k<K;k++)if(own[k][m]<BIG)own[k][m]+=good(q,shifts[k])?4*dif(q,q+off[k]):240})});
  const lab=new Int32Array(n);for(let m=0;m<n;m++){let e=Infinity;for(let k=0;k<K;k++)if(own[k][m]<e){e=own[k][m];lab[m]=k}}
  const V=(p,q,a,b)=>{if(a===b)return 0;const i=node[p],j=node[q],pa=own[a][p]<BIG,pb=own[b][p]<BIG,qa=own[a][q]<BIG,qb=own[b][q]<BIG;return 1.5+(pa&&pb?dif(i+off[a],i+off[b]):90)+(qa&&qb?dif(j+off[a],j+off[b]):90)};
  const cap=new Float32Array(n*4),tr=new Float32Array(n);
  for(let sweep=0;sweep<2;sweep++){let moved=0;
    for(let k=0;k<K;k++){cap.fill(0);const o=own[k];for(let m=0;m<n;m++)tr[m]=lab[m]===k?0:o[m]-own[lab[m]][m];
      for(let m=0;m<n;m++)for(const d of[1,3]){const q=nb[m*4+d];if(q<0)continue;const a=lab[m],b=lab[q];if(a===k&&b===k)continue;const A=V(m,q,a,b),B=V(m,q,a,k),C=V(m,q,k,b);tr[m]+=C-A;tr[q]-=C;cap[m*4+d]+=Math.max(0,B+C-A)}
      const side=minCut(n,nb,cap,tr);for(let m=0;m<n;m++)if(side[m]&&lab[m]!==k&&o[m]<BIG){lab[m]=k;moved++}}
    if(moved<n*.004)break}
  return lab;
}
/* 가장 싸게 둘로 나누는 선 찾기 (Boykov-Kolmogorov 방식). tr>0이면 앞쪽, <0이면 뒤쪽에 이어진 힘. 1을 돌려받은 자리가 뒤쪽 */
function minCut(n,nb,cap,tr){
  const TERM=-1,NONE=-2,par=new Int32Array(n).fill(NONE),sink=new Uint8Array(n),ts=new Int32Array(n),ds=new Int32Array(n),on=new Uint8Array(n);let act=[],at=0,time=0,cur=-1;const orph=[];
  const wake=i=>{if(!on[i]){on[i]=1;act.push(i)}},rev=a=>nb[a]*4+((a&3)^1);
  for(let i=0;i<n;i++)if(tr[i]){sink[i]=tr[i]<0?1:0;par[i]=TERM;ds[i]=1;wake(i)}
  for(;;){
    let i=cur;if(i>=0&&par[i]===NONE)i=-1;
    if(i<0){while(at<act.length){const t=act[at++];on[t]=0;if(par[t]!==NONE){i=t;break}}if(at>50000){act=act.slice(at);at=0}if(i<0)break}
    let hit=-1;for(let a=i*4,z=a+4;a<z;a++){const j=nb[a];if(j<0)continue;const r=rev(a);if((sink[i]?cap[r]:cap[a])<=1e-6)continue;
      if(par[j]===NONE){sink[j]=sink[i];par[j]=r;ts[j]=ts[i];ds[j]=ds[i]+1;wake(j)}
      else if(sink[j]!==sink[i]){hit=sink[i]?r:a;break}
      else if(ts[j]<=ts[i]&&ds[j]>ds[i]){par[j]=r;ts[j]=ts[i];ds[j]=ds[i]+1}}
    time++;
    if(hit<0){cur=-1;continue}cur=i;
    // 이어진 길로 흘려보내고, 막힌 자리를 다시 붙인다
    const s0=nb[rev(hit)],t0=nb[hit];let f=cap[hit],x;
    for(x=s0;par[x]>=0;x=nb[par[x]])f=Math.min(f,cap[rev(par[x])]);f=Math.min(f,tr[x]);for(x=t0;par[x]>=0;x=nb[par[x]])f=Math.min(f,cap[par[x]]);f=Math.min(f,-tr[x]);
    cap[hit]-=f;cap[rev(hit)]+=f;
    for(x=s0;par[x]>=0;){const p=par[x],r=rev(p),y=nb[p];cap[p]+=f;cap[r]-=f;if(cap[r]<=1e-6){cap[r]=0;par[x]=NONE;orph.push(x)}x=y}tr[x]-=f;if(tr[x]<=1e-6){tr[x]=0;par[x]=NONE;orph.push(x)}
    for(x=t0;par[x]>=0;){const p=par[x],r=rev(p),y=nb[p];cap[p]-=f;cap[r]+=f;if(cap[p]<=1e-6){cap[p]=0;par[x]=NONE;orph.push(x)}x=y}tr[x]+=f;if(tr[x]>=-1e-6){tr[x]=0;par[x]=NONE;orph.push(x)}
    const cut=new Set(orph);
    while(orph.length){const o=orph.pop();cut.delete(o);let best=-1,dm=1e9;
      for(let a=o*4,z=a+4;a<z;a++){const j=nb[a];if(j<0||par[j]===NONE||sink[j]!==sink[o]||cut.has(j))continue;if((sink[o]?cap[a]:cap[rev(a)])<=1e-6)continue;
        let d=0,y=j;for(;;){if(ts[y]===time){d+=ds[y];break}const p=par[y];d++;if(p===TERM){ts[y]=time;ds[y]=1;break}if(p===NONE){d=1e9;break}y=nb[p]}
        if(d<1e9){if(d<dm){dm=d;best=a}for(y=j;ts[y]!==time;y=nb[par[y]]){ts[y]=time;ds[y]=d--}}}
      if(best>=0){par[o]=best;ts[o]=time;ds[o]=dm+1}
      else{ts[o]=0;par[o]=NONE;for(let a=o*4,z=a+4;a<z;a++){const j=nb[a];if(j<0||par[j]===NONE||sink[j]!==sink[o])continue;if((sink[o]?cap[a]:cap[rev(a)])>1e-6)wake(j);if(par[j]>=0&&nb[par[j]]===o){par[j]=NONE;orph.push(j);cut.add(j)}}}}
  }
  const out=new Uint8Array(n);for(let i=0;i<n;i++)out[i]=par[i]!==NONE&&sink[i]?1:0;return out;
}
const setTool=t=>{tool=t;daubs=[];paint();say(HINT[t])};
$("spot").onclick=()=>setTool("spot");$("obj").onclick=()=>setTool("obj");$("wgo").onclick=wipe;$("wno").onclick=()=>{daubs=[];paint()};
$("unheal").onclick=()=>{daubs=[];mark();setFixes([]);paint();say("지운 것을 모두 되살렸습니다. 되돌리기 버튼으로 다시 지울 수 있습니다.")};
