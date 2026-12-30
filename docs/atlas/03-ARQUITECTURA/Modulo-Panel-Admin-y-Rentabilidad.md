---
titulo: "Módulo Panel Admin y Rentabilidad"
tipo_nota: modulo
capa: frontend
riesgo: medio
estado: activo
archivos_clave:
  - "src/app/admin/dashboard/DashboardClient.tsx"
  - "src/app/admin/rentabilidad/RentabilidadClient.tsx"
  - "src/app/admin/clientes/ClientesClient.tsx"
  - "src/components/admin/AdminNav.tsx"
  - "src/lib/utils/pdfGenerator.ts"
lineas_aprox: 3400
actualizado: 2026-12-23
tags:
  - atlas/modulo
---

# Módulo Panel Admin y Rentabilidad

## Responsabilidad
Reúne las 11 secciones administrativas (dashboard KPIs, pedidos, inventario, clientes, proveedores, rentabilidad, cupones, reseñas, usuarios, login y WhatsApp) con componentes modularizados y de tamaño saludable (máx. ~607 líneas).

## Archivos clave
- `src/app/admin/dashboard/DashboardClient.tsx` — **607 líneas** (+ subcomponentes `SalesChart`, `CategoryChart`, `RatingChart`, `HourlyChart`, `TopClientesTable`, `TopProductsTable`, `KpiCard`).
- `src/app/admin/rentabilidad/RentabilidadClient.tsx` — **504 líneas**.
- `src/app/admin/clientes/ClientesClient.tsx` — **442 líneas**.
- `src/components/admin/AdminNav.tsx` — **353 líneas**.
- `src/lib/utils/pdfGenerator.ts`: generación de facturas/reportes con `jsPDF`.

## Hallazgos asociados
- [[AGES-002-Sin-Suite-De-Tests-Automatizados]]
