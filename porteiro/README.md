# PORTEIRO V4 — Guardião do Foco

Extensão local para Google Chrome (Manifest V3). Bloqueia distrações antes da navegação por meio de `declarativeNetRequest`, usando categorias e ajustes individuais. **Não usa IA, servidor, API ou assinatura.**

## Novidades da V4.4

- **Pergunta rápida para sites de trabalho.** Sites da lista "Sites de trabalho" (começa com o Reddit) abrem com uma pergunta só: "Você tá indo trabalhar ou tá indo perder tempo?". *Perder tempo* fecha a porta na hora. *Trabalhar* mostra o Porteiro desconfiado, pergunta quantos minutos você precisa (5 a 60) e lembra: "você não tá mentindo pra mim, tá mentindo pra você". Quando o tempo acaba, a porta fecha sozinha.
- Esses sites ficam sempre atrás da porta, mesmo com o interruptor desligado. Tirar um site da lista, se ele estiver liberado, conta como liberação e pede motivo.
- O limite diário de liberações vale também para a pergunta rápida.
- Quando o tempo acaba, a porta fica fechada por mais 15 minutos antes de poder perguntar de novo.

## Novidades da V4.3

- **Liberar de vez pede motivo.** Desligar uma categoria ou um site, remover um site ou criar uma exceção só é salvo com uma justificativa escrita (ex.: "Liberei o LinkedIn para responder às mensagens dos recrutadores"). Sem motivo válido, nada muda. A regra é conferida também no service worker, não só na tela.
- **Registro de liberações.** Tela nova, aberta pelo popup ou pelas configurações: data, site, tipo (de vez ou 5/10/15 min), motivo e entrega. Guarda as últimas 1.000 e não é apagado pelo "Apagar histórico".
- **Exportar JSON** do registro, para usar em relatórios ou planilhas.
- Testes: `node --test tests/rules.test.mjs tests/background.test.mjs` na raiz do repositório.

## Novidades da V4

- Mascote original do Porteiro nas telas e nos ícones.
- 257 entradas pré-cadastradas em **9 categorias**: Redes sociais, Notícias e portais, Vídeos e streaming, Memes e entretenimento, Jogos e comunidades, Compras e vitrines, Esportes e resultados, Apostas e cassino, Meus sites.
- Lista de notícias ampliada: inclui UOL, Globo.com, G1, Folha, Estadão e diversos jornais nacionais/regionais/internacionais.
- **Adicionar domínios dentro de qualquer categoria:** nome (opcional) + domínio, no formulário ao fim de cada categoria. Até 500 sites adicionados.
- Cada site — inclusive os adicionados — pode ser ligado/desligado individualmente, além do controle da categoria.
- Quando um domínio principal está bloqueado (exemplo: `globo.com`), uma exceção mais específica (ex.: `g1.globo.com`) pode continuar liberada.
- Justificativa local, tempo de reflexão, máximo diário de liberações e prazo de 5, 10 ou 15 minutos por aba.
- Migração de listas `customDomains` armazenadas na V3 para `customSites` com categoria "Meus sites" (quando o ID da extensão é preservado).

## Instalar no Chrome (nova instalação)

1. Extraia o arquivo ZIP. **Não tente instalar o ZIP diretamente.**
2. Abra `chrome://extensions`.
3. Ative **Modo do desenvolvedor** no topo.
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta **`porteiro`** dentro da extração — a que contém `manifest.json`.
6. Abra as opções do Porteiro e clique em **Salvar alterações** quando fizer ajustes.
7. Teste uma das URLs inicialmente bloqueadas, como `https://www.uol.com.br/` ou `https://www.reddit.com/`.

> Mantenha apenas uma versão ativa: desative a V3 antes de usar a V4 para evitar conflitos.

## Atualizar a V3 preservando configurações

Se você instalou a V3 como extensão descompactada e deseja manter o mesmo identificador:

1. Faça backup da pasta `porteiro` **que a V3 já usa**.
2. Com o Chrome fechado ou com a extensão desativada, substitua **os arquivos dentro daquela mesma pasta** pelos arquivos da V4 (incluindo `assets`, `icons` e `manifest.json`).
3. Em `chrome://extensions`, clique no botão **Recarregar** da extensão.
4. Abra as opções e confira as regras; depois salve para consolidar o novo formato.

Ao carregar a V4 de **outra pasta**, o Chrome poderá criar uma extensão separada com outro ID; os dados locais da V3 então **não são transferidos automaticamente**.

## Como adicionar um site a Notícias

1. Abra **Configurar bloqueios**.
2. Encontre **Notícias e portais**.
3. Role até **+ Adicionar site**.
4. Digite, por exemplo, `Jornal X` no nome e `jornal-exemplo.com.br` no domínio.
5. Clique em **+ Adicionar site** e depois em **Salvar alterações** no topo.

O site herda a condição atual da categoria. Se a categoria estiver desativada, ligue o interruptor individual do novo site ou ative a categoria.

Domínios como `globo.com` incluem subdomínios por padrão. É possível criar exceções mais específicas por site. Para URLs digitadas na adição manual, o programa utiliza o **domínio inteiro** (não apenas o caminho da página).

## Arquitetura

- `manifest.json`: permissões e versão.
- `shared.js`: catálogo, normalização, comparação de URLs e configuração.
- `background.js`: service worker, regras DNR, expiração, migração e armazenamento.
- `options.html` + `options.js`: gerenciamento de categorias e sites por categoria.
- `blocked.html` + `blocked.js`: barreira de justificativa e pausa temporária.
- `popup.html` + `popup.js`: status e acesso às configurações.
- `releases.html` + `releases.js`: registro de liberações e exportação em JSON.
- `assets/`: mascote e retrato otimizados.

As configurações e o histórico ficam em `chrome.storage.local`, e as autorizações temporárias em `chrome.storage.session`. Nenhuma requisição a provedores externos é realizada pelo código da extensão. As permissões de acesso a URLs são necessárias para interceptar e verificar páginas configuradas.

## Limitações e status

Esta é uma **versão beta de uso pessoal**, não uma versão auditada para comercialização. Foram executados testes de lógica e integração com APIs simuladas, além de testes de interface renderizada. **Não foi possível testar a instalação e a navegação com a extensão ativa em um Chrome real no ambiente atual**, pois a política de teste impede carregar extensões.

O usuário pode desativar, desinstalar ou contornar extensões. Não há garantia de bloqueio inviolável. O formulário não avalia a verdade de motivos (não usa IA). Regras que envolvem domínios-pai podem bloquear vários subdomínios. Sites e endereços da lista podem mudar com o tempo e devem ser revisados antes da publicação pública.

## Privacidade

As configurações e justificativas ficam no navegador. A V4 não possui conta, cobrança, telemetria nem comunicação com serviços de IA. O navegador segue realizando seus acessos normais aos sites liberados. Os dados locais podem ser apagados nas configurações da extensão ou ao removê-la.
