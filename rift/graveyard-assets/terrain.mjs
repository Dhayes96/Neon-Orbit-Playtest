// Authored surface atlases, generated on first landing. Art and gameplay agree
// on 1 pixel = 1 world unit before supersampling; no frame-by-frame DOM paints.
import * as T from '../../hyperdrive/vendor/three.module.min.js';
import {TAU,hash} from './alloy.mjs';
const {PI,sin,cos,floor,hypot,pow,abs,min,max}=Math;
export function terrain(map,world){
 let canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1640;
 const c=canvas.getContext('2d');c.scale(2,2);let s=28328+map*1042;
 const R=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
 const rect=(x,z,w,h,k)=>{c.fillStyle=k;c.fillRect(x,z,w,h)};
 const route=points=>{c.beginPath();c.moveTo(...points[0]);for(let j=1;j<points.length;j++)c.lineTo(...points[j])};
 const line=(points,k,w=1)=>{route(points);c.strokeStyle=k;c.lineWidth=w;c.stroke()};
 const poly=(points,k)=>{route(points);c.closePath();c.fillStyle=k;c.fill()};
 const circle=(x,z,r,k)=>{c.beginPath();c.arc(x,z,r,0,TAU);c.fillStyle=k;c.fill()};
 const ring=(x,z,r,k,w=1,a=0,b=TAU)=>{c.beginPath();c.arc(x,z,r,a,b);c.strokeStyle=k;c.lineWidth=w;c.stroke()};
 const grp=(x,z,a,fn)=>{c.save();c.translate(x,z);c.rotate(a);fn();c.restore()};
 const halo=(x,z,w,h,k)=>{grp(x,z,0,()=>{c.scale(w,h);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,k);g.addColorStop(1,k.slice(0,7)+'00');rect(-1,-1,2,2,g)})};
 const grad=(x,y,w,h,...pal)=>{let g=c.createLinearGradient(x,y,x+w,y+h);pal.forEach((k,i)=>g.addColorStop(i/(pal.length-1),k));return g};
 const type=(x,z,str,K,sz,mw=960)=>{c.font='900 '+sz+'px Arial, sans-serif';c.fillStyle=K;c.textAlign='center';c.fillText(str,x,z,mw)};
 const seam=(z,k='#091325')=>{rect(0,z-2,960,2,'#acbacd45');rect(0,z,960,4,k);rect(0,z+4,960,1,'#d3e8ffc2')};
 const seg=(x1,z1,x2,z2,clr,sz,dash)=>{c.save();c.setLineDash(dash);line([[x1,z1],[x2,z2]],clr,sz);c.restore()};
 if(map===1){
  // Wet blacktop, hard shoulders, buff divider paint and reflected sodium.
  rect(0,0,960,820,grad(0,0,730,900,'#263249','#272539','#171e30','#202c43'));
  for(let j=0;j<135;j++)halo(R()*960,R()*820,55+R()*160,41+R()*51,R()>.5?'#050b203b':'#7886ac25');
  for(let x=0;x<=960;x+=240){
    rect(x-3,0,6,820,'#111424');rect(x+2,0,1.1,820,'#8293a677');
    for(let k=11;k<820;k+=24)rect(x-2.1,k,4,13,'#72879766');
  }
  for(let z of [38,690]){
    rect(0,z,960,90,grad(0,z,0,90,'#252631','#494356','#292635'));
    for(let j=0;j<16;j++){
      rect(j*60,z,2,88,'#11182c');rect(j*60+3,z,1,88,'#8285a65e');
      for(let n=3;n<=15;n++)rect(j*60+n*3.4,z+18,1.8,32,'#13162485');
      rect(j*60+8,z+55,44,3,'#0b111c5c');
    }
    seam(z);seam(z+87);
  }
  for(let z of [142,153,675,686])rect(0,z,960,3.1,'#efb550ae');
  for(let z of [325,521]){
    rect(0,z-12,960,24,'#080e1b39');rect(0,z-7,960,3,'#efb750bd');rect(0,z+4,960,3,'#efb750bd');
    seg(0,z,960,z,'#fff6a2ae',2,[5,30]);
    for(let j=0;j<9;j++)grp(72+j*106,z,0,()=>{
      rect(-2,-3,6,6,'#505060');rect(-1,-2,4,4,'#ffdf94');halo(0,0,9,7,'#ffb2448c');
    });
  }
  let lane=0;
  for(let z of [228,430,615]){
    const sign=lane%2===0?1:-1;
    for(let dz of [-31,31]){
      rect(0,z+dz-8,960,16,'#050d1d45');seg(0,z+dz,960,z+dz,'#88839232',.9,[27,4]);seg(0,z+dz+3,960,z+dz+3,'#030d1987',.93,[13,2]);
    }
    for(let j=0;j<2;j++){
      let x=j===0?155:811;
      grp(x,z,sign===1?0:PI,()=>{
        poly([[-35,-5],[5,-5],[5,-15],[35,0],[5,15],[5,5],[-35,5]],'#bec5dd77');
        poly([[23,-14],[51,0],[23,14],[38,0]],'#bac9df62');
      });
    }
    for(let x of [327,629])seg(x-94,z,x+94,z,'#c8c6d082',2.7,[40,39]);
    lane++;
  }
  grp(501,210,0,()=>{
    type(0,0,'GOLDEN GATE','#d7c5a077',25,205);type(0,16,'S A N   F R A N C I S C O','#d4c9ab82',10.5,165);
    rect(-129,-22,13,40,'#faab5a94');rect(115,-22,13,40,'#faab5a94');
  });
  for(let [x,z,flip] of [[282,440,0],[584,636,0],[731,225,1]]){
    grp(x,z,flip?-.04:.03,()=>{
      poly([[-24,-22],[-9,-19],[0,-24],[10,-19],[24,-22],[22,6],[15,14],[0,23],[-15,14],[-22,6]],'#b5b2b562');
      poly([[-21,-19],[-8,-16],[0,-21],[9,-16],[21,-19],[19,6],[14,12],[0,20],[-14,12],[-19,6]],'#323347');type(0,8,'101','#d3cebe9b',20,34);
    });
  }
  for(let x of [47,254,702,896]){
    let k=x<500?'#ec594c':'#77c8ff';
    halo(x,358,73,450,k+'37');halo(x+3,489,47,247,k+'28');
    for(let j=0;j<181;j++){
      let dx=(R()-.5)*95;
      rect(x+dx,R()*820,2+R()*17,.6+R()*1.8,k+(abs(dx)<14?'47':'2d'));
    }
  }
  for(let i=0;i<70;i++){
    let dx=R()*960,dz=R()*860;
    let lut=[[-11,-4],[15,-7],[20,-9],[35,-6],[25,-4],[61,-1],[26,1],[39,5],[5,4],[-27,7],[-38,6],[-23,1],[-44,-2]];
    let size=.35+R()**2*1.13;grp(dx,dz,.26*R(),()=>{c.scale(size,size);poly(lut,'#08152b55');line(lut.slice(4,9),'#b8cbe84f',.9)});
  }
  // One crossed pair of long braking scars at the roadblock.
  c.lineWidth=5.6;c.strokeStyle='#0c0a1981';
  for(let n of [0,23]){
    c.beginPath();c.moveTo(36,247+n);c.bezierCurveTo(133,187+n,232,220+n,383,340+n);c.stroke();
  }
  for(let i=0;i<14;i++){
    let x=R()*960,y=R()*820,A=[[x,y]];
    for(let j=0;j<10;j++)A.push([x+=R()*18-4,y+=R()*8-4]);line(A,'#0c1223',1.49);
  }
 }else if(map===2){
  // Light shafts over flooded, asymmetrical glazed tiles. The former coast is
  // recognizable from the seafloor even where its city has entirely sunk.
  rect(0,0,960,820,grad(0,0,960,820,'#164159','#04243d','#135068','#051c39'));
  for(let i=0;i<135;i++)halo(R()*960,R()*820,R()*121+28,R()*130+28,R()<.5?'#37a1af39':'#040b246d');
  for(let j=0;j<13;j++)for(let k=0;k<15;k++){
    let x=k*71+(j%2)*35-20,z=j*67;
    grp(x,z,-.03+.06*R(),()=>{
      let a=R()*6,b=R()*5;
      let pts=[[-33+a,-23],[-23,-31+b],[23,-31+b],[33,-24+a],[33-a,25],[18,31-b],[-25,31],[-33,22-b]];
      if(R()>.15){
        poly(pts,grad(0,-32,0,65,'#33909f50','#0720365e'));line(pts.slice(0,4),'#6bb9c052',1);line(pts.slice(4,8),'#051a3783',2);
        if(R()>.39)ring(0,0,17,'#3298ac52',1,0,1.48*PI);
        if(R()>.79)line([[-26,-22],[-3,-14],[-7,-8],[4,3],[0,10],[16,27]],'#08183082',2.1);
      }
    });
  }
  // The broken tide dial. Fine compass geometry remains legible under caustics.
  grp(480,430,0,()=>{
    circle(0,0,132,'#0b214967');ring(0,0,138,'#40aacc65',2);ring(0,0,125,'#9ad3cd69',1.5);
    for(let i=0;i<64;i++)grp(0,0,i*TAU/64,()=>{
      if(i%8===0){
        let q=i%16===0?152:126;poly([[-10,-82],[0,-q],[9,-82],[0,-41]],'#4bd2bc52');poly([[0,-q],[9,-82],[0,-41]],'#0c3444a9');
      }
      rect(-1,-132,2,i%4===0?12:6,'#acf2d589');
    });
    for(let i=0;i<5;i++)ring(0,0,78+i*4,'#63e5df4b',1.2,0,TAU-.15*i);
    circle(0,0,37,'#07183078');ring(0,0,37,'#82edd78d',3);ring(0,0,33,'#72ceb162',1.3);
  });
  for(let k=0;k<11;k++){
    let sx=R()*960,sy=R()*820;
    grp(sx,sy,R()*PI,()=>{
     for(let i=0;i<11;i++)ring(0,0,18+i*8,'#80cbc844',.95+.36*R(),.17,.7+R()*.2);
    });
  }
  for(let i=0;i<112;i++){
    let x=R()*960,z=R()*820;
    let h=R()>.52?'#7849cd':'#0a163a';
    halo(x,z,36+R()*53,29+R()*62,h+'38');
    for(let j=0;j<12;j++){
      let a=j*TAU/12,d=R()*28,X=x+d*cos(a),Z=z+d*sin(a),r=1+R()**3*5;
      circle(X,Z,r,'#05263dc4');ring(X,Z,r,R()>.5?'#91dab66a':'#9f9ae472',.78,PI,TAU);
    }
  }
  for(let i=0;i<600;i++){
    let x=R()*1000,z=R()*820,sz=R()**3*5;
    circle(x,z,sz,'#94e1cf18');circle(x,z,sz*.3,'#b5f3ec51');
  }
  for(let i=0;i<13;i++)grp(i*89-124,820,.38,()=>{
    rect(0,-1024,54+R()*44,1024,grad(0,0,74,0,'#a7fde100','#87e8d31b','#7bdeff00'));
  });
 }else{
  // Fractured obsidian, every fissure leads toward the relay. Keep the safe
  // glaze dark and the damaging moving arms white-hot by comparison.
  rect(0,0,960,820,'#361529');
  let pts=[];
  for(let j=0;j<14;j++){
    let row=[];pts.push(row);
    for(let k=0;k<16;k++)row.push([k*77-40+R()*37,j*69-35+R()*36]);
  }
  for(let j=0;j<13;j++)for(let k=0;k<15;k++){
    let p=[pts[j][k],pts[j][k+1],pts[j+1][k+1],pts[j+1][k]];
    let x=(p[0][0]+p[2][0])*.5,y=(p[0][1]+p[2][1])*.5;
    let shape=p.map(([u,v])=>[x+.96*(u-x),y+.96*(v-y)]);shape.push(shape[0]);
    poly(shape,grad(x-20,y-35,22,82,R()<.5?'#463047':'#36304a',R()<.5?'#1a172c':'#261c32'));
    line(shape.slice(0,3),'#ae76604d',1.6);line(shape.slice(2),'#0d0b1a',2.4);
    if(R()>.6)line([[x-24,y-7],[x-8,y+7],[x+3,y+3],[x+13,y+19]],'#10092173',1.4);
  }
  for(let i=0;i<13;i++){
    let a=TAU*i/13+R()*.1,xx=480,zz=305,pts=[[xx,zz]];
    for(let k=0;k<23;k++){
      let q=a+(R()-.5)*1.3,dist=R()*26+10;
      xx+=cos(q)*dist;zz+=sin(q)*dist;pts.push([xx,zz]);
      if(k%3===0){
       halo(xx,zz,26+R()*31,24+R()*27,'#ff511346');
       line([[xx,zz],[xx-12,zz+15],[xx-10,zz+24],[xx-21,zz+32]],'#f04a2155',1.7);
      }
    }
    line(pts,'#170819',7+2*R());line(pts,'#9a2820',3.6);line(pts,'#fe812bb5',.9+R());
  }
  for(let [x,z,r] of [[480,305,154],[260,482,91],[691,540,99]]){
   grp(x,z,0,()=>{
    circle(0,0,r,'#160f207c');ring(0,0,r,'#10091c',12);ring(0,0,r,'#ac563c',2.5);ring(0,0,r-21,'#805450',1.2);ring(0,0,r-25,'#100915',5);
    for(let i=0;i<40;i++)grp(0,0,i*TAU/40,()=>{
      if(i%5===0){
        poly([[-8,-r+17],[0,-r-22],[8,-r+17],[0,-r+8]],'#c87d53b7');
        line([[-9,-r+10],[0,-r-26],[9,-r+10]],'#ffd07577',1.25);
      }else{
        rect(-1,-r+7,2,9,'#ee9a52af');
        if(i%3)rect(-4,-r+10,9,1.5,'#cf815693');
      }
    });
    ring(0,0,r*.64,'#e2694168',2.4);
   });
  }
  for(let i=0;i<55;i++)halo(960*R(),820*R(),90*R()+34,31+69*R(),R()>.6?'#ea440927':'#0b052c59');
  for(let i=0;i<2100;i++){
    let x=960*R(),y=820*R(),r=1+R()**4*8;poly([[x,y-r],[x+r*.7,y],[x-r*.5,y+r],[x-r*.9,y-r*.23]],'#1f122894');
  }
 }
 // The ports correspond exactly to enemy arrivals and serve as landmarks.
 for(let pt of Object.values(world.ports||{})){
   let {x,y}=pt;
   if(map===1){
     grp(x,y,0,()=>{
       for(let s of [-1,1])for(let sig of [-1,1])line([[s*14,sig*24],[s*24,sig*24],[s*24,sig*13]],'#d4a96c8b',2);
       type(0,5,'✕','#e9be8560',23);
     });
   }else if(map===2){
     circle(x,y,25,'#06132d8d');ring(x,y,24,'#66d4d883',1.65);
     for(let n=0;n<7;n++)ring(x,y,29,'#64ced983',3.2,n*TAU/7,n*TAU/7+.68);
   }else grp(x,y,.79,()=>{
     rect(-20,-20,40,40,'#140d21a7');line([[-20,-20],[20,-20],[20,20],[-20,20],[-20,-20]],'#de79598d',2);
     for(let i=0;i<3;i++)ring(0,0,11+3*i,'#c77f5580',1.4);
   });
 }
 for(let o of world.obstacles){
    let {x,y,r}=o;halo(x+7,y+8,r*1.95,r*1.82,o.fixed?'#020815da':'#0706158a');
    if(o.fixed)halo(x-7,y-3,r*2.5,r*2.3,['','#fa593028','#68fbdf47','#ff480931'][map]);
 }
 for(let i=0;i<13000;i++)rect(R()*960,R()*820,.4+R()**3*4,.35+R()*.74,i%3?'#0b071b57':'#eae3ee43');
 rect(0,0,960,820,grad(0,0,0,820,'#0806177f','#0a0d1c01','#06041800','#090f2007','#03041966'));
 return canvas;
}
export function oceanMesh(scene,map,world){
 const img=terrain(map,world),tex=new T.CanvasTexture(img);tex.anisotropy=2;
 const mat=new T.ShaderMaterial({
  uniforms:{plate:{value:tex},phase:{value:0}},
  vertexShader:`varying vec2 V;void main(){V=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D plate;uniform float phase;varying vec2 V;
  void main(){
   vec2 p=V;vec3 pix=texture2D(plate,V).rgb;float t=phase;
   `+(map===2?`
    // Interfering surface caustics, intentionally softer than the red telegraphs.
    p*=vec2(29.,24.);
    vec2 q=vec2(p.x+sin(p.y*.81+t*.65)*1.67,p.y+sin(p.x*1.07+t*.53)*1.26);
    float a=sin(q.x+sin(q.y)*1.3+t*.42)+sin(q.y*.86+cos(q.x+.73)*1.5-t*.5);
    float b=sin(q.x*.63+q.y*1.31-.27*t)+cos(.42*t+q.y*1.87);
    float light=.16/(.16+abs(a*.65+b*.35));
    pix+=vec3(.045,.174,.18)*light*light+vec3(.00,.027,.055)*cos(.7*t+p.x*.92-p.y*.3);
   `:map===1?`
    float wet=sin(p.y*430.+sin(55.*p.x)*3.5+t*2.)*.17+.56;
    float dx=abs(p.x-.26+.004*sin(p.y*39.+t));
    pix+=vec3(.115,.04,.02)*exp(-23.*dx)*wet;
    pix+=vec3(.03,.08,.125)*exp(-30.*abs(p.x-.74))*wet;
   `:`
    float heat=smoothstep(.25,.7,pix.r-pix.b);pix.rg+=vec2(.16,.06)*heat*(.59+.4*sin(t*2.+p.x*26.+p.y*14.));
   `)+`
   gl_FragColor=vec4(pix,1.);
  }`});
 const floor=new T.Mesh(new T.PlaneGeometry(960,820),mat);floor.rotation.x=-PI/2;floor.position.set(480,0,410);scene.add(floor);
 return t=>mat.uniforms.phase.value=t;
}
