# Sari-Sari Store Inventory and Sales Management System
IT101 Final Project, AY 2026–2027 (HTML + CSS + Vanilla JavaScript + localStorage)

## 1. How to run
1. Put `index.html`, `style.css` and `script.js` in the **same folder**.
2. Double-click `index.html` (or right-click → Open with → Chrome/Edge/Firefox).
3. Log in with the demo account **admin / admin123**, or click Register to create your own.
4. That's it. No server, no installation, no internet needed.

Note: localStorage is tied to the browser. Data saved in Chrome will not appear in Firefox, and a private/incognito window starts empty each time.

## 2. How the three files work together
| File | Job | Analogy |
|---|---|---|
| `index.html` | The **structure**: sidebar, sections, tables, forms, popups | The skeleton |
| `style.css` | The **look**: colors, layout, responsive design, hover effects | The skin and clothes |
| `script.js` | The **behavior**: reads/saves data, calculates, updates the screen | The brain |

Flow: HTML draws empty tables → JavaScript loads data from localStorage → JavaScript fills the tables (`renderAll()`) → user clicks a button → a JavaScript function changes the data → saves it → redraws the screen.

## 3. Major features and where they are in the code
| Feature | What it does | Main functions in `script.js` |
|---|---|---|
| Navigation | Shows one section at a time, no page reload | `showSection()`, `toggleSidebar()` |
| Dashboard | Total products, total stock, today's sales, revenue, low-stock count, recent transactions | `renderDashboard()` |
| Products | Add, edit, delete, view, search; validates name, price (>0), stock (whole number ≥ 0), duplicate names | `saveProduct()`, `openEditProduct()`, `viewProduct()`, `deleteProduct()`, `renderProducts()` |
| Inventory | Stock status (In / Low / Out), filter and search, **Stock In** | `getStockStatus()`, `renderInventory()`, `saveStockIn()` |
| New Sale | Choose product and quantity → cart → total → amount paid → automatic change → complete | `addToCart()`, `renderCart()`, `updateChange()`, `completeSale()` |
| Stock protection | Blocks adding more than available stock (checked when adding, when changing quantity, and again at checkout) | `addToCart()`, `changeCartQty()`, `completeSale()` |
| Sales History | All transactions, newest first, search by ID, product, or date, receipt popup | `renderHistory()`, `viewTransaction()` |
| Reports | Today / last 7 days / this month sales, number of transactions, 7-day bar chart, top 5 best sellers | `renderReports()`, `renderWeekChart()`, `renderBestSellers()` |
| Low-stock alerts | Products at or below the threshold (default 5) are flagged on Dashboard and Inventory | `getLowStockProducts()` |
| Settings | Change store name and low-stock threshold, restore sample data, clear all data | `saveSettingsForm()`, `askResetSampleData()`, `askClearAllData()` |

## 4. How localStorage saves the information
localStorage is a small storage space inside the browser. It keeps text under a name (a "key") and survives refreshing and closing the browser.

This project uses three keys:
- `sss_products` – the list of products (with current stock)
- `sss_sales` – the list of transactions
- `sss_settings` – store name and low-stock threshold

Because localStorage only stores text, the code converts data:
```js
localStorage.setItem("sss_products", JSON.stringify(products)); // save: array → text
products = JSON.parse(localStorage.getItem("sss_products"));    // load: text → array
```
Every time data changes (add product, sale, stock-in, etc.), the matching `save...()` function is called. When the page opens, `loadData()` reads it back. If nothing is saved yet (first time), sample data is created.

To inspect it: press F12 → **Application** (Chrome/Edge) or **Storage** (Firefox) → Local Storage.

## 5. Suggested division of work (5 members)
1. **Member 1 – HTML/UI structure:** `index.html`, navigation, modals.
2. **Member 2 – CSS/design:** `style.css`, colors, responsiveness, animations.
3. **Member 3 – Products and Inventory:** product CRUD, stock status, stock-in.
4. **Member 4 – Sales:** cart, payment, change, stock deduction, history.
5. **Member 5 – Dashboard, Reports, Settings, localStorage:** statistics, charts, low-stock alerts, saving and loading.

## 6. Demonstration guide (about 8–10 minutes)
1. **Open the app** (Member 1). Point out the sidebar, then resize the window to show the mobile layout and the ☰ menu.
2. **Dashboard** (Member 5). Explain each card. Note the low-stock table shows Bath Soap, Cooking Oil, and Eggs.
3. **Add a product** (Member 3). Products → Add Product → "Candy", Snacks, ₱1, stock 50. Show validation first: leave the name blank, then enter a price of -5.
4. **Edit and delete** (Member 3). Edit Candy's price to ₱2. Delete Candy and show the confirmation box.
5. **Stock In** (Member 3). Inventory → Stock In on *Eggs* (out of stock) → add 20. The badge changes to In Stock.
6. **Record a sale** (Member 4). New Sale → Rice ×2 and Sardines ×1 → total ₱141.00 → enter ₱200 → change ₱59.00 → Complete. The receipt appears.
7. **Show stock deduction** (Member 4). Inventory: Rice went from 40 to 38.
8. **Block a bad sale** (Member 4). Try to sell more Bath Soap than the 3 available. The error message appears.
9. **Sales History** (Member 4). Find the new transaction; search for "Rice".
10. **Reports** (Member 5). Show today's sales, weekly and monthly totals, chart, best sellers.
11. **Low-stock threshold** (Member 5). Settings → set threshold to 10 → Dashboard now flags more products.
12. **Persistence** (Member 5). Refresh the page (F5). All changes are still there. Open F12 → Local Storage to show the saved data.
13. **Reset** (optional). Settings → Restore Sample Data before the next group presents.

## 7. Possible questions from the instructor, with simple answers
**Q: Why only HTML, CSS, and JavaScript?**
A: It runs in any browser with no installation, which makes it easy to test and demonstrate. A sari-sari store can use it on a single computer or phone.

**Q: Where is the data stored? Is there a database?**
A: In the browser's localStorage, as JSON text. There is no server or database. Data stays on that browser and device.

**Q: What happens if the browser data is cleared?**
A: The data is lost, because localStorage lives in the browser. The system then starts again with sample data. A future improvement is an export/backup feature or a real database.

**Q: How does the system stop selling more than the available stock?**
A: `addToCart()` compares the requested quantity (plus what is already in the cart) with the product's stock. `completeSale()` checks again before finishing.

**Q: How is the change computed?**
A: `change = amount paid − total`. If the amount paid is lower than the total, the sale is rejected. The result is rounded to 2 decimals with `roundMoney()`.

**Q: How does stock update automatically?**
A: In `completeSale()`, for every cart item the code does `product.stock -= quantity`, then saves the products to localStorage and redraws all tables.

**Q: How do you determine Low Stock?**
A: `getStockStatus()` returns Out of Stock if stock is 0, Low Stock if stock is less than or equal to the threshold (default 5, adjustable in Settings), otherwise In Stock.

**Q: How does navigation work without reloading the page?**
A: All sections are in `index.html`. `showSection()` hides all of them and shows only the chosen one using a CSS class (`active`).

**Q: How is the design responsive?**
A: CSS media queries in `style.css`. On screens under 900px the sidebar becomes a slide-in menu, and on small screens the cards and forms stack.

**Q: Why does the Sales History keep the product name and price inside each transaction?**
A: So old receipts stay correct even if a product is later renamed, repriced, or deleted.

**Q: How do you protect against bad input?**
A: Every form checks required fields, numbers, negative values, and whole-number quantities before saving, and shows a clear error message. `escapeHtml()` also makes typed text safe to display.

**Q: What is the difference between `JSON.stringify` and `JSON.parse`?**
A: `stringify` turns JavaScript data into text for saving; `parse` turns the saved text back into JavaScript data.

**Q: What are the limitations and possible improvements?**
A: Single device only, no user login, no barcode scanner, no data export. Possible improvements: login, backup/export to a file, printing receipts, supplier records, and a real database.

**Q: How does this follow Human-Computer Interaction principles?**
A: Consistent layout and colors, clear labels and icons, immediate feedback (popup messages and updated tables), confirmation before destructive actions, error prevention (validation and disabled out-of-stock items), and a responsive layout for different devices.

## 8. Login, registration and logout (added feature)

**Classroom prototype only.** Accounts and sessions are stored in the browser's localStorage. Anyone with the browser's developer tools can read or change them. Passwords are only scrambled with a very simple function (`simpleHash`), which is *not* real security. A real system needs a server and a database. Never use real passwords.

| Feature | How it works | Functions in the script |
|---|---|---|
| Demo account | Created the first time the app opens: **admin / admin123** | `createDemoAccount()` |
| Register | Checks required fields, username format (3-20 letters/numbers/underscore), duplicate usernames (not case-sensitive), password length (6+), and password confirmation | `handleRegister()` |
| Login | Compares the typed username and scrambled password with the saved accounts | `handleLogin()` |
| Show/hide password | The eye button switches the input between `password` and `text` | `togglePassword()` |
| Remember me | Checked: session saved in localStorage (survives closing the browser). Unchecked: saved in sessionStorage (survives refresh, ends when the tab closes) | `saveSession()` |
| Protected pages | `showSection()` first calls `isLoggedIn()`. If nobody is logged in, the login page is shown instead | `isLoggedIn()`, `showSection()` |
| Logout | Deletes only the session. Products, inventory and sales stay saved | `askLogout()`, `logout()` |

New localStorage keys: `sss_users` (accounts) and `sss_session` (current login).

### Extra defense questions
**Q: Is the login secure?**
A: No. It is a classroom prototype. Everything is stored in the browser, so a person with developer tools could read or edit it. A real system would check passwords on a server and store them with a strong hash such as bcrypt.

**Q: Why not store passwords as plain text?**
A: Plain text is the worst option, so we scramble them with a simple function to show the idea. In real systems this must be a strong, salted hash done on the server.

**Q: What does "Remember me" do?**
A: It decides where the session is saved. localStorage keeps it after the browser closes. sessionStorage keeps it only while the tab is open (it still survives a page refresh).

**Q: What happens to the inventory and sales when someone logs out?**
A: Nothing. Logout deletes only the session. The products and sales are saved under different localStorage keys.

**Q: How do you stop people from opening the dashboard without logging in?**
A: The dashboard is hidden by a CSS class until login succeeds. Also, every navigation call goes through `showSection()`, which checks `isLoggedIn()` first.

**Q: Why did you replace the emoji with SVG icons?**
A: Emoji look different on every device and unprofessional in a business app. SVG outline icons are consistent, sharp at any size, and take their color from the CSS.

### Where to find each part
| What | File | Look for |
|---|---|---|
| Login and registration page markup | `index.html` | the comment `LOGIN / REGISTRATION SCREEN` |
| Login page background (gradient spheres, glass card) | `style.css` | section `13b. Login and registration screen` |
| Icon shapes (SVG) | `index.html` | the icon library at the top of `<body>` |
| Login, register, logout code | `script.js` | section `13. LOGIN, REGISTRATION AND LOGOUT` |

The login and registration pages share one background of large gradient spheres. When you switch to the registration form, `showAuthForm()` changes `data-view` on the screen, and CSS moves the spheres, so both pages feel connected. The page has no store name written in it. The sidebar name comes from Settings (default: "Sari-Sari Store").

## 9. Abstract modern theme (design guide)

The same visual identity is used on the login page, registration page and every section of the dashboard.

| Color | Where it is used |
|---|---|
| Deep Navy `#0b1f3a` | Sidebar, headings, main text |
| Electric Blue `#2563eb` | Buttons, active menu item, highlights |
| Cyan `#06b6d4` | Second color in gradients (buttons, charts, panel top lines) |
| Soft Purple `#7c3aed` | Small accents only (end of chart bars, one small sphere) |
| White / Light Blue | Cards and tables / page background |

| What you see | Where to change it |
|---|---|
| Soft circles behind the pages | `style.css` section `15.1 Layered page background` |
| Sidebar glow and blue active indicator | `style.css` section `15.3 Sidebar` |
| Welcome banner on the dashboard | `index.html` (`class="hero"`) and `style.css` section `15.4` |
| Statistic cards, panels, tables, buttons | `style.css` sections `15.5` to `15.8` |
| Chart colors | `style.css` section `15.9 Charts` |
| Login and registration background | `style.css` section `13b` |

The shapes are only soft decoration behind the content, so tables and text stay easy to read. Changing the theme never touches `script.js` logic.

### Extra defense questions
**Q: How did you make the abstract circles?**
A: With CSS only. Each circle is an element with `border-radius: 50%` and a `radial-gradient` background. No images are used, so the page loads fast and works offline.

**Q: What is the glass effect?**
A: A semi-transparent white background plus `backdrop-filter: blur()`, which blurs whatever is behind the card.

**Q: Does the design change how the system works?**
A: No. The design is in `style.css`. The calculations, stock deduction and localStorage code in `script.js` are the same.
