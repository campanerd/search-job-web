import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AdminUser } from '../api/admin'
import type { Role } from '../api/users'
import { bodiesOf, davi, json, page, renderApp, stubApi } from '../test/app'

afterEach(() => vi.unstubAllGlobals())

const admin = { ...davi, role: 'ADMIN' }

const person = (id: number, name: string, role: Role, email: string | null): AdminUser => ({
  id,
  name,
  email,
  role,
  createdAt: '2026-12-01T10:00:00',
})

const me = person(2, 'Davi', 'ADMIN', 'davi@example.com')
const ana = person(3, 'Ana', 'USER', 'ana@example.com')

describe('Usuários', () => {
  it('lista nome, e-mail e papel, e o próprio papel não tem troca', async () => {
    stubApi({
      'GET /api/users/me': () => json(admin),
      'GET /api/admin/users': () => json(page([me, ana, person(4, 'Bia', 'DEV', null)])),
    })
    renderApp('/usuarios')

    expect(await screen.findByLabelText('Papel de Ana')).toHaveValue('USER')
    expect(screen.getByText('ana@example.com')).toBeInTheDocument()
    expect(screen.getByLabelText('Papel de Bia')).toHaveValue('DEV')
    expect(screen.getByText('sem e-mail')).toBeInTheDocument()
    expect(screen.getByText('3 usuários')).toBeInTheDocument()

    const own = screen.getAllByRole('listitem').find((li) => li.textContent?.includes('você'))
    expect(own).toHaveTextContent(/Davi.*Admin/)
    expect(screen.queryByLabelText('Papel de Davi')).not.toBeInTheDocument()
  })

  it('troca o papel só depois de confirmar e avisa que a pessoa entra de novo', async () => {
    let current = ana
    const fetchMock = stubApi({
      'GET /api/users/me': () => json(admin),
      'GET /api/admin/users': () => json(page([me, current])),
      'PUT /api/admin/users/3/role': (body) => {
        current = { ...current, ...(body as { role: Role }) }
        return json(current)
      },
    })
    renderApp('/usuarios')
    const path = '/api/admin/users/3/role'

    await userEvent.selectOptions(await screen.findByLabelText('Papel de Ana'), 'Dev')
    const confirm = screen.getByRole('group', { name: 'Trocar o papel de Ana' })
    expect(confirm).toHaveTextContent('para Dev? A pessoa vai precisar entrar de novo.')
    await userEvent.click(within(confirm).getByRole('button', { name: 'Manter' }))
    expect(screen.getByLabelText('Papel de Ana')).toHaveValue('USER')
    expect(bodiesOf(fetchMock, 'PUT', path)).toEqual([])

    await userEvent.selectOptions(screen.getByLabelText('Papel de Ana'), 'Dev')
    await userEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    expect(await screen.findByText(/Papel trocado. Ana precisa entrar/)).toBeInTheDocument()
    expect(screen.getByLabelText('Papel de Ana')).toHaveValue('DEV')
    expect(bodiesOf(fetchMock, 'PUT', path)).toEqual([{ role: 'DEV' }])
  })

  it('explica a recusa do back (409)', async () => {
    stubApi({
      'GET /api/users/me': () => json(admin),
      'GET /api/admin/users': () => json(page([ana])),
      'PUT /api/admin/users/3/role': () => json({ detail: 'own role' }, 409),
    })
    renderApp('/usuarios')
    await userEvent.selectOptions(await screen.findByLabelText('Papel de Ana'), 'Admin')
    await userEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Você não pode trocar o seu próprio')
  })

  it('carrega a página seguinte', async () => {
    const pages = [ana, person(4, 'Bia', 'DEV', null)]
    stubApi({
      'GET /api/users/me': () => json(admin),
      'GET /api/admin/users': (_, url) => {
        const index = Number(url.searchParams.get('page'))
        return json({ ...page([pages[index]]), page: index, totalItems: 2, totalPages: 2 })
      },
    })
    renderApp('/usuarios')
    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais usuários' }))
    expect(await screen.findByLabelText('Papel de Bia')).toBeInTheDocument()
    expect(screen.getByLabelText('Papel de Ana')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Carregar mais/ })).not.toBeInTheDocument()
  })

  it.each<Role>(['USER', 'DEV'])(
    '%s vê a página de não encontrado e nada é pedido',
    async (role) => {
      // Sem a rota /admin/users no back falso: qualquer chamada a ela faria a tela mostrar erro.
      const fetchMock = stubApi({ 'GET /api/users/me': () => json({ ...davi, role }) })
      renderApp('/usuarios')
      expect(
        await screen.findByRole('heading', { name: 'Página não encontrada' }),
      ).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'Usuários' })).not.toBeInTheDocument()
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/admin/'))).toBe(false)
    },
  )
})
