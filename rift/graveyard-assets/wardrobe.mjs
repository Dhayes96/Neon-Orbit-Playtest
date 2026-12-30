// Rift Break • wearable assemblies. A costume is merged into the same seven
// articulated parts as the original pilot; no new draw calls or gameplay state.
import * as T from '../../hyperdrive/vendor/three.module.min.js';
import {kit,INK,CARBON,IRON,SILVER,CREAM,GOLD,MINT,CYAN,VIOLET} from './alloy.mjs';
const H=Math.PI*.5, FIRE=0xff4422, OXIDE=0x9c2132, SAFFRON=0xffb919, COAL=0x282237,
      ICE=0xe2f7ff, INLET=0x07547d, ABYSS=0x14325a, AZURE=0x00bdd7,
      IRIS=0x7943cf, ROYAL=0x442485, GILT=0xffb53f, IVORY=0xffe08a, BLAZE=0xff67cf;
const sides=[-1,1];
// A little folded-sheet geometry for cut jackets, pauldrons, crown and cape.
// Points are in joint-local space; fronts and backs get independent normals.
function facet({stamp},col,vertices,lit=0){
 const arr=[];
 for(let i=2;i<vertices.length;i++){
   arr.push(...vertices[0],...vertices[i-1],...vertices[i], ...vertices[0],...vertices[i],...vertices[i-1]);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.computeVertexNormals();
 stamp(g,0,0,0,1,1,1,col,0,0,0,lit);
}
export function headwear(id,k){
 const {C,E,B,ring,beam,rock,group}=k;
 if(id===1){
   // Night Shift: lacquer-red hard cap, flipped-up oxy goggles and radio.
   E(0,7.6,-1.3,16.2,9.6,14.8,OXIDE,.08,0,0,0,20);
   E(-.5,8.3,-1,15.5,9.2,14.2,FIRE,.08,0,0,0,20);
   E(0,15.8,-1.3,2,2.2,11.2,OXIDE,.05,0,0,0,14);
   C(0,6.9,-.9,16.4,16.7,3.4,COAL,20,-.06);
   C(0,6.04,-.9,16.84,16.85,1.05,SAFFRON,20,-.06,0,0,.55);
   for(const s of sides){
     group(6.2*s,10.65,12.6,-.31,.34*s,.04*s,()=>{
       C(0,0,0,5.81,5.81,2.9,INK,14,H);
       C(0,0,1.4,4.91,4.91,1.25,SAFFRON,14,H,0,0,.33);
       C(0,0,2.17,4.05,4.05,1,COAL,14,H);
       E(0,0,2.65,3.72,3.72,.88,0x1b4868,0,0,0,0,16);
       B(-.79,1.15,3.54,.94,3.85,.2,MINT,0,0,-.62,.86);
       B(.57,1.08,3.55,.46,2,.2,ICE,0,0,-.62,.83);
     });
     C(15.96*s,-.09,-1.3,6.4,6.4,4.25,COAL,10,0,0,H);
     C(18.15*s,-.09,-1.3,5.46,5.46,1.6,FIRE,10,0,0,H);
     B(19.1*s,.2,-1.35,1.2,5.1,2.22,SAFFRON,-.5,0,0,.73);
     for(let j=0;j<3;j++) B(13.4*s,9+j*1.5,-4.8,2.4,.64,5.5,COAL,0,.13*s,.42*s);
   }
   B(0,10.45,13.3,4,2.4,2.9,COAL);
   beam(-17,1,-3,-19.5,14,-7.5,1.2,1.4,COAL);C(-19.55,14.2,-7.6,1.4,1.4,3.75,SAFFRON,8,-.35,0,.19,.74);
   E(-19.85,16.2,-8.3,1.25,1.25,1.25,0xff503c,0,0,0,1);
 }else if(id===2){
   // Deep Current: open face gasket, light bar and swept hydrofoil ears.
   E(0,1.5,-5.8,17.2,16.4,12.3,ABYSS,0,0,0,0,20);
   E(0,3.7,-6.25,16.6,14.66,12.22,ICE,0,0,0,0,20);
   ring(0,.6,-.37,16.5,2.07,ABYSS,0,0,0,0,28);
   ring(0,.6,.9,16.8,1.4,ICE,0,0,0,0,28);
   ring(0,.6,1.77,16.1,.63,CYAN,0,0,0,.9,28);
   C(0,15.5,1.1,4.75,5.3,6.6,ABYSS,8,H);
   C(0,15.5,4.4,4.27,4.27,2.3,ICE,8,H);
   C(0,15.5,5.72,3.39,3.39,1,INLET,12,H);
   E(0,15.5,6.3,2.54,2.54,.77,MINT,0,0,0,1,12);
   for(const s of sides){
     group(16.7*s,-1,-2,0,0,0,()=>{
       C(0,0,0,7.4,7.4,5.9,ABYSS,12,0,0,H);
       C(2.55*s,0,0,6.4,6.4,2.13,ICE,12,0,0,H);
       C(3.73*s,0,0,4.92,4.92,1,INLET,12,0,0,H);
       C(4.29*s,0,0,3.74,3.74,1.1,MINT,12,0,0,H,1);
       C(5.07*s,0,0,1.65,1.65,1,ABYSS,12,0,0,H);
       facet(k,AZURE,[[0,5,-2],[5*s,16,-10],[3*s,3,-17],[0,-4,-8]],.34);
       facet(k,ICE,[[0,5,-2],[5*s,16,-10],[3*s,6,-9]],.35);
       facet(k,INLET,[[3*s,3,-17],[0,-4,-8],[4*s,-2,-6]],.25);
       facet(k,MINT,[[.6*s,5,-3],[5*s,16,-10],[3*s,8,-6]],.8);
       beam(1*s,0,-5,4.5*s,-1,-14,1.7,1.7,ICE);
     });
     // A short armored breathing hose follows the head, not the independent torso.
     beam(17.25*s,-5,-1,16.25*s,-12,1,2.38,2.38,INLET);
     beam(16.25*s,-12,1,10.5*s,-16,2,2.36,2.36,AZURE);
     C(s*16.28,-11.34,1,1.9,2,2.3,ICE,8,.16,0,-.37*s);
   }
 }else if(id===3){
   // Gilded Eclipse: crown and broken solar aureole, mounted behind the face.
   for(const s of sides){
     ring(0,2,-8.9,21.45,1.02,GILT,0,0,s<0?.31:Math.PI+.31,.63,32,2.52);
     ring(0,2,-8.9,19.9,.4,IVORY,0,0,s<0?.48:Math.PI+.48,.87,24,2.18);
     rock(21.38*s,2,-8.89,2.9,5.8,2.1,IVORY,0,0,0,.5);
     C(16*s,-.3,-1.5,6.52,6.52,4.73,ROYAL,8,0,0,H);
     C(18.52*s,-.3,-1.5,5.68,5.68,1.07,GILT,8,0,0,H, .25);
     B(19.32*s,-.3,-1.5,1.1,4.8,4.8,IRIS,.785);
     beam(14*s,7.58,4.8,17.3*s,16.82,-.6,2.2,2.2,GILT,.29);
     facet(k,IVORY,[[13*s,6,7],[20*s,18,-1],[11*s,10,5]],.48);
     facet(k,GILT,[[13*s,6,7],[20*s,18,-1],[16.1*s,3,-1]],.27);
     facet(k,ROYAL,[[11*s,12,7.6],[14.6*s,15,5],[12.1*s,7.4,5]]);
     facet(k,GILT,[[0,8.2,14],[11.5*s,7,10],[9.8*s,18.8,8],[5.2*s,13,12]],.35);
     facet(k,IVORY,[[0,7.6,14.8],[8*s,9.9,12],[0,22.9,10.7]],.44);
     beam(0,6.2,14.75,12*s,7.9,10.2,1.57,1.25,0xffc74b,.57);
     beam(12*s,7.9,10.2,15*s,7,3,1.74,1.55,GILT,.64);
   }
   B(0,11.95,14.45,7.9,7.9,2.66,ROYAL,-.25,0,.785);
   B(0,12.4,15.65,5.67,5.67,1.8,IRIS,-.24,0,.785,.55);
   B(0,12.92,16.5,3.03,3.03,.84,BLAZE,-.25,0,.785,1);
 }
}
export function jacket(id){
 const k=kit(),{C,E,B,ring,rock,group,beam,finish}=k;
 C(0,10,0,10.13,7.65,14,id===2?ABYSS:COAL,10);C(0,5,0,9.35,8.57,4,INK,10);
 if(id===1){
   C(0,12,0,12.31,9.76,10,FIRE,10);C(0,17,0,11.7,12.7,4,OXIDE,10);
   C(0,8.3,0,10.35,9.89,2,SAFFRON,10,0,0,0,.7);
   B(0,11.7,10.62,2,10,2,COAL);B(0,5,9,4,2.77,1.7,SILVER);
   for(const s of sides){
     C(10.9*s,14,0,6,6.84,6,OXIDE,8,.12,0,-s*.3);
     C(11*s,15.45,0,6.2,7.06,4,FIRE,8,.12,0,-s*.3);
     C(11.5*s,13.06,0,7.13,7.21,1.35,SAFFRON,8,.12,0,-s*.3,.58);
     B(7*s,5,6,5,5.45,4,0x874235,0,.58*s);
     B(7.25*s,5.8,6.55,5.4,1.77,4.44,COAL,0,.58*s);
     B(4.34*s,10.5,-10,6.8,13,6,COAL,.1);
     B(4.34*s,10.5,-13.,5,9.5,1.73,FIRE,.1);
     B(4.34*s,12,-13.72,1.65,4,.75,SAFFRON,.1,0,.49,.75);
   }
   beam(7,17,9.5,-5,7,9.64,2.61,2.5,COAL);B(-4,8.4,10.54,3.45,3.42,1.8,SAFFRON,0,0,.785,.46);
 }else if(id===2){
   C(0,16,0,11.66,10.24,5.5,ICE,10);C(0,8.7,0,10,9,3.34,AZURE,10);
   C(0,12,9.86,5.35,5.2,2.5,ABYSS,10,H);C(0,12,11.09,3.97,4.31,1.8,ICE,10,H);
   C(0,12,12.3,2.9,3,1.57,MINT,10,H,0,0,.8);
   B(0,5,8.3,5,2.68,2,ICE);
   for(const s of sides){
     C(11.5*s,14,-1,5.2,6.27,7.17,ICE,9,.06,.2,-s*.24);
     B(12.6*s,14.33,3.2,5,1.76,2.12,AZURE,0,0,-s*.23,.67);
     C(7.16*s,11.07,-10,4.5,4.44,18,AZURE,12,.15,0,-s*.17,.26);
     for(const j of [5,14.25]) C((6.23+(j-5)*.168)*s,j,-10+(j-11)*.15,4.78,4.78,2.13,ABYSS,12,.15,0,-s*.17);
     E(8.53*s,19.16,-8.8,4.57,4.8,4.53,ICE);
     E(5.9*s,2.67,-11.1,4.57,3.9,4.53,ICE);
   }
 }else{
   C(0,13,0,11.06,10.2,9.4,IRIS,10);C(0,7,0,10.6,8.9,3,GILT,10);
   B(0,5.9,8.6,5,5,3,IVORY,0,0,.785); B(0,6.1,10.3,3.3,3.3,1.3,IRIS,0,0,.785);
   for(const s of sides){
     beam(s*8,15,7.7,0,9,10,2.25,2.26,GILT,.36);
     for(let j=0;j<3;j++){
       let x=(11+j*1.35)*s,y=11+2.39*j;
       C(x,y,-1,5.92,6.22,3.6,j===1?ROYAL:GILT,7,.11,0,s*.26);
       facet(k,j===1?IRIS:IVORY,[[x, y-2, 5],[x+8*s,y+4,2],[x,y+2.4,4.3]],.43);
     }
   }
   B(0,12.8,11.24,5.13,5.13,2,IVORY,0,0,.785); B(0,12.8,12.63,3.36,3.36,1.63,BLAZE,0,0,.785,.92);
 }
 return finish();
}
export function greave(id){
 const {C,B,finish}=kit(),tone=[0,FIRE,AZURE,IRIS][id],trim=[0,SAFFRON,ICE,GILT][id];
 C(0,-3,0,3.98,3.37,6,IRON,8);C(0,-5.5,0,4.4,4.3,3.45,tone,8);
 C(0,-5,0,4.61,4.49,1.56,trim,8);
 B(0,-8.8,1,8,5.23,10.91,id===2?ABYSS:COAL,-.09);
 B(0,-10.4,1,8.51,2.58,12,INK);
 B(0,-8.9,5.7,7.54,2.93,3.14,trim,-.23);
 if(id===2)B(0,-10,7.6,8.53,1.7,7,AZURE,-.085);
 if(id===3)B(0,-6.4,4.2,4.03,4.03,1.32,GILT,0,0,.785);
 return finish();
}
export function glove(id){
 const {C,B,finish}=kit(),tone=[0,FIRE,INLET,ROYAL][id],trim=[0,SAFFRON,ICE,GILT][id];
 C(0,-.47,4.29,4.42,4.5,8.91,tone,8,H-.18);
 C(0,.04,8.28,4.95,4.98,2.94,trim,9,H);
 C(0,.12,9.91,4.8,4.8,.93,id===2?MINT:COAL,9,H,0,0,id===2?.81:0);
 B(0,.73,12.5,7.7,6.92,5.73,id===2?ABYSS:COAL,-.1);B(0,2.78,12.36,6.6,3.8,5.47,tone,-.1);
 for(let x of [-2,0,2])B(x,3.56,14,1.13,2,3.47,trim,-.3);
 return finish();
}
export function trail(id){
 const k=kit(),{C,E,beam,B,finish}=k;
 if(id===1){
   for(const s of sides){
     beam(7*s,0,0,12*s,-1,-14,6.56,2.42,OXIDE);
     beam(12*s,-1,-14,20*s,1,-23,6.23,2.23,FIRE);
     beam(16*s,.1,-18.65,18*s,.68,-21,6.31,2.23,SAFFRON,.59);
   }
 }else if(id===2){
   for(const s of sides){
     C(8*s,-1.6,-6,2.67,2.77,10,ABYSS,8,H);C(8*s,-1.6,-10.9,2.94,3.39,1.94,ICE,8,H);
     C(8*s,-1.6,-12.9,2.39,2.34,2,MINT,8,H,0,0,1);
   }
 }else{
   // Pleated cape with three tapered tails and bright gold piping.
   const join=[[0,0,0],[7,0,-1],[13,1,0],[16,1,-1]],
       hem=[[0,-11,-24],[8,-14,-15],[16,-10,-22],[21,-8,-20]];
   for(const s of sides){
     const mirror=q=>[q[0]*s,q[1],q[2]];
     for(let i=0;i<3;i++){
       let a=mirror(join[i]),b=mirror(join[i+1]),c=mirror(hem[i+1]),d=mirror(hem[i]);
       facet(k,[IRIS,ROYAL,0x512d99][i],[a,b,c,d],.25);
       beam(...d,...c,1.32,1.25,IVORY,.54);
       if(i===2)beam(...b,...c,1.65,1.61,GILT,.55);
     }
     beam(0,-1,-3,6.2*s,-4.45,-8,1.36,1.36,GILT,.44);
     beam(6.2*s,-4.45,-8,0,-6.45,-14,1.37,1.37,GILT,.44);
   }
   B(0,-4.3,-9,4.23,1.41,4.23,BLAZE,-.5,.78,0,.8);
 }
 return finish();
}
