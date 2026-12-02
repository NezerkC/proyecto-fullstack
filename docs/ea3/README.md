# Entregables Documentales EA3 — Sonido Vivo (DSY1104)

**Fecha límite de entrega en AVA:** Martes 01 de diciembre de 2026, 23:59 hrs (1 intento, SafeAssign activo).  
**Defensa oral individual (60% de EA3):** Miércoles 02 de diciembre de 2026.

## Archivos generados en esta carpeta

| Entregable oficial (Anexo 1) | Archivo | Estado |
| :--- | :--- | :--- |
| **5. Documento ERS (terminado)** | `ERS_Sonido_Vivo_Revision_3_0_EA3.docx` | Base completa (Revisión 3.0) |
| **6. Manual de Usuario (Anexo 4)** | `DSY1104_EA3_Anexo_4_Manual_de_Usuario_SonidoVivo.docx` | Completo; 12/12 capturas insertadas (Figura 1 = equivalente del servidor CT100) |
| **7. Matriz Documentación APIs (Anexo 3)** | `DSY1104_EA3_Anexo_3_Documentacion_APIs_SonidoVivo.xlsx` | Completa (36 operaciones `/v1` y `/v2` + `/actuator/health`, conciliadas con `/v3/api-docs`) |
| **8. Documento APIs e Integración (Anexo 2)** | `DSY1104_EA3_Anexo_2_Documentacion_APIs_e_Integracion_SonidoVivo.docx` | Completo; 5/5 capturas insertadas |
| **Presentación Defensa Oral** | `DSY1104_EA3_Presentacion_Defensa_SonidoVivo.pptx` | Subida en `docs/ea3/` (PR #20) |

## Checklist final tras cerrar Issues `#1`, `#2`, `#3` y `#5`

### 1. Capturas pendientes para Anexo 2 (`APIs e Integración`, 5 figuras)
Cada captura se inserta dentro del recuadro negro (`1px solid black`) ya creado en el documento:
- [x] **Figura 1:** `http://localhost:8080/swagger-ui.html` mostrando endpoints `/v1`, `/v2` y botón `Authorize`.
- [x] **Figura 2:** `/productos` + DevTools Network mostrando `GET /api/v1/public/products` (o `/api/v2/productos`) con `200 OK`.
- [x] **Figura 3:** Petición `POST` autenticada con `Authorization: Bearer <JWT>` y respuesta `201 Created`.
- [x] **Figura 4:** Respuesta `403 Forbidden` al invocar una ruta `ADMIN` con token de `ROLE_VENDEDOR` o `ROLE_CLIENTE`.
- [x] **Figura 5:** Evidencia de ejecución en verde de pruebas (`npm run test:run` + `./mvnw test -B` / GitHub Actions CI).

### 2. Capturas pendientes para Anexo 4 (`Manual de Usuario`, 12 figuras)
- [x] **Figura 1:** Terminal con `docker compose ps` (los 4 contenedores `Up`/`healthy`). Se usa el equivalente real del servidor CT100 (`docker ps`, 4 contenedores Up/healthy; `evidence/a4_fig01_docker_ps_server.png`).
- [x] **Figura 2:** Navegador en `http://localhost:8080/swagger-ui.html`.
- [x] **Figura 3:** Formulario de registro en `http://localhost:5173/registro`.
- [x] **Figura 4:** Pantalla de login en `http://localhost:5173/login`.
- [x] **Figura 5:** Portada de tienda pública `http://localhost:5173/`.
- [x] **Figura 6:** Catálogo en línea `http://localhost:5173/productos`.
- [x] **Figura 7:** Ficha técnica y reseñas `http://localhost:5173/producto/<SKU>`.
- [x] **Figura 8:** Comprobante de compra en `http://localhost:5173/checkout`.
- [x] **Figura 9:** Vista `ROLE_VENDEDOR` solo lectura en `http://localhost:5173/vendedor`.
- [x] **Figura 10:** Dashboard KPIs MongoDB y botones CSV/PDF/JSON en `http://localhost:5173/admin`.
- [x] **Figura 11:** Mantenedor CRUD de Productos y pestaña Usuarios/Roles en `/admin`.
- [x] **Figura 12:** Listado/detalle de Boletas y pestaña Liquidaciones Oracle en `/admin`.

### 3. Comandos para generar los `.zip` limpios de entrega (PowerShell)

Ejecutar desde la raíz del repositorio una vez fusionados todos los PRs en `main`:

```powershell
# 1. ZIP limpio de Frontend (sin node_modules, dist, coverage ni .env)
$feStage = Join-Path $env:TEMP "sonido-vivo-frontend-ea3"
Remove-Item $feStage -Recurse -Force -ErrorAction SilentlyContinue
robocopy "frontend\sonido-vivo-react" $feStage /E /XD node_modules dist coverage .git /XF .env | Out-Null
Compress-Archive -Path "$feStage\*" -DestinationPath "docs\ea3\SonidoVivo_Frontend_EA3.zip" -Force

# 2. ZIP limpio de Backend (sin target, .env ni archivos temporales)
$beStage = Join-Path $env:TEMP "sonido-vivo-backend-ea3"
Remove-Item $beStage -Recurse -Force -ErrorAction SilentlyContinue
robocopy "backend" $beStage /E /XD target .git .idea /XF .env | Out-Null
Compress-Archive -Path "$beStage\*" -DestinationPath "docs\ea3\SonidoVivo_Backend_EA3.zip" -Force
```


> Capturas tomadas el 02/12/2026 desde el entorno desplegado (https://sonidovivo.nzrkc.com y API en 192.168.3.150:8085); archivos en `docs/ea3/evidence/`.
