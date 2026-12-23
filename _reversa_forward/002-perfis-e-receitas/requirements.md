# Requirements: Perfis Familiares, Catálogo de Itens e Receitas Médicas

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Pasta da extração reversa: `_reversa_sdd/`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Esta funcionalidade entrega a segmentação familiar por perfis, o catálogo unificado de medicamentos, vitaminas e suplementos e o repositório local de receitas médicas para o responsável pela gestão doméstica. Ela permite organizar itens pelos perfis da casa, vincular medicamentos genéricos e similares ao respectivo medicamento referência, registrar o endereço direto da bula oficial na Agência Nacional de Vigilância Sanitária (Anvisa) e anexar receitas em formato portátil de documento ou imagem com abertura em até `2` toques no Aplicativo Web Progressivo (PWA). Com isso, o usuário elimina a busca dispersa em galerias e mensagens durante consultas médicas ou no balcão da farmácia.

## 2. Contexto a partir do legado

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/prd.md#4-escopo-in` | Define perfis familiares (`Eu`, `Esposa`, `Filho`, `Pet`, `Uso Geral`), cadastro de itens, anexo local de receitas e link direto da bula na Anvisa. | 🟡 |
| `_reversa_sdd/prd.md#5-não-objetivos-out` | Exclui contas de login separadas por perfil, Controle de Acesso Baseado em Papéis (RBAC), prescrição clínica e raspagem automática de bulas. | 🟡 |
| `_reversa_sdd/personas.md#persona-1-gestor-familiar-self-hosted` | Define a necessidade de consultar receitas médicas e bulas na Anvisa pelo celular em consultas ou na farmácia. | 🟡 |
| `_reversa_sdd/addenda/001-acesso-pwa-e-backup.md#resumo-da-entrega` | Confirma que a base de autenticação por sessão única, armazenamento local e registro extensível de cópia de segurança já está ativa. | 🟡 |
| `_reversa_sdd/sdd/perfis-e-receitas.md#6-requisitos-funcionais` | Especifica os requisitos RF-01 a RF-09, validação de anexos, arquivamento lógico e pendências em aberto. | 🟡 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Gestor Familiar Self-Hosted | Organizar tratamentos e suplementos por morador e animal de estimação | O usuário cadastra medicamentos e vitaminas segmentados entre `Eu`, `Esposa`, `Filho`, `Pet` e `Uso Geral`, vinculando genéricos ao referência. |
| Gestor Familiar Self-Hosted | Consultar receita e bula durante atendimento médico ou na farmácia | O usuário abre o PWA no celular, filtra pelo perfil desejado e visualiza a receita anexada ou abre a bula oficial na Anvisa em até `2` toques. |
| Gestor Familiar Self-Hosted | Preservar histórico financeiro e de estoque ao descontinuar um item | O usuário arquiva um medicamento antigo sem apagar registros históricos de lotes ou cotações vinculados a ele. |

## 4. Regras de negócio novas ou alteradas

1. **RN-01:** O sistema cria automaticamente os `5` perfis familiares padrão (`Eu`, `Esposa`, `Filho`, `Pet` e `Uso Geral`), permite renomear e adicionar novos perfis, e bloqueia a exclusão de qualquer perfil que possua itens ou receitas vinculados. 🟡
   - Origem no legado: `_reversa_sdd/sdd/perfis-e-receitas.md#61-requisitos-principais`
   - Tipo: nova
2. **RN-02:** Os perfis familiares segmentam exclusivamente itens, posologias e receitas, sem criar contas individuais de entrada ou Controle de Acesso Baseado em Papéis (RBAC). 🟡
   - Origem no legado: `_reversa_sdd/prd.md#5-não-objetivos-out`
   - Tipo: nova
3. **RN-03:** Um medicamento com subtipo `GENERICO` ou `SIMILAR` pode ser vinculado a um medicamento `REFERENCIA` cadastrado no catálogo para viabilizar futuras comparações financeiras de preço por dose. 🟡
   - Origem no legado: `_reversa_sdd/sdd/perfis-e-receitas.md#61-requisitos-principais`
   - Tipo: nova
4. **RN-04:** Itens nunca são removidos fisicamente quando possuem histórico associado; a descontinuação ocorre exclusivamente por arquivamento lógico, preservando integridade referencial e cópia de segurança. 🟡
   - Origem no legado: `_reversa_sdd/sdd/perfis-e-receitas.md#11-edge-cases-e-tratamento-de-erros`
   - Tipo: nova
5. **RN-05:** Todo anexo de receita médica é validado por assinatura binária real do arquivo e gravado fora da pasta pública com nome baseado em Identificador Único Universal (UUID), servindo o arquivo somente mediante sessão autenticada e prevenção contra travessia de diretórios. 🟡
   - Origem no legado: `_reversa_sdd/sdd/perfis-e-receitas.md#61-requisitos-principais`
   - Tipo: nova
6. **RN-06:** Uma mesma receita médica pode ser associada a `1` ou mais itens do catálogo sem duplicar o arquivo armazenado em disco. 🟡
   - Origem no legado: `_reversa_sdd/sdd/perfis-e-receitas.md#63-fluxos-alternativos`
   - Tipo: nova
7. **RN-07:** Toda tela de cadastro e visualização de medicamentos e receitas exibe aviso discreto de que o sistema não substitui orientação médica, farmacêutica ou veterinária (quando aplicável ao perfil `Pet`). 🟡
   - Origem no legado: `_reversa_sdd/sdd/perfis-e-receitas.md#61-requisitos-principais`
   - Tipo: nova

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|-----------|--------------------|-------------|
| RF-01 | O sistema deve criar na inicialização os `5` perfis padrão (`Eu`, `Esposa`, `Filho`, `Pet` e `Uso Geral`) com modelo único compartilhado (sem campos estruturados extras para o perfil `Pet`, usando o campo de notas livres para observações adicionais), permitindo listar, criar e renomear perfis e impedindo exclusão de perfil com itens ou receitas vinculados. | Must | Em banco recém-inicializado existem os `5` perfis; tentar excluir perfil com item vinculado retorna código de Protocolo de Transferência de Hipertexto (HTTP) `409` com orientação de reatribuição. | 🟡 |
| RF-02 | O sistema deve permitir ao usuário cadastrar, editar, filtrar e arquivar itens classificando categoria (`MEDICAMENTO`, `VITAMINA`, `SUPLEMENTO`), subtipo farmacêutico (`REFERENCIA`, `GENERICO`, `SIMILAR`, `NAO_APLICAVEL`), perfil familiar, princípio ativo, fabricante, concentração numérica, unidade de dosagem, estoque mínimo e indicação de comprimido divisível. | Must | Formulário rejeita campos obrigatórios ausentes com HTTP `400`, persiste os dados e permite filtro combinado por perfil, categoria e status ativo ou arquivado. | 🟡 |
| RF-03 | O sistema deve permitir ao usuário vincular um item `GENERICO` ou `SIMILAR` a um item `REFERENCIA` e exibir na página de detalhe do item o referência vinculado e os equivalentes irmãos. | Must | Ao vincular um genérico ao seu referência, a tela de detalhe exibe ambos os vínculos e impede autorreferência circular com HTTP `400`. | 🟡 |
| RF-04 | O sistema deve permitir armazenar opcionalmente o Localizador Uniforme de Recursos (URL) da bula oficial na Anvisa aceitando somente protocolo Protocolo de Transferência de Hipertexto Seguro (HTTPS) e oferecendo atalho de busca direta pré-preenchida no Bulário Eletrônico da Anvisa pelo nome ou princípio ativo quando o campo estiver vazio. | Must | URL com protocolo não seguro ou executável é rejeitada com HTTP `400`; URL válida abre em nova aba com proteção de origem; quando vazia, o atalho abre o bulário oficial pré-preenchido. | 🟡 |
| RF-05 | O sistema deve permitir ao usuário enviar anexos de receitas médicas nos formatos Documento Portátil (PDF), JPEG, PNG e WebP com tamanho máximo de `15 megabytes` por arquivo, preservando o arquivo original sem compressão automática e validando o tipo de mídia (MIME) e a assinatura binária real antes de gravar no volume local com nome UUID. | Must | Arquivo acima de `15 megabytes` ou com conteúdo incompatível com a extensão declarada é rejeitado com HTTP `400` ou `413` sem gravar arquivo residual em disco; arquivo válido é preservado integralmente. | 🟡 |
| RF-06 | O sistema deve disponibilizar os anexos de receitas exclusivamente por ponto de entrada autenticado da Interface de Programação de Aplicações (API), enviando o tipo de conteúdo correto e cabeçalho contra inferência indevida de tipo. | Must | Requisição sem sessão válida retorna HTTP `401`; requisição autenticada entrega o arquivo para visualização direta e retorna HTTP `404` quando o arquivo estiver ausente no disco. | 🟡 |
| RF-07 | O sistema deve permitir registrar metadados da receita médica (título, nome do prescritor, data de emissão, validade opcional, indicador de controle especial e itens vinculados) destacando visualmente receitas vencidas ou a `15 dias` ou menos do vencimento. | Should | Lista de receitas exibe indicador visual de vencida ou próxima do vencimento e ordena receitas ativas mais recentes primeiro. | 🟡 |
| RF-08 | O sistema deve oferecer visualização otimizada para dispositivos móveis (`360 pixels` ou mais) permitindo abrir o anexo da receita em tela cheia e o link da bula na Anvisa em até `2` toques a partir da lista filtrada de itens ou receitas. | Must | Em tela de `360 pixels`, o usuário alcança a visualização da receita ou a abertura da bula em até `2` toques a partir da lista filtrada. | 🟡 |
| RF-09 | O sistema deve exibir aviso discreto de isenção clínica informando que perfis e classificações não substituem orientação médica, farmacêutica ou veterinária. | Should | Aviso visível nas telas de cadastro e detalhe de itens e receitas, tanto no tema claro quanto no tema escuro. | 🟡 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Desempenho | O sistema deve responder listagens de até `500` itens e `200` receitas no Percentil 95 (P95) menor ou igual a `250 ms` e transmitir anexos em fluxo contínuo sem carregar todo o arquivo na memória. | Uso cotidiano no celular via VPN conforme `_reversa_sdd/sdd/perfis-e-receitas.md#7-requisitos-não-funcionais`. | 🟡 |
| Segurança | O sistema deve impedir `100%` de tentativas de travessia de diretórios e execução de arquivos enviados, validando assinatura binária e isolando o diretório de anexos fora da raiz pública. | Proteção de documentos médicos sensíveis (`_reversa_sdd/prd.md#6-restrições`). | 🟡 |
| Acessibilidade | O sistema deve manter alvos de toque com altura mínima de `44 pixels` e rótulos acessíveis em todos os botões de ação de receitas, perfis e bulas. | Conformidade móvel definida em `_reversa_sdd/sdd/perfis-e-receitas.md#7-requisitos-não-funcionais`. | 🟡 |
| Confiabilidade | O sistema deve integrar as novas entidades (`profiles`, `items`, `prescriptions`, `prescription_items`) ao registro de exportação de cópia de segurança (JSON e CSV) e garantir que nenhum arquivo parcial permaneça em disco em falhas de envio. | Continuidade direta da Feature `001-acesso-pwa-e-backup` (`_reversa_sdd/addenda/001-acesso-pwa-e-backup.md`). | 🟡 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Inicialização dos perfis padrão e bloqueio de exclusão com vínculo (RF-01, RN-01, RN-02)
  Dado que o banco de dados foi inicializado com a semente padrão
  Quando o usuário autenticado acessa a gestão de perfis
  Então o sistema lista os 5 perfis Eu, Esposa, Filho, Pet e Uso Geral
  E o usuário pode renomear ou adicionar um novo perfil sem criar conta de login
  E quando tenta excluir um perfil que possui um item vinculado o sistema recusa com HTTP 409

Cenário: Cadastro completo, filtro e arquivamento lógico de item (RF-02, RN-04)
  Dado que o usuário autenticado está na tela de catálogo de itens
  Quando o usuário cadastra um medicamento informando perfil Filho, categoria MEDICAMENTO, subtipo GENERICO, princípio ativo, concentração e estoque mínimo
  Então o sistema persiste o item e o exibe nos filtros por perfil e categoria
  E quando o usuário arquiva esse item o registro deixa de aparecer na lista ativa padrão mas permanece preservado para histórico

Cenário: Vínculo entre medicamento genérico/similar e medicamento referência (RF-03, RN-03)
  Dado que existe um medicamento referência cadastrado no catálogo
  Quando o usuário vincula um item genérico ou similar a esse referência
  Então a página de detalhe exibe o vínculo bidirecional entre o referência e seus equivalentes
  E quando o usuário tenta vincular um item a si mesmo o sistema rejeita com HTTP 400

Cenário: Validação estrita do link da bula na Anvisa (RF-04)
  Dado que o usuário edita um medicamento no catálogo
  Quando o usuário informa uma URL HTTPS válida da Anvisa
  Então o sistema salva o endereço e exibe o atalho direto em nova aba
  E quando o usuário informa uma URL com protocolo não seguro ou javascript o sistema rejeita com HTTP 400
  E quando o campo está vazio o sistema oferece atalho de busca no bulário oficial pelo nome ou princípio ativo

Cenário: Envio seguro de receita médica em PDF ou imagem e vínculo múltiplo (RF-05, RN-05, RN-06)
  Dado que o usuário autenticado envia uma receita válida em PDF, JPEG, PNG ou WebP de até 15 megabytes vinculada a 2 itens do catálogo
  Quando o servidor valida o tipo MIME e a assinatura binária real
  Então o sistema grava um único arquivo com nome UUID fora da pasta pública e associa a receita aos 2 itens
  E quando o usuário envia arquivo acima de 15 megabytes ou arquivo executável renomeado para PDF o sistema rejeita com HTTP 400 ou 413 sem gravar em disco

Cenário: Entrega autenticada e proteção contra arquivo ausente no disco (RF-06)
  Dado que existe uma receita registrada no sistema
  Quando um cliente sem sessão válida requisita o arquivo da receita
  Então o sistema retorna HTTP 401
  E quando o usuário autenticado solicita o arquivo existente o sistema entrega com Content-Type correto e cabeçalho X-Content-Type-Options nosniff
  E quando o arquivo físico foi removido do volume local o sistema retorna HTTP 404 com orientação para reenvio

Cenário: Metadados e alertas de validade da receita médica (RF-07)
  Dado que o usuário cadastra receitas com data de validade e indicador de controle especial
  Quando a receita está vencida ou a 15 dias ou menos do vencimento
  Então a listagem exibe destaque visual de atenção e ordena as receitas ativas mais recentes primeiro

Cenário: Acesso rápido em dispositivo móvel e aviso de isenção clínica (RF-08, RF-09, RN-07)
  Dado que o usuário acessa o PWA em tela de 360 pixels de largura
  Quando o usuário filtra os itens pelo perfil desejado
  Então o usuário abre a receita em tela cheia ou a bula na Anvisa em até 2 toques
  E o aviso discreto de que o sistema não substitui orientação médica, farmacêutica ou veterinária permanece visível
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 | Must | Estrutura básica de segmentação familiar exigida por todos os módulos seguintes. |
| RF-02 | Must | Catálogo central consumido por estoque, histórico de preços, comparador e IA. |
| RF-03 | Must | Base indispensável para comparar genéricos/similares contra o referência. |
| RF-04 | Must | Entrega acesso direto à bula oficial sem depender de raspagem externa. |
| RF-05 | Must | Garante armazenamento local seguro de documentos médicos sensíveis. |
| RF-06 | Must | Protege anexos médicos contra acesso não autenticado ou execução indevida. |
| RF-07 | Should | Melhora controle de receitas com retenção ou prazo curto de validade. |
| RF-08 | Must | Atende ao uso principal em celular durante consultas e na farmácia. |
| RF-09 | Should | Mitiga risco de interpretação clínica indevida pelo usuário final. |
| RNF-01 | Must | Evita lentidão ao navegar catálogo e abrir PDFs pelo celular via VPN. |
| RNF-02 | Must | Protege documentos pessoais e integridade do servidor doméstico. |
| RNF-03 | Should | Garante ergonomia móvel com alvos de toque confortáveis. |
| RNF-04 | Must | Mantém a promessa de portabilidade de backup da Feature 001. |

## 9. Esclarecimentos

### Sessão 2026-12-22

- **Q:** Deseja campos extras estruturados para o perfil `Pet` ou manter o modelo único de perfil?
  **R:** Manter cadastro padrão igual aos demais perfis (nome do perfil `Pet` + observações livres no campo notas).
- **Q:** Como tratar fotos enviadas pelo celular no upload de receitas?
  **R:** Manter o arquivo original sem perda de qualidade (até `15 megabytes`) para preservar legibilidade das receitas médicas.
- **Q:** Quando o medicamento ainda não tiver a URL direta da bula cadastrada, como o atalho de busca na Anvisa deve se comportar?
  **R:** Abrir busca direta no Bulário Eletrônico da Anvisa pré-preenchida com o nome/princípio ativo do medicamento.

## 10. Lacunas

Nenhuma lacuna em aberto após a sessão de esclarecimentos de 2026-12-22.

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-requirements` | reversa |
| 2026-12-22 | Sessão de esclarecimentos via `/reversa-clarify`: perfil `Pet` com modelo padrão, upload sem compressão até `15 megabytes` e busca pré-preenchida no Bulário da Anvisa | reversa |
