// Caminho reserva pela internet (MQTT público), para quando a ligação direta não abre
// (comum em Android). Usa vários servidores ao mesmo tempo: basta um funcionar.
// Só passam apelido, código da cartela, pedras sorteadas e batidas.
'use strict';
const PONTES=()=>window.PONTE_URLS??['wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const topico=(festaCodigo,resto)=>`bingofesta/v1/${festaCodigo}/${resto}`;
const lerJSON=m=>{try{return m.length<6000?JSON.parse(m.toString()):null}catch{return null}};
const ligarServidores=()=>PONTES().map(url=>mqtt.connect(url,{reconnectPeriod:5000,connectTimeout:8000}));

/* organizador: cada jogador que chega por aqui vira uma "conexão" igual às diretas */
function ponteAnfitriao(codigo,chegou){
  if(typeof mqtt==='undefined') return null;
  const clientes=ligarServidores(),vivos=new Map();
  for(const cliente of clientes){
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
          // responde pelo mesmo servidor por onde o jogador falou por último
          send:x=>c.via.publish(topico(codigo,'j/'+d.de),JSON.stringify(x)),
          close:()=>{c.open=false;vivos.delete(d.de)}};
        c.via=cliente;vivos.set(d.de,c);chegou(c);
      }
      c.via=cliente;c.emitir(d.m);
    });
  }
  return {fechar:()=>clientes.forEach(x=>x.end())};
}
/* jogador */
function ponteJogador(codigo){
  const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join('');
  const clientes=ligarServidores(),ouvintes={};
  let escolhido=null; // o primeiro servidor por onde o organizador responder
  const c={open:false,
    on:(ev,f)=>ouvintes[ev]=f,
    send:x=>{
      for(const cliente of escolhido?[escolhido]:clientes)
        if(cliente.connected) cliente.publish(topico(codigo,'org'),JSON.stringify({de:id,m:x}));
    },
    close:()=>{c.open=false;clientes.forEach(x=>x.end(true))}};
  for(const cliente of clientes){
    cliente.on('connect',()=>cliente.subscribe(topico(codigo,'j/'+id),()=>{c.open=true;ouvintes.open?.()}));
    cliente.on('message',(_,m)=>{
      const d=lerJSON(m);
      if(!d) return;
      escolhido??=cliente;
      if(cliente===escolhido) ouvintes.data?.(d);
    });
  }
  return c;
}
