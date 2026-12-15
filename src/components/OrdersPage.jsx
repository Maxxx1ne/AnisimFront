import { useState } from "react";
import { enrichProduct } from "../utils/catalogLogic.js";

// Форма добавления нового заказа (для менеджера и администратора)
function AddOrderForm({ clients, products, orders, onCreate, onCancel }) {
  const [clientId, setClientId] = useState(String(clients[0]?.id ?? ""));
  const [search, setSearch] = useState("");
  const [productId, setProductId] = useState(null);
  const [variantId, setVariantId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);

  const query = search.trim().toLowerCase();
  const foundProducts = products.filter((product) =>
    product.name.toLowerCase().includes(query)
  );

  const rawProduct = products.find((product) => product.id === productId);
  const selectedProduct = rawProduct ? enrichProduct(rawProduct, orders) : null;
  const selectedVariant = selectedProduct
    ? selectedProduct.variants.find((variant) => variant.id === variantId)
    : null;

  const getQuantityInDraft = (id) => {
    const found = items.find((item) => item.variant_id === id);
    return found ? found.quantity : 0;
  };

  const available = selectedVariant
    ? selectedVariant.quantity - getQuantityInDraft(selectedVariant.id)
    : 0;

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

  const handleSelectProduct = (id) => {
    setProductId(id);
    setVariantId(null);
    setQuantity("1");
    setError("");
  };

  const handleSelectVariant = (id) => {
    setVariantId(id);
    setQuantity("1");
    setError("");
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;

    if (!selectedVariant) {
      setError("Сначала выберите размер.");
      return;
    }

    if (!/^\d*$/.test(raw)) {
      setError("Введите целое положительное число.");
      return;
    }

    setQuantity(raw);
    setError(validateQuantity(raw, available));
  };

  const handleAddItem = () => {
    if (!selectedProduct || !selectedVariant) {
      setError("Выберите товар и размер.");
      return;
    }

    const validationError = validateQuantity(quantity, available);

    if (validationError) {
      setError(validationError);
      return;
    }

    const newItem = {
      variant_id: selectedVariant.id,
      product_id: selectedProduct.id,
      product_name: selectedProduct.name,
      manufacturer_name: selectedProduct.manufacturer_name,
      size: selectedVariant.size,
      quantity: Number(quantity),
      unit_price: selectedProduct.discountedPrice,
    };

    setItems((prev) => {
      const existing = prev.find((item) => item.variant_id === newItem.variant_id);

      if (!existing) {
        return [...prev, newItem];
      }

      return prev.map((item) =>
        item.variant_id === newItem.variant_id
          ? { ...item, quantity: item.quantity + newItem.quantity }
          : item
      );
    });

    setVariantId(null);
    setQuantity("1");
    setError("");
  };

  const handleRemoveItem = (id) => {
    setItems((prev) => prev.filter((item) => item.variant_id !== id));
  };

  const handleCreate = () => {
    const created = onCreate(Number(clientId), items);

    if (created) {
      onCancel();
    }
  };

  const total = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);

  return (
    <div className="panel">
      <h2>Новый заказ</h2>

      <label htmlFor="client-select">
        <strong>Клиент:</strong>
      </label>
      <select
        id="client-select"
        className="select"
        style={{ maxWidth: 360, display: "block", marginBottom: 14 }}
        value={clientId}
        onChange={(event) => setClientId(event.target.value)}
      >
        {clients.map((client) => (
          <option key={client.id} value={String(client.id)}>
            {client.full_name}
          </option>
        ))}
      </select>

      <label htmlFor="order-product-search">
        <strong>Поиск товара по наименованию:</strong>
      </label>
      <input
        id="order-product-search"
        className="input"
        style={{ maxWidth: 360, display: "block" }}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Введите название..."
      />

      <div className="size-buttons">
        {foundProducts.length === 0 && <span>Ничего не найдено.</span>}
        {foundProducts.map((product) => (
          <button
            key={product.id}
            type="button"
            className={product.id === productId ? "size-btn active" : "size-btn"}
            onClick={() => handleSelectProduct(product.id)}
          >
            {product.name}
          </button>
        ))}
      </div>

      {selectedProduct && (
        <div>
          <strong>Размер:</strong>
          <div className="size-buttons">
            {selectedProduct.variants.map((variant) => {
              const left = variant.quantity - getQuantityInDraft(variant.id);

              return (
                <button
                  key={variant.id}
                  type="button"
                  className={variant.id === variantId ? "size-btn active" : "size-btn"}
                  disabled={left <= 0}
                  onClick={() => handleSelectVariant(variant.id)}
                >
                  {variant.size}
                </button>
              );
            })}
          </div>

          <label htmlFor="order-quantity">
            <strong>Количество:</strong>
          </label>
          <input
            id="order-quantity"
            className="input"
            style={{ maxWidth: 160, display: "block" }}
            value={quantity}
            onChange={handleQuantityChange}
            inputMode="numeric"
          />
          {selectedVariant && (
            <div className="field-hint">Доступно: {available} шт.</div>
          )}
          {error && <div className="field-error">{error}</div>}

          <button
            type="button"
            className="btn"
            style={{ marginTop: 12 }}
            disabled={Boolean(error)}
            onClick={handleAddItem}
          >
            Добавить позицию
          </button>
        </div>
      )}

      {items.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Товар</th>
                <th>Размер</th>
                <th>Кол-во</th>
                <th>Цена</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.variant_id}>
                  <td>{item.manufacturer_name} | {item.product_name}</td>
                  <td>{item.size}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit_price} ₽</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleRemoveItem(item.variant_id)}
                    >
                      Убрать
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p><strong>Итого: {total} ₽</strong></p>
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={items.length === 0}
          onClick={handleCreate}
        >
          Создать заказ
        </button>{" "}
        <button type="button" className="btn" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </div>
  );
}

export default function OrdersPage({
  user,
  users,
  products,
  orders,
  onBack,
  onCreateOrder,
  onDeleteOrder,
  onChangeDate,
  onDeleteItem,
}) {
  const [showForm, setShowForm] = useState(false);
  const isAdmin = user.role_code === "admin";
  const clients = users.filter((item) => item.role_code === "client");

  const getOrderTotal = (order) =>
    order.items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);

  const handleDeleteOrder = (order) => {
    const confirmed = window.confirm(
      `Удалить заказ №${order.id} целиком? Остатки вернутся в каталог.`
    );

    if (confirmed) {
      onDeleteOrder(order.id);
    }
  };

  const handleDeleteItem = (order, item) => {
    const confirmed = window.confirm(
      "Внимание: операция необратима. Удалить позицию из заказа? Количество вернётся в остаток."
    );

    if (confirmed) {
      onDeleteItem(order.id, item.id);
    }
  };

  return (
    <div>
      <div className="page-bar">
        <h1>Управление заказами ({user.role_name})</h1>
        <div>
          {!showForm && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowForm(true)}
            >
              + Добавить заказ
            </button>
          )}{" "}
          <button type="button" className="btn" onClick={onBack}>
            ← Назад
          </button>
        </div>
      </div>

      {showForm && (
        <AddOrderForm
          clients={clients}
          products={products}
          orders={orders}
          onCreate={onCreateOrder}
          onCancel={() => setShowForm(false)}
        />
      )}

      {orders.length === 0 && <div className="panel">Заказов пока нет.</div>}

      {orders.map((order) => (
        <div className="panel" key={order.id}>
          <div className="page-bar">
            <h3 style={{ margin: 0 }}>Заказ №{order.id}</h3>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => handleDeleteOrder(order)}
            >
              Удалить заказ
            </button>
          </div>

          <p><strong>Клиент:</strong> {order.client_full_name}</p>

          <p>
            <strong>Дата:</strong> {order.order_date}
            {isAdmin && (
              <>
                {" "}
                <input
                  type="date"
                  className="input"
                  style={{ width: 170, display: "inline-block", marginLeft: 8 }}
                  value={order.order_date}
                  onChange={(event) => onChangeDate(order.id, event.target.value)}
                />
              </>
            )}
          </p>

          <table className="table">
            <thead>
              <tr>
                <th>Модель</th>
                <th>Размер</th>
                <th>Кол-во</th>
                <th>Цена за ед.</th>
                {isAdmin && <th></th>}
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.manufacturer_name} | {item.product_name}</td>
                  <td>{item.size}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit_price} ₽</td>
                  {isAdmin && (
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => handleDeleteItem(order, item)}
                      >
                        Удалить позицию
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          <p><strong>Итого: {getOrderTotal(order)} ₽</strong></p>
        </div>
      ))}
    </div>
  );
}
