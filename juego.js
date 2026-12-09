{
// ===================== AJUSTES =====================
const CONFIG = {
  LINK_FINAL: "https://open.spotify.com/playlist/0uZcLrghBRIiaA2qpdscv2?si=6ee0c2773c7b40cb",  // ← a dónde lleva la imagen al completar el rompecabezas
  IMAGEN: "rompecabezas.jpg",          // ← archivo de la imagen (proporción 16:9)
  COLUMNAS: 4, FILAS: 3,               // 4 x 3 = 12 piezas
  VIDAS: 3,
  SOMBRAS: 8,                          // cuántos enemigos (máximo 8)
  VELOCIDAD: 62,                       // velocidad del personaje
  RECARGA_DESTELLO: 5,                 // segundos para volver a usar el destello
  CONGELAR: 3.5,                       // segundos que una sombra queda congelada
  ALCANCE_DESTELLO: 58                 // qué tan lejos llega el destello
};
// =================================================================

const T=12, MW=64, MH=40, N=CONFIG.COLUMNAS*CONFIG.FILAS;
const $=id=>document.getElementById(id);
const cv=$('game'), ctx=cv.getContext('2d'); ctx.imageSmoothingEnabled=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let VW=384,VH=216;
let seed=7; const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

// ---------- MAPA: salas y pasillos ----------
// Cada sala es [x, y, ancho, alto] en casillas de 12 px. El mapa mide 64 x 40 casillas.
const G=Array.from({length:MH},()=>Array(MW).fill('#'));
const fill=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)G[j][i]=c};
const ROOMS={
  altar:[20,13,24,15], biblioteca:[2,2,14,10], capilla:[22,2,20,7], ataudes:[48,2,14,10],
  estatuas:[2,15,12,10], jardin:[50,15,12,10], osario:[2,28,14,10], baile:[22,31,20,7], bodega:[48,28,14,10]};
const HALLS=[[16,5,6,2],[42,5,6,2],[31,9,2,4],[7,12,2,3],[14,19,6,2],[7,25,2,3],[55,12,2,3],[44,19,6,2],[55,25,2,3],[16,33,6,2],[42,33,6,2],[31,28,2,3]];
Object.values(ROOMS).concat(HALLS).forEach(r=>fill(...r,'.'));
for(let j=9;j<=30;j++)for(let i=31;i<=32;i++)if(G[j][i]=='.')G[j][i]='c';
for(let j=19;j<=20;j++)for(let i=14;i<=49;i++)if(G[j][i]=='.')G[j][i]='c';
fill(28,18,8,5,'F'); // altar del rompecabezas
const TORCHES=[[21,14],[42,14],[21,26],[42,26],[14,10],[23,3],[40,3],[60,3],[3,16],[60,16],[3,36],[23,36],[40,36],[60,36]];
TORCHES.forEach(([x,y])=>G[y][x]='T');
// casillas reservadas junto a pasillos, para que los muebles nunca tapen el paso
const RES=new Set();HALLS.forEach(([x,y,w,h])=>{for(let j=y-1;j<=y+h;j++)for(let i=x-1;i<=x+w;i++)RES.add(i+','+j)});
const DECO=[],LIGHTS=[];
function put(type,i,j,w=1,h=1,solidObj=true){
  for(let b=j;b<j+h;b++)for(let a=i;a<i+w;a++){const c=(G[b]||[])[a];if(c!='.'||RES.has(a+','+b))return false}
  if(solidObj)for(let b=j;b<j+h;b++)for(let a=i;a<i+w;a++)G[b][a]='X';
  DECO.push({type,i,j,w,h});return true}
const light=(x,y,r,c)=>LIGHTS.push({x,y,r,c});
// Biblioteca
put('shelf',3,2,5,1);put('shelf',10,2,5,1);put('shelf',4,5,4,1);put('shelf',10,5,4,1);put('shelf',4,8,4,1);put('shelf',10,8,4,1);
put('candles',8,10,1,1,false);light(8*T+6,10*T+4,24,'pink');
// Capilla
put('altarTable',29,2,6,1);light(29*T+6,2*T+2,26,'pink');light(34*T+6,2*T+2,26,'pink');
put('pew',24,5,5,1);put('pew',35,5,5,1);put('pew',24,7,5,1);put('pew',35,7,5,1);
// Cripta de ataúdes
[50,53,56,59].forEach(i=>{put('coffin',i,4,1,2);put('coffin',i,8,1,2)});
// Galería de estatuas
put('statue',4,17);put('statue',11,17);put('statue',4,22);put('statue',11,22);put('fountain',7,19,2,2);light(8*T,20*T,22,'green');
// Jardín muerto (hongos que brillan)
put('tree',52,17);put('tree',59,18);put('tree',53,23);put('grave',56,16);put('grave',58,22);put('grave',51,20);put('grave',60,21);
// Osario
put('skulls',3,30,2,1);put('skulls',11,30,2,1);put('skulls',6,34,2,1);put('skulls',12,36,2,1);
// Salón de baile en ruinas
fill(26,33,2,2,'O');fill(37,34,2,2,'O');put('chandelier',31,34,2,2);
[24,28,35,39].forEach(i=>put('mirror',i,31));
// Bodega
[[50,30],[51,30],[50,31],[52,35],[57,35],[58,35]].forEach(([i,j])=>put('barrel',i,j));
[[58,30],[59,30],[59,31],[51,36]].forEach(([i,j])=>put('crate',i,j));
// Salón del altar
[[24,15],[39,15],[24,25],[39,25]].forEach(([i,j])=>put('pillar',i,j));
put('candelabra',27,18);put('candelabra',36,18);light(27*T+6,18*T,30,'pink');light(36*T+6,18*T,30,'pink');
// detalles sueltos al azar (huesos, piedras, charcos, hongos, telarañas)
const inRoom=(r,i,j)=>i>=r[0]&&i<r[0]+r[2]&&j>=r[1]&&j<r[1]+r[3];
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){if(G[j][i]!='.'||RES.has(i+','+j))continue;const v=rnd();
  if(inRoom(ROOMS.jardin,i,j)){if(v<.22){put('mushroom',i,j,1,1,false);light(i*T+6,j*T+8,16,'green')}else if(v<.3)put('grass',i,j,1,1,false)}
  else if(inRoom(ROOMS.osario,i,j)){if(v<.3)put('bones',i,j,1,1,false)}
  else if(v<.04)put('bones',i,j,1,1,false);else if(v<.09)put('rubble',i,j,1,1,false);else if(v<.12)put('puddle',i,j,1,1,false)}
Object.values(ROOMS).forEach(([x,y,w])=>{put('web',x,y,1,1,false);put('webR',x+w-1,y,1,1,false)});
const BANNERS=[[8,1],[26,1],[37,1],[54,1],[26,12],[37,12],[29,30],[34,30]];
const solid=c=>c=='#'||c=='F'||c=='T'||c=='P'||c=='O'||c=='X';
const tileAt=(x,y)=>(G[Math.floor(y/T)]||[])[Math.floor(x/T)]||'#';
const blocked=(x,y,hw,hh)=>solid(tileAt(x-hw,y-hh))||solid(tileAt(x+hw,y-hh))||solid(tileAt(x-hw,y-.01))||solid(tileAt(x+hw,y-.01));
function moveBody(o,mx,my,hw,hh){let hit=false;
  if(!blocked(o.x+mx,o.y,hw,hh))o.x+=mx;else hit=true;
  if(!blocked(o.x,o.y+my,hw,hh))o.y+=my;else hit=true;return hit}
// casillas a las que se puede llegar caminando desde el inicio (para esconder piezas solo ahí)
const REACH=new Set();{const q=[[32,25]];REACH.add('32,25');while(q.length){const [i,j]=q.pop();
  for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){const k=a+','+b;if(!REACH.has(k)&&!solid((G[b]||[])[a]||'#')){REACH.add(k);q.push([a,b])}}}}

// ---------- dibujo fijo de la mazmorra ----------
const mapC=document.createElement('canvas'); mapC.width=MW*T; mapC.height=MH*T;
const m=mapC.getContext('2d'); const R=(c,x,y,w,h)=>{m.fillStyle=c;m.fillRect(x,y,w,h)};
const isC=(i,j)=>{const c=(G[j]||[])[i];return c=='c'||c=='F'};
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){
  const c=G[j][i],x=i*T,y=j*T;
  if(c=='#'){
    const below=(G[j+1]||[])[i];
    if(below&&below!='#'){ // cara del muro con ladrillos
      R('#2c3430',x,y,T,T);
      for(let r=0;r<3;r++){R('#181e1b',x,y+r*4+3,T,1);R('#181e1b',x+((r+i)%2?2:8),y+r*4,1,3)}
      R('#3f4c45',x,y,T,1);
      if(rnd()<.25)R('#2f4a3a',x+(rnd()*10|0),y+T-2,2,2);
      if(rnd()<.12){R('#1f5a48',x+(rnd()*9|0),y,1,4+(rnd()*6|0))} // enredaderas
    }else{R('#0c110e',x,y,T,T);if(rnd()<.5)R('#151b18',x+(rnd()*10|0),y+(rnd()*10|0),2,1)}
    continue;
  }
  if(c=='c'){
    R('#560e21',x,y,T,T); if((i+j)%2==0)R('#6c1529',x+4,y+4,4,4);
    if(!isC(i,j-1))R('#c23a63',x,y+1,T,1); if(!isC(i,j+1))R('#c23a63',x,y+T-2,T,1);
    if(!isC(i-1,j))R('#c23a63',x+1,y,1,T); if(!isC(i+1,j))R('#c23a63',x+T-2,y,1,T);
  }else if(c=='F'){R('#161b19',x,y,T,T)}
  else{
    R(['#232a27','#262e2a','#212824'][rnd()*3|0],x,y,T,T);
    R('#171c1a',x+T-1,y,1,T);R('#171c1a',x,y+T-1,T,1);
    if(rnd()<.3){const a=x+2+(rnd()*6|0),b=y+2+(rnd()*6|0);R('#1a201d',a,b,3,1);R('#1a201d',a+2,b+1,1,2)}
    if(rnd()<.08)R('#34503f',x+(rnd()*9|0),y+(rnd()*9|0),2,1);
  }
  if((G[j-1]||[])[i]=='#'){m.fillStyle='rgba(0,0,0,.4)';m.fillRect(x,y,T,3)}
  if(c=='T'){R('rgba(0,0,0,.4)',x+1,y+10,11,2);R('#3a2620',x+2,y+7,8,4);R('#8a5a3a',x+1,y+6,10,2);R('#c48a5a',x+2,y+6,8,1);R('#2a1a16',x+4,y+11,4,1)}
  if(c=='O'){R('#020403',x,y,T,T);R('#07100c',x+3,y+3,6,6);
    for(let k=0;k<4;k++){if((G[j-1]||[])[i]!='O')R('#212824',x+k*3,y,2,1+(rnd()*3|0));if((G[j+1]||[])[i]!='O')R('#212824',x+k*3+1,y+T-2,2,2)}
    if(G[j][i-1]!='O')R('#212824',x,y+2,1+(rnd()*2|0),7); if(G[j][i+1]!='O')R('#212824',x+T-2,y+3,2,6)}
}
// estandartes en las paredes
BANNERS.forEach(([i,j])=>{const x=i*T,y=j*T;R('#7a1a30',x+3,y+1,6,10);R('#c23a63',x+3,y+1,6,1);R('#2c3430',x+5,y+10,2,1);R('#ffd1df',x+5,y+5,2,1);R('#ffd1df',x+6,y+4,1,3)});
// muebles y objetos (se dibujan en orden de arriba hacia abajo)
const BOOK=['#c23a63','#2f6b57','#e8d9c0','#7a1a30','#3e8a6e','#ff8fab','#1d3d33'];
const DRAW={
  shelf(x,y,w){for(let k=0;k<w;k++){const X=x+k*T;R('#2a1d16',X,y-6,T,T+6);R('#4a3324',X,y-6,T,1);
    for(const sy of [y-4,y+1]){R('#120c09',X+1,sy,T-2,4);for(let b=0;b<5;b++)if(rnd()<.85){const h=2+(rnd()*2|0);R(BOOK[rnd()*BOOK.length|0],X+1+b*2,sy+4-h,2,h)}}
    R('#3a2a1e',X,y+5,T,1)}R('rgba(0,0,0,.4)',x,y+T-4,w*T,3)},
  pew(x,y,w){R('rgba(0,0,0,.4)',x,y+9,w*T,2);R('#3a2619',x,y+2,w*T,7);R('#5a3c26',x,y+2,w*T,2);for(let k=0;k<w;k++)R('#2a1a10',x+k*T+5,y+4,1,5)},
  altarTable(x,y,w){R('#4a5852',x,y-2,w*T,12);R('#5f6f67',x,y-2,w*T,2);R('#8a1f40',x+6,y,w*T-12,9);R('#c23a63',x+6,y,w*T-12,1);
    const c=x+w*T/2;R('#ffd1df',c-1,y+3,2,1);R('#ffd1df',c-.5,y+2,1,3);[6,w*T-7].forEach(o=>{R('#e8d9c0',x+o,y-6,2,5)})},
  coffin(x,y){R('rgba(0,0,0,.4)',x+1,y+21,11,3);R('#2a1c15',x+2,y+1,8,22);R('#2a1c15',x+1,y+4,10,10);R('#4a3222',x+3,y+2,6,19);R('#4a3222',x+2,y+5,8,8);
    R('#c23a63',x+5,y+6,2,9);R('#c23a63',x+3,y+8,6,2)},
  statue(x,y){R('rgba(0,0,0,.4)',x+2,y+10,10,2);R('#3b4741',x+1,y+5,10,6);R('#56665d',x+1,y+5,10,1);R('#5f6f67',x+3,y-7,6,12);R('#6f8077',x+3,y-7,2,12);
    R('#6f8077',x+4,y-11,4,4);R('#2f3833',x+4,y-9,4,2);R('#4a5852',x+2,y-4,1,6);R('#4a5852',x+9,y-4,1,6);R('#242c28',x+6,y-2,1,3)},
  fountain(x,y){R('#3b4741',x+1,y+2,22,20);R('#56665d',x+1,y+2,22,2);R('#17322a',x+3,y+5,18,15);R('#3e8a6e',x+5,y+8,4,1);R('#3e8a6e',x+13,y+15,5,1);R('#56665d',x+10,y+8,4,8);R('#7dffb5',x+11,y+7,2,1)},
  tree(x,y){R('rgba(0,0,0,.4)',x+1,y+10,11,2);R('#2a2420',x+5,y-12,3,23);R('#2a2420',x+1,y-10,5,1);R('#2a2420',x+1,y-13,1,3);R('#2a2420',x+8,y-6,4,1);R('#2a2420',x+11,y-9,1,3);
    R('#2a2420',x+3,y+9,8,2);R('#3a322c',x+5,y-12,1,22)},
  grave(x,y){R('#2a2420',x+1,y+9,10,3);R('#3b4741',x+2,y+1,8,9);R('#56665d',x+3,y,6,2);R('#56665d',x+2,y+1,1,8);R('#242c28',x+5,y+3,2,5);R('#242c28',x+4,y+4,4,1);R('#1f5a48',x+2,y+7,2,2)},
  skulls(x,y,w){R('#3a3328',x,y+4,w*T,8);for(let k=0;k<w*3;k++){const sx=x+k*4,sy=y+2+(k%2)*3;R('#d8d0be',sx,sy,4,4);R('#111',sx+1,sy+1,1,1);R('#111',sx+3,sy+1,1,1)}},
  chandelier(x,y){const g='#8a6a3a';R(g,x+3,y+3,18,2);R(g,x+3,y+19,18,2);R(g,x+3,y+3,2,18);R(g,x+19,y+3,2,18);R(g,x+11,y+3,2,18);
    for(let k=0;k<6;k++)R(k%2?'#ffd1df':'#b6ffd5',x+4+k*3,y+6+(k%3)*5,1,2);R('#4a4a4a',x+22,y+2,1,6)},
  mirror(x,y){R('#8a3d5c',x+2,y-6,8,15);R('#0f2a22',x+3,y-5,6,12);R('#3e8a6e',x+4,y-4,1,4);R('#cfe8dc',x+6,y,1,1);R('#cfe8dc',x+7,y+1,1,2)},
  barrel(x,y){R('rgba(0,0,0,.4)',x+2,y+10,10,2);R('#4a3020',x+2,y+1,8,10);R('#6a4630',x+3,y+1,2,10);R('#2a2420',x+2,y+3,8,1);R('#2a2420',x+2,y+8,8,1);R('#5a3a26',x+3,y,6,2)},
  crate(x,y){R('rgba(0,0,0,.4)',x+2,y+10,10,2);R('#5a3c26',x+1,y+1,10,10);R('#3a2619',x+1,y+1,10,1);R('#3a2619',x+1,y+10,10,1);for(let k=0;k<10;k++)R('#3a2619',x+1+k,y+1+k,1,1)},
  pillar(x,y){R('rgba(0,0,0,.4)',x+3,y+9,10,3);R('#3b4741',x+2,y-4,8,14);R('#56665d',x+2,y-4,2,14);R('#242c28',x+8,y-4,2,14);R('#4a5852',x+1,y-6,10,3);R('#2f3833',x+1,y+8,10,2)},
  candelabra(x,y){R('#8a6a3a',x+5,y-2,2,12);R('#8a6a3a',x+3,y+9,6,2);R('#8a6a3a',x+2,y+1,8,1);R('#8a6a3a',x+2,y-1,1,2);R('#8a6a3a',x+9,y-1,1,2);
    R('#e8d9c0',x+2,y-4,1,3);R('#e8d9c0',x+5,y-5,2,3);R('#e8d9c0',x+9,y-4,1,3)},
  candles(x,y){R('#e8d9c0',x+3,y+5,2,5);R('#e8d9c0',x+7,y+6,2,4);R('#e8d9c0',x+5,y+8,1,3);R('#cfc6b4',x+2,y+10,8,1)},
  bones(x,y){const a=rnd()*4|0;R('#cfc6b4',x+2+a,y+6,6,1);R('#cfc6b4',x+1+a,y+5,2,1);R('#cfc6b4',x+7+a,y+7,2,1);if(rnd()<.5){R('#d8d0be',x+5,y+2,3,3);R('#111',x+5,y+3,1,1);R('#111',x+7,y+3,1,1)}},
  rubble(x,y){for(let k=0;k<4;k++)R(['#3b4741','#4a5852','#2f3833'][k%3],x+1+(rnd()*9|0),y+1+(rnd()*9|0),2,2)},
  puddle(x,y){R('#16302a',x+2,y+4,8,5);R('#24453b',x+3,y+4,5,1)},
  mushroom(x,y){const a=rnd()*5|0;R('#cfe8dc',x+3+a,y+7,1,3);R('#7dffb5',x+2+a,y+6,3,1);R('#cfe8dc',x+6+a,y+8,1,2);R('#b6ffd5',x+5+a,y+7,3,1)},
  grass(x,y){for(let k=0;k<4;k++)R('#2f6b57',x+1+(rnd()*10|0),y+4+(rnd()*6|0),1,3)},
  web(x,y){for(let k=0;k<9;k++){R('rgba(220,235,228,.22)',x+k,y,1,1);R('rgba(220,235,228,.22)',x,y+k,1,1);R('rgba(220,235,228,.18)',x+k,y+(k>>0)-k+((9-k)>>1),1,1)}R('rgba(220,235,228,.2)',x,y,1,1);for(let k=0;k<7;k++)R('rgba(220,235,228,.2)',x+k,y+7-k,1,1)},
  webR(x,y){for(let k=0;k<9;k++){R('rgba(220,235,228,.22)',x+T-1-k,y,1,1);R('rgba(220,235,228,.22)',x+T-1,y+k,1,1)}for(let k=0;k<7;k++)R('rgba(220,235,228,.2)',x+T-1-k,y+7-k,1,1)}
};
DECO.slice().sort((a,b)=>a.j-b.j).forEach(d=>DRAW[d.type](d.i*T,d.j*T,d.w,d.h));

// ---------- SPRITES (pixel art original) ----------
const PAL={h:'#0e0d0e',H:'#2f4a40',s:'#f6ddd3',S:'#efcabe',q:'#d8b3a8',e:'#120a0c',l:'#ec5a78',j:'#1a1819',J:'#34302f',t:'#0a0909',n:'#ffc2d8',d:'#a8cfc6',D:'#73a097',b:'#080808',g:'#8f9a93',f:'#b6ffd5',k:'#030604',w:'#eafff3',m:'#cfe8dc',z:'#1d5c4a'};
function spr(rows,only){const w=Math.max(...rows.map(r=>r.length)),c=document.createElement('canvas');c.width=w;c.height=rows.length;const x=c.getContext('2d');
  rows.forEach((r,j)=>[...r].forEach((ch,i)=>{if(ch=='.'||(only&&!only.includes(ch)))return;x.fillStyle=PAL[ch];x.fillRect(i,j,1,1)}));return c}
function flipC(c){const d=document.createElement('canvas');d.width=c.width;d.height=c.height;const x=d.getContext('2d');x.translate(c.width,0);x.scale(-1,1);x.drawImage(c,0,0);return d}
// Personaje: inspirado en Wonbin (RIIZE): cabello negro largo con raya al medio y flequillo cortina,
// corte wolf/mullet que se abre en los hombros, piel clara, labios rosados, chaqueta negra amplia
// con cuello, camiseta negra, collar de estrella, jeans claros. Linterna verde.
const BODY={
 down:[".....hhhhhh.....","...hhhhhhhhhh...","..hhhhhhHhhhhh..","..hhhhhhshhhhh..",".hhhhhhsshhhhhh.",".hhhhhsssshhhhh.",".hhhhsssssshhhh.",".hhhhseSSeshhhh.",".hhhhssSSsshhhh.",".hhhhssllsshhhh.",".hhhhhsssshhhhh.","hhhhhh.ss.hhhhhh","hhhjjjtsstjjjhhh",".hJjjjtnntjjjJh.","..JjjjttttjjjJ..",".JJjjjttttjjjJJ.",".Jjjjjttttjjjjg.",".sjjjjttttjjjsf.","..jjjjbbbbjjj.g.","..jjjddddddjjj.."],
 up:[".....hhhhhh.....","...hhhhhhhhhh...","..hhhhhhHhhhhh..","..hhhhhHhhhhhh..",".hhhhhhhhhhhhhh.",".hhhhhhhhhhhhhh.",".hhhhhhhhhhhhhh.",".hhhhhhhHhhhhhh.",".hhhhhhhhhhhhhh.",".hhhhhhhhhhhhhh.",".hhhhhhhhhhhhhh.","hhhhhhhhhhhhhhhh","hhhjjhhhhhhjjhhh",".hJjjhhhhhhjjJh.","..JjjjjhhjjjjJ..",".JJjjjjjjjjjjJJ.",".Jjjjjjjjjjjjjj.",".sjjjjjjjjjjjjs.","..jjjjjjjjjjjj..","..jjjddddddjjj.."],
 side:[".....hhhhhh.....","...hhhhhhhhhh...","..hhhhhhhHhhhh..","..hhhhhhhhhhhhh.",".hhhhhhhhhhhhhh.",".hhhhhhhhhhssss.",".hhhhhhhhhhsses.",".hhhhhhhhhhssss.",".hhhhhhhhhhsssl.",".hhhhhhhhhhsss..","hhhhhhhhhh.ss...","hhhhhhhhhjjss...",".hhhhhjjjjtn....","..hhjjjjjjtt....","...Jjjjjjjjt....","...JjjjjjjjJ....","...jjjjjjjjsg...","...jjjjjjjj.f...","...jjjjjjjj.g...","...jjddddjj....."]};
const LEGS={
 v:[["....dddddddd....","....ddD..Ddd....","....ddd..ddd....","....bbb..bbb...."],["....dddddddd....","....ddd..ddd....","....bbb..ddd....","........bbb....."],["....dddddddd....","....ddd..ddd....","....ddd..bbb....","....bbb........."]],
 s:[[".....dddddd.....",".....dd..dd.....","....dd....dd....","....bb....bb...."],[".....dddddd.....","......dddd......","......dddd......","......bbbb......"],[".....dddddd.....",".....ddd.dd.....",".....dd...dd....",".....bb...bb...."]]};
for(const d in BODY)BODY[d]=BODY[d].map(r=>r.replace(/[eSl]/g,'q')); // cara lisa, sin rasgos
const PS={};
for(const d of ['down','up','side']){PS[d]=[0,1,2].map(f=>spr(BODY[d].concat(LEGS[d=='side'?'s':'v'][f])));if(d=='side')PS.sideL=PS.side.map(flipC)}
// Sombras: criaturas originales con ojos pálidos y sonrisa torcida.
const SH=[
 ["....kkkkkk....","..kkkkkkkkkk..",".kkkkkkkkkkkk.",".kkwwkkkkwwkk.","kkkwwwkkwwwkkk","kkkkwkkkkwkkkk","kkkkkkkkkkkkkk","kkmkmkmkmkmkkk","kkkmkmkmkmkkkk","kkkkkkkkkkkkkk","kkkkkkkkkkkkkk","kkkkkkkkkkkkkk","k.kkk.kkkk.kk.","..k....k...k.."],
 ["....kkkkkk....","..kkkkkkkkkk..",".kkkkkkkkkkkk.",".kkwwkkkkwwkk.","kkkwwwkkwwwkkk","kkkkwkkkkwkkkk","kkkkkkkkkkkkkk","kkmkmkmkmkmkkk","kkkmkmkmkmkkkk","kkkkkkkkkkkkkk","kkkkkkkkkkkkkk","kkkkkkkkkkkkkk",".kk.kkkk.kkk.k",".k....k....k.."]];
const SHS=SH.map(r=>spr(r)), SHE=SH.map(r=>spr(r,'wm')), SHF=SH.map(r=>spr(r.map(x=>x.replace(/k/g,'z'))));
const pieceS=(()=>{const c=document.createElement('canvas');c.width=9;c.height=9;const x=c.getContext('2d');
  x.fillStyle='#ff6f9b';x.fillRect(1,2,6,6);x.fillRect(3,0,2,2);x.fillRect(7,4,2,2);
  x.fillStyle='#ffd1df';x.fillRect(1,2,6,1);x.fillRect(1,2,1,6);x.fillRect(3,0,2,1);
  x.fillStyle='#b02d5a';x.fillRect(1,7,6,1);x.fillRect(6,3,1,5);return c})();

// ---------- imagen del rompecabezas ----------
const FX=336,FY=219,FW=96,FH=54; // posición del marco en el centro del mapa
const img=new Image(); let small=null;
img.onload=()=>{small=document.createElement('canvas');small.width=FW;small.height=FH;const s=small.getContext('2d');s.imageSmoothingQuality='high';s.drawImage(img,0,0,FW,FH)};
img.src=CONFIG.IMAGEN; $('finalImg').src=CONFIG.IMAGEN; $('finalLink').href=CONFIG.LINK_FINAL;

// ---------- estado del juego ----------
const START={x:32*T,y:25*T+10};
const P={x:START.x,y:START.y,dir:'down',flip:false,anim:0,moving:false,hp:CONFIG.VIDAS,inv:0};
const inCenter=(i,j)=>i>=20&&i<=43&&j>=13&&j<=27;
const pieces=[];
{const cands=[];for(let j=0;j<MH;j++)for(let i=0;i<MW;i++)if((G[j][i]=='.'||G[j][i]=='c')&&!inCenter(i,j)&&REACH.has(i+','+j))cands.push([i,j]);
 shuffle(cands);const slots=shuffle([...Array(N).keys()]);
 for(let gap=6;gap>=0&&pieces.length<N;gap--)for(const [i,j] of cands){if(pieces.length>=N)break;
   if(pieces.some(p=>Math.hypot(p.i-i,p.j-j)<gap))continue;
   pieces.push({i,j,x:i*T+6,y:j*T+9,got:false,ph:Math.random()*6})}
 pieces.forEach((p,k)=>p.slot=slots[k])}
const SPAWNS=[[9,7],[55,7],[8,20],[56,20],[9,32],[55,33],[27,4],[32,35]].map(([i,j])=>{for(let r=0;r<4;r++)for(let a=i-r;a<=i+r;a++)for(let b=j-r;b<=j+r;b++)if(REACH.has(a+','+b)&&!solid(G[b][a]))return[a,b];return[i,j]});
const E=SPAWNS.slice(0,clamp(CONFIG.SOMBRAS,0,SPAWNS.length)).map(([i,j])=>({x:i*T+6,y:j*T+9,sx:i*T+6,sy:j*T+9,a:Math.random()*6.3,t:1,ph:Math.random()*4}));
const placed=Array(N).fill(false); let found=0,placedN=0,done=false,state='intro',time=0,deadT=0;
const flying=[];
const nearTorch=(x,y)=>TORCHES.some(([i,j])=>Math.hypot(i*T+6-x,j*T+6-y)<28);

// ---------- HUD ----------
const HEART='<svg viewBox="0 0 7 6" shape-rendering="crispEdges"%C><path d="M1 0h2v1h1V0h2v1h1v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1H0V1h1z"/></svg>';
$('mini').style.gridTemplateColumns=`repeat(${CONFIG.COLUMNAS},10px)`;
function hud(){
  $('hearts').innerHTML=Array.from({length:CONFIG.VIDAS},(_,i)=>HEART.replace('%C',i<P.hp?'':' class="off"')).join('');
  $('countTxt').textContent=`${found}/${N}`;
  $('mini').innerHTML=placed.map(v=>`<i class="${v?'on':''}"></i>`).join('');
}
let toastT;function toast(msg,ms=1800){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),ms)}

// ---------- MÚSICA Y SONIDOS (se generan en el navegador) ----------
const A={ctx:null,master:null,rev:null,muted:false};
try{A.muted=localStorage.getItem('cripta-mute')=='1'}catch(e){}
const hz=n=>440*Math.pow(2,(n-69)/12);
function startAudio(){
  try{
    if(A.ctx){A.ctx.resume();return}
    const c=A.ctx=new (window.AudioContext||window.webkitAudioContext)();
    A.master=c.createGain();A.master.gain.value=A.muted?0:.7;
    const comp=c.createDynamicsCompressor();A.master.connect(comp);comp.connect(c.destination);
    // eco de cripta (reverberación)
    const len=c.sampleRate*3.2,buf=c.createBuffer(2,len,c.sampleRate);
    for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
    A.rev=c.createConvolver();A.rev.buffer=buf;const wet=c.createGain();wet.gain.value=.55;A.rev.connect(wet);wet.connect(A.master);
    // zumbido grave de fondo
    const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;const dg=c.createGain();dg.gain.value=.05;lp.connect(dg);dg.connect(A.master);
    [[55,'sawtooth'],[82.6,'sawtooth'],[27.5,'sine']].forEach(([f,t])=>{const o=c.createOscillator();o.type=t;o.frequency.value=f;o.connect(lp);o.start()});
    const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=.07;lg.gain.value=120;lfo.connect(lg);lg.connect(lp.frequency);lfo.start();
    // caja musical: canción de cuna en menor
    const MEL=[69,null,72,null,76,null,75,null,74,null,72,71,null,68,null,null,69,null,72,null,76,null,79,null,77,76,null,75,null,null,null,null];
    const BASS=[45,41,44,40];let step=0,next=c.currentTime+.3,loop=0;
    setInterval(()=>{while(next<c.currentTime+.5){
      let n=MEL[step%32];if(n&&loop%2)n-=5;
      if(n)bell(next,n,.12,1.6);
      if(step%8==0)bell(next,BASS[(step/8)%4]-(loop%2?5:0),.10,3.5);
      if(step%64==40&&Math.random()<.6)whisper(next);
      next+=.42;step++;if(step%32==0)loop++}},120);
    applyMute();
  }catch(e){}
}
function bell(t,n,v,dur){const c=A.ctx,g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  g.connect(A.master);g.connect(A.rev);
  [[1,'sine',1],[2.01,'triangle',.25],[4.2,'sine',.06]].forEach(([k,ty,a])=>{const o=c.createOscillator(),og=c.createGain();o.type=ty;o.frequency.value=hz(n)*k;og.gain.value=a;o.connect(og);og.connect(g);o.start(t);o.stop(t+dur+.1)})}
function whisper(t){const c=A.ctx,len=c.sampleRate*3,b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  const s=c.createBufferSource();s.buffer=b;const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=8;f.frequency.setValueAtTime(400,t);f.frequency.linearRampToValueAtTime(1400,t+3);
  const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+1.4);g.gain.linearRampToValueAtTime(0,t+3);s.connect(f);f.connect(g);g.connect(A.rev);s.start(t)}
function sfx(kind){if(!A.ctx)return;const t=A.ctx.currentTime;
  if(kind=='piece')[76,79,84].forEach((n,i)=>bell(t+i*.07,n,.16,.8));
  if(kind=='place')bell(t,88,.08,1);
  if(kind=='flash')[84,88,91,96].forEach((n,i)=>bell(t+i*.03,n,.09,1.2));
  if(kind=='done')[69,72,76,81,84,88].forEach((n,i)=>bell(t+i*.12,n,.15,2.5));
  if(kind=='hurt'){const o=A.ctx.createOscillator(),g=A.ctx.createGain();o.type='square';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(40,t+.3);
    g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g);g.connect(A.master);o.start(t);o.stop(t+.4)}}
function applyMute(){$('muteBtn').textContent='♪ '+(A.muted?'no':'sí');$('muteBtn').setAttribute('aria-label','Música '+(A.muted?'apagada':'encendida'));$('muteBtn').setAttribute('aria-pressed',A.muted);
  if(A.master)A.master.gain.setTargetAtTime(A.muted?0:.7,A.ctx.currentTime,.05)}
$('muteBtn').onclick=()=>{A.muted=!A.muted;try{localStorage.setItem('cripta-mute',A.muted?'1':'0')}catch(e){}startAudio();applyMute()};

// ---------- controles ----------
const K={up:false,down:false,left:false,right:false};
const KEYS={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
const FLASHKEYS=['Space','KeyJ','KeyK','KeyX'];
addEventListener('keydown',e=>{const k=KEYS[e.code];if(k&&state!='intro'){K[k]=true;e.preventDefault()}
  if(state!='intro'&&FLASHKEYS.includes(e.code)){e.preventDefault();if(!e.repeat)flash()}
  if(state=='intro'&&(e.code=='Enter'||e.code=='Space')&&document.activeElement==document.body){e.preventDefault();begin()}});
addEventListener('keyup',e=>{const k=KEYS[e.code];if(k)K[k]=false});
addEventListener('blur',()=>{for(const k in K)K[k]=false});
$('flashBtn').addEventListener('pointerdown',e=>{e.preventDefault();$('flashBtn').classList.add('on');flash()});
['pointerup','pointercancel','pointerleave'].forEach(ev=>$('flashBtn').addEventListener(ev,()=>$('flashBtn').classList.remove('on')));
// pantalla completa (en celular también intenta girar a horizontal)
function goFull(){const d=document.documentElement,req=d.requestFullscreen||d.webkitRequestFullscreen;
  try{const r=req&&req.call(d);if(r&&r.then)r.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(_){}}).catch(()=>{})}catch(_){}}
$('fsBtn').onclick=()=>{if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else goFull()};
if(!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen))$('fsBtn').hidden=true;
document.addEventListener('contextmenu',e=>{if(e.target.closest('.game'))e.preventDefault()});
$('flashHud').onclick=()=>flash();
document.querySelectorAll('.pad button[data-k]').forEach(b=>{const k=b.dataset.k;
  const on=e=>{e.preventDefault();K[k]=true;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}};
  const off=()=>{K[k]=false;b.classList.remove('on')};
  b.addEventListener('pointerdown',on);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,off));
  b.addEventListener('contextmenu',e=>e.preventDefault())});
function begin(){startAudio();if(matchMedia('(pointer:coarse)').matches)goFull();$('intro').hidden=true;state='play';cv.focus?.()}
$('startBtn').onclick=begin;
$('closeFinal').onclick=()=>{$('final').hidden=true};
$('seeBtn').onclick=()=>{$('final').hidden=false};

// ---------- lógica ----------
let cd=0,flashT=0,flashX=0,flashY=0,lastPct=-1;
function flash(){
  if(state!='play'||cd>0)return;
  cd=CONFIG.RECARGA_DESTELLO;flashT=.6;flashX=P.x;flashY=P.y-12;sfx('flash');
  let n=0;for(const e of E){const d=Math.hypot(e.x-P.x,e.y-P.y);if(d<CONFIG.ALCANCE_DESTELLO){
    e.frozen=CONFIG.CONGELAR;n++;const a=Math.atan2(e.y-P.y,e.x-P.x);for(let i=0;i<4;i++)moveBody(e,Math.cos(a)*4,Math.sin(a)*4,4,4)}}
  if(n)toast(n==1?'¡Sombra congelada!':`¡${n} sombras congeladas!`,1200);
}
function meter(){const pct=Math.round(100*(1-Math.max(0,cd)/CONFIG.RECARGA_DESTELLO));if(pct==lastPct)return;lastPct=pct;
  $('chg').style.width=pct+'%';$('flashBtn').style.setProperty('--p',pct+'%');$('flashHud').classList.toggle('wait',pct<100);$('flashBtn').classList.toggle('wait',pct<100)}
function hurt(e){
  P.hp--;P.inv=1.6;sfx('hurt');
  const a=Math.atan2(P.y-e.y,P.x-e.x);for(let i=0;i<4;i++)moveBody(P,Math.cos(a)*4,Math.sin(a)*4,4,4);
  if(P.hp<=0){state='dead';deadT=2.2;toast('Las sombras te alcanzaron... tus piezas siguen contigo',2600)}
  hud();
}
function update(dt){
  time+=dt;
  if(state=='dead'){deadT-=dt;if(deadT<=0){P.x=START.x;P.y=START.y;P.hp=CONFIG.VIDAS;P.inv=2.5;state='play';
    E.forEach(e=>{if(Math.hypot(e.x-P.x,e.y-P.y)<120){e.x=e.sx;e.y=e.sy}});hud()}return}
  if(state!='play')return;
  let dx=(K.right?1:0)-(K.left?1:0),dy=(K.down?1:0)-(K.up?1:0);
  if(dx&&dy){dx*=.7071;dy*=.7071}
  P.moving=!!(dx||dy);
  if(P.moving){if(dy)P.dir=dy<0?'up':'down';else{P.dir='side';P.flip=dx<0}P.anim+=dt;
    moveBody(P,dx*CONFIG.VELOCIDAD*dt,dy*CONFIG.VELOCIDAD*dt,4,4)}else P.anim=0;
  if(P.inv>0)P.inv-=dt;
  if(cd>0)cd-=dt; if(flashT>0)flashT-=dt;
  for(const e of E){
    if(e.frozen>0){e.frozen-=dt;if(e.frozen<=0)e.scared=1.8;continue}
    e.t-=dt;const d=Math.hypot(P.x-e.x,P.y-e.y);let ang=e.a,sp=24;
    const chase=d<76&&P.inv<=0&&!(e.scared>0);
    if(e.scared>0){e.scared-=dt;ang=Math.atan2(e.y-P.y,e.x-P.x);sp=34}
    else if(chase){ang=Math.atan2(P.y-e.y,P.x-e.x);sp=35}else if(e.t<=0){e.a=Math.random()*6.283;e.t=1+Math.random()*2;ang=e.a}
    const ox=e.x,oy=e.y,hit=moveBody(e,Math.cos(ang)*sp*dt,Math.sin(ang)*sp*dt,4,4);
    if(nearTorch(e.x,e.y)){e.x=ox;e.y=oy;e.a+=Math.PI;e.t=1}else if(hit&&!chase)e.a=Math.random()*6.283;
    if(d<9&&P.inv<=0)hurt(e);
  }
  for(const p of pieces)if(!p.got&&Math.hypot(P.x-p.x,P.y-5-p.y)<10){
    p.got=true;found++;sfx('piece');flying.push({slot:p.slot,sx:p.x,sy:p.y,t:0});
    toast(found<N?`Pieza ${found} de ${N}`:'¡Última pieza! Mira el altar');hud()}
  for(let i=flying.length-1;i>=0;i--){const f=flying[i];f.t+=dt/1.1;
    if(f.t>=1){flying.splice(i,1);placed[f.slot]=true;placedN++;sfx('place');hud();
      if(placedN==N&&!done){done=true;sfx('done');$('seeBtn').hidden=false;setTimeout(()=>{$('final').hidden=false},1300)}}}
}
const slotRect=s=>{const c=s%CONFIG.COLUMNAS,r=Math.floor(s/CONFIG.COLUMNAS),w=FW/CONFIG.COLUMNAS,h=FH/CONFIG.FILAS;return[FX+c*w,FY+r*h,w,h,c*w,r*h]};

// ---------- dibujo ----------
const dkC=document.createElement('canvas');const dk=dkC.getContext('2d');
// en celular la cámara se acerca para que el personaje se vea más grande
// La pantalla del juego se adapta a la ventana: el lado más corto siempre muestra ~170 píxeles del mapa
// en celular (~230 en computadora). Sube ZOOM_CEL o ZOOM_PC para ver más mapa (todo más pequeño).
const ZOOM_CEL=170, ZOOM_PC=230;
function setView(){const w=innerWidth,h=innerHeight,touch=matchMedia('(pointer:coarse)').matches,sc=Math.min(w,h)/(touch?ZOOM_CEL:ZOOM_PC);
  VW=Math.min(MW*T,Math.ceil(w/sc));VH=Math.min(MH*T,Math.ceil(h/sc));
  if(cv.width!=VW||cv.height!=VH){cv.width=VW;cv.height=VH;ctx.imageSmoothingEnabled=false;dkC.width=Math.ceil(VW/2);dkC.height=Math.ceil(VH/2)}}
setView();addEventListener('resize',setView);addEventListener('orientationchange',()=>setTimeout(setView,200));
function hole(x,y,r,a){const g=dk.createRadialGradient(x/2,y/2,0,x/2,y/2,r/2);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(.55,`rgba(0,0,0,${a*.85})`);g.addColorStop(1,'rgba(0,0,0,0)');dk.fillStyle=g;dk.beginPath();dk.arc(x/2,y/2,r/2,0,7);dk.fill()}
function tint(x,y,r,col){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function drawFrame(){
  const glow=done?.6+.4*Math.sin(time*3):0;
  ctx.fillStyle='#080b0a';ctx.fillRect(FX-5,FY-5,FW+10,FH+10);
  ctx.fillStyle=done?`rgba(255,${120+glow*80|0},${160+glow*40|0},1)`:'#8a3d5c';
  ctx.fillRect(FX-3,FY-3,FW+6,2);ctx.fillRect(FX-3,FY+FH+1,FW+6,2);ctx.fillRect(FX-3,FY-3,2,FH+6);ctx.fillRect(FX+FW+1,FY-3,2,FH+6);
  ctx.fillStyle='#ffd1df';[[FX-5,FY-5],[FX+FW+2,FY-5],[FX-5,FY+FH+2],[FX+FW+2,FY+FH+2]].forEach(([x,y])=>{ctx.fillRect(x+1,y,1,3);ctx.fillRect(x,y+1,3,1)});
  ctx.fillStyle='#040705';ctx.fillRect(FX,FY,FW,FH);
  if(small){ctx.globalAlpha=.08;ctx.drawImage(small,FX,FY);ctx.globalAlpha=1}
  for(let s=0;s<N;s++){const [x,y,w,h,sx,sy]=slotRect(s);
    if(placed[s]&&small)ctx.drawImage(small,sx,sy,w,h,x,y,w,h);
    else if(placed[s]){ctx.fillStyle='#ff6f9b';ctx.fillRect(x,y,w,h)}
    else{ctx.strokeStyle='#24302b';ctx.lineWidth=1;ctx.strokeRect(Math.round(x)+.5,Math.round(y)+.5,Math.round(w)-1,Math.round(h)-1)}}
}
function draw(){
  const cx=Math.round(clamp(P.x-VW/2,0,MW*T-VW)),cy=Math.round(clamp(P.y-8-VH/2,0,MH*T-VH));
  ctx.fillStyle='#000';ctx.fillRect(0,0,VW,VH);
  ctx.drawImage(mapC,-cx,-cy);
  ctx.save();ctx.translate(-cx,-cy);
  drawFrame();
  for(const p of pieces)if(!p.got)ctx.drawImage(pieceS,Math.round(p.x-4),Math.round(p.y-9+Math.sin(time*3+p.ph)*1.5));
  const ents=E.map(e=>({y:e.y,e})).concat([{y:P.y,p:1}]).sort((a,b)=>a.y-b.y);
  for(const o of ents){
    if(o.e){const e=o.e,f=Math.floor(time*4+e.ph)%2;ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(Math.round(e.x-6),Math.round(e.y-2),12,3);
      if(e.frozen>0)ctx.drawImage(SHF[0],Math.round(e.x-7),Math.round(e.y-14));else ctx.drawImage(SHS[f],Math.round(e.x-7),Math.round(e.y-14+Math.sin(time*2+e.ph)))}
    else if(!(P.inv>0&&Math.floor(time*12)%2)){
      const fr=P.moving?[0,1,0,2][Math.floor(P.anim/.14)%4]:0,set=P.dir=='side'&&P.flip?PS.sideL:PS[P.dir];
      ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(Math.round(P.x-6),Math.round(P.y-2),12,3);
      ctx.drawImage(set[fr],Math.round(P.x-8),Math.round(P.y-24))}}
  for(const f of flying){const k=f.t*f.t*(3-2*f.t),[x,y,w,h]=slotRect(f.slot),tx=x+w/2,ty=y+h/2;
    ctx.drawImage(pieceS,Math.round(f.sx+(tx-f.sx)*k-4),Math.round(f.sy+(ty-f.sy)*k-Math.sin(Math.PI*f.t)*30-4))}
  ctx.restore();
  // oscuridad + luces
  const fl=a=>Math.sin(time*9+a)*1.5+Math.sin(time*23+a*2);
  dk.globalCompositeOperation='source-over';dk.clearRect(0,0,dkC.width,dkC.height);dk.fillStyle='rgba(2,6,4,.96)';dk.fillRect(0,0,dkC.width,dkC.height);
  dk.globalCompositeOperation='destination-out';
  hole(P.x-cx,P.y-12-cy,68+fl(0),1);
  if(flashT>0)hole(flashX-cx,flashY-cy,CONFIG.ALCANCE_DESTELLO*1.5,flashT/.6);
  TORCHES.forEach(([i,j],n)=>hole(i*T+6-cx,j*T+4-cy,46+fl(n+1)*1.5,.95));
  const vis=(x,y)=>x>-40&&x<VW+40&&y>-40&&y<VH+40;
  LIGHTS.forEach((l,n)=>{const x=l.x-cx,y=l.y-cy;if(vis(x,y))hole(x,y,l.r+fl(n)*.6,.8)});
  hole(FX+FW/2-cx,FY+FH/2-cy,done?110:40+placedN*4,.85);
  flying.forEach(f=>{const k=f.t,[x,y,w,h]=slotRect(f.slot);hole(f.sx+(x+w/2-f.sx)*k-cx,f.sy+(y+h/2-f.sy)*k-cy,22,.8)});
  ctx.imageSmoothingEnabled=false;ctx.drawImage(dkC,0,0,VW,VH);
  ctx.globalCompositeOperation='lighter';
  TORCHES.forEach(([i,j],n)=>tint(i*T+6-cx,j*T+4-cy,38+fl(n),'rgba(255,70,120,.16)'));
  tint(P.x-cx,P.y-12-cy,40,'rgba(110,255,180,.07)');
  LIGHTS.forEach(l=>{const x=l.x-cx,y=l.y-cy;if(vis(x,y))tint(x,y,l.r*.8,l.c=='green'?'rgba(90,255,170,.10)':'rgba(255,120,160,.12)')});
  if(flashT>0)tint(flashX-cx,flashY-cy,CONFIG.ALCANCE_DESTELLO,`rgba(255,170,205,${.35*flashT/.6})`);
  if(placedN)tint(FX+FW/2-cx,FY+FH/2-cy,done?90:50,`rgba(255,120,170,${done?.12+.06*Math.sin(time*3):.06})`);
  ctx.globalCompositeOperation='source-over';
  // llamitas de velas
  LIGHTS.forEach((l,n)=>{if(l.c!='pink')return;const x=Math.round(l.x-cx),y=Math.round(l.y-cy);if(!vis(x,y))return;const h=Math.floor(time*7+n)%2;
    ctx.fillStyle='#ff8fab';ctx.fillRect(x-1,y-6-h,2,2+h);ctx.fillStyle='#ffe3ea';ctx.fillRect(x-1,y-4,1,1)});
  // llamas de braseros
  TORCHES.forEach(([i,j],n)=>{const x=i*T+6-cx,y=j*T+6-cy;if(x<-10||x>VW+10||y<-10||y>VH+10)return;const h=Math.floor(time*8+n*3)%3;
    ctx.fillStyle='#ff3d6e';ctx.fillRect(x-3,y-5-h,6,6+h);ctx.fillStyle='#ff8fab';ctx.fillRect(x-2,y-4-h+1,4,4+h);ctx.fillStyle='#ffe3ea';ctx.fillRect(x-1,y-1,2,2);
    if(h==1){ctx.fillStyle='#ff3d6e';ctx.fillRect(x+(n%2?2:-3),y-9,1,1)}});
  // linterna verde
  if(P.dir!='up'&&!(P.inv>0&&Math.floor(time*12)%2)){const fr=P.dir=='down'?[14,17]:[12,17],lx=P.dir=='side'&&P.flip?P.x-8+(15-fr[0]):P.x-8+fr[0],ly=P.y-24+fr[1];
    ctx.fillStyle='rgba(125,255,181,.45)';ctx.fillRect(Math.round(lx-cx)-1,Math.round(ly-cy)-1,3,3);ctx.fillStyle='#d8ffe9';ctx.fillRect(Math.round(lx-cx),Math.round(ly-cy),1,1)}
  // ojos de las sombras (se ven en la oscuridad)
  for(const e of E){if(e.frozen>0){ctx.globalAlpha=.45;ctx.drawImage(SHE[0],Math.round(e.x-7-cx),Math.round(e.y-14-cy));ctx.globalAlpha=1;continue}
    if((Math.floor(time*1.3+e.ph*7)%9)==0)continue;ctx.globalAlpha=.9;ctx.drawImage(SHE[Math.floor(time*4+e.ph)%2],Math.round(e.x-7-cx),Math.round(e.y-14+Math.sin(time*2+e.ph)-cy));ctx.globalAlpha=1}
  // anillo del destello
  if(flashT>0){const k=1-flashT/.6,r=8+k*CONFIG.ALCANCE_DESTELLO;ctx.globalAlpha=flashT/.6;
    for(let i=0;i<28;i++){const a=i/28*6.283+k;ctx.fillStyle=i%2?'#ffd1df':'#7dffb5';ctx.fillRect(Math.round(flashX-cx+Math.cos(a)*r)-1,Math.round(flashY-cy+Math.sin(a)*r)-1,2,2)}
    ctx.globalAlpha=1}
  // destellos de piezas
  for(const p of pieces){if(p.got)continue;const s=(time+p.ph)%2.4;if(s>.4)continue;
    const x=Math.round(p.x-cx),y=Math.round(p.y-5-cy+Math.sin(time*3+p.ph)*1.5);ctx.globalAlpha=1-s/.4;ctx.fillStyle='#ffd1df';
    ctx.fillRect(x-2,y,5,1);ctx.fillRect(x,y-2,1,5);ctx.fillStyle='#ff6f9b';ctx.fillRect(x,y,1,1);ctx.globalAlpha=1}
  if(state=='dead'){ctx.fillStyle=`rgba(45,0,18,${.5-deadT*.1})`;ctx.fillRect(0,0,VW,VH)}
}
let last=performance.now();
function loop(now){const dt=clamp((now-last)/1000,0,.05);last=now;update(dt);draw();meter();requestAnimationFrame(loop)}
hud();applyMute();requestAnimationFrame(loop);
}
