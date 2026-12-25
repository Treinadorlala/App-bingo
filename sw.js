// Guarda o app no celular. Com internet, sempre busca o mais novo; sem internet, usa a cópia.
'use strict';
const CACHE='bingo';
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE),pagina=await fetch('./',{cache:'no-cache'});
  const arquivos=[...(await pagina.clone().text()).matchAll(/(?:src|href)="((?:css|js)\/[^"]+)"/g)].map(m=>m[1]);
  await c.put('./',pagina);await c.addAll(arquivos);
  self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{
  const pedido=e.request;
  if(pedido.method!=='GET'||new URL(pedido.url).origin!==location.origin) return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),pagina=pedido.mode==='navigate'&&/\/(index\.html)?$/.test(new URL(pedido.url).pathname);
    try{
      const r=await fetch(pedido);
      if(r.ok) c.put(pagina?'./':pedido,r.clone());
      return r;
    }catch(erro){
      const guardado=await c.match(pagina?'./':pedido);
      if(guardado) return guardado;
      throw erro;
    }
  })());
});
