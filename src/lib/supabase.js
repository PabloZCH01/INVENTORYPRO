import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'YOUR_SUPABASE_URL'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ==================== AUTH FUNCTIONS ====================
export const authService = {
  // Sign up
  async signUp(email, password, userData) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: userData
      }
    })
    if (error) throw error
    return data
  },

  // Sign in
  async signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    if (error) throw error
    return data
  },

  // Sign out
  async signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },

  // Get current user
  async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser()
    return user
  },

  // Get session
  async getSession() {
    const { data: { session } } = await supabase.auth.getSession()
    return session
  },

  // Listen to auth changes
  onAuthStateChange(callback) {
    return supabase.auth.onAuthStateChange(callback)
  }
}

// ==================== PRODUCTS FUNCTIONS ====================
export const productService = {
  // Get all products
  async getAll(filters = {}) {
    let query = supabase
      .from('products')
      .select('*, categories(name), suppliers(name), warehouses(name)')
      .order('created_at', { ascending: false })

    if (filters.search) {
      query = query.or(`name.ilike.%${filters.search}%,code.ilike.%${filters.search}%,barcode.ilike.%${filters.search}%`)
    }

    if (filters.category_id) {
      query = query.eq('category_id', filters.category_id)
    }

    if (filters.warehouse_id) {
      query = query.eq('warehouse_id', filters.warehouse_id)
    }

    if (filters.status) {
      if (filters.status === 'low_stock') {
        query = query.lte('stock', supabase.rpc('get_min_stock'))
      } else if (filters.status === 'out_of_stock') {
        query = query.eq('stock', 0)
      } else if (filters.status === 'in_stock') {
        query = query.gt('stock', 0)
      }
    }

    const { data, error } = await query
    if (error) throw error
    return data
  },

  // Get single product
  async getById(id) {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(name), suppliers(name), warehouses(name)')
      .eq('id', id)
      .single()
    if (error) throw error
    return data
  },

  // Create product
  async create(product) {
    const { data, error } = await supabase
      .from('products')
      .insert([product])
      .select()
      .single()
    if (error) throw error
    return data
  },

  // Update product
  async update(id, updates) {
    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  // Delete product
  async delete(id) {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
    if (error) throw error
  },

  // Get low stock products
  async getLowStock() {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .lte('stock', supabase.raw('min_stock'))
    if (error) throw error
    return data
  }
}

// ==================== CATEGORIES FUNCTIONS ====================
export const categoryService = {
  async getAll() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name')
    if (error) throw error
    return data
  },

  async create(category) {
    const { data, error } = await supabase
      .from('categories')
      .insert([category])
      .select()
      .single()
    if (error) throw error
    return data
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async delete(id) {
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
    if (error) throw error
  }
}

// ==================== SUPPLIERS FUNCTIONS ====================
export const supplierService = {
  async getAll() {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('name')
    if (error) throw error
    return data
  },

  async create(supplier) {
    const { data, error } = await supabase
      .from('suppliers')
      .insert([supplier])
      .select()
      .single()
    if (error) throw error
    return data
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('suppliers')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async delete(id) {
    const { error } = await supabase
      .from('suppliers')
      .delete()
      .eq('id', id)
    if (error) throw error
  }
}

// ==================== MOVEMENTS FUNCTIONS ====================
export const movementService = {
  async getAll(filters = {}) {
    let query = supabase
      .from('movements')
      .select('*, products(name, code), warehouses:warehouse_id(name), warehouse_to:warehouse_to_id(name)')
      .order('created_at', { ascending: false })

    if (filters.type) {
      query = query.eq('type', filters.type)
    }

    if (filters.product_id) {
      query = query.eq('product_id', filters.product_id)
    }

    if (filters.warehouse_id) {
      query = query.eq('warehouse_id', filters.warehouse_id)
    }

    if (filters.startDate) {
      query = query.gte('created_at', filters.startDate)
    }

    if (filters.endDate) {
      query = query.lte('created_at', filters.endDate)
    }

    if (filters.limit) {
      query = query.limit(filters.limit)
    }

    const { data, error } = await query
    if (error) throw error
    return data
  },

  async create(movement) {
    const { data, error } = await supabase
      .from('movements')
      .insert([movement])
      .select()
      .single()
    if (error) throw error

    // Update product stock
    const product = await productService.getById(movement.product_id)
    const newStock = movement.type === 'entrada' 
      ? product.stock + movement.quantity 
      : movement.type === 'salida'
      ? product.stock - movement.quantity
      : product.stock // transferencia no cambia stock total

    await productService.update(movement.product_id, { stock: newStock })

    return data
  }
}

// ==================== WAREHOUSES FUNCTIONS ====================
export const warehouseService = {
  async getAll() {
    const { data, error } = await supabase
      .from('warehouses')
      .select('*')
      .order('name')
    if (error) throw error
    return data
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('warehouses')
      .select('*')
      .eq('id', id)
      .single()
    if (error) throw error
    return data
  },

  async create(warehouse) {
    const { data, error } = await supabase
      .from('warehouses')
      .insert([warehouse])
      .select()
      .single()
    if (error) throw error
    return data
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('warehouses')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async delete(id) {
    const { error } = await supabase
      .from('warehouses')
      .delete()
      .eq('id', id)
    if (error) throw error
  },

  async getStats(warehouseId) {
    const { data, error } = await supabase
      .from('products')
      .select('id, stock, purchase_price')
      .eq('warehouse_id', warehouseId)
    if (error) throw error
    
    const totalProducts = data?.length || 0
    const totalStock = data?.reduce((acc, p) => acc + (p.stock || 0), 0) || 0
    const totalValue = data?.reduce((acc, p) => acc + ((p.stock || 0) * (p.purchase_price || 0)), 0) || 0
    
    return { totalProducts, totalStock, totalValue }
  }
}

// ==================== USERS FUNCTIONS ====================
export const userService = {
  async getAll() {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single()
    if (error) throw error
    return data
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  }
}

// ==================== DASHBOARD STATS ====================
export const statsService = {
  async getDashboardStats() {
    const [products, movements, lowStock] = await Promise.all([
      supabase.from('products').select('id, stock, purchase_price, sale_price'),
      supabase.from('movements').select('*').order('created_at', { ascending: false }).limit(30),
      supabase.from('products').select('*').lte('stock', 10)
    ])

    const totalProducts = products.data?.length || 0
    const totalStock = products.data?.reduce((acc, p) => acc + (p.stock || 0), 0) || 0
    const inventoryValue = products.data?.reduce((acc, p) => acc + ((p.stock || 0) * (p.purchase_price || 0)), 0) || 0
    const potentialRevenue = products.data?.reduce((acc, p) => acc + ((p.stock || 0) * (p.sale_price || 0)), 0) || 0
    const lowStockCount = lowStock.data?.length || 0

    return {
      totalProducts,
      totalStock,
      inventoryValue,
      potentialRevenue,
      lowStockCount,
      recentMovements: movements.data || []
    }
  },

  async getChartData() {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const { data, error } = await supabase
      .from('movements')
      .select('*')
      .gte('created_at', thirtyDaysAgo.toISOString())
      .order('created_at')

    if (error) throw error

    // Group by date
    const grouped = data.reduce((acc, movement) => {
      const date = new Date(movement.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
      if (!acc[date]) {
        acc[date] = { date, entradas: 0, salidas: 0 }
      }
      if (movement.type === 'entrada') {
        acc[date].entradas += movement.quantity
      } else {
        acc[date].salidas += movement.quantity
      }
      return acc
    }, {})

    return Object.values(grouped)
  }
}

// ==================== STORAGE SERVICE ====================
export const storageService = {
  // Check if storage bucket exists
  async checkBucketExists() {
    try {
      const { data, error } = await supabase.storage.getBucket('product-images')
      return !error && data
    } catch {
      return false
    }
  },

  // Convert file to Base64
  fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  },

  // Upload product image - tries Supabase first, falls back to Base64
  async uploadProductImage(file, productCode) {
    try {
      // First try Supabase Storage
      const fileExt = file.name.split('.').pop()
      const fileName = `${productCode}-${Date.now()}.${fileExt}`
      const filePath = `products/${fileName}`

      const { data, error } = await supabase.storage
        .from('product-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        })

      if (error) {
        console.warn('Supabase Storage not available, using Base64:', error.message)
        // Fallback to Base64
        const base64 = await this.fileToBase64(file)
        return base64
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath)

      return publicUrl
    } catch (error) {
      console.warn('Error with Supabase Storage, using Base64:', error.message)
      // Fallback to Base64
      const base64 = await this.fileToBase64(file)
      return base64
    }
  },

  // Delete product image (only works for Supabase URLs, not Base64)
  async deleteProductImage(imageUrl) {
    try {
      if (!imageUrl) return
      
      // Skip if it's a Base64 string
      if (imageUrl.startsWith('data:')) return

      // Extract file path from URL
      const urlParts = imageUrl.split('/product-images/')
      if (urlParts.length < 2) return

      const filePath = urlParts[1]

      const { error } = await supabase.storage
        .from('product-images')
        .remove([filePath])

      if (error) {
        console.warn('Could not delete image from storage:', error.message)
      }
    } catch (error) {
      console.warn('Error deleting image:', error.message)
    }
  },

  // Check if URL is Base64
  isBase64(str) {
    return str && str.startsWith('data:')
  }
}

// ==================== ACTIVITY LOG ====================
export const activityService = {
  async log(action, details) {
    const user = await authService.getCurrentUser()
    const { error } = await supabase
      .from('activity_logs')
      .insert([{
        user_id: user?.id,
        action,
        details,
        created_at: new Date().toISOString()
      }])
    if (error) console.error('Error logging activity:', error)
  },

  async getAll(limit = 50) {
    const { data, error } = await supabase
      .from('activity_logs')
      .select('*, users(full_name, email)')
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return data
  }
}
