# Copy the integration keys (Mailtrap, Google, GitHub, Cloudinary) from server/.env
# on this computer to the live server, then restart the app.
# Values travel only through the SSH connection and are never printed.
# Run:  powershell -ExecutionPolicy Bypass -File deploy\push-secrets.ps1
param([string]$Server = 'root@178.62.245.174')

$envFile = Join-Path $PSScriptRoot '..\server\.env'
if (-not (Test-Path -LiteralPath $envFile)) { Write-Error "Not found: $envFile"; exit 1 }

$keys = 'MAILTRAP_MODE|MAILTRAP_API_TOKEN|MAILTRAP_INBOX_ID|MAIL_FROM_EMAIL|GOOGLE_CLIENT_ID|GOOGLE_CLIENT_SECRET|GITHUB_CLIENT_ID|GITHUB_CLIENT_SECRET|GITHUB_TOKEN|CLOUDINARY_CLOUD_NAME|CLOUDINARY_API_KEY|CLOUDINARY_API_SECRET'
$lines = @(Get-Content -LiteralPath $envFile | Where-Object { $_ -match "^($keys)=\S" })
if ($lines.Count -eq 0) { Write-Error 'No filled-in integration keys in server\.env'; exit 1 }

# The leading line absorbs the byte-order mark Windows PowerShell may add to piped text
@('# keys') + $lines | ssh $Server 'bash /opt/alumni/deploy/merge-env.sh'
exit $LASTEXITCODE
