param(
    [Parameter(Mandatory=$true)][string]$RuntimeArchive,
    [Parameter(Mandatory=$true)][string]$Destination,
    [ValidateSet('win-x64','win-arm64')][string]$Runtime = 'win-x64'
)
$ErrorActionPreference = 'Stop'
$RuntimeArchive = (Resolve-Path $RuntimeArchive).Path
$Destination = [System.IO.Path]::GetFullPath($Destination)
if (Test-Path $Destination) { throw 'Choose a new destination directory' }
New-Item -ItemType Directory -Path $Destination | Out-Null
 dotnet publish (Join-Path $PSScriptRoot 'D3PBAlpha.csproj') -c Release -r $Runtime --self-contained true -o $Destination
if ($LASTEXITCODE -ne 0) { throw 'Windows Alpha compilation failed' }
Expand-Archive -LiteralPath $RuntimeArchive -DestinationPath $Destination
if (-not (Test-Path (Join-Path $Destination 'Resources\bridge.py'))) { throw 'Alpha runtime archive is incomplete' }
Write-Output (Join-Path $Destination 'D3 Project Builder 1.0.0 Alpha.exe')
