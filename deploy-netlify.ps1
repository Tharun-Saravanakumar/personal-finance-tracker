# 🚀 Quick Deploy Script

Write-Host "`n=== Personal Finance App Deployment ===`n" -ForegroundColor Cyan

# Check if Netlify CLI is installed
$netlifyInstalled = Get-Command netlify -ErrorAction SilentlyContinue

if (-not $netlifyInstalled) {
    Write-Host "Installing Netlify CLI..." -ForegroundColor Yellow
    npm install -g netlify-cli
    Write-Host "✓ Netlify CLI installed`n" -ForegroundColor Green
} else {
    Write-Host "✓ Netlify CLI already installed`n" -ForegroundColor Green
}

# Deployment steps
Write-Host "📋 Deployment Steps:" -ForegroundColor Yellow
Write-Host "1. First deploy BACKEND to Render.com manually" -ForegroundColor White
Write-Host "2. Then run this script to deploy FRONTEND to Netlify`n" -ForegroundColor White

# Ask if backend is deployed
$backendDeployed = Read-Host "Have you deployed the backend to Render.com? (y/n)"

if ($backendDeployed -ne "y") {
    Write-Host "`n❌ Please deploy backend first!" -ForegroundColor Red
    Write-Host "Follow steps in NETLIFY_DEPLOYMENT.md - Part 1`n" -ForegroundColor Yellow
    exit
}

# Ask for backend URL
Write-Host "`n" -ForegroundColor White
$backendUrl = Read-Host "Enter your backend URL (e.g., https://your-app.onrender.com)"

if ($backendUrl) {
    # Update api.js with backend URL
    $apiJsPath = "api.js"
    $content = Get-Content $apiJsPath -Raw
    $content = $content -replace "https://your-backend-url\.onrender\.com", $backendUrl
    Set-Content $apiJsPath $content
    Write-Host "✓ Updated backend URL in api.js`n" -ForegroundColor Green
}

# Deploy to Netlify
Write-Host "🚀 Deploying to Netlify...`n" -ForegroundColor Cyan
netlify deploy --prod

Write-Host "`n✅ Deployment complete!" -ForegroundColor Green
Write-Host "🌐 Your app is now live!`n" -ForegroundColor Cyan
