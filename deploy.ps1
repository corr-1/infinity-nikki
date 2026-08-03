# 一键部署到 GitHub Pages（corr-1 账号）
# 用法：
#   1. 在 corr-1 账号下创建一个 Personal Access Token（勾选 repo 权限）
#   2. 在 PowerShell 里运行：
#      $env:GITHUB_TOKEN="你的令牌"
#      ./deploy.ps1
param(
  [string]$RepoName = "infinity-nikki",
  [string]$Owner = "corr-1"
)

$ErrorActionPreference = "Stop"
$token = $env:GITHUB_TOKEN
if (-not $token) {
  Write-Error "请先设置环境变量 GITHUB_TOKEN，例如：`$env:GITHUB_TOKEN='你的令牌'"
}

$headers = @{
  Authorization = "Bearer $token"
  "User-Agent"  = "codex-deploy"
}
$repoDir = $PSScriptRoot

Write-Output "==> 创建仓库 $Owner/$RepoName（如果不存在）"
$create = @{
  name        = $RepoName
  description = "梦幻暖暖 · 无限暖暖主题小站"
  auto_init   = $false
  private     = $false
} | ConvertTo-Json
try {
  Invoke-RestMethod -Method Post -Uri "https://api.github.com/user/repos" -Headers $headers -ContentType "application/json" -Body $create | Out-Null
  Write-Output "仓库已创建：https://github.com/$Owner/$RepoName"
} catch {
  Write-Output "创建仓库提示（可能已存在）：$($_.Exception.Message)"
}

Write-Output "==> 配置远程并推送"
git -C $repoDir remote remove origin 2>$null
git -C $repoDir remote add origin "https://github.com/$Owner/$RepoName.git"
git -C $repoDir -c http.extraheader="AUTHORIZATION: bearer $token" push -u origin main

Write-Output "==> 开启 GitHub Pages"
try {
  Invoke-RestMethod -Method Post -Uri "https://api.github.com/repos/$Owner/$RepoName/pages" -Headers $headers -ContentType "application/json" -Body '{"source":{"branch":"main","path":"/"}}' | Out-Null
  Write-Output "Pages 已开启：https://$Owner.github.io/$RepoName/"
} catch {
  Write-Output "开启 Pages 提示：$($_.Exception.Message)"
}
