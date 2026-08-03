# One-click deploy to GitHub Pages (corr-1 account)
#
# Usage:
#   1. Create a Personal Access Token (repo scope) for the corr-1 account
#   2. Run in PowerShell:
#        $env:GITHUB_TOKEN="your-token"
#        ./deploy.ps1

param(
  [string]$RepoName = "infinity-nikki",
  [string]$Owner = "corr-1"
)

$ErrorActionPreference = "Stop"

$token = $env:GITHUB_TOKEN
if (-not $token) {
  Write-Host "GITHUB_TOKEN is not set."
  $token = Read-Host "Paste your GitHub token (input is hidden)" -AsSecureString
  $token = [System.Net.NetworkCredential]::new("", $token).Password
}
if (-not $token) {
  Write-Error "No token provided. Set env GITHUB_TOKEN or paste it."
}

# GitHub API accepts Basic auth with the token as password.
$basic = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("$Owner`:$token"))
$headers = @{
  Authorization = "Basic $basic"
  "User-Agent"  = "infinity-nikki-deploy"
}

$repoDir = $PSScriptRoot

Write-Host "==> Ensuring repo $Owner/$RepoName exists"
$createBody = @{
  name        = $RepoName
  description = "Meng Huan Nuan Nuan - Infinity Nikki theme site"
  auto_init   = $false
  private     = $false
} | ConvertTo-Json
try {
  Invoke-RestMethod -Method Post -Uri "https://api.github.com/user/repos" -Headers $headers -ContentType "application/json" -Body $createBody | Out-Null
  Write-Host "Repo created: https://github.com/$Owner/$RepoName"
} catch {
  Write-Host "Create repo skipped (likely already exists): $($_.Exception.Message)"
}

Write-Host "==> Configuring remote and pushing"
git -C $repoDir remote remove origin 2>$null
git -C $repoDir remote add origin "https://github.com/$Owner/$RepoName.git"
git -C $repoDir -c http.extraheader="AUTHORIZATION: basic $basic" push -u origin main

Write-Host "==> Enabling GitHub Pages"
try {
  $pagesBody = '{"source":{"branch":"main","path":"/"}}'
  Invoke-RestMethod -Method Post -Uri "https://api.github.com/repos/$Owner/$RepoName/pages" -Headers $headers -ContentType "application/json" -Body $pagesBody | Out-Null
} catch {
  Write-Host "Pages enable hint: $($_.Exception.Message)"
}

Write-Host "==> Done"
Write-Host "Live URL: https://$Owner.github.io/$RepoName/"
