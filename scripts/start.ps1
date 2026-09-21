[CmdletBinding()]
param([switch]$CheckOnly)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'runtime-env.ps1')
Push-Location $PressReadyRoot
try {
    if ($CheckOnly) {
        & $PressReadyPython -B (Join-Path $PSScriptRoot 'check-runtime.py')
    } else {
        $frontend = Join-Path $PressReadyRoot 'dist\index.html'
        if (-not (Test-Path -LiteralPath $frontend -PathType Leaf)) {
            $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
            if (-not $npm) { throw 'Frontend build is missing. Install Node.js with npm and run scripts/setup.ps1.' }
            Write-Host 'Frontend build missing; running npm run build.'
            & $npm.Source run build
            if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed. Run scripts/setup.ps1 to install dependencies.' }
            if (-not (Test-Path -LiteralPath $frontend -PathType Leaf)) { throw 'Build completed without dist/index.html.' }
        }
        Write-Host 'Starting PressReady. Open http://127.0.0.1:8878 when the server is ready. No other terminal is required.'
        & $PressReadyPython -B -m server
    }
    if ($LASTEXITCODE -ne 0) { throw "Backend/runtime check exited with code $LASTEXITCODE." }
} finally {
    Pop-Location
}
