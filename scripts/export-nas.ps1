$ErrorActionPreference = 'Stop'
$sql = @'
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
COPY (
 WITH libs AS (SELECT jsonb_array_elements(payload->'libraries') AS l FROM nas_state WHERE id=1)
 SELECT json_build_object('library',l->>'name','libraryId',i.library_id,'fileId',i.file_id,
 'path',i.path,'extension',COALESCE(i.extension,''),'name',i.metadata->>'name','bytes',COALESCE(i.metadata->>'size','0'))
 FROM nas_index_items i JOIN nas_index_current c ON c.scan_id=i.scan_id AND c.library_id=i.library_id
 JOIN libs ON l->>'id'=i.library_id ORDER BY i.library_id,i.file_id
) TO STDOUT;
COMMIT;
'@
$lines = $sql | ssh -o BatchMode=yes -o ConnectTimeout=10 dmoir@100.84.14.87 'docker exec -i moir-nas-acer-nas-db-1 psql -X -q -U nas_demo -d nas_demo -At -v ON_ERROR_STOP=1'
if ($LASTEXITCODE -ne 0) { throw 'Read-only export failed' }
$records = @($lines | ForEach-Object { $_ | ConvertFrom-Json })
$out = Join-Path $PSScriptRoot '../.local/nas-real.json'
[IO.File]::WriteAllText([IO.Path]::GetFullPath($out), (ConvertTo-Json -InputObject $records -Depth 10 -Compress))
Write-Output "Exported metadata records: $($records.Count)"
