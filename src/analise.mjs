export const DESFECHOS = Object.freeze({
  confirmada: 'Venda confirmada', nao_confirmada: 'Negociação sem confirmação',
  nao_fechada: 'Não fechada', nao_comercial: 'Não comercial', nao_informado: 'Não informado'
});
const CANAIS = new Map([
  ['whatsapp', 'WhatsApp'], ['site', 'Site'], ['instagram', 'Instagram'],
  ['facebook', 'Facebook'], ['facebook messenger', 'Facebook']
]);
const AUTORES = new Map([
  ['cliente', 'cliente'], ['atendente', 'atendente'], ['agente', 'atendente'],
  ['bot', 'bot'], ['sistema', 'sistema'], ['nota', 'nota']
]);
const normalizar = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const REGRAS = [
  ['Cancelamento', /\b(cancelar|cancelamento|nao quero mais|encerrar contrato)\b/],
  ['Segunda via', /\b(segunda via|2a? via|boleto|fatura|carne)\b/],
  ['Negociação financeira', /\b(negociar|parcelar|parcelamento|divida|acordo)\b/],
  ['Pagamento', /\b(paguei|pagamento|comprovante|baixa)\b/],
  ['Mudança de endereço', /\b(mudanca de endereco|mudar de endereco|novo endereco)\b/],
  ['Alteração de plano', /\b(mudar|trocar|alterar|aumentar)\b.{0,30}\b(plano|velocidade)\b/],
  ['Dúvida comercial', /\b(plano|planos|preco|contratar|contratacao|cobertura|disponibilidade)\b/],
  ['Agendamento', /\b(agendar|agendamento|visita|quando vem|tecnico nao chegou)\b/],
  ['Troca de senha', /\b(trocar|mudar|alterar|esqueci)\b.{0,25}\bsenha\b/],
  ['Latência ou perda', /\b(ping alto|latencia|perda de pacote|packet loss)\b/],
  ['Instabilidade', /\b(oscilando|oscilacao|cai e volta|quedas|instavel)\b/],
  ['Sem conexão', /\b(sem internet|sem conexao|sem sinal|nao navega|internet nao funciona)\b/],
  ['Lentidão', /\b(lenta|lento|lentidao|velocidade baixa)\b/],
  ['Wi-Fi ou dispositivo', /\b(wi-?fi|roteador|repetidor|conectar a tv)\b/],
  ['Equipamento', /\b(onu|ont|modem|luz vermelha|equipamento)\b/]
];
function texto(value, campo, max = 120, padrao = '') {
  if (value == null) return padrao;
  if (typeof value !== 'string' || value.length > max) throw Error(`${campo}: texto inválido.`);
  return value.replace(/\r\n?/g, '\n').trim();
}
function normalizarChat(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Registro inválido.');
  const id = texto(raw.id, 'id', 80);
  if (!id) throw Error('id obrigatório.');
  const inicio = texto(raw.inicio, 'inicio', 40);
  const m = inicio.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/);
  const data = new Date(inicio);
  if (!m || !Number.isFinite(data.getTime())) throw Error('inicio: use uma data ISO válida com fuso.');
  const civil = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (civil.getUTCFullYear() !== +m[1] || civil.getUTCMonth() !== +m[2]-1 || civil.getUTCDate() !== +m[3] || +m[4] > 23 || +m[5] > 59 || +m[6] > 59) throw Error('inicio: data ou hora inexistente.');
  const canal = CANAIS.get(normalizar(texto(raw.canal, 'canal', 60))) || 'Não informado';
  const cidade = texto(raw.cidade, 'cidade', 80) || 'Não informada';
  const desfecho = texto(raw.desfecho, 'desfecho', 30) || 'nao_informado';
  if (!Object.hasOwn(DESFECHOS, desfecho)) throw Error('desfecho: valor não reconhecido.');
  const motivoNaoFechamento = texto(raw.motivo_nao_fechamento, 'motivo_nao_fechamento');
  const motivoRevisado = texto(raw.motivo_revisado, 'motivo_revisado');
  if (!Array.isArray(raw.mensagens) || raw.mensagens.length > 1000) throw Error('mensagens: lista inválida ou maior que 1000.');
  const mensagens = raw.mensagens.map(m => {
    if (!m || typeof m !== 'object' || Array.isArray(m)) throw Error('Mensagem inválida.');
    const autor = AUTORES.get(normalizar(texto(m.autor, 'autor', 20)));
    if (!autor) throw Error('autor: valor não reconhecido.');
    if (m.anexo != null && typeof m.anexo !== 'boolean') throw Error('anexo: use true ou false.');
    return {autor, texto: texto(m.texto, 'texto', 10000), anexo: m.anexo === true};
  });
  return {id, inicio: data.toISOString(), canal, cidade, desfecho, motivoNaoFechamento, motivoRevisado, mensagens};
}
export function classificar(mensagens, revisado = '') {
  if (revisado) return {motivo: revisado, fonte: 'Revisão informada', mensagem: null};
  let cliente = false, anexo = false;
  for (const [i, mensagem] of mensagens.entries()) {
    if (mensagem.autor !== 'cliente') continue;
    cliente = true; anexo ||= mensagem.anexo;
    const t = normalizar(mensagem.texto);
    for (const [motivo, regra] of REGRAS) {
      if (motivo === 'Cancelamento' && /\bnao (quero |vou |desejo )?cancelar\b/.test(t)) continue;
      if (regra.test(t)) return {motivo, fonte: 'Regra textual', mensagem: i + 1};
    }
  }
  return {motivo: !cliente ? 'Sem mensagem do cliente' : anexo ? 'Revisão: anexo sem demanda textual' : 'Motivo não identificado', fonte: 'Revisão necessária', mensagem: null};
}
function mesBahia(iso) {
  return new Intl.DateTimeFormat('sv-SE', {timeZone: 'America/Bahia', year: 'numeric', month: '2-digit'}).format(new Date(iso));
}
export function analisar(input) {
  if (!input || input.schemaVersion !== 1 || !Array.isArray(input.chats) || input.chats.length > 10000) throw Error('Use schemaVersion: 1 e uma lista chats com até 10 mil registros.');
  const qualidade = {recebidos: input.chats.length, invalidos: 0, duplicados: 0, registrosEmConflito: 0, idsEmConflito: 0, apenasBot: 0, semHumano: 0, analisados: 0};
  const erros = [], conflitos = [], grupos = new Map(), registros = [];
  input.chats.forEach((raw, i) => {
    try {
      const chat = normalizarChat(raw), assinatura = JSON.stringify(chat);
      if (!grupos.has(chat.id)) grupos.set(chat.id, new Map());
      const versoes = grupos.get(chat.id);
      if (versoes.has(assinatura)) qualidade.duplicados++;
      else versoes.set(assinatura, chat);
    } catch (error) { qualidade.invalidos++; erros.push({linha: i + 1, erro: error.message}); }
  });
  for (const [id, versoes] of grupos) {
    if (versoes.size > 1) {
      qualidade.idsEmConflito++; qualidade.registrosEmConflito += versoes.size;
      conflitos.push({id, versoes: versoes.size}); continue;
    }
    const chat = versoes.values().next().value;
    const tem = autor => chat.mensagens.some(m => m.autor === autor && (m.texto || m.anexo));
    const cliente = tem('cliente'), atendente = tem('atendente');
    if (!cliente && !atendente) { qualidade[tem('bot') ? 'apenasBot' : 'semHumano']++; continue; }
    const {mensagens, motivoRevisado, ...metadados} = chat;
    registros.push({...metadados, periodo: mesBahia(chat.inicio), participacao: cliente && atendente ? 'Cliente e atendente' : cliente ? 'Cliente sem resposta humana' : 'Atendente sem retorno do cliente', classificacao: classificar(mensagens, motivoRevisado)});
  }
  qualidade.analisados = registros.length;
  return {qualidade, registros, erros, conflitos};
}
export function filtrar(registros, filtros = {}) {
  return registros.filter(r => (!filtros.periodo || r.periodo === filtros.periodo) && (!filtros.canal || r.canal === filtros.canal) && (!filtros.cidade || r.cidade === filtros.cidade));
}
function contar(registros, chave) {
  const grupos = new Map();
  for (const r of registros) { const grupo = chave(r); grupos.set(grupo, (grupos.get(grupo) || 0) + 1); }
  return [...grupos].map(([nome, total]) => ({nome, total})).sort((a,b) => b.total-a.total || a.nome.localeCompare(b.nome, 'pt-BR'));
}
export function resumir(registros) {
  const comerciais = registros.filter(r => ['confirmada', 'nao_confirmada', 'nao_fechada'].includes(r.desfecho));
  const confirmadas = comerciais.filter(r => r.desfecho === 'confirmada').length;
  return {
    total: registros.length, comerciais: comerciais.length, confirmadas,
    taxaConfirmacao: comerciais.length ? confirmadas / comerciais.length : null,
    revisao: registros.filter(r => r.classificacao.fonte === 'Revisão necessária').length,
    porCanal: contar(registros, r => r.canal), porCidade: contar(registros, r => r.cidade),
    porMotivo: contar(registros, r => r.classificacao.motivo), porPeriodo: contar(registros, r => r.periodo).sort((a,b) => a.nome.localeCompare(b.nome)),
    porDesfecho: contar(registros, r => DESFECHOS[r.desfecho]),
    porParticipacao: contar(registros, r => r.participacao),
    naoFechadas: contar(registros.filter(r => r.desfecho === 'nao_fechada'), r => r.motivoNaoFechamento || 'Não informado')
  };
}
function celula(value) {
  let s = String(value);
  if (/^[\s]*[=+@-]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export function exportarCSV(qualidade, resumo) {
  const rows = [['Escopo', 'Dimensão', 'Grupo', 'Quantidade']];
  for (const [nome,total] of Object.entries(qualidade)) rows.push(['Arquivo inteiro', 'Qualidade', nome, total]);
  for (const [chave, nome] of [['porCanal','Canal'],['porCidade','Cidade'],['porMotivo','Motivo'],['porPeriodo','Mês'],['porDesfecho','Desfecho'],['porParticipacao','Participação'],['naoFechadas','Motivo de não fechamento']])
    for (const item of resumo[chave]) rows.push(['Recorte filtrado', nome, item.nome, item.total]);
  return '\uFEFF' + rows.map(row => row.map(celula).join(';')).join('\r\n');
}
