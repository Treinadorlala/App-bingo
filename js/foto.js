// Cartela de papel: foto lida no próprio celular (Tesseract.js) e conferida por quem fotografou.
// A foto não é guardada nem enviada.
'use strict';
let aoProgredir=null,aoSalvarPapel=null,aoVoltarPapel=null,leitor=null,leitura=0;

// Distribui os números lidos: a coluna vem da faixa (B 1-15 ... O 61-75), a linha vem da altura.
function arrumarLidos(lidos){
  const grade=Array.from({length:5},()=>Array(5).fill(''));
  const vistos=new Set();
  const bons=lidos.filter(l=>l.n>=1&&l.n<=75&&!vistos.has(l.n)&&vistos.add(l.n));
  if(!bons.length) return grade;
  const ys=bons.map(l=>l.y),min=Math.min(...ys),vao=(Math.max(...ys)-min)/4||1;
  for(let c=0;c<5;c++){
    for(const l of bons.filter(l=>Math.floor((l.n-1)/15)===c).sort((a,b)=>a.y-b.y)){
      const alvo=Math.round((l.y-min)/vao);
      const livres=[0,1,2,3,4].filter(r=>!grade[r][c]&&!(r===2&&c===2)).sort((a,b)=>Math.abs(a-alvo)-Math.abs(b-alvo));
      if(livres.length) grade[livres[0]][c]=l.n;
    }
  }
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
  leitor??=Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base.slice(0,-1),langPath:base.slice(0,-1),
    logger:m=>{if(m.status==='recognizing text'&&aoProgredir) aoProgredir(Math.round(m.progress*100))}})
    .then(async w=>{await w.setParameters({tessedit_char_whitelist:'0123456789',tessedit_pageseg_mode:'11'});return w})
    .catch(e=>{leitor=null;throw e});
  return leitor;
}
// Deixa a foto em preto e branco e apaga as linhas da grade, que atrapalham a leitura:
// um ponto é escuro se for mais escuro que a vizinhança (aguenta sombra); manchas grandes saem.
function limpar(g,w,h){
  const img=g.getImageData(0,0,w,h),d=img.data,soma=new Float64Array((w+1)*(h+1));
  for(let y=0;y<h;y++){let linha=0;for(let x=0;x<w;x++){
    linha+=d[(y*w+x)*4];soma[(y+1)*(w+1)+x+1]=soma[y*(w+1)+x+1]+linha;
  }}
  const r=Math.round(Math.max(w,h)/50),escuro=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const x0=Math.max(0,x-r),x1=Math.min(w,x+r+1),y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);
    const media=(soma[y1*(w+1)+x1]-soma[y0*(w+1)+x1]-soma[y1*(w+1)+x0]+soma[y0*(w+1)+x0])/((x1-x0)*(y1-y0));
    escuro[y*w+x]=d[(y*w+x)*4]<media*.82?1:0;
  }
  const limite=Math.max(w,h)*.09,pilha=[],mancha=[];
  d.fill(255);
  for(let p=0;p<w*h;p++){
    if(escuro[p]!==1) continue;
    let esq=w,dir=0,topo=h,base=0;
    pilha.push(p);escuro[p]=2;mancha.length=0;
    while(pilha.length){
      const q=pilha.pop(),x=q%w,y=q/w|0;mancha.push(q);
      esq=Math.min(esq,x);dir=Math.max(dir,x);topo=Math.min(topo,y);base=Math.max(base,y);
      for(const v of [x>0?q-1:-1,x<w-1?q+1:-1,q-w,q+w]) if(escuro[v]===1){escuro[v]=2;pilha.push(v)}
    }
    // só fica o que tem tamanho de número: menos sujeira, leitura mais rápida
    if(dir-esq<limite&&base-topo<limite&&base-topo>Math.max(w,h)*.015)
      for(const q of mancha) d[q*4]=d[q*4+1]=d[q*4+2]=0;
  }
  g.putImageData(img,0,0);
}
async function reduzir(arquivo){
  const foto=await createImageBitmap(arquivo);
  const k=Math.min(1,1000/Math.max(foto.width,foto.height));
  const cv=document.createElement('canvas');
  cv.width=Math.round(foto.width*k);cv.height=Math.round(foto.height*k);
  const g=cv.getContext('2d',{willReadFrequently:true});g.filter='grayscale(1)';
  g.drawImage(foto,0,0,cv.width,cv.height);
  foto.close();
  limpar(g,cv.width,cv.height);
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
  aoProgredir=p=>{if(minha===leitura) $('status-foto').textContent=`Lendo a foto: ${p}%. Se preferir, já vá digitando.`};
  try{
    const [w,cv]=await Promise.all([preparar(),reduzir(arquivo)]);
    const {data}=await w.recognize(cv);
    if(minha!==leitura) return;
    const grade=arrumarLidos(data.words.map(p=>({n:Number(p.text),y:(p.bbox.y0+p.bbox.y1)/2}))).flat();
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
