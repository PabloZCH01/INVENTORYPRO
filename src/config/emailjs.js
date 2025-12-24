// Configuración de EmailJS para envío de correos reales
// 
// INSTRUCCIONES DE CONFIGURACIÓN:
// ================================
// 
// 1. Ve a https://www.emailjs.com/ y crea una cuenta gratuita
// 
// 2. En el dashboard, ve a "Email Services" y agrega un servicio:
//    - Selecciona "Gmail" (o tu proveedor preferido)
//    - Conecta tu cuenta de Gmail
//    - Copia el "Service ID" (ej: service_xxxxxx)
// 
// 3. Ve a "Email Templates" y crea una nueva plantilla:
//    - Nombre: "Password Recovery" 
//    - Asunto: Código de Verificación - InventoryPro
//    - Contenido:
//      ----------------------------------------
//      Hola {{to_name}},
//      
//      Has solicitado recuperar tu contraseña en InventoryPro.
//      
//      Tu código de verificación es:
//      
//      {{verification_code}}
//      
//      Este código expira en 5 minutos.
//      
//      Si no solicitaste este código, ignora este mensaje.
//      
//      Saludos,
//      Equipo InventoryPro
//      ----------------------------------------
//    - Copia el "Template ID" (ej: template_xxxxxx)
// 
// 4. Ve a "Account" > "General" y copia tu "Public Key"
// 
// 5. Reemplaza los valores a continuación con tus credenciales:

export const EMAILJS_CONFIG = {
  // ⚠️ IMPORTANTE: Reemplaza estos valores con los tuyos de EmailJS
  SERVICE_ID: 'TU_SERVICE_ID',      // Ej: 'service_abc123'
  TEMPLATE_ID: 'TU_TEMPLATE_ID',    // Ej: 'template_xyz789'
  PUBLIC_KEY: 'TU_PUBLIC_KEY',      // Ej: 'abcdefghijk123456'
  
  // Configuración del remitente (opcional, para la plantilla)
  FROM_NAME: 'InventoryPro',
  REPLY_TO: 'noreply@inventorypro.com'
}

// Función para verificar si EmailJS está configurado
export const isEmailJSConfigured = () => {
  return (
    EMAILJS_CONFIG.SERVICE_ID !== 'TU_SERVICE_ID' &&
    EMAILJS_CONFIG.TEMPLATE_ID !== 'TU_TEMPLATE_ID' &&
    EMAILJS_CONFIG.PUBLIC_KEY !== 'TU_PUBLIC_KEY'
  )
}
