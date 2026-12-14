import { BrowserRouter, Route, Routes } from 'react-router'
import { AppShell } from './layout/AppShell'
import { ComingSoonPage, NotFoundPage } from './pages/ComingSoonPage'
import { ShowcasePage } from './pages/ShowcasePage'

/** Rotas do app (as URLs ficam em português, como o resto do que o usuário vê). */
export function AppRoutes() {
  return (
    <Routes>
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
    </Routes>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
