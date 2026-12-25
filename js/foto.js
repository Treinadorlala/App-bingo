// Cartela de papel: foto lida no próprio celular (Tesseract.js) e conferida por quem fotografou.
// A foto não é guardada nem enviada.
'use strict';
let aoSalvarPapel=null,aoVoltarPapel=null,leitor=null,leitura=0;

// Monta a grade pela posição na foto. As linhas boas são as que têm números de colunas
// diferentes (o título "BINGO", a data e o rodapé ficam de fora).
function arrumarLidos(lidos,altura){
  const grade=Array.from({length:5},()=>Array(5).fill(''));
  const linhas=[];
  for(const l of lidos.filter(l=>l.n>=1&&l.n<=75).sort((a,b)=>a.y-b.y)){
    const ultima=linhas.at(-1);
    if(ultima&&l.y-ultima.at(-1).y<altura*.7) ultima.push(l); else linhas.push([l]);
  }
  const nota=r=>new Set(r.map(l=>Math.floor((l.n-1)/15))).size;
  const boas=linhas.filter(r=>nota(r)>=3).sort((a,b)=>nota(b)-nota(a)).slice(0,5).sort((a,b)=>a[0].y-b[0].y);
  const todos=boas.flat();
  if(!todos.length) return grade;
  const xs=todos.map(l=>l.x),ys=boas.map(r=>r[0].y);
  const x0=Math.min(...xs),dx=(Math.max(...xs)-x0)/4||1,y0=ys[0],dy=(ys.at(-1)-y0)/4||1;
  boas.forEach((r,i)=>{
    const linha=boas.length===5?i:Math.round((ys[i]-y0)/dy);
    for(const l of r){
      const c=Math.round((l.x-x0)/dx);
      if(!(linha===2&&c===2)) grade[linha][c]||=l.n;
    }
  });
  return grade;
}
function carregarScript(src){
  return new Promise((ok,erro)=>{
    const s=document.createElement('script');
    s.src=src;s.onload=ok;s.onerror=()=>{s.remove();erro()};
    document.head.append(s);
  });
}
async function preparar(){
  if(!window.Tesseract) await carregarScript('js/vendor/ocr/tesseract.min.js');
  const base=new URL('js/vendor/ocr/',location.href).href;
  leitor??=Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base.slice(0,-1),langPath:base.slice(0,-1)})
    .then(async w=>{await w.setParameters({tessedit_char_whitelist:'0123456789',tessedit_pageseg_mode:'7'});return w})
    .catch(e=>{leitor=null;throw e});
  return leitor;
}
// Acha as manchas escuras da foto: um ponto é escuro se for mais escuro que a vizinhança
// (aguenta sombra).
function manchas(g,w,h){
  const d=g.getImageData(0,0,w,h).data,soma=new Float64Array((w+1)*(h+1));
  for(let y=0;y<h;y++){let linha=0;for(let x=0;x<w;x++){
    linha+=d[(y*w+x)*4];soma[(y+1)*(w+1)+x+1]=soma[y*(w+1)+x+1]+linha;
  }}
  const r=Math.round(Math.max(w,h)/50),escuro=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const x0=Math.max(0,x-r),x1=Math.min(w,x+r+1),y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);
    const media=(soma[y1*(w+1)+x1]-soma[y0*(w+1)+x1]-soma[y1*(w+1)+x0]+soma[y0*(w+1)+x0])/((x1-x0)*(y1-y0));
    escuro[y*w+x]=d[(y*w+x)*4]<media*.8?1:0;
  }
  const lado=Math.max(w,h),achadas=[],pilha=[];
  for(let p=0;p<w*h;p++){
    if(escuro[p]!==1) continue;
    const m={x0:w,x1:0,y0:h,y1:0,pontos:[]};
    pilha.push(p);escuro[p]=2;
    while(pilha.length){
      const q=pilha.pop(),x=q%w,y=q/w|0;m.pontos.push(q);
      m.x0=Math.min(m.x0,x);m.x1=Math.max(m.x1,x);m.y0=Math.min(m.y0,y);m.y1=Math.max(m.y1,y);
      for(const v of [x>0?q-1:-1,x<w-1?q+1:-1,q-w,q+w]) if(escuro[v]===1){escuro[v]=2;pilha.push(v)}
    }
    m.w=m.x1-m.x0+1;m.h=m.y1-m.y0+1;
    if(m.h>lado*.012&&m.h<lado*.2&&m.w<lado*.2) achadas.push(m);
  }
  return achadas;
}
// Das manchas, fica com os algarismos e junta os vizinhos em números.
function acharNumeros(todas){
  // moldura da casa é a mancha que tem outra grande dentro
  const semMoldura=todas.filter(m=>!todas.some(o=>o!==m&&o.x0>m.x0&&o.x1<m.x1&&o.y0>m.y0&&o.y1<m.y1&&o.h>m.h*.35));
  const digitos=semMoldura.filter(m=>m.w<m.h*1.2&&m.pontos.length>m.w*m.h*.15);
  // altura dos números da cartela: a que mais se repete
  let altura=0,melhor=0;
  for(const m of digitos){
    const peso=digitos.filter(o=>Math.abs(o.h-m.h)<m.h*.15).length*m.h;
    if(peso>melhor){melhor=peso;altura=m.h}
  }
  const numeros=[];
  for(const m of digitos.filter(m=>Math.abs(m.h-altura)<altura*.25).sort((a,b)=>a.x0-b.x0)){
    const n=numeros.find(n=>Math.abs((n.y0+n.y1)-(m.y0+m.y1))<altura*.8&&m.x0-n.x1<altura*.4&&m.x0>n.x0);
    if(n){n.partes.push(m);n.x1=Math.max(n.x1,m.x1);n.y0=Math.min(n.y0,m.y0);n.y1=Math.max(n.y1,m.y1)}
    else numeros.push({partes:[m],x0:m.x0,x1:m.x1,y0:m.y0,y1:m.y1});
  }
  return {altura,digitos:digitos.filter(m=>Math.abs(m.h-altura)<altura*.25),numeros:numeros.filter(n=>n.partes.length<=2).slice(0,60)};
}
// Quanto a cartela está torta: cada algarismo e seu vizinho mais próximo formam uma
// direção de linha ou de coluna.
function inclinacao(digitos){
  const c=digitos.slice(0,300).map(m=>[(m.x0+m.x1)/2,(m.y0+m.y1)/2]),angulos=[];
  for(const a of c){
    let perto=null,dist=Infinity;
    for(const b of c){const d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d&&d<dist){dist=d;perto=b}}
    if(perto){
      const g=Math.atan2(perto[1]-a[1],perto[0]-a[0])*180/Math.PI;
      angulos.push(((g%90)+135)%90-45);
    }
  }
  return angulos.sort((a,b)=>a-b)[angulos.length>>1]??0;
}
function girar(cv,graus){
  const r=graus*Math.PI/180,s=Math.abs(Math.sin(r)),k=Math.abs(Math.cos(r));
  const w=Math.round(cv.width*k+cv.height*s),h=Math.round(cv.width*s+cv.height*k);
  const nova=document.createElement('canvas');nova.width=w;nova.height=h;
  const g=nova.getContext('2d',{willReadFrequently:true});
  g.fillStyle='#fff';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.rotate(r);
  g.drawImage(cv,-cv.width/2,-cv.height/2);
  return {cv:nova,g,w,h};
}
// quantas casas têm número na coluna certa: mede se a foto foi lida no lado certo
const pontos=grade=>grade.reduce((t,l)=>t+l.filter((n,c)=>n&&Math.floor((n-1)/15)===c).length,0);
// Desenha só o número, preto no branco, para o leitor.
function recorte(n,w){ // w: largura da imagem de onde vieram os pontos
  const larg=n.x1-n.x0+1,alt=n.y1-n.y0+1,k=48/alt,m=20;
  const pequeno=document.createElement('canvas');pequeno.width=larg;pequeno.height=alt;
  const g=pequeno.getContext('2d'),img=g.createImageData(larg,alt);
  img.data.fill(255);
  for(const parte of n.partes) for(const q of parte.pontos){
    const i=((q/w|0)-n.y0)*larg+(q%w-n.x0);
    img.data[i*4]=img.data[i*4+1]=img.data[i*4+2]=0;
  }
  g.putImageData(img,0,0);
  const cv=document.createElement('canvas');cv.width=Math.round(larg*k)+m*2;cv.height=48+m*2;
  const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);
  c.drawImage(pequeno,m,m,larg*k,48);
  return cv;
}
async function reduzir(arquivo){
  const foto=await createImageBitmap(arquivo);
  const k=Math.min(1,1600/Math.max(foto.width,foto.height));
  const cv=document.createElement('canvas');
  cv.width=Math.round(foto.width*k);cv.height=Math.round(foto.height*k);
  const g=cv.getContext('2d');g.filter='grayscale(1)';
  g.drawImage(foto,0,0,cv.width,cv.height);
  foto.close();
  return cv;
}
const campos=()=>[...$('grade-papel').querySelectorAll('input')];
function gradeDigitada(){
  const n=campos().map(i=>Number(i.value));
  n.splice(12,0,0);
  return [0,1,2,3,4].map(r=>n.slice(r*5,r*5+5));
}
// vermelho: vazio, fora de 1 a 75 ou repetido (impede salvar). Amarelo: fora da coluna (só avisa).
function validar(){
  const todos=campos(),vezes={};
  for(const i of todos) vezes[+i.value]=(vezes[+i.value]??0)+1;
  let erros=0,estranhos=0;
  for(const i of todos){
    const n=+i.value,ruim=!(Number.isInteger(n)&&n>=1&&n<=75)||vezes[n]>1;
    const fora=!ruim&&Math.floor((n-1)/15)!==+i.dataset.coluna;
    i.classList.toggle('ruim',ruim&&i.value!=='');
    i.classList.toggle('estranho',fora);
    erros+=ruim;estranhos+=fora;
  }
  $('salvar-papel').disabled=erros>0;
  $('falta-papel').textContent=erros?`Faltam ou estão repetidos: ${erros}.`:
    estranhos?'Há número fora da coluna. Confira na cartela antes de salvar.':'Confira com a cartela e salve.';
}
function abrirPapel(salvarCom,voltarCom){
  aoSalvarPapel=salvarCom;aoVoltarPapel=voltarCom;leitura++;
  for(const i of campos()) i.value='';
  $('foto').value='';$('status-foto').textContent='';
  validar();tela('papel');
  preparar().catch(()=>{}); // vai baixando enquanto a pessoa enquadra a foto
}
async function lerFoto(arquivo){
  const minha=++leitura;
  $('status-foto').textContent='Lendo a foto... se preferir, já vá digitando.';
  try{
    const [w,cv]=await Promise.all([preparar(),reduzir(arquivo)]);
    let melhor=null;
    // em pé primeiro; só tenta deitada ou de cabeça para baixo se ler pouco
    for(const [volta,lado] of [0,90,-90,180].entries()){
      if(volta) $('status-foto').textContent='Virando a foto para ler melhor...';
      const virada=girar(cv,lado);
      const torta=inclinacao(acharNumeros(manchas(virada.g,virada.w,virada.h)).digitos);
      const reta=Math.abs(torta)>1?girar(cv,lado-torta):virada;
      const {altura,numeros}=acharNumeros(manchas(reta.g,reta.w,reta.h)),achados=[];
      for(const [i,n] of numeros.entries()){
        const {data}=await w.recognize(recorte(n,reta.w));
        if(minha!==leitura) return;
        achados.push({n:Number(data.text.trim()),x:(n.x0+n.x1)/2,y:(n.y0+n.y1)/2});
        if(!volta) $('status-foto').textContent=`Lendo a foto: ${Math.round((i+1)/numeros.length*100)}%. Se preferir, já vá digitando.`;
      }
      const lida=arrumarLidos(achados,altura);
      if(!melhor||pontos(lida)>pontos(melhor)) melhor=lida;
      if(pontos(melhor)>=18) break;
    }
    const grade=melhor.flat();
    grade.splice(12,1);
    // não apaga o que a pessoa digitou enquanto a foto era lida
    campos().forEach((i,k)=>{if(!i.value) i.value=grade[k]});
    const lidos=grade.filter(n=>n!=='').length;
    $('status-foto').textContent=`Li ${lidos} de 24 números. Confira um por um.`;
    validar();
  }catch{
    if(minha===leitura) $('status-foto').textContent='Não consegui ler a foto. Digite os números.';
  }
}

(function montar(){
  const alvo=$('grade-papel');
  for(const l of 'BINGO'){const b=document.createElement('b');b.textContent=l;alvo.append(b)}
  for(let k=0;k<25;k++){
    if(k===12){const s=document.createElement('span');s.textContent='★';alvo.append(s);continue}
    const i=document.createElement('input');
    i.inputMode='numeric';i.maxLength=2;i.dataset.coluna=k%5;
    i.setAttribute('aria-label',`${'BINGO'[k%5]}, linha ${Math.floor(k/5)+1}`);
    i.oninput=()=>{i.value=i.value.replace(/\D/g,'');validar()};
    alvo.append(i);
  }
})();
$('foto').onchange=e=>{if(e.target.files[0]) lerFoto(e.target.files[0])};
$('salvar-papel').onclick=()=>{leitura++;aoSalvarPapel(codigoDaGrade(gradeDigitada()))};
$('voltar-papel').onclick=()=>{leitura++;aoVoltarPapel()};
