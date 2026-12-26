// Telas de convite, cartela e conferência (modo sem conexão).
'use strict';
const CHAVE_JOGADOR='bingo-jogador';
const guardado=()=>{try{
  const j=JSON.parse(localStorage.getItem(CHAVE_JOGADOR));
  return j&&limparCodigo(j.codigo)&&Array.isArray(j.marcas)?j:null;
}catch{return null}};
let jogador=guardado();

function guardar(){
  try{jogador?localStorage.setItem(CHAVE_JOGADOR,JSON.stringify(jogador)):localStorage.removeItem(CHAVE_JOGADOR)}
  catch{$('aviso').textContent='Este navegador não deixa guardar: não feche a página.'}
}
function desenharQR(alvo,texto){
  const q=qrcode(0,'M');q.addData(texto);q.make();
  alvo.innerHTML=q.createSvgTag({cellSize:4,margin:16,scalable:true});
}
// marcada(n) diz se o número está marcado; tocar é opcional (marcação na mão)
function desenharCartela(alvo,grade,marcada,tocar){
  alvo.replaceChildren();
  for(const l of 'BINGO'){const b=document.createElement('b');b.textContent=l;alvo.append(b)}
  for(const n of grade.flat()){
    const c=document.createElement('button');
    c.type='button';c.textContent=n||'★';
    const sim=!n||marcada(n);
    c.classList.toggle('marcada',sim);
    c.setAttribute('aria-pressed',sim);
    if(!n) c.setAttribute('aria-label','Espaço livre');
    c.disabled=!n||!tocar;
    if(tocar) c.onclick=()=>tocar(n,c);
    alvo.append(c);
  }
}

/* convite */
function abrirConvite(){
  const url=location.href.split(/[?#]/)[0]+'?f='+festa.codigo;
  const web=location.protocol.startsWith('http');
  desenharQR($('qr-festa'),url);
  $('qr-festa').hidden=!web;
  $('codigo-festa').textContent=festa.codigo;
  $('sem-web').hidden=web;
  tela('convite');
  conectarAnfitriao();
}

/* cartela do jogador */
// marcação automática: marca sozinha; senão, a pessoa toca no número
function desenharCartelaJogador(auto){
  const marcas=new Set(jogador.marcas);
  desenharCartela($('grade'),cartela(jogador.codigo),n=>marcas.has(n),auto?null:(n,c)=>{
    marcas.has(n)?marcas.delete(n):marcas.add(n);
    jogador.marcas=[...marcas];guardar();
    c.classList.toggle('marcada',marcas.has(n));
    c.setAttribute('aria-pressed',marcas.has(n));
  });
}
function abrirCartelaJogador(){
  $('dono').textContent=jogador.nome;
  $('retorno').textContent='';
  for(const id of ['mostrar','limpar','sair']) $(id).hidden=false;
  $('volta-globo').hidden=true;$('bati-org').hidden=true;$('trocar-papel').hidden=true;
  tela('cartela');
  pintarCartela();
  conectarJogador();
}
/* cartela do organizador, no mesmo celular que sorteia */
function abrirCartelaOrganizador(){
  const r=rodada(),grade=cartela(festa.minha);
  const res=conferir(grade,r.pedras,r.forma,r.meta);
  $('dono').textContent='Minha cartela';$('info').textContent='';$('retorno').textContent='';
  const auto=festa.minhaAuto??!!r.auto;
  $('linha-auto').hidden=false;$('chave-auto').checked=auto;
  if(auto){
    const saiu=new Set(r.pedras);
    destacar(res.ganhou?'VOCÊ BATEU! Toque em Bati!':res.faltam.length===1?'Falta 1!':'Marca sozinha conforme o globo sorteia.',res.ganhou);
    desenharCartela($('grade'),grade,n=>saiu.has(n));
  } else {
    destacar('Marque os números e fique de olho para não passar batido!',false);
    const marcas=new Set(r.minhas??[]);
    desenharCartela($('grade'),grade,n=>marcas.has(n),(n,c)=>{
      marcas.has(n)?marcas.delete(n):marcas.add(n);
      r.minhas=[...marcas];salvar();
      c.classList.toggle('marcada',marcas.has(n));
      c.setAttribute('aria-pressed',marcas.has(n));
    });
  }
  $('mostrar').hidden=true;$('sair').hidden=true;
  $('limpar').hidden=false;
  // na marcação na mão o botão aparece sempre, para não entregar a batida
  $('trocar-papel').hidden=false;
  $('volta-globo').hidden=false;$('bati-org').hidden=auto&&!res.ganhou;
  tela('cartela');
}
function entrarNaFesta(codigo){
  codigo=limparCodigo(codigo);
  if(!codigo) return false;
  if(jogador?.festa===codigo) abrirCartelaJogador();
  else{$('entrar').dataset.festa=codigo;tela('entrar')}
  return true;
}
$('form-entrar').onsubmit=e=>{
  e.preventDefault();
  const nome=new FormData(e.target).get('nome').trim();
  if(!nome)return;
  const usar=codigo=>{
    sairDaConexao();
    jogador={festa:$('entrar').dataset.festa,nome,codigo,marcas:[]};
    guardar();e.target.reset();abrirCartelaJogador();
  };
  if(e.submitter?.value==='papel') abrirPapel(usar,()=>tela('entrar'));
  else usar(novoCodigo());
};
$('form-codigo').onsubmit=e=>{
  e.preventDefault();
  if(!entrarNaFesta(new FormData(e.target).get('codigo'))) $('erro-codigo').textContent='O código tem 6 letras ou números.';
  else{$('erro-codigo').textContent='';e.target.reset()}
};
// a mesma chave serve ao jogador e ao organizador que também joga
$('chave-auto').onchange=e=>{
  if($('volta-globo').hidden){jogador.auto=e.target.checked;guardar();pintarCartela()}
  else{festa.minhaAuto=e.target.checked;salvar();abrirCartelaOrganizador()}
};
$('mostrar').onclick=()=>{
  if(conectado()) return baterConectado();
  desenharQR($('qr-cartela'),'BINGO:'+jogador.codigo);
  $('codigo-cartela').textContent=jogador.codigo;
  $('codigo-cartela').parentElement.hidden=dePapel(jogador.codigo);
  $('prova').showModal();
};
function usarCartela(codigo){
  jogador.codigo=codigo;jogador.marcas=[];jogador.trocouNa=jogo?.rodada;guardar();
  // avisa o organizador qual é a cartela agora
  if(conectado()) linhaDireta.send({t:'entrar',nome:jogador.nome,codigo});
  abrirCartelaJogador();
}
function trocarMinha(codigo){
  festa.minha=codigo;delete rodada().minhas;salvar();abrirCartelaOrganizador();
}
// limpar sempre pergunta: mesma cartela ou outra
function escolherCartela(emAndamento,manter,nova){
  $('troca-texto').textContent=emAndamento?'Atenção: a rodada ainda não foi encerrada!':'Limpar a cartela:';
  $('troca-texto').className=emAndamento?'bateu':'';
  const d=$('troca');
  d.returnValue='';
  d.onclose=()=>{if(d.returnValue==='manter')manter();if(d.returnValue==='nova')nova()};
  d.showModal();
}
const emAndamento=(forma,meta,pedras,vencedores)=>!rodadaAcabou(forma,meta,pedras,vencedores);
$('limpar').onclick=()=>{
  if($('volta-globo').hidden===false){ // organizador que também joga
    const r=rodada();
    return escolherCartela(emAndamento(r.forma,r.meta,r.pedras,r.vencedores??[]),
      ()=>{delete rodada().minhas;salvar();abrirCartelaOrganizador()},
      ()=>trocarMinha(novoCodigo()));
  }
  escolherCartela(conectado()&&emAndamento(jogo.forma,jogo.meta,jogo.pedras,jogo.vencedores),
    ()=>{jogador.marcas=[];guardar();abrirCartelaJogador()},
    ()=>{
      // quem joga com papel fotografa a próxima
      if(dePapel(jogador.codigo)) abrirPapel(usarCartela,abrirCartelaJogador);
      else usarCartela(novoCodigo());
    });
};
$('sair').onclick=()=>confirmar('Sair da festa? Esta cartela será apagada.',()=>{sairDaConexao();jogador=null;guardar();inicio()});

/* conferência pelo organizador */
let camera=null,pedido=0;
function fecharCamera(){
  pedido++;
  camera?.getTracks().forEach(t=>t.stop());
  camera=null;$('video').hidden=true;
}
function mostrarResultado(codigo){
  const grade=cartela(codigo),r=rodada(),res=conferir(grade,r.pedras,r.forma,r.meta),saiu=new Set(r.pedras);
  $('resultado').hidden=false;
  $('veredito').textContent=res.ganhou?'BATEU! Cartela '+(dePapel(codigo)?'de papel':codigo):
    'Ainda não bateu. '+textoFalta(res);
  $('veredito').className=res.ganhou?'bateu':'';
  if(res.ganhou) confete();
  desenharCartela($('grade-conferida'),grade,n=>saiu.has(n));
}
function abrirConferencia(){
  $('form-conferir').reset();$('resultado').hidden=true;$('erro-conferir').textContent='';
  $('regra').textContent=`Vale: ${nomeForma(rodada().forma,rodada().meta)}`;
  tela('conferir');
}
async function ler(){
  fecharCamera();
  const meu=pedido,video=$('video');
  $('resultado').hidden=true;$('erro-conferir').textContent='';
  try{
    const fluxo=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    if(meu!==pedido){fluxo.getTracks().forEach(t=>t.stop());return}
    camera=fluxo;video.srcObject=fluxo;video.hidden=false;await video.play();
  }catch{
    if(meu===pedido){fecharCamera();$('erro-conferir').textContent='Não consegui abrir a câmera. Digite o código da cartela.'}
    return;
  }
  const cv=document.createElement('canvas'),g=cv.getContext('2d',{willReadFrequently:true});
  (function olhar(){
    if(meu!==pedido)return;
    if(video.videoWidth){
      cv.width=video.videoWidth;cv.height=video.videoHeight;g.drawImage(video,0,0);
      const lido=jsQR(g.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height);
      const codigo=lido&&lido.data.startsWith('BINGO:')&&limparCodigo(lido.data);
      if(codigo){fecharCamera();mostrarResultado(codigo);return}
    }
    setTimeout(olhar,150);
  })();
}
$('ler').onclick=ler;
$('conferir-papel').onclick=()=>{
  fecharCamera();
  abrirPapel(codigo=>{tela('conferir');mostrarResultado(codigo)},()=>tela('conferir'));
};
$('trocar-papel').onclick=()=>abrirPapel(codigo=>{
  festa.minha=codigo;delete rodada().minhas;salvar();abrirCartelaOrganizador();
},abrirCartelaOrganizador);
$('form-conferir').onsubmit=e=>{
  e.preventDefault();fecharCamera();
  const codigo=limparCodigo(new FormData(e.target).get('codigo'));
  $('erro-conferir').textContent=codigo?'':'O código tem 6 letras ou números.';
  if(codigo) mostrarResultado(codigo); else $('resultado').hidden=true;
};

/* cartelas de papel dos convidados, guardadas no celular do organizador */
function abrirPapeis(){
  $('resposta-papel').textContent='';
  const lista=$('lista-papeis');lista.replaceChildren();
  for(const p of festa.papeis??[]){
    const item=document.createElement('li'),nome=document.createElement('strong');
    nome.textContent=p.nome;
    item.append(nome,
      botao('Bati!',()=>{
        const res=declarar(p);
        if(!res.ganhou) $('resposta-papel').textContent=res.espere?'Espere a pedra sair.':
          `${p.nome} ainda não bateu. `+textoFalta(res);
      }),
      botao('Apagar',()=>confirmar(`Apagar a cartela de ${p.nome}?`,()=>{
        festa.papeis=festa.papeis.filter(x=>x!==p);salvar();abrirPapeis();
      }),'leve'));
    lista.append(item);
  }
  tela('papeis');
}
$('form-papel').onsubmit=e=>{
  e.preventDefault();
  const nome=new FormData(e.target).get('nome').trim();
  if(!nome) return;
  abrirPapel(codigo=>{
    (festa.papeis??=[]).push({nome,codigo});salvar();e.target.reset();abrirPapeis();
  },abrirPapeis);
};
$('abrir-papeis').onclick=abrirPapeis;
$('fechar-papeis').onclick=()=>abrirGlobo();
