# Guía de Configuración: Centro WhatsApp (QR en Render + Meta Business)

Esta guía te explica paso a paso cómo activar la mensajería instantánea hacia **clientes, personas y grupos de WhatsApp**, las **plantillas automáticas** y el cambio futuro a **Meta Business Cloud API**.

---

## Paso 1: Ejecutar la migración SQL en Supabase

1. Abre tu proyecto en **Supabase Dashboard** → **SQL Editor**.
2. Copia y ejecuta todo el contenido de `supabase/migrations/004_whatsapp_center.sql`.
3. Esto crea las tablas `whatsapp_config`, `whatsapp_groups`, `whatsapp_templates` (con 9 plantillas listas en COP) y `whatsapp_messages`.

---

## Paso 2: Desplegar Evolution API en Render (Conector QR)

1. Sube este repositorio a GitHub (o crea un nuevo **Blueprint** en [Render](https://dashboard.render.com) apuntando a `deploy/render-evolution/render.yaml`).
   - *Alternativa manual*: crea un **PostgreSQL** en Render y un **Web Service** con imagen Docker `docker.io/atendai/evolution-api:v2.2.3`, asignando las variables del archivo `render.yaml`.
2. Revisa que `SERVER_URL` coincida con la URL real que te asigne Render (por ejemplo `https://limpiezarr-evolution-api.onrender.com`).
3. Copia el valor de `AUTHENTICATION_API_KEY` desde la pestaña **Environment** de tu servicio en Render.

---

## Paso 3: Conectar y escanear el Código QR en Limpieza RR

1. Entra al panel admin: **`/admin/whatsapp`** → pestaña **Conexión QR / Meta**.
2. Selecciona **Conector QR (Render)**.
3. Ingresa:
   - **URL de Evolution API en Render**: tu URL `https://...onrender.com`
   - **API Key global**: la `AUTHENTICATION_API_KEY` de Render
   - **Nombre de instancia**: `limpiezarr` (o el que prefieras)
4. Haz clic en **Guardar Configuración**.
5. Haz clic en **Generar QR** y escanéalo desde tu celular:
   - WhatsApp → **Dispositivos vinculados** → **Vincular un dispositivo**.
6. Presiona **Verificar conexión** para confirmar el estado **Conectado ✓**.

---

## Paso 4: Configurar el Webhook para recibir respuestas entrantes

1. En `/admin/whatsapp` → **Conexión QR / Meta**, copia la **Webhook URL** (por ejemplo `https://limpiezarr.com/api/whatsapp/webhook`).
2. Si configuraste un **Secreto Webhook** opcional en Limpieza RR, agrégalo como `?secret=TU_SECRETO` o en el header `x-webhook-secret`.
3. En tu panel de Evolution API (`https://tu-servicio.onrender.com/manager`) entra a tu instancia `limpiezarr` → **Webhooks**:
   - Activa el Webhook, pega la URL y marca el evento `MESSAGES_UPSERT`.
4. Desde ese momento, las respuestas de clientes y mensajes de grupos aparecerán en la pestaña **Mensajería** dentro de **Historial de Mensajes**.

---

## Paso 5: Sincronizar Grupos y Activar Plantillas Automáticas

1. Ve a `/admin/whatsapp` → pestaña **Grupos**.
2. Haz clic en **Sincronizar desde WhatsApp**.
3. Vincula con 1 clic los grupos reales de tu cuenta a:
   - **Domicilios y Bodega** (`domicilios`)
   - **Administración y Pagos** (`pagos`)
   - **Clientes y Conjuntos** (`difusion`)
4. Ve a la pestaña **Plantillas**:
   - Edita el texto de cualquier plantilla si deseas ajustarlo (puedes insertar variables como `{nombre}`, `{pedido_id}`, `{total}`, `{productos}`, `{direccion}`, `{link_resena}`).
   - Enciende el switch **Envío automático** en las plantillas que quieras automatizar (ej. nuevo pedido, pago validado, pedido en camino, pedido entregado).
   - Activa el switch superior **Automatización ACTIVA**.

---

## Paso 6: Migrar en el futuro a Meta Business Cloud API

Cuando quieras pasar tus notificaciones 1-a-1 con clientes a la API oficial de Meta Business:

1. Crea una app en [Meta for Developers](https://developers.facebook.com/) con el producto **WhatsApp**.
2. En `/admin/whatsapp` → **Conexión QR / Meta**, cambia la tarjeta seleccionada a **Meta Business API**.
3. Pega tu **Phone Number ID**, **Access Token permanente** y **Verify Token**.
4. Configura el Webhook en Meta apuntando a `https://limpiezarr.com/api/whatsapp/webhook` usando el mismo **Verify Token**.
5. Guarda y verifica el estado. *(Nota: Meta Cloud API oficial no soporta envío a grupos tradicionales; para grupos debes mantener Evolution API).*
