/* =====================================================
   SCRIPT.JS - Sari-Sari Store Inventory & Sales System
   Plain JavaScript only (no frameworks, no server).

   HOW THE FILE IS ORGANIZED
   1.  Settings and global variables
   2.  localStorage: loading and saving data
   3.  Sample data
   4.  Helper functions (money, dates, messages, modals)
   5.  Navigation
   6.  Dashboard
   7.  Products (add, edit, delete, view, search)
   8.  Inventory (status, stock-in)
   9.  New Sale (cart, payment, change, complete sale)
   10. Sales History
   11. Reports
   12. Settings page
   13. Login, registration and logout
   14. Start the app
   ===================================================== */


/* =====================================================
   1. SETTINGS AND GLOBAL VARIABLES
   ===================================================== */

// Names of the "boxes" where we save data inside the browser (localStorage)
const STORAGE_KEYS = {
  products: "sss_products",
  sales: "sss_sales",
  settings: "sss_settings"
};

// Categories shown in the product form
const CATEGORIES = [
  "Grocery", "Canned Goods", "Noodles", "Beverages",
  "Snacks", "Personal Care", "Household", "Others"
];

// These variables hold the data while the app is running
let products = [];   // list of product objects
let sales = [];      // list of transaction objects
let settings = { lowStockThreshold: 5, storeName: "Sari-Sari Store" };
let cart = [];       // current shopping cart: [{ productId, qty }]
let pendingConfirmAction = null; // function to run when user clicks "Yes" in confirm box


/* =====================================================
   2. LOCALSTORAGE: LOADING AND SAVING
   localStorage only stores text, so we convert our arrays
   to text with JSON.stringify() and back with JSON.parse().
   ===================================================== */

function saveProducts() {
  localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
}

function saveSales() {
  localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(sales));
}

function saveSettings() {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
}

// Load everything when the page opens
function loadData() {
  try {
    const savedProducts = localStorage.getItem(STORAGE_KEYS.products);

    if (savedProducts === null) {
      // First time opening the app: use sample data
      loadSampleData();
    } else {
      products = JSON.parse(savedProducts) || [];
      sales = JSON.parse(localStorage.getItem(STORAGE_KEYS.sales) || "[]");
    }

    const savedSettings = localStorage.getItem(STORAGE_KEYS.settings);
    if (savedSettings) {
      settings = Object.assign(settings, JSON.parse(savedSettings));
    }
  } catch (error) {
    // If saved data is damaged, start again with sample data
    loadSampleData();
  }
}


/* =====================================================
   3. SAMPLE DATA
   ===================================================== */

function getSampleProducts() {
  return [
    { id: "P001", name: "Rice (1 kg)",          category: "Grocery",       price: 58, stock: 40 },
    { id: "P002", name: "Sardines",             category: "Canned Goods",  price: 25, stock: 30 },
    { id: "P003", name: "Instant Noodles",      category: "Noodles",       price: 14, stock: 60 },
    { id: "P004", name: "Coffee Sachet",        category: "Beverages",     price: 7,  stock: 100 },
    { id: "P005", name: "Bottled Water",        category: "Beverages",     price: 15, stock: 24 },
    { id: "P006", name: "Soft Drink (Sakto)",   category: "Beverages",     price: 20, stock: 18 },
    { id: "P007", name: "Biscuits",             category: "Snacks",        price: 10, stock: 35 },
    { id: "P008", name: "Shampoo Sachet",       category: "Personal Care", price: 8,  stock: 50 },
    { id: "P009", name: "Bath Soap",            category: "Personal Care", price: 28, stock: 3 },   // low stock
    { id: "P010", name: "Cooking Oil (sachet)", category: "Grocery",       price: 12, stock: 4 },   // low stock
    { id: "P011", name: "Eggs",                 category: "Grocery",       price: 9,  stock: 0 },   // out of stock
    { id: "P012", name: "Laundry Detergent",    category: "Household",     price: 11, stock: 22 }
  ];
}

// Creates past transactions so the reports have something to show
function createSampleSales(productList) {
  const result = [];
  let counter = 1;
  const now = new Date();

  for (let daysAgo = 9; daysAgo >= 0; daysAgo--) {
    const transactionsToday = 2 + (daysAgo % 3);

    for (let t = 0; t < transactionsToday; t++) {
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      date.setHours(8 + t * 3 + (daysAgo % 2), 15 + t * 10, 0, 0);
      if (date > now) continue; // do not create sales in the future

      const items = [];
      const itemCount = 1 + ((daysAgo + t) % 3);
      for (let i = 0; i < itemCount; i++) {
        const product = productList[(daysAgo * 3 + t * 2 + i * 5) % productList.length];
        const alreadyAdded = items.some(function (item) { return item.productId === product.id; });
        if (alreadyAdded) continue;
        items.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          qty: 1 + ((daysAgo + t + i) % 3)
        });
      }

      const total = roundMoney(items.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0));
      const paid = Math.ceil(total / 50) * 50; // customer pays in multiples of 50

      result.push({
        id: "TXN-" + String(counter).padStart(4, "0"),
        date: date.toISOString(),
        items: items,
        total: total,
        paid: paid,
        change: roundMoney(paid - total)
      });
      counter++;
    }
  }
  return result;
}

function loadSampleData() {
  products = getSampleProducts();
  sales = createSampleSales(products);
  saveProducts();
  saveSales();
}


/* =====================================================
   4. HELPER FUNCTIONS
   ===================================================== */

// Format a number as Philippine peso, e.g. 1234.5 -> "₱1,234.50"
function formatMoney(amount) {
  return "₱" + Number(amount).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Avoid tiny decimal errors such as 0.1 + 0.2 = 0.30000000000000004
function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

// Make text safe before putting it inside HTML (prevents broken layout / injected code)
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString("en-PH", {
    month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit"
  });
}

function isSameDay(dateA, dateB) {
  return dateA.toDateString() === dateB.toDateString();
}

function findProduct(productId) {
  return products.find(function (product) { return product.id === productId; });
}

function findSale(saleId) {
  return sales.find(function (sale) { return sale.id === saleId; });
}

// Returns "in", "low" or "out" depending on the stock level
function getStockStatus(stock) {
  if (stock <= 0) return "out";
  if (stock <= settings.lowStockThreshold) return "low";
  return "in";
}

function getStatusBadge(stock) {
  const status = getStockStatus(stock);
  const labels = { in: "In Stock", low: "Low Stock", out: "Out of Stock" };
  return '<span class="badge ' + status + '">' + labels[status] + "</span>";
}

// Creates the next product ID: P001, P002, ...
function generateProductId() {
  let highest = 0;
  products.forEach(function (product) {
    const number = parseInt(product.id.replace("P", ""), 10);
    if (number > highest) highest = number;
  });
  return "P" + String(highest + 1).padStart(3, "0");
}

// Creates the next transaction ID: TXN-0001, TXN-0002, ...
function generateTransactionId() {
  let highest = 0;
  sales.forEach(function (sale) {
    const number = parseInt(sale.id.replace("TXN-", ""), 10);
    if (number > highest) highest = number;
  });
  return "TXN-" + String(highest + 1).padStart(4, "0");
}

// Returns a small outline icon. The icon shapes are defined once at the top of index.html.
function iconSvg(name) {
  return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
}

// One table row that says "nothing here yet"
function emptyRow(columns, iconName, message) {
  return '<tr><td class="empty" colspan="' + columns + '"><span class="big">' + iconSvg(iconName) + "</span>" + message + "</td></tr>";
}

// Small popup message in the corner. type = "success", "error" or "info"
function showToast(message, type) {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = "toast " + (type || "info");
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(function () { toast.remove(); }, 3500);
}

function openModal(modalId) {
  document.getElementById(modalId).classList.add("show");
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove("show");
}

// Open the "Are you sure?" box and remember what to do if the user says yes
function askConfirm(title, message, action) {
  document.getElementById("confirmTitle").textContent = title;
  document.getElementById("confirmMessage").textContent = message;
  pendingConfirmAction = action;
  openModal("confirmModal");
}

function runConfirmedAction() {
  closeModal("confirmModal");
  if (pendingConfirmAction) pendingConfirmAction();
  pendingConfirmAction = null;
}


/* =====================================================
   5. NAVIGATION
   Only one section is visible at a time. No page reload.
   ===================================================== */

const PAGE_TITLES = {
  dashboard: "Dashboard", products: "Products", inventory: "Inventory",
  sale: "New Sale", history: "Sales History", reports: "Reports", settings: "Settings"
};

function showSection(sectionName) {
  // Protect the dashboard: if nobody is logged in, show the login page instead
  if (!isLoggedIn()) { showLoginScreen(); return; }

  // Hide all sections, then show the chosen one
  document.querySelectorAll(".page").forEach(function (page) { page.classList.remove("active"); });
  document.getElementById("section-" + sectionName).classList.add("active");

  // Highlight the matching sidebar button
  document.querySelectorAll(".nav-btn").forEach(function (button) {
    button.classList.toggle("active", button.dataset.section === sectionName);
  });

  document.getElementById("pageTitle").textContent = PAGE_TITLES[sectionName];

  // Refresh the data shown, then close the sidebar on mobile
  renderAll();
  closeSidebar();
  window.scrollTo(0, 0);
}

function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("sidebarOverlay").classList.toggle("show");
}

function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("show");
}

// Redraw every part of the screen using the current data
function renderAll() {
  renderDashboard();
  renderProducts();
  renderInventory();
  renderSaleForm();
  renderCart();
  renderHistory();
  renderReports();
  renderSettings();
}


/* =====================================================
   6. DASHBOARD
   ===================================================== */

function getTotalRevenue() {
  return roundMoney(sales.reduce(function (sum, sale) { return sum + sale.total; }, 0));
}

function getSalesTotalForToday() {
  const today = new Date();
  return roundMoney(sales
    .filter(function (sale) { return isSameDay(new Date(sale.date), today); })
    .reduce(function (sum, sale) { return sum + sale.total; }, 0));
}

function getLowStockProducts() {
  return products
    .filter(function (product) { return product.stock <= settings.lowStockThreshold; })
    .sort(function (a, b) { return a.stock - b.stock; });
}

function describeItems(items) {
  return items.map(function (item) { return escapeHtml(item.name) + " ×" + item.qty; }).join(", ");
}

// "Good morning", "Good afternoon" or "Good evening" for the welcome banner
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function renderDashboard() {
  // Welcome banner
  const currentUser = getCurrentUser();
  document.getElementById("heroGreeting").textContent = getGreeting();
  document.getElementById("heroName").textContent = currentUser ? currentUser.fullName : "";

  const totalStock = products.reduce(function (sum, product) { return sum + product.stock; }, 0);
  const lowStock = getLowStockProducts();

  document.getElementById("statProducts").textContent = products.length;
  document.getElementById("statStock").textContent = totalStock.toLocaleString();
  document.getElementById("statToday").textContent = formatMoney(getSalesTotalForToday());
  document.getElementById("statRevenue").textContent = formatMoney(getTotalRevenue());
  document.getElementById("statLow").textContent = lowStock.length;

  // Recent transactions: the 5 newest
  const recent = sales.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); }).slice(0, 5);
  const recentBody = document.getElementById("recentBody");
  if (recent.length === 0) {
    recentBody.innerHTML = emptyRow(4, "receipt", "No transactions yet.");
  } else {
    recentBody.innerHTML = recent.map(function (sale) {
      return "<tr><td><b>" + sale.id + "</b></td><td>" + formatDateTime(sale.date) + "</td><td>" +
        describeItems(sale.items) + '</td><td class="num">' + formatMoney(sale.total) + "</td></tr>";
    }).join("");
  }

  // Low stock list
  const lowBody = document.getElementById("dashLowBody");
  if (lowStock.length === 0) {
    lowBody.innerHTML = emptyRow(3, "check-circle", "All products have enough stock.");
  } else {
    lowBody.innerHTML = lowStock.map(function (product) {
      return "<tr><td>" + escapeHtml(product.name) + '</td><td class="num">' + product.stock +
        "</td><td>" + getStatusBadge(product.stock) + "</td></tr>";
    }).join("");
  }
}


/* =====================================================
   7. PRODUCT MANAGEMENT
   ===================================================== */

// Show the products table (filtered by the search box)
function renderProducts() {
  const keyword = document.getElementById("productSearch").value.trim().toLowerCase();
  const filtered = products.filter(function (product) {
    return product.name.toLowerCase().includes(keyword) ||
           product.category.toLowerCase().includes(keyword) ||
           product.id.toLowerCase().includes(keyword);
  });

  const body = document.getElementById("productsBody");
  if (filtered.length === 0) {
    const message = products.length === 0
      ? "No products yet. Click “Add Product” to start."
      : "No products match your search.";
    body.innerHTML = emptyRow(7, "package", message);
    return;
  }

  body.innerHTML = filtered.map(function (product) {
    return "<tr>" +
      "<td>" + product.id + "</td>" +
      "<td><b>" + escapeHtml(product.name) + "</b></td>" +
      "<td>" + escapeHtml(product.category) + "</td>" +
      '<td class="num">' + formatMoney(product.price) + "</td>" +
      '<td class="num">' + product.stock + "</td>" +
      "<td>" + getStatusBadge(product.stock) + "</td>" +
      '<td class="actions-col">' +
        '<button class="icon-btn" title="View" onclick="viewProduct(\'' + product.id + '\')">' + iconSvg("eye") + '</button>' +
        '<button class="icon-btn" title="Edit" onclick="openEditProduct(\'' + product.id + '\')">' + iconSvg("pencil") + '</button>' +
        '<button class="icon-btn delete" title="Delete" onclick="askDeleteProduct(\'' + product.id + '\')">' + iconSvg("trash") + '</button>' +
      "</td></tr>";
  }).join("");
}

// Fill the category drop-down in the product form
function fillCategoryOptions() {
  const select = document.getElementById("productCategory");
  select.innerHTML = CATEGORIES.map(function (category) {
    return '<option value="' + category + '">' + category + "</option>";
  }).join("");
}

function openAddProduct() {
  document.getElementById("productModalTitle").textContent = "Add Product";
  document.getElementById("productForm").reset();
  document.getElementById("productId").value = "";
  document.getElementById("productError").textContent = "";
  openModal("productModal");
  document.getElementById("productName").focus();
}

function openEditProduct(productId) {
  const product = findProduct(productId);
  if (!product) return;

  document.getElementById("productModalTitle").textContent = "Edit Product";
  document.getElementById("productId").value = product.id;
  document.getElementById("productName").value = product.name;
  document.getElementById("productCategory").value = product.category;
  document.getElementById("productPrice").value = product.price;
  document.getElementById("productStock").value = product.stock;
  document.getElementById("productError").textContent = "";
  openModal("productModal");
}

// Runs when the product form is submitted (for both Add and Edit)
function saveProduct(event) {
  event.preventDefault();

  const id = document.getElementById("productId").value;
  const name = document.getElementById("productName").value.trim();
  const category = document.getElementById("productCategory").value;
  const priceText = document.getElementById("productPrice").value.trim();
  const stockText = document.getElementById("productStock").value.trim();
  const errorBox = document.getElementById("productError");

  // ----- Validation -----
  if (name === "") { errorBox.textContent = "Please enter the product name."; return; }

  const price = Number(priceText);
  if (priceText === "" || isNaN(price) || price <= 0) {
    errorBox.textContent = "Price must be a number greater than 0."; return;
  }

  const stock = Number(stockText);
  if (stockText === "" || isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
    errorBox.textContent = "Stock must be a whole number (0 or more)."; return;
  }

  const duplicate = products.some(function (product) {
    return product.name.toLowerCase() === name.toLowerCase() && product.id !== id;
  });
  if (duplicate) { errorBox.textContent = "A product with this name already exists."; return; }

  // ----- Save -----
  if (id === "") {
    products.push({ id: generateProductId(), name: name, category: category, price: roundMoney(price), stock: stock });
    showToast("Product added successfully.", "success");
  } else {
    const product = findProduct(id);
    product.name = name;
    product.category = category;
    product.price = roundMoney(price);
    product.stock = stock;
    showToast("Product updated successfully.", "success");
  }

  saveProducts();
  closeModal("productModal");
  renderAll();
}

function viewProduct(productId) {
  const product = findProduct(productId);
  if (!product) return;

  // Count how many units of this product were sold in the past
  let unitsSold = 0;
  sales.forEach(function (sale) {
    sale.items.forEach(function (item) {
      if (item.productId === productId) unitsSold += item.qty;
    });
  });

  document.getElementById("viewProductBody").innerHTML =
    '<ul class="detail-list">' +
      "<li><span>Product ID</span><b>" + product.id + "</b></li>" +
      "<li><span>Name</span><b>" + escapeHtml(product.name) + "</b></li>" +
      "<li><span>Category</span><b>" + escapeHtml(product.category) + "</b></li>" +
      "<li><span>Price</span><b>" + formatMoney(product.price) + "</b></li>" +
      "<li><span>Stock</span><b>" + product.stock + "</b></li>" +
      "<li><span>Status</span>" + getStatusBadge(product.stock) + "</li>" +
      "<li><span>Stock value</span><b>" + formatMoney(product.price * product.stock) + "</b></li>" +
      "<li><span>Total units sold</span><b>" + unitsSold + "</b></li>" +
    "</ul>";
  openModal("viewProductModal");
}

function askDeleteProduct(productId) {
  const product = findProduct(productId);
  if (!product) return;
  askConfirm("Delete product?", "“" + product.name + "” will be removed from your products. Past sales records are kept.", function () {
    deleteProduct(productId);
  });
}

function deleteProduct(productId) {
  products = products.filter(function (product) { return product.id !== productId; });
  cart = cart.filter(function (item) { return item.productId !== productId; }); // remove from cart too
  saveProducts();
  renderAll();
  showToast("Product deleted.", "success");
}


/* =====================================================
   8. INVENTORY MANAGEMENT
   ===================================================== */

function renderInventory() {
  // Summary cards
  const counts = { in: 0, low: 0, out: 0 };
  products.forEach(function (product) { counts[getStockStatus(product.stock)]++; });
  document.getElementById("invInStock").textContent = counts.in;
  document.getElementById("invLow").textContent = counts.low;
  document.getElementById("invOut").textContent = counts.out;
  document.getElementById("invThresholdNote").textContent =
    "Low-stock threshold: " + settings.lowStockThreshold + " units (you can change this in Settings).";

  // Search + status filter
  const keyword = document.getElementById("invSearch").value.trim().toLowerCase();
  const filter = document.getElementById("invFilter").value;

  const filtered = products.filter(function (product) {
    const matchesText = product.name.toLowerCase().includes(keyword) || product.category.toLowerCase().includes(keyword);
    const matchesStatus = filter === "all" || getStockStatus(product.stock) === filter;
    return matchesText && matchesStatus;
  });

  const body = document.getElementById("invBody");
  if (filtered.length === 0) {
    body.innerHTML = emptyRow(6, "warehouse", products.length === 0 ? "No products in inventory yet." : "No products match your filter.");
    return;
  }

  body.innerHTML = filtered.map(function (product) {
    return "<tr>" +
      "<td><b>" + escapeHtml(product.name) + "</b></td>" +
      "<td>" + escapeHtml(product.category) + "</td>" +
      '<td class="num">' + product.stock + "</td>" +
      '<td class="num">' + formatMoney(product.price * product.stock) + "</td>" +
      "<td>" + getStatusBadge(product.stock) + "</td>" +
      '<td class="actions-col"><button class="btn btn-light btn-sm" onclick="openStockIn(\'' + product.id + '\')">' + iconSvg("plus") + ' Stock In</button></td>' +
      "</tr>";
  }).join("");
}

function openStockIn(productId) {
  const product = findProduct(productId);
  if (!product) return;
  document.getElementById("stockProductId").value = product.id;
  document.getElementById("stockProductInfo").textContent = product.name + " — current stock: " + product.stock;
  document.getElementById("stockQty").value = "";
  document.getElementById("stockError").textContent = "";
  openModal("stockModal");
  document.getElementById("stockQty").focus();
}

function saveStockIn(event) {
  event.preventDefault();
  const product = findProduct(document.getElementById("stockProductId").value);
  const qtyText = document.getElementById("stockQty").value.trim();
  const qty = Number(qtyText);
  const errorBox = document.getElementById("stockError");

  if (!product) { errorBox.textContent = "Product not found."; return; }
  if (qtyText === "" || isNaN(qty) || !Number.isInteger(qty) || qty < 1) {
    errorBox.textContent = "Enter a whole number of at least 1."; return;
  }

  product.stock += qty;
  saveProducts();
  closeModal("stockModal");
  renderAll();
  showToast("Added " + qty + " to " + product.name + ". New stock: " + product.stock + ".", "success");
}


/* =====================================================
   9. NEW SALE (cart, payment, change)
   ===================================================== */

// Fill the product drop-down (out-of-stock items are disabled)
function renderSaleForm() {
  const select = document.getElementById("saleProduct");
  const previousSelection = select.value;

  if (products.length === 0) {
    select.innerHTML = '<option value="">No products available</option>';
  } else {
    select.innerHTML = '<option value="">— Select a product —</option>' + products.map(function (product) {
      const out = product.stock <= 0;
      return '<option value="' + product.id + '"' + (out ? " disabled" : "") + ">" +
        escapeHtml(product.name) + " — " + formatMoney(product.price) +
        (out ? " (Out of stock)" : " (" + product.stock + " left)") + "</option>";
    }).join("");
  }

  // Keep the previous choice if it still exists
  if (previousSelection && findProduct(previousSelection)) select.value = previousSelection;
  updateSaleProductInfo();
}

function updateSaleProductInfo() {
  const product = findProduct(document.getElementById("saleProduct").value);
  const info = document.getElementById("saleProductInfo");
  info.textContent = product
    ? "Price: " + formatMoney(product.price) + "  |  Available: " + product.stock
    : "Choose a product to see its price and stock.";
}

function addToCart() {
  const errorBox = document.getElementById("saleError");
  errorBox.textContent = "";

  const product = findProduct(document.getElementById("saleProduct").value);
  const qtyText = document.getElementById("saleQty").value.trim();
  const qty = Number(qtyText);

  // ----- Validation -----
  if (!product) { errorBox.textContent = "Please select a product."; return; }
  if (qtyText === "" || isNaN(qty) || !Number.isInteger(qty) || qty < 1) {
    errorBox.textContent = "Quantity must be a whole number of at least 1."; return;
  }

  const existing = cart.find(function (item) { return item.productId === product.id; });
  const quantityAlreadyInCart = existing ? existing.qty : 0;

  if (quantityAlreadyInCart + qty > product.stock) {
    errorBox.textContent = "Not enough stock. Only " + product.stock + " available" +
      (quantityAlreadyInCart > 0 ? " (" + quantityAlreadyInCart + " already in cart)." : ".");
    return;
  }

  // ----- Add to cart -----
  if (existing) existing.qty += qty;
  else cart.push({ productId: product.id, qty: qty });

  document.getElementById("saleQty").value = 1;
  renderCart();
  showToast(product.name + " added to cart.", "success");
}

function getCartTotal() {
  let total = 0;
  cart.forEach(function (item) {
    const product = findProduct(item.productId);
    if (product) total += product.price * item.qty;
  });
  return roundMoney(total);
}

function renderCart() {
  // Remove items whose product was deleted
  cart = cart.filter(function (item) { return findProduct(item.productId); });

  const body = document.getElementById("cartBody");
  if (cart.length === 0) {
    body.innerHTML = emptyRow(5, "shopping-cart", "Your cart is empty.");
  } else {
    body.innerHTML = cart.map(function (item) {
      const product = findProduct(item.productId);
      return "<tr>" +
        "<td><b>" + escapeHtml(product.name) + "</b></td>" +
        '<td class="num">' + formatMoney(product.price) + "</td>" +
        '<td class="center"><span class="qty-controls">' +
          '<button class="qty-btn" onclick="changeCartQty(\'' + item.productId + '\', -1)">' + iconSvg("minus") + '</button>' +
          "<b>" + item.qty + "</b>" +
          '<button class="qty-btn" onclick="changeCartQty(\'' + item.productId + '\', 1)">' + iconSvg("plus") + '</button>' +
        "</span></td>" +
        '<td class="num">' + formatMoney(product.price * item.qty) + "</td>" +
        '<td><button class="icon-btn delete" title="Remove" onclick="removeFromCart(\'' + item.productId + '\')">' + iconSvg("x") + '</button></td>' +
        "</tr>";
    }).join("");
  }

  document.getElementById("cartTotal").textContent = formatMoney(getCartTotal());
  updateChange();
}

function changeCartQty(productId, amount) {
  const item = cart.find(function (cartItem) { return cartItem.productId === productId; });
  const product = findProduct(productId);
  if (!item || !product) return;

  const newQty = item.qty + amount;
  if (newQty < 1) { removeFromCart(productId); return; }
  if (newQty > product.stock) { showToast("Only " + product.stock + " in stock.", "error"); return; }

  item.qty = newQty;
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter(function (item) { return item.productId !== productId; });
  renderCart();
}

function clearCart() {
  cart = [];
  document.getElementById("amountPaid").value = "";
  document.getElementById("saleError").textContent = "";
  renderCart();
}

// Calculate the change as the user types the amount paid
function updateChange() {
  const total = getCartTotal();
  const paidText = document.getElementById("amountPaid").value.trim();
  const paid = Number(paidText);
  const changeBox = document.getElementById("changeAmount");

  if (paidText === "" || isNaN(paid) || paid < total) {
    changeBox.textContent = formatMoney(0);
    return;
  }
  changeBox.textContent = formatMoney(roundMoney(paid - total));
}

function completeSale() {
  const errorBox = document.getElementById("saleError");
  errorBox.textContent = "";

  // ----- Validation -----
  if (cart.length === 0) { errorBox.textContent = "The cart is empty. Add at least one product."; return; }

  const total = getCartTotal();
  const paidText = document.getElementById("amountPaid").value.trim();
  const paid = Number(paidText);

  if (paidText === "" || isNaN(paid) || paid < 0) { errorBox.textContent = "Enter the amount paid by the customer."; return; }
  if (paid < total) { errorBox.textContent = "Amount paid (" + formatMoney(paid) + ") is less than the total (" + formatMoney(total) + ")."; return; }

  // Check stock one more time before finishing
  for (let i = 0; i < cart.length; i++) {
    const product = findProduct(cart[i].productId);
    if (!product || cart[i].qty > product.stock) {
      errorBox.textContent = "Not enough stock for " + (product ? product.name : "an item") + ". Please update the cart.";
      return;
    }
  }

  // ----- Build the transaction and deduct stock -----
  const items = cart.map(function (cartItem) {
    const product = findProduct(cartItem.productId);
    product.stock -= cartItem.qty; // automatic stock deduction
    return { productId: product.id, name: product.name, price: product.price, qty: cartItem.qty };
  });

  const sale = {
    id: generateTransactionId(),
    date: new Date().toISOString(),
    items: items,
    total: total,
    paid: roundMoney(paid),
    change: roundMoney(paid - total)
  };

  sales.push(sale);
  saveSales();
  saveProducts();

  // Reset the form
  cart = [];
  document.getElementById("amountPaid").value = "";
  renderAll();
  showToast("Transaction " + sale.id + " completed!", "success");
  viewTransaction(sale.id); // show the receipt
}


/* =====================================================
   10. SALES HISTORY
   ===================================================== */

function renderHistory() {
  const keyword = document.getElementById("historySearch").value.trim().toLowerCase();

  // Newest first, then filter by the search text
  const filtered = sales
    .slice()
    .sort(function (a, b) { return new Date(b.date) - new Date(a.date); })
    .filter(function (sale) {
      const itemNames = sale.items.map(function (item) { return item.name; }).join(" ").toLowerCase();
      return sale.id.toLowerCase().includes(keyword) ||
             itemNames.includes(keyword) ||
             formatDateTime(sale.date).toLowerCase().includes(keyword);
    });

  const body = document.getElementById("historyBody");
  if (filtered.length === 0) {
    body.innerHTML = emptyRow(7, "receipt", sales.length === 0 ? "No sales recorded yet." : "No transactions match your search.");
    return;
  }

  body.innerHTML = filtered.map(function (sale) {
    return "<tr>" +
      "<td><b>" + sale.id + "</b></td>" +
      "<td>" + formatDateTime(sale.date) + "</td>" +
      "<td>" + describeItems(sale.items) + "</td>" +
      '<td class="num">' + formatMoney(sale.total) + "</td>" +
      '<td class="num">' + formatMoney(sale.paid) + "</td>" +
      '<td class="num">' + formatMoney(sale.change) + "</td>" +
      '<td class="actions-col"><button class="icon-btn" title="View details" onclick="viewTransaction(\'' + sale.id + '\')">' + iconSvg("eye") + '</button></td>' +
      "</tr>";
  }).join("");
}

// Show a receipt-like popup for one transaction
function viewTransaction(saleId) {
  const sale = findSale(saleId);
  if (!sale) return;

  const rows = sale.items.map(function (item) {
    return "<tr><td>" + escapeHtml(item.name) + '</td><td class="num">' + formatMoney(item.price) +
      '</td><td class="center">' + item.qty + '</td><td class="num">' + formatMoney(item.price * item.qty) + "</td></tr>";
  }).join("");

  document.getElementById("receiptTitle").textContent = "Transaction " + sale.id;
  document.getElementById("receiptBody").innerHTML =
    '<p class="hint">' + escapeHtml(settings.storeName) + " • " + formatDateTime(sale.date) + "</p>" +
    '<table class="receipt-table"><thead><tr><th>Item</th><th class="num">Price</th><th class="center">Qty</th><th class="num">Subtotal</th></tr></thead><tbody>' +
    rows + "</tbody></table>" +
    '<div class="receipt-total big"><span>Total</span><span>' + formatMoney(sale.total) + "</span></div>" +
    '<div class="receipt-total"><span>Amount Paid</span><span>' + formatMoney(sale.paid) + "</span></div>" +
    '<div class="receipt-total"><span>Change</span><span>' + formatMoney(sale.change) + "</span></div>";
  openModal("receiptModal");
}


/* =====================================================
   11. REPORTS
   ===================================================== */

function sumSalesBetween(startDate, endDate) {
  return roundMoney(sales
    .filter(function (sale) {
      const saleDate = new Date(sale.date);
      return saleDate >= startDate && saleDate <= endDate;
    })
    .reduce(function (sum, sale) { return sum + sale.total; }, 0));
}

function renderReports() {
  const now = new Date();

  // Weekly = the last 7 days including today
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);

  // Monthly = from the 1st of the current month until now
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  document.getElementById("repToday").textContent = formatMoney(getSalesTotalForToday());
  document.getElementById("repWeek").textContent = formatMoney(sumSalesBetween(weekStart, now));
  document.getElementById("repMonth").textContent = formatMoney(sumSalesBetween(monthStart, now));
  document.getElementById("repCount").textContent = sales.length;

  renderWeekChart();
  renderBestSellers();
}

// Bar chart made of simple <div> elements (no chart library needed)
function renderWeekChart() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date();
    day.setDate(day.getDate() - i);
    const total = roundMoney(sales
      .filter(function (sale) { return isSameDay(new Date(sale.date), day); })
      .reduce(function (sum, sale) { return sum + sale.total; }, 0));
    days.push({ label: day.toLocaleDateString("en-PH", { weekday: "short" }), total: total });
  }

  const highest = Math.max.apply(null, days.map(function (day) { return day.total; }));
  const chart = document.getElementById("weekChart");

  if (highest === 0) {
    chart.innerHTML = '<p class="empty" style="width:100%">No sales in the last 7 days.</p>';
    return;
  }

  chart.innerHTML = days.map(function (day, index) {
    const heightPercent = Math.round((day.total / highest) * 80); // leave room for the label
    return '<div class="bar-col"><span class="bar-value">' + (day.total > 0 ? formatMoney(day.total) : "") + "</span>" +
      '<div class="bar' + (index === days.length - 1 ? ' today' : '') + '" style="height:' + heightPercent + '%"></div>' +
      '<span class="bar-label">' + day.label + "</span></div>";
  }).join("");
}

function renderBestSellers() {
  // Add up the quantity sold for each product name
  const totals = {};
  sales.forEach(function (sale) {
    sale.items.forEach(function (item) {
      if (!totals[item.name]) totals[item.name] = { qty: 0, revenue: 0 };
      totals[item.name].qty += item.qty;
      totals[item.name].revenue += item.price * item.qty;
    });
  });

  const ranking = Object.keys(totals)
    .map(function (name) { return { name: name, qty: totals[name].qty, revenue: totals[name].revenue }; })
    .sort(function (a, b) { return b.qty - a.qty; })
    .slice(0, 5);

  const box = document.getElementById("bestSellers");
  if (ranking.length === 0) {
    box.innerHTML = '<p class="empty"><span class="big">' + iconSvg("trophy") + '</span>No sales data yet.</p>';
    return;
  }

  const topQty = ranking[0].qty;
  box.innerHTML = ranking.map(function (entry, index) {
    const width = Math.round((entry.qty / topQty) * 100);
    return '<div class="best-item"><div class="best-top"><span>' + (index + 1) + ". <b>" + escapeHtml(entry.name) +
      "</b></span><span>" + entry.qty + " sold • " + formatMoney(entry.revenue) + "</span></div>" +
      '<div class="best-track"><div class="best-fill" style="width:' + width + '%"></div></div></div>';
  }).join("");
}


/* =====================================================
   12. SETTINGS PAGE
   ===================================================== */

function renderSettings() {
  document.getElementById("storeNameSidebar").textContent = settings.storeName;
  document.getElementById("settingStoreName").value = settings.storeName;
  document.getElementById("settingThreshold").value = settings.lowStockThreshold;
}

function saveSettingsForm() {
  const name = document.getElementById("settingStoreName").value.trim();
  const thresholdText = document.getElementById("settingThreshold").value.trim();
  const threshold = Number(thresholdText);
  const errorBox = document.getElementById("settingsError");

  if (name === "") { errorBox.textContent = "Store name cannot be empty."; return; }
  if (thresholdText === "" || isNaN(threshold) || !Number.isInteger(threshold) || threshold < 0) {
    errorBox.textContent = "Threshold must be a whole number (0 or more)."; return;
  }

  errorBox.textContent = "";
  settings.storeName = name;
  settings.lowStockThreshold = threshold;
  saveSettings();
  renderAll();
  showToast("Settings saved.", "success");
}

function askResetSampleData() {
  askConfirm("Restore sample data?", "This replaces all current products and sales with the sample data.", function () {
    loadSampleData();
    cart = [];
    renderAll();
    showToast("Sample data restored.", "success");
  });
}

function askClearAllData() {
  askConfirm("Clear all data?", "This permanently deletes ALL products and sales. This cannot be undone.", function () {
    products = [];
    sales = [];
    cart = [];
    saveProducts();
    saveSales();
    renderAll();
    showToast("All data cleared.", "info");
  });
}


/* =====================================================
   13. LOGIN, REGISTRATION AND LOGOUT

   IMPORTANT - CLASSROOM PROTOTYPE ONLY:
   This login system is a demo. Accounts are saved in the
   browser's localStorage, and anyone who opens the browser's
   developer tools can read or change them. A real system needs
   a server and a database. Never use real passwords here.

   How it works:
   - "sss_users"   (localStorage)  = list of registered accounts
   - "sss_session" = who is logged in right now
       * "Remember me" checked   -> saved in localStorage (stays after closing the browser)
       * "Remember me" unchecked -> saved in sessionStorage (stays after a refresh,
                                    but ends when the browser tab is closed)
   - Logging out only deletes the session. Products and sales are kept.
   ===================================================== */

const AUTH_KEYS = { users: "sss_users", session: "sss_session" };

// A very simple scrambler so passwords are not saved as plain text.
// This is NOT real security. It only demonstrates the idea of hashing.
function simpleHash(text) {
  let hash = 5381;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  }
  return String(hash);
}

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEYS.users) || "[]") || [];
  } catch (error) {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(AUTH_KEYS.users, JSON.stringify(users));
}

// First time the app opens, create one demo account so the group can log in right away
function createDemoAccount() {
  if (localStorage.getItem(AUTH_KEYS.users) !== null) return;
  saveUsers([{
    fullName: "Store Owner",
    username: "admin",
    passwordHash: simpleHash("admin123"),
    createdAt: new Date().toISOString()
  }]);
}

// Usernames are not case-sensitive: "Admin" and "admin" are the same account
function findUserByUsername(username) {
  const lowerName = username.toLowerCase();
  return loadUsers().find(function (user) { return user.username.toLowerCase() === lowerName; });
}

// ----- Session (who is logged in) -----

function readSession() {
  try {
    const text = sessionStorage.getItem(AUTH_KEYS.session) || localStorage.getItem(AUTH_KEYS.session);
    return text ? JSON.parse(text) : null;
  } catch (error) {
    return null;
  }
}

function saveSession(user, rememberMe) {
  clearSession();
  const text = JSON.stringify({ username: user.username });
  try {
    if (rememberMe) localStorage.setItem(AUTH_KEYS.session, text);
    else sessionStorage.setItem(AUTH_KEYS.session, text);
  } catch (error) {
    // storage blocked by the browser: the user will simply need to log in again
  }
}

function clearSession() {
  try {
    sessionStorage.removeItem(AUTH_KEYS.session);
    localStorage.removeItem(AUTH_KEYS.session);
  } catch (error) { /* ignore */ }
}

// Returns the logged-in user object, or null if nobody is logged in
function getCurrentUser() {
  const session = readSession();
  if (!session || !session.username) return null;
  return findUserByUsername(session.username) || null;
}

function isLoggedIn() {
  return getCurrentUser() !== null;
}

// ----- Switching between the login page and the dashboard -----

// Show the login page and hide the dashboard
function showLoginScreen() {
  document.body.classList.add("auth-mode");
  document.querySelectorAll(".modal.show").forEach(function (modal) { modal.classList.remove("show"); });
  closeSidebar();
  showAuthForm("login");
}

// Hide the login page and open the dashboard
function enterApp() {
  const user = getCurrentUser();
  if (!user) { showLoginScreen(); return; }
  document.body.classList.remove("auth-mode");
  document.getElementById("currentUserName").textContent = user.fullName;
  showSection("dashboard");
}

// Show either the "login" form or the "register" form
function showAuthForm(formName) {
  // The background shapes move depending on this value (see style.css)
  document.getElementById("authScreen").dataset.view = formName;
  document.getElementById("loginForm").hidden = (formName !== "login");
  document.getElementById("registerForm").hidden = (formName !== "register");

  // Clear old messages and passwords
  document.getElementById("loginError").textContent = "";
  document.getElementById("registerError").textContent = "";
  if (formName === "register") document.getElementById("loginNotice").textContent = "";
  ["loginPassword", "registerPassword", "registerConfirm"].forEach(function (id) {
    document.getElementById(id).value = "";
    setPasswordVisible(id, false);
  });

  document.getElementById(formName === "login" ? "loginUsername" : "registerFullName").focus();
}

// Show or hide the typed password (the eye button)
function setPasswordVisible(inputId, visible) {
  const input = document.getElementById(inputId);
  input.type = visible ? "text" : "password";
  const button = input.parentElement.querySelector(".toggle-pass");
  if (button) {
    button.innerHTML = iconSvg(visible ? "eye-off" : "eye");
    button.setAttribute("aria-label", visible ? "Hide password" : "Show password");
  }
}

function togglePassword(inputId) {
  setPasswordVisible(inputId, document.getElementById(inputId).type === "password");
}

// ----- Login -----

function handleLogin(event) {
  event.preventDefault();
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;
  const rememberMe = document.getElementById("rememberMe").checked;
  const errorBox = document.getElementById("loginError");

  document.getElementById("loginNotice").textContent = "";

  if (username === "" || password === "") {
    errorBox.textContent = "Please enter your username and password.";
    return;
  }

  const user = findUserByUsername(username);
  if (!user || user.passwordHash !== simpleHash(password)) {
    errorBox.textContent = "Incorrect username or password.";
    return;
  }

  saveSession(user, rememberMe);
  document.getElementById("loginForm").reset();
  setPasswordVisible("loginPassword", false);
  errorBox.textContent = "";
  enterApp();
  showToast("Welcome, " + user.fullName + "!", "success");
}

// ----- Registration -----

function handleRegister(event) {
  event.preventDefault();
  const fullName = document.getElementById("registerFullName").value.trim();
  const username = document.getElementById("registerUsername").value.trim();
  const password = document.getElementById("registerPassword").value;
  const confirmPassword = document.getElementById("registerConfirm").value;
  const errorBox = document.getElementById("registerError");

  // ----- Validation -----
  if (fullName === "" || username === "" || password === "" || confirmPassword === "") {
    errorBox.textContent = "Please fill in all the fields."; return;
  }
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    errorBox.textContent = "Username must be 3-20 characters: letters, numbers or underscore only."; return;
  }
  if (findUserByUsername(username)) {
    errorBox.textContent = "That username is already taken. Please choose another one."; return;
  }
  if (password.length < 6) {
    errorBox.textContent = "Password must be at least 6 characters."; return;
  }
  if (password !== confirmPassword) {
    errorBox.textContent = "Passwords do not match."; return;
  }

  // ----- Save the new account -----
  const users = loadUsers();
  users.push({
    fullName: fullName,
    username: username,
    passwordHash: simpleHash(password),
    createdAt: new Date().toISOString()
  });
  saveUsers(users);

  // Go back to the login page with the username already filled in
  document.getElementById("registerForm").reset();
  showAuthForm("login");
  document.getElementById("loginUsername").value = username;
  document.getElementById("loginNotice").textContent = "Account created! You can now log in.";
  document.getElementById("loginPassword").focus();
}

// ----- Logout -----

function askLogout() {
  askConfirm("Log out?", "You will return to the login page. Your products and sales are kept.", logout);
}

function logout() {
  clearSession();
  cart = [];
  showLoginScreen();
  showToast("You have been logged out.", "info");
}

// If the user logs out in another browser tab, protect this tab too
window.addEventListener("storage", function (event) {
  if (event.key === AUTH_KEYS.session && !isLoggedIn() && !document.body.classList.contains("auth-mode")) {
    showLoginScreen();
  }
});


/* =====================================================
   14. START THE APP
   ===================================================== */

// Close any popup when the user presses the Escape key
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    document.querySelectorAll(".modal.show").forEach(function (modal) { modal.classList.remove("show"); });
  }
});

function startApp() {
  loadData();
  createDemoAccount();
  fillCategoryOptions();
  document.getElementById("todayLabel").textContent = new Date().toLocaleDateString("en-PH", {
    weekday: "long", month: "long", day: "numeric", year: "numeric"
  });

  // Already logged in (for example after refreshing the page)? Go straight to the dashboard.
  if (isLoggedIn()) enterApp();
  else showLoginScreen();
}

startApp();

