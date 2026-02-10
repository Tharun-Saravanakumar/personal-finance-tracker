/* =========================
   AUTOMATIC BANK SMS DETECTION
   Smart automation layer for automatic expense tracking
========================= */

// Auto-detection configuration
const SMS_AUTO_CONFIG = {
  enabled: false,
  initialized: false,
  consentGiven: false,
  lastProcessedTime: null,
  processedMessages: new Set(), // Track processed message IDs
  autoAddExpenses: true,
  autoAddIncome: true,
  notificationsEnabled: true,
  reviewBeforeAdding: false
};

// Recognized bank sender patterns (Indian banks)
const BANK_SENDERS = [
  // Major Banks
  'HDFCBK', 'SBIINB', 'ICICIBNK', 'AXISBK', 'KOTAKBK',
  // Digital Banks
  'PAYTM', 'GOOGLEPAY', 'PHONEPE', 'AMAZONPAY',
  // Other Banks
  'PNBSMS', 'CBSSBI', 'BOISMS', 'YESBANK', 'IDBIBNK',
  // Credit Cards
  'HDFC-CC', 'ICICI-CC', 'SBI-CC', 'AXIS-CC',
  // Generic patterns
  'BNKSMS', 'ALERT'
];

// Transaction keywords for validation
const TRANSACTION_KEYWORDS = {
  debit: ['debited', 'debit', 'spent', 'purchase', 'paid', 'withdrawn', 'payment'],
  credit: ['credited', 'credit', 'received', 'deposited', 'refund', 'cashback', 'salary'],
  exclude: ['otp', 'password', 'pin', 'cvv', 'verification', 'code', 'verify']
};

/* =========================
   INITIALIZATION & CONSENT
========================= */

// Load configuration from localStorage
function loadAutoDetectionConfig() {
  try {
    const saved = localStorage.getItem('smsAutoDetectionConfig');
    if (saved) {
      const config = JSON.parse(saved);
      Object.assign(SMS_AUTO_CONFIG, config);
      
      // Restore processed messages set
      if (config.processedMessagesArray) {
        SMS_AUTO_CONFIG.processedMessages = new Set(config.processedMessagesArray);
      }
    }
  } catch (error) {
    console.error('Error loading auto-detection config:', error);
  }
}

// Save configuration to localStorage
function saveAutoDetectionConfig() {
  try {
    const configToSave = {
      ...SMS_AUTO_CONFIG,
      processedMessagesArray: Array.from(SMS_AUTO_CONFIG.processedMessages)
    };
    localStorage.setItem('smsAutoDetectionConfig', JSON.stringify(configToSave));
  } catch (error) {
    console.error('Error saving auto-detection config:', error);
  }
}

// Check if first-time setup is needed
function needsAutoDetectionSetup() {
  loadAutoDetectionConfig();
  return !SMS_AUTO_CONFIG.initialized;
}

// Show consent dialog for first-time setup
function showAutoDetectionConsent() {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.className = 'sms-modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="sms-modal-content" style="max-width: 550px;">
        <div class="sms-modal-header">
          <h3>🤖 Smart Transaction Detection</h3>
        </div>
        
        <div style="padding: 20px 0; color: #334155; line-height: 1.6;">
          <p style="margin-bottom: 16px;">
            <strong>Enable automatic expense tracking from bank SMS?</strong>
          </p>
          
          <div style="background: #F0F9FF; border-left: 4px solid #3B82F6; padding: 12px 16px; margin-bottom: 16px; border-radius: 4px;">
            <p style="font-size: 14px; margin: 0;">
              📱 <strong>How it works:</strong><br>
              We'll monitor bank transaction messages and automatically add expenses or income in the background.
            </p>
          </div>
          
          <div style="font-size: 14px; margin-bottom: 16px;">
            <p style="margin-bottom: 8px;"><strong>✅ What we'll do:</strong></p>
            <ul style="margin: 0; padding-left: 24px;">
              <li>Detect messages from recognized banks only</li>
              <li>Extract amount, merchant, and date</li>
              <li>Automatically create expense/income entries</li>
              <li>Show a small notification when added</li>
            </ul>
          </div>
          
          <div style="font-size: 14px; margin-bottom: 16px;">
            <p style="margin-bottom: 8px;"><strong>🔒 Privacy & Safety:</strong></p>
            <ul style="margin: 0; padding-left: 24px;">
              <li>Only bank transaction messages are processed</li>
              <li>OTPs and sensitive messages are ignored</li>
              <li>You can review, edit, or delete entries anytime</li>
              <li>Disable this feature anytime in Settings</li>
            </ul>
          </div>
          
          <div style="background: #FFFBEB; border-left: 4px solid #F59E0B; padding: 12px 16px; margin-bottom: 16px; border-radius: 4px;">
            <p style="font-size: 13px; margin: 0; color: #92400E;">
              ⚠️ <strong>Permissions Required:</strong> This feature needs SMS reading permission on Android devices.
            </p>
          </div>
          
          <div style="margin-top: 20px;">
            <label style="display: flex; align-items: center; font-size: 14px; cursor: pointer;">
              <input type="checkbox" id="reviewBeforeAddingCheck" style="margin-right: 8px;">
              <span>Review transactions before auto-adding (recommended for first-time)</span>
            </label>
          </div>
        </div>
        
        <div style="display: flex; gap: 10px; margin-top: 20px;">
          <button onclick="handleAutoDetectionConsent(true)" style="flex: 1; background: #10B981; padding: 14px;">
            ✅ Enable Auto-Detection
          </button>
          <button onclick="handleAutoDetectionConsent(false)" style="flex: 1; background: #94A3B8; padding: 14px;">
            ❌ No Thanks
          </button>
        </div>
        
        <p style="font-size: 12px; color: #64748B; text-align: center; margin-top: 16px;">
          You can always change this in Settings later
        </p>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Store resolve function globally for button handlers
    window.autoDetectionConsentResolve = resolve;
  });
}

// Handle user consent response
function handleAutoDetectionConsent(accepted) {
  const reviewCheck = document.getElementById('reviewBeforeAddingCheck');
  const reviewBeforeAdding = reviewCheck ? reviewCheck.checked : false;
  
  SMS_AUTO_CONFIG.initialized = true;
  SMS_AUTO_CONFIG.consentGiven = accepted;
  SMS_AUTO_CONFIG.enabled = accepted;
  SMS_AUTO_CONFIG.reviewBeforeAdding = reviewBeforeAdding;
  
  saveAutoDetectionConfig();
  
  // Remove consent modal
  const modal = document.querySelector('.sms-modal');
  if (modal) {
    modal.remove();
  }
  
  if (accepted) {
    // Request SMS permissions (platform-specific)
    requestSMSPermissions().then(granted => {
      if (granted) {
        initializeAutoDetection();
        showToastNotification('✅ Smart Transaction Detection Enabled', 'success');
      } else {
        SMS_AUTO_CONFIG.enabled = false;
        saveAutoDetectionConfig();
        showToastNotification('⚠️ SMS permissions required for auto-detection', 'warning');
      }
      
      if (window.autoDetectionConsentResolve) {
        window.autoDetectionConsentResolve(granted);
      }
    });
  } else {
    showToastNotification('Auto-detection disabled. You can enable it in Settings anytime.', 'info');
    if (window.autoDetectionConsentResolve) {
      window.autoDetectionConsentResolve(false);
    }
  }
}

/* =========================
   PERMISSION HANDLING
========================= */

// Request SMS permissions (platform-specific)
async function requestSMSPermissions() {
  try {
    // Check platform
    if (typeof Android !== 'undefined' && Android.requestSMSPermission) {
      // Android WebView with Java interface
      return Android.requestSMSPermission();
    } else if (window.ReactNativeWebView) {
      // React Native WebView
      return new Promise((resolve) => {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'REQUEST_SMS_PERMISSION'
        }));
        
        // Listen for response
        window.addEventListener('message', function handler(event) {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'SMS_PERMISSION_RESULT') {
              window.removeEventListener('message', handler);
              resolve(data.granted);
            }
          } catch (e) {}
        });
        
        // Timeout after 10 seconds
        setTimeout(() => resolve(false), 10000);
      });
    } else {
      // Web platform - permissions not available
      console.log('SMS permissions not available on web platform');
      return false;
    }
  } catch (error) {
    console.error('Error requesting SMS permissions:', error);
    return false;
  }
}

// Check if SMS permissions are granted
async function checkSMSPermissions() {
  try {
    if (typeof Android !== 'undefined' && Android.hasSMSPermission) {
      return Android.hasSMSPermission();
    } else if (window.ReactNativeWebView) {
      return new Promise((resolve) => {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'CHECK_SMS_PERMISSION'
        }));
        
        window.addEventListener('message', function handler(event) {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'SMS_PERMISSION_STATUS') {
              window.removeEventListener('message', handler);
              resolve(data.granted);
            }
          } catch (e) {}
        });
        
        setTimeout(() => resolve(false), 5000);
      });
    }
    return false;
  } catch (error) {
    console.error('Error checking SMS permissions:', error);
    return false;
  }
}

/* =========================
   SMS DETECTION & PARSING
========================= */

// Initialize auto-detection service
function initializeAutoDetection() {
  if (!SMS_AUTO_CONFIG.enabled) {
    return;
  }
  
  console.log('🤖 Initializing Smart Transaction Detection...');
  
  // Register SMS listener
  registerSMSListener();
  
  // Set up periodic check (fallback)
  setInterval(checkForNewMessages, 30000); // Check every 30 seconds
  
  console.log('✅ Smart Transaction Detection Active');
}

// Register SMS listener (platform-specific)
function registerSMSListener() {
  try {
    if (typeof Android !== 'undefined' && Android.registerSMSListener) {
      // Android WebView
      Android.registerSMSListener();
    } else if (window.ReactNativeWebView) {
      // React Native
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'REGISTER_SMS_LISTENER'
      }));
    }
    
    // Set up message handler
    window.addEventListener('message', handleIncomingSMS);
    
  } catch (error) {
    console.error('Error registering SMS listener:', error);
  }
}

// Handle incoming SMS (called by Android/React Native)
function handleIncomingSMS(event) {
  try {
    let data;
    
    // Parse message data
    if (typeof event.data === 'string') {
      data = JSON.parse(event.data);
    } else {
      data = event.data;
    }
    
    // Check if it's an SMS message
    if (data.type === 'SMS_RECEIVED') {
      const smsData = {
        sender: data.sender || data.address,
        body: data.body || data.message,
        timestamp: data.timestamp || Date.now(),
        id: data.id || `${data.timestamp}-${data.sender}`
      };
      
      processSMSMessage(smsData);
    }
  } catch (error) {
    console.error('Error handling incoming SMS:', error);
  }
}

// Check for new messages (fallback method)
async function checkForNewMessages() {
  try {
    if (typeof Android !== 'undefined' && Android.getRecentSMS) {
      const messages = Android.getRecentSMS(5); // Get last 5 messages
      if (messages) {
        const messageArray = JSON.parse(messages);
        messageArray.forEach(msg => processSMSMessage(msg));
      }
    }
  } catch (error) {
    console.error('Error checking new messages:', error);
  }
}

// Process SMS message for transaction detection
function processSMSMessage(smsData) {
  if (!SMS_AUTO_CONFIG.enabled) {
    return;
  }
  
  // Check if already processed
  if (SMS_AUTO_CONFIG.processedMessages.has(smsData.id)) {
    return;
  }
  
  console.log('📱 Processing SMS:', smsData.sender);
  
  // Validate sender is a bank
  if (!isBankSender(smsData.sender)) {
    console.log('  ❌ Not from recognized bank');
    return;
  }
  
  // Validate message contains transaction keywords
if (!isTransactionMessage(smsData.body)) {
    console.log('  ❌ Not a transaction message');
    return;
  }
  
  // Check for sensitive content (OTP, etc.)
  if (containsSensitiveContent(smsData.body)) {
    console.log('  ⚠️ Contains sensitive content, skipping');
    return;
  }
  
  // Parse transaction details
  const transaction = parseTransactionFromSMS(smsData.body, smsData.timestamp);
  
  if (!transaction || !transaction.amount) {
    console.log('  ❌ Could not parse transaction details');
    return;
  }
  
  console.log('  ✅ Transaction detected:', transaction);
  
  // Mark as processed
  SMS_AUTO_CONFIG.processedMessages.add(smsData.id);
  saveAutoDetectionConfig();
  
  // Handle based on review setting
  if (SMS_AUTO_CONFIG.reviewBeforeAdding) {
    addToReviewQueue(transaction, smsData);
  } else {
    autoCreateExpenseOrIncome(transaction, smsData);
  }
}

// Check if sender is a recognized bank
function isBankSender(sender) {
  if (!sender) return false;
  
  const upperSender = sender.toUpperCase();
  return BANK_SENDERS.some(bank => upperSender.includes(bank));
}

// Check if message is a transaction message
function isTransactionMessage(message) {
  if (!message) return false;
  
  const lowerMessage = message.toLowerCase();
  
  // Check for transaction keywords
  const hasDebit = TRANSACTION_KEYWORDS.debit.some(kw => lowerMessage.includes(kw));
  const hasCredit = TRANSACTION_KEYWORDS.credit.some(kw => lowerMessage.includes(kw));
  
  return hasDebit || hasCredit;
}

// Check if message contains sensitive content
function containsSensitiveContent(message) {
  if (!message) return false;
  
  const lowerMessage = message.toLowerCase();
  return TRANSACTION_KEYWORDS.exclude.some(kw => lowerMessage.includes(kw));
}

// Parse transaction from SMS message (reuse existing parser)
function parseTransactionFromSMS(smsText, timestamp) {
  const data = {
    type: null,
    amount: null,
    merchant: null,
    date: null,
    rawText: smsText,
    timestamp: timestamp
  };
  
  // Detect transaction type
  const lowerText = smsText.toLowerCase();
  
  if (TRANSACTION_KEYWORDS.debit.some(keyword => lowerText.includes(keyword))) {
    data.type = 'debit';
  } else if (TRANSACTION_KEYWORDS.credit.some(keyword => lowerText.includes(keyword))) {
    data.type = 'credit';
  }
  
  // Extract amount
  const amountPatterns = [
    /(?:rs\.?|inr|₹)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i,
    /(?:amount|amt)[:\s]+(?:rs\.?|inr|₹)?\s*([0-9,]+(?:\.[0-9]{1,2})?)/i,
    /([0-9,]+\.[0-9]{2})\s*(?:debited|credited|paid|received)/i,
    /(?:debited|credited|paid|received).*?([0-9,]+(?:\.[0-9]{1,2})?)/i
  ];
  
  for (const pattern of amountPatterns) {
    const match = smsText.match(pattern);
    if (match) {
      data.amount = parseFloat(match[1].replace(/,/g, ''));
      break;
    }
  }
  
  // Extract merchant
  const merchantPatterns = [
    /(?:at|to|from)\s+([A-Z][A-Z0-9\s&\-\.]{2,30}?)(?:\s+on|\.|$)/,
    /(?:merchant|to|at)[:\s]+([A-Z][A-Z0-9\s&\-\.]{2,30}?)(?:\s+on|\.|$)/,
    /\bon\s+\d{2}-[A-Za-z]{3}-\d{2,4}\s+(?:at\s+)?([A-Z][A-Z0-9\s&\-\.]{2,30})/,
  ];
  
  for (const pattern of merchantPatterns) {
    const match = smsText.match(pattern);
    if (match) {
      data.merchant = match[1].trim().replace(/\s+(via|using|through)$/i, '');
      break;
    }
  }
  
  // Extract date
  const datePatterns = [
    /(\d{2}-[A-Za-z]{3}-\d{2,4})/,
    /(\d{2}[-\/]\d{2}[-\/]\d{2,4})/,
    /(\d{4}[-\/]\d{2}[-\/]\d{2})/
  ];
  
  for (const pattern of datePatterns) {
    const match = smsText.match(pattern);
    if (match) {
      try {
        const dateStr = match[1];
        data.date = parseDateString(dateStr);
        break;
      } catch (e) {
        console.log('Date parsing error:', e);
      }
    }
  }
  
  // If no date found, use today
  if (!data.date) {
    const today = new Date();
    data.date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }
  
  // Auto-detect category
  if (data.merchant) {
    data.category = detectCategory(data.merchant);
  } else {
    data.category = 'Other';
  }
  
  return data;
}

// Helper: Parse date string
function parseDateString(dateStr) {
  // DD-MMM-YY or DD-MMM-YYYY
  if (/\d{2}-[A-Za-z]{3}-\d{2,4}/.test(dateStr)) {
    const parts = dateStr.split('-');
    const day = parts[0];
    const month = parts[1];
    let year = parts[2];
    
    if (year.length === 2) {
      year = '20' + year;
    }
    
    const monthMap = {
      jan: '01', feb: '02', mar: '03', apr: '04',
      may: '05', jun: '06', jul: '07', aug: '08',
      sep: '09', oct: '10', nov: '11', dec: '12'
    };
    const monthNum = monthMap[month.toLowerCase()];
    
    if (monthNum) {
      return `${year}-${monthNum}-${day}`;
    }
  }
  
  // DD/MM/YY or DD-MM-YY
  if (/\d{2}[-\/]\d{2}[-\/]\d{2,4}/.test(dateStr)) {
    const parts = dateStr.split(/[-\/]/);
    const day = parts[0];
    const month = parts[1];
    let year = parts[2];
    
    if (year.length === 2) {
      year = '20' + year;
    }
    
    return `${year}-${month}-${day}`;
  }
  
  // YYYY-MM-DD
  if (/\d{4}[-\/]\d{2}[-\/]\d{2}/.test(dateStr)) {
    return dateStr.replace(/\//g, '-');
  }
  
  return null;
}

// Helper: Detect category from merchant name
function detectCategory(merchant) {
  const lowerMerchant = merchant.toLowerCase();
  
  if (lowerMerchant.includes('amazon') || lowerMerchant.includes('flipkart') || lowerMerchant.includes('shopping') || lowerMerchant.includes('store')) {
    return 'Shopping';
  }
  if (lowerMerchant.includes('swiggy') || lowerMerchant.includes('zomato') || lowerMerchant.includes('restaurant') || lowerMerchant.includes('food') || lowerMerchant.includes('cafe')) {
    return 'Food';
  }
  if (lowerMerchant.includes('uber') || lowerMerchant.includes('ola') || lowerMerchant.includes('petrol') || lowerMerchant.includes('transport') || lowerMerchant.includes('taxi') || lowerMerchant.includes('fuel')) {
    return 'Travel';
  }
  if (lowerMerchant.includes('medicine') || lowerMerchant.includes('pharmacy') || lowerMerchant.includes('hospital') || lowerMerchant.includes('clinic') || lowerMerchant.includes('doctor')) {
    return 'Health';
  }
  if (lowerMerchant.includes('electricity') || lowerMerchant.includes('water') || lowerMerchant.includes('gas') || lowerMerchant.includes('bill') || lowerMerchant.includes('recharge')) {
    return 'Bills';
  }
  if (lowerMerchant.includes('movie') || lowerMerchant.includes('entertainment') || lowerMerchant.includes('game')) {
    return 'Entertainment';
  }
  
  return 'Other';
}

/* =========================
   AUTO EXPENSE CREATION
========================= */

// Automatically create expense or income entry
async function autoCreateExpenseOrIncome(transaction, smsData) {
  try {
    if (transaction.type === 'debit' && SMS_AUTO_CONFIG.autoAddExpenses) {
      await createAutoExpense(transaction);
      showAutoAddNotification(transaction, 'expense');
    } else if (transaction.type === 'credit' && SMS_AUTO_CONFIG.autoAddIncome) {
      await createAutoIncome(transaction);
      showAutoAddNotification(transaction, 'income');
    }
  } catch (error) {
    console.error('Error auto-creating transaction:', error);
  }
}

// Create expense automatically
async function createAutoExpense(transaction) {
  const expenseData = {
    title: transaction.merchant || 'Auto-detected Purchase',
    amount: transaction.amount,
    category: transaction.category || 'Other',
    paymentMethod: 'Account',
    date: new Date(transaction.date),
    type: 'expense',
    userId: localStorage.getItem('userId'),
    autoDetected: true,
    rawSMS: transaction.rawText
  };
  
  console.log('💸 Auto-creating expense:', expenseData);
  
  try {
    const result = await createExpense(expenseData);
    console.log('✅ Expense auto-added:', result);
    
    // Store in local list for review
    addToAutoDetectedList(result.data, 'expense');
    
    return result;
  } catch (error) {
    console.error('❌ Error creating auto expense:', error);
    throw error;
  }
}

// Create income automatically
async function createAutoIncome(transaction) {
  const incomeData = {
    title: transaction.merchant || 'Auto-detected Income',
    amount: transaction.amount,
    source: transaction.merchant || 'Unknown',
    date: new Date(transaction.date),
    userId: localStorage.getItem('userId'),
    autoDetected: true,
    rawSMS: transaction.rawText
  };
  
  console.log('💰 Auto-creating income:', incomeData);
  
  try {
    // Note: You may need to create an income API endpoint
    // For now, store as expense with special type
    const result = await createExpense({
      ...incomeData,
      type: 'income',
      category: 'Income'
    });
    
    console.log('✅ Income auto-added:', result);
    
    addToAutoDetectedList(result.data, 'income');
    
    return result;
  } catch (error) {
    console.error('❌ Error creating auto income:', error);
    throw error;
  }
}

/* =========================
   REVIEW QUEUE
========================= */

// Add transaction to review queue
function addToReviewQueue(transaction, smsData) {
  try {
    const queue = getReviewQueue();
    queue.push({
      transaction,
      smsData,
      timestamp: Date.now(),
      id: `review-${Date.now()}`
    });
    
    localStorage.setItem('smsReviewQueue', JSON.stringify(queue));
    
    // Show notification
    showReviewNotification(queue.length);
    
    console.log('📋 Added to review queue. Total pending:', queue.length);
  } catch (error) {
    console.error('Error adding to review queue:', error);
  }
}

// Get review queue
function getReviewQueue() {
  try {
    const queue = localStorage.getItem('smsReviewQueue');
    return queue ? JSON.parse(queue) : [];
  } catch (error) {
    return [];
  }
}

// Clear review queue
function clearReviewQueue() {
  localStorage.setItem('smsReviewQueue', JSON.stringify([]));
}

/* =========================
   NOTIFICATIONS
========================= */

// Show notification for auto-added transaction
function showAutoAddNotification(transaction, type) {
  if (!SMS_AUTO_CONFIG.notificationsEnabled) {
    return;
  }
  
  const icon = type === 'expense' ? '💸' : '💰';
  const amount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(transaction.amount);
  
  showToastNotification(
    `${icon} ${amount} ${type} added from bank message`,
    type === 'expense' ? 'info' : 'success'
  );
}

// Show notification for pending reviews
function showReviewNotification(count) {
  showToastNotification(
    `📋 ${count} transaction${count > 1 ? 's' : ''} waiting for review`,
    'warning'
  );
}

// Toast notification system
function showToastNotification(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = 'auto-sms-toast';
  toast.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: ${type === 'success' ? '#10B981' : type === 'warning' ? '#F59E0B' : '#3B82F6'};
    color: white;
    padding: 12px 20px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    font-size: 14px;
    font-weight: 500;
    z-index: 10001;
    animation: slideInRight 0.3s ease;
    max-width: 350px;
  `;
  toast.textContent = message;
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'slideOutRight 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/* =========================
   AUTO-DETECTED LIST MANAGEMENT
========================= */

// Add to auto-detected list (for review interface)
function addToAutoDetectedList(entry, type) {
  try {
    const list = getAutoDetectedList();
    list.unshift({
      ...entry,
      type,
      autoDetected: true,
      detectedAt: Date.now()
    });
    
    // Keep only last 50
    if (list.length > 50) {
      list.splice(50);
    }
    
    localStorage.setItem('autoDetectedTransactions', JSON.stringify(list));
  } catch (error) {
    console.error('Error adding to auto-detected list:', error);
  }
}

// Get auto-detected list
function getAutoDetectedList() {
  try {
    const list = localStorage.getItem('autoDetectedTransactions');
    return list ? JSON.parse(list) : [];
  } catch (error) {
    return [];
  }
}

/* =========================
   INITIALIZATION ON PAGE LOAD
========================= */

// Check if first-time setup is needed (called from dashboard)
async function checkAutoDetectionSetup() {
  if (needsAutoDetectionSetup()) {
    // Wait a bit for page to fully load
    setTimeout(async () => {
      const accepted = await showAutoDetectionConsent();
      if (accepted) {
        console.log('✅ Auto-detection setup complete');
      } else {
        console.log('ℹ️ User declined auto-detection');
      }
    }, 1000);
  }
}

// Auto-initialize if enabled
document.addEventListener('DOMContentLoaded', () => {
  loadAutoDetectionConfig();
  
  if (SMS_AUTO_CONFIG.enabled && SMS_AUTO_CONFIG.consentGiven) {
    checkSMSPermissions().then(granted => {
      if (granted) {
        initializeAutoDetection();
      } else {
        console.log('SMS permissions not granted, auto-detection disabled');
      }
    });
  }
});

// Add animation styles
if (!document.getElementById('sms-auto-animations')) {
  const style = document.createElement('style');
  style.id = 'sms-auto-animations';
  style.textContent = `
    @keyframes slideInRight {
      from {
        transform: translateX(400px);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    
    @keyframes slideOutRight {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(400px);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
}
