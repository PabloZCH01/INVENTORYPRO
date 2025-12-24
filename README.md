# InventoryPro - Sistema de Inventario

Un sistema de gestión de inventario moderno, profesional y completo desarrollado con React, Vite, Tailwind CSS y Supabase.

![InventoryPro](https://via.placeholder.com/800x400/1e293b/6366f1?text=InventoryPro)

## ✨ Características

### 📦 Gestión de Productos
- Crear, editar y eliminar productos
- Vista en cuadrícula y lista
- Búsqueda avanzada por nombre, código o código de barras
- Filtrado por categoría y estado
- Ordenamiento múltiple
- Carga de imágenes de productos
- Generación automática de códigos

### 📊 Dashboard Interactivo
- Estadísticas en tiempo real
- Gráficos de movimientos de inventario
- Distribución por categorías
- Productos más vendidos
- Alertas de stock bajo
- Actividad reciente

### 📈 Movimientos de Inventario
- Registro de entradas y salidas
- Historial completo de movimientos
- Actualización automática de stock
- Referencia a documentos

### 🏷️ Categorías y Proveedores
- Gestión completa de categorías
- Gestión de proveedores con información de contacto
- Asignación a productos

### 📋 Reportes
- Reportes de inventario actual
- Reportes de movimientos
- Valorización del inventario
- Productos con stock bajo
- Exportación a Excel y PDF
- Gráficos interactivos

### 👥 Gestión de Usuarios
- Roles: Admin, Gerente, Empleado
- Activación/desactivación de cuentas
- Historial de acceso

### 📝 Registro de Actividad
- Historial completo de acciones
- Filtrado por tipo de actividad
- Timeline visual

### ⚙️ Configuración
- Perfil de usuario
- Notificaciones personalizables
- Tema claro/oscuro
- Configuración del sistema

## 🚀 Instalación

### Prerrequisitos
- Node.js 18+
- npm o yarn
- Cuenta en [Supabase](https://supabase.com)

### Pasos

1. **Clonar o descargar el proyecto**

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar Supabase**

   a. Crea un proyecto en [Supabase](https://supabase.com)
   
   b. Ve al SQL Editor y ejecuta el contenido del archivo `supabase-schema.sql`
   
   c. Copia el archivo `.env.example` a `.env`:
   ```bash
   cp .env.example .env
   ```
   
   d. Edita `.env` con tus credenciales de Supabase:
   ```
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-anon-key
   ```
   
   Encuentra estas credenciales en: Settings > API en tu dashboard de Supabase.

4. **Crear usuario de prueba en Supabase**
   
   Ve a Authentication > Users y crea un usuario de prueba.

5. **Iniciar el servidor de desarrollo**
```bash
npm run dev
```

6. **Abrir en el navegador**
   
   Visita `http://localhost:3000`

## 🛠️ Tecnologías

- **Frontend**
  - React 18
  - Vite 5
  - React Router 6
  - Tailwind CSS 3
  - Framer Motion
  - Recharts (gráficos)
  - React Icons
  - React Hot Toast

- **Backend**
  - Supabase (PostgreSQL + Auth + Storage)

- **Exportación**
  - xlsx (Excel)
  - jspdf (PDF)

## 📁 Estructura del Proyecto

```
sistema-inventario-pro/
├── src/
│   ├── components/
│   │   ├── Layout/
│   │   │   ├── Layout.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── Header.jsx
│   │   └── UI/
│   │       ├── Modal.jsx
│   │       ├── ConfirmDialog.jsx
│   │       ├── EmptyState.jsx
│   │       ├── LoadingSpinner.jsx
│   │       └── StatsCard.jsx
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── ThemeContext.jsx
│   ├── lib/
│   │   └── supabase.js
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Products.jsx
│   │   ├── NewProduct.jsx
│   │   ├── EditProduct.jsx
│   │   ├── Movements.jsx
│   │   ├── Categories.jsx
│   │   ├── Suppliers.jsx
│   │   ├── Reports.jsx
│   │   ├── Users.jsx
│   │   ├── ActivityLog.jsx
│   │   └── Settings.jsx
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── supabase-schema.sql
├── .env.example
├── package.json
├── vite.config.js
├── tailwind.config.js
└── README.md
```

## 🔒 Roles y Permisos

| Función | Admin | Gerente | Empleado |
|---------|:-----:|:-------:|:--------:|
| Ver Dashboard | ✅ | ✅ | ✅ |
| Ver Productos | ✅ | ✅ | ✅ |
| Crear/Editar Productos | ✅ | ✅ | ❌ |
| Eliminar Productos | ✅ | ❌ | ❌ |
| Gestionar Movimientos | ✅ | ✅ | ✅ |
| Ver Reportes | ✅ | ✅ | ❌ |
| Gestionar Usuarios | ✅ | ❌ | ❌ |
| Configuración | ✅ | ✅ | ❌ |

## 📱 Responsive Design

El sistema está optimizado para:
- 💻 Desktop (1200px+)
- 💻 Laptop (1024px - 1199px)
- 📱 Tablet (768px - 1023px)
- 📱 Mobile (< 768px)

## 🎨 Personalización

### Colores
Edita `tailwind.config.js` para cambiar los colores principales:

```javascript
colors: {
  primary: {
    // Cambia estos valores
    500: '#6366f1',
    600: '#4f46e5',
    // ...
  }
}
```

### Logo y Nombre
Edita `src/components/Layout/Sidebar.jsx` para cambiar el logo y nombre de la aplicación.

## 📄 Licencia

MIT License - Libre para uso personal y comercial.

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor, abre un issue primero para discutir los cambios.

## 📧 Soporte

Si tienes preguntas o necesitas ayuda, abre un issue en el repositorio.

---

Desarrollado con ❤️ usando React + Supabase
