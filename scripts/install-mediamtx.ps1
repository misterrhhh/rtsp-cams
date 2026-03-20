param(
    [switch]$Force
)

$ErrorActionPreference = "Stop"

function Get-ProjectRoot {
    return (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
}

function Get-AssetSuffix {
    $architecture = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture

    switch ($architecture) {
        "X64" { return "windows_amd64.zip" }
        "Arm64" { return "windows_arm64.zip" }
        default { throw "Unsupported Windows architecture: $architecture" }
    }
}

$projectRoot = Get-ProjectRoot
$toolsRoot = Join-Path $projectRoot ".tools\mediamtx"
$assetSuffix = Get-AssetSuffix
$existingExe = Get-ChildItem -Path $toolsRoot -Recurse -Filter "mediamtx.exe" -ErrorAction SilentlyContinue | Select-Object -First 1

if ($existingExe -and -not $Force) {
    Write-Host "MediaMTX is already installed at $($existingExe.FullName)"
    exit 0
}

Write-Host "Fetching latest MediaMTX release metadata..."
$release = Invoke-RestMethod -Uri "https://api.github.com/repos/bluenviron/mediamtx/releases/latest" -Headers @{ "User-Agent" = "PowerShell" }
$asset = $release.assets | Where-Object { $_.name -like "*$assetSuffix" } | Select-Object -First 1

if (-not $asset) {
    throw "Could not find a MediaMTX release asset matching '$assetSuffix'."
}

New-Item -ItemType Directory -Force -Path $toolsRoot | Out-Null
$downloadPath = Join-Path $toolsRoot $asset.name
$extractPath = Join-Path $toolsRoot (($asset.name -replace "\.zip$", ""))

if (Test-Path $downloadPath) {
    Remove-Item -Force $downloadPath
}

if (Test-Path $extractPath) {
    Remove-Item -Recurse -Force $extractPath
}

Write-Host "Downloading $($asset.name)..."
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $downloadPath

Write-Host "Extracting archive..."
Expand-Archive -Path $downloadPath -DestinationPath $extractPath -Force

$installedExe = Get-ChildItem -Path $extractPath -Recurse -Filter "mediamtx.exe" | Select-Object -First 1

if (-not $installedExe) {
    throw "Download succeeded, but mediamtx.exe was not found after extraction."
}

Write-Host "MediaMTX installed at $($installedExe.FullName)"
