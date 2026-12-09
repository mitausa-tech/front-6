$ErrorActionPreference = 'Continue'
$sp = Join-Path $PSScriptRoot '.tmp'   # privremene datoteke (u .gitignore)
New-Item -ItemType Directory -Force $sp | Out-Null
$root = Split-Path $PSScriptRoot -Parent
$base = 'http://localhost:8080/wp-json'
$rid = Get-Date -Format 'HHmmss'
$script:fails = 0
function Check($name, $ok, $detail = '') { if ($ok) { "PASS  $name  $detail" } else { $script:fails++; "FAIL  $name  $detail" } }

function Req($method, $path, $token = $null, $body = $null) {
  $out = Join-Path $sp 'resp.json'
  $args = @('-s', '-o', $out, '-w', '%{http_code}', '-X', $method, "$base$path")
  if ($token) { $args += @('-H', "Authorization: Bearer $token") }
  if ($null -ne $body) {
    $bf = Join-Path $sp 'body.json'
    [System.IO.File]::WriteAllText($bf, ($body | ConvertTo-Json -Depth 6 -Compress), (New-Object System.Text.UTF8Encoding($false)))
    $args += @('-H', 'Content-Type: application/json', '--data-binary', "@$bf")
  }
  $code = & curl.exe @args
  $raw = Get-Content $out -Raw -Encoding UTF8
  $json = $null; try { $json = $raw | ConvertFrom-Json } catch {}
  [pscustomobject]@{ Code = [int]$code; Json = $json; Raw = $raw }
}
$wpBase = @('run','--rm','--volumes-from','atsiladidogsitter-wordpress-1','--network','atsiladidogsitter_default','--user','33:33','-v',"${sp}:/seed",'-e','WORDPRESS_DB_HOST=db','-e','WORDPRESS_DB_USER=wordpress','-e','WORDPRESS_DB_PASSWORD=wordpress','-e','WORDPRESS_DB_NAME=wordpress','wordpress:cli','wp')
function Wp { docker @wpBase @args 2>&1 }
function PhpRun($code) { [System.IO.File]::WriteAllText("$sp\run.php", "<?php`n$code", (New-Object System.Text.UTF8Encoding($false))); Wp eval-file /seed/run.php }
function M($a, $b) { $r = @{}; foreach ($k in $a.Keys) { $r[$k] = $a[$k] }; foreach ($k in $b.Keys) { $r[$k] = $b[$k] }; $r }
function Login($email, $pw) { Req POST '/jwt-auth/v1/token' $null @{ username = $email; password = $pw } }
function LogToken($email) {
  $log = docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log | Out-String
  $m = [regex]::Matches($log, [regex]::Escape("An: $email") + '[\s\S]*?token=([0-9a-f]{64})')
  if ($m.Count) { $m[$m.Count - 1].Groups[1].Value } else { $null }
}
function Payload($jwt) { $p = $jwt.Split('.')[1].Replace('-','+').Replace('_','/'); while ($p.Length % 4) { $p += '=' }; [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($p)) | ConvertFrom-Json }

$pw1 = 'Test-Passwort-A1'; $pw2 = 'Neues-Passwort-B2'
$em = "reset$rid@test.invalid"

"=== Passwort vergessen ==="
# kupac: registracija + potvrda e-maila
$r = Req POST '/dogsitter/v1/register' $null @{ email = $em; password = $pw1; name = 'Reset Test'; phone = '+43 660 5555555' }
Check 'registracija' ($r.Code -eq 200)
$vt = LogToken $em
$r = Req POST '/dogsitter/v1/verify-email' $null @{ token = $vt }
Check 'e-mail potvrden' ($r.Code -eq 200)
$login = Login $em $pw1
$oldToken = $login.Json.token
Check 'prijava sa starom lozinkom' ($login.Code -eq 200 -and $oldToken)

$mailsBefore = ([regex]::Matches((docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log | Out-String), 'Neues Passwort festlegen')).Count

# generican odgovor: postojeca i nepostojeca adresa
$rKnown = Req POST '/dogsitter/v1/forgot-password' $null @{ email = $em }
$rUnknown = Req POST '/dogsitter/v1/forgot-password' $null @{ email = "nepoznat$rid@test.invalid" }
Check 'forgot: isti odgovor za postojecu i nepostojecu adresu' ($rKnown.Code -eq 200 -and $rUnknown.Code -eq 200 -and $rKnown.Raw -eq $rUnknown.Raw)
$rBad = Req POST '/dogsitter/v1/forgot-password' $null @{ email = 'nije-email' }
Check 'forgot: neispravna adresa isti odgovor' ($rBad.Code -eq 200 -and $rBad.Raw -eq $rKnown.Raw)
$mailsAfter = ([regex]::Matches((docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log | Out-String), 'Neues Passwort festlegen')).Count
Check 'forgot: tocno jedan e-mail (samo za postojecu)' ($mailsAfter -eq $mailsBefore + 1) "prije=$mailsBefore poslije=$mailsAfter"

# rate limit: drugi zahtjev u minuti ne salje novi e-mail
$null = Req POST '/dogsitter/v1/forgot-password' $null @{ email = $em }
$mailsAfter2 = ([regex]::Matches((docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log | Out-String), 'Neues Passwort festlegen')).Count
Check 'forgot: najvise 1 e-mail u minuti' ($mailsAfter2 -eq $mailsAfter)

# token: link u e-mailu, u bazi samo hash
$log = docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log | Out-String
$m = [regex]::Matches($log, [regex]::Escape("An: $em") + '[\s\S]*?passwort-zuruecksetzen\?token=([0-9a-f]{64})')
$rt = $m[$m.Count - 1].Groups[1].Value
Check 'e-mail ima link /passwort-zuruecksetzen?token=' ($rt.Length -eq 64)
$dbHash = (PhpRun ('$u=get_user_by("email","' + $em + '"); echo get_user_meta($u->ID,"ds_reset_hash",true);') | Select-Object -Last 1)
$sha = [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($rt))).Replace('-', '').ToLower()
Check 'baza sadrzi samo sha256 tokena' ($dbHash -eq $sha -and $dbHash -ne $rt)

# reset: los token, kratka lozinka, pa uspjeh
Check 'reset: los token -> 400 invalid_token' ((Req POST '/dogsitter/v1/reset-password' $null @{ token = ('0' * 64); password = $pw2 }).Json.code -eq 'invalid_token')
Check 'reset: nevaljan oblik tokena -> 400' ((Req POST '/dogsitter/v1/reset-password' $null @{ token = 'abc'; password = $pw2 }).Code -eq 400)
Check 'reset: kratka lozinka -> 400 invalid_password' ((Req POST '/dogsitter/v1/reset-password' $null @{ token = $rt; password = 'kratko' }).Json.code -eq 'invalid_password')
Start-Sleep -Seconds 2
$ok = Req POST '/dogsitter/v1/reset-password' $null @{ token = $rt; password = $pw2 }
Check 'reset: uspjeh' ($ok.Code -eq 200)
Check 'reset: token se ne moze iskoristiti dvaput' ((Req POST '/dogsitter/v1/reset-password' $null @{ token = $rt; password = 'Treca-Lozinka-C3' }).Json.code -eq 'invalid_token')
Check 'stara lozinka ne radi' ((Login $em $pw1).Code -ne 200)
$newLogin = Login $em $pw2
Check 'nova lozinka radi' ($newLogin.Code -eq 200)

# stari JWT (izdan prije reseta) vise ne vrijedi
Check 'stari JWT: /me -> 401' ((Req GET '/dogsitter/v1/me' $oldToken).Code -eq 401)
Check 'stari JWT: token/validate -> 403' ((Req POST '/jwt-auth/v1/token/validate' $oldToken).Code -eq 403)
Check 'novi JWT: /me radi' ((Req GET '/dogsitter/v1/me' $newLogin.Json.token).Code -eq 200)
Check 'novi JWT: token/validate radi' ((Req POST '/jwt-auth/v1/token/validate' $newLogin.Json.token).Code -eq 200)

# istek tokena (1 h): rucno postavljen istek u proslost
$null = Req POST '/dogsitter/v1/forgot-password' $null @{ email = $em }   # u minuti: nema novog e-maila (limit)
PhpRun ('$u=get_user_by("email","' + $em + '"); update_user_meta($u->ID,"ds_reset_hash",hash("sha256",str_repeat("ab",32))); update_user_meta($u->ID,"ds_reset_expires",time()-5);') | Out-Null
Check 'reset: istekao token -> invalid_token' ((Req POST '/dogsitter/v1/reset-password' $null @{ token = ('ab' * 32); password = $pw2 }).Json.code -eq 'invalid_token')

# admin ne dobiva reset-mail
$mailsA = ([regex]::Matches((docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log | Out-String), 'Neues Passwort festlegen')).Count
$null = Req POST '/dogsitter/v1/forgot-password' $null @{ email = (Wp option get admin_email | Select-Object -Last 1) }
$mailsB = ([regex]::Matches((docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log | Out-String), 'Neues Passwort festlegen')).Count
Check 'admin: nema reset e-maila preko API-ja' ($mailsA -eq $mailsB)

# ciscenje
Wp user delete (Wp user get $em --field=ID | Select-Object -Last 1) --yes | Out-Null
"=== RESET: neuspjeha $script:fails ==="
if ($script:fails -gt 0) { exit 1 }
