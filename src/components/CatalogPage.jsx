import ProductCard from "./ProductCard.jsx";
import { enrichProduct } from "../utils/catalogLogic.js";

export default function CatalogPage({
  title,
  products,
  orders,
  categories,
  user,
  search,
  onSearchChange,
  categoryId,
  onCategoryChange,
  sortBy,
  onSortChange,
  onSelectProduct,
}) {
  const enrichedProducts = products.map((item) => enrichProduct(item, orders));
  const query = search.trim().toLowerCase();
  const visibleProducts = enrichedProducts
    .filter((item) => {
      if (categoryId !== "all" && String(item.category_id) !== categoryId) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (sortBy === "price_asc") {
        return a.discountedPrice - b.discountedPrice;
      }

      if (sortBy === "price_desc") {
        return b.discountedPrice - a.discountedPrice;
      }

      return 0;
    });

  return (
    <div>
      <div className="page-bar">
        <h1>{title}</h1>
      </div>

      {user && (
        <div className="filters-bar">
          <input
            className="input"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Поиск по названию и описанию..."
          />

          <select
            className="select"
            value={categoryId}
            onChange={(event) => onCategoryChange(event.target.value)}
          >
            <option value="all">Все категории</option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={sortBy}
            onChange={(event) => onSortChange(event.target.value)}
          >
            <option value="">Цена: без сортировки</option>
            <option value="price_asc">Цена: по возрастанию</option>
            <option value="price_desc">Цена: по убыванию</option>
          </select>
        </div>
      )}

      <div className="catalog-list">
        {visibleProducts.length === 0 && (
          <div className="panel">Товары не найдены.</div>
        )}

        {visibleProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onSelect={onSelectProduct}
          />
        ))}
      </div>
    </div>
  );
}
