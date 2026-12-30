import { request } from './http'
import type { Page } from './jobs'
import type { Role } from './users'

/** Pessoa na lista do ADMIN (sem o texto "sobre", que é só dela). */
export interface AdminUser {
  id: number
  name: string
  email: string | null
  role: Role
  createdAt: string
}

export const adminUsersKey = ['admin-users'] as const

export const listAdminUsers = (page: number, size: number, signal?: AbortSignal) =>
  request<Page<AdminUser>>('GET', '/admin/users', { query: { page, size }, signal })

export const changeUserRole = (id: number, role: Role) =>
  request<AdminUser>('PUT', `/admin/users/${id}/role`, { body: { role } })
