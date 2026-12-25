const test=require('node:test'),assert=require('node:assert');
const {codigoDaGrade,novoCodigo,limparCodigo,cartela,conferir}=require('../js/cartela.js');

test('cartela: mesmo código dá os mesmos números, colunas nas faixas, sem repetir',()=>{
  for(let k=0;k<500;k++){
    const c=novoCodigo(),g=cartela(c);
    assert.deepStrictEqual(cartela(c),g);
    assert.strictEqual(g[2][2],0);
    const nums=g.flat().filter(n=>n);
    assert.strictEqual(new Set(nums).size,24);
    g.forEach(l=>l.forEach((n,col)=>n&&assert.ok(n>col*15&&n<=col*15+15)));
  }
});
test('regra 3: mil cartelas, nenhuma repetida',()=>{
  assert.strictEqual(new Set(Array.from({length:1000},()=>cartela(novoCodigo()).join())).size,1000);
});
test('a cartela de um código não muda entre versões',()=>{
  assert.deepStrictEqual(cartela('ABC234'),cartela('ABC234'));
  assert.deepStrictEqual(limparCodigo(' bingo:abc-234 '),'ABC234');
  assert.strictEqual(limparCodigo('ABC'),null);
  assert.strictEqual(limparCodigo('ABC10O'),null);
});
test('conferência por linha, coluna, qualquer e cheia',()=>{
  const g=cartela('ABC234'),linha=g[0],coluna=g.map(l=>l[4]),tudo=g.flat().filter(n=>n);
  assert.ok(conferir(g,linha,'linha').ganhou);
  assert.ok(!conferir(g,linha,'coluna').ganhou);
  assert.ok(conferir(g,coluna,'coluna').ganhou);
  assert.ok(conferir(g,linha,'qualquer').ganhou);
  assert.ok(conferir(g,coluna,'qualquer').ganhou);
  assert.ok(conferir(g,g[2].filter(n=>n),'linha').ganhou,'centro livre');
  assert.ok(conferir(g,tudo,'cheia').ganhou);
  assert.deepStrictEqual(conferir(g,tudo.slice(1),'cheia'),{ganhou:false,faltam:[tudo[0]]});
});
test('cartela de papel vai e volta pelo código; repetida ou fora de 1-75 é recusada',()=>{
  const g=cartela('ABC234'),c=codigoDaGrade(g);
  assert.strictEqual(limparCodigo('BINGO:'+c),c);
  assert.deepStrictEqual(cartela(c),g);
  assert.strictEqual(limparCodigo('F'+'01'.repeat(24)),null);
  assert.strictEqual(limparCodigo('F99'+c.slice(3)),null);
});
test('todos os números de cada coluna aparecem com a mesma frequência',()=>{
  const f=Array(76).fill(0),N=30000;
  for(let i=0;i<N;i++) for(const n of cartela(novoCodigo()).flat()) f[n]++;
  for(let n=1;n<=75;n++){
    const esperado=(n>30&&n<=45?4:5)/15;
    assert.ok(Math.abs(f[n]/N-esperado)<.015,`${n}: ${f[n]/N}`);
  }
});
test('por quantidade: vale qualquer casa, sem contar o centro',()=>{
  const {textoFalta}=require('../js/cartela.js'),g=cartela('ABC234'),n=g.flat().filter(x=>x);
  assert.ok(!conferir(g,n.slice(0,4),'quantidade',5).ganhou);
  assert.ok(conferir(g,n.slice(3,8),'quantidade',5).ganhou);
  assert.strictEqual(textoFalta(conferir(g,n.slice(0,7),'quantidade',10)),'Faltam 3 pedra(s).');
});
