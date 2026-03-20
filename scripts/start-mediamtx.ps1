param(
    [switch]$InstallIfMissing = $true
)

$ErrorActionPreference = "Stop"

function Get-ProjectRoot {
    return (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
}

function Load-DotEnv {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Path
    )

    $values = @{}

    foreach ($line in Get-Content -Path $Path) {
        $trimmed = $line.Trim()

        if (-not $trimmed -or $trimmed.StartsWith("#")) {
            continue
        }

        $parts = $trimmed -split "=", 2

        if ($parts.Count -ne 2) {
            continue
        }

        $name = $parts[0].Trim()
        $value = $parts[1].Trim().Trim("'`"")
        $values[$name] = $value
    }

    return $values
}

function Set-ProcessEnvVar {
    param(
        [string]$Name,
        [string]$Value
    )

    if ([string]::IsNullOrWhiteSpace($Value)) {
        return
    }

    [Environment]::SetEnvironmentVariable($Name, $Value, "Process")
}

function Test-PlaceholderRtspValue {
    param(
        [string]$Value
    )

    if ([string]::IsNullOrWhiteSpace($Value)) {
        return $true
    }

    return $Value -match "camera-\d+-ip" -or $Value -match "username:password@"
}

$projectRoot = Get-ProjectRoot
$envPath = Join-Path $projectRoot ".env"
$configPath = Join-Path $projectRoot "mediamtx.yml"
$installScript = Join-Path $projectRoot "scripts\install-mediamtx.ps1"
$toolsRoot = Join-Path $projectRoot ".tools\mediamtx"
$exe = Get-ChildItem -Path $toolsRoot -Recurse -Filter "mediamtx.exe" -ErrorAction SilentlyContinue | Select-Object -First 1

if (-not (Test-Path $envPath)) {
    throw "Missing .env. Copy .env.example to .env and fill in your RTSP URLs first."
}

if (-not (Test-Path $configPath)) {
    throw "Missing mediamtx.yml at $configPath"
}

if (-not $exe) {
    if (-not $InstallIfMissing) {
        throw "MediaMTX is not installed. Run scripts/install-mediamtx.ps1 first."
    }

    & $installScript
    $exe = Get-ChildItem -Path $toolsRoot -Recurse -Filter "mediamtx.exe" | Select-Object -First 1
}

if (-not $exe) {
    throw "MediaMTX could not be found after installation."
}

$envValues = Load-DotEnv -Path $envPath
Set-ProcessEnvVar -Name "MTX_RTSPTRANSPORTS" -Value "tcp"
Set-ProcessEnvVar -Name "MTX_WEBRTCADDITIONALHOSTS" -Value $envValues["WEBRTC_ADDITIONAL_HOSTS"]

$invalidVariables = @()

for ($index = 1; $index -le 10; $index++) {
    $cameraNumber = "{0:D2}" -f $index
    $streamKey = "CAM${cameraNumber}_RTSP"
    $streamValue = $envValues[$streamKey]

    if (Test-PlaceholderRtspValue -Value $streamValue) {
        $invalidVariables += $streamKey
    }

    Set-ProcessEnvVar -Name "MTX_PATHS_CAM${cameraNumber}_SOURCE" -Value $streamValue
}

if ($invalidVariables.Count -gt 0) {
    $joined = $invalidVariables -join ", "
    throw "The following .env entries still look like placeholders or are empty: $joined. Replace them with real RTSP URLs before starting MediaMTX."
}

Write-Host "Starting MediaMTX with config $configPath"
Write-Host "WebRTC host hint: $([Environment]::GetEnvironmentVariable("MTX_WEBRTCADDITIONALHOSTS", "Process"))"
& $exe.FullName $configPath
