# Guía de Estudio y Referencia Técnica — Backend Sonido Vivo

Documento consolidado para el estudio, repaso y defensa técnica del backend de **Sonido Vivo** (`cl.duoc:sonidovivo`). Toda la información aquí descrita corresponde directamente a la implementación actual en `backend/`, sus ADRs (`backend/docs/adr/`) y contratos.

---

## 1. Resumen Ejecutivo y Stack Tecnológico

- **Artefacto:** `cl.duoc:sonidovivo:0.0.1-SNAPSHOT` ([pom.xml](../pom.xml))
- **Lenguaje y Framework:** Java 21 LTS · Spring Boot 4.1.2 · Maven (`mvnw`)
- **Estilo Arquitectónico:** Monolito Modular Hexagonal (Ports & Adapters)
- **Persistencia Políglota:** MongoDB (`sonido_vivo_nosql`) + Oracle Database (`FREEPDB1`)
- **Seguridad:** Stateless Bearer JWT (`io.jsonwebtoken:jjwt-*` `0.12.6`, HMAC-SHA256) + BCrypt
- **Documentación API:** `springdoc-openapi-starter-webmvc-ui` `3.2.0` (`/swagger-ui.html`, `/v3/api-docs/**`)
- **Observabilidad:** Spring Boot Actuator (`/actuator/health`, `/actuator/info` con probes habilitados)
- **Gobernanza Arquitectónica:** ArchUnit (`com.tngtech.archunit:archunit-junit5` `1.3.0`) + ADRs en `docs/adr/`

---

## 2. Arquitectura Hexagonal (ADR-0001)

El código fuente vive bajo `cl.duoc.sonidovivo` dividido en tres capas estrictas:

```mermaid
flowchart LR
    subgraph Inbound["Adaptadores de Entrada (Driving)"]
        REST["REST Controllers (/api/v1/**, /api/v2/**)"]
        EXC["GlobalExceptionHandler (@RestControllerAdvice)"]
        EXP["DashboardReportExporter (CSV / PDF 1.4)"]
    end

    subgraph Core["Núcleo Hexagonal (Java 21 Puro)"]
        IN["Inbound Ports (application/port/in)"]
        SVC["Application Services (application/service)"]
        DOM["Domain Models, VOs & Exceptions (domain/)"]
        OUT["Outbound Ports (domain/port/out)"]

        IN --> SVC
        SVC --> DOM
        SVC --> OUT
    end

    subgraph Outbound["Adaptadores de Salida (Driven)"]
        MONGO["MongoProductRepositoryAdapter / MongoMetricsRepositoryAdapter"]
        ORA_PL["OraclePlSqlAdapter (SimpleJdbcCall)"]
        ORA_JPA["OracleCustomer / User / Receipt JPA Adapters"]
        SEC["BcryptPasswordHasherAdapter / OracleCustomerAccountAdapter"]
    end

    REST --> IN
    OUT --> MONGO
    OUT --> ORA_PL
    OUT --> ORA_JPA
    OUT --> SEC
```

### Reglas de Gobernanza (Fitness Functions con ArchUnit)

Verificadas automáticamente en `mvnw test` mediante [HexagonalArchitectureTest.java](../src/test/java/cl/duoc/sonidovivo/architecture/HexagonalArchitectureTest.java):

1. **Pureza del Dominio (`..domain..`)**: Prohibido depender de `org.springframework..`, `jakarta..`, `org.bson..`, `com.mongodb..`, `oracle..`, `com.oracle..`, `..application..` o `..infrastructure..`.
2. **Aislamiento de Aplicación (`..application..`)**: Prohibido depender de `..infrastructure..` o `org.springframework.web..`.
3. **Ubicación de Controladores**: Todo controlador REST en `..infrastructure..` (`@RestController`, `@Controller` o sufijo `Controller`) debe residir en `..adapter.in.rest..`.

### Inyección Manual de Dependencias (`BeanConfig`)

Como los servicios de aplicación (`ProductService`, `CustomerService`, `DashboardService`, `OracleIntegrationService`, `ReceiptService`, `UserService`) son clases Java puras sin `@Service`, se ensamblan explícitamente mediante métodos `@Bean` en [BeanConfig.java](../src/main/java/cl/duoc/sonidovivo/infrastructure/config/BeanConfig.java).

---

## 3. Capa de Dominio: Modelos, Value Objects e Invariantes

### 3.1 Value Objects Inmutables (`record` en Java 21)

| Value Object | Archivo | Reglas / Invariantes |
| :--- | :--- | :--- |
| `MoneyClp` | [MoneyClp.java](../src/main/java/cl/duoc/sonidovivo/domain/model/MoneyClp.java) | Monto entero CLP en rango `[1_000, 50_000_000]`. Método `adjustByPercentage(double)` restringe porcentaje a `[-50.0%, +100.0%]` con redondeo `RoundingMode.HALF_UP` y valida que el resultado no salga de los límites. |
| `ProductCode` | [ProductCode.java](../src/main/java/cl/duoc/sonidovivo/domain/model/ProductCode.java) | Regex SKU: `^[A-Z]{1,4}-[A-Z0-9]{2,5}-[A-Z0-9]{2,10}-[0-9]{2}$` (ej. `G-FND-STRAT-01`). |
| `StockQuantity` | [StockQuantity.java](../src/main/java/cl/duoc/sonidovivo/domain/model/StockQuantity.java) | Entero no negativo (`>= 0`). Soporta `decrement(int)` (lanza `InsufficientStockException` si falta stock), `increment(int)` (controla overflow) y `adjust(int delta)` (delta no puede ser `0`). |
| `EmailAddress` | [EmailAddress.java](../src/main/java/cl/duoc/sonidovivo/domain/model/EmailAddress.java) | Validación estricta RFC (máximo 254 caracteres totales, 64 en parte local). |

### 3.2 Agregados y Entidades Principales

- **`Product`** ([Product.java](../src/main/java/cl/duoc/sonidovivo/domain/model/Product.java)):
  - Nombre normalizado entre `3` y `150` caracteres.
  - Estado inicial derivado del stock al crear (`AGOTADO` si stock es `0`, `ACTIVO` si `> 0`).
  - `decrementStock(int)`: prohíbe descontar si el estado es `DESCONTINUADO`, actualiza `lastSaleAt` y transiciona a `AGOTADO` si llega a `0`.
  - Mantiene especificaciones polimórficas (`Map<String, Object>`), `tags` únicos y lista de `Review` embebidas.
- **`Customer`** ([Customer.java](../src/main/java/cl/duoc/sonidovivo/domain/model/Customer.java)):
  - Valida formato de RUT chileno (`^\d{1,2}(?:\.\d{3}){2}-[0-9Kk]$`) normalizado en mayúsculas.
  - Exige nombre, apellido, teléfono (`6..25` chars), comuna y región.
- **`UserAccount`** ([UserAccount.java](../src/main/java/cl/duoc/sonidovivo/domain/model/UserAccount.java)):
  - `username` validado con `^[a-zA-Z0-9._-]{3,50}$`, `passwordHash` no vacío, `UserRole`, `EmailAddress`, `customerId` numérico opcional y bandera `active`.
- **`Receipt`** ([Receipt.java](../src/main/java/cl/duoc/sonidovivo/domain/model/Receipt.java)):
  - `record` de lectura para boletas emitidas en Oracle (`VENTA` + `CLIENTE`).
  - `reference()` retorna `"BOL-" + receiptNumber` (mismo formato que `SP_REGISTRAR_VENTA`).
  - `belongsTo(String otherCustomerId)` verifica propiedad de la boleta para clientes.

### 3.3 Excepciones de Dominio y Traducción HTTP

`GlobalExceptionHandler` ([GlobalExceptionHandler.java](../src/main/java/cl/duoc/sonidovivo/infrastructure/adapter/in/rest/GlobalExceptionHandler.java)) centraliza la respuesta en `ErrorResponseDTO`:

- **`400 Bad Request`**: `MethodArgumentNotValidException`, `ConstraintViolationException`, `InvalidDomainDataException`, `InvalidPriceMarginException`, `IllegalArgumentException`, `HttpMessageNotReadableException`, `MethodArgumentTypeMismatchException`.
- **`404 Not Found`**: `ProductNotFoundException`, `CustomerNotFoundException`, `ReceiptNotFoundException`, `UserNotFoundException`, `NoResourceFoundException`.
- **`409 Conflict`**: `DuplicateProductCodeException`, `DuplicateUserException`, `InsufficientStockException` (o errores de integridad/duplicado).
- **`403 Forbidden` / `401 Unauthorized`**: `ReceiptAccessDeniedException`, `AccessDeniedException`, `AuthenticationException`.

---

## 4. Capa de Aplicación y Coordinación Políglota

### Puertos de Entrada (`application/port/in`) y Servicios (`application/service`)

| Puerto de Entrada | Implementación | Responsabilidad Principal |
| :--- | :--- | :--- |
| `ProductUseCase` | `ProductService` | CRUD de catálogo, búsqueda paginada, ajuste atómico de stock, baja lógica (`DESCONTINUADO`), reseñas y ajuste masivo de precios. |
| `CustomerUseCase` | `CustomerService` | Registro, consulta por ID y actualización de perfil de clientes. |
| `DashboardUseCase` | `DashboardService` | Cálculo de métricas de inventario valorizado por categoría y datos para exportación. |
| `OracleIntegrationUseCase` | `OracleIntegrationService` | Registro de ventas políglotas, liquidación batch de clientes y cálculo de descuentos vía PL/SQL. |
| `ReceiptQueryUseCase` | `ReceiptService` | Consulta de boletas con control de propiedad por rol (`CLIENTE` solo ve las suyas; `VENDEDOR`/`ADMIN` ven todas). |
| `UserManagementUseCase` | `UserService` | Gestión de cuentas `USUARIO` (creación con hash BCrypt, actualización, activación/desactivación). |

### Flujo Políglota con Compensación (`OracleIntegrationService.registerSale`)

Como no existe transacción distribuida 2PC entre MongoDB y Oracle (ADR-0002), [OracleIntegrationService.java](../src/main/java/cl/duoc/sonidovivo/application/service/OracleIntegrationService.java) implementa compensación explícita:

1. Verifica existencia del cliente en Oracle (`CustomerRepositoryPort.findById`).
2. Obtiene el producto desde MongoDB (`ProductRepositoryPort.findByCode`) y valida reglas de dominio (`product.decrementStock(quantity)`).
3. Ejecuta descuento atómico en MongoDB (`decrementStockAtomic`, asegurando `stock_disponible >= quantity`).
4. Si el estado del producto cambió (por ejemplo a `AGOTADO`), actualiza el estado en MongoDB.
5. Invoca `oracleSalesPort.registerSale(command)` (`PKG_SONIDO_VIVO.SP_REGISTRAR_VENTA`).
6. **Compensación ante fallo**: Si Oracle lanza una excepción en tiempo de ejecución, intenta revertir el stock en MongoDB con `adjustStockAtomic(code, +quantity)` y restaurar el `previousStatus`.

---

## 5. Persistencia Políglota (ADR-0002)

### 5.1 MongoDB (`sonido_vivo_nosql`)

- **Configuración (`application.yaml`)**: `spring.mongodb.uri` (`${MONGO_URI:mongodb://localhost:27017/sonido_vivo_nosql}`), `spring.data.mongodb.auto-index-creation: true`.
- **`MongoProductRepositoryAdapter`** ([MongoProductRepositoryAdapter.java](../src/main/java/cl/duoc/sonidovivo/infrastructure/adapter/out/persistence/mongo/MongoProductRepositoryAdapter.java)):
  - Utiliza `MongoTemplate` para mutaciones atómicas (`$inc` con condición de stock suficiente, `$push` para reseñas, `$set` para estado/fecha de baja) y `BulkOperations` para reajuste masivo de precios.
  - Mapea `DuplicateKeyException` a `DuplicateProductCodeException`.
- **`MongoMetricsRepositoryAdapter`** ([MongoMetricsRepositoryAdapter.java](../src/main/java/cl/duoc/sonidovivo/infrastructure/adapter/out/persistence/mongo/MongoMetricsRepositoryAdapter.java)):
  - Pipeline `$aggregate` sobre colección `productos`:
    1. `$match`: `estado == "ACTIVO"`.
    2. `$group` por `categoria`: suma `stock_disponible`, suma `precio_clp * stock_disponible` y calcula promedio de `precio_clp`.
    3. `$project` y `$sort` descendente por `totalValueClp`.

### 5.2 Oracle Database (`FREEPDB1`)

- **Configuración (`application.yaml`)**: HikariCP (`SonidoVivoHikariPool`, máx 10, mín 2), `spring.jpa.open-in-view: false`, `spring.jpa.hibernate.ddl-auto: none`, `OracleDialect`.
- **`OraclePlSqlAdapter`** ([OraclePlSqlAdapter.java](../src/main/java/cl/duoc/sonidovivo/infrastructure/adapter/out/persistence/oracle/OraclePlSqlAdapter.java)):
  - Invoca el paquete `PKG_SONIDO_VIVO` mediante `SimpleJdbcCall` con `withoutProcedureColumnMetaDataAccess()` y parámetros declarados explícitamente por posición:
    - `SP_REGISTRAR_VENTA` (IN: `P_CUSTOMER_ID`, `P_PRODUCT_CODE`, `P_QUANTITY`, `P_UNIT_PRICE`; OUT: `P_SALE_REFERENCE`, `P_GROSS_TOTAL`, `P_DISCOUNT_CLP`, `P_NET_TOTAL`).
    - `SP_LIQUIDAR_CLIENTES` (IN: `P_PROCESS_DATE`; OUT: `P_PROCESSED_CUSTOMERS`, `P_TOTAL_LIQUIDATED`, `P_STATUS_MESSAGE`).
    - `FN_CALCULAR_DESCUENTO` (RETURN: `RETURN_VALUE`; IN: `P_CUSTOMER_ID`, `P_GROSS_AMOUNT`).
  - Traduce códigos PL/SQL: `ORA-20001` $\rightarrow$ `CustomerNotFoundException`; `ORA-20002` y `ORA-20003` $\rightarrow$ `InvalidDomainDataException`.
- **Adaptadores JPA (`open-in-view: false`)**:
  - `OracleReceiptQueryAdapter` ([OracleReceiptQueryAdapter.java](../src/main/java/cl/duoc/sonidovivo/infrastructure/adapter/out/persistence/oracle/OracleReceiptQueryAdapter.java)): convierte entidades JPA (`OracleSaleEntity`, `OracleSaleLineEntity`, `OracleCustomerEntity`) a modelos de dominio dentro de `@Transactional(readOnly = true)`.
  - `OracleCustomerRepositoryAdapter` y `OracleUserRepositoryAdapter` gestionan tablas `CLIENTE` y `USUARIO`.

---

## 6. Seguridad Stateless JWT y RBAC (ADR-0003)

Implementada en [SecurityConfig.java](../src/main/java/cl/duoc/sonidovivo/infrastructure/config/SecurityConfig.java), [JwtService.java](../src/main/java/cl/duoc/sonidovivo/infrastructure/config/JwtService.java) y `JwtAuthenticationFilter`:

- **Política de Sesión:** `SessionCreationPolicy.STATELESS`, CSRF deshabilitado, CORS configurado vía `CorsConfig` (`${CORS_ALLOWED_ORIGINS:http://localhost:5173,http://localhost:3000}`).
- **JWT (`JwtService`)**:
  - Algoritmo HS256 con clave `${JWT_SECRET}` (mínimo 32 bytes; falla al arrancar si falta o es corta).
  - Expiración configurable vía `${JWT_EXPIRATION_MS:86400000}` (24 horas por defecto).
  - Claims incluidos: `sub` (username) y `roles` (lista de authorities).
- **Proveedores de Usuarios:**
  - `OracleUserDetailsService` cuando existe bean `UserRepositoryPort`.
  - Fallback `InMemoryUserDetailsManager` (`@ConditionalOnMissingBean`) con roles `ADMIN`, `VENDEDOR`, `CLIENTE` cuando se ejecuta sin Oracle (ej. tests web).

### Matriz de Autorización por Rutas

| Patrón de Ruta | Métodos | Roles Permitidos |
| :--- | :--- | :--- |
| `/api/v1/auth/**`, `/actuator/health/**`, `/v3/api-docs/**`, `/swagger-ui/**`, `OPTIONS /**` | Todos / Público | Público (`permitAll`) |
| `/api/v1/public/products/**`, `/api/v2/productos/**` | `GET` | Público (`permitAll`) |
| `/api/v1/store/**` | Todos | `ROLE_CLIENTE`, `ROLE_ADMIN` |
| `/api/v1/boletas`, `/api/v1/boletas/**` | `GET` | `ROLE_CLIENTE`, `ROLE_VENDEDOR`, `ROLE_ADMIN` (propiedad validada en `ReceiptService`) |
| `/api/v1/admin/products`, `/api/v1/admin/products/**` | `GET` | `ROLE_ADMIN`, `ROLE_VENDEDOR` |
| `/api/v1/admin/products/**` | `POST`, `PUT`, `PATCH`, `DELETE` | `ROLE_ADMIN` |
| `/api/v1/admin/customers/**`, `/api/v1/admin/users/**`, `/api/v1/admin/dashboard/**`, `/api/v1/admin/operations/**`, `/api/v1/admin/**` | Todos | `ROLE_ADMIN` |

---

## 7. Catálogo de Endpoints REST

### Autenticación (`AuthController` — `/api/v1/auth`)
- `POST /api/v1/auth/login`: Autentica credenciales y devuelve `AuthResponseDTO` con JWT Bearer.
- `POST /api/v1/auth/register`: Registra cliente en `USUARIO` con rol `ROLE_CLIENTE` y emite JWT (`201 Created`).

### Tienda Pública y Catálogo v2 (`PublicStoreController`, `CatalogV2Controller`)
- `GET /api/v1/public/products` y `GET /api/v1/public/products/{codigo}`: Catálogo público paginado y detalle.
- `GET /api/v2/productos` y `GET /api/v2/productos/{codigo}`: Versión v2 del catálogo público.
- `POST /api/v1/store/sales`: Registro de venta desde tienda (`CLIENTE` / `ADMIN`).
- `POST /api/v1/store/reviews/{codigo}`: Agregar reseña a producto (`CLIENTE` / `ADMIN`).

### Boletas (`ReceiptController` — `/api/v1/boletas`)
- `GET /api/v1/boletas`: Lista boletas paginadas (filtradas por dueño si el rol es `CLIENTE`).
- `GET /api/v1/boletas/{id}`: Detalle de boleta con líneas (`ReceiptLine`).

### Administración (`AdminProductController`, `AdminCustomerController`, `AdminUserController`, `AdminDashboardController`)
- **Productos (`/api/v1/admin/products`)**:
  - `GET /`, `GET /search`, `GET /{codigo}`
  - `POST /`, `PUT /{codigo}`, `PATCH /{codigo}/status`, `DELETE /{codigo}` (baja lógica)
  - `PATCH` o `POST /{codigo}/stock` (ajuste atómico)
  - `POST /{codigo}/reviews`
- **Clientes (`/api/v1/admin/customers`)**:
  - `GET /`, `GET /{id}`, `POST /`, `PUT /{id}`
- **Usuarios (`/api/v1/admin/users`)**:
  - `GET /`, `GET /{id}`, `POST /`, `PUT /{id}`, `PATCH /{id}/status`, `DELETE /{id}`
- **Dashboard y Operaciones (`/api/v1/admin`)**:
  - `GET /dashboard/metrics`: KPIs agregados desde MongoDB.
  - `GET /dashboard/export`: Exportación en CSV (UTF-8 con BOM `\uFEFF` compatible con Excel) o PDF 1.4 binario generado sin librerías externas en [DashboardReportExporter.java](../src/main/java/cl/duoc/sonidovivo/infrastructure/adapter/in/rest/export/DashboardReportExporter.java).
  - `POST /operations/price-adjustment`: Reajuste masivo de precios por porcentaje.
  - `POST /operations/sales`: Venta administrativa vía `OracleIntegrationUseCase`.
  - `POST /operations/liquidations`: Ejecución de `SP_LIQUIDAR_CLIENTES`.
  - `GET /operations/discount`: Cálculo de descuento vía `FN_CALCULAR_DESCUENTO`.

---

## 8. Pruebas Automatizadas y Despliegue

### Suite de Pruebas (`./mvnw.cmd test`)

- **Ejecución offline**: [src/test/resources/application.yaml](../src/test/resources/application.yaml) excluye las autoconfiguraciones de DataSource, JPA y MongoDB para ejecutar pruebas unitarias, web (`MockMvc`) y ArchUnit sin requerir servidores externos.
- **Base en memoria H2**: Los tests de adaptadores Oracle JPA (`OracleCustomerRepositoryAdapterTest`, `OracleReceiptQueryAdapterTest`, `OracleUserRepositoryAdapterTest`) corren contra H2 con scripts SQL en `src/test/resources/sql/`.
- **Resultado verificado en sesión:** `210` tests ejecutados, `0` fallos, `0` errores, `1` omitido (`SonidovivoApplicationTests`), tiempo total `17.778 s`, `BUILD SUCCESS`.

### Contenedorización (`Dockerfile`)

Definido en [Dockerfile](../Dockerfile) en dos etapas:
1. **Build (`eclipse-temurin:21-jdk-jammy`)**: Descarga dependencias offline y empaqueta el JAR (`./mvnw clean package -DskipTests -B`).
2. **Runtime (`eclipse-temurin:21-jre-jammy`)**: Ejecuta con usuario sin privilegios `spring` (UID/GID `1001`), `JAVA_OPTS="-XX:+UseContainerSupport -Xmx384m -Xms128m"`, puerto `8080` y `HEALTHCHECK` contra `http://localhost:8080/actuator/health`.

---

## 9. Preguntas Frecuentes de Defensa Técnica

1. **¿Por qué usar Arquitectura Hexagonal y no capas tradicionales?**
   Para aislar las reglas de negocio (ej. `MoneyClp`, `StockQuantity`, `Product`) de Spring, JPA, MongoDB y Oracle JDBC, permitiendo testear el dominio en milisegundos y garantizando el aislamiento mediante reglas de ArchUnit (`HexagonalArchitectureTest`).
2. **¿Cómo se garantiza la consistencia si falla Oracle después de descontar stock en MongoDB?**
   No hay 2PC entre motores; `OracleIntegrationService.registerSale` captura cualquier `RuntimeException` al llamar a `OracleSalesPort` y ejecuta una compensación llamando a `adjustStockAtomic` con cantidad positiva y restaurando el estado previo en MongoDB.
3. **¿Por qué `open-in-view: false` en JPA?**
   Evita mantener conexiones JDBC abiertas durante la serialización HTTP y obliga a que los adaptadores (`OracleReceiptQueryAdapter`) resuelvan y mapeen todas las relaciones dentro de la transacción `@Transactional(readOnly = true)`.
4. **¿Cómo se protege la API contra tokens manipulados o secretos débiles?**
   `JwtService` exige que `JWT_SECRET` tenga al menos 32 bytes para HS256 (fallando al iniciar si no se provee) y `SecurityConfig` opera en modo `STATELESS` validando roles en cada petición vía `JwtAuthenticationFilter`.
