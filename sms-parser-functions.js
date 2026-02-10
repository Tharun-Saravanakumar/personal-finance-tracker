/* =========================
   SMS-ASSISTED TRANSACTION CAPTURE
   Privacy-Safe Manual SMS Processing
========================= */

let parsedSMSData = null;

// Open SMS input modal
function openSMSModal() {
  const modal = document.getElementById('smsModal');
  if (modal) {
    modal.style.display = 'flex';
    document.getElementById('smsInput').value = '';
    document.getElementById('smsInput').focus();
  }
}

// Close SMS input modal
function closeSMSModal() {
  const modal = document.getElementById('smsModal');
  if (modal) {
    modal.style.display = 'none';
    document.getElementById('smsInput').value = '';
  }
}

// Close SMS preview modal
function closeSMSPreviewModal() {
  const modal = document.getElementById('smsPreviewModal');
  if (modal) {
    modal.style.display = 'none';
  }
  parsedSMSData = null;
}

// Parse SMS text and extract transaction details
function parseSMS() {
  const smsText = document.getElementById('smsInput').value.trim();
  
  if (!smsText) {
    alert('⚠️ Please paste your bank SMS message first');
    return;
  }
  
  console.log('📱 Parsing SMS:', smsText);
  
  // Initialize parsed data
  const data = {
    type: null, // 'debit' or 'credit'
    amount: null,
    merchant: null,
    date: null,
    rawText: smsText
  };
  
  // Detect transaction type (Debit or Credit)
  const debitKeywords = ['debited', 'debit', 'spent', 'paid', 'withdrawn', 'purchase', 'payment'];
  const creditKeywords = ['credited', 'credit', 'received', 'deposited', 'refund', 'cashback'];
  
  const lowerText = smsText.toLowerCase();
  
  if (debitKeywords.some(keyword => lowerText.includes(keyword))) {
    data.type = 'debit';
  } else if (creditKeywords.some(keyword => lowerText.includes(keyword))) {
    data.type = 'credit';
  }
  
  // Extract amount (supports various formats)
  // Patterns: Rs 1000, INR 1,000, ₹1000.00, Rs. 1000
  const amountPatterns = [
    /(?:rs\.?|inr|₹)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i,
    /(?:amount|amt)[:\s]+(?:rs\.?|inr|₹)?\s*([0-9,]+(?:\.[0-9]{1,2})?)/i,
    /([0-9,]+\.[0-9]{2})\s*(?:debited|credited|paid|received)/i,
    /(?:debited|credited|paid|received).*?([0-9,]+(?:\.[0-9]{1,2})?)/i
  ];
  
  for (const pattern of amountPatterns) {
    const match = smsText.match(pattern);
    if (match) {
      // Remove commas and convert to number
      data.amount = parseFloat(match[1].replace(/,/g, ''));
      break;
    }
  }
  
  // Extract merchant/source
  // Common patterns in bank SMS
  const merchantPatterns = [
    /(?:at|to|from)\s+([A-Z][A-Z0-9\s&\-\.]{2,30}?)(?:\s+on|\.|$)/,
    /(?:merchant|to|at)[:\s]+([A-Z][A-Z0-9\s&\-\.]{2,30}?)(?:\s+on|\.|$)/,
    /\bon\s+\d{2}-[A-Za-z]{3}-\d{2,4}\s+(?:at\s+)?([A-Z][A-Z0-9\s&\-\.]{2,30})/,
  ];
  
  for (const pattern of merchantPatterns) {
    const match = smsText.match(pattern);
    if (match) {
      data.merchant = match[1].trim();
      // Clean up common suffixes
      data.merchant = data.merchant.replace(/\s+(via|using|through)$/i, '');
      break;
    }
  }
  
  // Extract date
  // Patterns: 08-Feb-26, 08-02-2026, 08/02/26, 2026-02-08
  const datePatterns = [
    /(\d{2}-[A-Za-z]{3}-\d{2,4})/,
    /(\d{2}[-\/]\d{2}[-\/]\d{2,4})/,
    /(\d{4}[-\/]\d{2}[-\/]\d{2})/,
    /on\s+(\d{2}\s+[A-Za-z]+\s+\d{4})/i
  ];
  
  for (const pattern of datePatterns) {
    const match = smsText.match(pattern);
    if (match) {
      try {
        const dateStr = match[1];
        // Try to parse various date formats
        let parsedDate = null;
        
        // Format: DD-MMM-YY or DD-MMM-YYYY
        if (/\d{2}-[A-Za-z]{3}-\d{2,4}/.test(dateStr)) {
          const parts = dateStr.split('-');
          const day = parts[0];
          const month = parts[1];
          let year = parts[2];
          
          // Convert 2-digit year to 4-digit
          if (year.length === 2) {
            year = '20' + year;
          }
          
          // Convert month name to number
          const monthMap = {
            jan: '01', feb: '02', mar: '03', apr: '04',
            may: '05', jun: '06', jul: '07', aug: '08',
            sep: '09', oct: '10', nov: '11', dec: '12'
          };
          const monthNum = monthMap[month.toLowerCase()];
          
          if (monthNum) {
            parsedDate = `${year}-${monthNum}-${day}`;
          }
        }
        // Format: DD/MM/YY or DD-MM-YY
        else if (/\d{2}[-\/]\d{2}[-\/]\d{2,4}/.test(dateStr)) {
          const parts = dateStr.split(/[-\/]/);
          const day = parts[0];
          const month = parts[1];
          let year = parts[2];
          
          if (year.length === 2) {
            year = '20' + year;
          }
          
          parsedDate = `${year}-${month}-${day}`;
        }
        // Format: YYYY-MM-DD (already correct)
        else if (/\d{4}[-\/]\d{2}[-\/]\d{2}/.test(dateStr)) {
          parsedDate = dateStr.replace(/\//g, '-');
        }
        
        if (parsedDate) {
          data.date = parsedDate;
          break;
        }
      } catch (e) {
        console.log('Date parsing error:', e);
      }
    }
  }
  
  // If no date found, use today
  if (!data.date) {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    data.date = `${year}-${month}-${day}`;
  }
  
  // Validate parsed data
  if (!data.type || !data.amount) {
    alert('❌ Could not parse transaction details.\n\nPlease make sure your SMS contains:\n✓ Transaction type (debited/credited)\n✓ Amount (Rs/INR/₹)');
    return;
  }
  
  // If no merchant found, use generic name based on type
  if (!data.merchant) {
    data.merchant = data.type === 'debit' ? 'Purchase' : 'Income';
  }
  
  console.log('✅ Parsed data:', data);
  
  // Store parsed data and show preview
  parsedSMSData = data;
  showSMSPreview(data);
}

// Show SMS preview modal with parsed data
function showSMSPreview(data) {
  const previewCard = document.getElementById('smsPreviewCard');
  const modal = document.getElementById('smsPreviewModal');
  
  // Determine icon and color based on type
  const isDebit = data.type === 'debit';
  const icon = isDebit ? '💸' : '💰';
  const typeLabel = isDebit ? 'Debit' : 'Credit';
  const typeColor = isDebit ? '#EF4444' : '#10B981';
  
  // Format amount with commas
  const formattedAmount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(data.amount);
  
  // Format date
  const dateObj = new Date(data.date);
  const formattedDate = dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  
  // Build preview HTML
  previewCard.innerHTML = `
    <div style="text-align: center; margin-bottom: 20px;">
      <div style="font-size: 48px; margin-bottom: 10px;">${icon}</div>
      <div style="font-size: 32px; font-weight: bold; color: ${typeColor}; margin-bottom: 5px;">
        ${formattedAmount}
      </div>
      <div style="display: inline-block; padding: 4px 12px; background: ${typeColor}20; color: ${typeColor}; border-radius: 20px; font-size: 14px; font-weight: 600;">
        ${typeLabel}
      </div>
    </div>
    
    <div style="text-align: left; space-y: 10px;">
      <div style="margin-bottom: 12px;">
        <div style="color: #64748B; font-size: 12px; margin-bottom: 4px;">MERCHANT / SOURCE</div>
        <div style="color: #1E293B; font-size: 16px; font-weight: 600;">${data.merchant}</div>
      </div>
      
      <div style="margin-bottom: 12px;">
        <div style="color: #64748B; font-size: 12px; margin-bottom: 4px;">DATE</div>
        <div style="color: #1E293B; font-size: 16px; font-weight: 600;">${formattedDate}</div>
      </div>
      
      <div style="margin-bottom: 12px;">
        <div style="color: #64748B; font-size: 12px; margin-bottom: 4px;">PAYMENT METHOD</div>
        <div style="color: #1E293B; font-size: 16px; font-weight: 600;">🏦 Account</div>
      </div>
    </div>
  `;
  
  // Close SMS input modal
  closeSMSModal();
  
  // Show preview modal
  if (modal) {
    modal.style.display = 'flex';
  }
}

// Confirm and add SMS transaction to expense form
function confirmSMSTransaction() {
  if (!parsedSMSData) {
    alert('❌ No transaction data to confirm');
    return;
  }
  
  const data = parsedSMSData;
  
  // Only process debit transactions as expenses
  if (data.type === 'credit') {
    alert('💡 This is a credit transaction (income).\n\nThis feature currently supports expense tracking.\nFor income, please use the income management feature.');
    closeSMSPreviewModal();
    return;
  }
  
  // Fill the expense form
  document.getElementById('title').value = data.merchant || 'SMS Transaction';
  document.getElementById('amount').value = data.amount;
  document.getElementById('expenseDate').value = data.date;
  
  // Auto-detect category based on merchant name
  const categoryEl = document.getElementById('category');
  if (categoryEl) {
    const merchant = (data.merchant || '').toLowerCase();
    let category = 'Other';
    
    if (merchant.includes('amazon') || merchant.includes('flipkart') || merchant.includes('shopping')) {
      category = 'Shopping';
    } else if (merchant.includes('swiggy') || merchant.includes('zomato') || merchant.includes('restaurant') || merchant.includes('food')) {
      category = 'Food';
    } else if (merchant.includes('uber') || merchant.includes('ola') || merchant.includes('petrol') || merchant.includes('transport')) {
      category = 'Travel';
    } else if (merchant.includes('medicine') || merchant.includes('pharmacy') || merchant.includes('hospital')) {
      category = 'Health';
    }
    
    categoryEl.value = category;
  }
  
  // Set payment method to Account
  const paymentEl = document.getElementById('paymentMethod');
  if (paymentEl) {
    paymentEl.value = 'Account';
  }
  
  // Close preview modal
  closeSMSPreviewModal();
  
  // Show success message
  const msgEl = document.getElementById('msg');
  if (msgEl) {
    msgEl.style.color = '#10B981';
    msgEl.textContent = '✅ Transaction details filled! Review and save.';
  }
  
  // Scroll to top to show the form
  window.scrollTo({ top: 0, behavior: 'smooth' });
  
  console.log('✅ Form filled with SMS data:', data);
}

// Close modal when clicking outside
document.addEventListener('click', function(event) {
  const smsModal = document.getElementById('smsModal');
  const smsPreviewModal = document.getElementById('smsPreviewModal');
  
  if (event.target === smsModal) {
    closeSMSModal();
  }
  
  if (event.target === smsPreviewModal) {
    closeSMSPreviewModal();
  }
});

// Close modal with Escape key
document.addEventListener('keydown', function(event) {
  if (event.key === 'Escape') {
    closeSMSModal();
    closeSMSPreviewModal();
  }
});
