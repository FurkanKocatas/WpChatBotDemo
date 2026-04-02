param(
  [switch]$ResetData
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$envFile = Join-Path $root '.env.docker'

function New-RandomSecret([int]$length = 48) {
  $raw = [Convert]::ToBase64String((1..64 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
  $safe = ($raw -replace '[^a-zA-Z0-9]', '')
  if ($safe.Length -lt $length) {
    return (New-RandomSecret -length $length)
  }
  return $safe.Substring(0, $length)
}

$vars = @{}
if (Test-Path $envFile) {
  Get-Content $envFile | ForEach-Object {
    if ($_ -match '^\s*#' -or $_ -notmatch '=') { return }
    $parts = $_.Split('=', 2)
    $vars[$parts[0].Trim()] = $parts[1].Trim()
  }
}

if (-not $vars.ContainsKey('POSTGRES_DB')) { $vars['POSTGRES_DB'] = 'wpchatbot' }
if (-not $vars.ContainsKey('POSTGRES_USER')) { $vars['POSTGRES_USER'] = 'wpchatbot_user' }
if (-not $vars.ContainsKey('POSTGRES_PASSWORD') -or $vars['POSTGRES_PASSWORD'].Length -lt 12) { $vars['POSTGRES_PASSWORD'] = New-RandomSecret 24 }
if (-not $vars.ContainsKey('JWT_SECRET') -or $vars['JWT_SECRET'].Length -lt 32) { $vars['JWT_SECRET'] = New-RandomSecret 64 }
if (-not $vars.ContainsKey('SEED_ADMIN_USERNAME')) { $vars['SEED_ADMIN_USERNAME'] = 'admin' }
if (-not $vars.ContainsKey('SEED_ADMIN_PASSWORD') -or $vars['SEED_ADMIN_PASSWORD'].Length -lt 12) { $vars['SEED_ADMIN_PASSWORD'] = New-RandomSecret 20 }
if (-not $vars.ContainsKey('ALLOW_WEBHOOK_TEST')) { $vars['ALLOW_WEBHOOK_TEST'] = 'true' }
if (-not $vars.ContainsKey('WHATSAPP_TOKEN')) { $vars['WHATSAPP_TOKEN'] = 'your_token_here' }
if (-not $vars.ContainsKey('WHATSAPP_PHONE_NUMBER_ID')) { $vars['WHATSAPP_PHONE_NUMBER_ID'] = 'your_id_here' }
if (-not $vars.ContainsKey('WHATSAPP_VERIFY_TOKEN')) { $vars['WHATSAPP_VERIFY_TOKEN'] = 'your_verify_token' }
if (-not $vars.ContainsKey('WHATSAPP_BUSINESS_ACCOUNT_ID')) { $vars['WHATSAPP_BUSINESS_ACCOUNT_ID'] = 'your_acc_id' }
if (-not $vars.ContainsKey('WHATSAPP_API_VERSION')) { $vars['WHATSAPP_API_VERSION'] = 'v18.0' }

@(
  "POSTGRES_DB=$($vars['POSTGRES_DB'])"
  "POSTGRES_USER=$($vars['POSTGRES_USER'])"
  "POSTGRES_PASSWORD=$($vars['POSTGRES_PASSWORD'])"
  "JWT_SECRET=$($vars['JWT_SECRET'])"
  "SEED_ADMIN_USERNAME=$($vars['SEED_ADMIN_USERNAME'])"
  "SEED_ADMIN_PASSWORD=$($vars['SEED_ADMIN_PASSWORD'])"
  "ALLOW_WEBHOOK_TEST=$($vars['ALLOW_WEBHOOK_TEST'])"
  "WHATSAPP_TOKEN=$($vars['WHATSAPP_TOKEN'])"
  "WHATSAPP_PHONE_NUMBER_ID=$($vars['WHATSAPP_PHONE_NUMBER_ID'])"
  "WHATSAPP_VERIFY_TOKEN=$($vars['WHATSAPP_VERIFY_TOKEN'])"
  "WHATSAPP_BUSINESS_ACCOUNT_ID=$($vars['WHATSAPP_BUSINESS_ACCOUNT_ID'])"
  "WHATSAPP_API_VERSION=$($vars['WHATSAPP_API_VERSION'])"
) | Set-Content -Path $envFile -Encoding UTF8

if ($ResetData) {
  Write-Host 'ResetData enabled: stopping containers and removing volumes...'
  docker compose --env-file .env.docker down -v --remove-orphans
}

Write-Host 'Starting containers with generated/loaded .env.docker values...'
docker compose --env-file .env.docker up -d --build

Write-Host ''
Write-Host 'App URL: http://localhost:3000'
Write-Host "Admin username: $($vars['SEED_ADMIN_USERNAME'])"
Write-Host "Admin password: $($vars['SEED_ADMIN_PASSWORD'])"
Write-Host ''
Write-Host 'To stop: docker compose --env-file .env.docker down'
