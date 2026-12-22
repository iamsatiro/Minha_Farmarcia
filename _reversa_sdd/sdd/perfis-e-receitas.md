# Spec: Perfis Familiares, Catálogo de Itens e Receitas Médicas

> Selo 🟡 PLANEJADO em todos os itens. Fonte primária: `../prd.md`.

**Versão:** 1.0
**Status:** Rascunho
**Autor:** reversa-spec-sdd
**Data:** 2026-12-22
**Reviewers:** Ítalo

---

## 1. Resumo

🟡 Este componente gerencia a segmentação familiar multi-perfil (`Eu`, `Esposa`, `Filho`, `Pet` e `Uso Geral`), o cadastro unificado de medicamentos, vitaminas e suplementos (incluindo vínculo com medicamento referência e link direto da bula na Anvisa) e o armazenamento/consulta otimizada para celular de receitas médicas em PDF ou imagem em `/app/uploads`.

---

## 2. Contexto e Motivação

**Problema:**
🟡 Em uma casa com adultos, criança e pet, medicamentos e suplementos se misturam no armário, e receitas médicas ficam perdidas em conversas de WhatsApp ou pastas aleatórias. Durante consultas médicas ou no balcão da farmácia, o usuário precisa abrir a receita e conferir a bula oficial na Anvisa em poucos segundos pelo celular.

**Evidências:**
🟡 Passo 1 e Passo 3 da jornada principal em `personas.md` (consulta de receitas PDF/imagem e bulas na Anvisa pelo PWA) e §4 Escopo do `prd.md`.

**Por que agora:**
🟡 O catálogo de itens e perfis é a entidade raiz referenciada por estoque/FEFO, histórico de preços, comparador de dosagens, simulador de compras e extração via Gemini Vision.

---

## 3. Goals (Objetivos)

- [ ] 🟡 G-01: Segmentar itens, posologias e receitas entre os perfis familiares padrão (`Eu`, `Esposa`, `Filho`, `Pet`, `Uso Geral`) permitindo editar nomes ou adicionar novos perfis.
- [ ] 🟡 G-02: Cadastrar medicamentos (referência, genérico ou similar), vitaminas e suplementos com princípio ativo, forma farmacêutica, concentração, unidade de dose e link direto da bula na Anvisa.
- [ ] 🟡 G-03: Armazenar localmente receitas médicas (PDF, JPG, PNG, WebP) em `/app/uploads` com validação de tipo/tamanho e consulta em até `2` toques no PWA mobile.

**Métricas de sucesso:**
| Métrica | Baseline atual | Target | Prazo |
|---------|---------------|--------|-------|
| 🟡 Cliques/toques da tela inicial até abrir uma receita médica ativa | 🟡 Busca manual em pastas/apps | 🟡 `<= 2` toques | 🟡 V1 |
| 🟡 Itens de uso contínuo com perfil e categoria preenchidos | 🟡 `0%` | 🟡 `100%` | 🟡 V1 |
| 🟡 Validação de upload (bloqueio de arquivos fora dos formatos/limites permitidos) | 🟡 Inexistente | 🟡 `100%` | 🟡 V1 |

---

## 4. Non-Goals (Fora do Escopo)

- 🟡 NG-01: Contas de login individuais ou controle de permissão (RBAC) por perfil familiar.
- 🟡 NG-02: Prescrição, recomendação clínica, checagem de interações medicamentosas ou alertas de alergia automática.
- 🟡 NG-03: Busca e raspagem automática de bulas ou dados cadastrais na base da Anvisa (apenas armazenamento e abertura do link informado pelo usuário ou busca direta por URL).
- 🟡 NG-04: Assinatura digital de receitas ou integração com prontuários eletrônicos externos (CFM/SUS).

---

## 5. Usuários e Personas

**Usuário primário:** 🟡 **Gestor Familiar Self-Hosted** — cadastra itens e receitas no desktop ou celular e consulta receitas/bulas pelo PWA em consultas médicas ou no balcão da farmácia.

**Jornada atual (sem a feature):**
🟡 Procura receitas antigas em galerias de fotos ou e-mails, pesquisa a bula manualmente em buscadores e não consegue filtrar por perfil quais itens pertencem ao filho ou ao pet.

**Jornada futura (com a feature):**
1. 🟡 O usuário seleciona ou cria o perfil familiar (`Filho`, `Pet`, etc.).
2. 🟡 O usuário cadastra o medicamento/vitamina com princípio ativo, concentração, categoria e link da bula na Anvisa.
3. 🟡 O usuário anexa a receita em PDF ou foto diretamente da câmera/galeria do celular.
4. 🟡 Na consulta ou farmácia, o usuário filtra pelo perfil e abre a receita ou a bula oficial na Anvisa.

---

## 6. Requisitos Funcionais

### 6.1 Requisitos Principais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | 🟡 O sistema deve criar via seed os 5 perfis familiares padrão: `Eu`, `Esposa`, `Filho`, `Pet` e `Uso Geral`, permitindo ao usuário renomear ou adicionar novos perfis sem excluir perfis que possuam itens vinculados. | Must | Ao iniciar banco vazio, os 5 perfis existem; tentativa de excluir perfil com itens retorna HTTP `409` com orientação de reatribuição. |
| RF-02 | 🟡 O sistema deve permitir cadastrar, editar, filtrar e arquivar itens (`soft delete`) classificando tipo (`MEDICAMENTO`, `VITAMINA`, `SUPLEMENTO`), subtipo farmacêutico (`REFERENCIA`, `GENERICO`, `SIMILAR`, `NAO_APLICAVEL`), perfil familiar, princípio ativo, marca/fabricante, concentração numérica e unidade (`mg`, `mcg`, `g`, `UI`, `mL`, `gotas`, `comp`). | Must | Formulário valida campos obrigatórios, persiste no SQLite e permite filtro combinado por perfil, tipo e status ativo/arquivado. |
| RF-03 | 🟡 O sistema deve permitir vincular um medicamento genérico ou similar ao seu medicamento `REFERENCIA` correspondente (ou ao mesmo grupo de equivalência por princípio ativo e concentração). | Must | A tela de detalhe do item exibe o medicamento referência vinculado e os genéricos/similares irmãos. |
| RF-04 | 🟡 O sistema deve armazenar opcionalmente o link direto da bula na Anvisa (`anvisa_leaflet_url`) validando protocolo `https://` e oferecendo atalho de busca no bulário oficial quando o campo estiver vazio. | Must | URL com protocolo `javascript:` ou inválido é rejeitada com HTTP `400`; URL válida abre em nova aba com `rel="noopener noreferrer"`. |
| RF-05 | 🟡 O sistema deve permitir upload de receitas médicas nos formatos `PDF`, `JPG`, `JPEG`, `PNG` e `WebP` (tamanho máximo `15 MB` por arquivo), gravando o arquivo em `/app/uploads/prescriptions/<uuid>.<ext>` com validação de MIME/assinatura binária (magic bytes) e nunca usando o nome original como caminho em disco. | Must | Arquivo acima de `15 MB` ou com extensão/MIME inválido retorna HTTP `400`; arquivo válido recebe UUID e fica vinculado a um perfil e opcionalmente a um ou mais itens. |
| RF-06 | 🟡 O sistema deve servir receitas médicas apenas via endpoint autenticado (`GET /api/prescriptions/:id/file`) com `Content-Type` correto, `X-Content-Type-Options: nosniff` e prevenção contra *path traversal*. | Must | Chamada sem sessão retorna HTTP `401`; requisição autenticada abre visualização inline no navegador/PWA. |
| RF-07 | 🟡 O usuário deve poder registrar metadados da receita: título/descrição, profissional prescritor (texto opcional), data de emissão, validade da receita (opcional) e indicador de receita de controle especial/retenção, exibindo destaque visual quando vencida ou a `<= 15 dias` do vencimento. | Should | Lista de receitas exibe badge visual de validade e ordena receitas ativas mais recentes primeiro. |
| RF-08 | 🟡 O sistema deve disponibilizar visualização mobile otimizada para abrir receita em tela cheia (com zoom nativo para imagens e visualizador PDF) e botão direto para o link da bula na Anvisa a partir do card do item. | Must | Em tela `360px`, o usuário abre o anexo da receita e o link da bula em até `2` toques a partir da lista filtrada. |
| RF-09 | 🟡 O sistema deve exibir aviso discreto de que perfis e classificações não substituem orientação médica, farmacêutica ou veterinária (no caso do perfil `Pet`). | Should | Aviso visível nas telas de cadastro/detalhe de medicamentos e receitas. |

### 6.2 Fluxo Principal (Happy Path)

1. O usuário acessa a seção de Itens e aciona o botão de novo cadastro.
2. O usuário seleciona o perfil familiar (`Filho`), o tipo (`MEDICAMENTO`), o subtipo (`GENERICO`), informa nome, princípio ativo, concentração (`150`, `mcg`), vínculo ao medicamento referência e link da bula na Anvisa.
3. O usuário salva o item e o sistema valida e persiste os dados no SQLite.
4. O usuário anexa a foto ou PDF da receita médica vinculada ao perfil e ao item.
5. O sistema valida os magic bytes do arquivo, grava em `/app/uploads/prescriptions/<uuid>.<ext>` e registra os metadados no banco.
6. Posteriormente, na farmácia pelo celular, o usuário filtra pelo perfil `Filho`, toca no item e abre a receita em tela cheia ou acessa a bula na Anvisa.
7. Resultado: catálogo segmentado por família com acesso local imediato a receitas e bulas oficiais.

### 6.3 Fluxos Alternativos

**Fluxo Alternativo A — Uso de item compartilhado (`Uso Geral`):**
1. O usuário cadastra um antitérmico ou vitamina compartilhada no perfil `Uso Geral`.
2. O sistema permite consultar e vincular receitas ou observações sem obrigar associação a um único morador.

**Fluxo Alternativo B — Receita com múltiplos medicamentos:**
1. O usuário sobe uma única receita contendo `3` itens prescritos.
2. O sistema permite associar o mesmo arquivo de receita a múltiplos itens cadastrados sem duplicar o arquivo em disco.

---

## 7. Requisitos Não-Funcionais

| ID | Requisito | Valor alvo | Observação |
|----|-----------|-----------|------------|
| RNF-01 | Performance | `P95 <= 250ms` para listagem; streaming direto para arquivos | Até `500` itens e `200` receitas no uso doméstico |
| RNF-02 | Segurança | Bloqueio `100%` de *path traversal* e tipos MIME executáveis | Validação de magic bytes + UUID aleatório |
| RNF-03 | Acessibilidade | Alvos de toque `>= 44px` e `aria-label` em ações de ícone | Uso confortável com uma mão no celular |
| RNF-04 | Persistência | Arquivos fora da pasta pública `public/` | Garantir que `/app/uploads` nunca seja acessível sem sessão |

---

## 8. Design e Interface

**Componentes afetados:** Páginas `/itens`, `/itens/[id]`, `/receitas`, `/perfis` e endpoints `/api/profiles`, `/api/items`, `/api/prescriptions`, `/api/prescriptions/[id]/file`.

**Comportamento esperado:**
- Chips de filtro por perfil no topo das telas de Itens e Receitas (`Todos`, `Eu`, `Esposa`, `Filho`, `Pet`, `Uso Geral`).
- Cada card de item exibe badge do perfil, tipo/subtipo, resumo de concentração e atalhos para Receita e Bula Anvisa.
- Botão de upload de receita no celular aceita seleção de arquivo PDF ou captura direta pela câmera (`accept="application/pdf,image/*"`).

**Estados da UI:**
- Estado vazio: mensagem orientativa com botão primário para cadastrar o primeiro item ou anexar a primeira receita do perfil filtrado.
- Estado de carregamento: indicador de progresso durante upload da receita (especialmente em conexões móveis via VPN).
- Estado de erro: mensagem clara ao rejeitar arquivo inválido/grande ou URL inválida.
- Estado de sucesso: atualização imediata do card com badge de receita anexada e confirmação visual.

---

## 9. Modelo de Dados

**Entidades novas ou modificadas:**

```
Profile {
  id: string (cuid/uuid)
  name: string (unique)          // Eu, Esposa, Filho, Pet, Uso Geral
  icon: string | null            // identificador visual
  is_pet: boolean                // sinaliza aviso veterinário quando true
  sort_order: integer
  created_at: datetime
}

Item {
  id: string (cuid/uuid)
  profile_id: string (FK Profile)
  name: string
  category: enum (MEDICAMENTO, VITAMINA, SUPLEMENTO)
  drug_type: enum (REFERENCIA, GENERICO, SIMILAR, NAO_APLICAVEL)
  active_ingredient: string      // ex.: levotiroxina sódica
  brand: string | null
  dosage_value: float | null     // ex.: 150
  dosage_unit: string | null     // ex.: mcg, mg, UI, mL, gotas
  presentation: string | null    // ex.: comprimido, cápsula, frasco
  reference_item_id: string | null (FK Item)
  anvisa_leaflet_url: string | null
  min_stock_units: float         // usado pelo estoque-fefo-e-posologia
  dosage_tolerance_pct: float | null // override opcional da config global
  notes: string | null
  is_archived: boolean
  created_at: datetime
  updated_at: datetime
}

Prescription {
  id: string (cuid/uuid)
  profile_id: string (FK Profile)
  title: string
  prescriber_name: string | null
  issued_at: date | null
  expires_at: date | null
  is_controlled: boolean
  storage_key: string (unique)   // <uuid>.<ext> relativo a /app/uploads/prescriptions
  original_filename: string      // sanitizado apenas para exibição
  mime_type: string
  size_bytes: integer
  created_at: datetime
}

PrescriptionItem {
  prescription_id: string (FK Prescription)
  item_id: string (FK Item)
  (PK composta: prescription_id, item_id)
}
```

**Migrações necessárias:** Sim — criar tabelas `Profile`, `Item`, `Prescription`, `PrescriptionItem` e seed dos 5 perfis padrão.

---

## 10. Integrações e Dependências

| Dependência | Tipo | Impacto se indisponível |
|-------------|------|------------------------|
| Volume local `/app/uploads` | Obrigatória (para receitas) | Upload e visualização retornam erro HTTP `503` sem afetar leitura do catálogo textual |
| Site oficial / Bulário Eletrônico da Anvisa | Opcional (link externo) | Botão abre URL cadastrada no navegador; se o site da Anvisa estiver fora do ar, o app local continua íntegro |
| `acesso-pwa-e-backup` | Obrigatória | Fornece autenticação por sessão única e `AppConfig` |

---

## 11. Edge Cases e Tratamento de Erros

| Cenário | Trigger | Comportamento esperado |
|---------|---------|----------------------|
| EC-01: Arquivo mascarado ou inválido | Usuário envia arquivo `.exe` renomeado para `.pdf` ou imagem corrompida | O sistema valida magic bytes reais no servidor, recusa com HTTP `400` e não grava arquivo em `/app/uploads`. |
| EC-02: Upload interrompido ou acima do limite | Arquivo `> 15 MB` ou queda de conexão durante upload | O sistema rejeita com HTTP `413`/`400`, remove qualquer arquivo temporário parcial e não cria registro órfão no SQLite. |
| EC-03: Arquivo ausente no disco | Registro existe no SQLite mas arquivo foi apagado manualmente de `/app/uploads` | O endpoint `/api/prescriptions/:id/file` retorna HTTP `404` com mensagem informando arquivo não encontrado no volume e opção de reenvio. |
| EC-04: Link da Anvisa quebrado ou externo indisponível | URL antiga alterada pela Anvisa ou timeout no servidor externo | O sistema preserva o link original editável e exibe botão auxiliar para pesquisa no bulário oficial pelo princípio ativo. |
| EC-05: Tentativa de exclusão de item com histórico | Usuário tenta apagar item que possui lotes ou cotações imutáveis | O sistema realiza apenas arquivamento (`is_archived = true`), preservando integridade histórica e referencial. |

---

## 12. Segurança e Privacidade

- **Autenticação:** todas as rotas de catálogo e arquivos de receita exigem cookie de sessão válido.
- **Autorização:** sessão única doméstica; nenhum arquivo de `/app/uploads` é servido estaticamente sem middleware autenticado.
- **Dados sensíveis:** receitas médicas podem conter CPF, CRM e diagnósticos; permanecem exclusivamente no disco local e são sanitizadas contra *path traversal* (`path.basename` + UUID).
- **Auditoria:** logs de upload, download e remoção de receitas (ID e tamanho, sem conteúdo clínico).

---

## 13. Plano de Rollout

- **Estratégia:** Deploy integrado na V1 junto ao schema inicial Prisma e seed dos 5 perfis padrão.
- **Como reverter (rollback):** restaurar snapshot de `/app/data` e `/app/uploads` antes de migrações destrutivas; como a V1 utiliza arquivamento lógico (`is_archived`), exclusões acidentais de itens são reversíveis pela UI.
- **Monitoramento pós-deploy:** testar upload e abertura de PDF e foto no celular (via VPN e LAN) e validar bloqueio de acesso não autenticado ao endpoint de arquivo nas primeiras `24h`.

---

## 14. Open Questions

| # | Pergunta | Impacto | Dono | Prazo |
|---|---------|---------|------|-------|
| OQ-01 | 🟡 ⚠️ ABERTO: Para o perfil `Pet`, deseja campos opcionais extras (ex.: nome do pet e peso para referência visual) ou apenas o cadastro padrão? | Baixo | Ítalo | Antes da implementação |
| OQ-02 | 🟡 ⚠️ ABERTO: O limite de `15 MB` por receita atende fotos de câmera em alta resolução ou prefere compressão automática de imagens no upload? | Baixo | Ítalo | Antes da implementação |

---

## 15. Decisões Tomadas (Decision Log)

| Decisão | Alternativas consideradas | Racional |
|---------|--------------------------|---------|
| 🟡 Armazenar receitas em `/app/uploads` com UUID e referência no SQLite | Salvar binários (`BLOB`) dentro do SQLite | Mantém o arquivo `.db` compacto para backups rápidos e facilita acesso/streaming direto de PDFs e imagens. |
| 🟡 Tabela associativa `PrescriptionItem` (N:N) | Chave única `item_id` na receita | Uma única receita médica frequentemente prescreve múltiplos medicamentos; evita duplicar uploads. |
| 🟡 Arquivamento lógico (`is_archived`) em vez de `DELETE` físico | Exclusão em cascata | Preserva histórico imutável de preços e registros de compras antigas. |

---

## Apêndice

### Referências
- `../prd.md` — PRD do projeto `Minha_Farmarcia`
- `../personas.md` — Persona `Gestor Familiar Self-Hosted`

### Histórico de Revisões
| Versão | Data | Autor | Mudanças |
|--------|------|-------|---------|
| 1.0 | 2026-12-22 | reversa-spec-sdd | Criação inicial |

---

## Relatório de Avaliação

```text
============================================================
  SPEC QUALITY REPORT
  Arquivo: _reversa_sdd/sdd/perfis-e-receitas.md
============================================================

  SCORE TOTAL: 95.0/100  —  ⭐ Excelente — Pronta para implementação

  BREAKDOWN POR DIMENSÃO:
  Dimensão             Score      Peso     Contribuição
  --------------------------------------------------
  Completude           100%       30%     30.0/pt
  Testabilidade        100%       25%     25.0/pt
  Clareza               75%       20%     15.0/pt
  Escopo               100%       15%     15.0/pt
  Edge Cases           100%       10%     10.0/pt

  ⚠️  MELHORIAS RECOMENDADAS (1):
     ⚠️ Possível contradição entre requisitos — revisar

  ✅ PONTOS FORTES:
     ✅ Seção 1 (Resumo) presente e preenchida
     ✅ Seção 2 (Contexto) presente e preenchida
     ✅ Seção 3 (Goals) presente e preenchida
     ✅ Seção 4 (Non-Goals) presente e preenchida
     ✅ Seção 5 (Usuários) presente e preenchida

============================================================
```
