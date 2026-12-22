const publicPaths = ['/login', '/forgot-password', '/activate', '/reset-password']

export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn, user } = useUserSession()
  if (publicPaths.includes(to.path)) {
    if (loggedIn.value && to.path === '/login') return navigateTo('/')
    return
  }
  if (!loggedIn.value) return navigateTo('/login')
  if (to.path === '/managers' && user.value?.role !== 'ADMIN') return navigateTo('/')
})
