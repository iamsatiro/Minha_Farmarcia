# Onboarding: Testando `002-perfis-e-receitas`

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/002-perfis-e-receitas/roadmap.md`

## 1. Preparação

Após implementar e aplicar a migração:

```bash
npx prisma migrate deploy
npx prisma db seed
npm test
npm run build
```

## 2. Roteiro de verificação manual (RF-01 a RF-09)

1. **Perfis padrão e proteção de vínculo (RF-01):**
   - Abrir `/perfis` → verificar os 5 perfis (`Eu`, `Esposa`, `Filho`, `Pet`, `Uso Geral`).
   - Criar um perfil temporário e excluí-lo (deve excluir).
   - Tentar excluir um perfil com item cadastrado → deve retornar aviso/HTTP `409`.
2. **Catálogo de itens e vínculo com referência (RF-02, RF-03, RF-04):**
   - Abrir `/itens`, cadastrar medicamento `REFERENCIA` (ex.: *Puran T4 150mcg*) no perfil `Eu` com URL `https://consultas.anvisa.gov.br/...`.
   - Cadastrar equivalente `GENERICO` (ex.: *Levotiroxina Sódica 150mcg*) vinculado ao referência acima, deixando a URL da bula vazia.
   - Abrir o detalhe do genérico → confirmar exibição do referência vinculado, botão **Buscar bula na Anvisa** pré-preenchido e aviso de isenção clínica.
   - Testar arquivar e desarquivar um item sem perder histórico.
3. **Upload seguro de receitas (RF-05, RF-06, RF-07, RF-08):**
   - Abrir `/receitas` no celular (ou viewport `360px`), subir uma imagem JPG/PNG ou PDF (até `15 MB`) vinculada aos itens, com data de validade próxima (`<= 15 dias`).
   - Confirmar badge de validade próxima e abertura em tela cheia em até `2` toques.
   - Testar subir arquivo `.txt` renomeado para `.pdf` → deve rejeitar com erro `400` sem gravar em `uploads/prescriptions/`.
   - Testar `GET /api/prescriptions/<id>/file` sem cookie → deve retornar `HTTP 401`.
4. **Backup atualizado:**
   - Abrir `/configuracoes` e baixar JSON, CSV (`items`, `prescriptions`) e ZIP de anexos → confirmar presença dos registros e do arquivo enviado em `prescriptions/<uuid>.<ext>`.
