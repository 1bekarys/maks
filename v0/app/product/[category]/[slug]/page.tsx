import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { Check } from 'lucide-react'
import { Footer } from '@/components/footer'
import { Breadcrumbs } from '@/components/breadcrumbs'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ProductImageGallery } from '@/components/product-image-gallery'
import {
  getProductByCategoryAndSlug,
  getProductStaticParams,
  getRelatedProducts,
  getCategoryBySlug,
  formatPrice,
} from '@/lib/catalog-data'

interface ProductPageProps {
  params: Promise<{
    category: string
    slug: string
  }>
}

/**
 * Generate static parameters for all products
 */
export async function generateStaticParams() {
  return getProductStaticParams()
}

/**
 * Generate dynamic metadata for SEO
 */
export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { category, slug } = await params
  const product = getProductByCategoryAndSlug(category, slug)

  if (!product) {
    return {
      title: 'Product Not Found',
    }
  }

  const categoryData = getCategoryBySlug(category)

  return {
    title: `${product.name} — Грандмакс`,
    description:
      product.description ||
      `Купить ${product.name} в Грандмакс. Цена: ${formatPrice(product.price || 0)}.`,
    keywords: [product.name, categoryData?.name || '', 'насосное оборудование'].filter(Boolean),
  }
}

// Product Specs Component - Minimalist style for target design
function ProductSpecsTable({ specs }: { specs: Record<string, any> }) {
  if (!specs || Object.keys(specs).length === 0) return null

  const specLabels: Record<string, string> = {
    manufacturer: 'Производитель',
    maxPressure: 'Макс. давление',
    waterTemperature: 'Температура воды',
    performance: 'Производительность',
    power: 'Мощность',
    material: 'Материал',
    length: 'Длина',
    country: 'Страна',
  }

  const formatValue = (value: any, key: string): string => {
    if (value === null || value === undefined) return '—'
    if (typeof value === 'number') {
      if (key.includes('pressure') || key.includes('Pressure')) return `${value} кПа`
      if (key.includes('temperature') || key.includes('Temperature')) return `${value}°C`
      if (key.includes('performance') || key.includes('Performance')) return `${value} л/мин`
      if (key.includes('power') || key.includes('Power')) return `${value} Вт`
      if (key.includes('length') || key.includes('Length')) return `${value} м`
      return String(value)
    }
    return String(value)
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      {Object.entries(specs).map(([key, value]) => (
        <div
          key={key}
          className="flex justify-between items-center gap-4 px-5 py-3.5 border-b border-border last:border-b-0 even:bg-secondary/40"
        >
          <span className="text-sm font-medium text-muted-foreground">
            {specLabels[key] || key}
          </span>
          <span className="text-sm text-foreground font-semibold text-right">
            {formatValue(value, key)}
          </span>
        </div>
      ))}
    </div>
  )
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { category, slug } = await params
  const product = getProductByCategoryAndSlug(category, slug)

  if (!product) {
    notFound()
  }

  const categoryData = getCategoryBySlug(category)
  const relatedProducts = getRelatedProducts(category, product.id, 4)

  return (
    <main>
      {/* Product Header Section */}
      <div className="bg-background py-8 md:py-12">
        <div className="mx-auto w-[90%] max-w-[1200px]">
          {/* Breadcrumbs */}
          <Breadcrumbs
            items={[
              { label: 'Главная', href: '/' },
              { label: 'Каталог', href: '/product' },
              { label: categoryData?.name || 'Категория', href: `/product/${category}` },
              { label: product.name },
            ]}
          />

          {/* Product Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
            {/* Left: Image Gallery */}
            <div className="flex flex-col gap-4">
              <ProductImageGallery
                images={product.images || [product.image]}
                productName={product.name}
              />
            </div>

            {/* Right: Product Info */}
            <div className="flex flex-col">
              <div className="rounded-lg border border-border bg-card p-6 md:p-8 flex flex-col gap-6">
                {/* Title */}
                <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight text-balance">
                  {product.name}
                </h1>

                {/* Stock Status Badge */}
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-semibold bg-success-muted text-success border border-success/30">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {product.inStock ? "В наличии" : "Под заказ"}
                  </span>
                </div>

                {product.price ? (
                  <p className="text-3xl font-bold text-foreground">
                    {formatPrice(product.price)}
                  </p>
                ) : null}

                {/* Actions */}
                <div className="flex flex-col gap-3 pt-2">
                  <Button className="w-full text-base font-semibold py-6 bg-primary text-primary-foreground hover:opacity-90">
                    ЗАКАЗАТЬ
                  </Button>
                  <Button variant="outline" className="w-full text-base font-semibold py-6">
                    Задать вопрос
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Description and Specs Tabs */}
          {(product.description || product.characteristics) && (
            <div className="mt-12 pt-8 border-t border-border">
              <Tabs defaultValue="description" className="space-y-4">
                <TabsList className="bg-secondary border border-border">
                  {product.description && <TabsTrigger value="description">Описание</TabsTrigger>}
                  {product.characteristics && <TabsTrigger value="characteristics">Характеристики</TabsTrigger>}
                </TabsList>

                {product.description && (
                  <TabsContent value="description" className="text-foreground leading-relaxed max-h-96 overflow-y-auto">
                    {product.description}
                  </TabsContent>
                )}

                {product.characteristics && (
                  <TabsContent value="characteristics" className="text-foreground leading-relaxed">
                    <ProductSpecsTable specs={product.characteristics} />
                  </TabsContent>
                )}
              </Tabs>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="bg-background border-t border-border py-8 md:py-12">
          <div className="mx-auto w-[90%] max-w-[1200px]">
            <h2 className="text-2xl font-bold text-foreground mb-6">Похожие товары</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((relProduct) => (
                <Link
                  key={relProduct.id}
                  href={`/product/${category}/${relProduct.id}`}
                  className="group bg-card border border-border rounded-lg overflow-hidden hover:shadow-lg transition-shadow flex flex-col"
                >
                  <div className="relative bg-secondary aspect-square">
                    <Image
                      src={relProduct.image}
                      alt={relProduct.name}
                      fill
                      className="object-contain p-5 group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    />
                  </div>
                  <div className="p-4 flex flex-col flex-1">
                    <h4 className="font-semibold text-foreground text-sm leading-snug line-clamp-2 mb-3 min-h-[40px] group-hover:text-primary transition-colors">
                      {relProduct.name}
                    </h4>
                    <div className="mt-auto flex items-center justify-between gap-2">
                      <p className="font-bold text-foreground">{formatPrice(relProduct.price || 0)}</p>
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded ${
                          relProduct.inStock
                            ? 'bg-success-muted text-success'
                            : 'bg-accent/15 text-accent-foreground'
                        }`}
                      >
                        {relProduct.inStock ? 'В наличии' : 'На заказ'}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Back Link */}
      <div className="bg-background border-t border-border py-8 md:py-12">
        <div className="mx-auto w-[90%] max-w-[1200px]">
          <Link
            href={`/product/${category}`}
            className="text-primary hover:underline font-medium"
          >
            ← Вернуться в категорию {categoryData?.name}
          </Link>
        </div>
      </div>

      <Footer />
    </main>
  )
}
