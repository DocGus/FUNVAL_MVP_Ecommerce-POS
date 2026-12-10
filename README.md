# POS & E-commerce API

## Documentación y prueba de endpoints

La API REST del sistema POS & E-commerce cuenta con documentación interactiva generada mediante **Swagger / OpenAPI**, que permite consultar los endpoints disponibles, conocer los parámetros requeridos, revisar los modelos de datos y ejecutar solicitudes HTTP directamente desde el navegador.

Para acceder a la documentación, abre la siguiente dirección:

**Swagger UI:** https://funval-mvp-ecommerce-pos.onrender.com/docs

### ¿Cómo probar los endpoints?

1. Abre la dirección de Swagger UI en tu navegador.
2. Explora los módulos disponibles para identificar los endpoints de cada funcionalidad.
3. Selecciona el endpoint que deseas probar.
4. Haz clic en **Try it out**.
5. Completa los parámetros y el cuerpo de la solicitud cuando sean necesarios.
6. Haz clic en **Execute** para ejecutar la operación.
7. Revisa el código de respuesta HTTP y el contenido devuelto por la API.

### Autenticación

Los endpoints protegidos requieren autenticación mediante JWT.

1. Ejecuta el endpoint de inicio de sesión (`POST /auth/login`).
    {
          "email": "admin@pos.local",
          "password": "Admin123!"
    }
2. Copia el token JWT recibido en la respuesta.
3. Haz clic en **Authorize** en Swagger UI.
4. Introduce el token según el formato solicitado por Swagger.
5. Confirma la autorización y ejecuta los endpoints protegidos según los permisos del usuario.

**Nota:** La API está desplegada en Render y conectada a PostgreSQL en Supabase. Las operaciones ejecutadas desde Swagger sobre el entorno desplegado afectan los datos persistidos en la base de datos.