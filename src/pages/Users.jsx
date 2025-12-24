import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { FiUser, FiMail, FiShield, FiEdit2, FiTrash2, FiPlus, FiSearch, FiUpload, FiCamera } from 'react-icons/fi'
import toast from 'react-hot-toast'
import Modal from '../components/UI/Modal'
import ConfirmDialog from '../components/UI/ConfirmDialog'
import EmptyState from '../components/UI/EmptyState'
import { LoadingPage } from '../components/UI/LoadingSpinner'
import { useAuth, getStoredUsers, saveUsers, addUser, updateUser, deleteUserFromStorage } from '../context/AuthContext'

const roles = [
  { value: 'admin', label: 'Administrador', color: 'primary' },
  { value: 'manager', label: 'Gerente', color: 'purple' },
  { value: 'employee', label: 'Empleado', color: 'info' },
]

// Módulos del sistema con sus permisos
const systemModules = [
  { id: 'dashboard', name: 'Dashboard', description: 'Ver estadísticas generales' },
  { id: 'products', name: 'Productos', description: 'Gestionar inventario de productos' },
  { id: 'products_create', name: '↳ Crear productos', description: 'Agregar nuevos productos' },
  { id: 'products_edit', name: '↳ Editar productos', description: 'Modificar productos existentes' },
  { id: 'products_delete', name: '↳ Eliminar productos', description: 'Eliminar productos' },
  { id: 'categories', name: 'Categorías', description: 'Gestionar categorías' },
  { id: 'suppliers', name: 'Proveedores', description: 'Gestionar proveedores' },
  { id: 'warehouses', name: 'Almacenes', description: 'Gestionar almacenes' },
  { id: 'movements', name: 'Movimientos', description: 'Registrar entradas/salidas' },
  { id: 'reports', name: 'Reportes', description: 'Ver y exportar reportes' },
  { id: 'users', name: 'Usuarios', description: 'Gestionar usuarios del sistema' },
  { id: 'settings', name: 'Configuración', description: 'Configuración del sistema' },
]

// Permisos por defecto según rol
const defaultPermissions = {
  admin: systemModules.map(m => m.id), // Admin tiene todos los permisos
  manager: ['dashboard', 'products', 'products_create', 'products_edit', 'categories', 'suppliers', 'warehouses', 'movements', 'reports'],
  employee: ['dashboard', 'products', 'movements'],
}

export default function Users() {
  const { user: currentUser, isAdmin, refreshSession } = useAuth()
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState([])
  const [filteredUsers, setFilteredUsers] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const fileInputRef = useRef(null)
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'employee',
    status: 'active',
    avatar: null,
    permissions: [...defaultPermissions.employee]
  })

  // Cargar usuarios desde localStorage
  const loadUsers = () => {
    const storedUsers = getStoredUsers()
    // No mostrar contraseñas en la lista
    const usersWithoutPasswords = storedUsers.map(u => {
      const { password, ...userWithoutPassword } = u
      return userWithoutPassword
    })
    setUsers(storedUsers) // Mantener passwords internamente para operaciones
    setFilteredUsers(usersWithoutPasswords)
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers()
      setLoading(false)
    }, 500)

    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (searchQuery) {
      const filtered = users.filter(u => 
        u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setFilteredUsers(filtered)
    } else {
      setFilteredUsers(users)
    }
  }, [users, searchQuery])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => {
      const newData = { ...prev, [name]: value }
      // Si cambia el rol, actualizar permisos por defecto
      if (name === 'role') {
        newData.permissions = [...defaultPermissions[value]]
      }
      return newData
    })
  }

  // Manejar cambio de permisos
  const handlePermissionChange = (permissionId) => {
    setFormData(prev => {
      const newPermissions = prev.permissions.includes(permissionId)
        ? prev.permissions.filter(p => p !== permissionId)
        : [...prev.permissions, permissionId]
      return { ...prev, permissions: newPermissions }
    })
  }

  // Manejar imagen de perfil
  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error('La imagen no debe superar 2MB')
        return
      }
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result)
        setFormData(prev => ({ ...prev, avatar: reader.result }))
      }
      reader.readAsDataURL(file)
    }
  }

  const handleEdit = (user) => {
    setSelectedUser(user)
    setImagePreview(user.avatar || null)
    setFormData({
      fullName: user.fullName,
      email: user.email,
      password: '',
      role: user.role,
      status: user.status,
      avatar: user.avatar || null,
      permissions: user.permissions || [...defaultPermissions[user.role]]
    })
    setShowModal(true)
  }

  const handleDelete = (user) => {
    // No permitir eliminar al usuario actual
    if (user.id === currentUser?.id) {
      toast.error('No puedes eliminar tu propia cuenta')
      return
    }
    setSelectedUser(user)
    setShowDeleteDialog(true)
  }

  const confirmDelete = () => {
    deleteUserFromStorage(selectedUser.id)
    loadUsers() // Recargar lista
    toast.success('Usuario eliminado correctamente')
    setShowDeleteDialog(false)
    setSelectedUser(null)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    
    if (!formData.fullName || !formData.email) {
      toast.error('Nombre y email son requeridos')
      return
    }

    // Verificar email duplicado
    const existingUser = users.find(
      u => u.email.toLowerCase() === formData.email.toLowerCase() && u.id !== selectedUser?.id
    )
    if (existingUser) {
      toast.error('Este email ya está en uso por otro usuario')
      return
    }

    if (selectedUser) {
      // Actualizar usuario existente
      const updates = {
        fullName: formData.fullName,
        email: formData.email,
        role: formData.role,
        status: formData.status,
        avatar: formData.avatar,
        permissions: formData.role === 'admin' ? [...defaultPermissions.admin] : formData.permissions
      }
      // Solo actualizar contraseña si se proporcionó una nueva
      if (formData.password) {
        updates.password = formData.password
      }
      updateUser(selectedUser.id, updates)
      
      // Si se editó el usuario actual, refrescar la sesión
      if (selectedUser.id === currentUser?.id) {
        refreshSession()
      }
      
      toast.success('Usuario actualizado correctamente')
    } else {
      // Crear nuevo usuario
      if (!formData.password) {
        toast.error('La contraseña es requerida para nuevos usuarios')
        return
      }
      addUser({
        fullName: formData.fullName,
        email: formData.email.toLowerCase(),
        password: formData.password,
        role: formData.role,
        status: formData.status,
        avatar: formData.avatar,
        permissions: formData.role === 'admin' ? [...defaultPermissions.admin] : formData.permissions
      })
      toast.success('Usuario creado correctamente')
    }

    loadUsers() // Recargar lista
    setShowModal(false)
    setSelectedUser(null)
    setImagePreview(null)
    setFormData({ fullName: '', email: '', password: '', role: 'employee', status: 'active', avatar: null, permissions: [...defaultPermissions.employee] })
  }

  const openNewModal = () => {
    setSelectedUser(null)
    setImagePreview(null)
    setFormData({ fullName: '', email: '', password: '', role: 'employee', status: 'active', avatar: null, permissions: [...defaultPermissions.employee] })
    setShowModal(true)
  }

  const getRoleBadge = (role) => {
    const roleInfo = roles.find(r => r.value === role)
    const colorClasses = {
      primary: 'bg-primary-500/20 text-primary-400 border-primary-500/30',
      purple: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      info: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    }
    return (
      <span className={`badge ${colorClasses[roleInfo?.color || 'info']}`}>
        {roleInfo?.label || role}
      </span>
    )
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Nunca'
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) return <LoadingPage />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Usuarios</h1>
          <p className="text-gray-400 mt-1">Gestiona los usuarios del sistema</p>
        </div>
        <button onClick={openNewModal} className="btn-primary inline-flex items-center">
          <FiPlus className="mr-2" />
          Nuevo Usuario
        </button>
      </div>

      {/* Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-dark-200 rounded-2xl p-6 border border-gray-800"
      >
        <div className="relative">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Buscar por nombre o email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-11"
          />
        </div>
      </motion.div>

      {/* Users Table */}
      {filteredUsers.length === 0 ? (
        <EmptyState
          icon={FiUser}
          title="No hay usuarios"
          description={searchQuery ? 'No se encontraron usuarios con esa búsqueda' : 'Crea el primer usuario del sistema'}
          action={!searchQuery ? openNewModal : undefined}
          actionLabel="Crear Usuario"
        />
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-dark-200 rounded-2xl border border-gray-800 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-header">
                <tr>
                  <th className="text-left p-4">Usuario</th>
                  <th className="text-left p-4">Email</th>
                  <th className="text-center p-4">Rol</th>
                  <th className="text-center p-4">Estado</th>
                  <th className="text-left p-4">Último Acceso</th>
                  <th className="text-center p-4">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user, index) => (
                  <motion.tr
                    key={user.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="table-row"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {user.avatar ? (
                          <img 
                            src={user.avatar} 
                            alt={user.fullName}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-purple-600 rounded-full 
                                          flex items-center justify-center text-white font-bold">
                            {user.fullName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <span className="font-medium text-white">{user.fullName}</span>
                          {user.permissions && user.role !== 'admin' && (
                            <p className="text-xs text-gray-500">{user.permissions.length} permisos</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-gray-400">{user.email}</td>
                    <td className="p-4 text-center">{getRoleBadge(user.role)}</td>
                    <td className="p-4 text-center">
                      <span className={`badge ${user.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                        {user.status === 'active' ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="p-4 text-gray-400 text-sm">{formatDate(user.lastLogin)}</td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEdit(user)}
                          className="p-2 rounded-lg text-gray-400 hover:text-primary-400 hover:bg-dark-300 transition-colors"
                        >
                          <FiEdit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
                          className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-dark-300 transition-colors"
                          disabled={user.role === 'admin'}
                        >
                          <FiTrash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* User Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedUser ? 'Editar Usuario' : 'Nuevo Usuario'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Avatar Upload */}
          <div className="flex justify-center">
            <div className="relative">
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-24 h-24 rounded-full bg-dark-400 border-2 border-dashed border-gray-600 
                           flex items-center justify-center cursor-pointer hover:border-primary-500 
                           transition-colors overflow-hidden group"
              >
                {imagePreview ? (
                  <img src={imagePreview} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <FiUser className="w-10 h-10 text-gray-500 group-hover:text-primary-400" />
                )}
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <FiCamera className="w-6 h-6 text-white" />
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
              <p className="text-xs text-gray-500 text-center mt-2">Click para subir foto</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Nombre Completo *
              </label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Nombre completo"
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Email *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="correo@ejemplo.com"
                className="input-field"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Contraseña {selectedUser ? '(dejar vacío para mantener)' : '*'}
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              className="input-field"
              required={!selectedUser}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Rol
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="select-field"
              >
                {roles.map(role => (
                  <option key={role.value} value={role.value}>{role.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Estado
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="select-field"
              >
                <option value="active">Activo</option>
                <option value="inactive">Inactivo</option>
              </select>
            </div>
          </div>

          {/* Permisos - Solo mostrar si no es admin */}
          {formData.role !== 'admin' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">
                <FiShield className="inline mr-2" />
                Permisos del Usuario
              </label>
              <p className="text-xs text-gray-500 mb-3">
                Selecciona los módulos a los que tendrá acceso este usuario
              </p>
              <div className="bg-dark-400 rounded-xl p-4 max-h-64 overflow-y-auto border border-gray-700">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {systemModules.map(module => (
                    <label 
                      key={module.id}
                      className={`flex items-start gap-3 p-2 rounded-lg cursor-pointer transition-colors
                                  ${formData.permissions.includes(module.id) 
                                    ? 'bg-primary-500/10 border border-primary-500/30' 
                                    : 'hover:bg-dark-300 border border-transparent'}`}
                    >
                      <input
                        type="checkbox"
                        checked={formData.permissions.includes(module.id)}
                        onChange={() => handlePermissionChange(module.id)}
                        className="mt-1 w-4 h-4 rounded border-gray-600 bg-dark-300 
                                   text-primary-500 focus:ring-primary-500"
                      />
                      <div className="flex-1">
                        <span className={`text-sm font-medium ${
                          formData.permissions.includes(module.id) ? 'text-white' : 'text-gray-300'
                        }`}>
                          {module.name}
                        </span>
                        <p className="text-xs text-gray-500">{module.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {formData.permissions.length} permisos seleccionados
              </p>
            </div>
          )}

          {formData.role === 'admin' && (
            <div className="bg-primary-500/10 border border-primary-500/30 rounded-xl p-4">
              <div className="flex items-center gap-2 text-primary-400">
                <FiShield />
                <span className="font-medium">Acceso Total</span>
              </div>
              <p className="text-sm text-gray-400 mt-1">
                Los administradores tienen acceso a todos los módulos del sistema.
              </p>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-700">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              {selectedUser ? 'Actualizar' : 'Crear'} Usuario
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={confirmDelete}
        title="Eliminar Usuario"
        message={`¿Estás seguro de eliminar a "${selectedUser?.fullName}"?`}
        confirmText="Eliminar"
        type="danger"
      />
    </div>
  )
}
