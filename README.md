# search-job-web

Front-end do [search-job](https://github.com/campanerd/search-job), com a marca **rumo**: vagas de
tecnologia com direção. Mostra as vagas que combinam com os seus perfis, o que você tem e o que
falta em cada uma, e acompanha as suas candidaturas.

## Stack

- React 19, TypeScript e Vite
- Vitest e Testing Library para os testes
- oxlint para o lint e Prettier para a formatação

## Como rodar

Pré-requisito: Node 24 ou mais novo, e o back no ar em `http://127.0.0.1:8765`.

```powershell
npm ci
npm run dev
```

O app abre em `http://127.0.0.1:5173`. As chamadas para `/api/...` vão para o back pelo proxy do
Vite (sem CORS). Para apontar para outra instância do back:

```powershell
$env:VITE_API_TARGET="http://127.0.0.1:8799"; npm run dev
```

## Comandos

| Comando                | O que faz                       |
| ---------------------- | ------------------------------- |
| `npm run dev`          | Servidor de desenvolvimento     |
| `npm run build`        | Confere os tipos e gera `dist/` |
| `npm test`             | Roda os testes uma vez          |
| `npm run lint`         | Lint (avisos também reprovam)   |
| `npm run format`       | Formata o código                |
| `npm run format:check` | Confere a formatação            |
| `npm run typecheck`    | Confere os tipos                |

## Branches e PRs

Branch `feat|fix|refact/<número da issue>` (ex.: `feat/12`). Commits em inglês, só a linha de
assunto (`feat: ...`, `fix: ...`, `test: ...`).
