export default function ProductCard({ product, onSelect }) {
  const imgSrc = product.image ? product.image : "/picture.png";

  const cardClass = product.isLowStock
    ? "product-card low-stock"
    : "product-card";

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  return (
    <article className={cardClass} onClick={() => onSelect(product.id)}>
      <img
        className="product-thumb"
        src={imgSrc}
        alt={product.name}
        onError={handleImageError}
      />

      <div>
        <h3 className="product-title">
          {product.manufacturer_name} | {product.name}
        </h3>
        <div className="product-meta">
          <span>Категория: {product.category_name}</span>
          <span>Количество: {product.stockLabel}</span>
          <span>Состав: {product.composition}</span>
        </div>
      </div>

      <div className="product-price-col">
        {product.discountPercent > 0 ? (
          <>
            <span className="price-old">{product.base_price} ₽</span>
            <span className="price-current">{product.discountedPrice} ₽</span>
            <span className="discount-badge">Скидка −{product.discountPercent}%</span>
          </>
        ) : (
          <>
            <span className="price-current">{product.base_price} ₽</span>
            <span className="field-hint">Без скидки</span>
          </>
        )}
      </div>
    </article>
  );
}