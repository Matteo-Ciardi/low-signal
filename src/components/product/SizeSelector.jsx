export default function SizeSelector({
  variants = [],
  selectedSize,
  onSelectSize,
  onSizeGuide,
  showError = false,
}) {
  return (
    <div className="mb-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-label text-muted font-mono text-xs tracking-wider uppercase">
          Select Size
        </p>
        <button
          type="button"
          onClick={onSizeGuide}
          className="text-label text-muted hover:text-foreground font-mono text-xs underline underline-offset-4 transition-colors"
        >
          Size Guide
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {variants.map((variant) => {
          const sizeValue = variant.size
          const isAvailable = variant.stockQuantity > 0
          const isActive = selectedSize === sizeValue

          return (
            <button
              key={variant.id}
              type="button"
              disabled={!isAvailable}
              onClick={() => onSelectSize(sizeValue)}
              className={`border-border inline-flex h-11 min-w-12 items-center justify-center border px-4 font-mono text-sm font-bold transition-colors ${
                !isAvailable
                  ? 'text-muted cursor-not-allowed border-dashed bg-white/5 line-through opacity-20'
                  : isActive
                    ? 'bg-foreground text-background border-foreground'
                    : 'text-foreground hover:border-white/30 hover:bg-white/5'
              }`}
            >
              {sizeValue}
            </button>
          )
        })}
      </div>

      {/* Il messaggio compare solo dopo un tentativo fallito: iniziarlo in
          rosso appena si apre la pagina sembra un errore a vuoto. */}
      {showError && !selectedSize && (
        <p className="mt-3 font-mono text-[11px] text-red-500" role="alert">
          Please select a size to continue.
        </p>
      )}
    </div>
  )
}
