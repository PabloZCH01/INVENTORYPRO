import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { 
  FiHome, FiPackage, FiPlusCircle, FiTrendingUp, FiLayers, 
  FiTruck, FiFileText, FiUsers, FiSettings, FiActivity,
  FiChevronLeft, FiLogOut, FiMenu, FiMapPin
} from 'react-icons/fi'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'

// Mapeo de rutas a permisos
const menuItems = [
  { path: '/', icon: FiHome, label: 'Dashboard', permission: 'dashboard' },
  { path: '/products', icon: FiPackage, label: 'Inventario', permission: 'products' },
  { path: '/products/new', icon: FiPlusCircle, label: 'Nuevo Producto', permission: 'products_create' },
  { path: '/movements', icon: FiTrendingUp, label: 'Movimientos', permission: 'movements' },
  { path: '/warehouses', icon: FiMapPin, label: 'Almacenes', permission: 'warehouses' },
  { path: '/categories', icon: FiLayers, label: 'Categorías', permission: 'categories' },
  { path: '/suppliers', icon: FiTruck, label: 'Proveedores', permission: 'suppliers' },
  { path: '/reports', icon: FiFileText, label: 'Reportes', permission: 'reports' },
  { path: '/users', icon: FiUsers, label: 'Usuarios', permission: 'users' },
  { path: '/activity', icon: FiActivity, label: 'Actividad', permission: 'dashboard' },
  { path: '/settings', icon: FiSettings, label: 'Configuración', permission: 'settings' },
]

export default function Sidebar() {
  const { user, signOut, hasPermission } = useAuth()
  const { sidebarOpen, toggleSidebar, isDark } = useTheme()
  const location = useLocation()

  // Filtrar menú según permisos
  const filteredMenuItems = menuItems.filter(item => hasPermission(item.permission))

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  return (
    <>
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40 transition-opacity"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        style={{ width: sidebarOpen ? 280 : 80 }}
        className={`fixed left-0 top-0 h-screen border-r z-50 flex flex-col transition-all duration-200 ease-out
                    ${isDark ? 'bg-dark-300 border-gray-800' : 'bg-white border-gray-200'}
                    ${!sidebarOpen ? '-translate-x-full lg:translate-x-0' : 'translate-x-0'}`}
      >
        {/* Header */}
        <div className={`p-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
          <div className="flex items-center justify-between">
            {sidebarOpen && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-purple-600 rounded-xl 
                                flex items-center justify-center shadow-lg shadow-primary-500/20">
                  <FiPackage className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold gradient-text">InventoryPro</h1>
                  <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Sistema de Gestión</p>
                </div>
              </div>
            )}
            
            <button
              onClick={toggleSidebar}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-dark-200 text-gray-400 hover:text-white' : 'hover:bg-gray-100 text-gray-500 hover:text-gray-800'}`}
            >
              {sidebarOpen ? <FiChevronLeft size={20} /> : <FiMenu size={20} />}
            </button>
          </div>
        </div>

        {/* User Info */}
        <div className={`p-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
          <div className="flex items-center gap-3">
            {/* Avatar con borde animado según rol */}
            <div className="relative flex-shrink-0">
              {/* Borde animado con gradiente giratorio - colores según rol */}
              {user?.role === 'admin' && (
                <>
                  {/* Admin: Dorado/Naranja brillante */}
                  <div className="absolute -inset-1 rounded-full opacity-75 blur-sm" 
                       style={{
                         background: 'conic-gradient(from 0deg, #ff6b35, #f7c31c, #ff8c00, #ffd700, #ff6b35)',
                         animation: 'spin 3s linear infinite'
                       }}
                  />
                  <div className="absolute -inset-0.5 rounded-full"
                       style={{
                         background: 'conic-gradient(from 0deg, #ff6b35, #f7c31c, #ff8c00, #ffd700, #ff6b35)',
                         animation: 'spin 3s linear infinite'
                       }}
                  />
                </>
              )}
              {user?.role === 'manager' && (
                <>
                  {/* Gerente: Púrpura/Violeta */}
                  <div className="absolute -inset-1 rounded-full opacity-75 blur-sm" 
                       style={{
                         background: 'conic-gradient(from 0deg, #8b5cf6, #a855f7, #c084fc, #d8b4fe, #8b5cf6)',
                         animation: 'spin 4s linear infinite'
                       }}
                  />
                  <div className="absolute -inset-0.5 rounded-full"
                       style={{
                         background: 'conic-gradient(from 0deg, #8b5cf6, #a855f7, #c084fc, #d8b4fe, #8b5cf6)',
                         animation: 'spin 4s linear infinite'
                       }}
                  />
                </>
              )}
              {user?.role === 'employee' && (
                <>
                  {/* Empleado: Azul/Cian (sin animación de giro, solo brillo suave) */}
                  <div className="absolute -inset-0.5 rounded-full opacity-60"
                       style={{
                         background: 'linear-gradient(135deg, #3b82f6, #06b6d4, #3b82f6)',
                       }}
                  />
                </>
              )}
              {user?.avatar ? (
                <img 
                  src={user.avatar} 
                  alt={user.fullName}
                  className="relative w-10 h-10 rounded-full object-cover shadow-lg ring-2 ring-dark-300"
                />
              ) : (
                <div className="relative w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full 
                                flex items-center justify-center text-white font-bold shadow-lg ring-2 ring-dark-300">
                  {user?.fullName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                {/* Nombre con efecto según rol */}
                {user?.role === 'admin' ? (
                  <p className="text-sm font-bold truncate animate-shimmer bg-gradient-to-r from-orange-400 via-yellow-300 to-orange-500 bg-[length:200%_100%] bg-clip-text text-transparent"
                     style={{
                       animation: 'shimmer 2s ease-in-out infinite',
                       backgroundSize: '200% 100%'
                     }}
                  >
                    {user?.fullName || 'Usuario'}
                  </p>
                ) : user?.role === 'manager' ? (
                  <p className="text-sm font-semibold truncate text-purple-400">
                    {user?.fullName || 'Usuario'}
                  </p>
                ) : (
                  <p className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-800'}`}>
                    {user?.fullName || 'Usuario'}
                  </p>
                )}
                <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{user?.email}</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {filteredMenuItems.map((item) => {
            const isActive = location.pathname === item.path
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                           ${isActive 
                             ? `bg-gradient-to-r from-primary-600/20 to-primary-500/10 border-l-4 border-primary-500 ${isDark ? 'text-white' : 'text-primary-600'}` 
                             : `${isDark ? 'text-gray-400 hover:text-white hover:bg-dark-200' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`
                           }`}
              >
                <Icon size={20} className={`flex-shrink-0 ${isActive ? 'text-primary-400' : ''}`} />
                {sidebarOpen && (
                  <span className="font-medium whitespace-nowrap overflow-hidden">
                    {item.label}
                  </span>
                )}
                {isActive && sidebarOpen && (
                  <div className="ml-auto w-2 h-2 bg-primary-500 rounded-full flex-shrink-0" />
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* Footer */}
        <div className={`p-4 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
          <button
            onClick={handleSignOut}
            className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-200
                       ${isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'}`}
          >
            <FiLogOut size={20} className="flex-shrink-0" />
            {sidebarOpen && (
              <span className="font-medium whitespace-nowrap">
                Cerrar Sesión
              </span>
            )}
          </button>
        </div>
      </aside>
    </>
  )
}
