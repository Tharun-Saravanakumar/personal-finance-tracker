/* =========================
   NAVIGATION
========================= */
function checkAuth() {
  const user = localStorage.getItem("currentUser");
  if (!user) {
    alert("Please login first!");
    window.location.href = "pages/login.html";
    return false;
  }
  return true;
}

function checkAuthOnLoad() {
  const user = localStorage.getItem("currentUser");
  const userId = localStorage.getItem("userId");
  
  // Don't redirect if already on login or signup page
  const currentPath = window.location.pathname;
  if (currentPath.includes('login.html') || currentPath.includes('signup.html') || currentPath.includes('index.html')) {
    return;
  }
  
  // Only redirect if not logged in
  if (!user || !userId) {
    window.location.href = "login.html";
    return false;
  }
  
  // Sync profile photo from server on every page load
  syncProfilePhotoGlobally();
  
  return true;
}

function goToLogin() {
  window.location.href = "pages/login.html";
}
function goToDashboard() {
  if (checkAuth()) {
    // Check if we're already in pages folder
    if (window.location.pathname.includes('/pages/')) {
      window.location.href = "dashboard.html";
    } else {
      window.location.href = "pages/dashboard.html";
    }
  }
}
function goToAddExpense() {
  if (checkAuth()) {
    // Check if we're already in pages folder
    if (window.location.pathname.includes('/pages/')) {
      window.location.href = "add-expense.html";
    } else {
      window.location.href = "pages/add-expense.html";
    }
  }
}
function goToChart() {
  if (checkAuth()) {
    // Check if we're already in pages folder
    if (window.location.pathname.includes('/pages/')) {
      window.location.href = "dashboard.html";
    } else {
      window.location.href = "pages/dashboard.html";
    }
  }
}
function goToEditIncome() {
  if (checkAuth()) {
    // Check if we're already in pages folder
    if (window.location.pathname.includes('/pages/')) {
      window.location.href = "edit-income.html";
    } else {
      window.location.href = "pages/edit-income.html";
    }
  }
}
function logout() {
  localStorage.clear();
  alert("Logged out successfully!");
  window.location.href = "../index.html";
}

/* =========================
   SIGN UP
========================= */
async function signup(event) {
  event.preventDefault();
  
  const username = document.getElementById("username").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  const err = document.getElementById("error");

  if (!username || !email || !password || !confirmPassword) {
    if (err) err.innerText = "Please fill all fields";
    return false;
  }

  if (password !== confirmPassword) {
    if (err) err.innerText = "Passwords do not match";
    return false;
  }

  try {
    const result = await signupUser({ username, email, password });
    
    alert("Sign up successful! Please login.");
    window.location.href = "login.html";
  } catch (error) {
    console.error("Signup error:", error);
    if (err) err.innerText = error.message || "Cannot connect to server. Please make sure backend is running.";
    return false;
  }
}

/* =========================
   LOGIN
========================= */
async function login(event) {
  event.preventDefault();
  console.log("Login function called");
  
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;
  const err = document.getElementById("error");
  
  console.log("Username:", username, "Password:", password);

  if (!username || !password) {
    if (err) err.innerText = "Please enter username and password";
    return false;
  }

  try {
    console.log("Attempting login...");
    const result = await loginUser({ username, password });
    console.log("Login result:", result);
    const userData = result.data;
    
    // Store user info in localStorage
    localStorage.setItem("currentUser", userData.username);
    localStorage.setItem("userId", userData.id);
    localStorage.setItem("income", userData.income || 0);
    localStorage.setItem("savings", userData.savings || 0);
    
    // Fetch and store profile photo from server
    try {
      const userDetails = await getUserById(userData.id);
      if (userDetails.data.profilePhoto) {
        localStorage.setItem("profilePhoto", userDetails.data.profilePhoto);
        localStorage.setItem("profilePhotoTimestamp", new Date().getTime().toString());
      }
    } catch (error) {
      console.log('Could not load profile photo on login:', error);
    }

    if (!userData.income || userData.income === 0) {
      window.location.href = "set-income.html";
    } else {
      window.location.href = "dashboard.html";
    }
  } catch (error) {
    console.error("Login error:", error);
    if (err) err.innerText = error.message || "Cannot connect to server. Please make sure backend is running.";
    return false;
  }
}

/* =========================
   INCOME
========================= */
async function saveIncome() {
  const income = Number(document.getElementById("income").value);
  if (!income || income <= 0) {
    alert("Enter valid amount");
    return;
  }

  const userId = localStorage.getItem("userId");
  if (!userId) {
    alert("User not logged in");
    window.location.href = "login.html";
    return;
  }

  try {
    const result = await updateUserIncome(userId, income);
    // Update localStorage with latest income from server
    localStorage.setItem("income", result.data.income);
    alert("Income saved successfully!");
    window.location.href = "dashboard.html";
  } catch (error) {
    alert("Error saving income: " + error.message);
  }
}

async function updateIncome() {
  const income = Number(document.getElementById("income").value);
  if (!income || income <= 0) {
    alert("Enter valid amount");
    return;
  }

  const userId = localStorage.getItem("userId");
  if (!userId) {
    alert("User not logged in");
    window.location.href = "login.html";
    return;
  }

  try {
    const result = await updateUserIncome(userId, income);
    // Update localStorage with latest income from server
    localStorage.setItem("income", result.data.income);
    alert("Income updated successfully!");
    window.location.href = "dashboard.html";
  } catch (error) {
    alert("Error updating income: " + error.message);
  }
}

/* =========================
   SAVINGS MANAGEMENT
========================= */
async function manageSavings(action) {
  const amount = Number(prompt(`Enter amount to ${action}:`));
  
  if (!amount || amount <= 0) {
    alert("Please enter a valid amount");
    return;
  }

  const userId = localStorage.getItem("userId");
  if (!userId) {
    alert("User not logged in");
    return;
  }

  try {
    let result;
    if (action === 'add') {
      result = await addToSavings(userId, amount);
      alert(`₹${amount} added to savings!`);
    } else if (action === 'withdraw') {
      result = await withdrawFromSavings(userId, amount);
      alert(`₹${amount} withdrawn from savings!`);
    }
    
    // Update localStorage and refresh display
    localStorage.setItem("savings", result.data.savings);
    window.location.reload();
  } catch (error) {
    alert("Error: " + error.message);
  }
}

async function setSavings() {
  const amount = Number(prompt("Set total savings amount:"));
  
  if (amount === null || amount < 0) {
    alert("Please enter a valid amount");
    return;
  }

  const userId = localStorage.getItem("userId");
  if (!userId) {
    alert("User not logged in");
    return;
  }

  try {
    const result = await updateUserSavings(userId, amount);
    localStorage.setItem("savings", result.data.savings);
    alert(`Savings updated to ₹${amount}!`);
    window.location.reload();
  } catch (error) {
    alert("Error: " + error.message);
  }
}

/* =========================
   LOAD EXPENSE FOR EDIT
========================= */
function setTodayDate() {
  const dateInput = document.getElementById("expenseDate");
  if (dateInput && !dateInput.value) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
  }
}

async function loadExpenseForEdit() {
  const editId = localStorage.getItem("editExpenseId");
  if (!editId) return;

  try {
    const result = await getExpenseById(editId);
    const expense = result.data;
    
    if (expense) {
      document.getElementById("title").value = expense.title;
      document.getElementById("amount").value = expense.amount;
      document.getElementById("category").value = expense.category;
      
      // Set the date field if it exists
      const dateInput = document.getElementById("expenseDate");
      if (dateInput && expense.date) {
        const expenseDate = new Date(expense.date).toISOString().split('T')[0];
        dateInput.value = expenseDate;
      }
      
      // Set payment method if it exists
      const paymentMethodSelect = document.getElementById("paymentMethod");
      if (paymentMethodSelect && expense.paymentMethod) {
        paymentMethodSelect.value = expense.paymentMethod;
      }
      
      const pageTitle = document.getElementById("pageTitle");
      if (pageTitle) {
        pageTitle.innerText = "Edit Expense";
      }
    }
  } catch (error) {
    console.error('Error loading expense:', error);
    alert('Error loading expense data');
  }
}

/* =========================
   ADD / UPDATE EXPENSE
========================= */
async function addExpense() {
  const title = document.getElementById("title").value.trim();
  const amount = Number(document.getElementById("amount").value);
  let category = document.getElementById("category").value.trim();
  const paymentMethod = document.getElementById("paymentMethod")?.value || "Cash";
  const msg = document.getElementById("msg");

  if (!title || !amount || !category) {
    msg.innerText = "Please fill all fields";
    msg.style.color = "red";
    return;
  }

  // Convert category to proper case (first letter capital)
  category = category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();

  // Get the date from the input field
  const dateInput = document.getElementById("expenseDate");
  const expenseDate = dateInput && dateInput.value ? new Date(dateInput.value) : new Date();

  const editId = localStorage.getItem("editExpenseId");
  const expenseData = {
    title,
    amount,
    category,
    paymentMethod,
    date: expenseDate,
    type: 'expense',
    userId: localStorage.getItem("userId")
  };

  try {
    if (editId) {
      await updateExpense(editId, expenseData);
      localStorage.removeItem("editExpenseId");
      msg.innerText = "Expense updated successfully ✅";
      msg.style.color = "green";
      
      // Redirect to dashboard after 1 second
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 1000);
    } else {
      await createExpense(expenseData);
      msg.innerText = "Expense saved successfully ✅";
      msg.style.color = "green";
      
      document.getElementById("title").value = "";
      document.getElementById("amount").value = "";
      document.getElementById("category").value = "";

      // Clear success message after 2 seconds
      setTimeout(() => {
        msg.innerText = "";
      }, 2000);
    }
  } catch (error) {
    msg.innerText = "Error: " + error.message;
    msg.style.color = "red";
  }
}

/* =========================
   DASHBOARD LOAD
========================= */
function loadDashboardUsername() {
  const username = localStorage.getItem("currentUser") || "User";
  const usernameElement = document.getElementById("dashboardUsername");
  if (usernameElement) {
    usernameElement.textContent = username;
  }
}

async function loadDashboard() {
  const userId = localStorage.getItem("userId");
  
  // Fetch latest user data from server (including profile photo)
  if (userId) {
    try {
      const userResult = await getUserById(userId);
      const userIncome = userResult.data.income || 0;
      const userSavings = userResult.data.savings || 0;
      localStorage.setItem("income", userIncome);
      localStorage.setItem("savings", userSavings);
      
      // Sync profile photo from server
      if (userResult.data.profilePhoto) {
        localStorage.setItem("profilePhoto", userResult.data.profilePhoto);
        localStorage.setItem("profilePhotoTimestamp", new Date().getTime().toString());
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  }
  
  const income = Number(localStorage.getItem("income")) || 0;
  const savings = Number(localStorage.getItem("savings")) || 0;
  const currentMonth = new Date().toISOString().slice(0, 7);
  
  // Calculate previous month
  const currentDate = new Date();
  const prevDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  const previousMonth = prevDate.toISOString().slice(0, 7);

  /* Welcome message */
  const user = localStorage.getItem("currentUser");
  const usernameEl = document.getElementById("dashboardUsername");
  if (usernameEl && user) {
    usernameEl.innerText = user;
  }
  const welcomeEl = document.querySelector(".dash-header h2");
  if (welcomeEl && user) {
    welcomeEl.innerHTML = "👋 Welcome, <span id='dashboardUsername'>" + user + "</span>!";
  }
  
  // Also update in menu if exists
  const welcomeMsgEl = document.getElementById("welcomeMsg");
  if (welcomeMsgEl && user) {
    welcomeMsgEl.innerText = "👋 Welcome, " + user + "!";
  }

  try {
    // Fetch expenses from backend
    const result = await getAllExpenses();
    const expenses = result.data || [];

    let totalExpense = 0;
    let monthTotal = 0;
    let prevMonthTotal = 0;

    expenses.forEach(exp => {
      const expMonth = exp.date ? exp.date.slice(0, 7) : '';
      totalExpense += Number(exp.amount) || 0;
      if (expMonth === currentMonth) {
        monthTotal += Number(exp.amount) || 0;
      }
      if (expMonth === previousMonth) {
        prevMonthTotal += Number(exp.amount) || 0;
      }
    });

    // Dashboard only shows card data, not tables or charts
    document.getElementById("income").innerText = "₹" + income;
    document.getElementById("expense").innerText = "₹" + totalExpense;
    document.getElementById("balance").innerText = "₹" + (income - totalExpense);
    
    const savingsEl = document.getElementById("savings");
    if (savingsEl) {
      savingsEl.innerText = "₹" + savings;
    }
  } catch (error) {
    console.error('Error loading dashboard:', error);
    alert('Error loading expenses from server');
  }
}

/* =========================
   AUTO-DETECTION BANNER
========================= */
function checkAutoDetectionSetup() {
  // Check if sms-auto-detection.js is loaded
  if (typeof needsAutoDetectionSetup === 'undefined') {
    return; // Auto-detection not available
  }
  
  // Check if user dismissed banner recently
  const dismissed = localStorage.getItem('autoDetectionBannerDismissed');
  const dismissedTime = localStorage.getItem('autoDetectionBannerDismissedTime');
  
  if (dismissed === 'true' && dismissedTime) {
    const daysSinceDismissed = (Date.now() - parseInt(dismissedTime)) / (1000 * 60 * 60 * 24);
    if (daysSinceDismissed < 7) {
      return; // Don't show again for 7 days
    }
  }
  
  // Show banner if setup is needed
  if (needsAutoDetectionSetup()) {
    const banner = document.getElementById('autoDetectionBanner');
    if (banner) {
      setTimeout(() => {
        banner.style.display = 'block';
        banner.style.animation = 'slideInDown 0.5s ease';
      }, 2000); // Show after 2 seconds
    }
  }
}

function setupAutoDetection() {
  // Hide banner
  const banner = document.getElementById('autoDetectionBanner');
  if (banner) {
    banner.style.display = 'none';
  }
  
  // Show consent dialog
  if (typeof showAutoDetectionConsent !== 'undefined') {
    showAutoDetectionConsent();
  } else {
    // Redirect to auto-transactions page
    window.location.href = 'auto-transactions.html';
  }
}

function dismissAutoDetectionBanner() {
  const banner = document.getElementById('autoDetectionBanner');
  if (banner) {
    banner.style.animation = 'slideOutUp 0.3s ease';
    setTimeout(() => {
      banner.style.display = 'none';
    }, 300);
  }
  
  // Remember dismissal
  localStorage.setItem('autoDetectionBannerDismissed', 'true');
  localStorage.setItem('autoDetectionBannerDismissedTime', Date.now().toString());
}

/* =========================
   EDIT & DELETE
========================= */
function editExpense(id) {
  localStorage.setItem("editExpenseId", id);
  window.location.href = "add-expense.html";
}

async function deleteExpense(id) {
  if (!confirm("Are you sure you want to delete this expense?")) return;

  try {
    await deleteExpenseAPI(id);
    alert('Expense deleted successfully!');
    // Reload the page to show updated data
    window.location.reload();
  } catch (error) {
    console.error('Error deleting expense:', error);
    alert('Error deleting expense');
  }
}

/* =========================
   TABLE RENDER
========================= */
function renderExpenseTable(expenses) {
  const tableBody = document.getElementById("expenseTable");
  if (!tableBody) return;

  tableBody.innerHTML = "";
  expenses.forEach((exp) => {
    const row = document.createElement("tr");
    const displayDate = exp.date ? new Date(exp.date).toISOString().slice(0, 10) : 'N/A';
    const paymentIcon = exp.paymentMethod === 'Cash' ? '💵' : exp.paymentMethod === 'Card' ? '💳' : '🏦';
    const paymentMethod = exp.paymentMethod || 'Cash';
    
    row.innerHTML = `
      <td>${exp.title}</td>
      <td>${exp.category}</td>
      <td>₹${exp.amount}</td>
      <td>${paymentIcon} ${paymentMethod}</td>
      <td>${displayDate}</td>
      <td>
        <button onclick="editExpense('${exp._id}')">Edit</button>
        <button onclick="deleteExpense('${exp._id}')">Delete</button>
      </td>
    `;
    tableBody.appendChild(row);
  });
}

/* =========================
   MONTH FILTER
========================= */
function populateMonthDropdown(expenses) {
  const monthSelect = document.getElementById("monthSelect");
  if (!monthSelect) return;

  const months = new Set();
  expenses.forEach(exp => {
    if (exp.date) {
      const month = exp.date.slice(0, 7);
      months.add(month);
    }
  });

  const monthNames = ["January", "February", "March", "April", "May", "June",
                      "July", "August", "September", "October", "November", "December"];

  monthSelect.innerHTML = '<option value="">-- Select Month --</option>';
  [...months].sort().reverse().forEach(m => {
    const [year, monthNum] = m.split("-");
    const monthName = monthNames[parseInt(monthNum) - 1];
    const opt = document.createElement("option");
    opt.value = m;
    opt.text = `${monthName} ${year}`;
    monthSelect.appendChild(opt);
  });
}

async function filterByMonth() {
  const selectedMonth = document.getElementById("monthSelect").value;
  try {
    const result = await getAllExpenses();
    const expenses = result.data || [];
    const filtered = selectedMonth
      ? expenses.filter(exp => exp.date && exp.date.slice(0, 7) === selectedMonth)
      : expenses;
    renderExpenseTable(filtered);
  } catch (error) {
    console.error('Error filtering expenses:', error);
  }
}

/* =========================
   SEARCH
========================= */
async function searchExpenses() {
  const q = document.getElementById("searchInput").value.toLowerCase();
  try {
    const result = await getAllExpenses();
    const expenses = result.data || [];
    const filtered = expenses.filter(exp =>
      exp.title.toLowerCase().includes(q) ||
      exp.category.toLowerCase().includes(q) ||
      exp.amount.toString().includes(q)
    );
    renderExpenseTable(filtered);
  } catch (error) {
    console.error('Error searching expenses:', error);
  }
}

/* =========================
   BAR CHART
========================= */
function drawBarChart(expenses) {
  const canvas = document.getElementById("barChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const totals = {};
  expenses.forEach(exp => {
    totals[exp.category] =
      (totals[exp.category] || 0) + Number(exp.amount);
  });

  const categories = Object.keys(totals);
  const values = Object.values(totals);
  if (values.length === 0) return;

  // Check if dark mode is active
  const isDark = document.documentElement.classList.contains('dark');
  
  const maxValue = Math.max(...values);
  // Clean, muted color palette - professional tones
  const colors = ["#5F6E84", "#387CEA", "#5B9DEE", "#8D9BAF", "#6B6B74", "#5E61E5"];
  
  const barWidth = 70;
  const spacing = 50;
  const chartHeight = 280;
  const chartBottom = 340;
  const chartLeft = 70;

  // Draw subtle horizontal grid lines
  ctx.strokeStyle = isDark ? "#374151" : "#F1F5F9";
  ctx.lineWidth = 1;
  const gridSteps = 5;
  for (let i = 0; i <= gridSteps; i++) {
    const y = chartBottom - (chartHeight / gridSteps) * i;
    ctx.beginPath();
    ctx.moveTo(chartLeft, y);
    ctx.lineTo(chartLeft + (barWidth + spacing) * categories.length + spacing, y);
    ctx.stroke();
  }

  // Draw Y-axis
  ctx.strokeStyle = isDark ? "#4B5563" : "#E2E8F0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(chartLeft, 50);
  ctx.lineTo(chartLeft, chartBottom);
  ctx.stroke();

  // Draw X-axis
  ctx.beginPath();
  ctx.moveTo(chartLeft, chartBottom);
  ctx.lineTo(chartLeft + (barWidth + spacing) * categories.length + spacing, chartBottom);
  ctx.stroke();

  // Draw bars with subtle shadows
  categories.forEach((cat, i) => {
    const barHeight = (values[i] / maxValue) * chartHeight;
    const x = chartLeft + i * (barWidth + spacing) + spacing;
    const y = chartBottom - barHeight;

    // Add subtle shadow
    ctx.shadowColor = isDark ? "rgba(0, 0, 0, 0.3)" : "rgba(0, 0, 0, 0.08)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;

    // Draw bar with rounded top
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barHeight, [6, 6, 0, 0]);
    ctx.fill();

    // Reset shadow
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // Draw value on top of bar
    ctx.fillStyle = isDark ? "#E5E7EB" : "#1E293B";
    ctx.font = "500 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("₹" + values[i], x + barWidth / 2, y - 10);

    // Draw category label
    ctx.save();
    ctx.translate(x + barWidth / 2, chartBottom + 15);
    ctx.fillStyle = isDark ? "#9CA3AF" : "#64748B";
    ctx.font = "400 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(cat, 0, 0);
    ctx.restore();
  });
}

/* =========================
   HIDE / SHOW CHART
========================= */
function toggleChart() {
  const chart = document.getElementById("chartContainer");
  const btn = document.getElementById("toggleChartBtn");
  if (!chart || !btn) return;

  if (chart.style.display === "none") {
    chart.style.display = "block";
    btn.innerText = "🔽 Hide Chart";
  } else {
    chart.style.display = "none";
    btn.innerText = "🔼 Show Chart";
  }
}

/* =========================
   DARK MODE
========================= */
function toggleTheme() {
  document.documentElement.classList.toggle("dark");
  localStorage.setItem(
    "theme",
    document.documentElement.classList.contains("dark") ? "dark" : "light"
  );
  updateThemeToggle();
}

function toggleThemeFromMenu() {
  toggleTheme();
}

function updateThemeToggle() {
  const isDark = document.documentElement.classList.contains("dark");
  const toggleSwitch = document.getElementById("toggleSwitch");
  const themeIcon = document.getElementById("themeIcon");
  const themeText = document.getElementById("themeText");
  
  if (toggleSwitch) {
    if (isDark) {
      toggleSwitch.classList.add("active");
      if (themeIcon) themeIcon.textContent = "☀️";
      if (themeText) themeText.textContent = "Light Mode";
    } else {
      toggleSwitch.classList.remove("active");
      if (themeIcon) themeIcon.textContent = "🌙";
      if (themeText) themeText.textContent = "Dark Mode";
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  if (localStorage.getItem("theme") === "dark") {
    document.documentElement.classList.add("dark");
  }
  updateThemeToggle();
});

/* =========================
   GLOBAL PROFILE PHOTO SYNC
========================= */
async function syncProfilePhotoGlobally() {
  const userId = localStorage.getItem('userId');
  if (!userId) return;
  
  try {
    const result = await getUserById(userId);
    const userData = result.data;
    
    if (userData.profilePhoto) {
      const timestamp = new Date().getTime();
      localStorage.setItem('profilePhoto', userData.profilePhoto);
      localStorage.setItem('profilePhotoTimestamp', timestamp.toString());
      
      // Update all profile photo elements on current page
      updateAllProfilePhotoElements(userData.profilePhoto, timestamp);
    }
  } catch (error) {
    console.log('Profile photo sync failed:', error);
  }
}

function updateAllProfilePhotoElements(photoData, timestamp) {
  // Update profile page photo
  const profilePhoto = document.getElementById('profilePhoto');
  if (profilePhoto && photoData) {
    const img = new Image();
    img.onload = function() {
      profilePhoto.innerHTML = `<img src="${photoData}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
    };
    img.onerror = function() {
      profilePhoto.innerHTML = '👤';
    };
    img.src = photoData;
  }
  
  // Update menu profile photo
  const menuProfilePhoto = document.getElementById('menuProfilePhoto');
  if (menuProfilePhoto) {
    if (photoData) {
      const img = new Image();
      img.onload = function() {
        menuProfilePhoto.innerHTML = `<img src="${photoData}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
      };
      img.onerror = function() {
        menuProfilePhoto.innerHTML = '👤';
      };
      img.src = photoData;
    } else {
      menuProfilePhoto.innerHTML = '👤';
    }
  }
}

/* =========================
   SIDE MENU FUNCTIONS
========================= */
function toggleMenu() {
  const menu = document.getElementById("sideMenu");
  const overlay = document.getElementById("menuOverlay");
  
  if (menu && overlay) {
    menu.classList.toggle("active");
    overlay.classList.toggle("active");
  }
}

function showProfile() {
  toggleMenu();
  // Navigate to profile page
  if (window.location.pathname.includes('/pages/')) {
    window.location.href = "profile.html";
  } else {
    window.location.href = "pages/profile.html";
  }
}

async function loadProfile() {
  const username = localStorage.getItem("currentUser");
  const userId = localStorage.getItem("userId");
  const income = localStorage.getItem("income") || 0;
  const savings = localStorage.getItem("savings") || 0;
  
  const photoEl = document.getElementById("profilePhoto");
  
  // Set basic details first
  if (document.getElementById("username")) {
    document.getElementById("username").textContent = username || "N/A";
  }
  if (document.getElementById("userId")) {
    document.getElementById("userId").textContent = userId || "N/A";
  }
  if (document.getElementById("income")) {
    document.getElementById("income").textContent = "₹" + income;
  }
  if (document.getElementById("savings")) {
    document.getElementById("savings").textContent = "₹" + savings;
  }
  
  // Fetch user details from server (including profile photo)
  if (userId) {
    try {
      const result = await getUserById(userId);
      const userData = result.data;
      
      // Update email
      if (document.getElementById("email")) {
        document.getElementById("email").textContent = userData.email || "N/A";
      }
      
      // Update member since date
      if (document.getElementById("memberSince") && userData.createdAt) {
        const date = new Date(userData.createdAt);
        document.getElementById("memberSince").textContent = date.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
      }
      
      // Load profile photo from server (permanent storage)
      if (userData.profilePhoto && photoEl) {
        const timestamp = new Date().getTime();
        const img = new Image();
        img.onload = function() {
          photoEl.innerHTML = `<img src="${userData.profilePhoto}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
          // Also update localStorage for offline access
          localStorage.setItem("profilePhoto", userData.profilePhoto);
          localStorage.setItem("profilePhotoTimestamp", timestamp.toString());
        };
        img.onerror = function() {
          // If server photo fails, try localStorage
          loadPhotoFromLocalStorage(photoEl);
        };
        img.src = userData.profilePhoto + '?t=' + timestamp;
      } else if (photoEl) {
        // If no server photo, try localStorage
        loadPhotoFromLocalStorage(photoEl);
      }
      
    } catch (error) {
      console.error('Error loading profile:', error);
      // If server fails, load from localStorage
      if (photoEl) {
        loadPhotoFromLocalStorage(photoEl);
      }
    }
  } else if (photoEl) {
    // No userId, load from localStorage
    loadPhotoFromLocalStorage(photoEl);
  }
}

// Helper function to load photo from localStorage
function loadPhotoFromLocalStorage(photoEl) {
  const savedPhoto = localStorage.getItem("profilePhoto");
  const timestamp = localStorage.getItem("profilePhotoTimestamp") || new Date().getTime();
  
  if (savedPhoto) {
    const img = new Image();
    img.onload = function() {
      photoEl.innerHTML = `<img src="${savedPhoto}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
    };
    img.onerror = function() {
      photoEl.innerHTML = '👤';
    };
    img.src = savedPhoto;
  } else {
    photoEl.innerHTML = '👤';
  }
}

function uploadPhoto(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  console.log('File selected:', file.name, 'Type:', file.type, 'Size:', file.size);
  
  // Validate file type - check both MIME type and file extension
  const fileName = file.name.toLowerCase();
  const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
  const validMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', ''];
  
  const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));
  const hasValidMimeType = validMimeTypes.includes(file.type);
  
  if (!hasValidExtension && !hasValidMimeType) {
    alert('❌ Please select a valid image file (JPG, PNG, GIF, WebP, or BMP)');
    event.target.value = ''; // Reset file input
    return;
  }
  
  // Validate file size (max 5MB)
  const maxSize = 5 * 1024 * 1024; // 5MB in bytes
  if (file.size > maxSize) {
    alert('❌ Image size must be less than 5MB. Please choose a smaller image.');
    event.target.value = ''; // Reset file input
    return;
  }
  
  // Show loading state
  const photoEl = document.getElementById("profilePhoto");
  if (photoEl) {
    photoEl.style.opacity = '0.5';
    photoEl.innerHTML = '<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 24px;">⏳</div>';
  }
  
  const reader = new FileReader();
  reader.onload = async function(e) {
    const photoData = e.target.result;
    const userId = localStorage.getItem('userId');
    
    console.log('📸 Starting photo upload...');
    console.log('📦 Photo size:', (photoData.length / 1024).toFixed(2), 'KB');
    console.log('👤 User ID:', userId);
    
    let serverSaveSuccess = false;
    let serverErrorMessage = '';
    
    try {
      // Save to backend server permanently
      if (userId) {
        console.log('🚀 Calling updateProfilePhoto API...');
        const result = await updateProfilePhoto(userId, photoData);
        console.log('📥 Server response:', result);
        
        if (result && result.success) {
          console.log('✅ Photo saved to server successfully!');
          serverSaveSuccess = true;
        } else {
          console.error('❌ Server returned success=false:', result);
          serverErrorMessage = result?.error || 'Unknown error';
        }
      } else {
        console.error('❌ No userId found in localStorage');
        serverErrorMessage = 'User not logged in';
      }
      
      // Save to localStorage as backup
      const timestamp = new Date().getTime();
      localStorage.setItem("profilePhoto", photoData);
      localStorage.setItem("profilePhotoTimestamp", timestamp.toString());
      console.log('💾 Photo saved to localStorage');
      
      // Update UI
      if (photoEl) {
        const img = new Image();
        img.onload = function() {
          photoEl.innerHTML = `<img src="${photoData}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
          photoEl.style.opacity = '1';
          
          // Sync to all profile photo elements globally
          updateAllProfilePhotoElements(photoData, timestamp);
          
          // Show appropriate message based on server save result
          if (serverSaveSuccess) {
            showNotification('✅ Profile photo saved permanently to server!', 'success');
          } else {
            showNotification(`⚠️ Photo saved locally only. Server error: ${serverErrorMessage}`, 'warning');
          }
        };
        img.onerror = function() {
          photoEl.innerHTML = '👤';
          photoEl.style.opacity = '1';
          showNotification('❌ Failed to load the image. Please try again.', 'error');
        };
        img.src = photoData;
      }
    } catch (error) {
      console.error('❌ Error saving photo:', error);
      console.error('Error details:', error.message, error.stack);
      
      // Even if server save fails, still update UI with localStorage
      if (photoEl) {
        const timestamp = new Date().getTime();
        localStorage.setItem("profilePhoto", photoData);
        localStorage.setItem("profilePhotoTimestamp", timestamp.toString());
        
        const img = new Image();
        img.onload = function() {
          photoEl.innerHTML = `<img src="${photoData}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
          photoEl.style.opacity = '1';
          updateAllProfilePhotoElements(photoData, timestamp);
          showNotification(`⚠️ Photo saved locally. Server error: ${error.message}`, 'warning');
        };
        img.src = photoData;
      }
    }
    
    // Reset file input to allow re-uploading the same file
    event.target.value = '';
  };
  
  reader.onerror = function() {
    if (photoEl) {
      photoEl.innerHTML = '👤';
      photoEl.style.opacity = '1';
    }
    showNotification('❌ Failed to read the image file. Please try again.', 'error');
    event.target.value = '';
  };
  
  reader.readAsDataURL(file);
}

// Helper function to show notifications
function showNotification(message, type = 'info') {
  // Check if notification already exists
  let notification = document.getElementById('photoNotification');
  if (!notification) {
    notification = document.createElement('div');
    notification.id = 'photoNotification';
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 20px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      transition: all 0.3s ease;
      animation: slideIn 0.3s ease;
    `;
    document.body.appendChild(notification);
    
    // Add slideIn animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
  }
  
  // Set color based on type
  if (type === 'success') {
    notification.style.background = '#10B981';
    notification.style.color = 'white';
  } else if (type === 'error') {
    notification.style.background = '#EF4444';
    notification.style.color = 'white';
  } else {
    notification.style.background = '#3B82F6';
    notification.style.color = 'white';
  }
  
  notification.textContent = message;
  notification.style.display = 'block';
  
  // Auto-hide after 3 seconds
  setTimeout(() => {
    notification.style.opacity = '0';
    notification.style.transform = 'translateX(400px)';
    setTimeout(() => {
      notification.style.display = 'none';
      notification.style.opacity = '1';
      notification.style.transform = 'translateX(0)';
    }, 300);
  }, 3000);
}

function showSettings() {
  toggleMenu();
  // Navigate to settings page
  if (window.location.pathname.includes('/pages/')) {
    window.location.href = "settings.html";
  } else {
    window.location.href = "pages/settings.html";
  }
}

function showSupport() {
  toggleMenu();
  // Navigate to support page
  if (window.location.pathname.includes('/pages/')) {
    window.location.href = "support.html";
  } else {
    window.location.href = "pages/support.html";
  }
}

function showAbout() {
  toggleMenu();
  // Navigate to about page
  if (window.location.pathname.includes('/pages/')) {
    window.location.href = "about.html";
  } else {
    window.location.href = "pages/about.html";
  }
}

/* =========================
   PDF DOWNLOAD
========================= */
async function downloadExpensePDF() {
  const selectedMonth = document.getElementById("monthSelect").value;
  const username = localStorage.getItem("currentUser") || "User";
  
  try {
    // Get all expenses
    const result = await getAllExpenses();
    let expenses = result.data || [];
    
    // Filter by selected month if any
    let reportTitle = "All Expenses Report";
    if (selectedMonth) {
      expenses = expenses.filter(exp => exp.date && exp.date.startsWith(selectedMonth));
      const [year, month] = selectedMonth.split("-");
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      reportTitle = `Expenses Report - ${monthNames[parseInt(month) - 1]} ${year}`;
    }
    
    if (expenses.length === 0) {
      alert("No expenses found for the selected period!");
      return;
    }
    
    // Initialize jsPDF
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Add title
    doc.setFontSize(22);
    doc.setTextColor(102, 126, 234);
    doc.setFont(undefined, 'bold');
    doc.text("SpendWise", 105, 18, { align: "center" });
    
    doc.setFontSize(15);
    doc.setTextColor(50, 50, 50);
    doc.setFont(undefined, 'normal');
    doc.text(reportTitle, 105, 28, { align: "center" });
    
    // Add subtle line
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.5);
    doc.line(20, 32, 190, 32);
    
    // Add user info
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated for: ${username}`, 20, 40);
    const now = new Date();
    const dateTimeStr = now.toLocaleDateString('en-IN') + ' ' + now.toLocaleTimeString('en-IN');
    doc.text(`Date: ${dateTimeStr}`, 155, 40);
    
    // Calculate totals by category
    const categoryTotals = {};
    let grandTotal = 0;
    
    expenses.forEach(exp => {
      const cat = exp.category || "Other";
      categoryTotals[cat] = (categoryTotals[cat] || 0) + exp.amount;
      grandTotal += exp.amount;
    });
    
    // Add summary section
    doc.setFontSize(14);
    doc.setTextColor(102, 126, 234);
    doc.setFont(undefined, 'bold');
    doc.text("Summary", 20, 50);
    
    doc.setFontSize(11);
    doc.setTextColor(60, 60, 60);
    doc.setFont(undefined, 'normal');
    doc.text("Total Expenses: " + grandTotal.toFixed(2), 20, 58);
    doc.text("Number of Transactions: " + expenses.length.toString(), 20, 64);
    
    // Add category breakdown
    let yPos = 75;
    doc.setFontSize(14);
    doc.setTextColor(102, 126, 234);
    doc.setFont(undefined, 'bold');
    doc.text("Category Breakdown", 20, yPos);
    yPos += 8;
    
    doc.setFontSize(11);
    doc.setTextColor(60, 60, 60);
    doc.setFont(undefined, 'normal');
    Object.entries(categoryTotals).forEach(([cat, amount]) => {
      const percentage = ((amount / grandTotal) * 100).toFixed(1);
      doc.text(cat + ": " + amount.toFixed(2) + " (" + percentage + "%)", 20, yPos);
      yPos += 6;
    });
    
    // Add expenses table
    const tableData = expenses.map(exp => [
      new Date(exp.date).toLocaleDateString('en-IN'),
      exp.title,
      exp.category,
      exp.paymentMethod || 'Cash',
      Number(exp.amount).toFixed(2)
    ]);
    
    doc.autoTable({
      startY: yPos + 5,
      head: [['Date', 'Title', 'Category', 'Payment', 'Amount']],
      body: tableData,
      theme: 'striped',
      headStyles: {
        fillColor: [102, 126, 234],
        fontSize: 10,
        fontStyle: 'bold',
        textColor: [255, 255, 255],
        halign: 'left'
      },
      styles: {
        fontSize: 9,
        cellPadding: 4,
        textColor: [60, 60, 60]
      },
      alternateRowStyles: {
        fillColor: [250, 250, 250]
      },
      columnStyles: {
        4: { halign: 'right', fontStyle: 'bold' }
      },
      foot: [[
        { 
          content: 'TOTAL', 
          colSpan: 4, 
          styles: { 
            halign: 'right', 
            fontStyle: 'bold', 
            fontSize: 11, 
            fillColor: [102, 126, 234], 
            textColor: [255, 255, 255],
            cellPadding: 4
          } 
        },
        { 
          content: Number(grandTotal).toFixed(2), 
          styles: { 
            fontStyle: 'bold', 
            fontSize: 11, 
            fillColor: [102, 126, 234], 
            textColor: [255, 255, 255], 
            halign: 'right',
            cellPadding: 4
          } 
        }
      ]],
      showFoot: 'lastPage'
    });
    
    // Save the PDF
    const filename = selectedMonth 
      ? `SpendWise_Expenses_${selectedMonth}.pdf`
      : `SpendWise_Expenses_${new Date().toISOString().slice(0, 10)}.pdf`;
    
    doc.save(filename);
    
  } catch (error) {
    console.error('Error generating PDF:', error);
    alert('Error generating PDF: ' + error.message);
  }
}

/* =========================
   BALANCE BREAKDOWN MODAL
========================= */
async function showBalanceBreakdown() {
  const modal = document.getElementById('balanceModal');
  if (!modal) return;
  
  try {
    const result = await getAllExpenses();
    const expenses = result.data || [];
    const income = Number(localStorage.getItem("income")) || 0;
    
    // Calculate monthly balance
    const monthlyData = {};
    
    expenses.forEach(exp => {
      const month = exp.date ? exp.date.slice(0, 7) : 'Unknown';
      const amount = Number(exp.amount) || 0;
      
      // Monthly totals
      if (!monthlyData[month]) {
        monthlyData[month] = 0;
      }
      monthlyData[month] += amount;
    });
    
    // Sort months in descending order (latest first)
    const sortedMonths = Object.keys(monthlyData).sort().reverse();
    
    // Render monthly balance
    const monthlyList = document.getElementById('monthlyBalanceList');
    if (monthlyList) {
      monthlyList.innerHTML = '';
      
      sortedMonths.forEach(month => {
        const expense = monthlyData[month];
        const balance = income - expense;
        const monthName = formatMonthName(month);
        
        const monthDiv = document.createElement('div');
        monthDiv.className = 'monthly-item';
        monthDiv.innerHTML = `
          <div class="month-info">
            <span class="month-label">📅 ${monthName}</span>
            <div class="month-details">
              <span class="month-expense">Expense: ₹${expense.toFixed(2)}</span>
              <span class="month-balance" style="color: ${balance >= 0 ? '#10b981' : '#f44336'}; font-weight: 700; font-size: 18px;">
                Balance: ₹${balance.toFixed(2)}
              </span>
            </div>
          </div>
        `;
        monthlyList.appendChild(monthDiv);
      });
      
      if (sortedMonths.length === 0) {
        monthlyList.innerHTML = '<p style="text-align:center; color:#999; padding: 20px;">No expense data available</p>';
      }
    }
    
    modal.style.display = 'flex';
  } catch (error) {
    console.error('Error loading balance breakdown:', error);
    alert('Error loading balance breakdown');
  }
}

function closeBalanceModal() {
  const modal = document.getElementById('balanceModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function formatMonthName(monthStr) {
  if (!monthStr || monthStr === 'Unknown') return 'Unknown';
  const [year, month] = monthStr.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[parseInt(month) - 1]} ${year}`;
}

/* =========================
   CALENDAR WITH NOTES
========================= */
let currentCalendarDate = new Date();
let selectedDateStr = null;

function showCalendar() {
  const modal = document.getElementById('calendarModal');
  if (modal) {
    modal.style.display = 'flex';
    renderCalendar();
  }
}

function closeCalendar() {
  const modal = document.getElementById('calendarModal');
  if (modal) {
    modal.style.display = 'none';
    closeNoteEditor();
  }
}

function previousMonth() {
  currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
  renderCalendar();
}

function nextMonth() {
  currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
  renderCalendar();
}

async function renderCalendar() {
  const year = currentCalendarDate.getFullYear();
  const month = currentCalendarDate.getMonth();
  
  // Update header
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                      'July', 'August', 'September', 'October', 'November', 'December'];
  const monthYearEl = document.getElementById('calendarMonthYear');
  if (monthYearEl) {
    monthYearEl.innerText = `${monthNames[month]} ${year}`;
  }
  
  // Get first day of month and number of days
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  const calendarGrid = document.getElementById('calendarGrid');
  if (!calendarGrid) return;
  
  // Clear and add day headers
  calendarGrid.innerHTML = '';
  const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  dayHeaders.forEach(day => {
    const dayHeader = document.createElement('div');
    dayHeader.className = 'calendar-day-header';
    dayHeader.innerText = day;
    calendarGrid.appendChild(dayHeader);
  });
  
  // Add empty cells for days before first day of month
  for (let i = 0; i < firstDay; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'calendar-day empty';
    calendarGrid.appendChild(emptyCell);
  }
  
  // Add days
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  
  // Fetch expenses for this month
  let expensesByDate = {};
  try {
    const result = await getAllExpenses();
    const expenses = result.data || [];
    
    // Group expenses by date for current month
    expenses.forEach(expense => {
      if (expense.type === 'expense') {
        const expDate = new Date(expense.date);
        if (expDate.getFullYear() === year && expDate.getMonth() === month) {
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(expDate.getDate()).padStart(2, '0')}`;
          if (!expensesByDate[dateStr]) {
            expensesByDate[dateStr] = [];
          }
          expensesByDate[dateStr].push(expense);
        }
      }
    });
  } catch (error) {
    console.error('Error loading expenses for calendar:', error);
  }
  
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayCell = document.createElement('div');
    dayCell.className = 'calendar-day';
    
    // Check if today
    if (dateStr === todayStr) {
      dayCell.classList.add('today');
    }
    
    // Build day content
    let dayContent = `<span class="day-number">${day}</span>`;
    
    // Add expenses if any
    const dayExpenses = expensesByDate[dateStr] || [];
    if (dayExpenses.length > 0) {
      dayCell.classList.add('has-expenses');
      dayContent += '<div class="modal-day-expenses">';
      
      // Show up to 3 expenses
      const displayExpenses = dayExpenses.slice(0, 3);
      displayExpenses.forEach((expense, index) => {
        dayContent += `<div class="modal-expense-amt expense-${index + 1}">₹${expense.amount.toFixed(2)}</div>`;
      });
      
      if (dayExpenses.length > 3) {
        dayContent += `<div class="modal-expense-amt expense-more">+${dayExpenses.length - 3}</div>`;
      }
      
      dayContent += '</div>';
    }
    
    // Check if has note
    const notes = JSON.parse(localStorage.getItem('calendarNotes') || '{}');
    if (notes[dateStr]) {
      dayCell.classList.add('has-note');
      dayContent += '<span class="note-indicator">●</span>';
    }
    
    dayCell.innerHTML = dayContent;
    
    // Store expenses data for this date
    dayCell.dataset.dateStr = dateStr;
    dayCell.dataset.hasExpenses = dayExpenses.length > 0;
    
    // Click handler - show expenses if any, otherwise show notes
    dayCell.onclick = () => {
      if (dayExpenses.length > 0) {
        showExpenseDetailsModal(dateStr, dayExpenses);
      } else {
        openNoteEditor(dateStr);
      }
    };
    
    calendarGrid.appendChild(dayCell);
  }
}

async function showExpenseDetailsModal(dateStr, expenses) {
  // Create modal HTML if not exists
  let modal = document.getElementById('expenseDetailsModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'expenseDetailsModal';
    modal.className = 'expense-details-modal';
    document.body.appendChild(modal);
  }
  
  // Format date
  const date = new Date(dateStr + 'T00:00:00');
  const day = date.getDate();
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                     'July', 'August', 'September', 'October', 'November', 'December'];
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear();
  const dayOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][date.getDay()];
  
  // Calculate totals
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  
  // Build expense list HTML
  let expenseListHTML = '';
  expenses.forEach(expense => {
    const categoryIcon = getCategoryIcon(expense.category);
    expenseListHTML += `
      <div class="expense-detail-item">
        <div class="expense-detail-left">
          <span class="expense-icon">${categoryIcon}</span>
          <div class="expense-info">
            <div class="expense-cat">${expense.category}</div>
            <div class="expense-method">${expense.paymentMethod}</div>
          </div>
        </div>
        <div class="expense-detail-amount">₹ ${expense.amount.toFixed(2)}</div>
      </div>
    `;
  });
  
  // Set modal content
  modal.innerHTML = `
    <div class="expense-modal-content">
      <div class="expense-modal-header">
        <div class="expense-modal-date">
          <div class="expense-modal-day">${day}</div>
          <div class="expense-modal-day-name">${dayOfWeek.substring(0, 3)}</div>
          <div class="expense-modal-month">${month.substring(0, 2)} ${year}</div>
        </div>
        <div class="expense-modal-totals">
          <div class="expense-modal-total">₹ ${totalExpenses.toFixed(2)}</div>
          <div class="expense-modal-count">${expenses.length} transaction${expenses.length !== 1 ? 's' : ''}</div>
        </div>
        <button class="expense-modal-close" onclick="closeExpenseDetailsModal()">✕</button>
      </div>
      <div class="expense-modal-body">
        ${expenseListHTML}
      </div>
    </div>
  `;
  
  modal.style.display = 'flex';
}

function getCategoryIcon(category) {
  const icons = {
    'Food': '🍔',
    'Transport': '🚌',
    'Shopping': '🛒',
    'Entertainment': '🎬',
    'Bills': '📄',
    'Health': '🏥',
    'Education': '📚',
    'Other': '💰',
    'Petty cash': '📝'
  };
  return icons[category] || '💰';
}

function closeExpenseDetailsModal() {
  const modal = document.getElementById('expenseDetailsModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function openNoteEditor(dateStr) {
  selectedDateStr = dateStr;
  const notesSection = document.getElementById('notesSection');
  const selectedDateEl = document.getElementById('selectedDate');
  const noteTextEl = document.getElementById('noteText');
  
  if (!notesSection || !selectedDateEl || !noteTextEl) return;
  
  // Format date for display
  const date = new Date(dateStr + 'T00:00:00');
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  selectedDateEl.innerText = `📝 ${date.toLocaleDateString('en-US', options)}`;
  
  // Load existing note if any
  const notes = JSON.parse(localStorage.getItem('calendarNotes') || '{}');
  noteTextEl.value = notes[dateStr] || '';
  
  notesSection.style.display = 'block';
  noteTextEl.focus();
}

function closeNoteEditor() {
  const notesSection = document.getElementById('notesSection');
  const noteTextEl = document.getElementById('noteText');
  if (notesSection) notesSection.style.display = 'none';
  if (noteTextEl) noteTextEl.value = '';
  selectedDateStr = null;
}

function saveNote() {
  if (!selectedDateStr) return;
  
  const noteTextEl = document.getElementById('noteText');
  if (!noteTextEl) return;
  
  const noteText = noteTextEl.value.trim();
  const notes = JSON.parse(localStorage.getItem('calendarNotes') || '{}');
  
  if (noteText) {
    notes[selectedDateStr] = noteText;
    localStorage.setItem('calendarNotes', JSON.stringify(notes));
    alert('Note saved successfully! ✓');
  } else {
    delete notes[selectedDateStr];
    localStorage.setItem('calendarNotes', JSON.stringify(notes));
  }
  
  renderCalendar();
  closeNoteEditor();
}

function deleteNote() {
  if (!selectedDateStr) return;
  
  if (!confirm('Are you sure you want to delete this note?')) return;
  
  const notes = JSON.parse(localStorage.getItem('calendarNotes') || '{}');
  delete notes[selectedDateStr];
  localStorage.setItem('calendarNotes', JSON.stringify(notes));
  
  alert('Note deleted! 🗑️');
  renderCalendar();
  closeNoteEditor();
}

/* =========================
   ADD EXPENSE PAGE - EXPENSE LIST
========================= */
async function loadExpensesInAddPage() {
  try {
    const result = await getAllExpenses();
    const expenses = result.data || [];
    renderExpenseTableAddPage(expenses);
  } catch (error) {
    console.error('Error loading expenses in add page:', error);
  }
}

function renderExpenseTableAddPage(expenses) {
  const tableBody = document.getElementById("expenseTableAddPage");
  if (!tableBody) return;

  tableBody.innerHTML = "";
  expenses.forEach((exp) => {
    const row = document.createElement("tr");
    const displayDate = exp.date ? new Date(exp.date).toISOString().slice(0, 10) : 'N/A';
    const paymentIcon = exp.paymentMethod === 'Cash' ? '💵' : exp.paymentMethod === 'Card' ? '💳' : '🏦';
    const paymentMethod = exp.paymentMethod || 'Cash';
    
    row.innerHTML = `
      <td>${exp.title}</td>
      <td>${exp.category}</td>
      <td>₹${exp.amount}</td>
      <td>${paymentIcon} ${paymentMethod}</td>
      <td>${displayDate}</td>
      <td>
        <button onclick="editExpense('${exp._id}')">Edit</button>
        <button onclick="deleteExpense('${exp._id}')">Delete</button>
      </td>
    `;
    tableBody.appendChild(row);
  });
}

async function searchExpensesAddPage() {
  const q = document.getElementById("searchInputAddPage").value.toLowerCase();
  try {
    const result = await getAllExpenses();
    const expenses = result.data || [];
    const filtered = expenses.filter(exp =>
      exp.title.toLowerCase().includes(q) ||
      exp.category.toLowerCase().includes(q) ||
      exp.amount.toString().includes(q) ||
      (exp.date && exp.date.includes(q))
    );
    renderExpenseTableAddPage(filtered);
  } catch (error) {
    console.error('Error searching expenses:', error);
  }
}

/* =========================
   CHARTS PAGE
========================= */
async function loadChartsPage() {
  const userId = localStorage.getItem("userId");
  const currentMonth = new Date().toISOString().slice(0, 7);
  const currentDate = new Date();
  const prevDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  const previousMonth = prevDate.toISOString().slice(0, 7);

  try {
    const result = await getAllExpenses();
    allChartsData = result.data || []; // Store for filtering
    const expenses = allChartsData;

    // Calculate this month and previous month totals
    const thisMonthExpenses = expenses.filter(exp => exp.date && exp.date.slice(0, 7) === currentMonth);
    const prevMonthExpenses = expenses.filter(exp => exp.date && exp.date.slice(0, 7) === previousMonth);
    
    const thisMonthTotal = thisMonthExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
    const prevMonthTotal = prevMonthExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);

    document.getElementById("thisMonth").innerText = "₹" + thisMonthTotal;
    document.getElementById("prevMonth").innerText = "₹" + prevMonthTotal;

    const diff = thisMonthTotal - prevMonthTotal;
    const compareMsg = document.getElementById("compareMsg");
    if (diff > 0) {
      compareMsg.innerText = `↑ Spending increased by ₹${diff} this month`;
      compareMsg.style.color = "#DC2626";
    } else if (diff < 0) {
      compareMsg.innerText = `↓ Spending decreased by ₹${Math.abs(diff)} this month`;
      compareMsg.style.color = "#10B981";
    } else {
      compareMsg.innerText = "→ Spending is the same as last month";
      compareMsg.style.color = "#64748B";
    }

    // Calculate spending summary
    const totalExpenses = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
    document.getElementById("totalExpenses").innerText = "₹" + totalExpenses;
    
    // Get unique days
    const uniqueDays = new Set(expenses.map(exp => exp.date ? exp.date.slice(0, 10) : null).filter(d => d));
    const avgPerDay = uniqueDays.size > 0 ? Math.round(totalExpenses / uniqueDays.size) : 0;
    document.getElementById("avgPerDay").innerText = "₹" + avgPerDay;
    
    document.getElementById("totalTransactions").innerText = expenses.length;

    // Calculate top category
    const categoryTotals = {};
    expenses.forEach(exp => {
      categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + Number(exp.amount);
    });
    const topCat = Object.keys(categoryTotals).reduce((a, b) => categoryTotals[a] > categoryTotals[b] ? a : b, '-');
    document.getElementById("topCategory").innerText = topCat;

    // Draw chart
    drawBarChart(expenses);
  } catch (error) {
    console.error('Error loading charts:', error);
  }
}

/* =========================
   SHOW EXPENSES PAGE
========================= */
let allExpensesData = []; // Store all expenses for filtering

async function loadShowExpensesPage() {
  try {
    const result = await getAllExpenses();
    allExpensesData = result.data || [];
    
    renderExpenseTable(allExpensesData);
    populateMonthDropdown(allExpensesData);
    
    const count = document.getElementById("transactionCount");
    if (count) {
      count.innerText = `Total: ${allExpensesData.length} transactions`;
    }
  } catch (error) {
    console.error('Error loading expenses:', error);
  }
}

/* =========================
   TIME RANGE FILTER - EXPENSES PAGE
========================= */
function filterByTimeRange(range) {
  const now = new Date();
  let startDate;
  
  // Update button states
  const buttons = ['timeFilter1day', 'timeFilter1week', 'timeFilter1month', 'timeFilterAll'];
  buttons.forEach(btnId => {
    const btn = document.getElementById(btnId);
    if (btn) {
      if (btnId === 'timeFilter' + range) {
        btn.style.background = '#667eea';
        btn.style.color = 'white';
      } else {
        btn.style.background = 'rgba(255, 255, 255, 0.1)';
        btn.style.color = '#64748b';
      }
    }
  });
  
  if (range === 'all') {
    renderExpenseTable(allExpensesData);
    const count = document.getElementById("transactionCount");
    if (count) {
      count.innerText = `Total: ${allExpensesData.length} transactions`;
    }
    return;
  }
  
  // Calculate start date based on range
  if (range === '1day') {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (range === '1week') {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === '1month') {
    startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
  }
  
  // Filter expenses by date range
  const filtered = allExpensesData.filter(exp => {
    if (!exp.date) return false;
    const expDate = new Date(exp.date);
    return expDate >= startDate && expDate <= now;
  });
  
  renderExpenseTable(filtered);
  const count = document.getElementById("transactionCount");
  if (count) {
    count.innerText = `Total: ${filtered.length} transactions`;
  }
}

/* =========================
   TIME RANGE FILTER - CHARTS PAGE
========================= */
let allChartsData = []; // Store all expenses for chart filtering

async function filterChartsByTimeRange(range) {
  const now = new Date();
  let startDate;
  let filteredExpenses;
  
  // Update button states
  const buttons = ['chartTimeFilter1day', 'chartTimeFilter1week', 'chartTimeFilter1month', 'chartTimeFilterAll'];
  buttons.forEach(btnId => {
    const btn = document.getElementById(btnId);
    if (btn) {
      if (btnId === 'chartTimeFilter' + range) {
        btn.style.background = '#387CEA';
        btn.style.color = 'white';
      } else {
        btn.style.background = 'transparent';
        btn.style.color = '#6B7280';
      }
    }
  });
  
  if (range === 'all') {
    filteredExpenses = allChartsData;
  } else {
    // Calculate start date based on range
    if (range === '1day') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (range === '1week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === '1month') {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    }
    
    // Filter expenses by date range
    filteredExpenses = allChartsData.filter(exp => {
      if (!exp.date) return false;
      const expDate = new Date(exp.date);
      return expDate >= startDate && expDate <= now;
    });
  }
  
  // Update charts with filtered data
  updateChartsWithFilteredData(filteredExpenses);
}

function updateChartsWithFilteredData(expenses) {
  // Calculate totals
  const totalExpenses = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
  document.getElementById("totalExpenses").innerText = "₹" + totalExpenses;
  
  // Get unique days
  const uniqueDays = new Set(expenses.map(exp => exp.date ? exp.date.slice(0, 10) : null).filter(d => d));
  const avgPerDay = uniqueDays.size > 0 ? Math.round(totalExpenses / uniqueDays.size) : 0;
  document.getElementById("avgPerDay").innerText = "₹" + avgPerDay;
  
  document.getElementById("totalTransactions").innerText = expenses.length;

  // Calculate top category
  const categoryTotals = {};
  expenses.forEach(exp => {
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + Number(exp.amount);
  });
  const topCat = Object.keys(categoryTotals).length > 0 ? Object.keys(categoryTotals).reduce((a, b) => categoryTotals[a] > categoryTotals[b] ? a : b) : '-';
  document.getElementById("topCategory").innerText = topCat;

  // Update month comparison if needed
  const currentMonth = new Date().toISOString().slice(0, 7);
  const currentDate = new Date();
  const prevDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  const previousMonth = prevDate.toISOString().slice(0, 7);
  
  const thisMonthExpenses = expenses.filter(exp => exp.date && exp.date.slice(0, 7) === currentMonth);
  const prevMonthExpenses = expenses.filter(exp => exp.date && exp.date.slice(0, 7) === previousMonth);
  
  const thisMonthTotal = thisMonthExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
  const prevMonthTotal = prevMonthExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);

  document.getElementById("thisMonth").innerText = "₹" + thisMonthTotal;
  document.getElementById("prevMonth").innerText = "₹" + prevMonthTotal;

  const diff = thisMonthTotal - prevMonthTotal;
  const compareMsg = document.getElementById("compareMsg");
  if (diff > 0) {
    compareMsg.innerText = `↑ Spending increased by ₹${diff} this month`;
    compareMsg.style.color = "#DC2626";
  } else if (diff < 0) {
    compareMsg.innerText = `↓ Spending decreased by ₹${Math.abs(diff)} this month`;
    compareMsg.style.color = "#10B981";
  } else {
    compareMsg.innerText = "→ Spending is the same as last month";
    compareMsg.style.color = "#64748B";
  }

  // Redraw chart
  drawBarChart(expenses);
}

/* =========================
   PASSWORD RECOVERY
========================= */

// Send OTP to email
async function sendOTP(event) {
  event.preventDefault();
  
  const email = document.getElementById("email").value;
  const err = document.getElementById("error");

  if (!email) {
    if (err) err.innerText = "Please enter your email address";
    return false;
  }

  try {
    const result = await sendOTPAPI(email);
    
    // Store email in sessionStorage for next steps
    sessionStorage.setItem("resetEmail", email);
    
    // Show success message
    alert("OTP sent to your email address. Please check your email.");
    
    // Redirect to verify OTP page
    window.location.href = "verify-otp.html";
  } catch (error) {
    if (err) err.innerText = error.message || "Failed to send OTP. Please try again.";
  }
}

// Verify OTP
async function verifyOTP(event) {
  event.preventDefault();
  
  const otp = document.getElementById("otp").value;
  const err = document.getElementById("error");
  const email = sessionStorage.getItem("resetEmail");

  if (!email) {
    if (err) err.innerText = "Session expired. Please start over.";
    setTimeout(() => window.location.href = "forgot-password.html", 2000);
    return false;
  }

  if (!otp || otp.length !== 6) {
    if (err) err.innerText = "Please enter a valid 6-digit OTP";
    return false;
  }

  try {
    const result = await verifyOTPAPI(email, otp);
    
    // Store OTP in sessionStorage for password reset
    sessionStorage.setItem("verifiedOTP", otp);
    
    // Redirect to reset password page
    window.location.href = "reset-password.html";
  } catch (error) {
    if (err) err.innerText = error.message || "Invalid OTP. Please try again.";
  }
}

// Reset password
async function resetPassword(event) {
  event.preventDefault();
  
  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  const err = document.getElementById("error");
  const email = sessionStorage.getItem("resetEmail");
  const otp = sessionStorage.getItem("verifiedOTP");

  if (!email || !otp) {
    if (err) err.innerText = "Session expired. Please start over.";
    setTimeout(() => window.location.href = "forgot-password.html", 2000);
    return false;
  }

  if (!newPassword || newPassword.length < 6) {
    if (err) err.innerText = "Password must be at least 6 characters";
    return false;
  }

  if (newPassword !== confirmPassword) {
    if (err) err.innerText = "Passwords do not match";
    return false;
  }

  try {
    const result = await resetPasswordAPI(email, otp, newPassword);
    
    // Clear session storage
    sessionStorage.removeItem("resetEmail");
    sessionStorage.removeItem("verifiedOTP");
    
    // Show success message
    alert("Password reset successfully! You can now login with your new password.");
    
    // Redirect to login page
    window.location.href = "login.html";
  } catch (error) {
    if (err) err.innerText = error.message || "Failed to reset password. Please try again.";
  }
}
