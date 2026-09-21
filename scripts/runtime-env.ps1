# Dot-source this file so settings remain available to the launching process.
$ErrorActionPreference = 'Stop'
$PressReadyRoot = Split-Path -Parent $PSScriptRoot
$PressReadyTools = Join-Path $PressReadyRoot '.tools'
$PressReadyPython = if ($env:PRESSREADY_PYTHON) { $env:PRESSREADY_PYTHON } else { Join-Path $PressReadyRoot '.venv\Scripts\python.exe' }
if (-not (Test-Path -LiteralPath $PressReadyPython -PathType Leaf)) {
    throw 'Python environment missing. Run scripts/setup.ps1 or set PRESSREADY_PYTHON to a virtual-environment Python.'
}
& $PressReadyPython -B -c "import sys,struct; assert sys.version_info[:2] == (3,12), 'Python 3.12 required'; assert struct.calcsize('P') == 8, '64-bit Python required'; assert sys.prefix != sys.base_prefix, 'A virtual environment is required'"
if ($LASTEXITCODE -ne 0) { throw 'Python runtime validation failed.' }

if (-not $env:WEASYPRINT_DLL_DIRECTORIES) {
    $nativeRoot = Join-Path $PressReadyTools 'native'
    $candidates = @()
    if (Test-Path -LiteralPath $nativeRoot) {
        $candidates += @(Get-ChildItem -LiteralPath $nativeRoot -Filter 'libpango-1.0-0.dll' -Recurse -File | ForEach-Object { $_.DirectoryName })
    }
    if ($env:ProgramFiles) { $candidates += Join-Path $env:ProgramFiles 'Tesseract-OCR' }
    if ($env:SystemDrive) {
        $candidates += Join-Path $env:SystemDrive 'msys64\ucrt64\bin'
        $candidates += Join-Path $env:SystemDrive 'msys64\mingw64\bin'
    }
    $native = $candidates | Where-Object { Test-Path -LiteralPath (Join-Path $_ 'libpango-1.0-0.dll') } | Select-Object -First 1
    if (-not $native) {
        throw 'Native 64-bit Pango is required. Install the MSYS2 UCRT64 Pango package separately, supply .tools/native, or set WEASYPRINT_DLL_DIRECTORIES. Setup does not install system libraries.'
    }
    $env:WEASYPRINT_DLL_DIRECTORIES = $native
}
foreach ($directory in $env:WEASYPRINT_DLL_DIRECTORIES.Split(';')) {
    if (-not (Test-Path -LiteralPath $directory -PathType Container)) { throw "Native DLL directory does not exist: $directory" }
}

if (-not $env:FONTCONFIG_FILE) {
    $fontRoot = Join-Path $PressReadyTools 'fontconfig'
    $fontCache = Join-Path $fontRoot 'cache'
    New-Item -ItemType Directory -Path $fontCache -Force | Out-Null
    [xml]$fontConfig = '<fontconfig><dir/><cachedir/><alias><family>serif</family><prefer><family>Times New Roman</family></prefer></alias><alias><family>sans-serif</family><prefer><family>Arial</family></prefer></alias><alias><family>monospace</family><prefer><family>Courier New</family></prefer></alias></fontconfig>'
    $fontConfig.SelectSingleNode('/fontconfig/dir').InnerText = (Join-Path $env:WINDIR 'Fonts').Replace('\', '/')
    $fontConfig.SelectSingleNode('/fontconfig/cachedir').InnerText = $fontCache.Replace('\', '/')
    $env:FONTCONFIG_FILE = Join-Path $fontRoot 'runtime-fonts.conf'
    $fontConfig.Save($env:FONTCONFIG_FILE)
}
if (-not (Test-Path -LiteralPath $env:FONTCONFIG_FILE -PathType Leaf)) { throw 'FONTCONFIG_FILE does not exist.' }
if (-not $env:FONTCONFIG_PATH) { $env:FONTCONFIG_PATH = Split-Path -Parent $env:FONTCONFIG_FILE }
$env:PIP_CACHE_DIR = Join-Path $PressReadyTools 'pip-cache'
$env:npm_config_cache = Join-Path $PressReadyTools 'npm-cache'
$env:PYTHONDONTWRITEBYTECODE = '1'

if (-not $env:JAVA_EXE) {
    if ($env:JAVA_HOME) {
        $env:JAVA_EXE = Join-Path $env:JAVA_HOME 'bin\java.exe'
    } else {
        $javaRoot = Join-Path $PressReadyTools 'java'
        $localJava = if (Test-Path -LiteralPath $javaRoot) {
            Get-ChildItem -LiteralPath $javaRoot -Filter 'java.exe' -Recurse -File | Sort-Object FullName -Descending | Select-Object -First 1
        }
        if (-not $localJava) { throw 'Portable Java is missing. Run setup.ps1 or set JAVA_EXE/JAVA_HOME.' }
        $env:JAVA_EXE = $localJava.FullName
    }
}
if (-not (Test-Path -LiteralPath $env:JAVA_EXE -PathType Leaf)) { throw 'JAVA_EXE does not exist.' }
$env:JAVA_HOME = Split-Path -Parent (Split-Path -Parent $env:JAVA_EXE)
if (-not $env:EPUBCHECK_JAR) {
    $localJar = if (Test-Path -LiteralPath $PressReadyTools) {
        Get-ChildItem -Path (Join-Path $PressReadyTools 'epubcheck-*\epubcheck.jar') -File -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
    }
    if (-not $localJar) { throw 'EPUBCheck is missing. Run setup.ps1 or set EPUBCHECK_JAR.' }
    $env:EPUBCHECK_JAR = $localJar.FullName
}
if (-not (Test-Path -LiteralPath $env:EPUBCHECK_JAR -PathType Leaf)) { throw 'EPUBCHECK_JAR does not exist.' }
if (-not $env:PRESSREADY_DATA_DIR) { $env:PRESSREADY_DATA_DIR = Join-Path $PressReadyRoot '.pressready' }
