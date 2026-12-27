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
const HINT={spot:"지울 점을 톡 누르세요. 두 손가락으로 벌리면 확대됩니다.",obj:"지울 물건을 붓으로 칠하세요. 빙 둘러 그리면 안쪽까지 칠해집니다."};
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
  const pad=Math.max(48,Math.max(c-a,d-b)*.9),x0=Math.max(0,Math.floor(a-pad)),y0=Math.max(0,Math.floor(b-pad)),w=Math.min(src.width,Math.ceil(c+pad))-x0,h=Math.min(src.height,Math.ceil(d+pad))-y0;
  const cv=(W,H)=>{const e=document.createElement("canvas");e.width=W;e.height=H;return e};
  const mc=cv(w,h),q=mc.getContext("2d",{willReadFrequently:true});q.lineCap=q.lineJoin="round";q.strokeStyle=q.fillStyle="#fff";
  for(const o of l){q.lineWidth=o.r*L*2+2;q.beginPath();o.p.forEach((p,i)=>q[i?"lineTo":"moveTo"](p[0]*L+X0-x0,p[1]*L+Y0-y0));const e=o.p.at(-1);q.lineTo(e[0]*L+X0-x0+.01,e[1]*L+Y0-y0);q.stroke();if(o.fill)q.fill()}
  const M=q.getImageData(0,0,w,h).data;free(mc);let n=0;for(let i=3;i<M.length;i+=4)n+=M[i]>0;
  const z=Math.max(1,Math.max(w,h)/600,Math.sqrt(n/42000)),R=3;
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
      vote(it>=rounds-1);did+=T.length;tell(Math.min(99,Math.round(did/steps*100)));await new Promise(r=>setTimeout(r))}
    v.N=N;up=v;
    if(k===tail){let e=0;for(const t of T)e+=cost(t,N[t],Infinity);if(!top||e<top.e)top={e,N,I:I.slice()};if(++run<runs){up=null;k++;continue}v.N=top.N;I.set(top.I)}
  }
  // 찾은 조각을 원래 크기의 사진에서 가져와 또렷하게 채운다
  const{W,H,N,I,hole,T,deep}=lv[0],ax=Math.max(0,Math.floor(a-x0-3*z)),ay=Math.max(0,Math.floor(b-y0-3*z)),bw=Math.min(w,Math.ceil(c-x0+3*z))-ax,bh=Math.min(h,Math.ceil(d-y0+3*z))-ay;
  const all=src.getContext("2d").getImageData(x0,y0,w,h).data,im=new ImageData(bw,bh),sx=w/W,sy=h/H,soft=new Float32Array(W*H);
  for(let i=0;i<soft.length;i++)soft[i]=hole[i];
  const lo=new Float32Array(W*H*3);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,s=N[i];if(s<0)continue;for(let j=0;j<3;j++)lo[i*3+j]=I[i*3+j]-I[s*3+j]}
  // 경계에 남은 밝기·색 차이를 안쪽으로 조금씩 옅어지게 퍼뜨려 이음매를 감춘다
  const G=new Float32Array(W*H*3),inn=T.filter(i=>hole[i]&&deep[i]<=24);for(const i of T)if(!hole[i])for(let j=0;j<3;j++)G[i*3+j]=Math.max(-40,Math.min(40,lo[i*3+j]));
  for(let n=0;n<60;n++)for(const i of n&1?inn.reverse():inn){const x=i%W;for(let j=0;j<3;j++){let t=0,c=0;for(const k of[x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(k>=0&&k<W*H){t+=G[k*3+j];c++}G[i*3+j]=t/c*.97}}
  for(const i of inn)for(let j=0;j<3;j++)lo[i*3+j]+=G[i*3+j];
  const at=(x,y,j)=>{const X=Math.max(0,Math.min(w-1.001,x)),Y=Math.max(0,Math.min(h-1.001,y)),p=X|0,q=Y|0,f=X-p,g=Y-q,i=(q*w+p)*4+j;return(all[i]*(1-f)+all[i+4]*f)*(1-g)+(all[i+w*4]*(1-f)+all[i+w*4+4]*f)*g};
  for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const o=(y*bw+x)*4,X=x+ax,Y=y+ay,i=(Y*w+X)*4;im.data[o+3]=255;
    const u=Math.max(0,Math.min(W-1.001,(X+.5)/sx-.5)),v=Math.max(0,Math.min(H-1.001,(Y+.5)/sy-.5)),p=u|0,q=v|0,f=u-p,g=v-q,k=q*W+p,al=M[i+3]?1:(soft[k]*(1-f)+soft[k+1]*f)*(1-g)+(soft[k+W]*(1-f)+soft[k+W+1]*f)*g;
    if(al<=0){for(let j=0;j<3;j++)im.data[o+j]=all[i+j];continue}
    let t=0,A=0,B=0,C=0;for(const[n,e]of[[k,(1-f)*(1-g)],[k+1,f*(1-g)],[k+W,(1-f)*g],[k+W+1,f*g]]){const s=N[n];if(s<0||e<1e-4)continue;
      const dx=(s%W-n%W)*sx,dy=((s/W|0)-(n/W|0))*sy;t+=e;A+=e*(at(X+dx,Y+dy,0)+lo[n*3]);B+=e*(at(X+dx,Y+dy,1)+lo[n*3+1]);C+=e*(at(X+dx,Y+dy,2)+lo[n*3+2])}
    if(!t){for(let j=0;j<3;j++)im.data[o+j]=all[i+j];continue}
    [A,B,C].forEach((c,j)=>im.data[o+j]=all[i+j]*(1-al)+c/t*al)}
  return{x:x0+ax,y:y0+ay,im};
}
const setTool=t=>{tool=t;daubs=[];paint();say(HINT[t])};
$("spot").onclick=()=>setTool("spot");$("obj").onclick=()=>setTool("obj");$("wgo").onclick=wipe;$("wno").onclick=()=>{daubs=[];paint()};
$("unheal").onclick=()=>{daubs=[];mark();setFixes([]);paint();say("지운 것을 모두 되살렸습니다. 되돌리기 버튼으로 다시 지울 수 있습니다.")};
