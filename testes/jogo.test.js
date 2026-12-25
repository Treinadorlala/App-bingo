const test=require('node:test'),assert=require('node:assert');
const {novaRodada,sortear,desfazer,lerFesta,letra}=require('../js/jogo.js');

test('regra 1: 75 pedras sem repetir, depois acaba',()=>{
  const r=novaRodada('','linha');
  for(let i=0;i<75;i++) sortear(r);
  assert.strictEqual(new Set(r.pedras).size,75);
  assert.ok(r.pedras.every(n=>n>=1&&n<=75));
  assert.strictEqual(sortear(r),null);
});
test('desfazer devolve a última pedra ao globo',()=>{
  const r=novaRodada('','cheia'),n=sortear(r);
  assert.strictEqual(desfazer(r),n);
  assert.deepStrictEqual(r.pedras,[]);
  assert.strictEqual(desfazer(r),null);
});
test('regra 4: festa guardada volta igual; dado estragado é ignorado',()=>{
  const f={rodadas:[novaRodada(' Panetone ','coluna')]};sortear(f.rodadas[0]);
  assert.deepStrictEqual(lerFesta(JSON.stringify(f)),f);
  for(const ruim of [null,'x','{}','{"rodadas":[]}','{"rodadas":[{"forma":"linha","pedras":[1,1]}]}'])
    assert.strictEqual(lerFesta(ruim),null);
});
test('forma padrão vale linha ou coluna',()=>assert.strictEqual(novaRodada('','').forma,'qualquer'));
test('letras por faixa',()=>assert.deepStrictEqual([1,15,16,45,46,75].map(letra),['B','B','I','N','G','O']));
test('cartela nova: antes da primeira pedra ou depois do vencedor',()=>{
  const {rodadaAcabou}=require('../js/jogo.js');
  assert.ok(rodadaAcabou('linha',undefined,[],[]));
  assert.ok(!rodadaAcabou('linha',undefined,[1],[]));
  assert.ok(rodadaAcabou('linha',undefined,[1],['Ana']));
  assert.ok(!rodadaAcabou('quantidade',5,[1],['Ana']));
  assert.ok(rodadaAcabou('quantidade',24,[1],['Ana']));
});
