declare module '#auth-utils' {
  interface User {
    id: string
    name: string
    email: string
    role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE'
    sessionVersion: number
  }
}

export {}
