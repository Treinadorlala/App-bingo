// Caminho reserva pela internet (MQTT público), para quando a ligação direta não abre
// (comum em Android). Só passam apelido, código da cartela, pedras sorteadas e batidas.
'use strict';
const PONTE_URL=()=>window.PONTE_URL??'wss://broker.emqx.io:8084/mqtt';
const topico=(festaCodigo,resto)=>`bingofesta/v1/${festaCodigo}/${resto}`;
const lerJSON=m=>{try{return m.length<6000?JSON.parse(m.toString()):null}catch{return null}};

/* organizador: cada jogador que chega por aqui vira uma "conexão" igual às diretas */
function ponteAnfitriao(codigo,chegou){
  if(typeof mqtt==='undefined') return null;
  const cliente=mqtt.connect(PONTE_URL(),{reconnectPeriod:3000}),vivos=new Map();
  cliente.on('connect',()=>cliente.subscribe(topico(codigo,'org')));
  cliente.on('message',(_,m)=>{
    const d=lerJSON(m);
    if(!d||!/^[a-z0-9]{8,20}$/.test(d.de)) return;
    let c=vivos.get(d.de);
    if(!c||!c.open){
      const ouvintes={};
      c={open:true,
        on:(ev,f)=>ouvintes[ev]=f,
        emitir:x=>ouvintes.data?.(x),
        send:x=>cliente.publish(topico(codigo,'j/'+d.de),JSON.stringify(x)),
        close:()=>{c.open=false;vivos.delete(d.de)}};
      vivos.set(d.de,c);chegou(c);
    }
    c.emitir(d.m);
  });
  return {fechar:()=>cliente.end()};
}
/* jogador */
function ponteJogador(codigo){
  const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join('');
  const cliente=mqtt.connect(PONTE_URL(),{reconnectPeriod:3000}),ouvintes={};
  const c={open:false,
    on:(ev,f)=>ouvintes[ev]=f,
    send:x=>cliente.publish(topico(codigo,'org'),JSON.stringify({de:id,m:x})),
    close:()=>{c.open=false;cliente.end(true)}};
  cliente.on('connect',()=>cliente.subscribe(topico(codigo,'j/'+id),()=>{c.open=true;ouvintes.open?.()}));
  cliente.on('message',(_,m)=>{const d=lerJSON(m);if(d)ouvintes.data?.(d)});
  return c;
}
