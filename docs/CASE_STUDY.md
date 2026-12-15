# Estudo de caso: análise de atendimentos

## O problema

Exportações de atendimento misturam mensagens de bot, cliente, atendente, sistema e notas internas. Também podem conter cópias repetidas, versões divergentes e registros com origem ou resultado comercial incompletos.

O trabalho de origem reuniu análises em planilha, um coletor em Google Apps Script e um classificador de motivos. O laboratório público reimplementa parte das regras para demonstrar como produzir indicadores sem esconder essas diferenças. Ele não publica o conector nem os dados da operação.

## Da entrada ao resumo

1. Validar o contrato de cada registro.
2. Agrupar pelo ID e comparar o conteúdo relevante normalizado.
3. Descartar cópias equivalentes e separar IDs com versões divergentes.
4. Identificar participação de cliente ou atendente.
5. Sugerir o motivo pela primeira demanda explícita do cliente, ou preservar a revisão informada.
6. Aplicar filtros e agregar os indicadores.

A auditoria reconcilia o arquivo:

**Recebidos = inválidos + cópias repetidas + versões em conflito + somente bot + sem humano identificado + analisados.**

“IDs em conflito” informa o número de grupos divergentes e não deve ser somado novamente à equação. Por exemplo, três cópias A, A e B do mesmo ID geram uma cópia repetida e duas versões em conflito. Nenhuma das versões entra nos indicadores.

## Contrato de entrada

O painel aceita JSON normalizado, não o arquivo bruto de qualquer versão do fornecedor. O botão **Baixar exemplo JSON** entrega uma amostra fictícia completa.

```json
{
  "schemaVersion": 1,
  "chats": [
    {
      "id": "EXEMPLO-01",
      "inicio": "2026-10-01T10:00:00-03:00",
      "canal": "WhatsApp",
      "cidade": "Cidade Aurora",
      "desfecho": "nao_comercial",
      "mensagens": [
        {"autor": "bot", "texto": "Selecione uma opção."},
        {"autor": "cliente", "texto": "Estou sem internet."},
        {"autor": "atendente", "texto": "Vou verificar."}
      ]
    }
  ]
}
```

| Campo | Regra |
|---|---|
| `id` | Obrigatório, texto de até 80 caracteres. |
| `inicio` | Data/hora ISO com fuso explícito. O mês do relatório usa `America/Bahia`. Datas inexistentes são rejeitadas. |
| `canal` | WhatsApp, Site, Instagram ou Facebook. Valor ausente ou não reconhecido vira Não informado. “API” não identifica um canal. |
| `cidade` | Texto informado, sem extração automática nem geocodificação. Ausência vira Não informada. |
| `desfecho` | `confirmada`, `nao_confirmada`, `nao_fechada`, `nao_comercial` ou `nao_informado`. Ausência vira `nao_informado`. |
| `motivo_nao_fechamento` | Opcional, exibido na agregação das não fechadas. Ausência permanece Não informado. |
| `motivo_revisado` | Opcional, prevalece sobre a regra textual e aparece como Revisão informada. |
| `mensagens` | Lista ordenada, com até 1000 mensagens por registro. |
| `mensagens[].autor` | `cliente`, `atendente`, `agente` (equivalente a atendente), `bot`, `sistema` ou `nota`. Outros papéis invalidam o registro. |
| `mensagens[].texto` | Texto de até 10 mil caracteres. Pode estar vazio quando há anexo. |
| `mensagens[].anexo` | Booleano opcional. Não transcreve o conteúdo do anexo. |

A ordem das mensagens deve ser a ordem cronológica da conversa. O laboratório não tenta reconstruí-la por timestamps individuais. Uma adaptação de exportador deve distinguir notas internas de mensagens do cliente antes de gerar este JSON.

O arquivo pode conter até 10 mil registros; a interface limita a importação a 5 MB. Campos adicionais não participam dos indicadores. Não há adaptador de exportações brutas ou integração real com a API nesta edição.

## Classificação e revisão

As regras examinam somente as falas do cliente e adotam a primeira demanda explícita reconhecida. Dentro de uma mesma mensagem, a ordem das regras define a prioridade. Uma mensagem posterior não substitui automaticamente a demanda inicial.

Exemplo: “Preciso da segunda via do boleto” seguida de “Também estou sem internet” resulta em **Segunda via**, com indicação da mensagem que originou a regra. Uma pergunta do atendente sobre cancelamento não torna o contato um cancelamento.

Há tratamento de uma negação simples de cancelamento, mas as expressões não interpretam linguagem de forma geral. Ironia, citações, negações complexas e demandas fora do vocabulário podem exigir correção. A edição não atribui probabilidades de confiança.

Sem demanda textual reconhecida, o registro fica para revisão. Um anexo mantém a participação humana, mas não permite concluir o motivo pelo conteúdo. Um atendimento iniciado pelo atendente permanece na base mesmo sem fala do cliente.

Para corrigir o motivo, informe `motivo_revisado` no arquivo normalizado e importe-o novamente. A origem Revisão informada permite distinguir esse dado de uma sugestão textual.

## Indicadores comerciais

O texto não determina o resultado da venda. Os campos comerciais são informados no arquivo e não comprovam contrato ativo, instalação ou recebimento.

**Confirmação declarada = confirmadas ÷ registros comerciais informados**, sendo estes a soma de confirmadas, negociações sem confirmação e não fechadas. Não comerciais e não informados são excluídos do denominador. Um denominador zero resulta em taxa indisponível.

A cidade e o canal são metadados declarados. O laboratório não atribui canal com base em “API” nem cidade com base em telefone ou palavras de uma conversa.

## Recorte e qualidade

Os filtros de mês, canal e cidade operam sobre os registros analisáveis. A auditoria descreve o arquivo inteiro e permanece identificada como tal. A tabela mostra 20 registros por página; todos os registros do recorte participam das contagens.

O CSV separa linhas de **Arquivo inteiro** e **Recorte filtrado**. Ele não exporta mensagens ou IDs individuais e neutraliza textos que possam ser interpretados como fórmulas de planilha. Grupos com poucos registros ainda podem exigir cuidado em um uso real: agregação não é garantia de anonimização.

## Validação e evolução

Os testes exercitam as regras com dados artificiais e casos de fronteira. O painel não exige bibliotecas externas ou credenciais. Um uso operacional exigiria validar o adaptador de exportação, calibrar as regras com revisão humana, definir acesso e retenção e verificar os requisitos de proteção de dados.

Próximas evoluções possíveis: adaptação de formatos de exportação, revisão de motivos pela interface e rotina de atualização aprovada para um ambiente privado. Nada disso é tratado como integração já disponível nesta edição.
