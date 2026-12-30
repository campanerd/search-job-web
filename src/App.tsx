import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { ApiError } from './api/http'
import { AppShell } from './layout/AppShell'
import { ApplicationsPage } from './pages/ApplicationsPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { JobsPage } from './pages/JobsPage'
import { MePage } from './pages/MePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProfilesPage } from './pages/ProfilesPage'
import { ShowcasePage } from './pages/ShowcasePage'
import { TodayPage } from './pages/TodayPage'
import { UsersPage } from './pages/UsersPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { AuthProvider } from './state/AuthProvider'
import { useCurrentUser, useUserContext } from './state/userContext'

/** Telas que precisam de alguém logado; sem ninguém, vai para a entrada e volta depois. */
function RequireUser() {
  const { state } = useUserContext()
  const location = useLocation()
  if (state.status === 'loading') {
    return <output className="visually-hidden">Abrindo…</output>
  }
  if (state.status === 'none') {
    return <Navigate to="/entrar" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

/** Telas do ADMIN; para os outros, é como se não existissem (quem barra de verdade é o back). */
function RequireAdmin() {
  return useCurrentUser().role === 'ADMIN' ? <Outlet /> : <NotFoundPage />
}

/** Rotas do app (as URLs ficam em português, como o resto do que o usuário vê). */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="entrar" element={<LoginPage />} />
      <Route path="cadastro" element={<RegisterPage />} />
      <Route path="esqueci-senha" element={<ForgotPasswordPage />} />
      <Route path="nova-senha" element={<ResetPasswordPage />} />
      <Route element={<RequireUser />}>
        <Route element={<AppShell />}>
          <Route index element={<TodayPage />} />
          <Route path="vagas" element={<JobsPage />} />
          <Route path="candidaturas" element={<ApplicationsPage />} />
          <Route path="perfis" element={<ProfilesPage />} />
          <Route path="eu" element={<MePage />} />
          <Route path="vitrine" element={<ShowcasePage />} />
          <Route element={<RequireAdmin />}>
            <Route path="usuarios" element={<UsersPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

/** Dados do servidor (cache das consultas) e quem está logado. */
export function AppProviders({ client, children }: { client: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>{children}</AuthProvider>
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
