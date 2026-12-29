# Point of Sale (POS) & E-commerce
## Sistema Híbrido de Punto de Venta y Comercio Electrónico
Se recomienda leer este documento en formato prevew (Markdown)





#### API REST para centralizar las operaciones de venta de una tienda física y un comercio electrónico, con gestión de inventario, pedidos, pagos y caja.

---

## Índice

- [¿Qué hace nuestra aplicación?](#qué-hace-nuestra-aplicación)
- [Acciones según el rol](#acciones-según-el-rol)
  - [Administrador (ADMIN)](#administrador-admin)
  - [Cajero (CASHIER)](#cajero-cashier)
  - [Cliente (CUSTOMER)](#cliente-customer)
- [Infraestructura tecnológica](#infraestructura-tecnológica)
- [Estado de la integración MockPay](#estado-de-la-integración-mockpay)
- [Estrategia de desarrollo](#estrategia-de-desarrollo)
- [Diagrama entidad-relación](#diagrama-entidad-relación)
- [Instalación y ejecución](#instalación-y-ejecución)
  - [Requisitos previos](#requisitos-previos)
  - [Preparación del proyecto](#preparación-del-proyecto)
  - [Base de datos](#base-de-datos)
  - [Ejecutar la aplicación](#ejecutar-la-aplicación)
  - [Demo desplegada](#demo-desplegada)

---

## ¿Qué hace nuestra aplicación?

POS & E-commerce es un sistema backend que centraliza las operaciones de un negocio que vende productos tanto en una tienda física como a través de internet. Su objetivo es mantener sincronizados el catálogo, los precios y el inventario de ambos canales, permitiendo gestionar ventas presenciales, pedidos en línea y pedidos provenientes de redes sociales desde una misma plataforma. También incorpora autenticación por roles, control de pagos, reservas temporales de inventario y administración de caja.

El sistema conecta las actividades de administradores, cajeros y clientes mediante permisos específicos. Mientras el administrador controla el negocio y sus operaciones, el cajero gestiona las ventas presenciales y los pedidos manuales, y el cliente puede consultar el catálogo, realizar compras y revisar sus pedidos. De esta manera, cada operación actualiza la información correspondiente y mantiene la trazabilidad de las ventas, los pedidos, los pagos y las existencias.

## Acciones según el rol

### Administrador (ADMIN)

- Crear y gestionar usuarios internos (administradores y cajeros).
- Crear y actualizar categorías y productos.
- Gestionar inventario y consultar información interna del catálogo.
- Consultar y administrar pedidos, incluyendo sus estados logísticos.
- Registrar y verificar pagos externos cuando corresponda.
- Abrir y cerrar caja, consultar el historial y realizar conciliaciones.
- Consultar las ventas y operaciones del negocio.

### Cajero (CASHIER)

- Consultar productos y disponibilidad.
- Registrar ventas presenciales mediante el punto de venta (POS).
- Registrar pedidos manuales provenientes de redes sociales.
- Consultar pedidos.
- Confirmar pagos externos de pedidos manuales.
- Cancelar pedidos manuales pendientes.
- Consultar las ventas y participar en las operaciones de caja autorizadas.

### Cliente (CUSTOMER)

- Crear una cuenta e iniciar sesión.
- Consultar el catálogo de productos disponibles.
- Registrar y utilizar sus direcciones de entrega.
- Crear pedidos en línea.
- Realizar pagos mediante la pasarela MockPay.
- Consultar sus propios pedidos y compras.

## Infraestructura tecnológica

La infraestructura del proyecto se construyó aplicando los conocimientos adquiridos durante la formación en FUNVAL. Utilizamos **Node.js, TypeScript y NestJS** para desarrollar una API REST modular, organizada mediante módulos, controladores, servicios y DTOs. Aprovechamos el sistema de decoradores de NestJS para configurar rutas, componentes y comportamientos de la aplicación, junto con mecanismos de validación mediante Pipes y DTOs. Para proteger los recursos implementamos autenticación con **Passport y JWT**, autorización mediante **Guards** y control de acceso basado en roles. También aplicamos hashing de contraseñas con `bcryptjs`, manejo de excepciones HTTP y documentación de endpoints mediante **Swagger/OpenAPI**. La persistencia se implementó con **PostgreSQL y Prisma ORM**, utilizando relaciones, restricciones y transacciones para mantener la integridad de los datos.

Adicionalmente, incorporamos herramientas y mecanismos complementarios para completar la solución y llevarla a un entorno funcional. Utilizamos **Prisma Migrate** para gestionar las migraciones, **Supabase** como proveedor de PostgreSQL y **Render** para desplegar la API. Integramos **MockPay Sandbox** mediante comunicación Backend-to-Backend, checkout alojado y webhooks para procesar notificaciones de pago. También utilizamos `@nestjs/schedule` para automatizar la expiración de reservas de inventario, variables de entorno para gestionar la configuración y **Git/GitHub** para el control de versiones.

## Estado de la integración MockPay

El flujo de pago online crea una intención en MockPay y devuelve su `checkout_url`. La confirmación del pedido se realiza mediante `POST /payments/mockpay/webhook`; la redirección del checkout no se usa como confirmación de pago.

Inicialmente, MockPay enviaba la notificación al endpoint webhook, pero la aplicación respondía HTTP 400 porque cinco propiedades adicionales del payload real no estaban declaradas en `MockPayWebhookDto`. Se incorporaron los campos observados al DTO y se volvió a desplegar la corrección.

En una operación controlada en producción se verificó que MockPay envió el evento `payment.succeeded`, el backend aceptó el payload y respondió HTTP 200. La consulta posterior confirmó el pedido como `PAID`, el pago como `SUCCEEDED` y la reserva de inventario como `CONSUMED`.

Para aceptar el payload observado, `MockPayWebhookDto` reconoce `card_brand`, `last4`, `customer_phone`, `customer_address` y `customer_zip` como campos opcionales de texto. La validación global conserva `whitelist: true` y `forbidNonWhitelisted: true`. La instrumentación temporal del webhook registra correlación, resultado y estructura de campos sin guardar valores personales o financieros.

La verificación cubrió el flujo exitoso. El evento `payment.failed` todavía no cuenta con una prueba completa documentada. Tampoco se ha confirmado en la documentación disponible de MockPay un mecanismo criptográfico para autenticar el webhook; esta limitación permanece abierta. El detalle de la auditoría y la evidencia de la sesión están en [`Docu/09.0_audit.md`](Docu/09.0_audit.md) y [`Docu/10.0_log.md`](Docu/10.0_log.md).

## Estrategia de desarrollo

Durante el desarrollo de este proyecto en FUNVAL fui construyendo un estilo de trabajo basado en la planificación y la documentación previa a la implementación. Antes de comenzar a escribir código, organicé una carpeta de documentación técnica llamada `Docu`, que acompaña al proyecto y en la que definí progresivamente el stack tecnológico, los requisitos, las reglas de negocio, las entidades, las relaciones, la normalización de la base de datos, la arquitectura y las etapas de implementación.

Esta forma de trabajar me permitió comprender el problema antes de resolverlo, anticipar decisiones importantes y mantener una referencia clara durante el desarrollo. También separé la documentación técnica compartible de la información privada de infraestructura y credenciales. Considero que este proceso es uno de los aprendizajes más importantes que me llevo del curso: desarrollar software no consiste únicamente en escribir código, sino también en analizar, diseñar, justificar y documentar las decisiones que lo hacen funcionar.

## Diagrama entidad-relación

El modelo entidad-relación está compuesto por **11 entidades (tablas)**: Usuario, Dirección, Categoría, Producto, Venta, Detalle de venta, Pedido, Detalle de pedido, Reserva de inventario, Pago y Caja. Estas entidades se relacionan mediante claves primarias y foráneas, conectando usuarios con sus direcciones, ventas, pedidos y cajas; categorías con productos; ventas y pedidos con sus respectivos detalles; y pedidos con sus reservas de inventario y pagos. De esta manera, el modelo organiza las principales operaciones del sistema y mantiene la integridad y trazabilidad de la información.

**Convención de nomenclatura:** aunque la documentación descriptiva está redactada en español, todo el proyecto utiliza el inglés como idioma estándar para los nombres de las tablas, entidades, atributos y elementos del código. Esta decisión busca mantener una nomenclatura uniforme, facilitar la comprensión técnica y favorecer la estandarización del proyecto en un contexto internacional.

El siguiente diagrama representa las entidades, sus atributos, las claves primarias (PK), las claves foráneas (FK) y las cardinalidades del modelo de datos.

```mermaid
erDiagram
    User ||--o{ Address : tiene
    Category ||--o{ Product : clasifica

    User ||--o{ Sale : registra
    CashRegister ||--o{ Sale : contiene
    Sale ||--|{ SaleItem : incluye
    Product ||--o{ SaleItem : aparece_en

    User o|--o{ Order : realiza
    User o|--o{ Order : registra_manualmente
    Order ||--|{ OrderItem : contiene
    Product ||--o{ OrderItem : aparece_en
    OrderItem ||--o| InventoryReservation : genera

    Order ||--o{ Payment : tiene
    User o|--o{ Payment : verifica

    User ||--o{ CashRegister : abre
    User o|--o{ CashRegister : cierra

    User {
        UUID id PK
        String email UK
        String passwordHash
        UserRole role
    }

    Address {
        UUID id PK
        UUID userId FK
        String recipient
        String phone
        String address
        String addressReference
    }

    Category {
        UUID id PK
        String name UK
        String description
    }

    Product {
        UUID id PK
        UUID categoryId FK
        String name
        String description
        Decimal acquisitionCost
        Decimal salePrice
        Int stock
        Boolean isActive
    }

    Sale {
        UUID id PK
        UUID userId FK
        UUID cashRegisterId FK
        Decimal total
        PaymentMethod paymentMethod
        DateTime createdAt
    }

    SaleItem {
        UUID id PK
        UUID saleId FK
        UUID productId FK
        Int quantity
        Decimal unitPrice
    }

    Order {
        UUID id PK
        UUID userId FK
        UUID createdById FK
        OrderStatus status
        OrderSource source
        String recipient
        String phone
        String deliveryAddress
        String deliveryReferences
        Decimal total
        DateTime createdAt
    }

    OrderItem {
        UUID id PK
        UUID orderId FK
        UUID productId FK
        Int quantity
        Decimal unitPrice
    }

    InventoryReservation {
        UUID id PK
        UUID orderItemId FK, UK
        Int quantity
        ReservationStatus status
        DateTime createdAt
        DateTime expiresAt
    }

    Payment {
        UUID id PK
        UUID orderId FK
        UUID verifiedById FK
        PaymentProvider provider
        PaymentMethod method
        PaymentStatus status
        Decimal amount
        String currency
        String externalTransactionId UK
        String checkoutUrl
        String failureReason
        DateTime createdAt
        DateTime notificationReceivedAt
        DateTime verifiedAt
    }

    CashRegister {
        UUID id PK
        UUID openedById FK
        UUID closedById FK
        Decimal openingAmount
        Decimal closingAmount
        Decimal expectedCash
        Decimal difference
        DateTime openedAt
        DateTime closedAt
    }
```

## Instalación y ejecución

### Requisitos previos

Antes de comenzar, asegúrate de tener instalado:

- **Node.js** 20 o superior.
- **npm**.
- Acceso a una base de datos **PostgreSQL**.

### Preparación del proyecto

Clona el repositorio e instala las dependencias:

```bash
git clone https://github.com/DocGus/FUNVAL_MVP_Ecommerce-POS.git
cd FUNVAL_MVP_Ecommerce-POS
npm install
```

Crea el archivo de variables de entorno a partir del ejemplo:

```bash
cp .env.example .env
```

Configura en `.env` los valores correspondientes a la conexión con PostgreSQL, JWT y MockPay.

> **Importante:** las credenciales reales deben mantenerse privadas. No deben compartirse ni subirse al repositorio.

### Base de datos

Aplica las migraciones para preparar la estructura de PostgreSQL:

```bash
npx prisma migrate deploy
```

Genera el cliente de Prisma:

```bash
npx prisma generate
```

La base de datos de demostración desplegada ya cuenta con datos iniciales. Para un entorno local, se pueden cargar los datos de prueba mediante el seed del proyecto.

### Ejecutar la aplicación

Inicia el servidor en modo desarrollo:

```bash
npm run start:dev
```

Una vez iniciado, podrás acceder a los siguientes recursos:

| Recurso | URL |
|---|---|
| API local | `http://localhost:3000` |
| Swagger local | `http://localhost:3000/docs` |

### Demo desplegada

La API también se encuentra desplegada en Render y puede consultarse desde los siguientes enlaces:

| Recurso | Enlace |
|---|---|
| **API desplegada** | [funval-mvp-ecommerce-pos.onrender.com](https://funval-mvp-ecommerce-pos.onrender.com) |
| **Documentación Swagger** | [Abrir Swagger UI](https://funval-mvp-ecommerce-pos.onrender.com/docs) |

---

**Proyecto final de Backend — FUNVAL**
