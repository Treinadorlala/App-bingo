// Modo conectado: o celular do organizador comanda; os jogadores se ligam direto a ele (PeerJS/WebRTC).
// Se a conexão falhar, o app continua no modo sem conexão.
'use strict';
const idDaFesta=codigo=>'bingofesta-'+codigo;
const novoPeer=id=>new Peer(id,window.OPCOES_PEER??{});
const temRede=()=>typeof Peer!=='undefined'&&location.protocol.startsWith('http');

/* ---------- organizador ---------- */
let anfitriao=null,ponte=null;
const ligados=new Map(); // conexão -> {nome,codigo}

const pedrasVisiveis=()=>girando?rodada().pedras.slice(0,-1):rodada().pedras;
const vencedores=()=>rodada().vencedores??[];

function conectarAnfitriao(){
  if(anfitriao||!temRede()||!festa) return;
  manterTelaAcesa();
  const peer=anfitriao=novoPeer(idDaFesta(festa.codigo));
  peer.on('open',mostrarLigados);
  peer.on('connection',atender);
  ponte??=ponteAnfitriao(festa.codigo,atender);
  peer.on('disconnected',()=>setTimeout(()=>{if(anfitriao===peer&&!peer.destroyed)peer.reconnect()},3000));
  peer.on('error',e=>{
    // logo após recarregar, o servidor ainda pode achar que o código está em uso
    if(e.type!=='peer-unavailable'&&anfitriao===peer&&!peer.open){
      peer.destroy();anfitriao=null;
      setTimeout(conectarAnfitriao,4000);
    }
    mostrarLigados();
  });
}
function atender(c){
  c.on('data',d=>{const j=ligados.get(c);if(j)j.visto=Date.now();receber(c,d)});
  c.on('close',()=>{ligados.delete(c);mostrarLigados()});
}
function receber(c,d){
  if(!festa||typeof d!=='object'||!d) return;
  if(d.t==='entrar'){
    const codigo=limparCodigo(d.codigo),nome=String(d.nome??'').trim().slice(0,20);
    if(!codigo||!nome||(!ligados.has(c)&&ligados.size>=60)) return;
    // o mesmo jogador que reconectou substitui a ligação antiga
    for(const [outra,j] of ligados) if(j.codigo===codigo&&j.nome===nome&&outra!==c){ligados.delete(outra);outra.close()}
    ligados.set(c,{nome,codigo,visto:Date.now()});
    mostrarLigados();c.send(estado(codigo));
  }
  if(d.t==='bati'&&ligados.has(c)){
    const resposta=declarar(ligados.get(c));
    if(c.open) c.send({t:'resposta',...resposta});
  }
}
// Batida: conferida aqui, só com as pedras já sorteadas.
function declarar({nome,codigo}){
  if(girando) return {ganhou:false,espere:true,faltam:[]};
  const r=rodada(),res=conferir(cartela(codigo),r.pedras,r.forma,r.meta);
  if(!res.ganhou){
    $('alerta').textContent=`${nome} chamou bingo, mas ainda não bateu.`;
    return res;
  }
  r.vencedores??=[];
  if(r.campeao) return res;
  // empate só vale para quem bateu na mesma pedra
  if(!r.vencedores.some(v=>v.codigo===codigo&&v.nome===nome)){
    r.vencedores.push({nome,codigo});delete r.desempate;
    salvar();confete();
  }
  abrirGlobo();
  return res;
}
function estado(codigo){
  const r=rodada(),pedras=pedrasVisiveis();
  return {t:'estado',auto:!!r.auto,rodada:festa.rodadas.length,forma:r.forma,meta:r.meta,premio:r.premio,pedras,
    vencedores:vencedores().map(v=>v.nome),campeao:r.campeao??null,
    voce:vencedores().some(v=>v.codigo===codigo)};
}
function transmitir(){
  if(!festa) return;
  for(const [c,j] of ligados) if(c.open) c.send(estado(j.codigo));
}
function mostrarLigados(){
  if(!festa) return;
  const n=ligados.size;
  $('ligados').textContent=!temRede()?'Modo sem conexão.':
    !anfitriao?.open&&!n?'Conectando... sem conexão, confira pelo QR.':
    n===1?'1 jogador conectado':`${n} jogadores conectados`;
  mostrarPorUm();
}
function mostrarPorUm(){
  const r=rodada(),todos=[...ligados.values()];
  if(festa.minha) todos.push({nome:'Você',codigo:festa.minha});
  todos.push(...(festa.papeis??[]));
  // quem narra só vê quantos: não sabe quem é nem se já completou, para poder passar batido
  const naFina=todos.filter(j=>conferir(cartela(j.codigo),pedrasVisiveis(),r.forma,r.meta).faltam.length<=1).length;
  $('por-um').textContent=naFina&&!vencedores().length?`Tem ${naFina} na fina.`:'';
}
function botao(texto,acao,classe=''){
  const b=document.createElement('button');
  b.type='button';b.textContent=texto;b.className=classe;b.onclick=acao;
  return b;
}
function mostrarVencedores(){
  const r=rodada(),v=vencedores(),alvo=$('vencedores');
  alvo.replaceChildren();alvo.hidden=!v.length;
  if(!v.length) return;
  const titulo=document.createElement('p');
  titulo.className='bateu';titulo.setAttribute('role','status');
  titulo.textContent=r.campeao?`Vencedor: ${r.campeao}`:v.length===1?`BINGO! ${v[0].nome} bateu.`:'Empate: '+v.map(x=>x.nome).join(', ');
  alvo.append(titulo);
  if(r.desempate){const p=document.createElement('p');p.textContent=r.desempate;alvo.append(p)}
  const decidir=()=>{salvar();pintar()};
  if(r.etapas){const p=document.createElement('p');p.textContent='Etapas anteriores: '+r.etapas.join('; ');alvo.append(p)}
  // por quantidade: as pedras continuam e a meta sobe
  if(r.forma==='quantidade'&&r.meta<24&&(r.campeao||v.length===1)){
    const meta=proximaMeta(r.meta);
    alvo.append(botao(`Próxima etapa: ${meta} pedras`,()=>{
      (r.etapas??=[]).push(`${r.meta} pedras, ${r.campeao??v[0].nome}`);r.meta=meta;
      delete r.vencedores;delete r.campeao;delete r.desempate;decidir();
    }));
  }
  if(v.length>1&&!r.campeao){
    alvo.append(botao('Desempatar na pedra maior',()=>{
      const sorte={pedras:[]},tiradas=v.map(x=>({nome:x.nome,n:sortear(sorte)}));
      r.desempate=tiradas.map(x=>`${x.nome}: ${x.n}`).join(', ');
      r.campeao=tiradas.reduce((a,b)=>b.n>a.n?b:a).nome;decidir();
    }));
    for(const x of v) alvo.append(botao(`Dar a vitória para ${x.nome}`,()=>{r.campeao=x.nome;decidir()},'leve'));
  }
  alvo.append(botao('Continuar esta rodada',()=>confirmar('Apagar o resultado e continuar sorteando?',()=>{
    delete r.vencedores;delete r.campeao;delete r.desempate;decidir();
  }),'leve'));
}
// chamada pela tela do globo sempre que algo muda
function atualizarConexao(){
  const parado=vencedores().length>0;
  if(parado){$('girar').disabled=true;$('desfazer').disabled=true;$('status').textContent='Sorteio pausado.'}
  mostrarVencedores();mostrarLigados();transmitir();
}
function encerrarConexao(){
  for(const c of ligados.keys()) if(c.open) c.send({t:'fim'});
  const peer=anfitriao;anfitriao=null;ligados.clear();
  const antiga=ponte;ponte=null;
  setTimeout(()=>{peer?.destroy();antiga?.fechar()},500);
}

/* ---------- jogador ---------- */
let pelaPonte=false,esperaPonte=0,meuPeer=null,linhaDireta=null,jogo=null,tentativa=0,ouvidoEm=0;
const conectado=()=>!!(linhaDireta?.open&&jogo);

function conectarJogador(){
  if(!jogador||!temRede()) return;
  if(linhaDireta?.open) return;
  clearTimeout(tentativa);
  if(pelaPonte) return ligarPonte();
  if(!esperaPonte&&typeof mqtt!=='undefined') esperaPonte=setTimeout(()=>{
    esperaPonte=0;
    if(jogador&&!linhaDireta?.open){pelaPonte=true;clearTimeout(tentativa);const p=meuPeer;meuPeer=null;linhaDireta=null;p?.destroy();ligarPonte()}
  },6000);
  if(!meuPeer||meuPeer.destroyed){
    const peer=meuPeer=novoPeer();
    peer.on('open',()=>{if(meuPeer===peer)ligar()});
    peer.on('error',()=>{if(meuPeer===peer&&!linhaDireta?.open){peer.destroy();repetir()}});
    peer.on('disconnected',()=>{if(meuPeer===peer&&!linhaDireta?.open){peer.destroy();repetir()}});
  } else if(meuPeer.open) ligar();
}
function repetir(){
  clearTimeout(tentativa);
  pelaPonte=false; // caiu: tenta a ligação direta de novo antes da ponte
  linhaDireta=null;jogo=null;pintarCartela();
  if(jogador) tentativa=setTimeout(conectarJogador,5000);
}
function ligarPonte(){
  linhaDireta?.close();
  const c=linhaDireta=ponteJogador(jogador.festa);
  clearTimeout(tentativa);
  c.on('open',()=>{if(linhaDireta===c) c.send({t:'entrar',nome:jogador.nome,codigo:jogador.codigo})});
  c.on('data',d=>{if(linhaDireta===c)ouvir(d)});
  // sem resposta do organizador, pergunta de novo
  tentativa=setTimeout(()=>{if(linhaDireta===c&&!jogo){c.close();repetir()}},9000);
}
function ligar(){
  linhaDireta?.close();
  const c=linhaDireta=meuPeer.connect(idDaFesta(jogador.festa),{reliable:true});
  // se não abrir em 10 s (redes diferentes, por exemplo), tenta de novo
  clearTimeout(tentativa);
  tentativa=setTimeout(()=>{if(linhaDireta===c&&!c.open){meuPeer.destroy();repetir()}},10000);
  c.on('open',()=>{clearTimeout(tentativa);c.send({t:'entrar',nome:jogador.nome,codigo:jogador.codigo})});
  c.on('data',d=>{if(linhaDireta===c)ouvir(d)});
  c.on('close',()=>{if(linhaDireta===c)repetir()});
}
function ouvir(d){
  if(!jogador||typeof d!=='object'||!d) return;
  ouvidoEm=Date.now();
  if(d.t==='estado'){
    if(jogo&&jogo.meta!==d.meta) $('retorno').textContent='';
    // confete só na hora em que o bingo acontece, não ao reabrir
    if(jogo&&!jogo.vencedores.length&&d.vencedores.length) confete();
    jogo=d;
    // rodada nova começa com a cartela limpa
    if(jogador.rodada!==undefined&&jogador.rodada!==d.rodada){jogador.marcas=[];$('retorno').textContent=''}
    jogador.rodada=d.rodada;
    guardar();pintarCartela();
  }
  if(d.t==='resposta'){
    $('retorno').textContent=d.ganhou?'Você bateu!':d.espere?'Espere a pedra sair e toque de novo.':
      'Ainda não bateu. '+textoFalta(d);
  }
  if(d.t==='fim') $('retorno').textContent='O organizador encerrou a festa.';
}
function pintarCartela(){
  if($('cartela').hidden||$('volta-globo').hidden===false||!jogador) return;
  // a chave é de cada jogador; enquanto não mexer, vale o que o organizador marcou na rodada
  const vivo=conectado(),auto=vivo&&(jogador.auto??jogo.auto);
  $('linha-auto').hidden=!vivo;$('chave-auto').checked=!!auto;
  // automática: as marcas vêm das pedras (e ficam guardadas se a conexão cair)
  // cartela trocada depois do vencedor fica limpa até a próxima rodada
  if(auto&&!(jogador.trocouNa===jogo.rodada&&jogo.vencedores.length)){
    const saiu=new Set(jogo.pedras);
    jogador.marcas=cartela(jogador.codigo).flat().filter(n=>saiu.has(n));guardar();
  }
  // sem conexão não dá para saber se acabou: a troca fica liberada, com confirmação
  const troca=!vivo||rodadaAcabou(jogo.forma,jogo.meta,jogo.pedras,jogo.vencedores);
  $('limpar').hidden=auto&&!troca;
  $('limpar').textContent=troca?'Limpar e pegar cartela nova':'Limpar marcas';
  $('limpar').dataset.troca=troca?'sim':'';
  $('mostrar').textContent=vivo?'Bati!':'Bati! Mostrar para conferir';
  desenharCartelaJogador(auto);
  if(!vivo){
    $('info').textContent=temRede()?'Sem conexão com o organizador.':'';
    destacar('Toque no número quando ele for cantado.',false);
    return;
  }
  const u=jogo.pedras[jogo.pedras.length-1];
  // sem marcação automática a última pedra não aparece: é preciso ouvir quem canta
  $('info').textContent=`Rodada ${jogo.rodada}: ${nomeForma(jogo.forma,jogo.meta)}.`+
    (!u?' Aguardando a primeira pedra.':auto?` Última pedra: ${letra(u)} ${u}`:'');
  const res=conferir(cartela(jogador.codigo),jogo.pedras,jogo.forma,jogo.meta);
  const completou=auto&&res.ganhou&&!jogo.vencedores.length;
  if(completou&&!$('dica').classList.contains('bateu')) navigator.vibrate?.([200,100,200]);
  if(jogo.campeao) destacar(`Vencedor: ${jogo.campeao}`,true);
  else if(jogo.vencedores.length) destacar(jogo.voce?'VOCÊ BATEU!':'Bingo de '+jogo.vencedores.join(', '),jogo.voce);
  else if(completou) destacar('VOCÊ BATEU! Toque em Bati!',true);
  else destacar(!auto?'Marque os números e fique de olho para não passar batido!':
    res.faltam.length===1?'Falta 1!':'Marcação automática.',false);
}
function destacar(texto,forte){
  $('dica').textContent=texto;$('dica').classList.toggle('bateu',!!forte);
}
function baterConectado(){
  $('retorno').textContent='';
  linhaDireta.send({t:'bati'});
}
function sairDaConexao(){
  clearTimeout(tentativa);
  clearTimeout(esperaPonte);esperaPonte=0;pelaPonte=false;
  linhaDireta?.close();
  const peer=meuPeer;meuPeer=null;linhaDireta=null;jogo=null;
  peer?.destroy();
}
/* ---------- os dois lados ---------- */
// Celular que some não avisa: os dois lados mandam um "oi" e desistem de quem ficou mudo.
setInterval(()=>{
  const agora=Date.now();
  for(const [c,j] of ligados){
    if(agora-j.visto>12000){ligados.delete(c);c.close();mostrarLigados()}
    else if(c.open) c.send({t:'oi'});
  }
  if(linhaDireta?.open&&jogo){
    if(agora-ouvidoEm>10000){const peer=meuPeer;meuPeer=null;peer?.destroy();linhaDireta.close();repetir()}
    else linhaDireta.send({t:'oi'});
  }
},3000);
function manterTelaAcesa(){navigator.wakeLock?.request('screen').catch(()=>{})}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) return;
  if(anfitriao) manterTelaAcesa();
  if(anfitriao?.disconnected&&!anfitriao.destroyed) anfitriao.reconnect();
  if(jogador&&!$('cartela').hidden) conectarJogador();
});
