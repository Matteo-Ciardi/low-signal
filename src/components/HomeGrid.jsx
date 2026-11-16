import { useMemo, useEffect } from 'react'
import { useProducts } from '@/hooks/useProducts'
import { useQuickAdd } from '@/hooks/useQuickAdd'
import ProductCard from './ProductCard'
import InfiniteCarousel from './InfiniteCarousel'
import QuickAddModal from './modal/QuickAddModal'

export default function HomeGrid({ onProductsLoaded }) {
  const { products, loading, error, refetch } = useProducts()
  const { isOpen, product, open, close } = useQuickAdd()

  const gridProducts = useMemo(
    // products è già validato dal hook, ma un array vuoto è l'unico stato
    // sicuro da mappare: nessuna riga deve mai esplodere in render.
    () =>
      Array.isArray(products)
        ? products.filter((product) => product.collectionId === 1)
        : [],
    [products]
  )

  useEffect(() => {
    if (onProductsLoaded && gridProducts.length > 0) {
      onProductsLoaded(gridProducts)
    }
  }, [gridProducts, onProductsLoaded])

  // Stato visivo di caricamento
  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <p className="text-primary animate-pulse font-mono text-xs tracking-widest">
          LOADING DROPS...
        </p>
      </div>
    )
  }

  // Stato visivo in caso di errore
  if (error) {
    return (
      <div className="flex h-40 flex-col items-center justify-center text-center">
        <p className="mb-2 font-mono text-xs tracking-widest text-red-500">
          OFFLINE SIGNAL
        </p>
        <p className="text-muted mb-4 text-sm">{error}</p>
        <button type="button" className="btn-secondary" onClick={refetch}>
          RIPROVA
        </button>
      </div>
    )
  }

  if (gridProducts.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center text-center">
        <p className="text-muted text-sm">
          Nessun prodotto disponibile al momento.
        </p>
      </div>
    )
  }

  return (
    <>
      {/* MOBILE / TABLET: griglia invariata */}
      <div className="lg:hidden">
        <div className="product-grid">
          {gridProducts.map((product) => {
            return (
              <ProductCard key={product.id} product={product} onOpen={open} />
            )
          })}
        </div>
      </div>

      {/* DESKTOP: carosello infinito */}
      <div className="hidden lg:block">
        {gridProducts.length > 1 ? (
          <InfiniteCarousel
            products={gridProducts}
            visible={3}
            gap={32}
            renderItem={(product) => (
              <ProductCard product={product} onOpen={open} />
            )}
          />
        ) : (
          <div className="product-grid">
            {gridProducts.map((product) => {
              return (
                <ProductCard key={product.id} product={product} onOpen={open} />
              )
            })}
          </div>
        )}
      </div>

      <QuickAddModal isOpen={isOpen} product={product} onClose={close} />
    </>
  )
}
