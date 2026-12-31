# DESIGN.md — Limpieza RR v2

Sistema de diseño oficial del proyecto (**VoltAgent/awesome-design-md**). Fuente de verdad de tokens y estilos globales: [src/app/globals.css](src/app/globals.css).

## 1. Visual Theme & Atmosphere

- **Estilo:** *Esmeralda Crystal + WJG Pro* — frescura de hogar, limpieza visual, superficies translúcidas (glassmorphism sutil) y controles táctiles de alto contraste.
- **Temas soportados:** Light (`[data-theme="light"]`, fondo `#FAFCFB`) y Dark (`[data-theme="dark"]`, fondo `#070E0D`). El tema inicial se aplica sin *flash* en `src/app/layout.tsx` usando `localStorage['lrr-theme']` y `prefers-color-scheme`.
- **Atmósfera:** acentos esmeralda/menta suaves en fondo radial (fijos solo en desktop `>= 1024px` para preservar fluidez en iOS/móvil).

## 2. Color Palette & Surface Elevation

| Token | Light | Dark | Uso |
| --- | --- | --- | --- |
| `--color-primary` | `#0D9488` | `#14B8A6` | Acciones primarias, focos, links activos |
| `--color-primary-dark` | `#0F766E` | `#0D9488` | Hover y contraste reforzado |
| `--color-accent` | `#06D6A0` | `#34D399` | Degradados de marca y énfasis positivo |
| `--color-amber` | `#F59E0B` | `#F59E0B` | Estrellas de reseña y alertas |
| `--bg-primary` | `#FAFCFB` | `#070E0D` | Lienzo principal |
| `--bg-secondary` | `#FFFFFF` | `#0E1B18` | Superficies elevadas / inputs secundarios |
| `--bg-tertiary` | `#F0F7F5` | `#142622` | Fondos suaves, skeletons, hover neutro |
| `--bg-card` | `rgba(255,255,255,0.92)` | Gradiente `#12221E` → `#0C1714` | Tarjetas glassmórficas (`.lrr-card`) |
| `--text-primary` | `#0F172A` | `#F1F5F3` | Títulos y lectura principal |
| `--text-secondary` | `#334155` | `#C8D5D0` | Cuerpo secundario |
| `--text-tertiary` | `#64748B` | `#8A9A94` | Metadatos y placeholders |
| `--border-default` | `#D1F0E8` | `rgba(45,212,191,0.16)` | Contornos estándar |
| `--border-active` | `rgba(13,148,136,0.45)` | `rgba(45,212,191,0.50)` | Estado activo / hover de tarjetas |

- **Badges semánticos:** `--badge-{neutral,primary,success,warning,danger,info,accent}-{bg,border,text}` para estados de pago, envío, stock y rol.
- **Elevación:** `--shadow-sm` (reposo), `--shadow-md` + `--shadow-glow` (hover interactivo), `--shadow-lg` / `--shadow-xl` (popovers y modales).

## 3. Typography & Numeric Hierarchy

- **Display (`--font-display`):** `Bricolage Grotesque` — títulos (`h1`–`h6`), botones (`.btn`), nombres de marca y KPIs. Weight `700`–`800`, `letter-spacing: -0.02em`.
- **Body (`--font-body`):** `Plus Jakarta Sans` — lectura, formularios, tablas y etiquetas.
- **Monospace (`--font-mono`):** `JetBrains Mono`, `Fira Code` para códigos técnicos.
- **Números tabulares obligatorios:** aplicar `.tabular-nums` en todos los precios COP, cantidades de carrito, métricas KPI y códigos de pedido (`LRR-00001`). `input[type="number"]` ya lo hereda globalmente.

## 4. Layout Rhythm, Components & Patterns

- **Contenedor:** `.container` con `max-width: 1280px` y padding lateral responsive (`16px` móvil / `32px` desde `768px`).
- **Grid de catálogo:** `.grid-products` (`minmax(260px, 1fr)` en desktop, `minmax(162px, 1fr)` en `<= 640px`).
- **Ergonomía táctil:** `.btn` con `min-height: 44px` (`48px` `.btn-lg`, `38px` `.btn-sm`). Inputs, selects y textareas usan `font-size: 16px` en `<= 768px` para evitar zoom automático en iOS Safari.
- **Radios:** `--radius-sm` (8px), `--radius-md` (12px), `--radius-lg` (18px), `--radius-xl` (24px), `--radius-pill` (9999px).
- **Primitivos reutilizables (`src/components/ui/primitives/` — fuente única exportada desde `src/components/ui/index.ts`):**
  - **Acciones:** `LrrButton`, `LrrLinkButton` (enlaces internos/externos con paridad exacta de variantes), `LrrIconButton` (botones compactos/circulares con `label` accesible).
  - **Superficies y Feedback:** `LrrCard` (compatible Server/Client, prop `as`), `LrrStatCard`, `LrrBadge`, `LrrAlert` (`info`/`warning`/`success`/`danger`), `LrrEmptyState`, `LrrSkeleton`.
  - **Datos y Colecciones:** `LrrList` / `LrrListItem` (listas estructuradas con `.tabular-nums`), `LrrTable` (contenedor glassmórfico con scroll horizontal para tablas `/admin/*`).
  - **Controles y Navegación:** `LrrSearchInput`, `LrrTextInput` / `LrrTextArea`, `LrrNumberInput`, `LrrSwitch`, `LrrTabs`, `LrrSectionHeader`, `LrrModal`, `LrrConfirmModal` y `LrrSelect` (`src/components/ui/LrrSelect.tsx`).
- **Accesibilidad:** `:focus-visible` con anillo `2px solid var(--color-primary)`, utilidad `.sr-only`, y bloque `@media (prefers-reduced-motion: reduce)`.

## 5. Do's & Don'ts

- **Do:** usar siempre variables CSS (`var(--...)`) y primitivos `Lrr*` para mantener paridad entre Light/Dark y entre tienda y `/admin`.
- **Do:** aplicar `.tabular-nums` en montos COP, cantidades, fechas cortas e IDs.
- **Do:** respetar `prefers-reduced-motion` tanto en CSS como en animaciones/timers JS (ej. carrusel de `Hero`).
- **Don't:** inventar paletas paralelas, colores hex sueltos en componentes ni fuentes no registradas en `src/app/layout.tsx`.
- **Don't:** usar `background-attachment: fixed` en móvil ni exponer datos sensibles (como `telefono` o `costo`) en vistas públicas.
