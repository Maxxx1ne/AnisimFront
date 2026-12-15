import { useEffect, useState } from "react";
import rawMockData from "./data/mockData.json";
import Header from "./components/Header.jsx";
import Notification from "./components/Notification.jsx";
import CatalogPage from "./components/CatalogPage.jsx";
import ProductDetailPage from "./components/ProductDetailPage.jsx";
import OrdersPage from "./components/OrdersPage.jsx";
import { enrichProduct } from "./utils/catalogLogic.js";

// Выберите ваш вариант: "variantA" (обувь) или "variantB" (спортинвентарь)
const ACTIVE_VARIANT = "variantA";
const STORAGE_KEY = `pr_de_state_${ACTIVE_VARIANT}`;

const initialDataset = rawMockData[ACTIVE_VARIANT];
const COMPANY_NAME = initialDataset.companyName;

const PAGE_TITLES = {
  catalog: `${COMPANY_NAME} — ${initialDataset.catalogTitle}`,
  detail: `${COMPANY_NAME} — Карточка товара`,
  login: `${COMPANY_NAME} — Авторизация`,
  orders: `${COMPANY_NAME} — Управление заказами`,
};

// Сегодняшняя дата в формате YYYY-MM-DD (по местному времени)
function getTodayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function loadInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    // Если данные в localStorage повреждены, используем стартовый mockData.json
  }

  return {
    products: initialDataset.products,
    orders: initialDataset.orders,
  };
}

export default function App() {
  const [initialState] = useState(loadInitialState);

  // Основные данные приложения (синхронизируются с localStorage)
  const [products, setProducts] = useState(initialState.products);
  const [orders, setOrders] = useState(initialState.orders);
  const users = initialDataset.users;
  const categories = initialDataset.categories;

  // Текущий авторизованный пользователь (null = Гость)
  const [user, setUser] = useState(null);
  const [loginInput, setLoginInput] = useState("");

  // Многоэкранная навигация: "catalog" | "detail" | "login" | "orders"
  const [screen, setScreen] = useState("catalog");
  const [prevScreen, setPrevScreen] = useState("catalog");
  const [selectedProductId, setSelectedProductId] = useState(null);

  // Фильтры каталога (доступны авторизованному пользователю)
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [sortBy, setSortBy] = useState("");

  // Черновик заказа и единое уведомление
  const [draftItems, setDraftItems] = useState([]);
  const [notice, setNotice] = useState(null);

  // 1. Динамический заголовок вкладки браузера
  useEffect(() => {
    document.title = PAGE_TITLES[screen] || COMPANY_NAME;
  }, [screen]);

  // 2. Сохранение товаров и заказов в localStorage при любых изменениях
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ products, orders }));
  }, [products, orders]);

  // Навигация между экранами с запоминанием предыдущего для кнопки «Назад»
  const navigateTo = (nextScreen) => {
    setPrevScreen(screen);
    setScreen(nextScreen);
  };

  const handleBack = () => {
    if (prevScreen && prevScreen !== screen) {
      setScreen(prevScreen);
    } else {
      setScreen("catalog");
    }
  };

  const handleSelectProduct = (productId) => {
    setSelectedProductId(productId);
    navigateTo("detail");
  };

  // Авторизация только по логину (без пароля)
  const handleLogin = (event) => {
    event.preventDefault();
    const cleanedLogin = loginInput.trim();
    const foundUser = users.find((item) => item.login === cleanedLogin);

    if (!foundUser) {
      setNotice({
        type: "error",
        title: "Ошибка авторизации",
        message: "Пользователь с таким логином не найден.",
      });
      return;
    }

    setUser(foundUser);
    setLoginInput("");
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Вход выполнен",
      message: `Добро пожаловать, ${foundUser.full_name} (${foundUser.role_name}).`,
    });
  };

  const handleLogout = () => {
    setUser(null);
    setDraftItems([]);
    setSearch("");
    setCategoryId("all");
    setSortBy("");
    setScreen("catalog");
  };

  // Работа с черновиком заказа
  const handleAddToDraft = (newItem) => {
    setDraftItems((prev) => {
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
  };

  const handleRemoveDraftItem = (variantId) => {
    setDraftItems((prev) => prev.filter((item) => item.variant_id !== variantId));
  };

  const handleCancelOrder = () => {
    setDraftItems([]);
    setScreen("catalog");
    setNotice({
      type: "warning",
      title: "Заказ отменён",
      message: "Черновик заказа очищен, остатки не изменились.",
    });
  };

  // Изменение остатков: direction = -1 (списать при заказе) или +1 (вернуть)
  const applyStockChange = (items, direction) => {
    setProducts((prev) =>
      prev.map((product) => ({
        ...product,
        variants: product.variants.map((variant) => {
          const delta = items
            .filter((item) => item.variant_id === variant.id)
            .reduce((sum, item) => sum + Number(item.quantity), 0);

          if (delta === 0) {
            return variant;
          }

          return { ...variant, quantity: variant.quantity + direction * delta };
        }),
      }))
    );
  };

  // Создание заказа: проверка остатков, списание, добавление в orders
  const createOrder = (owner, items) => {
    if (!owner || items.length === 0) {
      return false;
    }

    for (const item of items) {
      const product = products.find((p) => p.id === item.product_id);
      const variant = product?.variants.find((v) => v.id === item.variant_id);

      if (!variant || variant.quantity < item.quantity) {
        setNotice({
          type: "error",
          title: "Недостаточно товара",
          message: `Недостаточно остатка для товара «${item.product_name}».`,
        });
        return false;
      }
    }

    const nextOrderId =
      orders.length > 0 ? Math.max(...orders.map((order) => order.id)) + 1 : 1;

    const newOrder = {
      id: nextOrderId,
      user_id: owner.id,
      client_full_name: owner.full_name,
      order_date: getTodayString(),
      items: items.map((item, index) => ({
        id: Date.now() + index,
        variant_id: item.variant_id,
        product_id: item.product_id,
        product_name: item.product_name,
        manufacturer_name: item.manufacturer_name,
        size: item.size,
        quantity: item.quantity,
        unit_price: item.unit_price,
      })),
    };

    applyStockChange(items, -1);
    setOrders((prev) => [newOrder, ...prev]);
    setNotice({
      type: "info",
      title: "Заказ оформлен",
      message: `Заказ №${newOrder.id} успешно сохранён.`,
    });

    return true;
  };

  // Подтверждение заказа из карточки товара (клиент оформляет на себя)
  const handleConfirmOrder = () => {
    const created = createOrder(user, draftItems);

    if (created) {
      setDraftItems([]);
      setScreen("catalog");
    }
  };

  // Создание заказа менеджером/администратором на выбранного клиента
  const handleCreateOrder = (clientId, items) => {
    const client = users.find((item) => item.id === clientId);
    return createOrder(client, items);
  };

  // Удаление заказа целиком с возвратом остатков
  const handleDeleteOrder = (orderId) => {
    const order = orders.find((item) => item.id === orderId);

    if (!order) {
      return;
    }

    applyStockChange(order.items, 1);
    setOrders((prev) => prev.filter((item) => item.id !== orderId));
    setNotice({
      type: "warning",
      title: "Заказ удалён",
      message: `Заказ №${orderId} удалён, остатки возвращены в каталог.`,
    });
  };

  // Только администратор: смена даты заказа
  const handleChangeOrderDate = (orderId, newDate) => {
    if (user?.role_code !== "admin" || !newDate) {
      return;
    }

    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, order_date: newDate } : order
      )
    );
  };

  // Только администратор: удаление позиции из заказа с возвратом остатка
  const handleDeleteOrderItem = (orderId, itemId) => {
    if (user?.role_code !== "admin") {
      return;
    }

    const order = orders.find((item) => item.id === orderId);
    const item = order?.items.find((orderItem) => orderItem.id === itemId);

    if (!order || !item) {
      return;
    }

    applyStockChange([item], 1);

    setOrders((prev) =>
      prev
        .map((current) =>
          current.id === orderId
            ? {
                ...current,
                items: current.items.filter((orderItem) => orderItem.id !== itemId),
              }
            : current
        )
        // Если в заказе не осталось позиций, удаляем его целиком
        .filter((current) => current.items.length > 0)
    );

    setNotice({
      type: "warning",
      title: "Позиция удалена",
      message: "Количество возвращено в остаток.",
    });
  };

  const canManageOrders =
    user !== null &&
    (user.role_code === "manager" || user.role_code === "admin");

  const selectedProductRaw = products.find((item) => item.id === selectedProductId);
  const selectedProduct = selectedProductRaw
    ? enrichProduct(selectedProductRaw, orders)
    : null;

  return (
    <div>
      <Header
        companyName={COMPANY_NAME}
        user={user}
        canManageOrders={canManageOrders}
        onGoHome={() => navigateTo("catalog")}
        onOpenOrders={() => navigateTo("orders")}
        onOpenLogin={() => navigateTo("login")}
        onLogout={handleLogout}
      />

      <main className="container">
        <Notification notice={notice} onClose={() => setNotice(null)} />

        {/* Экран 1: Авторизация */}
        {screen === "login" && (
          <div className="panel login-box">
            <div className="page-bar">
              <h1>Авторизация</h1>
              <button type="button" className="btn" onClick={handleBack}>
                ← Назад
              </button>
            </div>
            <form onSubmit={handleLogin}>
              <label htmlFor="login-input">
                <strong>Логин пользователя:</strong>
              </label>
              <input
                id="login-input"
                className="input"
                value={loginInput}
                onChange={(event) => setLoginInput(event.target.value)}
                placeholder="Например: client1, manager1, admin1"
              />
              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%", marginTop: 12 }}
              >
                Войти
              </button>
            </form>
          </div>
        )}

        {/* Экран 2: Каталог (поиск, фильтр и сортировка внутри CatalogPage) */}
        {screen === "catalog" && (
          <CatalogPage
            title={initialDataset.catalogTitle}
            products={products}
            orders={orders}
            categories={categories}
            user={user}
            search={search}
            onSearchChange={setSearch}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {/* Экран 3: Карточка товара */}
        {screen === "detail" && selectedProduct && (
          <ProductDetailPage
            product={selectedProduct}
            user={user}
            draftItems={draftItems}
            onAddToDraft={handleAddToDraft}
            onRemoveDraftItem={handleRemoveDraftItem}
            onConfirmOrder={handleConfirmOrder}
            onCancelOrder={handleCancelOrder}
            onBack={handleBack}
          />
        )}

        {/* Экран 4: Заказы (только менеджер и администратор) */}
        {screen === "orders" && canManageOrders && (
          <OrdersPage
            user={user}
            users={users}
            products={products}
            orders={orders}
            onBack={handleBack}
            onCreateOrder={handleCreateOrder}
            onDeleteOrder={handleDeleteOrder}
            onChangeDate={handleChangeOrderDate}
            onDeleteItem={handleDeleteOrderItem}
          />
        )}
      </main>
    </div>
  );
}
