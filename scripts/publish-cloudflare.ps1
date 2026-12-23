$ErrorActionPreference = 'Stop'
$token = (doppler secrets get CLOUDFLARE_API_TOKEN --project ovh_host --config prd --plain).Trim()
$headers = @{Authorization="Bearer $token"}
$account = '9a18faf9d3b51dd93888a6f356737c71'
$zone = '46be903016907b62b50727b387135500'
$hostName = 'api-roms.moir.cl'
$api = "https://api.cloudflare.com/client/v4"
function Cf($method, $path, $body = $null) {
  $args = @{Method=$method;Uri="$api$path";Headers=$headers;ContentType='application/json'}
  if ($null -ne $body) { $args.Body = $body | ConvertTo-Json -Depth 15 -Compress }
  $r = Invoke-RestMethod @args
  if (-not $r.success) { throw 'Cloudflare rejected scoped deployment' }
  return $r.result
}
if (@(Cf GET "/zones/$zone/dns_records?name=$hostName").Count) { throw 'Hostname already exists; review before changing' }
$apps = @(Cf GET "/accounts/$account/access/apps?per_page=200")
if ($apps | Where-Object domain -EQ $hostName) { throw 'Access app exists; review before changing' }
$app = Cf POST "/accounts/$account/access/apps" @{
  name='apiRoms - Catalogo privado';domain=$hostName;type='self_hosted';session_duration='12h';
  allowed_idps=@('84516658-394a-4558-ac9a-980ce7127e05');auto_redirect_to_identity=$false;
  http_only_cookie_attribute=$true;options_preflight_bypass=$false
}
$policy = Cf POST "/accounts/$account/access/apps/$($app.id)/policies" @{
  name='Solo cuentas personales autorizadas';decision='allow';precedence=1;
  include=@(@{email=@{email='moirdaniel@gmail.com'}},@{email=@{email='daniel@moir.cl'}});
  exclude=@();require=@()
}
$tunnel = Cf POST "/accounts/$account/cfd_tunnel" @{name='apiroms-private-acer';config_src='cloudflare'}
$null = Cf PUT "/accounts/$account/cfd_tunnel/$($tunnel.id)/configurations" @{
  config=@{ingress=@(@{hostname=$hostName;service='http://gateway:8080';originRequest=@{access=@{required=$true;teamName='dmoir';audTag=@($app.aud)}}},@{service='http_status:404'});'warp-routing'=@{enabled=$false}}
}
$connectorToken = Cf GET "/accounts/$account/cfd_tunnel/$($tunnel.id)/token"
$payload = @{host=$hostName;token=$connectorToken;accountId=$account;zoneId=$zone;appId=$app.id;policyId=$policy.id;tunnelId=$tunnel.id;audience=$app.aud}
$payload | ConvertTo-Json -Depth 8 -Compress | ssh -o BatchMode=yes dmoir@100.84.14.87 'cd /home/dmoir/apiroms-server && node scripts/setup-public-gateway.mjs'
if ($LASTEXITCODE -ne 0) { throw 'Connector setup failed; DNS was not published' }
$dns = Cf POST "/zones/$zone/dns_records" @{type='CNAME';name=$hostName;content="$($tunnel.id).cfargotunnel.com";proxied=$true;ttl=1}
Write-Output (@{host=$hostName;appId=$app.id;tunnelId=$tunnel.id;dnsId=$dns.id;restrictedEmails=2;newPublishedPorts=0} | ConvertTo-Json -Compress)
