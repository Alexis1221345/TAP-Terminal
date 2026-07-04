# TAP Terminal — Sistema de Gestión

Sistema de administración desarrollado como examen de admisión para **Grupo TAP Terminal, Manzanillo, Colima**.

Desarrollado por: **Alexis Morfin**

---

## Credenciales de acceso

| Usuario           | Contraseña   | Nombre          | Acceso            |
|-------------------|--------------|-----------------|-------------------|
| `admin@tap.com`   | `Alexis0912` | Alexis Morfin   | Todos los módulos |
| `alexis@tap.com`  | `Alexis0912` | Alexis Morfin   | Todos los módulos |

---

## Estructura del repositorio

```
Trabajo Manzanillo/
├── tap-backend/      # API REST — Laravel 11 + PHP 8.3 + MongoDB
└── tap-frontend/     # SPA — Angular 19 + Angular Material
```

---

## Stack tecnológico

### Backend
| Tecnología | Versión | Función |
|---|---|---|
| PHP | 8.3 | Lenguaje base |
| Laravel | 13.x | Framework principal |
| MongoDB | 7.x | Base de datos NoSQL |
| `mongodb/laravel-mongodb` | 5.8 | Driver Eloquent para MongoDB |
| `tymon/jwt-auth` | 2.3 | Autenticación JSON Web Token |
| `darkaonline/l5-swagger` | 11.1 | Documentación OpenAPI 3.0 |
| `barryvdh/laravel-dompdf` | 3.1 | Generación de PDFs |
| `openspout/openspout` | 5.7 | Exportación a Excel (XLSX) |

### Frontend
| Tecnología | Versión | Función |
|---|---|---|
| Angular | 19 | Framework SPA |
| Angular Material | 19 | Componentes UI |
| TypeScript | 5.7 | Lenguaje tipado |
| RxJS | 7.8 | Programación reactiva |
| Angular Signals | built-in | Estado reactivo sin NgRx |

---

## Instalación y puesta en marcha

### Requisitos previos
- PHP 8.3+ con extensión `mongodb`
- Composer
- Node.js 20+
- MongoDB 7 corriendo en `localhost:27017`

### Backend

```bash
cd tap-backend
composer install
cp .env.example .env          # ajustar variables de entorno
php artisan key:generate
php artisan jwt:secret
php artisan db:seed           # crea perfil Administrador y usuario inicial
php artisan serve             # corre en http://localhost:8000
```

Variables clave en `.env`:
```env
DB_CONNECTION=mongodb
DB_HOST=127.0.0.1
DB_PORT=27017
DB_DATABASE=tap_terminal
CACHE_STORE=file
SESSION_DRIVER=file
FRONTEND_URL=http://localhost:4200
JWT_SECRET=<generado con jwt:secret>
```

### Frontend

```bash
cd tap-frontend
npm install
ng serve                      # corre en http://localhost:4200
```

---

## Arquitectura del backend

```
app/
├── Http/
│   ├── Controllers/Api/
│   │   ├── AuthController.php       # Login, logout, recuperar contraseña, perfil
│   │   ├── ProductController.php    # CRUD productos + exportar PDF/Excel
│   │   ├── UserController.php       # CRUD usuarios + foto + exportar PDF/Excel
│   │   └── ProfileController.php    # CRUD perfiles + exportar PDF/Excel
│   └── Middleware/
│       └── RequireSection.php       # Control de acceso por sección
├── Models/
│   ├── User.php                     # Extiende MongoDBAuth\User + JWTSubject
│   ├── Product.php                  # Modelo MongoDB
│   ├── Profile.php                  # Modelo MongoDB
│   └── AuditLog.php                 # Bitácora de cambios
└── Services/
    ├── AuditService.php             # Registra eventos en audit_logs
    ├── CodeGeneratorService.php     # Genera códigos PROD-XXXX, USR-XXXX, PROF-XXXX
    └── ExportService.php            # PDF con DomPDF, Excel con OpenSpout
```

---

## Colecciones MongoDB

### `users`
```json
{
  "_id": "ObjectId",
  "code": "USR-0001",
  "name": "Alexis Morfin",
  "username": "admin@tap.com",
  "password": "$2y$12$... (bcrypt hash)",
  "phone": "+521000000000",
  "profile_photo": "http://...",
  "profiles": ["ObjectId_del_perfil"],
  "created_at": "ISODate",
  "updated_at": "ISODate"
}
```

### `products`
```json
{
  "_id": "ObjectId",
  "code": "PROD-0001",
  "name": "Nombre del producto",
  "brand": "Marca",
  "price": 250,
  "created_at": "ISODate",
  "updated_at": "ISODate"
}
```

### `profiles`
```json
{
  "_id": "ObjectId",
  "code": "PROF-0001",
  "name": "Administrador",
  "sections": ["products", "users", "profiles"],
  "created_at": "ISODate",
  "updated_at": "ISODate"
}
```

### `audit_logs` (bitácora)
```json
{
  "_id": "ObjectId",
  "collection": "products",
  "document_id": "ObjectId_del_documento",
  "action": "create | update | delete",
  "before": { "...estado anterior del documento..." },
  "after":  { "...estado posterior del documento..." },
  "user_id": "ObjectId_del_usuario_que_actuó",
  "user_name": "Alexis Morfin",
  "created_at": "ISODate"
}
```

---

## API REST — Endpoints

Base URL: `http://localhost:8000/api`

Documentación interactiva (Swagger): `http://localhost:8000/api/documentation`

### Autenticación

| Método | Ruta | Descripción | Protegida |
|--------|------|-------------|-----------|
| POST | `/auth/login` | Inicia sesión, devuelve JWT | No |
| POST | `/auth/logout` | Invalida el token JWT | Sí |
| POST | `/auth/forgot-password` | Genera nueva contraseña temporal | No |
| GET | `/auth/me` | Devuelve el usuario autenticado | Sí |

> Las rutas de login y forgot-password tienen **rate limiting de 10 peticiones/minuto** para prevenir fuerza bruta.

#### POST `/auth/login`
```json
// Request
{ "username": "admin@tap.com", "password": "Alexis0912" }

// Response 200
{
  "token": "eyJ0eXAiOiJKV1Q...",
  "user": {
    "id": "...",
    "name": "Alexis Morfin",
    "username": "admin@tap.com",
    "profile_photo": null,
    "profiles": ["ObjectId"]
  }
}
```

#### POST `/auth/forgot-password`
```json
// Request
{ "username": "admin@tap.com" }

// Response 200 (idéntico sin importar si el correo existe — anti user-enumeration)
{ "message": "Si el correo está registrado, recibirás las credenciales en breve." }
```

---

### Productos — `/api/products`

> Requiere JWT + sección `products` en el perfil del usuario.

| Método | Ruta | Función | Audit log |
|--------|------|---------|-----------|
| GET | `/products` | Lista todos | No |
| POST | `/products` | Crea uno nuevo | `create` |
| GET | `/products/{id}` | Ver detalle | No |
| PUT | `/products/{id}` | Actualizar | `update` |
| DELETE | `/products/{id}` | Eliminar | `delete` |
| GET | `/products/export/pdf` | Descarga PDF | No |
| GET | `/products/export/excel` | Descarga XLSX | No |

```json
// POST /products — Request
{ "name": "Casco de seguridad", "brand": "3M", "price": 350 }

// Response 201
{
  "_id": "...",
  "code": "PROD-0002",
  "name": "Casco de seguridad",
  "brand": "3M",
  "price": 350,
  "created_at": "2025-03-12T10:00:00Z"
}
```

---

### Usuarios — `/api/users`

> Requiere JWT + sección `users` en el perfil del usuario.

| Método | Ruta | Función | Audit log |
|--------|------|---------|-----------|
| GET | `/users` | Lista todos | No |
| POST | `/users` | Crea uno nuevo | `create` |
| GET | `/users/{id}` | Ver detalle | No |
| PUT | `/users/{id}` | Actualizar | `update` |
| DELETE | `/users/{id}` | Eliminar (no permite auto-eliminación) | `delete` |
| POST | `/users/upload-photo` | Sube foto de perfil | No |
| GET | `/users/export/pdf` | Descarga PDF | No |
| GET | `/users/export/excel` | Descarga XLSX | No |

```json
// POST /users — Request
{
  "name": "Juan Pérez",
  "username": "juan@tap.com",
  "password": "Segura123!",
  "phone": "+521234567890",
  "profile_photo": "http://localhost:8000/storage/profiles/foto.jpg",
  "profiles": ["ObjectId_del_perfil"]
}
```

---

### Perfiles — `/api/profiles`

> Requiere JWT + sección `profiles` en el perfil del usuario.

| Método | Ruta | Función | Audit log |
|--------|------|---------|-----------|
| GET | `/profiles` | Lista todos | No |
| POST | `/profiles` | Crea uno nuevo | `create` |
| GET | `/profiles/{id}` | Ver detalle | No |
| PUT | `/profiles/{id}` | Actualizar | `update` |
| DELETE | `/profiles/{id}` | Eliminar | `delete` |
| GET | `/profiles/export/pdf` | Descarga PDF | No |
| GET | `/profiles/export/excel` | Descarga XLSX | No |

```json
// POST /profiles — Request
{
  "name": "Supervisor",
  "sections": ["products", "users"]
}
```

Las secciones disponibles son: `products`, `users`, `profiles`.

---

## Servicios del backend

### `AuditService` — `app/Services/AuditService.php`

Registra cada operación de escritura en la colección `audit_logs`.

```php
// Firma del método
public function log(
    string $collection,   // Colección afectada: 'products', 'users', 'profiles'
    string $documentId,   // _id del documento modificado
    string $action,       // 'create', 'update', 'delete'
    ?array $before,       // Estado anterior (null en create)
    ?array $after         // Estado posterior (null en delete)
): void
```

Se llama automáticamente desde cada controlador al final de `store()`, `update()` y `destroy()`.

---

### `CodeGeneratorService` — `app/Services/CodeGeneratorService.php`

Genera códigos únicos correlativosal crear registros.

| Método | Patrón | Ejemplo |
|--------|--------|---------|
| `generateProductCode()` | `PROD-XXXX` | `PROD-0001` |
| `generateUserCode()` | `USR-XXXX` | `USR-0001` |
| `generateProfileCode()` | `PROF-XXXX` | `PROF-0001` |

Algoritmo: consulta el último registro por `created_at` desc, extrae el número del código y le suma 1. Rellena con ceros hasta 4 dígitos.

---

### `ExportService` — `app/Services/ExportService.php`

| Método | Librería | Salida |
|--------|----------|--------|
| `exportPdf(string $view, array $data, string $filename)` | barryvdh/laravel-dompdf | Descarga `.pdf` en A4 horizontal |
| `exportExcel(array $headers, array $rows, string $filename)` | openspout/openspout | Descarga `.xlsx` |

Los PDFs usan plantillas Blade ubicadas en `resources/views/exports/`:
- `products-pdf.blade.php`
- `users-pdf.blade.php`
- `profiles-pdf.blade.php`

---

### `RequireSection` middleware — `app/Http/Middleware/RequireSection.php`

Controla el acceso a rutas según la sección asignada al perfil del usuario.

```php
// Uso en rutas
Route::middleware('section:products')->group(...);
Route::middleware('section:users')->group(...);
Route::middleware('section:profiles')->group(...);
```

**Flujo de verificación:**
1. Extrae el usuario del token JWT (`JWTAuth::parseToken()->authenticate()`)
2. Consulta los perfiles del usuario en MongoDB (`Profile::whereIn('_id', ...)`)
3. Verifica si algún perfil contiene la sección requerida en su array `sections`
4. Devuelve `403` si no tiene acceso

---

## Arquitectura del frontend

```
src/app/
├── core/
│   ├── guards/
│   │   └── auth.guard.ts             # Protege rutas privadas
│   ├── interceptors/
│   │   └── auth.interceptor.ts       # Inyecta Bearer token en cada petición HTTP
│   ├── models/
│   │   └── index.ts                  # Interfaces TypeScript + constante SECTIONS
│   └── services/
│       ├── auth.service.ts           # Login, logout, estado del usuario (Signal)
│       ├── product.service.ts        # CRUD productos + exportar
│       ├── user.service.ts           # CRUD usuarios + foto + exportar
│       └── profile.service.ts        # CRUD perfiles + exportar
├── modules/
│   ├── auth/
│   │   ├── login/                    # Pantalla de inicio de sesión
│   │   └── forgot-password/          # Recuperación de contraseña
│   ├── products/
│   │   ├── list/                     # Tabla de productos
│   │   └── form/                     # Diálogo crear/editar/ver
│   ├── users/
│   │   ├── list/                     # Tabla de usuarios
│   │   └── form/                     # Diálogo crear/editar/ver
│   └── profiles/
│       ├── list/                     # Tabla de perfiles
│       └── form/                     # Diálogo crear/editar/ver
└── shared/
    ├── components/
    │   ├── layout/                   # Sidenav + toolbar + router-outlet
    │   └── confirm-dialog/           # Diálogo de confirmación para eliminar
```

---

## Flujo de autenticación (frontend)

```
Usuario ingresa credenciales
        ↓
LoginComponent.login()
        ↓
AuthService.login(username, password)
        ↓
POST /api/auth/login
        ↓
Respuesta: { token, user }
        ↓
localStorage.setItem('tap_token', token)
localStorage.setItem('tap_user', JSON.stringify(user))
currentUser.set(user)  ← Signal reactivo actualizado
        ↓
Router navega a /products
```

En cada petición HTTP subsiguiente, `authInterceptor` agrega automáticamente:
```
Authorization: Bearer eyJ0eXAiOiJKV1Q...
```

Si el servidor responde `401`, el interceptor limpia `localStorage` y redirige a `/auth/login`.

---

## Botones y funciones del frontend

### Pantalla de lista (Productos / Usuarios / Perfiles)

#### Barra superior

| Botón | Color | Función | Método llamado |
|-------|-------|---------|----------------|
| **PDF** | Rojo `#c62828` | Descarga el listado completo en PDF | `service.exportPdf()` → `GET /api/{modulo}/export/pdf` |
| **Excel** | Verde `#2e7d32` | Descarga el listado completo en XLSX | `service.exportExcel()` → `GET /api/{modulo}/export/excel` |
| **Nuevo Producto / Usuario / Perfil** | Azul oscuro `#1a1a2e` | Abre el formulario de creación | `openForm()` → abre `MatDialog` |

#### Botones de acción por fila

| Botón | Color | Ícono | Función | Método llamado |
|-------|-------|-------|---------|----------------|
| Ver detalle | Azul `#1565c0` | `visibility` (ojo) | Abre formulario en modo lectura | `openForm(registro, true)` |
| Editar | Naranja `#e65100` | `edit` (lápiz) | Abre formulario con datos precargados | `openForm(registro)` |
| Eliminar | Rojo `#b71c1c` | `delete` (basurero) | Muestra diálogo de confirmación, luego elimina | `delete(registro)` → `DELETE /api/{modulo}/{id}` |

### Diálogo de formulario (crear / editar / ver)

| Botón | Acción |
|-------|--------|
| **Guardar** | `service.create(data)` → `POST /api/{modulo}` o `service.update(id, data)` → `PUT /api/{modulo}/{id}` |
| **Cancelar** | Cierra el `MatDialog` sin guardar |

### Cómo se guardan los datos

1. El usuario completa el formulario y presiona **Guardar**
2. El componente de formulario llama a `service.create(data)` o `service.update(id, data)`
3. El servicio hace `this.http.post(...)` o `this.http.put(...)` con el token JWT en el header
4. El backend valida los datos, genera el código automático (si es creación), crea el registro en MongoDB y registra en `audit_logs`
5. El componente cierra el diálogo y recarga la tabla

### Cómo se eliminan los datos

1. El usuario presiona el botón de eliminar (basurero rojo)
2. Se abre `ConfirmDialogComponent` con el mensaje de confirmación
3. Si el usuario confirma, se llama `service.delete(id)` → `DELETE /api/{modulo}/{id}`
4. El backend elimina el documento y registra en `audit_logs` con el estado `before`
5. La tabla se recarga automáticamente

---

## Seguridad implementada

| Medida | Dónde | Descripción |
|--------|-------|-------------|
| **Hashing bcrypt** | `DatabaseSeeder`, `UserController.store/update` | Las contraseñas nunca se guardan en texto plano. Se usa `Hash::make()` de Laravel (bcrypt, 12 rondas) |
| **JWT** | `AuthController.login`, `authInterceptor` | Token firmado con clave secreta, expira según config `jwt.ttl`. Se invalida en logout |
| **Rate limiting** | `routes/api.php` — `throttle:10,1` | Máximo 10 intentos de login/minuto por IP. Devuelve 429 si se excede |
| **Control de acceso por sección** | `RequireSection` middleware | Cada ruta verifica que el perfil del usuario incluya la sección requerida |
| **Anti user-enumeration** | `AuthController.forgotPassword` | Siempre responde el mismo mensaje, sin revelar si el correo existe |
| **Auto-eliminación bloqueada** | `UserController.destroy` | Un usuario no puede eliminarse a sí mismo |
| **Validación de perfiles** | `UserController.store/update` | Los IDs de perfiles se verifican contra la BD antes de asignar |
| **Validación de tipo de archivo** | `UserController.uploadPhoto` | Solo acepta `jpg`, `jpeg`, `png`, `webp` |
| **CORS restringido** | `config/cors.php` | Solo acepta peticiones desde `http://localhost:4200` |
| **Redirección en 401** | `authInterceptor` | Si el token expira, limpia storage y redirige al login |

---

## Documentación Swagger

Disponible en: `http://localhost:8000/api/documentation`

Todos los endpoints están documentados con **atributos PHP 8** (`#[OA\...]`):

```php
#[OA\Post(
    path: '/api/auth/login',
    summary: 'Iniciar sesión',
    tags: ['Auth'],
    requestBody: new OA\RequestBody(...)
    responses: [new OA\Response(response: 200, ...)]
)]
```

Para regenerar la documentación:
```bash
php artisan l5-swagger:generate
```

---

## Módulos completados

- [x] Autenticación JWT (login / logout / recuperar contraseña)
- [x] Módulo de Productos (CRUD completo + PDF + Excel)
- [x] Módulo de Usuarios (CRUD completo + foto de perfil + PDF + Excel)
- [x] Módulo de Perfiles (CRUD completo + asignación de secciones + PDF + Excel)
- [x] Control de acceso por sección de perfil
- [x] Bitácora de auditoría (antes/después en cada operación)
- [x] Generación automática de códigos (PROD-XXXX, USR-XXXX, PROF-XXXX)
- [x] Exportación PDF en A4 horizontal con encabezado TAP
- [x] Exportación Excel (XLSX)
- [x] Documentación Swagger / OpenAPI 3.0
- [x] Medidas de seguridad (bcrypt, JWT, rate limiting, anti-enumeration, CORS)
- [x] Seeder con perfil Administrador y usuario inicial

---

## Comandos útiles

```bash
# Backend
php artisan serve                    # Levantar servidor
php artisan db:seed                  # Recrear usuario/perfil inicial
php artisan l5-swagger:generate      # Regenerar docs Swagger
php artisan route:list               # Ver todas las rutas registradas

# Frontend
ng serve                             # Levantar en desarrollo
ng build --configuration=production  # Compilar para producción
```
