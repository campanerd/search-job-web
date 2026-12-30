<div align="center">

<img src="docs/images/logo.svg" alt="Logo do rumo: uma bússola com a agulha amarela e coral" width="96" />

# rumo (front-end)

**A tela do rumo: cadastre o que você procura e veja as vagas de TI da que mais combina para a que menos.**

[![CI](https://github.com/campanerd/search-job-web/actions/workflows/ci.yml/badge.svg)](https://github.com/campanerd/search-job-web/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)

[**Leia o README do back-end**](https://github.com/campanerd/search-job#readme) ·
[Issues](https://github.com/campanerd/search-job-web/issues)

</div>

---

Este repositório guarda só a interface. **O que o rumo faz, as telas, a arquitetura e as fontes de vagas estão explicados no
[README do back-end](https://github.com/campanerd/search-job#readme)**, que é onde o projeto vive.

## Stack

React 19, TypeScript, Vite, React Router, TanStack Query, Vitest e Testing Library. Lint com oxlint e formato com Prettier.

## Rodar

Você precisa de **Node.js 24 ou mais novo** e do **back-end no ar** (por padrão em `http://127.0.0.1:8765`; veja
[como subir](https://github.com/campanerd/search-job#rodar-o-back-end)).

```bash
npm install
npm run dev    # http://127.0.0.1:5173
```

As chamadas do front vão para `/api/...` e o servidor do Vite as repassa ao back, sem o prefixo `/api`. Isso evita CORS e deixa o
front e a API no mesmo endereço, que é o que o cookie de login espera. Para apontar para outro back:

```bash
VITE_API_TARGET=http://127.0.0.1:8799 npm run dev
```

Ao abrir, o app leva você para entrar ou criar uma conta (o login é do back-end).

## Comandos

| Comando                | O que faz                                |
| ---------------------- | ---------------------------------------- |
| `npm run dev`          | Servidor de desenvolvimento              |
| `npm run build`        | Confere os tipos e gera o site em `dist` |
| `npm run preview`      | Serve o resultado do `build`             |
| `npm test`             | Roda os testes uma vez                   |
| `npm run lint`         | Lint (oxlint)                            |
| `npm run typecheck`    | Confere os tipos                         |
| `npm run format`       | Formata com o Prettier                   |
| `npm run format:check` | Só confere o formato (o CI usa este)     |

## Hospedar

O `Dockerfile` gera o site e o serve com o nginx na porta 8080, repassando `/api` para o back em `BACKEND_URL`. O passo a passo
com tudo junto (banco, back, front e HTTPS) está no
[guia do back-end](https://github.com/campanerd/search-job/blob/main/docs/HOSPEDAGEM.md).

```bash
docker build -t rumo-web .
docker run --rm -p 127.0.0.1:8080:8080 -e BACKEND_URL=http://host.docker.internal:8765 rumo-web
```

## Estrutura

```text
src/
├── api/        chamadas ao back-end e a sessão de login
├── layout/     moldura do app: menu e painel
├── lib/        formatação de datas, valores e textos
├── pages/      as telas: Hoje, Vagas, Candidaturas, Perfis, Eu, Usuários (ADMIN), Entrar, Criar conta e a troca de senha
├── state/      quem está logado
├── sync/       o botão e o acompanhamento da busca de vagas
├── ui/         componentes de base (botão, campos, etiquetas, nota)
├── styles/     cores, fontes e espaçamentos
└── test/       ajudas dos testes (back falso)
```

## Licença

Distribuído sob a licença [MIT](LICENSE).
