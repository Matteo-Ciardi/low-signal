import { useCallback, useMemo, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'

import { useProduct } from '@/hooks/useProduct'
import { useProducts } from '@/hooks/useProducts'
import { useCart } from '@/context/CartContext'
import { formatEur } from '@/services/checkout'

import ProductImageCarousel from '@/components/product/ProductImageCarousel'
import SizeSelector from '@/components/product/SizeSelector'
import TrustBadges from '@/components/product/TrustBadges'
import ProductAccordion from '@/components/product/ProductAccordion'
import RelatedProducts from '@/components/product/RelatedProducts'
import SizeGuideModal from '@/components/modal/SizeGuideModal'

/**
 * React Router riusa lo stesso componente quando cambia solo `:slug`:
 * senza il `key` la taglia scelta sul prodotto precedente (e la galleria)
 * resterebbero valide sul nuovo articolo.
 */
export default function ProductRoute() {
  const { slug } = useParams()
  return <Product key={slug} />
}

function Product() {
  const { slug } = useParams()
  const { product, loading, error, refetch } = useProduct(slug)
  const { products: allProducts } = useProducts()
  const navigate = useNavigate()

  const [selectedSize, setSelectedSize] = useState(null)
  const [addedToCart, setAddedToCart] = useState(false)
  // L'errore "seleziona una taglia" compare solo dopo un tentativo, non
  // appena si apre la pagina.
  const [showSizeError, setShowSizeError] = useState(false)
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false)

  const openSizeGuide = useCallback(() => setIsSizeGuideOpen(true), [])
  const closeSizeGuide = useCallback(() => setIsSizeGuideOpen(false), [])

  const { addItem, openCart } = useCart()

  const relatedProducts = useMemo(() => {
    if (!product || !allProducts.length) return []
    return allProducts
      .filter(
        (p) => p.collectionId === product.collectionId && p.id !== product.id
      )
      .slice(0, 4)
  }, [product, allProducts])

  const handleSelectSize = (size) => {
    setSelectedSize(size)
    setShowSizeError(false)
  }

  const handleAddToCart = () => {
    if (!product) return
    if (!selectedSize) {
      setShowSizeError(true)
      return
    }
    addItem(product, selectedSize)
    openCart()
    setAddedToCart(true)
    setTimeout(() => setAddedToCart(false), 2000)
  }

  // BUY NOW: aggiunge l'articolo scelto e va dritto al checkout.
  const handleBuyNow = () => {
    if (!product) return
    if (!selectedSize) {
      setShowSizeError(true)
      return
    }
    addItem(product, selectedSize)
    navigate('/checkout')
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="text-muted animate-spin" size={24} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="font-mono text-sm text-red-500">OFFLINE SIGNAL</p>
        {/* Messaggio normalizzato dal backend/nodo, mai il testo grezzo axios */}
        <p className="text-muted text-sm">{error}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <button type="button" className="btn-primary" onClick={refetch}>
            RIPROVA
          </button>
          <Link to="/" className="btn-secondary">
            BACK TO HOME
          </Link>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="font-mono text-sm text-red-500">PRODUCT NOT FOUND</p>
        <p className="text-muted text-sm">Questo articolo non è più disponibile.</p>
        <Link to="/collections" className="btn-secondary mt-4">
          BACK TO COLLECTIONS
        </Link>
      </div>
    )
  }

  return (
    <section className="pt-20 pb-6">
      {/* GRIGLIA PRODOTTO DESKTOP */}
      <div className="container-editorial lg:grid lg:grid-cols-2">
        {/* COLONNA IMMAGINI */}
        <div className="lg:pr-0">
          <ProductImageCarousel
            images={product.images}
            tag={product.tag}
            name={product.name}
          />
        </div>

        {/* COLONNA INFORMAZIONI */}
        <div className="lg:pt-10 lg:pl-12">
          {/* CATEGORIA */}
          <p className="text-label text-primary mb-2 font-mono text-xs uppercase">
            {product.collectionName}
          </p>

          {/* TITOLO */}
          <h2 className="text-foreground font-display mb-4 text-3xl leading-tight uppercase lg:text-7xl">
            {product.name}
          </h2>

          {/* PREZZO */}
          <div className="mb-6 flex items-baseline gap-3">
            <span className="text-foreground font-mono text-2xl font-bold">
              {formatEur(product.price)}
            </span>
          </div>

          {/* DESCRIZIONE */}
          {product.description && (
            <p className="text-muted-foreground lg:border-border mb-8 max-w-md text-sm leading-relaxed lg:mb-0 lg:border-b lg:pb-8">
              {product.description}
            </p>
          )}

          {/* SELEZIONE TAGLIE */}
          <div className={product.description ? 'lg:pt-8' : ''}>
            <SizeSelector
              variants={product.variants}
              selectedSize={selectedSize}
              onSelectSize={handleSelectSize}
              onSizeGuide={openSizeGuide}
              showError={showSizeError}
            />
          </div>

          {/* AGGIUNGI AL CARRELLO */}
          <button
            type="button"
            className="btn-primary mt-4 w-full"
            onClick={handleAddToCart}
          >
            {addedToCart
              ? 'ADDED'
              : `ADD TO CART — ${formatEur(product.price)}`}
            <ArrowRight size={16} className="ml-2 hidden lg:block" />
          </button>

          {/* BUY NOW */}
          <div className="mt-4 text-center lg:text-left">
            {/* Mobile: link testuale */}
            <button
              type="button"
              onClick={handleBuyNow}
              className="text-muted hover:text-foreground inline-flex items-center gap-2 font-mono text-xs uppercase transition-colors lg:hidden"
            >
              BUY NOW
              <ArrowRight size={14} />
            </button>
            {/* Desktop: bottone pieno bordato */}
            <button
              type="button"
              onClick={handleBuyNow}
              className="text-foreground border-border hidden h-12 w-full items-center justify-center gap-2 border font-mono text-xs font-bold tracking-wide uppercase transition-colors hover:bg-white/5 lg:inline-flex"
            >
              BUY NOW
              <ArrowRight size={14} />
            </button>
          </div>

          {/* TRUST BADGES */}
          <TrustBadges />

          {/* ACCORDION DETTAGLI */}
          <ProductAccordion product={product} />
        </div>
      </div>

      {/* BANNER FULL-WIDTH */}
      <div className="bg-card relative my-8 flex min-h-25 w-full items-center overflow-hidden">
        {/* <div className="absolute inset-0 bg-linear-to-t from-black/80 to-transparent lg:hidden" /> */}
        {/* <div className="from-card via-card/70 absolute inset-0 hidden bg-linear-to-r to-transparent lg:block" /> */}
        <div className="container-editorial relative z-10 flex flex-wrap justify-between gap-6 py-6">
          <h3 className="font-display text-border text-[8vw] leading-none tracking-tight whitespace-nowrap uppercase lg:text-[112px]">
            {product.collectionName}
          </h3>
          <h3 className="font-display text-primary text-[8vw] leading-none tracking-tight whitespace-nowrap uppercase lg:text-[112px]">
            RELATED
          </h3>
        </div>
      </div>

      {/* PRODOTTI CORRELATI */}
      <div className="container-editorial">
        <RelatedProducts
          products={relatedProducts}
          collectionName={product.collectionName}
          collectionId={product.collectionId}
        />
      </div>

      {/* MODALE SIZE GUIDE */}
      <SizeGuideModal isOpen={isSizeGuideOpen} onClose={closeSizeGuide} />
    </section>
  )
}
