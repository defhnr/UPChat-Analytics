import test from 'node:test';
import assert from 'node:assert/strict';
import {analisar,classificar,filtrar,resumir,exportarCSV} from '../src/analise.mjs';
import {DEMO} from '../data/demo.mjs';
const chat = (patch={}) => ({id:'T-1',inicio:'2026-10-01T10:00:00-03:00',canal:'WhatsApp',cidade:'Cidade de teste',mensagens:[{autor:'cliente',texto:'Minha internet está lenta.'}],...patch});
const analisarLista = chats => analisar({schemaVersion:1,chats});

test('reconcilia a base demonstrativa sem confundir duplicatas, conflitos e bots',()=>{
 const a=analisar(DEMO);
 assert.deepEqual(a.qualidade,{recebidos:82,invalidos:2,duplicados:3,registrosEmConflito:2,idsEmConflito:1,apenasBot:10,semHumano:1,analisados:64});
 const q=a.qualidade;
 assert.equal(q.recebidos,q.invalidos+q.duplicados+q.registrosEmConflito+q.apenasBot+q.semHumano+q.analisados);
 assert.equal(a.conflitos[0].versoes,2);
});
test('inclui cliente sozinho e atendente sozinho; exclui bot e sistema sem humano',()=>{
 const a=analisarLista([
  chat(),chat({id:'T-2',mensagens:[{autor:'atendente',texto:'Retornando contato.'}]}),
  chat({id:'T-3',mensagens:[{autor:'bot',texto:'Olá.'}]}),
  chat({id:'T-4',mensagens:[{autor:'sistema',texto:'Fim.'}]})]);
 assert.deepEqual(a.registros.map(r=>r.participacao),['Cliente sem resposta humana','Atendente sem retorno do cliente']);
 assert.equal(a.qualidade.apenasBot,1);assert.equal(a.qualidade.semHumano,1);
});
test('anexo do cliente conta como participação humana e exige revisão sem demanda textual',()=>{
 const a=analisarLista([chat({mensagens:[{autor:'cliente',texto:'',anexo:true}]})]);
 assert.equal(a.qualidade.analisados,1);assert.equal(a.registros[0].classificacao.fonte,'Revisão necessária');
});
test('primeira demanda explícita do cliente prevalece sobre motivos posteriores',()=>{
 const c=classificar([{autor:'atendente',texto:'Você quer cancelar?'},{autor:'cliente',texto:'Bom dia.'},{autor:'cliente',texto:'Preciso de boleto.'},{autor:'cliente',texto:'Também estou sem internet.'}]);
 assert.equal(c.motivo,'Segunda via');assert.equal(c.mensagem,3);
});
test('revisão informada prevalece e não vira certeza estatística',()=>{
 const c=classificar([{autor:'cliente',texto:'Preciso do boleto.'}],'Negociação financeira');
 assert.deepEqual(c,{motivo:'Negociação financeira',fonte:'Revisão informada',mensagem:null});
});
test('negação simples de cancelamento não classifica solicitação de cancelar',()=>{
 assert.equal(classificar([{autor:'cliente',texto:'Não quero cancelar, minha internet está lenta.'}]).motivo,'Lentidão');
});
test('deduplica mesmo ID equivalente, mas preserva texto igual com outro ID',()=>{
 const a=analisarLista([chat(),chat({inicio:'2026-10-01T13:00:00Z'}),chat({id:'T-2'})]);
 assert.equal(a.qualidade.duplicados,1);assert.equal(a.qualidade.analisados,2);
});
test('ID com versões divergentes sai integralmente do relatório até revisão',()=>{
 const a=analisarLista([chat(),chat(),chat({cidade:'Outra cidade'})]);
 assert.equal(a.qualidade.duplicados,1);assert.equal(a.qualidade.registrosEmConflito,2);assert.equal(a.qualidade.idsEmConflito,1);assert.equal(a.registros.length,0);
});
test('API genérica não vira WhatsApp e cidade ausente permanece ausente',()=>{
 const a=analisarLista([chat({canal:'API',cidade:''})]);
 assert.equal(a.registros[0].canal,'Não informado');assert.equal(a.registros[0].cidade,'Não informada');
});
test('mensagem comercial não confirma venda; denominador usa apenas categorias comerciais informadas',()=>{
 const registros=analisarLista([
  chat({mensagens:[{autor:'cliente',texto:'Vou contratar o plano.'}]}),
  chat({id:'2',desfecho:'confirmada'}),chat({id:'3',desfecho:'nao_confirmada'}),chat({id:'4',desfecho:'nao_fechada'}),chat({id:'5',desfecho:'nao_comercial'})]).registros;
 const r=resumir(registros);assert.equal(r.total,5);assert.equal(r.confirmadas,1);assert.equal(r.comerciais,3);assert.equal(r.taxaConfirmacao,1/3);
 assert.equal(registros[0].desfecho,'nao_informado');
});
test('sem base comercial, taxa fica indisponível em vez de zero',()=>{
 assert.equal(resumir([]).taxaConfirmacao,null);assert.equal(resumir(analisarLista([chat()]).registros).taxaConfirmacao,null);
});
test('fuso Bahia define o mês mesmo quando o instante UTC já virou o mês',()=>{
 assert.equal(analisarLista([chat({inicio:'2026-11-01T01:00:00Z'})]).registros[0].periodo,'2026-10');
});
test('recusa datas inexistentes, papéis desconhecidos e desfechos fora do contrato',()=>{
 const a=analisarLista([chat({inicio:'2026-02-30T10:00:00-03:00'}),chat({inicio:'2026-10-01T24:00:00-03:00'}),chat({mensagens:[{autor:'desconhecido',texto:'Oi'}]}),chat({desfecho:'vendido'})]);
 assert.equal(a.qualidade.invalidos,4);assert.equal(a.registros.length,0);assert.equal(a.erros.length,4);
});
test('filtros combinados alteram o recorte e mantêm a auditoria do arquivo',()=>{
 const a=analisar(DEMO),r=filtrar(a.registros,{periodo:'2026-09',canal:'WhatsApp',cidade:'Cidade Aurora'});
 assert.equal(r.length,1);assert.equal(a.qualidade.recebidos,82);assert.equal(filtrar(a.registros,{periodo:'1900-01'}).length,0);
});
test('CSV contém só agregados e neutraliza fórmulas em grupos importados',()=>{
 const a=analisarLista([chat({cidade:'=HYPERLINK("https://example.invalid")',mensagens:[{autor:'cliente',texto:'MENSAGEM_QUE_NAO_PODE_SER_EXPORTADA'}]})]);
 const csv=exportarCSV(a.qualidade,resumir(a.registros));
 assert.ok(csv.includes("'=HYPERLINK"));assert.ok(csv.includes('Arquivo inteiro'));assert.ok(csv.includes('Recorte filtrado'));assert.ok(!csv.includes('MENSAGEM_QUE_NAO_PODE_SER_EXPORTADA'));assert.ok(!csv.includes('T-1'));
});
test('resultado processado descarta mensagens e preserva a indicação de revisão',()=>{
 const r=analisarLista([chat({mensagens:[{autor:'cliente',texto:'Oi, pode me ajudar?'}]})]).registros[0];
 assert.equal(r.classificacao.fonte,'Revisão necessária');assert.equal(Object.hasOwn(r,'mensagens'),false);
});
test('contrato de entrada não aceita JSON de outro formato',()=>{
 assert.throws(()=>analisar({chats:[]}),/schemaVersion/);assert.throws(()=>analisar({schemaVersion:1,chats:{}}),/schemaVersion/);
});
