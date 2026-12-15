import { useState } from "react";

export default function ProductDetailPage({
  product,
  user,
  draftItems,
  onAddToDraft,
  onRemoveDraftItem,
  onConfirmOrder,
  onCancelOrder,
  onBack,
}) {
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [fieldError, setFieldError] = useState("");

  const imgSrc = product.image ? product.image : "/picture.png";

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  // Сколько штук этого варианта уже лежит в черновике заказа
  const getQuantityInDraft = (variantId) => {
    const found = draftItems.find((item) => item.variant_id === variantId);
    return found ? found.quantity : 0;
  };

  const selectedVariant =
    product.variants.find((variant) => variant.id === selectedVariantId) || null;

  const available = selectedVariant
    ? selectedVariant.quantity - getQuantityInDraft(selectedVariant.id)
    : 0;

  // Возвращает текст ошибки или пустую строку, если всё верно
  const validateQuantity = (raw, max) => {
    if (raw === "") {
      return "Введите количество.";
    }

    const number = Number(raw);

    if (number < 1) {
      return "Количество должно быть больше нуля.";
    }

    if (number > max) {
      return `Доступно не более ${max} шт.`;
    }

    return "";
  };

  const handleSelectVariant = (variant) => {
    setSelectedVariantId(variant.id);
    setQuantity("1");
    setFieldError("");
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;

    if (!selectedVariant) {
      setFieldError("Сначала выберите размер.");
      return;
    }

    // Буквы, минус, точки и пробелы не принимаем
    if (!/^\d*$/.test(raw)) {
      setFieldError("Введите целое положительное число.");
      return;
    }

    setQuantity(raw);
    setFieldError(validateQuantity(raw, available));
  };

  const handleAdd = () => {
    if (!selectedVariant) {
      setFieldError("Сначала выберите размер.");
      return;
    }

    const error = validateQuantity(quantity, available);

    if (error) {
      setFieldError(error);
      return;
    }

    onAddToDraft({
      variant_id: selectedVariant.id,
      product_id: product.id,
      product_name: product.name,
      manufacturer_name: product.manufacturer_name,
      size: selectedVariant.size,
      quantity: Number(quantity),
      unit_price: product.discountedPrice,
    });

    setQuantity("1");
    setFieldError("");
  };

  const draftTotal = draftItems.reduce(
    (sum, item) => sum + item.unit_price * item.quantity,
    0
  );

  return (
    <div>
      <div className="page-bar">
        <h1>{product.name}</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      <div className="panel">
        <div className="detail-grid">
          <img
            className="detail-image"
            src={imgSrc}
            alt={product.name}
            onError={handleImageError}
          />

          <div>
            <p><strong>Производитель:</strong> {product.manufacturer_name}</p>
            <p><strong>Категория:</strong> {product.category_name}</p>
            <p><strong>Состав:</strong> {product.composition}</p>
            <p><strong>Описание:</strong> {product.description}</p>
            <p><strong>Количество:</strong> {product.stockLabel}</p>

            <p>
              <strong>Цена:</strong>{" "}
              {product.discountPercent > 0 && (
                <span className="price-old">{product.base_price} ₽ </span>
              )}
              <span className="price-current">{product.discountedPrice} ₽</span>
              {product.discountPercent > 0 && (
                <span className="discount-badge">
                  Скидка −{product.discountPercent}%
                </span>
              )}
            </p>

            {!user && (
              <div className="notice notice-info">
                Войдите в систему, чтобы оформить заказ.
              </div>
            )}

            {user && (
              <div>
                <strong>Размер:</strong>
                <div className="size-buttons">
                  {product.variants.map((variant) => {
                    const left = variant.quantity - getQuantityInDraft(variant.id);
                    const isActive = variant.id === selectedVariantId;

                    return (
                      <button
                        key={variant.id}
                        type="button"
                        className={isActive ? "size-btn active" : "size-btn"}
                        disabled={left <= 0}
                        onClick={() => handleSelectVariant(variant)}
                      >
                        {variant.size}
                      </button>
                    );
                  })}
                </div>

                <label htmlFor="quantity-input">
                  <strong>Количество:</strong>
                </label>
                <input
                  id="quantity-input"
                  className="input"
                  style={{ maxWidth: 160, display: "block" }}
                  value={quantity}
                  onChange={handleQuantityChange}
                  inputMode="numeric"
                />
                {selectedVariant && (
                  <div className="field-hint">Доступно: {available} шт.</div>
                )}
                {fieldError && <div className="field-error">{fieldError}</div>}

                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ marginTop: 12 }}
                  disabled={Boolean(fieldError)}
                  onClick={handleAdd}
                >
                  Добавить в заказ
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {user && draftItems.length > 0 && (
        <div className="panel">
          <h2>Черновик заказа</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Товар</th>
                <th>Размер</th>
                <th>Кол-во</th>
                <th>Цена</th>
                <th>Сумма</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {draftItems.map((item) => (
                <tr key={item.variant_id}>
                  <td>{item.manufacturer_name} | {item.product_name}</td>
                  <td>{item.size}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit_price} ₽</td>
                  <td>{item.unit_price * item.quantity} ₽</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => onRemoveDraftItem(item.variant_id)}
                    >
                      Убрать
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <p><strong>Итого: {draftTotal} ₽</strong></p>

          <button type="button" className="btn btn-primary" onClick={onConfirmOrder}>
            Оформить заказ
          </button>{" "}
          <button type="button" className="btn btn-danger" onClick={onCancelOrder}>
            Отказаться от заказа
          </button>
        </div>
      )}
    </div>
  );
}
