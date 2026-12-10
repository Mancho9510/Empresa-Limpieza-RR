import { createPublicSupabaseClient } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/config/brand'
import Hero from '@/components/store/Hero'
import Benefits from '@/components/store/Benefits'
import ProductGrid from '@/components/store/ProductGrid'
import Reviews from '@/components/store/Reviews'
import Contact from '@/components/store/Contact'
import Script from 'next/script'
import type { ProductoAPI, CalificacionAPI } from '@/lib/store/api-client'

export const revalidate = 60

const PUBLIC_PRODUCT_COLUMNS =
  'id, nombre, tamano, precio, categoria, destacado, emoji, descripcion, imagen, imagen2, imagen3, stock, created_at, updated_at'

/**
 * Página principal de la tienda — Server Component.
 */
export default async function HomePage() {
  let productos: ProductoAPI[] = []
  let resenas: CalificacionAPI[] = []

  try {
    const supabase = createPublicSupabaseClient()

    const [{ data: dataP }, { data: dataR }] = await Promise.all([
      supabase
        .from('productos')
        .select(PUBLIC_PRODUCT_COLUMNS)
        .order('destacado', { ascending: false })
        .order('nombre', { ascending: true }),
      supabase
        .from('calificaciones')
        .select('id, telefono, estrellas, comentario, created_at')
        .eq('aprobado', true)
        .gte('estrellas', 4)
        .order('created_at', { ascending: false })
        .limit(12),
    ])

    productos = (dataP as ProductoAPI[]) || []
    resenas = (dataR as CalificacionAPI[]) || []
  } catch (err) {
    console.error('Error fetching home data:', err)
  }

  return (
    <>
      <Hero productos={productos} />
      <Benefits />
      <ProductGrid productos={productos} />
      <Reviews resenas={resenas} />
      <Contact />

      <Script
        id="producto-schema"
        type="application/ld+json"
        strategy="lazyOnload"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            productos.map((p) => ({
              '@context': 'https://schema.org',
              '@type': 'Product',
              name: p.nombre,
              description: p.descripcion,
              image: p.imagen || undefined,
              offers: {
                '@type': 'Offer',
                price: p.precio,
                priceCurrency: 'COP',
                availability:
                  p.stock !== null && p.stock <= 0
                    ? 'https://schema.org/OutOfStock'
                    : 'https://schema.org/InStock',
                url: `${SITE_URL}/#producto-${p.id}`,
              },
            }))
          ),
        }}
      />
    </>
  )
}
