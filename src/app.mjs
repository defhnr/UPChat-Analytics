import {analisar,filtrar,resumir,exportarCSV,DESFECHOS} from './analise.mjs';
import {DEMO} from '../data/demo.mjs';
const id = nome => document.getElementById(nome);
const numero = new Intl.NumberFormat('pt-BR');
const percentual = new Intl.NumberFormat('pt-BR',{style:'percent',maximumFractionDigits:1});
const data = new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Bahia',dateStyle:'short'});
const cores=['#25483f','#b47e26','#79425c','#578a83','#8b8c78'];
let base,recorte,resumo,pagina=0;
function elemento(tag,texto,classe) {const e=document.createElement(tag);if(texto!==undefined)e.textContent=texto;if(classe)e.className=classe;return e;}
function opcoes(nome,valores,todos) {
 const select=id(nome);select.replaceChildren(new Option(todos,''));
 for(const valor of [...new Set(valores)].sort((a,b)=>a.localeCompare(b,'pt-BR')))select.add(new Option(nome==='periodo'?valor.slice(5)+'/'+valor.slice(0,4):valor,valor));
}
function carregar(input,demo=true) {
 const nova=analisar(input);base=nova;pagina=0;
 opcoes('periodo',base.registros.map(r=>r.periodo),'Todos os meses');
 opcoes('canal',base.registros.map(r=>r.canal),'Todos os canais');
 opcoes('cidade',base.registros.map(r=>r.cidade),'Todas as cidades');
 id('tipoFonte').textContent=demo?'DADOS FICTÍCIOS':'ARQUIVO LOCAL';
 id('estado').className='mensagem';
 id('estado').textContent=demo?'Amostra inventada: 82 registros para explorar motivos, filtros e inconsistências. Nenhuma conversa real está incluída.':'Arquivo processado nesta aba. Os dados não são enviados para a API do UPChat ou para um servidor de análise.';
 qualidade();atualizar();
}
function barras(nome,itens,formatarNome=x=>x) {
 const lista=id(nome);lista.replaceChildren();
 if(!itens.length){lista.append(elemento('li','Sem registros neste recorte.','vazio'));return;}
 const maior=Math.max(...itens.map(i=>i.total));
 for(const item of itens){
  const li=elemento('li'),linha=elemento('div',undefined,'barra-linha');
  linha.append(elemento('span',formatarNome(item.nome)),elemento('strong',numero.format(item.total)));
  const trilho=elemento('span',undefined,'trilho'),preenchimento=elemento('span',undefined,'preenchimento');
  trilho.setAttribute('aria-hidden','true');preenchimento.style.width=`${item.total/maior*100}%`;trilho.append(preenchimento);li.append(linha,trilho);lista.append(li);
 }
}
function canais() {
 const lista=id('canais');lista.replaceChildren();let posicao=0;const gradiente=[];
 resumo.porCanal.forEach((item,i)=>{
  const cor=cores[i%cores.length],fim=posicao+item.total/resumo.total*100;
  gradiente.push(`${cor} ${posicao}% ${fim}%`);posicao=fim;
  const li=elemento('li'),amostra=elemento('span',undefined,'cor');amostra.style.background=cor;amostra.setAttribute('aria-hidden','true');
  li.append(amostra,elemento('span',item.nome),elemento('strong',`${item.total} / ${percentual.format(item.total/resumo.total)}`));lista.append(li);
 });
 if(!resumo.total)lista.append(elemento('li','Sem registros neste recorte.'));
 id('rosca').style.background=gradiente.length?`conic-gradient(${gradiente.join(',')})`:'#d3cdbd';
 id('totalRosca').textContent=numero.format(resumo.total);
}
function qualidade(){
 const q=base.qualidade;
 const itens=[['Recebidos',q.recebidos],['Cópias repetidas',q.duplicados],['Registros em conflito',q.registrosEmConflito],['Inválidos',q.invalidos],['Somente bot',q.apenasBot],['Sem humano identificado',q.semHumano]];
 id('qualidade').replaceChildren();
 for(const [nome,total] of itens){const div=elemento('div');div.append(elemento('dt',nome),elemento('dd',numero.format(total)));id('qualidade').append(div);}
 id('inconsistencias').replaceChildren();
 for(const erro of base.erros.slice(0,50))id('inconsistencias').append(elemento('li',`Registro ${erro.linha}: ${erro.erro}`));
 for(const conflito of base.conflitos.slice(0,50))id('inconsistencias').append(elemento('li',`ID ${conflito.id}: ${conflito.versoes} versões divergentes, retiradas da análise.`));
 if(!base.erros.length&&!base.conflitos.length)id('inconsistencias').append(elemento('li','Nenhum registro inválido ou ID conflitante.'));
 if(base.erros.length>50||base.conflitos.length>50)id('inconsistencias').append(elemento('li','A lista exibe os primeiros 50 casos de cada tipo. As contagens acima incluem todos.'));
 id('detalhesQualidade').open=false;
}
function tabela(){
 const corpo=id('registros');corpo.replaceChildren();const tamanho=20,paginas=Math.max(1,Math.ceil(recorte.length/tamanho));pagina=Math.min(pagina,paginas-1);
 for(const r of recorte.slice(pagina*tamanho,(pagina+1)*tamanho)){
  const tr=elemento('tr');
  const canal=elemento('td',r.canal);canal.append(elemento('small',r.cidade));
  const motivo=elemento('td',r.classificacao.motivo);motivo.append(elemento('small',r.classificacao.fonte+(r.classificacao.mensagem?` / mensagem ${r.classificacao.mensagem}`:'')));
  tr.append(elemento('td',r.id),elemento('td',data.format(new Date(r.inicio))),canal,elemento('td',r.participacao),motivo,elemento('td',DESFECHOS[r.desfecho]));corpo.append(tr);
 }
 if(!recorte.length){const td=elemento('td','Nenhum atendimento neste recorte.');td.colSpan=6;const tr=elemento('tr');tr.append(td);corpo.append(tr);}
 id('pagina').textContent=`Página ${pagina+1} de ${paginas}`;id('anterior').disabled=pagina===0;id('proxima').disabled=pagina>=paginas-1;
 id('contagemTabela').textContent=`${numero.format(recorte.length)} registros / 20 por página`;
}
function atualizar(){
 const filtros={periodo:id('periodo').value,canal:id('canal').value,cidade:id('cidade').value};
 recorte=filtrar(base.registros,filtros);resumo=resumir(recorte);
 for(const chave of ['total','confirmadas','comerciais'])id(chave).textContent=numero.format(resumo[chave]);
 id('taxa').textContent=resumo.taxaConfirmacao===null?'Indisponível':percentual.format(resumo.taxaConfirmacao);id('taxa').classList.toggle('sem-base',resumo.taxaConfirmacao===null);
 id('revisao').textContent=`${resumo.revisao} para revisão`;
 id('notaRecorte').textContent=`${numero.format(resumo.total)} de ${numero.format(base.registros.length)} atendimentos analisáveis no recorte. Os filtros não alteram a auditoria do arquivo.`;
 barras('motivos',resumo.porMotivo);barras('desfechos',resumo.porDesfecho);barras('naoFechadas',resumo.naoFechadas);
 barras('meses',resumo.porPeriodo,mes=>`${mes.slice(5)}/${mes.slice(0,4)}`);barras('participacao',resumo.porParticipacao);barras('cidades',resumo.porCidade);canais();tabela();
}
for(const nome of ['periodo','canal','cidade'])id(nome).addEventListener('change',()=>{pagina=0;atualizar();});
id('limpar').onclick=()=>{for(const nome of ['periodo','canal','cidade'])id(nome).value='';pagina=0;atualizar();};
id('demo').onclick=()=>carregar(DEMO);
id('importar').onclick=()=>id('arquivo').click();
id('arquivo').onchange=async event=>{
 const file=event.target.files[0];if(!file)return;
 try {if(file.size>5*1024*1024)throw Error('O limite desta edição é 5 MB.');carregar(JSON.parse(await file.text()),false);}
 catch(error){id('estado').className='mensagem erro';id('estado').textContent=`Arquivo recusado: ${error.message} A base anterior foi preservada.`;}
 finally{event.target.value='';}
};
function baixar(conteudo,tipo,nome){
 const url=URL.createObjectURL(new Blob([conteudo],{type:tipo}));
 const link=elemento('a');link.href=url;link.download=nome;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
id('csv').onclick=()=>baixar(exportarCSV(base.qualidade,resumo),'text/csv;charset=utf-8','upchat-resumo-'+(id('periodo').value||'todos-os-meses')+'.csv');
id('baixarAmostra').onclick=()=>baixar(JSON.stringify(DEMO,null,2),'application/json','upchat-amostra-ficticia.json');
id('anterior').onclick=()=>{pagina--;tabela();};id('proxima').onclick=()=>{pagina++;tabela();};
carregar(DEMO);
