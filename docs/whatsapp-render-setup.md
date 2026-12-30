# Guía Paso a Paso para Desplegar en Render (WhatsApp QR + Supabase)

> **¿Por qué salió el error `No public image found`?**
> Porque Evolution API v2 movió su repositorio oficial de Docker Hub a **`evoapicloud/evolution-api:latest`** (la ruta antigua `atendai/evolution-api:...` ya no está disponible públicamente).
>
> **¿Puedo usar mi mismo Supabase como base de datos?**
> **¡Sí!** No necesitas crear una base de datos aparte en Render. Puedes usar tu mismo proyecto de Supabase creando un esquema separado (`?schema=evolution`) para que no se mezcle con las tablas de tu tienda.

---

## Escenario A (Recomendado): Desplegar Evolution API (WhatsApp QR) en Render usando tu Supabase

*(Usa esto si tu tienda web `limpieza-rr-v2` corre en Vercel o en otro hosting y solo quieres el conector de WhatsApp QR + Grupos en Render).*

### 1. Ejecutar la migración SQL en Supabase
1. Abre **Supabase Dashboard** → **SQL Editor**.
2. Copia y ejecuta todo el contenido de `supabase/migrations/004_whatsapp_center.sql`.
   - Esto crea las tablas del Centro WhatsApp en tu tienda **y también crea el esquema `evolution`** en tu mismo Postgres de Supabase.

### 2. Obtener la URL de conexión de tu Supabase (Session Pooler)
1. En tu proyecto de **Supabase Dashboard**, haz clic arriba en el botón **Connect** (o ve a **Project Settings → Database**).
2. En **Method**, selecciona **Session pooler** (puerto **`5432`**, compatible con IPv4 de Render y con las migraciones internas de Evolution API — *no uses el puerto 6543 de Transaction pooler*).
3. Copia la cadena **URI**, reemplaza `[YOUR-PASSWORD]` por la contraseña de tu base de datos Supabase *(si tiene caracteres especiales como `@` o `#`, codifícalos en URL, ej. `@` → `%40`)* y agrega **`?schema=evolution`** al final.
   - Debe verse así:
     `postgresql://postgres.TU_PROJECT_REF:TU_PASSWORD@aws-0-us-east-1.pooler.supabase.com:5432/postgres?schema=evolution`

### 3. Crear el servicio Docker de Evolution API en Render
1. Entra a [dashboard.render.com](https://dashboard.render.com) → **New +** → **Web Service**.
2. En **Source**, selecciona **Existing Image** *(NO conectes el repositorio `limpieza-rr-v2`)*.
3. En **Image URL**, pega exactamente:
   ```text
   evoapicloud/evolution-api:latest
   ```
   *(Si prefieres probar sin prefijo o con prefijo: `evoapicloud/evolution-api:latest` o `docker.io/evoapicloud/evolution-api:latest` funcionan igual en Render).*
4. Nombre del servicio: `limpiezarr-evolution-api`.
5. Plan: **Starter** (el plan Free se suspende por inactividad y desconecta la sesión de WhatsApp; para pruebas rápidas funciona, para operación diaria usa Starter).
6. En **Environment Variables**, agrega estas variables:

| Key | Value |
| --- | --- |
| `SERVER_PORT` | `8080` |
| `SERVER_URL` | `https://limpiezarr-evolution-api.onrender.com` *(cámbialo si usaste otro nombre)* |
| `AUTHENTICATION_TYPE` | `apikey` |
| `AUTHENTICATION_API_KEY` | Inventa una clave larga segura (ej: `lrr_wa_9f83a7c2e1b4d509`) |
| `DATABASE_PROVIDER` | `postgresql` |
| `DATABASE_CONNECTION_URI` | Pega la URL de Supabase del Paso 2 (terminada en `?schema=evolution`) |
| `DATABASE_CONNECTION_CLIENT_NAME` | `evolution_exchange` |
| `DEL_INSTANCE` | `false` |
| `CONFIG_SESSION_PHONE_CLIENT` | `Limpieza RR` |
| `CONFIG_SESSION_PHONE_NAME` | `Chrome` |
| `CONFIG_SESSION_PHONE_VERSION` | `2.3000.1028450369` *(evita que WhatsApp bloquee el QR en v2.3.x)* |
| `NODE_OPTIONS` | `--network-family-autoselection-attempt-timeout=1000` *(estabiliza conexión IPv4 en Render)* |
| `QRCODE_LIMIT` | `30` |
| `CACHE_LOCAL_ENABLED` | `true` |
| `CACHE_REDIS_ENABLED` | `false` |

7. Haz clic en **Deploy Web Service**.

### 4. Conectar y escanear el QR desde tu Panel Admin
1. Abre tu tienda en `/admin/whatsapp` → pestaña **Conexión QR / Meta**.
2. Elige **Conector QR (Render)**.
3. Llena los 3 campos:
   - **URL de Evolution API en Render**: la URL pública de tu servicio en Render (ej. `https://limpiezarr-evolution-api.onrender.com`).
   - **API Key global**: la misma `AUTHENTICATION_API_KEY` del paso 3.
   - **Nombre de instancia**: `limpiezarr`.
4. Haz clic en **Guardar Configuración**.
5. Haz clic en **Generar QR** y escanéalo desde tu celular:
   - WhatsApp → **Dispositivos vinculados** → **Vincular un dispositivo**.
6. Presiona **Verificar conexión** para confirmar el estado **Conectado**.

### 5. Configurar Webhook (respuestas entrantes) y Grupos
1. En **Conexión QR / Meta**, copia tu **Webhook URL** (`https://tu-dominio.com/api/whatsapp/webhook`).
2. Entra a `https://tu-servicio.onrender.com/manager`, inicia sesión con tu `AUTHENTICATION_API_KEY`, entra a la instancia `limpiezarr` → **Webhooks**, pega la URL y marca el evento `MESSAGES_UPSERT`.
3. En `/admin/whatsapp` → pestaña **Grupos**, presiona **Sincronizar desde WhatsApp** y vincula tus grupos (`Domicilios y Bodega`, `Administración y Pagos`, `Clientes y Conjuntos`).
4. En **Plantillas**, enciende los switches de **Envío automático** y activa **Automatización ACTIVA**.

---

## Escenario B: Si también quieres alojar la tienda Next.js (`limpieza-rr-v2`) en Render

Si además quieres desplegar el repositorio `limpieza-rr-v2` como Web Service en Render:
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Environment Variables obligatorias:**
  - `SESSION_SECRET`: clave secreta aleatoria de 32+ caracteres
  - `NEXT_PUBLIC_SUPABASE_URL`: URL de tu proyecto Supabase
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Anon Key de Supabase
  - `SUPABASE_SERVICE_ROLE_KEY`: Service Role Key de Supabase
  - `NEXT_PUBLIC_SITE_URL`: URL pública de tu app en Render
  - `NEXT_PUBLIC_WA_NUMBER`: `573228230206`
  - `ALLOWED_ORIGINS`: tu URL de Render y `https://limpiezarr.com`

---

## Paso futuro: Migrar a Meta Business Cloud API

1. Ve a `/admin/whatsapp` → **Conexión QR / Meta**.
2. Selecciona **Meta Business API**.
3. Ingresa **Phone Number ID**, **Access Token permanente** y **Verify Token**.
4. Configura el Webhook en Meta Developers apuntando a `https://tu-dominio.com/api/whatsapp/webhook` con ese mismo **Verify Token**.
