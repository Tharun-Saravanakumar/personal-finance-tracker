/* =========================
   API CONFIGURATION
========================= */
// Automatically detect environment
const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000/api'  // Local development
  : 'https://your-backend-url.onrender.com/api';  // Production (Update this after deploying backend!)

// For production: Replace 'your-backend-url' with your actual Render.com backend URL

/* =========================
   API HELPER FUNCTIONS
========================= */
async function apiCall(endpoint, method = 'GET', data = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  // Add userId to headers for authentication if user is logged in
  const userId = localStorage.getItem('userId');
  if (userId) {
    options.headers['x-user-id'] = userId;
  }

  if (data) {
    options.body = JSON.stringify(data);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    
    // Check if response is JSON
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error('Server is not responding properly. Please make sure the backend server is running.');
    }
    
    const result = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'API request failed');
    }
    
    return result;
  } catch (error) {
    console.error('API Error:', error);
    // If it's a JSON parse error, show a more helpful message
    if (error instanceof SyntaxError) {
      throw new Error('Cannot connect to server. Please make sure the backend is running on port 5000.');
    }
    throw error;
  }
}

/* =========================
   EXPENSE API CALLS
========================= */

// Get all expenses
async function getAllExpenses() {
  return await apiCall('/expenses');
}

// Get single expense by ID
async function getExpenseById(id) {
  return await apiCall(`/expenses/${id}`);
}

// Create new expense
async function createExpense(expenseData) {
  return await apiCall('/expenses', 'POST', expenseData);
}

// Update expense
async function updateExpense(id, expenseData) {
  return await apiCall(`/expenses/${id}`, 'PUT', expenseData);
}

// Delete expense
async function deleteExpenseAPI(id) {
  return await apiCall(`/expenses/${id}`, 'DELETE');
}

// Get expense statistics
async function getExpenseStats() {
  return await apiCall('/expenses/stats/summary');
}

/* =========================
   USER API CALLS
========================= */

// Sign up new user
async function signupUser(userData) {
  return await apiCall('/users/signup', 'POST', userData);
}

// Login user
async function loginUser(credentials) {
  return await apiCall('/users/login', 'POST', credentials);
}

// Get user by ID
async function getUserById(userId) {
  return await apiCall(`/users/${userId}`);
}

// Update user income
async function updateUserIncome(userId, income) {
  return await apiCall(`/users/${userId}/income`, 'PUT', { income });
}

// Update user savings
async function updateUserSavings(userId, savings) {
  return await apiCall(`/users/${userId}/savings`, 'PUT', { savings });
}

// Add to savings
async function addToSavings(userId, amount) {
  return await apiCall(`/users/${userId}/savings/add`, 'POST', { amount });
}

// Withdraw from savings
async function withdrawFromSavings(userId, amount) {
  return await apiCall(`/users/${userId}/savings/withdraw`, 'POST', { amount });
}

// Update profile photo
async function updateProfilePhoto(userId, profilePhoto) {
  return await apiCall(`/users/${userId}/profile-photo`, 'PUT', { profilePhoto });
}

// Forgot password - Send OTP
async function sendOTPAPI(email) {
  return await apiCall('/users/forgot-password', 'POST', { email });
}

// Verify OTP
async function verifyOTPAPI(email, otp) {
  return await apiCall('/users/verify-otp', 'POST', { email, otp });
}

// Reset password
async function resetPasswordAPI(email, otp, newPassword) {
  return await apiCall('/users/reset-password', 'POST', { email, otp, newPassword });
}
