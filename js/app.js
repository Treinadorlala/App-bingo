// Telas do organizador (onda 1).
'use strict';
const $=id=>document.getElementById(id);
const CHAVE='bingo-festa';
let festa=null,girando=false;
try{festa=lerFesta(localStorage.getItem(CHAVE))}catch{}

function salvar(){
  try{festa?localStorage.setItem(CHAVE,JSON.stringify(festa)):localStorage.removeItem(CHAVE)}
  catch{$('aviso').textContent='Este navegador não deixa guardar: não recarregue a página.'}
}
const rodada=()=>festa.rodadas[festa.rodadas.length-1];
const globo=criarGlobo($('globo'));

function tela(nome){
  if(nome!=='conferir') fecharCamera();
  for(const s of document.querySelectorAll('main>section')) s.hidden=s.id!==nome;
  scrollTo(0,0);
}
function pintar(){
  const r=rodada(),p=r.pedras,u=p[p.length-1];
  $('titulo').textContent=`Rodada ${festa.rodadas.length}: ${nomeForma(r.forma,r.meta)}`;
  $('premio').textContent=r.premio?`Prêmio: ${r.premio}`:'';
  $('status').textContent=u?`Saiu ${letra(u)} ${u}. Restam ${75-p.length}.`:'75 pedras no globo';
  $('girar').disabled=p.length===75;
  $('desfazer').disabled=!p.length;
  for(const i of $('painel').querySelectorAll('i')){
    i.classList.toggle('saiu',p.includes(+i.textContent));
    i.classList.toggle('ultima',+i.textContent===u);
  }
  atualizarConexao();
}
function abrirGlobo(){
  const p=rodada().pedras;
  globo.mostrar(p[p.length-1]??null);
  $('gaveta').open=false;
  pintar();tela('sorteio');conectarAnfitriao();
}
function travar(sim){
  girando=sim;
  for(const id of ['girar','desfazer','nova','encerrar','abrir-conferir','abrir-minha','abrir-convite','abrir-papeis','abrir-imprimir']) $(id).disabled=sim;
}
function confirmar(pergunta,sim){
  $('pergunta').textContent=pergunta;
  const d=$('dialogo');
  d.returnValue='';
  d.onclose=()=>{if(d.returnValue==='sim')sim()};
  d.showModal();
}

for(let c=0;c<5;c++){
  const linha=document.createElement('div');
  linha.innerHTML=`<b>${'BINGO'[c]}</b>`+Array.from({length:15},(_,i)=>`<i>${c*15+i+1}</i>`).join('');
  $('painel').append(linha);
}

function abrirPreparar(){
  $('formulario').elements.joga.checked=!!festa?.minha;
  $('formulario').elements.auto.checked=!!festa?.rodadas.at(-1).auto;
  tela('preparar');
}
$('criar').onclick=abrirPreparar;
$('continuar').onclick=abrirGlobo;
$('formulario').onsubmit=e=>{
  e.preventDefault();
  const d=new FormData(e.target);
  const nova=!festa;
  festa??={rodadas:[],codigo:novoCodigo()};
  const nr={...novaRodada(d.get('premio'),d.get('forma')),auto:!!d.get('auto')};
  if(nr.forma==='quantidade') nr.meta=Math.min(24,Math.max(1,Math.round(Number(d.get('meta')))||5));
  festa.rodadas.push(nr);
  if(d.get('joga')) festa.minha??=novoCodigo(); else delete festa.minha;
  salvar();e.target.reset();nova?abrirConvite():abrirGlobo();
};
$('girar').onclick=()=>{
  if(girando)return;
  const n=sortear(rodada());
  if(n===null)return;
  salvar(); // grava antes da animação: recarregar não perde a pedra
  $('alerta').textContent='';
  travar(true);$('status').textContent='Girando...';
  globo.girar(n,()=>{travar(false);pintar()});
};
$('desfazer').onclick=()=>{
  const p=rodada().pedras,u=p[p.length-1];
  confirmar(`Desfazer a pedra ${letra(u)} ${u}? Ela volta para o globo.`,()=>{
    desfazer(rodada());salvar();abrirGlobo();
  });
};
$('nova').onclick=()=>confirmar('Encerrar esta rodada e preparar a próxima?',abrirPreparar);
$('encerrar').onclick=()=>confirmar('Encerrar a festa? Tudo será apagado.',()=>{
  encerrarConexao();festa=null;salvar();inicio();
});
$('voltar').onclick=()=>festa?abrirGlobo():inicio();

$('abrir-convite').onclick=()=>abrirConvite();
$('ir-globo').onclick=abrirGlobo;
$('abrir-minha').onclick=()=>{
  if(festa.minha) return abrirCartelaOrganizador();
  confirmar('Você também vai jogar? Vou criar a sua cartela.',()=>{
    festa.minha=novoCodigo();salvar();abrirCartelaOrganizador();
  });
};
$('volta-globo').onclick=abrirGlobo;
$('bati-org').onclick=()=>{
  const res=declarar({nome:'Organizador',codigo:festa.minha});
  if(!res.ganhou) $('retorno').textContent='Ainda não bateu. '+textoFalta(res);
};
$('abrir-conferir').onclick=()=>abrirConferencia();
$('fechar-conferir').onclick=abrirGlobo;
$('voltar-cartela').onclick=()=>abrirCartelaJogador();

function inicio(){
  $('continuar').hidden=!festa;
  $('criar').hidden=!!festa;
  $('voltar-cartela').hidden=!jogador;
  tela('inicio');
}
// Chamada depois que todos os arquivos carregaram.
function abrir(){
  if(festa&&!festa.codigo){festa.codigo=novoCodigo();salvar()}
  const convite=limparCodigo(new URLSearchParams(location.search).get('f')??'');
  if(convite&&convite!==festa?.codigo) entrarNaFesta(convite);
  else if(festa) abrirGlobo();
  else if(jogador) abrirCartelaJogador();
  else inicio();
}
