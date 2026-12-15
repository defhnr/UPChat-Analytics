<h1 align="center">UPChat Analytics</h1>
<p align="center"><strong>Da conversa ao indicador.</strong><br>Um laboratório de análise de atendimentos, canais e resultados comerciais.</p>
<p align="center"><a href="https://defhnr.github.io/UPChat-Analytics/"><strong>Abrir demonstração</strong></a> · <a href="docs/CASE_STUDY.md">Estudo de caso e regras</a> · <a href="https://github.com/defhnr">Portfólio de Carlos Henrique</a></p>

![Capa do UPChat Analytics: conversas e gráficos](docs/cover.svg)

[![Verificações](https://github.com/defhnr/UPChat-Analytics/actions/workflows/checks.yml/badge.svg)](https://github.com/defhnr/UPChat-Analytics/actions/workflows/checks.yml)

Um atendimento pode começar no bot, continuar com uma pessoa e terminar sem confirmação de venda. Contar todas as conversas como atendimentos humanos ou todas as intenções de contratação como vendas muda a leitura da operação.

Este projeto organiza essa análise com **regras explícitas, filtros e um resumo que pode ser conferido**. A edição pública usa somente dados inventados e não exige conta, chave de API ou acesso ao UPChat.

## Explorar no navegador

**[Abrir o painel de demonstração](https://defhnr.github.io/UPChat-Analytics/)** — sem instalação, com amostra fictícia e processamento local dos arquivos importados.

## Explorar localmente

Com Python 3 disponível, execute na pasta do projeto:

```bash
git clone https://github.com/defhnr/UPChat-Analytics.git
cd UPChat-Analytics
python -m http.server 8080 --bind 127.0.0.1
```

Abra **http://127.0.0.1:8080**. No Windows, se necessário, use `py` no lugar de `python`. O servidor serve apenas os arquivos da demonstração. Não abra o HTML diretamente por `file://`, pois ele utiliza módulos JavaScript.

Não há dependências JavaScript para instalar. **Node 22+ é necessário apenas para os testes.**

## O que o painel apresenta

| Recurso | O que você pode verificar |
|---|---|
| **Filtros combinados** | Mês de início, canal e cidade informada. |
| **Motivos de contato** | Primeira demanda explícita do cliente, com indicação da regra ou da necessidade de revisão. |
| **Participação humana** | Cliente e atendente, cliente sem resposta humana e atendente sem retorno do cliente. |
| **Resultados comerciais** | Vendas confirmadas, negociações sem confirmação e não fechadas, conforme o arquivo. |
| **Qualidade dos dados** | Duplicatas, IDs conflitantes, registros inválidos, conversas só com bot e registros sem humano identificado. |
| **Exportação CSV** | Contagens agregadas do recorte, com a auditoria do arquivo identificada separadamente. |
| **Importação local** | JSON normalizado, processado no navegador, com limite de 5 MB nesta edição. |

## Experimentos sugeridos

1. **Confira a base:** a amostra tem 82 registros recebidos e 64 atendimentos analisáveis. A auditoria mostra o destino dos outros registros.
2. **Combine os filtros:** escolha um mês, um canal e uma cidade. Os gráficos e a tabela acompanham o recorte; a auditoria continua descrevendo o arquivo inteiro.
3. **Observe os casos sem resposta:** cliente sozinho e atendente sozinho continuam na análise.
4. **Confira a confirmação comercial:** a amostra declara 8 vendas confirmadas em 20 registros comerciais, resultando em 40%. São valores fictícios.
5. **Explore os limites:** selecione setembro/2026, WhatsApp e Cidade Aurora, um recorte sem registros comerciais. A taxa aparece indisponível quando não há denominador.
6. **Importe o exemplo:** baixe o JSON fictício pelo painel e importe o mesmo arquivo. O formato está descrito no [estudo de caso](docs/CASE_STUDY.md).

## Regras que sustentam os números

- Conversas somente com bot ficam fora dos atendimentos humanos.
- Uma mensagem ou anexo de cliente ou atendente já caracteriza participação humana. Notas internas e eventos de sistema não contam como fala do cliente.
- Cópias equivalentes com o mesmo ID entram uma vez. Versões divergentes do mesmo ID são retiradas da análise até revisão.
- O motivo é uma sugestão por regras textuais. Sem evidência suficiente, o caso fica identificado para revisão.
- Uma intenção de contratar não confirma venda. O resultado comercial precisa estar informado no arquivo.
- Uma origem genérica “API” permanece **Não informado**. A cidade também não é inferida.

A taxa de confirmação usa **confirmadas ÷ (confirmadas + sem confirmação + não fechadas)**. Casos não comerciais ou sem informação comercial ficam fora desse denominador.

## Organização

| Caminho | Conteúdo |
|---|---|
| `index.html` e `styles.css` | Painel responsivo e apresentação dos indicadores. |
| `src/analise.mjs` | Validação, deduplicação, classificação, filtros e agregação. |
| `src/app.mjs` | Interface, importação local e exportação do resumo. |
| `data/demo.mjs` | Amostra inteiramente fictícia, com casos comuns e inconsistências intencionais. |
| `tests/` | Testes das regras e dos cálculos. |
| `docs/CASE_STUDY.md` | Contexto, decisões, contrato dos dados e limites. |

## Verificações

Com Node 22+:

```bash
npm run check
npm test
```

A suíte contém **17 testes** cobrindo participação humana, anexos, primeira demanda, revisão informada, deduplicação, conflitos, datas e fuso, origem desconhecida, denominadores, filtros e exportação. Não consulta serviços externos.

## Contexto e limites

Projeto de portfólio de **Carlos Henrique**, inspirado em rotinas de análise de atendimentos. O trabalho de origem envolve planilhas, scripts de classificação e um coletor em Google Apps Script. Esta edição reimplementa as regras de análise em JavaScript, com apoio de ferramentas de IA, para permitir avaliação técnica independente.

O conector operacional, endereços internos, identificadores de planilhas, credenciais e conversas reais não acompanham o repositório. Esta edição não sincroniza uma API, não envia mensagens e não altera atendimentos.

A classificação textual é uma heurística, não uma avaliação automática de desempenho. Ela pode errar; anexos não são transcritos, e um motivo revisado deve ser informado explicitamente. Os gráficos não demonstram resultados comerciais reais nem ganhos medidos de produtividade.

Os arquivos importados são processados nesta aba, sem envio para um serviço de análise e sem persistência em armazenamento do navegador. O CSV contém agregados, não mensagens. O projeto não oferece autenticação, armazenamento corporativo ou anonimização completa de arquivos reais.

Código desta edição pública sob a [licença MIT](LICENSE).

<details><summary><strong>English overview</strong></summary>

A browser-based support analytics lab with rule-based contact classification, human-participation checks, duplicate auditing, commercial-status reporting and combined filters. It uses synthetic data, has no external dependencies, and processes normalized JSON locally. The public edition includes automated tests and does not connect to the operational UPChat API.

</details>
