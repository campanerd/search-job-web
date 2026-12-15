import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { ApiError } from './api/http'
import { AppShell } from './layout/AppShell'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ShowcasePage } from './pages/ShowcasePage'
import { WhoPage } from './pages/WhoPage'
import { UserProvider } from './state/UserProvider'
import { useUserContext } from './state/userContext'

/** Telas que precisam de alguém escolhido; sem ninguém, vai para "Quem está buscando?". */
function RequireUser() {
  const { state } = useUserContext()
  const location = useLocation()
  if (state.status === 'loading') {
    return <output className="visually-hidden">Abrindo…</output>
  }
  if (state.status === 'none') {
    return <Navigate to="/quem" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

/** Rotas do app (as URLs ficam em português, como o resto do que o usuário vê). */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="quem" element={<WhoPage />} />
      <Route element={<RequireUser />}>
        <Route element={<AppShell />}>
          <Route
            index
            element={
              <ComingSoonPage
                title="Hoje"
                description="As vagas novas que combinam com você e o que pede a sua atenção."
              />
            }
          />
          <Route
            path="vagas"
            element={
              <ComingSoonPage
                title="Vagas"
                description="As vagas de cada perfil, ordenadas pelo encaixe, com o detalhe ao lado."
              />
            }
          />
          <Route
            path="candidaturas"
            element={
              <ComingSoonPage
                title="Candidaturas"
                description="Um quadro com as vagas salvas, as candidaturas e as entrevistas."
              />
            }
          />
          <Route
            path="perfis"
            element={
              <ComingSoonPage
                title="Perfis"
                description="O que você procura: nível, área, modalidade e tecnologias."
              />
            }
          />
          <Route
            path="eu"
            element={
              <ComingSoonPage
                title="Eu"
                description="As suas habilidades e um pouco sobre você, para a IA ajudar melhor."
              />
            }
          />
          <Route path="vitrine" element={<ShowcasePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

/** Dados do servidor (cache das consultas) e a pessoa escolhida. */
export function AppProviders({ client, children }: { client: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <UserProvider>{children}</UserProvider>
    </QueryClientProvider>
  )
}

export function App() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            // Erro do cliente (4xx) não melhora tentando de novo; servidor fora do ar, uma vez.
            retry: (count, error) =>
              !(error instanceof ApiError && error.status >= 400 && error.status < 500) &&
              count < 1,
          },
        },
      }),
  )
  return (
    <AppProviders client={client}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProviders>
  )
}
