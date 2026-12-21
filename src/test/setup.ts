import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'
import { setAccessToken } from '../api/session'

// A suíte roda em paralelo; 1 s de espera padrão às vezes não basta numa máquina ocupada.
configure({ asyncUtilTimeout: 4000 })

afterEach(() => {
  cleanup()
  setAccessToken(null)
})
