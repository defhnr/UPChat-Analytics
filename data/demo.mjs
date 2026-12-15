// Todos os IDs, cidades, mensagens e desfechos deste arquivo são inventados.
const m = (autor,texto,anexo=false) => ({autor,texto,anexo});
const casos = [
  {mensagens:[m('bot','Escolha uma opção.'),m('cliente','Bom dia!'),m('cliente','Estou sem internet desde cedo.'),m('atendente','Vou verificar a conexão.')],desfecho:'nao_comercial'},
  {mensagens:[m('cliente','Quais os planos disponíveis?'),m('atendente','Posso apresentar as opções.')],desfecho:'nao_confirmada'},
  {mensagens:[m('cliente','Quero conhecer os planos.'),m('atendente','Enviei a proposta para análise.')],desfecho:'confirmada'},
  {mensagens:[m('cliente','Preciso da segunda via do boleto.')],desfecho:'nao_comercial'},
  {mensagens:[m('cliente','Minha internet está lenta.'),m('atendente','Vamos conferir os testes.')],desfecho:'nao_comercial'},
  {mensagens:[m('cliente','Quero saber se há cobertura.'),m('atendente','O cenário não tem cobertura nesse ponto.')],desfecho:'nao_fechada',motivo_nao_fechamento:'Sem cobertura'},
  {mensagens:[m('cliente','Gostaria de conhecer os planos.'),m('atendente','Segue a proposta.')],desfecho:'nao_fechada',motivo_nao_fechamento:'Valor fora do orçamento'},
  {mensagens:[m('cliente','A conexão cai e volta.'),m('atendente','Vou acompanhar o sinal.')],desfecho:'nao_comercial'},
  {mensagens:[m('atendente','Olá, estamos retornando seu contato.')],desfecho:'nao_informado'},
  {mensagens:[m('cliente','',true),m('atendente','Pode detalhar o problema por texto?')],desfecho:'nao_informado'},
  {mensagens:[m('cliente','Quero cancelar meu contrato.'),m('cliente','Também tenho quedas na conexão.'),m('atendente','Vou verificar a solicitação.')],desfecho:'nao_comercial'},
  {mensagens:[m('cliente','Quais os planos?'),m('atendente','Estamos organizando a instalação.')],desfecho:'confirmada'},
  {mensagens:[m('cliente','Preciso mudar de endereço.'),m('atendente','Vamos conferir o local.')],desfecho:'nao_comercial'},
  {mensagens:[m('cliente','Quero trocar minha senha do Wi-Fi.')],desfecho:'nao_comercial'},
  {mensagens:[m('cliente','Estou com ping alto nos jogos.'),m('atendente','Vou analisar o caminho.')],desfecho:'nao_comercial'},
  {mensagens:[m('cliente','Bom dia, preciso de ajuda.')],desfecho:'nao_informado'}
];
const chats = [];
for (let i=0;i<64;i++) {
  const mes=9+Math.floor(i/16), dia=String(i%24+1).padStart(2,'0');
  chats.push({id:`DEMO-${String(i+1).padStart(3,'0')}`,inicio:`2026-${String(mes).padStart(2,'0')}-${dia}T10:00:00-03:00`,canal:['WhatsApp','Site','Instagram','Facebook',''][i%5],cidade:['Cidade Aurora','Vila Cedro','Jardim Horizonte',''][i%4],...structuredClone(casos[i%casos.length])});
}
for (let i=0;i<10;i++) chats.push({id:`BOT-${i+1}`,inicio:'2026-10-12T09:00:00-03:00',canal:'WhatsApp',cidade:'Cidade Aurora',mensagens:[m('bot','Bem-vindo. Escolha uma opção.')],desfecho:'nao_informado'});
chats.push({id:'SISTEMA-1',inicio:'2026-11-12T09:00:00-03:00',mensagens:[m('sistema','Atendimento encerrado automaticamente.')]});
chats.push(structuredClone(chats[0]),structuredClone(chats[1]),structuredClone(chats[2]));
const conflito={id:'CONFLITO-1',inicio:'2026-12-01T09:00:00-03:00',mensagens:[m('cliente','Estou sem conexão.')],desfecho:'nao_comercial'};
chats.push(conflito,{...structuredClone(conflito),cidade:'Cidade divergente'});
chats.push({id:'INVALIDO-1',inicio:'2026-02-30T09:00:00-03:00',mensagens:[]},{inicio:'2026-10-01T09:00:00-03:00',mensagens:[]});
export const DEMO = {schemaVersion:1,chats};
