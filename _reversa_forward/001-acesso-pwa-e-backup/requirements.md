# Requirements: Acesso, Aplicativo Web Progressivo, Infraestrutura Auto-Hospedada e Backup

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Pasta da extração reversa: `_reversa_sdd/`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Esta funcionalidade entrega a base operacional protegida do sistema Minha Farmácia para o responsável pela gestão doméstica da família. Ela garante entrada protegida por senha única configurada no servidor, experiência instalável como Aplicativo Web Progressivo (PWA) com alternância de tema claro e escuro, persistência durável em armazenamento local com verificação de saúde, configurações globais da residência e exportação portátil de cópias de segurança. Com isso, o sistema elimina o risco de acesso acidental na rede local e de perda do histórico em reinicializações, sem depender de serviços externos de nuvem.

## 2. Contexto a partir do legado

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/prd.md#4-escopo-in` | Define experiência responsiva instalável, tema claro/escuro, proteção por senha única, armazenamento local e exportação de cópia de segurança. | 🟡 |
| `_reversa_sdd/prd.md#5-não-objetivos-out` | Exclui contas individuais com Controle de Acesso Baseado em Papéis (RBAC), aplicativos nativos em lojas e sincronização automática em nuvem. | 🟡 |
| `_reversa_sdd/prd.md#6-restrições` | Exige isolamento em rede local, acesso externo restrito por Rede Privada Virtual (VPN), ausência de telemetria e enquadramento doméstico da Lei Geral de Proteção de Dados (LGPD). | 🟡 |
| `_reversa_sdd/personas.md#persona-1-gestor-familiar-self-hosted` | Descreve o gestor doméstico que alterna entre computador e celular e administra um servidor doméstico com variáveis de ambiente e volumes locais. | 🟡 |
| `_reversa_sdd/ideation.md#premissas-a-validar` | Sustenta a necessidade de operação resiliente e baixo atrito diário no celular para evitar abandono do sistema. | 🟡 |
| `_reversa_sdd/sdd/acesso-pwa-e-backup.md#6-requisitos-funcionais` | Especifica os requisitos funcionais RF-01 a RF-10, limites numéricos, cenários de borda e pendências abertas. | 🟡 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Gestor Familiar Self-Hosted | Inicializar o ambiente privado no servidor doméstico com segurança | O usuário define a senha única e o segredo de sessão no ambiente, confirma o estado saudável do serviço e realiza a primeira entrada. |
| Gestor Familiar Self-Hosted | Consultar a farmácia da família diariamente pelo celular ou computador | O usuário instala o Aplicativo Web Progressivo (PWA) na tela inicial, mantém sessão ativa por até 30 dias e alterna o tema visual conforme a iluminação do ambiente. |
| Gestor Familiar Self-Hosted | Preservar dados e calibrar parâmetros da residência | O usuário configura o Código de Endereçamento Postal (CEP) padrão, janelas de alerta de validade e tolerância de dosagem, e exporta cópia de segurança completa em arquivo local. |

## 4. Regras de negócio novas ou alteradas

1. **RN-01:** O sistema exige autenticação por senha única configurada no ambiente do servidor, sem contas individuais por morador e sem Controle de Acesso Baseado em Papéis (RBAC). 🟡
   - Origem no legado: `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais`
   - Tipo: nova
2. **RN-02:** O sistema bloqueia temporariamente novas tentativas de entrada após `5` senhas incorretas consecutivas do mesmo Endereço de Protocolo de Internet (IP) em uma janela de `15 minutos`, mantendo o bloqueio por `15 minutos` sem encerrar sessões válidas já abertas. 🟡
   - Origem no legado: `_reversa_sdd/sdd/acesso-pwa-e-backup.md#63-fluxos-alternativos`
   - Tipo: nova
3. **RN-03:** O sistema recusa iniciar em modo de produção quando a senha única de acesso ou o segredo de assinatura de sessão estiverem ausentes no ambiente do servidor. 🟡
   - Origem no legado: `_reversa_sdd/sdd/acesso-pwa-e-backup.md#11-edge-cases-e-tratamento-de-erros`
   - Tipo: nova
4. **RN-04:** O sistema impede que qualquer segredo configurado no servidor trafegue para o navegador e proíbe telemetria ou envio automático de dados para serviços externos de nuvem, atendendo ao uso estritamente doméstico previsto na Lei Geral de Proteção de Dados (LGPD). 🟡
   - Origem no legado: `_reversa_sdd/prd.md#6-restrições`
   - Tipo: nova
5. **RN-05:** O sistema mantém um único registro global de configurações da residência contendo o Código de Endereçamento Postal (CEP) padrão de `8 dígitos`, os limiares padrão de alerta de validade (`30`, `60` e `90 dias`) e a margem padrão de tolerância de dosagem (`±5%`). 🟡
   - Origem no legado: `_reversa_sdd/sdd/acesso-pwa-e-backup.md#9-modelo-de-dados`
   - Tipo: nova
6. **RN-06:** O sistema exporta cópia de segurança contendo `100%` dos registros ativos e históricos do banco em Notação de Objetos JavaScript (JSON) e em Valores Separados por Ponto e Vírgula (CSV) codificado em Formato de Transformação Unicode de 8 bits (UTF-8), compatível com planilhas no padrão brasileiro, além de disponibilizar download separado em arquivo compactado ZIP com `100%` dos anexos de receitas do volume local de arquivos. Na primeira versão, a interface oferece apenas exportação, com restauração operacional realizada diretamente pela substituição do arquivo de banco no volume local de dados. 🟡
   - Origem no legado: `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais`
   - Tipo: nova
7. **RN-07:** O sistema restringe o uso do token opcional de automação exclusivamente aos futuros pontos de entrada de ingestão de cotações via Transferência de Estado Representacional (REST), vedando acesso a páginas protegidas, receitas médicas, configurações ou exportação de cópia de segurança. 🟡
   - Origem no legado: `_reversa_sdd/sdd/acesso-pwa-e-backup.md#12-segurança-e-privacidade`
   - Tipo: nova

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|-----------|--------------------|-------------|
| RF-01 | O sistema deve exigir autenticação pela senha única definida no ambiente do servidor para liberar páginas protegidas e pontos de entrada da Interface de Programação de Aplicações (API), mantendo públicos somente a tela de entrada, a verificação de saúde e os arquivos estáticos públicos do Aplicativo Web Progressivo (PWA). | Must | Requisições sem sessão válida redirecionam páginas protegidas para a tela de entrada e retornam código de Protocolo de Transferência de Hipertexto (HTTP) `401` em rotas de API protegidas. | 🟡 |
| RF-02 | O sistema deve criar sessão autenticada usando biscoito de sessão (*cookie*) inacessível a códigos executados no navegador, restrito a origem compatível (`SameSite=Lax`), com atributo de transporte seguro (`Secure`) controlado pela variável de ambiente `COOKIE_SECURE` (padrão `false` para rede local e `true` sob HTTPS/proxy) e protegido por assinatura criptográfica com validade configurável (padrão de `30 dias`). | Must | Após autenticação válida, o cookie possui os atributos de proteção contra leitura por script e `SameSite=Lax`, reflete exatamente `COOKIE_SECURE` e mantém a sessão ativa após recarregar a página. | 🟡 |
| RF-03 | O sistema deve disponibilizar ação de encerramento de sessão que invalida o cookie atual no navegador e redireciona o usuário para a tela de entrada. | Must | Após encerrar a sessão, acessar a página inicial redireciona para a tela de entrada e chamadas protegidas da API retornam HTTP `401`. | 🟡 |
| RF-04 | O sistema deve disponibilizar manifesto de instalação válido, ícones em `192x192` e `512x512` pixels e trabalhador de serviço (*service worker*) que habilite instalação na tela inicial em celulares e computadores e apresente aviso de modo somente leitura quando sem rede. | Must | O navegador identifica o aplicativo como instalável sem erros de manifesto ou registro e exibe aviso visual de desconexão quando o servidor está inacessível. | 🟡 |
| RF-05 | O sistema deve permitir ao usuário alternar entre tema claro, tema escuro e acompanhamento da preferência do sistema operacional, persistindo a escolha localmente no dispositivo sem exibir o tema incorreto durante o carregamento inicial. | Must | Ao selecionar o tema escuro e recarregar a página, o contraste escuro é aplicado já na primeira pintura da tela. | 🟡 |
| RF-06 | O sistema deve persistir os dados estruturados em volume local dedicado de banco de dados relacional e os anexos de receitas em volume local separado de arquivos, executando migrações automáticas na inicialização do ambiente em contêiner sem perda entre reinicializações. | Must | Ao reiniciar ou recriar o ambiente preservando os volumes locais, `100%` dos registros e anexos permanecem íntegros e acessíveis. | 🟡 |
| RF-07 | O sistema deve permitir ao usuário exportar cópia de segurança integral do banco em JSON, exportação tabular por entidade em CSV (UTF-8, separador `;`) e download separado em arquivo compactado ZIP contendo os anexos de receitas armazenados no volume local de arquivos (sem fluxo de restauração na interface na primeira versão). | Must | Cada arquivo transferido contém cabeçalho de anexo para download e carimbo de data e hora no nome, entregando `100%` dos registros ou anexos (ou ZIP vazio válido / aviso explícito quando não houver anexos). | 🟡 |
| RF-08 | O sistema deve expor ponto de verificação de saúde retornando HTTP `200` com estado do banco de dados e versão da aplicação sem expor segredos ou dados clínicos, e HTTP `503` quando o armazenamento estiver indisponível. | Should | Com armazenamento acessível retorna estado conectado e versão; com armazenamento inacessível retorna HTTP `503`. | 🟡 |
| RF-09 | O sistema deve disponibilizar tela de configurações globais para editar e salvar o CEP padrão (`8 dígitos`), as janelas de alerta de validade (`30`, `60` e `90 dias`), a margem de tolerância de dosagem (`±5%`) e os atalhos de exportação de cópia de segurança (JSON, CSV e ZIP separado de anexos), exibindo guia inicial de `3 passos` na tela inicial quando nenhum item estiver cadastrado. | Should | Alterações salvas persistem no registro único global e passam a vigorar imediatamente nos módulos dependentes; banco vazio exibe o guia de `3 passos`. | 🟡 |
| RF-10 | O sistema deve aceitar um token opcional de automação configurado no ambiente para autenticar exclusivamente futuros pontos de entrada REST de ingestão de cotações. | Could | Quando o token está definido, o cabeçalho de autorização portador é aceito apenas em endpoints de ingestão; em rotas de receitas, configurações ou backup retorna HTTP `401`. | 🟡 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Desempenho | O sistema deve atingir tempo de resposta no Percentil 95 (P95) menor ou igual a `300 ms` em consultas locais e concluir a inicialização até resposta HTTP `200` no ponto de verificação de saúde em até `15 s`. | Fonte: `_reversa_sdd/sdd/acesso-pwa-e-backup.md#3-goals-objetivos` e `#7-requisitos-não-funcionais`. | 🟡 |
| Disponibilidade | O sistema deve reiniciar automaticamente após falhas de processo ou reinicialização do servidor doméstico. | Operação contínua em ambiente auto-hospedado conforme `_reversa_sdd/sdd/acesso-pwa-e-backup.md#7-requisitos-não-funcionais`. | 🟡 |
| Segurança | O sistema deve manter `0` segredos no código entregue ao navegador, comparar senhas em tempo constante, bloquear força bruta após `5` falhas em `15 minutos` e suportar atributo de cookie seguro para acessos sob Protocolo de Transferência de Hipertexto Seguro (HTTPS). | Prevenção de vazamento e acesso acidental na rede local conforme `_reversa_sdd/prd.md#6-restrições`. | 🟡 |
| Acessibilidade | O sistema deve manter razão de contraste mínima de `4,5:1` nos temas claro e escuro segundo as Diretrizes de Acessibilidade para Conteúdo Web (WCAG) 2.1 nível AA. | Garante legibilidade no uso doméstico diurno e noturno (`_reversa_sdd/sdd/acesso-pwa-e-backup.md#7-requisitos-não-funcionais`). | 🟡 |
| Responsividade | O sistema deve adaptar a navegação e o conteúdo para telas de `360 pixels` a `1440 pixels` de largura com altura mínima de `44 pixels` para elementos interativos em dispositivos móveis. | Uso alternado entre celular e computador (`_reversa_sdd/personas.md#persona-1-gestor-familiar-self-hosted`). | 🟡 |
| Observabilidade | O sistema deve emitir registros estruturados na saída do servidor para falhas de autenticação, erros de leitura ou gravação em disco e exportações de cópia de segurança, omitindo senhas e tokens. | Facilita diagnóstico operacional no servidor doméstico sem telemetria externa (`_reversa_sdd/sdd/acesso-pwa-e-backup.md#12-segurança-e-privacidade`). | 🟡 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Bloqueio de rota protegida sem autenticação (RF-01)
  Dado que o usuário não possui cookie de sessão válido
  Quando o usuário acessa a página inicial ou uma rota protegida da API
  Então o sistema redireciona a página para a tela de entrada
  E o sistema retorna HTTP 401 para a rota protegida da API
  E o ponto de verificação de saúde permanece acessível

Cenário: Recusa de inicialização sem variáveis obrigatórias (RN-03)
  Dado que a senha única ou o segredo de assinatura de sessão não está definido no ambiente de produção
  Quando o servidor tenta iniciar
  Então o sistema interrompe a inicialização com registro explícito indicando a variável ausente

Cenário: Autenticação válida com cookie protegido e COOKIE_SECURE configurável (RF-02)
  Dado que a senha única está configurada no ambiente
  Quando o usuário informa a senha correta na tela de entrada com COOKIE_SECURE=false (padrão)
  Então o sistema grava o cookie assinado criptograficamente com proteção contra leitura por script e SameSite=Lax sem o atributo Secure
  E quando COOKIE_SECURE=true o sistema emite o cookie incluindo o atributo Secure
  E a sessão permanece válida por 30 dias mesmo após recarregar o aplicativo

Cenário: Tentativas inválidas e bloqueio temporário contra força bruta (RF-01, RN-02)
  Dado que um mesmo IP não está bloqueado
  Quando o usuário envia 5 senhas incorretas consecutivas dentro de 15 minutos
  Então o sistema exibe mensagem genérica de credencial inválida sem dicas sobre a senha
  E o sistema passa a responder HTTP 429 para aquele IP durante os próximos 15 minutos sem encerrar sessões válidas existentes

Cenário: Cookie expirado ou adulterado (RF-02)
  Dado que o usuário apresenta um cookie expirado ou com assinatura inválida
  Quando o usuário requisita uma página ou rota protegida
  Então o sistema limpa o cookie inválido
  E o sistema retorna HTTP 401 em chamadas de API e redireciona páginas para a tela de entrada

Cenário: Encerramento de sessão (RF-03)
  Dado que o usuário está autenticado
  Quando o usuário aciona o encerramento de sessão
  Então o sistema invalida o cookie atual e redireciona para a tela de entrada
  E uma requisição subsequente à API protegida retorna HTTP 401

Cenário: Instalação como PWA e aviso de modo desconectado (RF-04)
  Dado que o usuário acessa o sistema pelo navegador em celular ou computador
  Quando o manifesto e o trabalhador de serviço são carregados
  Então o navegador reconhece o aplicativo como instalável com ícones 192x192 e 512x512 pixels
  E quando a conexão com o servidor cai o sistema mantém a casca da interface com aviso de modo somente leitura

Cenário: Alternância e persistência de tema visual (RF-05)
  Dado que o usuário está em qualquer tela autenticada
  Quando o usuário seleciona o tema escuro e recarrega o navegador
  Então o sistema aplica o tema escuro imediatamente na primeira renderização sem exibir fundo claro antes

Cenário: Persistência durável e migração automática em reinicialização (RF-06)
  Dado que existem registros e anexos salvos nos volumes locais de dados e arquivos
  Quando o ambiente em contêiner é reiniciado ou recriado preservando esses volumes
  Então o sistema aplica migrações pendentes sem erro
  E 100% dos registros e arquivos permanecem íntegros e acessíveis

Cenário: Exportação de cópia de segurança completa, tabular e ZIP de anexos (RF-07)
  Dado que o usuário autenticado possui registros ativos e históricos armazenados
  Quando o usuário solicita exportação em JSON, exportação tabular em CSV UTF-8 com separador ponto e vírgula e download separado em ZIP dos anexos de receitas
  Então o sistema retorna arquivos distintos para download com carimbo de data e hora no nome
  E os arquivos JSON e CSV contêm 100% dos registros sem perdas
  E o arquivo ZIP contém 100% dos anexos salvos no volume local (ou um ZIP vazio válido acompanhado de aviso quando não houver anexos)

Cenário: Falha de armazenamento ao exportar cópia de segurança (RF-06, RF-07)
  Dado que o volume local de dados está sem permissão de escrita ou indisponível
  Quando o usuário solicita exportação ou tenta gravar uma alteração
  Então o sistema retorna HTTP 503 com registro estruturado de erro
  E preserva íntegro o arquivo existente sem corromper cópias anteriores

Cenário: Verificação de saúde em operação normal e em falha (RF-08)
  Dado que o serviço está em execução
  Quando um monitor externo ou local consulta o ponto de verificação de saúde
  Então o sistema retorna HTTP 200 com estado conectado e versão sem expor segredos ou dados clínicos
  E quando o banco de dados está inacessível o sistema retorna HTTP 503

Cenário: Configurações globais e estado inicial vazio (RF-09)
  Dado que o usuário autenticado acessa o sistema pela primeira vez sem itens cadastrados
  Quando o usuário abre a página inicial
  Então o sistema exibe o guia compacto de 3 passos para configuração inicial
  E quando o usuário salva CEP padrão de 8 dígitos, janelas 30/60/90 dias e tolerância de ±5% em configurações os valores persistem imediatamente

Cenário: Escopo restrito do token opcional de automação (RF-10)
  Dado que o token opcional de automação está configurado no ambiente
  Quando uma requisição externa envia esse token no cabeçalho de autorização
  Então o sistema permite acesso apenas aos futuros pontos de entrada REST de ingestão de cotações
  E o sistema rejeita com HTTP 401 o uso desse token em rotas de receitas, configurações ou exportação de cópia de segurança
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 | Must | Impede acesso acidental a dados clínicos e financeiros na rede local. |
| RF-02 | Must | Sustenta usabilidade contínua no celular e computador com sessão segura. |
| RF-03 | Must | Permite revogar acesso imediatamente ao usar dispositivo compartilhado. |
| RF-04 | Must | Viabiliza uso móvel instalável e aviso claro quando fora da rede privada. |
| RF-05 | Must | Atende ao requisito explícito de alternância entre tema claro e escuro. |
| RF-06 | Must | Garante persistência durável sem perda de dados entre atualizações do ambiente. |
| RF-07 | Must | Mitiga risco de perda definitiva de histórico e atende ao requisito de portabilidade. |
| RF-08 | Should | Facilita monitoramento automático e verificação de reinício no servidor doméstico. |
| RF-09 | Should | Centraliza parâmetros globais usados pelos módulos de estoque, comparação e simulação. |
| RF-10 | Could | Prepara integração futura de ingestão automática sem bloquear a primeira entrega manual. |
| RNF-01 | Must | Mantém experiência responsiva no uso cotidiano em rede local. |
| RNF-02 | Must | Evita indisponibilidade silenciosa após reinicialização do servidor doméstico. |
| RNF-03 | Must | Protege credenciais, dados familiares e sessão contra ataques básicos. |
| RNF-04 | Should | Assegura legibilidade confortável nos dois temas em qualquer horário. |
| RNF-05 | Must | Essencial para alternância fluida entre desktop e uso móvel com uma mão. |
| RNF-06 | Should | Apoia diagnóstico rápido de falhas sem depender de telemetria em nuvem. |

## 9. Esclarecimentos

### Sessão 2026-12-22

- **Q:** O que a exportação de backup deve incluir na V1 (apenas banco ou também os anexos de receitas)?
  **R:** Exportar JSON + CSV do banco e oferecer download separado em ZIP para os anexos de receitas no volume local de arquivos.
- **Q:** Como o atributo `Secure` do cookie de sessão deve se comportar no servidor doméstico?
  **R:** Configurável via variável de ambiente `COOKIE_SECURE` (padrão `false` para acesso direto no IP local e `true` quando operado sob HTTPS/proxy).
- **Q:** Além da exportação, a V1 deste módulo deve incluir restauração de backup JSON pela interface?
  **R:** Não; na V1 fazer apenas exportação pela interface web, com restauração realizada diretamente via cópia do arquivo de banco no volume local de dados.

## 10. Lacunas

Nenhuma lacuna em aberto após a sessão de esclarecimentos de 2026-12-22.

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-requirements` | reversa |
| 2026-12-22 | Sessão de esclarecimentos via `/reversa-clarify`: definido backup JSON/CSV + ZIP separado de anexos (somente exportação na V1) e `COOKIE_SECURE` configurável (padrão `false`) | reversa |
