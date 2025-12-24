import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext({})

export const useAuth = () => useContext(AuthContext)

// Usuarios por defecto del sistema
const defaultUsers = [
  { 
    id: 1, 
    fullName: 'Admin Principal', 
    email: 'admin@inventorypro.com', 
    password: 'admin123',
    role: 'admin',
    status: 'active',
    lastLogin: '2024-01-20T10:30:00',
    createdAt: '2024-01-01'
  },
  { 
    id: 2, 
    fullName: 'María García', 
    email: 'maria@inventorypro.com', 
    password: 'maria123',
    role: 'manager',
    status: 'active',
    lastLogin: '2024-01-19T15:45:00',
    createdAt: '2024-01-05'
  },
  { 
    id: 3, 
    fullName: 'Carlos López', 
    email: 'carlos@inventorypro.com', 
    password: 'carlos123',
    role: 'employee',
    status: 'active',
    lastLogin: '2024-01-18T09:00:00',
    createdAt: '2024-01-10'
  },
  { 
    id: 4, 
    fullName: 'Ana Martínez', 
    email: 'ana@inventorypro.com', 
    password: 'ana123',
    role: 'employee',
    status: 'inactive',
    lastLogin: '2024-01-10T14:20:00',
    createdAt: '2024-01-12'
  },
]

// Funciones para gestionar usuarios en localStorage
export const getStoredUsers = () => {
  const saved = localStorage.getItem('inventory_users')
  if (saved) {
    return JSON.parse(saved)
  }
  localStorage.setItem('inventory_users', JSON.stringify(defaultUsers))
  return defaultUsers
}

export const saveUsers = (users) => {
  localStorage.setItem('inventory_users', JSON.stringify(users))
}

export const addUser = (userData) => {
  const users = getStoredUsers()
  const newUser = {
    id: Date.now(),
    ...userData,
    lastLogin: null,
    createdAt: new Date().toISOString()
  }
  users.push(newUser)
  saveUsers(users)
  return newUser
}

export const updateUser = (userId, updates) => {
  const users = getStoredUsers()
  const index = users.findIndex(u => u.id === userId)
  if (index !== -1) {
    users[index] = { ...users[index], ...updates }
    saveUsers(users)
    return users[index]
  }
  return null
}

export const deleteUserFromStorage = (userId) => {
  const users = getStoredUsers().filter(u => u.id !== userId)
  saveUsers(users)
  return users
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Verificar sesión activa en localStorage
    const checkSession = () => {
      try {
        const savedSession = localStorage.getItem('inventory_session')
        if (savedSession) {
          const session = JSON.parse(savedSession)
          // Verificar que el usuario todavía existe y está activo
          const users = getStoredUsers()
          const currentUser = users.find(u => u.id === session.id && u.status === 'active')
          if (currentUser) {
            // Obtener datos actualizados del usuario (sin contraseña)
            const { password, ...userWithoutPassword } = currentUser
            setUser(userWithoutPassword)
            // Actualizar sesión con datos frescos
            localStorage.setItem('inventory_session', JSON.stringify(userWithoutPassword))
          } else {
            localStorage.removeItem('inventory_session')
          }
        }
      } catch (error) {
        console.error('Error checking session:', error)
        localStorage.removeItem('inventory_session')
      } finally {
        setLoading(false)
      }
    }

    checkSession()
  }, [])

  const signIn = async (email, password) => {
    const users = getStoredUsers()
    const foundUser = users.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    )
    
    if (!foundUser) {
      throw new Error('Credenciales incorrectas. Verifica tu email y contraseña.')
    }
    
    if (foundUser.status === 'inactive') {
      throw new Error('Tu cuenta está inactiva. Contacta al administrador.')
    }
    
    // Actualizar último login
    foundUser.lastLogin = new Date().toISOString()
    updateUser(foundUser.id, { lastLogin: foundUser.lastLogin })
    
    // Guardar sesión
    const sessionData = { ...foundUser }
    delete sessionData.password // No guardar contraseña en sesión
    localStorage.setItem('inventory_session', JSON.stringify(sessionData))
    
    setUser(sessionData)
    return { user: sessionData }
  }

  const signUp = async (email, password, userData) => {
    const users = getStoredUsers()
    
    // Verificar si el email ya existe
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('Este email ya está registrado.')
    }
    
    const newUser = addUser({
      fullName: userData.full_name || 'Nuevo Usuario',
      email: email.toLowerCase(),
      password,
      role: 'employee', // Por defecto, nuevo usuario es empleado
      status: 'active'
    })
    
    return { user: newUser }
  }

  const signOut = async () => {
    localStorage.removeItem('inventory_session')
    setUser(null)
  }

  // Función para actualizar el usuario actual
  const updateCurrentUser = (updates) => {
    if (user) {
      const updatedUser = updateUser(user.id, updates)
      if (updatedUser) {
        const sessionData = { ...updatedUser }
        delete sessionData.password
        localStorage.setItem('inventory_session', JSON.stringify(sessionData))
        setUser(sessionData)
      }
    }
  }

  // Función para refrescar la sesión (obtener datos actualizados del usuario)
  const refreshSession = () => {
    if (user) {
      const users = getStoredUsers()
      const currentUser = users.find(u => u.id === user.id)
      if (currentUser) {
        const { password, ...userWithoutPassword } = currentUser
        localStorage.setItem('inventory_session', JSON.stringify(userWithoutPassword))
        setUser(userWithoutPassword)
      }
    }
  }

  // Verificar si el usuario tiene un permiso específico
  const hasPermission = (permissionId) => {
    if (!user) return false
    if (user.role === 'admin') return true // Admin tiene todos los permisos
    
    // Si el usuario tiene permisos definidos, usarlos
    if (user.permissions && user.permissions.length > 0) {
      return user.permissions.includes(permissionId)
    }
    
    // Si no tiene permisos definidos, usar los permisos por defecto según rol
    const defaultPermissions = {
      manager: ['dashboard', 'products', 'products_create', 'products_edit', 'categories', 'suppliers', 'warehouses', 'movements', 'reports'],
      employee: ['dashboard', 'products', 'movements'],
    }
    
    const rolePermissions = defaultPermissions[user.role] || []
    return rolePermissions.includes(permissionId)
  }

  const value = {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    updateCurrentUser,
    refreshSession,
    hasPermission,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isManager: user?.role === 'manager' || user?.role === 'admin',
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
