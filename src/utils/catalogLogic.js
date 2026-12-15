export function hasOrdersInPreviousMonth(productId, orders, today = new Date()) {
  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const targetYear = prevMonthDate.getFullYear();
  const targetMonth = prevMonthDate.getMonth();

  return orders.some((order) => {
    const [year, month] = order.order_date.split("-").map(Number);
    const samePrevMonth = year === targetYear && month - 1 === targetMonth;

    if (!samePrevMonth) {
      return false;
    }

    return order.items.some((item) => item.product_id === productId);
  });
}

export function enrichProduct(product, orders) {
  const totalStock = product.variants.reduce(
    (sum, variant) => sum + variant.quantity,
    0
  );

  const hasPrevOrders = hasOrdersInPreviousMonth(product.id, orders);
  const discountPercent = hasPrevOrders ? 0 : 25;
  const discountedPrice = Math.round(
    product.base_price * (1 - discountPercent / 100)
  );

  return {
    ...product,
    totalStock,
    stockLabel: totalStock > 5 ? "много" : "мало",
    isLowStock: totalStock <= 3,
    discountPercent,
    discountedPrice,
  };
}