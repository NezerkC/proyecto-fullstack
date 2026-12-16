# Sonido Vivo — Guía de Ejecución y Evaluación (Proyecto Fullstack)

Sistema e-commerce y gestión operativa para la tienda de instrumentos musicales y audio profesional **Sonido Vivo**, con persistencia políglota (**Oracle Database 23ai PL/SQL + MongoDB 7.0**), backend **Spring Boot (Java 21, Arquitectura Hexagonal)** y frontend **React + Vite**.

Esta guía está pensada para clonar, levantar y evaluar todo el ecosistema paso a paso de forma local usando **Docker Compose**, además de enlazar directamente a los repositorios y entregables originales de **Taller de Base de Datos (BDY1103)** y **Desarrollo Fullstack II (DSY1104)**.

---

## Índice de la Guía

1. [Paso 1: Ubicarse en el repositorio y repos fuente en GitHub](#paso-1-ubicarse-en-el-repositorio-y-repos-fuente-en-github)
2. [Paso 2: Requisitos previos y puesta en marcha con Docker](#paso-2-requisitos-previos-y-puesta-en-marcha-con-docker)
3. [Paso 3: Probar la aplicación web y la API (flujo completo)](#paso-3-probar-la-aplicación-web-y-la-api-flujo-completo)
4. [Paso 4: Verificar directamente Oracle PL/SQL y MongoDB](#paso-4-verificar-directamente-oracle-plsql-y-mongodb)
5. [Paso 5: Ejecutar pruebas automatizadas (opcional, fuera de Docker)](#paso-5-ejecutar-pruebas-automatizadas-opcional-fuera-de-docker)
6. [Paso 6: Apagado, reinicio limpio y solución de problemas](#paso-6-apagado-reinicio-limpio-y-solución-de-problemas)
7. [Entregas Docker: versión oficial y versión servidor (CD)](#entregas-docker-versión-oficial-y-versión-servidor-cd)
8. [Arquitectura resumida y documentación técnica](#arquitectura-resumida-y-documentación-técnica)

---

## Paso 1: Ubicarse en el repositorio y repos fuente en GitHub

### Repositorios originales que componen este monorepo

Si deseas revisar el desarrollo independiente de cada asignatura, sus ramas históricas o los commits por módulo, puedes ir directamente a los tres repositorios de origen:

| Módulo | Carpeta aquí | Repositorio en GitHub | Qué contiene |
| :--- | :--- | :--- | :--- |
| **Base de Datos (BDY1103)** | `database/` | [NezerkC/taller-base-de-datos-](https://github.com/NezerkC/taller-base-de-datos-) | Entregables EP1 y EP2 (PL/SQL: `PKG_SONIDO_VIVO`, triggers, liquidaciones) y EP3 (MongoDB en rama `feat/ep3-mongodb-consolidada`). |
| **Backend Hexagonal** | `backend/` | [NezerkC/sonido-vivo-backend](https://github.com/NezerkC/sonido-vivo-backend) | API REST Spring Boot (Java 21), JWT stateless, adaptadores Oracle (`SimpleJdbcCall`) y MongoDB (`MongoTemplate`), más 165 pruebas JUnit/ArchUnit. |
| **Frontend Fullstack II** | `frontend/` | [NezerkC/fullstack_2](https://github.com/NezerkC/fullstack_2) | Aplicación React + Vite (`frontend/sonido-vivo-react/`), carrito, checkout y paneles POS/Admin. |

### Qué carpeta revisar según lo que quieras evaluar

```text
proyecto-fullstack/
├── docker-compose.yml                 # Orquestación única (MongoDB + Oracle + Backend + Frontend)
├── .env.example                       # Variables por defecto (docker-compose.yml ya trae fallbacks)
├── .github/workflows/ci.yml           # CI automático en cada push (Maven + oxlint/vite build)
├── contracts/                         # Contratos compartidos (OpenAPI/REST y JSON Schema MongoDB)
├── docs/                              # Guías de integración Backend-BD y Backend-Fullstack
├── database/                          # Historial académico BDY1103 (EP1, EP2, EP3, informes y scripts)
│   ├── parcial 1/                     # Scripts DDL/DML y bloques anónimos EP1
│   ├── parcial 2/ep2_sonido_vivo.sql  # Paquete y triggers originales EP2
│   └── parcial 3/ep3_sonido_vivo.js   # Modelo NoSQL, CRUD y agregaciones EP3
├── backend/                           # API Java 21 / Spring Boot y scripts Docker de bases de datos
│   ├── scripts/oracle/01_pkg_sonido_vivo.sql   # DDL + datos semilla + PKG_SONIDO_VIVO + TRG_AUDITA_VENTA
│   └── scripts/mongo/                          # Validador $jsonSchema, índices y catálogo semilla
└── frontend/
    └── sonido-vivo-react/             # SPA React + Vite servida con Nginx en Docker
```

> **Nota para evaluación de Base de Datos:** los scripts que se ejecutan automáticamente al levantar Docker están en [`backend/scripts/oracle/01_pkg_sonido_vivo.sql`](backend/scripts/oracle/01_pkg_sonido_vivo.sql) (adaptación productiva de [`database/parcial 2/ep2_sonido_vivo.sql`](database/parcial%202/ep2_sonido_vivo.sql) donde el catálogo y el stock pasan a MongoDB) y en [`backend/scripts/mongo/`](backend/scripts/mongo).

### Alcance de la evaluación EA3 (qué entra y qué es material auxiliar)

- **Entra en la evaluación oficial EA3 (DSY1104):**
  - [`docker-compose.yml`](docker-compose.yml): orquestación local oficial de los 4 contenedores (`mongodb`, `oracle`, `backend`, `frontend`).
  - [`backend/`](backend/): código fuente Java 21 / Spring Boot (`src/`), scripts productivos de Oracle/MongoDB (`scripts/`), `pom.xml` y `Dockerfile`.
  - [`frontend/sonido-vivo-react/`](frontend/sonido-vivo-react/): aplicación React + Vite, `Dockerfile` y `nginx.conf`.
  - [`docs/ea3/`](docs/ea3/): entregables documentales (ERS 3.0, Anexos 2, 3 y 4, evidencias en `evidence/` y presentación de defensa `DSY1104_EA3_Presentacion_Defensa_SonidoVivo.pptx`).
  - [`contracts/`](contracts/): contratos compartidos (REST/OpenAPI y JSON Schema MongoDB) como respaldo técnico.
- **No entra en la evaluación EA3 (material histórico, auxiliar o extra):**
  - `deploy/`: configuración extra del servidor Proxmox/CT100 (CD con Dokploy).
  - `frontend/Prueba-Parcial-1/`, `frontend/unidad 2/` y `frontend/.agents/`: maqueta HTML/CSS/JS de EP1, apuntes de clases y reglas locales.
  - `database/`: historial académico de BDY1103 (EP1, EP2 y EP3); útil solo como respaldo de Base de Datos.
  - `backend/progreso.ps1`, `backend/.github/` y `.github/workflows/`: automatizaciones de CI/CD y seguimiento de backlog.

---

## Paso 2: Requisitos previos y puesta en marcha con Docker

### 2.1. Requisitos previos
- **Docker Desktop** (Windows/macOS) o **Docker Engine + Compose v2** (Linux).
- Al menos **5 GB de RAM** asignados a contenedores (`sonidovivo-oracle` usa `mem_limit: 3584m`).
- Puertos disponibles en el equipo host: `5173`, `8080`, `1521` y `27017`.

### 2.2. Clonar, configurar `.env` y levantar los 4 servicios

```bash
git clone https://github.com/NezerkC/proyecto-fullstack.git
cd proyecto-fullstack
cp .env.example .env
# Edita .env y define ADMIN_PASSWORD, VENDEDOR_PASSWORD, CLIENTE_PASSWORD, ORACLE_PASS y JWT_SECRET (>= 32 caracteres)
docker compose up -d --build
```

> **Variables obligatorias en `.env`:** `docker-compose.yml` no incluye contraseñas ni `JWT_SECRET` por defecto. Debes definir `ADMIN_PASSWORD`, `VENDEDOR_PASSWORD`, `CLIENTE_PASSWORD`, `ORACLE_PASS` y `JWT_SECRET` (mínimo 32 caracteres). También puedes ajustar `JWT_ISSUER` (por defecto `sonido-vivo`), `JWT_EXPIRATION_MS` (por defecto `900000`, 15 min) y `JWT_REFRESH_EXPIRATION_MS` (por defecto `604800000`, 7 días).

### 2.3. Esperar a que las bases de datos queden listas

En el **primer arranque**, la imagen oficial de Oracle Database Free (`container-registry.oracle.com/database/free`) descomprime ~4 GB y ejecuta `01_pkg_sonido_vivo.sql` desde `/opt/oracle/scripts/startup`. Esto suele demorar entre **3 y 25+ minutos** en Windows/Docker Desktop según CPU y disco (en arranques posteriores demora entre **1 y 3 minutos**).

`sonidovivo-backend` y `sonidovivo-frontend` esperan automáticamente a que `sonidovivo-mongodb` y `sonidovivo-oracle` pasen su `healthcheck`.

Para monitorear cuándo termina el arranque:

```bash
# Ver el progreso de Oracle hasta leer "DATABASE IS READY TO USE!" (Ctrl+C para salir del log)
docker logs -f sonidovivo-oracle

# Confirmar que los 4 contenedores están activos y saludables (healthy)
docker compose ps
```

El sistema estará listo cuando `docker compose ps` muestre:
- `sonidovivo-mongodb` -> `Up ... (healthy)`
- `sonidovivo-oracle` -> `Up ... (healthy)`
- `sonidovivo-backend` -> `Up ... (healthy)`
- `sonidovivo-frontend` -> `Up ...` en el puerto `5173`

---

## Paso 3: Probar la aplicación web y la API (flujo completo)

### 3.1. URLs y credenciales disponibles

| Servicio / Interfaz | Dirección / Conexión | Credenciales |
| :--- | :--- | :--- |
| **Aplicación Web (React)** | `http://localhost:5173` | Definidas por variables de entorno (`.env`) |
| **Swagger UI (API REST)** | `http://localhost:8080/swagger-ui.html` | Bearer JWT desde `POST /api/v1/auth/login` (access token 15 min + refresh token en `/api/v1/auth/refresh` y revocación en `/api/v1/auth/logout`) |
| **Healthcheck Backend** | `http://localhost:8080/actuator/health` | Público |
| **Oracle Database 23ai** | `localhost:1521/FREEPDB1` | Usuario `ORACLE_USER` (`sonido_vivo`) / clave `ORACLE_PASS` definida en `.env` |
| **MongoDB 7.0** | `mongodb://localhost:27017/sonido_vivo_nosql` | Sin autenticación en modo local |

| Rol de aplicación | Variable de usuario | Variable de contraseña | Vistas habilitadas |
| :--- | :--- | :--- | :--- |
| `ROLE_CLIENTE` | `CLIENTE_USERNAME` (`usuario`) | `CLIENTE_PASSWORD` (definida en `.env`) | Catálogo (`/productos`), carrito (`/carrito`) y compra (`/checkout`) |
| `ROLE_VENDEDOR` | `VENDEDOR_USERNAME` (`vendedor`) | `VENDEDOR_PASSWORD` (definida en `.env`) | Consulta en `/vendedor`: lista y detalle de productos y de boletas (solo lectura en la interfaz) |
| `ROLE_ADMIN` | `ADMIN_USERNAME` (`admin`) | `ADMIN_PASSWORD` (definida en `.env`) | Panel completo (`/admin`), KPIs MongoDB, liquidaciones Oracle, exportación, CRUD, boletas y mantenedor de usuarios; también conserva el POS en `/vendedor` |

### 3.2. Recorrido guiado sugerido

1. **Compra de cliente (integración MongoDB + Oracle en tiempo real):**
   - Entra a `http://localhost:5173/login` e inicia sesión con tu cuenta de cliente (`CLIENTE_USERNAME` / `CLIENTE_PASSWORD` definidos en `.env`) o compra desde `/productos` -> `/carrito` -> `/checkout`.
   - Al confirmar la compra: el backend descuenta el stock atómicamente en MongoDB (`$inc` con guarda `stock_disponible >= cantidad`) y registra cabecera + detalle en Oracle llamando a `PKG_SONIDO_VIVO.SP_REGISTRAR_VENTA`. Si Oracle falla, el backend compensa el stock en MongoDB.
2. **Operación de caja / POS (`/vendedor`):**
   - Inicia sesión con tu cuenta de vendedor (`VENDEDOR_USERNAME` / `VENDEDOR_PASSWORD`) y navega a `http://localhost:5173/vendedor`: solo puede consultar productos (con enlace al detalle) y la lista y el detalle de boletas. El registro de ventas, el ajuste de stock y el alta de clientes quedan para `admin`.
   - Un `CLIENTE` ve su historial en `http://localhost:5173/mis-boletas` (el backend devuelve solo sus boletas).
3. **Panel Administrativo y Liquidaciones Oracle (`/admin`):**
   - Inicia sesión con tu cuenta de administrador (`ADMIN_USERNAME` / `ADMIN_PASSWORD`) en `http://localhost:5173/admin`.
   - Las pestañas **Boletas y Órdenes** (`GET /api/v1/boletas`) y **Usuarios y Roles** (`/api/v1/admin/users`: alta, edición de rol y activación o desactivación) completan la gestión.
   - Revisa las métricas calculadas por el pipeline `$aggregate` de MongoDB, prueba `Exportar CSV / PDF / JSON` (`GET /api/v1/admin/dashboard/export`), ejecuta ajustes masivos de precios/stock y abre la pestaña de **Liquidaciones Oracle** para invocar `PKG_SONIDO_VIVO.SP_LIQUIDAR_CLIENTES`.
4. **Probar endpoints en Swagger (`http://localhost:8080/swagger-ui.html`):**
   - Ejecuta `POST /api/v1/auth/login` con tus credenciales de administrador, copia el `token` JWT (y `refreshToken` para probar `POST /api/v1/auth/refresh` y `POST /api/v1/auth/logout`) y pulsa **Authorize** (`Bearer <token>`).
   - Prueba por ejemplo `POST /api/v1/admin/operations/liquidations` o `GET /api/v1/admin/dashboard/metrics`.

---

## Paso 4: Verificar directamente Oracle PL/SQL y MongoDB

Con los contenedores levantados, puedes entrar directo a ambos motores para inspeccionar tablas, paquetes, triggers, validadores, índices y agregaciones.

### 4.1. Verificar Oracle 23ai (`PKG_SONIDO_VIVO`, `TRG_AUDITA_VENTA` y `LOG_ERRORES`)

Abre SQL*Plus dentro del contenedor como esquema `SONIDO_VIVO`:

```bash
docker exec -it sonidovivo-oracle sqlplus sonido_vivo/secret@//localhost:1521/FREEPDB1
```

Dentro de SQL*Plus, pega el siguiente bloque paso a paso para comprobar los 5 clientes semilla, registrar una venta, ejecutar una liquidación, ver la auditoría del trigger y provocar un error controlado (`ORA-20001`) registrado por `PRAGMA AUTONOMOUS_TRANSACTION`:

```sql
SET SERVEROUTPUT ON SIZE UNLIMITED;

-- 1. Clientes iniciales cargados via MERGE (5 registros)
SELECT id_cliente, rut, nombres, apellidos, tipo_cliente
  FROM cliente
 ORDER BY id_cliente;

-- 2. Venta + calculo de descuento + liquidacion mediante PKG_SONIDO_VIVO
DECLARE
    v_ref      VARCHAR2(30);
    v_bruto    NUMBER;
    v_desc     NUMBER;
    v_neto     NUMBER;
    v_clientes NUMBER;
    v_total    NUMBER;
    v_msg      VARCHAR2(200);
BEGIN
    PKG_SONIDO_VIVO.SP_REGISTRAR_VENTA(1, 'G-FND-STRAT-01', 1, 849990, v_ref, v_bruto, v_desc, v_neto);
    DBMS_OUTPUT.PUT_LINE('Venta creada: ' || v_ref || ' | Bruto=' || v_bruto);

    DBMS_OUTPUT.PUT_LINE('Descuento estimado cliente 1: ' || PKG_SONIDO_VIVO.FN_CALCULAR_DESCUENTO(1, v_bruto));

    PKG_SONIDO_VIVO.SP_LIQUIDAR_CLIENTES(TRUNC(SYSDATE), v_clientes, v_total, v_msg);
    DBMS_OUTPUT.PUT_LINE(v_msg || ' | Total neto=' || v_total);
    COMMIT;
END;
/

-- 3. Comprobar liquidacion generada y auditoria de TRG_AUDITA_VENTA
SELECT id_liquidacion, id_cliente, total_bruto, tasa_descuento_pct, monto_descuento, total_neto
  FROM liquidacion_cliente;

SELECT id_auditoria, tabla_afectada, operacion, TO_CHAR(fecha_operacion, 'YYYY-MM-DD HH24:MI:SS') AS fecha
  FROM auditoria_operacion;

-- 4. Provocar ORA-20001 (cliente inexistente) para verificar PRAGMA AUTONOMOUS_TRANSACTION
DECLARE
    v_ref VARCHAR2(30); v_bruto NUMBER; v_desc NUMBER; v_neto NUMBER;
BEGIN
    PKG_SONIDO_VIVO.SP_REGISTRAR_VENTA(999, 'G-FND-STRAT-01', 1, 849990, v_ref, v_bruto, v_desc, v_neto);
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error esperado: ' || SQLERRM);
END;
/

SELECT id_log, codigo_error, modulo_origen, mensaje_error
  FROM log_errores;
```

Para salir de SQL*Plus escribe `EXIT`.

### 4.2. Verificar MongoDB (`sonido_vivo_nosql`)

Abre la consola `mongosh` dentro del contenedor (funciona igual en Windows PowerShell, macOS y Linux sin problemas de escape de `$`):

```bash
docker exec -it sonidovivo-mongodb mongosh sonido_vivo_nosql
```

Dentro de `mongosh`, ejecuta estas consultas para verificar conteo de catálogo, los 4 índices (`idx_codigo_unique`, `idx_cat_precio`, `idx_tags`, `idx_espec_tipo`), el validador `$jsonSchema` y el pipeline `$aggregate`:

```javascript
// 1. Conteo de productos cargados (seed de 50 productos + base)
db.productos.countDocuments()

// 2. Indices configurados
db.productos.getIndexes().map(i => i.name)

// 3. Regla de validacion $jsonSchema vigente
db.getCollectionInfos({ name: 'productos' })[0].options.validator

// 4. Valorizacion de inventario por categoria ($aggregate)
db.productos.aggregate([
  { $match: { estado: 'ACTIVO' } },
  { $group: {
      _id: '$categoria',
      unidades: { $sum: '$stock_disponible' },
      valor_clp: { $sum: { $multiply: ['$precio_clp', '$stock_disponible'] } }
  }},
  { $sort: { valor_clp: -1 } }
]).toArray()
```

Para salir de `mongosh` escribe `exit`.

---

## Paso 5: Ejecutar pruebas automatizadas (opcional, fuera de Docker)

- **Backend (165 pruebas unitarias, de integración web y de arquitectura hexagonal ArchUnit):**
  ```bash
  cd backend
  ./mvnw test -B        # En Windows PowerShell: .\mvnw.cmd test -B
  ```
- **Frontend (lint con `oxlint` y compilación de producción con `vite build`):**
  ```bash
  cd frontend/sonido-vivo-react
  npm ci
  npm run lint
  npm run build
  ```
- **Frontend E2E con Playwright (requiere el stack levantado en `http://localhost:5173`):**
  ```bash
  cd frontend/sonido-vivo-react
  BASE_URL="http://localhost:5173" npm run test:ui
  # En Windows PowerShell:
  $env:BASE_URL="http://localhost:5173"; npm run test:ui
  ```

---

## Paso 6: Apagado, reinicio limpio y solución de problemas

- **Detener los contenedores conservando los datos en volúmenes:**
  ```bash
  docker compose down
  ```
- **Reiniciar el proyecto desde cero (borra `oracle_data` y `mongo_data` para reejecutar seeds e init SQL):**
  ```bash
  docker compose down -v
  docker compose up -d --build
  ```

### Problemas frecuentes

| Síntoma | Causa probable | Cómo resolverlo |
| :--- | :--- | :--- |
| `sonidovivo-oracle` tarda varios minutos o queda en `health: starting` | Primer inicio descomprimiendo ~4 GB de Oracle Free en Docker Desktop | Revisar `docker logs -f sonidovivo-oracle`; el `healthcheck` tolera hasta 30 min (`start_period: 1800s`). |
| `sonidovivo-oracle` muere o marca `unhealthy` enseguida | Docker tiene menos de 5 GB de RAM asignados | Subir memoria de Docker Desktop a >= 6 GB y ejecutar `docker compose up -d`. |
| Error de puerto en uso al iniciar (`5173`, `8080`, `1521`, `27017`) | Otro servicio local (Oracle, Mongo o Vite previo) ocupa el puerto | Detener el servicio en conflicto o ajustar `BACKEND_HOST_PORT` en `.env`. |
| Quiero repetir la evaluación con bases limpias | Hay ventas/liquidaciones previas guardadas en volúmenes | Ejecutar `docker compose down -v` y luego `docker compose up -d --build`. |

---

## Entregas Docker: versión oficial y versión servidor (CD)

Este repositorio mantiene **dos** formas de ejecutar el sistema. **La versión oficial es la que se usa para la evaluación**; la del servidor es un extra que no forma parte de la rúbrica.

| | **Oficial (evaluación, local)** | **Extra oficial (servidor)** |
| :--- | :--- | :--- |
| Archivo | [`docker-compose.yml`](docker-compose.yml) | [`deploy/docker-compose.proxmox.yml`](deploy/docker-compose.proxmox.yml) |
| Servicios | MongoDB 7.0, Oracle 23ai, backend y frontend | Solo backend y frontend |
| Imágenes | Se construyen desde el código fuente (`build`) | Imágenes ya construidas en GHCR (`ghcr.io/nezerkc/sonidovivo-backend` y `sonidovivo-frontend`) |
| Bases de datos | Contenedores propios del compose | Oracle 23ai y MongoDB compartidos de CT100 (`192.168.3.150`), sin duplicarlos |
| Secretos | Valores por defecto de desarrollo | Obligatorios por variable de entorno (`${VAR:?}`), sin valores por defecto |
| Red | `sonidovivo-net` | `dokploy-network` (externa) con Traefik |
| Puertos | Frontend `5173`, backend `8080` | Frontend `5173`, backend `8085` |
| Acceso | `http://localhost:5173` | `https://sonidovivo.nzrkc.com` |
| Cómo ejecutar | `docker compose up -d --build` (ver Paso 2) | Lo despliega el pipeline de CD vía Dokploy (no se levanta a mano) |

### Despliegue al servidor (CD)

El workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (`Monorepo CI/CD`) ejecuta en cada push a `main`:

1. `Backend Maven Tests` y `Frontend Lint and Build`.
2. `Publish Backend/Frontend Image (GHCR)`: construye y publica las imágenes con tags `latest` y el SHA del commit.
3. `Deploy to Proxmox CT100 (Dokploy)`: llama al webhook de Dokploy y luego ejecuta un smoke test sobre `/api/v1/public/products`.

Configuración requerida en GitHub (solo nombres, nunca valores en el repositorio):

- Secret `DOKPLOY_DEPLOY_WEBHOOK_URL`. Si no existe, el deploy remoto se omite.
- Variable opcional `SONIDOVIVO_SMOKE_URL` (por defecto `https://sonidovivo.nzrkc.com/api/v1/public/products`).
- Variables de entorno del compose del servidor definidas en Dokploy: `ADMIN_PASSWORD`, `VENDEDOR_PASSWORD`, `CLIENTE_PASSWORD`, `MONGO_URI`, `ORACLE_PASS` y `JWT_SECRET`.

Checklist para verificar que el CD llegó al servidor:

- [ ] La última corrida de `Monorepo CI/CD` en `main` está en verde (incluye `Deploy to Proxmox CT100 (Dokploy)`).
- [ ] En CT100, `sonidovivo-backend` figura `healthy` y `sonidovivo-frontend` figura `Up` con la imagen `:latest` recién publicada (`ssh -n root@192.168.3.3 "pct exec 100 -- docker ps"`).
- [ ] `https://sonidovivo.nzrkc.com/`, `/api/v1/public/products` y `/api/v2/productos` responden `200`.
- [ ] Swagger UI y OpenAPI del backend están en `http://192.168.3.150:8085/swagger-ui.html` y `/v3/api-docs`. El dominio público no los expone, porque el nginx del frontend solo hace proxy de `/api/`.

Más detalle de las bases compartidas en [`backend/docs/DEPLOYMENT_ORACLE_MONGO_CT100.md`](backend/docs/DEPLOYMENT_ORACLE_MONGO_CT100.md).

---

## Arquitectura resumida y documentación técnica

- **Oracle Database 23ai (`FREEPDB1`, esquema `SONIDO_VIVO`):** tablas `CLIENTE`, `VENTA`, `DETALLE_VENTA`, `LIQUIDACION_CLIENTE`, `LOG_ERRORES`, `AUDITORIA_OPERACION` y `SEQ_*`; paquete `PKG_SONIDO_VIVO` (`fn_tasa_descuento`, `fn_calcular_descuento`, `sp_registrar_venta`, `sp_liquidar_clientes` con bloqueo `SHARE ROW EXCLUSIVE`, `sp_registrar_log` con `PRAGMA AUTONOMOUS_TRANSACTION`) y trigger `TRG_AUDITA_VENTA`.
- **MongoDB 7.0 (`sonido_vivo_nosql`, colección `productos`):** validación estricta `$jsonSchema` (`validationLevel: strict`, `validationAction: error`), índices `idx_codigo_unique`, `idx_cat_precio`, `idx_tags` e `idx_espec_tipo`, decremento atómico de stock con `$inc` y analítica con `$aggregate`.

### Enlaces a contratos y manuales internos

- [Contrato de Persistencia MongoDB](contracts/CONTRACT_DATABASE_MONGODB.md)
- [Contrato REST y OpenAPI](contracts/CONTRACT_FULLSTACK_REST.md)
- [Integración Backend y Base de Datos](docs/BACKEND_DATABASE_INTEGRATION.md)
- [Integración Backend y Fullstack](docs/BACKEND_FULLSTACK_INTEGRATION.md)
- [Detalle de Integración Oracle PL/SQL](backend/docs/ORACLE_PLSQL_INTEGRATION.md)
- [Documentación del Taller de Base de Datos (BDY1103)](database/README.md)
