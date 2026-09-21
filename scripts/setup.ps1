[CmdletBinding()]
param(
    [string]$Python = $env:PRESSREADY_BOOTSTRAP_PYTHON,
    [switch]$SkipNpm,
    [switch]$SkipSmoke,
    [switch]$VerifyOnly
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$repo = Split-Path -Parent $PSScriptRoot
$tools = Join-Path $repo '.tools'
$venvPython = Join-Path $repo '.venv\Scripts\python.exe'
$lock = Join-Path $repo 'server\requirements.lock'
if (-not (Test-Path -LiteralPath $lock)) { throw 'server/requirements.lock is required.' }
foreach ($line in Get-Content -LiteralPath $lock) {
    if ($line.Trim() -and -not $line.Trim().StartsWith('#') -and $line -notmatch '^[A-Za-z0-9_.-]+==[A-Za-z0-9_.+!-]+$') {
        throw "Unpinned or unsupported requirement in lock: $line"
    }
}

if (-not $SkipNpm) {
    $node = Get-Command node.exe -ErrorAction SilentlyContinue
    $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $node -or -not $npm) { throw 'Install Node.js 22 or newer with npm separately, or use -SkipNpm for a backend-only setup.' }
    & $node.Source -e "if(Number(process.versions.node.split('.')[0])<22) process.exit(1)"
    if ($LASTEXITCODE -ne 0) { throw 'Node.js 22 or newer is required.' }
    if (-not (Test-Path -LiteralPath (Join-Path $repo 'package-lock.json'))) { throw 'package-lock.json is required for npm ci.' }
}

if (-not (Test-Path -LiteralPath $venvPython)) {
    if ($VerifyOnly) { throw 'Repository .venv is missing; run setup without -VerifyOnly.' }
    if (-not $Python) {
        $launcher = Get-Command py.exe -ErrorAction SilentlyContinue
        if ($launcher) {
            $Python = & $launcher.Source -3.12 -c 'import sys; print(sys.executable)' 2>$null
            if ($LASTEXITCODE -ne 0) { $Python = $null }
        }
        if (-not $Python) {
            foreach ($name in @('python3.12.exe', 'python.exe')) {
                $candidate = Get-Command $name -ErrorAction SilentlyContinue
                if ($candidate) {
                    $found = & $candidate.Source -B -c 'import sys; print(sys.executable) if sys.version_info[:2] == (3,12) else sys.exit(1)' 2>$null
                    if ($LASTEXITCODE -eq 0) { $Python = $found; break }
                }
            }
        }
    }
    if (-not $Python) { throw 'Install standard 64-bit CPython 3.12 separately, or pass -Python with its python.exe path.' }
    & $Python -B -c "import sys,struct,venv; assert sys.version_info[:2] == (3,12), 'Python 3.12 required'; assert struct.calcsize('P') == 8, '64-bit Python required'"
    if ($LASTEXITCODE -ne 0) { throw 'Bootstrap Python must be 64-bit CPython 3.12.' }
    & $Python -B -m venv (Join-Path $repo '.venv')
    if ($LASTEXITCODE -ne 0) { throw 'Could not create the repository virtual environment.' }
}
& $venvPython -B -c "import sys,struct; assert sys.version_info[:2] == (3,12) and struct.calcsize('P') == 8; assert sys.prefix != sys.base_prefix, 'Refusing to install into base Python'"
if ($LASTEXITCODE -ne 0) { throw 'Existing .venv is not a 64-bit Python 3.12 environment. Recreate it explicitly; setup will not delete it.' }

$env:PIP_CACHE_DIR = Join-Path $tools 'pip-cache'
$env:npm_config_cache = Join-Path $tools 'npm-cache'
if (-not $VerifyOnly) {
    & $venvPython -B -m pip --isolated --disable-pip-version-check --require-virtualenv install --cache-dir $env:PIP_CACHE_DIR --only-binary=:all: -r $lock
    if ($LASTEXITCODE -ne 0) { throw 'Installing the exact Python dependency lock failed.' }
    if (-not $SkipNpm) {
        Push-Location $repo
        try {
            & $npm.Source ci --cache $env:npm_config_cache --engine-strict --no-audit --no-fund
            if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
            & $npm.Source run build
            if ($LASTEXITCODE -ne 0) { throw 'npm run build failed.' }
            if (-not (Test-Path -LiteralPath (Join-Path $repo 'dist\index.html') -PathType Leaf)) { throw 'Build completed without dist/index.html.' }
        } finally { Pop-Location }
    }
}

# SHA-256 values are from official Adoptium metadata and the W3C release asset digest.
$archives = @(
    @{
        Name = 'OpenJDK21U-jre_x64_windows_hotspot_21.0.12.1_1.zip'
        Url = 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.12.1%2B1/OpenJDK21U-jre_x64_windows_hotspot_21.0.12.1_1.zip'
        Sha256 = 'd35f31e712f0fcf6ac5a093edc90204fbff22f720ba3950bd09d331d5e621636'
        Destination = Join-Path $tools 'java'
        Marker = Join-Path $tools 'java\jdk-21.0.12.1+1-jre\bin\java.exe'
    },
    @{
        Name = 'epubcheck-5.4.0.zip'
        Url = 'https://github.com/w3c/epubcheck/releases/download/v5.4.0/epubcheck-5.4.0.zip'
        Sha256 = '33350c61038e71dfb3d45a76aed04bf5481e6d5500cb780f6e98db8bbd15a28c'
        Destination = $tools
        Marker = Join-Path $tools 'epubcheck-5.4.0\epubcheck.jar'
    }
)

Add-Type -AssemblyName System.IO.Compression.FileSystem
foreach ($archive in $archives) {
    $downloads = Join-Path $tools 'downloads'
    $zip = Join-Path $downloads $archive.Name
    if (-not (Test-Path -LiteralPath $zip)) {
        if ($VerifyOnly) { throw "Missing verified archive: $zip" }
        New-Item -ItemType Directory -Path $downloads -Force | Out-Null
        $partial = "$zip.partial"
        $oldTls = [Net.ServicePointManager]::SecurityProtocol
        try {
            [Net.ServicePointManager]::SecurityProtocol = $oldTls -bor [Net.SecurityProtocolType]::Tls12
            Invoke-WebRequest -UseBasicParsing -Uri $archive.Url -OutFile $partial
        } finally { [Net.ServicePointManager]::SecurityProtocol = $oldTls }
        if ((Get-FileHash -LiteralPath $partial -Algorithm SHA256).Hash -ne $archive.Sha256) { throw "Downloaded archive checksum mismatch: $partial" }
        Move-Item -LiteralPath $partial -Destination $zip
    }
    if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $archive.Sha256) { throw "Archive checksum mismatch: $zip. Refusing extraction." }
    Write-Host "SHA-256 verified: $($archive.Name)"
    if (-not (Test-Path -LiteralPath $archive.Marker)) {
        if ($VerifyOnly) { throw "Portable tool missing: $($archive.Marker)" }
        # Validate archive paths before allowing filesystem extraction.
        $destination = [IO.Path]::GetFullPath($archive.Destination).TrimEnd('\') + '\'
        $reader = [IO.Compression.ZipFile]::OpenRead($zip)
        try {
            foreach ($entry in $reader.Entries) {
                $target = [IO.Path]::GetFullPath((Join-Path $destination $entry.FullName))
                if (-not $target.StartsWith($destination, [StringComparison]::OrdinalIgnoreCase)) { throw 'Unsafe path in archive.' }
            }
        } finally { $reader.Dispose() }
        Expand-Archive -LiteralPath $zip -DestinationPath $archive.Destination -Force
    }
}

# Setup always verifies the repository environment, never an override elsewhere.
$oldPythonOverride = $env:PRESSREADY_PYTHON
try {
    $env:PRESSREADY_PYTHON = $venvPython
    . (Join-Path $PSScriptRoot 'runtime-env.ps1')
    & $venvPython -B -m pip --isolated --disable-pip-version-check check
    if ($LASTEXITCODE -ne 0) { throw 'Python dependency check failed.' }
    & $venvPython -B (Join-Path $PSScriptRoot 'check-runtime.py') --pins-only
    if ($LASTEXITCODE -ne 0) { throw 'Installed packages do not match server/requirements.lock.' }
    if (-not $SkipSmoke) {
        & $venvPython -B (Join-Path $PSScriptRoot 'check-runtime.py')
        if ($LASTEXITCODE -ne 0) { throw 'Runtime smoke test failed.' }
    }
} finally { $env:PRESSREADY_PYTHON = $oldPythonOverride }
Write-Host 'Runtime setup verified. Run scripts/start.ps1, then open http://127.0.0.1:8878. No other terminal is required.'
