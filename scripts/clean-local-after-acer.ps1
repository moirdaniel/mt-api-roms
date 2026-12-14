$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
if ($root -ne 'C:\Repositorios\apiRoms') { throw 'Unexpected workspace; nothing deleted' }
Set-Location -LiteralPath $root
$health = Invoke-WebRequest -Uri 'http://100.84.14.87:18861/health/ready' -TimeoutSec 15
if ($health.StatusCode -ne 200) { throw 'Acer is not ready; nothing deleted' }
$remote = & ssh -o BatchMode=yes -o ConnectTimeout=12 dmoir@100.84.14.87 'cd /home/dmoir/apiroms-server && node scripts/verify-server-media.mjs'
if ($LASTEXITCODE -ne 0) { throw 'Acer media verification failed; nothing deleted' }
$verified = $remote | ConvertFrom-Json
if ($verified.verified -lt 5094) { throw 'Remote media incomplete; nothing deleted' }

$sourcePaths = @('src','web','test','scripts','docs','deploy','package.json','package-lock.json','Dockerfile','.dockerignore','tsconfig.json','compose.yml','compose.server.yml')
function Source-Digest {
    $rows = foreach ($path in $sourcePaths) {
        Get-ChildItem -LiteralPath $path -File -Recurse -Force | Sort-Object FullName | ForEach-Object {
            $_.FullName.Substring($root.Length) + ':' + (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash
        }
    }
    $bytes = [Text.Encoding]::UTF8.GetBytes(($rows -join "`n"))
    [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes))
}
$beforeDigest = Source-Digest
$beforeFree = (Get-PSDrive C).Free
$targets = @('.local','node_modules','dist') | ForEach-Object {
    $path = Join-Path $root $_
    if (Test-Path -LiteralPath $path) {
        $resolved = (Resolve-Path -LiteralPath $path).Path
        if ($resolved -ne $path -or !$resolved.StartsWith($root + '\',[StringComparison]::OrdinalIgnoreCase)) { throw 'Unsafe cleanup target' }
        if ((Get-Item -LiteralPath $resolved -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Reparse target refused' }
        if (Get-ChildItem -LiteralPath $resolved -Recurse -Force -Attributes ReparsePoint) { throw 'Nested reparse point refused' }
        $resolved
    }
}
$bytesToRemove = ($targets | ForEach-Object { Get-ChildItem -LiteralPath $_ -File -Recurse -Force } | Measure-Object Length -Sum).Sum
$volumes = @('apiroms-lab_lab-mongo','apiroms-lab_lab-downloads')
foreach ($volume in $volumes) {
    $raw = & docker volume inspect $volume
    if ($LASTEXITCODE -ne 0) { throw 'Expected volume missing; inspect manually' }
    $v = ($raw | ConvertFrom-Json)[0]
    if ($v.Labels.'com.docker.compose.project' -ne 'apiroms-lab') { throw 'Unexpected volume owner' }
    $users = @(& docker ps -a --filter "volume=$volume" --format '{{.Names}}')
    if ($users | Where-Object { $_ -notin @('apiroms-lab-api-1','apiroms-lab-mongo-1') }) { throw 'Volume shared with another application' }
}
& docker compose -p apiroms-lab down --volumes
if ($LASTEXITCODE -ne 0) { throw 'Project removal failed; files retained' }
$image = & docker image inspect apiroms-lab-api --format '{{json .}}'
if ($LASTEXITCODE -eq 0) {
    $img = $image | ConvertFrom-Json
    if ($img.Config.Labels.'com.docker.compose.project' -ne 'apiroms-lab') { throw 'Unexpected image owner' }
    if (@(& docker ps -aq --filter "ancestor=$($img.Id)").Count -eq 0) {
        & docker image rm $img.Id
        if ($LASTEXITCODE -ne 0) { throw 'Image removal failed; inspect manually' }
    }
}
foreach ($path in $targets) { Remove-Item -LiteralPath $path -Recurse -Force }
if ((Source-Digest) -ne $beforeDigest) { throw 'Protected source digest changed' }
if (@(& docker ps -aq --filter label=com.docker.compose.project=apiroms-lab).Count -ne 0) { throw 'Containers remain' }
if (@(& docker volume ls -q --filter label=com.docker.compose.project=apiroms-lab).Count -ne 0) { throw 'Volumes remain' }
foreach ($path in $targets) { if (Test-Path -LiteralPath $path) { throw 'Local data remain' } }
$after = Invoke-WebRequest -Uri 'http://100.84.14.87:18861/health/ready' -TimeoutSec 15
if ($after.StatusCode -ne 200) { throw 'Recheck Acer' }
[pscustomobject]@{removedFileBytes=$bytesToRemove;hostDiskFreeBefore=$beforeFree;hostDiskFreeAfter=(Get-PSDrive C).Free;sourceDigest=$beforeDigest;sourcePreserved=$true;removedTargets=$targets;remoteHealthy=$true} | ConvertTo-Json -Compress
