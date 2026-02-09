/**
 * =========================================================
 * ماژول ۱: سرویس API (APIService)
 * =========================================================
 * این کلاس مسئولیت ارتباط با سرور (json-server) را بر عهده دارد.
 * تمام درخواست‌های Fetch در این کلاس متمرکز شده‌اند.
 */
class APIService {
  constructor() {
    this.baseUrl = "http://localhost:3000";
  }

  // --- توابع عمومی دریافت داده ---
  async getTrains() {
    const response = await fetch(`${this.baseUrl}/trains`);
    return await response.json();
  }

  async getTrainById(id) {
    const response = await fetch(`${this.baseUrl}/trains/${id}`);
    return await response.json();
  }

  async getBookings() {
    const response = await fetch(`${this.baseUrl}/bookings`);
    return await response.json();
  }

  async getBookingsByUserId(userId) {
    const response = await fetch(`${this.baseUrl}/bookings?userId=${userId}`);
    return await response.json();
  }

  async getUsers(query = "") {
    const response = await fetch(`${this.baseUrl}/users${query}`);
    return await response.json();
  }

  async getUserById(id) {
    const response = await fetch(`${this.baseUrl}/users/${id}`);
    return await response.json();
  }

  // --- توابع نوشتن/ویرایش داده ---
  async createUser(userData) {
    return await fetch(`${this.baseUrl}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });
  }

  async updateUserBalance(userId, newBalance) {
    return await fetch(`${this.baseUrl}/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ balance: newBalance }),
    });
  }

  async createBooking(bookingData) {
    return await fetch(`${this.baseUrl}/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bookingData),
    });
  }

  async deleteBooking(bookingId) {
    return await fetch(`${this.baseUrl}/bookings/${bookingId}`, {
      method: "DELETE",
    });
  }

  async updateTrainCapacity(trainId, newCapacity) {
    return await fetch(`${this.baseUrl}/trains/${trainId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ capacity: newCapacity }),
    });
  }

  async saveTrain(trainData, id = null) {
    if (id) {
      // ویرایش
      return await fetch(`${this.baseUrl}/trains/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(trainData),
      });
    } else {
      // ایجاد جدید
      return await fetch(`${this.baseUrl}/trains`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(trainData),
      });
    }
  }

  async deleteTrain(id) {
    return await fetch(`${this.baseUrl}/trains/${id}`, { method: "DELETE" });
  }
}

/**
 * =========================================================
 * ماژول ۲: مدیریت احراز هویت (AuthManager)
 * =========================================================
 * این کلاس وضعیت کاربر (لاگین/مهمان) و اطلاعات کاربر فعلی را مدیریت می‌کند.
 */
class AuthManager {
  constructor(apiService) {
    this.api = apiService;
    this.currentUser = null;
    this.loadUserFromStorage();
  }

  // بازیابی اطلاعات کاربر از حافظه مرورگر در صورت رفرش صفحه
  loadUserFromStorage() {
    const stored = localStorage.getItem("user");
    if (stored) {
      this.currentUser = JSON.parse(stored);
    }
  }

  // عملیات ورود
  async login(email, password) {
    const users = await this.api.getUsers(
      `?email=${email}&password=${password}`,
    );
    if (users.length > 0) {
      this.setCurrentUser(users[0]);
      return { success: true, user: users[0] };
    }
    return { success: false };
  }

  // عملیات ثبت‌نام
  async register(name, email, password) {
    // بررسی تکراری نبودن ایمیل
    const exist = await this.api.getUsers(`?email=${email}`);
    if (exist.length > 0) {
      return { success: false, message: "این ایمیل قبلاً ثبت شده است." };
    }

    const newUser = { name, email, password, role: "user", balance: 0 };
    await this.api.createUser(newUser);
    return { success: true };
  }

  // ذخیره کاربر در رم و LocalStorage
  setCurrentUser(user) {
    if (user.balance === undefined) user.balance = 0;
    this.currentUser = user;
    localStorage.setItem("user", JSON.stringify(user));
  }

  // خروج کاربر
  logout() {
    this.currentUser = null;
    localStorage.removeItem("user");
  }

  // بروزرسانی موجودی کاربر در حافظه
  updateLocalBalance(amount) {
    if (this.currentUser) {
      this.currentUser.balance += amount;
      this.setCurrentUser(this.currentUser); // ذخیره مجدد
    }
  }

  isAdmin() {
    return this.currentUser && this.currentUser.role === "admin";
  }

  isLoggedIn() {
    return this.currentUser !== null;
  }
}

/**
 * =========================================================
 * ماژول ۳: مدیریت رابط کاربری (UIManager)
 * =========================================================
 * این کلاس تمام تعاملات با DOM (صفحه وب) را مدیریت می‌کند.
 * هیچ منطق تجاری (Business Logic) نباید در اینجا باشد.
 */
class UIManager {
  constructor() {
    // کش کردن المان‌های مهم
    this.sections = document.querySelectorAll("section");
    this.navGuest = document.getElementById("nav-guest");
    this.navUser = document.getElementById("nav-user");
    this.navAdmin = document.getElementById("nav-admin");
    this.userWelcome = document.getElementById("user-welcome");
    this.userBalance = document.getElementById("user-balance");
    this.trainsGrid = document.getElementById("public-trains-grid");
    this.toastContainer = document.getElementById("toast-container");
  }

  // نمایش یک سکشن و مخفی کردن بقیه
  showSection(sectionId) {
    this.sections.forEach((sec) => sec.classList.remove("active-section"));
    this.sections.forEach((sec) => sec.classList.add("hidden"));

    // مخفی کردن باکس‌های Auth
    document
      .querySelectorAll(".auth-box")
      .forEach((box) => box.classList.add("hidden"));

    // منطق نمایش خاص
    if (sectionId === "login-section") {
      document.getElementById("auth-section").classList.remove("hidden");
      document.getElementById("auth-section").classList.add("active-section");
      document.getElementById("login-box").classList.remove("hidden");
    } else if (sectionId === "register-section") {
      document.getElementById("auth-section").classList.remove("hidden");
      document.getElementById("auth-section").classList.add("active-section");
      document.getElementById("register-box").classList.remove("hidden");
    } else {
      const target = document.getElementById(sectionId);
      if (target) {
        target.classList.remove("hidden");
        target.classList.add("active-section");
      }
    }
  }

  // بروزرسانی منوی بالا بر اساس وضعیت کاربر
  updateNav(user) {
    this.navGuest.classList.add("hidden");
    this.navUser.classList.add("hidden");
    this.navAdmin.classList.add("hidden");

    if (!user) {
      this.navGuest.classList.remove("hidden");
      this.navGuest.style.display = "flex"; // اطمینان از نمایش Flex
      this.userWelcome.textContent = "";
    } else {
      this.userWelcome.textContent = user.name;
      if (user.role === "admin") {
        this.navAdmin.classList.remove("hidden");
        this.navAdmin.style.display = "flex";
      } else {
        this.navUser.classList.remove("hidden");
        this.navUser.style.display = "flex";
        this.userBalance.innerText = parseInt(user.balance || 0).toLocaleString(
          "fa-IR",
        );
      }
    }
  }

  // نمایش اعلان (Toast)
  showToast(message, type = "info") {
    let icon = "ℹ️";
    if (type === "success") icon = "✅";
    if (type === "error") icon = "⛔";
    if (type === "warning") icon = "⚠️";

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;

    this.toastContainer.appendChild(toast);

    // حذف خودکار
    setTimeout(() => {
      toast.classList.add("hide");
      setTimeout(() => toast.remove(), 500);
    }, 3000);
  }

  // نمایش لیست قطارها در صفحه اصلی
  renderTrains(trains, onReserveClick) {
    this.trainsGrid.innerHTML = "";

    if (trains.length === 0) {
      this.trainsGrid.innerHTML =
        '<p style="text-align:center; width:100%; color:#666;">قطاری یافت نشد.</p>';
      return;
    }

    trains.forEach((t) => {
      const card = document.createElement("div");
      card.className = "train-card";

      const isFull = parseInt(t.capacity) <= 0;
      const btnText = isFull ? "تکمیل ظرفیت" : "رزرو بلیط";

      card.innerHTML = `
                <h3>${t.source} به ${t.destination}</h3>
                <div class="details">
                    <span>📅 ${t.date || "---"}</span>
                    <span>⏰ ${t.time}</span>
                    <span>💺 ظرفیت: ${t.capacity}</span>
                </div>
                <div class="price">💰 ${parseInt(t.price).toLocaleString("fa-IR")} تومان</div>
                <button class="reserve-btn" data-id="${t.id}" ${isFull ? "disabled" : ""}>${btnText}</button>
            `;

      // اتصال رویداد کلیک دکمه به تابع Callback
      const btn = card.querySelector(".reserve-btn");
      if (btn && !isFull) {
        btn.addEventListener("click", () => onReserveClick(t));
      }

      this.trainsGrid.appendChild(card);
    });
  }

  // نمایش مودال پرداخت
  renderPaymentModal(train, userBalance, onPayWallet, onPayBank) {
    const modal = document.getElementById("payment-modal");
    const amountEl = document.getElementById("pay-amount");
    const walletEl = document.getElementById("wallet-amount-display");
    const btnWallet = document.getElementById("btn-pay-wallet");
    const trainInfo = document.getElementById("pay-train-info");
    const closeBtn = document.getElementById("close-payment-modal");
    const bankForm = document.getElementById("form-bank-payment");

    const price = parseInt(train.price);

    amountEl.textContent = price.toLocaleString("fa-IR");
    walletEl.textContent = userBalance.toLocaleString("fa-IR");
    trainInfo.textContent = `${train.source} به ${train.destination} - ${train.date}`;

    // بررسی موجودی
    if (userBalance >= price) {
      btnWallet.disabled = false;
      btnWallet.innerHTML = "پرداخت با موجودی کیف پول";
      btnWallet.style.opacity = "1";
    } else {
      btnWallet.disabled = true;
      btnWallet.innerHTML = "موجودی کیف پول کافی نیست";
      btnWallet.style.opacity = "0.6";
    }

    modal.style.display = "flex";

    // حذف لیسنرهای قبلی برای جلوگیری از اجرای چندباره (Clone Node Hack)
    const newBtnWallet = btnWallet.cloneNode(true);
    btnWallet.parentNode.replaceChild(newBtnWallet, btnWallet);
    newBtnWallet.addEventListener("click", onPayWallet);

    const newCloseBtn = closeBtn.cloneNode(true);
    closeBtn.parentNode.replaceChild(newCloseBtn, closeBtn);
    newCloseBtn.addEventListener("click", () => (modal.style.display = "none"));

    // مدیریت فرم بانکی
    bankForm.onsubmit = (e) => {
      e.preventDefault();
      onPayBank(e);
    };
  }

  // رندر بلیط‌های کاربر
  renderUserBookings(bookings, onCancel) {
    const container = document.getElementById("user-tickets");
    container.innerHTML = "";

    if (bookings.length === 0) {
      container.innerHTML = "<p>هنوز بلیطی رزرو نکرده‌اید.</p>";
      return;
    }

    bookings.reverse().forEach((b) => {
      const div = document.createElement("div");
      div.className = "ticket-card"; // استایل این کلاس در CSS موجود است؟ فرض بر این است که هست یا شبیه train-card است
      div.style.background = "white";
      div.style.padding = "15px";
      div.style.marginBottom = "10px";
      div.style.borderRadius = "8px";
      div.style.borderRight = "4px solid #3498db";
      div.style.display = "flex";
      div.style.justifyContent = "space-between";
      div.style.alignItems = "center";

      // محاسبه وضعیت دکمه لغو در UI هم انجام می‌شود اما منطق اصلی در App است
      const showCancel = onCancel(b, true); // فقط چک کردن وضعیت

      let cancelBtnHtml = "";
      if (showCancel === "active") {
        cancelBtnHtml = `<button class="cancel-booking-btn" style="background:#e74c3c; margin-right:5px;">لغو بلیط</button>`;
      } else if (showCancel === "late") {
        cancelBtnHtml = `<span style="color:#d35400; font-size:0.85em;">(کمتر از ۶ ساعت)</span>`;
      } else {
        cancelBtnHtml = `<span style="color:gray; font-size:0.85em;">(انجام شده)</span>`;
      }

      div.innerHTML = `
                <div>
                    <strong>${b.source} به ${b.destination}</strong><br>
                    <small>📅 ${b.date} | ⏰ ${b.time} | 💰 ${parseInt(b.price).toLocaleString("fa-IR")}</small>
                </div>
                <div style="display:flex; flex-direction:column; gap:5px; align-items:flex-end;">
                    <button class="show-ticket-btn">نمایش</button>
                    ${cancelBtnHtml}
                </div>
            `;

      // اتصال رویدادها
      div
        .querySelector(".show-ticket-btn")
        .addEventListener("click", () => this.showTicketModal(b));
      const cBtn = div.querySelector(".cancel-booking-btn");
      if (cBtn) cBtn.addEventListener("click", () => onCancel(b, false));

      container.appendChild(div);
    });
  }

  showTicketModal(booking) {
    const modal = document.getElementById("ticket-modal");
    const content = document.getElementById("ticket-content");

    content.innerHTML = `
            <div class="ticket-row"><strong>مسافر:</strong> ${booking.userName}</div>
            <div class="ticket-row"><strong>مبدا:</strong> ${booking.source}</div>
            <div class="ticket-row"><strong>مقصد:</strong> ${booking.destination}</div>
            <div class="ticket-row"><strong>تاریخ حرکت:</strong> ${booking.date} - ${booking.time}</div>
            <div class="ticket-row" style="color:green; margin-top:10px;"><strong>وضعیت: پرداخت شده ✅</strong></div>
        `;

    modal.style.display = "flex";

    // بستن مودال
    const closeBtn = document.getElementById("close-ticket-modal");
    const newClose = closeBtn.cloneNode(true);
    closeBtn.parentNode.replaceChild(newClose, closeBtn);
    newClose.addEventListener("click", () => (modal.style.display = "none"));
  }

  // --- مودال تایید اختصاصی (Custom Confirm) ---
  async customConfirm(message) {
    return new Promise((resolve) => {
      const modal = document.getElementById("confirm-modal");
      const msgEl = document.getElementById("confirm-message");
      const btnYes = document.getElementById("btn-confirm-yes");
      const btnNo = document.getElementById("btn-confirm-no");

      msgEl.textContent = message;
      modal.style.display = "flex";

      // استفاده از AbortController برای پاک کردن ایونت‌ها پس از استفاده
      const controller = new AbortController();

      const cleanup = () => {
        modal.style.display = "none";
        controller.abort(); // حذف لیسنرها
      };

      btnYes.addEventListener(
        "click",
        () => {
          cleanup();
          resolve(true);
        },
        { signal: controller.signal },
      );
      btnNo.addEventListener(
        "click",
        () => {
          cleanup();
          resolve(false);
        },
        { signal: controller.signal },
      );
    });
  }
}

/**
 * =========================================================
 * ماژول ۴: کنترل‌کننده اصلی (MainApp)
 * =========================================================
 * این کلاس هسته مرکزی برنامه است که ماژول‌های دیگر را به هم متصل می‌کند.
 * رویدادهای کاربر (کلیک‌ها) در اینجا پردازش می‌شوند.
 */
class MainApp {
  constructor() {
    // نمونه‌سازی ماژول‌ها
    this.api = new APIService();
    this.auth = new AuthManager(this.api);
    this.ui = new UIManager();

    this.allTrainsCache = []; // کش محلی برای فیلترینگ سریع
    this.pendingTransaction = null; // نگهداری اطلاعات تراکنش موقت
  }

  init() {
    this.setupEventListeners();
    this.ui.updateNav(this.auth.currentUser);

    // مسیریابی اولیه
    if (this.auth.isAdmin()) {
      this.ui.showSection("admin-section");
      this.loadAdminPanel();
    } else {
      this.ui.showSection("home-section");
      this.loadAndFilterTrains();
    }
  }

  // تنظیم تمام ایونت لیسنرهای ثابت
  setupEventListeners() {
    // ۱. لینک‌های منو
    document.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const sectionId = link.getAttribute("data-section");
        this.handleNavigation(sectionId);
      });
    });

    // ۲. خروج
    const logoutUser = document.getElementById("btn-logout-user");
    const logoutAdmin = document.getElementById("btn-logout-admin");
    if (logoutUser)
      logoutUser.addEventListener("click", () => this.handleLogout());
    if (logoutAdmin)
      logoutAdmin.addEventListener("click", () => this.handleLogout());

    // ۳. ورود و ثبت‌نام
    document
      .getElementById("form-login")
      .addEventListener("submit", (e) => this.handleLoginSubmit(e));
    document
      .getElementById("form-register")
      .addEventListener("submit", (e) => this.handleRegisterSubmit(e));

    // ۴. جستجو و فیلتر
    document
      .getElementById("btn-search-main")
      .addEventListener("click", () => this.applyFilters());
    document.getElementById("filter-price").addEventListener("input", (e) => {
      this.ui.updatePriceLabel(e.target.value); // متد باید در UI باشد یا دستی آپدیت شود
      document.getElementById("price-value-display").innerText = parseInt(
        e.target.value,
      ).toLocaleString("fa-IR");
      this.applyFilters();
    });
    document
      .getElementById("filter-available")
      .addEventListener("change", () => this.applyFilters());
    document
      .getElementById("filter-time")
      .addEventListener("change", () => this.applyFilters());
    document
      .getElementById("sort-select")
      .addEventListener("change", () => this.applyFilters());
    document
      .getElementById("btn-reset-filters")
      .addEventListener("click", () => this.resetFilters());

    // ۵. ادمین
    document.querySelectorAll(".admin-tab-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => this.switchAdminTab(e));
    });
    document
      .getElementById("btn-add-train")
      .addEventListener("click", () => this.openTrainModal());
    document
      .getElementById("close-train-modal")
      .addEventListener(
        "click",
        () => (document.getElementById("train-modal").style.display = "none"),
      );
    document
      .getElementById("form-train-save")
      .addEventListener("submit", (e) => this.handleTrainSave(e));
  }

  handleNavigation(sectionId) {
    this.ui.showSection(sectionId);

    // بارگذاری داده‌های مربوط به سکشن
    if (sectionId === "dashboard-section" && this.auth.currentUser) {
      this.loadUserBookings();
    } else if (sectionId === "admin-section" && this.auth.isAdmin()) {
      this.loadAdminPanel();
    }
  }

  // --- منطق احراز هویت ---
  async handleLoginSubmit(e) {
    e.preventDefault();
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-pass").value;

    const result = await this.auth.login(email, password);
    if (result.success) {
      this.ui.showToast(`خوش آمدید، ${result.user.name}`, "success");
      this.ui.updateNav(result.user);

      if (result.user.role === "admin") {
        this.handleNavigation("admin-section");
      } else {
        this.handleNavigation("home-section");
      }
    } else {
      this.ui.showToast("اطلاعات ورود اشتباه است.", "error");
    }
  }

  async handleRegisterSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("reg-name").value;
    const email = document.getElementById("reg-email").value;
    const password = document.getElementById("reg-pass").value;

    const result = await this.auth.register(name, email, password);
    if (result.success) {
      this.ui.showToast("ثبت‌نام موفقیت‌آمیز بود.", "success");
      this.handleNavigation("login-section");
    } else {
      this.ui.showToast(result.message, "error");
    }
  }

  handleLogout() {
    this.auth.logout();
    this.ui.updateNav(null);
    this.handleNavigation("home-section");
    this.loadAndFilterTrains();
    this.ui.showToast("خروج انجام شد.", "info");
  }

  // --- منطق قطارها و جستجو ---
  async loadAndFilterTrains() {
    try {
      this.allTrainsCache = await this.api.getTrains();
      this.applyFilters();
    } catch (err) {
      console.error(err);
    }
  }

  applyFilters() {
    // خواندن مقادیر فیلتر از DOM
    const source = document.getElementById("search-source").value.trim();
    const dest = document.getElementById("search-dest").value.trim();
    const date = document.getElementById("search-date").value.trim();
    const maxPrice = parseInt(document.getElementById("filter-price").value);
    const onlyAvailable = document.getElementById("filter-available").checked;
    const timeFilter = document.getElementById("filter-time").value;
    const sortValue = document.getElementById("sort-select").value;

    let filtered = this.allTrainsCache.filter((t) => {
      // منطق فیلترها
      if (!this.isFutureTrain(t.date, t.time)) return false;
      if (source && !t.source.includes(source)) return false;
      if (dest && !t.destination.includes(dest)) return false;
      if (date && t.date !== date) return false;
      if (parseInt(t.price) > maxPrice) return false;
      if (onlyAvailable && parseInt(t.capacity) <= 0) return false;

      if (timeFilter !== "all") {
        const hour = parseInt(t.time.split(":")[0]);
        if (timeFilter === "morning" && (hour < 0 || hour >= 12)) return false;
        if (timeFilter === "evening" && (hour < 12 || hour > 24)) return false;
      }
      return true;
    });

    // منطق مرتب‌سازی
    filtered.sort((a, b) => {
      if (sortValue === "price-asc")
        return parseInt(a.price) - parseInt(b.price);
      if (sortValue === "price-desc")
        return parseInt(b.price) - parseInt(a.price);
      if (sortValue === "time-asc") return a.time.localeCompare(b.time);
      return 0;
    });

    // ارسال به UI برای نمایش
    this.ui.renderTrains(filtered, (train) => this.initiateBooking(train));
  }

  resetFilters() {
    document.getElementById("search-source").value = "";
    document.getElementById("search-dest").value = "";
    document.getElementById("search-date").value = "";
    document.getElementById("filter-price").value = "10000000";
    document.getElementById("price-value-display").innerText = "10,000,000";
    document.getElementById("filter-available").checked = false;
    document.getElementById("filter-time").value = "all";
    this.applyFilters();
  }

  // --- منطق رزرو بلیط ---
  initiateBooking(train) {
    if (!this.auth.isLoggedIn()) {
      this.ui.showToast("لطفا ابتدا وارد حساب کاربری خود شوید.", "warning");
      this.handleNavigation("login-section");
      return;
    }

    this.pendingTransaction = {
      train: train,
      user: this.auth.currentUser,
    };

    this.ui.renderPaymentModal(
      train,
      this.auth.currentUser.balance,
      () => this.processWalletPayment(),
      (e) => this.processBankPayment(e),
    );
  }

  async processWalletPayment() {
    const { train, user } = this.pendingTransaction;
    const price = parseInt(train.price);

    const confirmed = await this.ui.customConfirm(
      "آیا مبلغ از کیف پول کسر گردد؟",
    );
    if (!confirmed) return;

    // کسر موجودی
    const newBalance = (user.balance || 0) - price;
    await this.api.updateUserBalance(user.id, newBalance);

    // آپدیت وضعیت لوکال
    this.auth.currentUser.balance = newBalance;
    this.auth.setCurrentUser(this.auth.currentUser);
    this.ui.updateNav(this.auth.currentUser);

    await this.finalizeBooking();
  }

  async processBankPayment(e) {
    const btn = e.target.querySelector("button");
    const originalText = btn.textContent;
    btn.textContent = "در حال اتصال به بانک...";
    btn.disabled = true;

    setTimeout(async () => {
      btn.textContent = "پرداخت موفق!";
      this.ui.showToast("پرداخت بانکی موفق بود.", "success");

      setTimeout(async () => {
        document.getElementById("payment-modal").style.display = "none";
        await this.finalizeBooking();
        btn.textContent = originalText;
        btn.disabled = false;
      }, 1000);
    }, 1500);
  }

  async finalizeBooking() {
    const { train, user } = this.pendingTransaction;

    // ۱. ثبت رزرو در دیتابیس
    const newBooking = {
      userId: user.id,
      userName: user.name,
      trainId: train.id,
      source: train.source,
      destination: train.destination,
      time: train.time,
      price: train.price,
      date: train.date,
      status: "قطعی",
    };
    await this.api.createBooking(newBooking);

    // ۲. کاهش ظرفیت قطار
    const freshTrain = await this.api.getTrainById(train.id); // دریافت نسخه تازه برای جلوگیری از Race Condition
    const newCapacity = parseInt(freshTrain.capacity) - 1;
    await this.api.updateTrainCapacity(train.id, newCapacity);

    // ۳. بروزرسانی UI
    this.ui.showToast("رزرو بلیط با موفقیت انجام شد.", "success");
    document.getElementById("payment-modal").style.display = "none";
    this.pendingTransaction = null;
    this.loadAndFilterTrains(); // رفرش لیست قطارها
    this.ui.showTicketModal(newBooking);
  }

  // --- مدیریت بلیط‌های کاربر ---
  async loadUserBookings() {
    const bookings = await this.api.getBookingsByUserId(
      this.auth.currentUser.id,
    );

    // پاس دادن تابع هندلر لغو به UI
    this.ui.renderUserBookings(bookings, (booking, isCheckOnly) => {
      return this.handleBookingCancelCheck(booking, isCheckOnly);
    });
  }

  handleBookingCancelCheck(booking, isCheckOnly) {
    const hoursDiff = this.getHoursDifference(booking.date, booking.time);

    if (isCheckOnly) {
      if (hoursDiff > 6) return "active";
      if (hoursDiff > 0) return "late";
      return "done";
    }

    // اگر عملیات واقعی است
    this.processUserCancellation(booking, hoursDiff);
  }

  async processUserCancellation(booking, hoursDiff) {
    if (hoursDiff <= 6) {
      this.ui.showToast("لغو بلیط در کمتر از ۶ ساعت امکان‌پذیر نیست.", "error");
      return;
    }

    const confirmed = await this.ui.customConfirm(
      "آیا مطمئن هستید؟ مبلغ به کیف پول برمی‌گردد.",
    );
    if (!confirmed) return;

    // حذف رزرو
    await this.api.deleteBooking(booking.id);

    // بازگشت پول
    const refund = parseInt(booking.price);
    const newBalance = (this.auth.currentUser.balance || 0) + refund;
    await this.api.updateUserBalance(this.auth.currentUser.id, newBalance);
    this.auth.currentUser.balance = newBalance;
    this.auth.setCurrentUser(this.auth.currentUser);
    this.ui.updateNav(this.auth.currentUser);

    // افزایش ظرفیت قطار
    const train = await this.api.getTrainById(booking.trainId);
    await this.api.updateTrainCapacity(
      booking.trainId,
      parseInt(train.capacity) + 1,
    );

    this.ui.showToast("بلیط لغو و مبلغ مسترد شد.", "success");
    this.loadUserBookings();
  }

  // --- پنل ادمین ---
  async loadAdminPanel() {
    // بارگذاری پیش‌فرض تب اول
    this.loadAdminBookings();
  }

  switchAdminTab(e) {
    document
      .querySelectorAll(".admin-tab-btn")
      .forEach((btn) => btn.classList.remove("active"));
    document
      .querySelectorAll(".admin-content")
      .forEach((div) => div.classList.add("hidden"));

    const tab = e.target.getAttribute("data-tab");
    e.target.classList.add("active");

    if (tab === "bookings") {
      document.getElementById("tab-bookings").classList.remove("hidden");
      this.loadAdminBookings();
    } else {
      document.getElementById("tab-trains").classList.remove("hidden");
      this.loadAdminTrains();
    }
  }

  async loadAdminBookings() {
    const bookings = await this.api.getBookings();
    const tbody = document.querySelector("#admin-bookings-table tbody");
    tbody.innerHTML = "";

    bookings.reverse().forEach((b) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
                <td>${b.id}</td>
                <td>${b.userName}</td>
                <td>${b.source}-${b.destination}</td>
                <td>${b.date} ${b.time}</td>
                <td><button class="cancel-btn">لغو و استرداد</button></td>
            `;
      // اتصال دکمه حذف
      tr.querySelector(".cancel-btn").addEventListener("click", () =>
        this.adminCancelBooking(b),
      );
      tbody.appendChild(tr);
    });
  }

  async adminCancelBooking(booking) {
    const confirmed = await this.ui.customConfirm(
      "آیا این بلیط توسط ادمین لغو شود؟",
    );
    if (!confirmed) return;

    // حذف رزرو
    await this.api.deleteBooking(booking.id);

    // بازگشت پول به کاربر (نیاز به واکشی کاربر دارد)
    try {
      const user = await this.api.getUserById(booking.userId);
      const newBal = (parseInt(user.balance) || 0) + parseInt(booking.price);
      await this.api.updateUserBalance(booking.userId, newBal);
    } catch (e) {
      console.error("User likely deleted", e);
    }

    // اصلاح ظرفیت
    try {
      const train = await this.api.getTrainById(booking.trainId);
      await this.api.updateTrainCapacity(
        booking.trainId,
        parseInt(train.capacity) + 1,
      );
    } catch (e) {
      console.error("Train likely deleted", e);
    }

    this.ui.showToast("بلیط توسط ادمین لغو شد.", "success");
    this.loadAdminBookings();
  }

  async loadAdminTrains() {
    const trains = await this.api.getTrains();
    const tbody = document.querySelector("#admin-trains-table tbody");
    tbody.innerHTML = "";

    trains.forEach((t) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
                <td>${t.id}</td>
                <td>${t.source}-${t.destination}</td>
                <td>${t.date}</td>
                <td>${t.time}</td>
                <td>${t.capacity}</td>
                <td>${parseInt(t.price).toLocaleString("fa-IR")}</td>
                <td>
                    <button class="edit-btn">ویرایش</button>
                    <button class="cancel-btn">حذف</button>
                </td>
            `;

      tr.querySelector(".edit-btn").addEventListener("click", () =>
        this.openTrainModal(t.id),
      );
      tr.querySelector(".cancel-btn").addEventListener("click", () =>
        this.deleteTrain(t.id),
      );

      tbody.appendChild(tr);
    });
    this.allTrainsCache = trains; // بروزرسانی کش
  }

  openTrainModal(trainId = null) {
    const modal = document.getElementById("train-modal");
    const title = document.getElementById("train-modal-title");

    // ریست فرم
    document.getElementById("form-train-save").reset();
    document.getElementById("edit-train-id").value = "";

    if (trainId) {
      const train = this.allTrainsCache.find((t) => t.id == trainId);
      if (train) {
        title.textContent = "ویرایش قطار";
        document.getElementById("edit-train-id").value = train.id;
        document.getElementById("train-source").value = train.source;
        document.getElementById("train-dest").value = train.destination;
        document.getElementById("train-date").value = train.date;
        document.getElementById("train-time").value = train.time;
        document.getElementById("train-capacity").value = train.capacity;
        document.getElementById("train-price").value = train.price;
      }
    } else {
      title.textContent = "افزودن قطار جدید";
    }
    modal.style.display = "flex";
  }

  async handleTrainSave(e) {
    e.preventDefault();
    const id = document.getElementById("edit-train-id").value;
    const data = {
      source: document.getElementById("train-source").value,
      destination: document.getElementById("train-dest").value,
      date: document.getElementById("train-date").value,
      time: document.getElementById("train-time").value,
      capacity: parseInt(document.getElementById("train-capacity").value),
      price: document.getElementById("train-price").value,
    };

    if (!this.isFutureTrain(data.date, data.time)) {
      this.ui.showToast("تاریخ نمی‌تواند در گذشته باشد.", "warning");
      return;
    }

    await this.api.saveTrain(data, id || null);
    this.ui.showToast("عملیات با موفقیت انجام شد.", "success");
    document.getElementById("train-modal").style.display = "none";
    this.loadAdminTrains();
  }

  async deleteTrain(id) {
    const confirmed = await this.ui.customConfirm("حذف قطار؟");
    if (confirmed) {
      await this.api.deleteTrain(id);
      this.loadAdminTrains();
      this.ui.showToast("قطار حذف شد", "success");
    }
  }

  // --- ابزارهای کمکی تاریخ و زمان (Utils) ---
  getNowJalali() {
    const now = new Date();
    const options = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      calendar: "persian",
    };
    let dateStr = new Intl.DateTimeFormat("fa-IR", options).format(now);
    // تبدیل اعداد فارسی به انگلیسی
    dateStr = dateStr.replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
    const timeStr = now.toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    });
    return { date: dateStr, time: timeStr };
  }

  isFutureTrain(tDate, tTime) {
    if (!tDate || !tTime) return false;
    const now = this.getNowJalali();

    // مقایسه ساده رشته‌ای برای فرمت yyyy/mm/dd جواب می‌دهد، اما اینجا جدا می‌کنیم
    const [tY, tM, tD] = tDate.split("/").map(Number);
    const [nY, nM, nD] = now.date.split("/").map(Number);

    if (tY > nY) return true;
    if (tY < nY) return false;
    if (tM > nM) return true;
    if (tM < nM) return false;
    if (tD > nD) return true;
    if (tD < nD) return false;

    return tTime >= now.time;
  }

  getHoursDifference(tDate, tTime) {
    const now = this.getNowJalali();
    const [tY, tM, tD] = tDate.split("/").map(Number);
    const [nY, nM, nD] = now.date.split("/").map(Number);

    // اگر تاریخ قطار برای روزهای آینده است
    if (tY > nY || tM > nM || tD > nD) return 24;
    // اگر گذشته است
    if (tY < nY || tM < nM || tD < nD) return -1;

    // اگر امروز است، اختلاف ساعت را حساب کن
    const [nowH, nowMin] = now.time.split(":").map(Number);
    const [trainH, trainMin] = tTime.split(":").map(Number);

    const diffMinutes = trainH * 60 + trainMin - (nowH * 60 + nowMin);
    return diffMinutes / 60;
  }
}

// راه‌اندازی برنامه
document.addEventListener("DOMContentLoaded", () => {
  const app = new MainApp();
  app.init();
  window.app = app; // برای دیباگ در کنسول
});
