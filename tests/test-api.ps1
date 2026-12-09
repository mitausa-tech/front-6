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

Get-Content "$root\.env" | ForEach-Object { if ($_ -match '^WP_ADMIN_PASSWORD=(.*)$') { $adminPw = $Matches[1] } }
$pwA = 'Test-Passwort-A1'; $pwB = 'Test-Passwort-B1'
$emA = "a$rid@test.invalid"; $emB = "b$rid@test.invalid"

# Stanje prije testa: test ne pretpostavlja praznu bazu, nego usporeduje s onim sto je zatekao.
$leftBefore = 0; foreach ($pt in 'dog','inquiry','day_off') { $leftBefore += [int](Wp post list --post_type=$pt --post_status=any --format=count | Select-Object -Last 1) }
$servicesBefore = ((Req GET '/wp/v2/service?per_page=50').Json | Sort-Object { $_.acf.sort_order } | ForEach-Object { "$($_.acf.service_key)=$($_.acf.price_cents)" }) -join ','

"=== 5.3 registracija ==="
$before = (Wp user list --format=count | Select-Object -Last 1)
$r = Req POST '/dogsitter/v1/register' $null @{ email = "bot$rid@test.invalid"; password = 'x12345678'; name = 'Bot'; website = 'http://spam' }
$after = (Wp user list --format=count | Select-Object -Last 1)
Check 'honeypot: uspjeh, ali bez novog korisnika' ($r.Code -eq 200 -and $before -eq $after) "code=$($r.Code) users $before->$after"
$r = Req POST '/dogsitter/v1/register' $null @{ email = 'nije-mail'; password = 'x12345678'; name = 'X' }
Check 'neispravan e-mail' ($r.Code -eq 400 -and $r.Json.code -eq 'invalid_email') "$($r.Code) $($r.Json.code)"
$r = Req POST '/dogsitter/v1/register' $null @{ email = "short$rid@test.invalid"; password = 'kratko'; name = 'X' }
Check 'prekratka lozinka' ($r.Code -eq 400 -and $r.Json.code -eq 'invalid_password') "$($r.Code) $($r.Json.code)"
$r = Req POST '/dogsitter/v1/register' $null @{ email = $emA; password = $pwA; name = 'Kunde Eins'; phone = '+43 660 1234567'; role = 'administrator' }
Check 'registracija A (s pokusajem role=administrator)' ($r.Code -eq 200 -and $r.Json.success) "code=$($r.Code)"
$r = Req POST '/dogsitter/v1/register' $null @{ email = $emB; password = $pwB; name = 'Kunde Zwei'; phone = '0660/7654321' }
Check 'registracija B' ($r.Code -eq 200)
$r = Req POST '/dogsitter/v1/register' $null @{ email = $emA; password = 'Drugi-Passwort-1'; name = 'Napadac'; phone = '+43 660 1234567' }
Check 'ponovna registracija istog e-maila: isti generican odgovor' ($r.Code -eq 200 -and $r.Json.success)
$rolesA = Wp user get $emA --field=roles
Check 'uloga A je samo customer' ("$rolesA".Trim() -eq 'customer') "$rolesA"
$tokA = LogToken $emA; $tokB = LogToken $emB
Check 'link za potvrdu je u debug.logu' ($tokA -and $tokB)
if ($tokA) {
  Set-Content "$sp\tok.txt" $tokA -Encoding ascii
  $res = PhpRun ('$t = trim(file_get_contents("/seed/tok.txt")); global $wpdb; $n = $wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$wpdb->usermeta} WHERE meta_value LIKE %s", "%" . $t . "%")); $h = $wpdb->get_var($wpdb->prepare("SELECT meta_value FROM {$wpdb->usermeta} WHERE meta_key=%s AND user_id=%d", "ds_verify_hash", get_user_by("email","' + $emA + '")->ID)); echo "plain=$n hashmatch=" . (hash_equals($h, hash("sha256", $t)) ? "yes" : "no");')
  Check 'u bazi nema tokena u cistom obliku; spremljen je sha256 hash' ("$res" -match 'plain=0 hashmatch=yes') "$res"
}

"=== 5.2 JWT ==="
$r = Login $emA $pwA
Check 'prijava kupca A' ($r.Code -eq 200 -and $r.Json.token)
$jA = $r.Json.token
Check 'odgovor ima role=customer i email_verified=false' ($r.Json.role -eq 'customer' -and $r.Json.email_verified -eq $false) "role=$($r.Json.role) ev=$($r.Json.email_verified)"
$pl = Payload $jA
Check 'exp - iat = 604800 (7 dana)' (($pl.exp - $pl.iat) -eq 604800) "diff=$($pl.exp - $pl.iat)"
$ro = Login 'owner' $adminPw
$jO = $ro.Json.token
Check 'admin: role=owner, email_verified=true' ($ro.Json.role -eq 'owner' -and $ro.Json.email_verified -eq $true) "role=$($ro.Json.role)"

"=== 5.3 /me, potvrda ==="
$r = Req GET '/dogsitter/v1/me' $jA
Check '/me prije potvrde' ($r.Code -eq 200 -and $r.Json.email_verified -eq $false -and $r.Json.role -eq 'customer')
$r = Req GET '/dogsitter/v1/me'
Check '/me bez tokena = 401' ($r.Code -eq 401) "$($r.Code)"
$r = Req POST '/dogsitter/v1/verify-email' $null @{ token = ('0' * 64) }
Check 'verify s pogresnim tokenom = 400' ($r.Code -eq 400 -and $r.Json.code -eq 'invalid_token')
$r = Req POST '/dogsitter/v1/resend-verification' $jA
Check 'resend odmah nakon registracije = 429' ($r.Code -eq 429) "$($r.Code)"

"=== 5.4 test 1: e-mail nije potvrden ==="
$svc = (Req GET '/wp/v2/service?per_page=20').Json
$sid = @{}; foreach ($s in $svc) { $sid[$s.acf.service_key] = $s.id }
$r = Req POST '/dogsitter/v1/my/inquiries' $jA @{ dog_id = 1; service_id = $sid['MEET_AND_GREET']; start_at = '2027-03-01 10:00' }
Check '#1 e-mail nepotvrden -> 403 email_not_verified' ($r.Code -eq 403 -and $r.Json.code -eq 'email_not_verified') "$($r.Code) $($r.Json.code)"

$r = Req POST '/dogsitter/v1/verify-email' $null @{ token = $tokA }
Check 'verify A' ($r.Code -eq 200)
$r = Req POST '/dogsitter/v1/verify-email' $null @{ token = $tokA }
Check 'ponovna upotreba tokena = 400' ($r.Code -eq 400)
$r = Req POST '/dogsitter/v1/verify-email' $null @{ token = $tokB }
$jA = (Login $emA $pwA).Json.token; $jB = (Login $emB $pwB).Json.token
$r = Req GET '/dogsitter/v1/me' $jA
Check '/me nakon potvrde: email_verified=true' ($r.Json.email_verified -eq $true)

"=== 5.4 psi ==="
$r = Req POST '/dogsitter/v1/my/dogs' $jA @{ name = 'Rex'; birth_year = 2020; breed = 'Mix'; sex = 'male'; neutered = $true; size = 'mittel'; vaccinated_until = '2027-05-01'; meet_and_greet_done = $true; compatible_with_meda = 'yes'; owner_notes = 'HACK' }
Check 'kreiranje psa A1' ($r.Code -eq 201 -and $r.Json.name -eq 'Rex') "$($r.Code)"
$dogA = $r.Json.id
Check 'polja samo-owner su ignorirana pri POST' (-not $r.Json.meet_and_greet_done -and $r.Json.compatible_with_meda -eq 'pending') "mg=$($r.Json.meet_and_greet_done) c=$($r.Json.compatible_with_meda)"
Check 'odgovor nema owner_notes' (-not ($r.Raw -match 'owner_notes'))
$dogA2 = (Req POST '/dogsitter/v1/my/dogs' $jA @{ name = 'Luna'; sex = 'female' }).Json.id
$dogB = (Req POST '/dogsitter/v1/my/dogs' $jB @{ name = 'Bello' }).Json.id
$r = Req PUT "/dogsitter/v1/my/dogs/$dogA" $jA @{ breed = 'Labrador'; meet_and_greet_done = $true; compatible_with_meda = 'yes'; owner_notes = 'HACK2' }
Check 'PUT vlastitog psa: breed se mijenja, owner polja ne' ($r.Code -eq 200 -and $r.Json.breed -eq 'Labrador' -and -not $r.Json.meet_and_greet_done) "$($r.Code)"
$r = Req PUT "/dogsitter/v1/my/dogs/$dogA" $jB @{ breed = 'X' }
Check 'PUT tudjeg psa = 404' ($r.Code -eq 404) "$($r.Code)"
$r = Req PUT "/dogsitter/v1/my/dogs/$dogA" $jA @{ sex = 'cat' }
Check 'nevaljan sex = 400' ($r.Code -eq 400)
$r = Req GET '/dogsitter/v1/my/dogs' $jB
Check 'B vidi samo svog psa' ($r.Json.Count -eq 1 -and $r.Json[0].id -eq $dogB)
$r = Req GET '/dogsitter/v1/my/dogs' $jO
Check 'owner (nije customer) na /my/dogs = 403' ($r.Code -eq 403)
$r = Req GET '/dogsitter/v1/my/dogs'
Check 'anonimno /my/dogs = 401' ($r.Code -eq 401)

"=== owner priprema: upoznavanje za A1, owner_notes, neradni dan ==="
PhpRun "update_field('field_meet_and_greet_done', 1, $dogA); update_field('field_compatible_with_meda', 'yes', $dogA); update_field('field_owner_notes', 'TAJNA-BILJESKA', $dogA); echo 'ok';" | Out-Null
$r = Req POST '/wp/v2/day_off' $jO @{ title = 'Test frei'; status = 'publish'; acf = @{ date_from = '2027-03-20'; date_to = '2027-03-22' } }
Check 'owner stvara day_off preko REST-a (status mora biti private)' ($r.Code -eq 201 -and $r.Json.status -eq 'private') "$($r.Code) status=$($r.Json.status) from=$($r.Json.acf.date_from)"
$dayOffId = $r.Json.id
$r = Req GET '/dogsitter/v1/my/dogs' $jA
$d = $r.Json | Where-Object { $_.id -eq $dogA }
Check 'kupac vidi meet_and_greet_done=true, ali nikad owner_notes' ($d.meet_and_greet_done -eq $true -and -not ($r.Raw -match 'owner_notes|TAJNA'))

"=== 5.4 POST /my/inquiries ==="
$ok = @{ dog_id = $dogA; service_id = $sid['WALK']; start_at = '2027-03-01 10:00'; end_at = '2027-03-01 11:00'; message = 'Hallo' }
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ dog_id = $dogB })
Check '#2 pas drugog kupca -> odbijeno (400 invalid_dog)' ($r.Code -eq 400 -and $r.Json.code -eq 'invalid_dog') "$($r.Code) $($r.Json.code)"
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ service_id = 999999 })
Check '#3a nepostojeca usluga -> odbijeno' ($r.Code -eq 400 -and $r.Json.code -eq 'invalid_service') "$($r.Code) $($r.Json.code)"
PhpRun "update_field('field_is_active', 0, $($sid['VET_VISIT'])); echo 'ok';" | Out-Null
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ service_id = $sid['VET_VISIT'] })
Check '#3b neaktivna usluga -> odbijeno' ($r.Code -eq 400 -and $r.Json.code -eq 'invalid_service') "$($r.Code) $($r.Json.code)"
PhpRun "update_field('field_is_active', 1, $($sid['VET_VISIT'])); echo 'ok';" | Out-Null
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ dog_id = $dogA2 })
Check '#4 pas bez upoznavanja, usluga WALK -> 409 meet_and_greet_required' ($r.Code -eq 409 -and $r.Json.code -eq 'meet_and_greet_required') "$($r.Code) $($r.Json.code)"
PhpRun "update_field('field_meet_and_greet_done', 1, $dogA2); update_field('field_compatible_with_meda', 'no', $dogA2); echo 'ok';" | Out-Null
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ dog_id = $dogA2 })
Check '#4b upoznato, ali compatible=no -> 409' ($r.Code -eq 409 -and $r.Json.code -eq 'meet_and_greet_required')
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ dog_id = $dogA2; service_id = $sid['MEET_AND_GREET'] })
Check '#4c MEET_AND_GREET za psa bez upoznavanja je dopusten' ($r.Code -eq 201) "$($r.Code) $($r.Json.code)"
$mgInq = $r.Json.id
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ start_at = '2026-01-01 10:00'; end_at = '2026-01-01 11:00' })
Check '#5a datum u proslosti -> odbijeno' ($r.Code -eq 400 -and $r.Json.code -eq 'dates_in_past') "$($r.Code) $($r.Json.code)"
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ start_at = 'sutra' })
Check '#5b nevaljan datum -> odbijeno' ($r.Code -eq 400 -and $r.Json.code -eq 'invalid_dates')
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ start_at = '2027-03-05 10:00'; end_at = '2027-03-04 10:00' })
Check '#5c kraj prije pocetka -> odbijeno' ($r.Code -eq 400 -and $r.Json.code -eq 'invalid_dates')
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ start_at = '2027-03-21 10:00'; end_at = '2027-03-21 11:00' })
Check '#5d neradni dan -> odbijeno (409 day_off)' ($r.Code -eq 409 -and $r.Json.code -eq 'day_off') "$($r.Code) $($r.Json.code)"
$r = Req POST '/dogsitter/v1/my/inquiries' $jA (M $ok @{ start_at = '2027-03-19 10:00'; end_at = '2027-03-23 10:00' })
Check '#5e raspon koji pokriva neradni dan -> odbijeno' ($r.Code -eq 409 -and $r.Json.code -eq 'day_off')
$r = Req POST '/dogsitter/v1/my/inquiries' $jA $ok
Check '#6 ispravan upit -> 201' ($r.Code -eq 201) "$($r.Code) $($r.Json.code)"
$inq = $r.Json
Check '#6 status=neu, price_cents_snapshot=1800' ($inq.status -eq 'neu' -and $inq.price_cents_snapshot -eq 1800) "status=$($inq.status) snap=$($inq.price_cents_snapshot)"
$post = (Wp post get $inq.id --field=post_status | Select-Object -Last 1)
Check '#6 post_status u bazi = private' ("$post".Trim() -eq 'private') "$post"
Check '#6 odgovor nema owner_note' (-not ($r.Raw -match 'owner_note'))
$r = Req GET '/dogsitter/v1/my/inquiries' $jB
Check 'B ne vidi upite od A' ($r.Json.Count -eq 0)
$r = Req GET '/dogsitter/v1/my/inquiries' $jA
Check 'A vidi svoja 2 upita' ($r.Json.Count -eq 2) "n=$($r.Json.Count)"

"=== 5.1 zastita s tokenom kupca (kupac sad ima privatnog psa i upit) ==="
$u = Req GET '/wp/v2/inquiry' $jA
Check 'kupac GET /wp/v2/inquiry -> []' ($u.Code -eq 200 -and $u.Raw.Trim() -eq '[]') "$($u.Code) $($u.Raw.Substring(0,[Math]::Min(40,$u.Raw.Length)))"
$u = Req GET '/wp/v2/dog' $jA
Check 'kupac GET /wp/v2/dog -> []' ($u.Code -eq 200 -and $u.Raw.Trim() -eq '[]')
$u = Req GET '/wp/v2/inquiry?status=private' $jA
Check 'kupac GET /wp/v2/inquiry?status=private -> odbijeno, bez podataka' ($u.Code -in 400,401,403 -and -not ($u.Raw -match 'price_cents')) "$($u.Code)"
$u = Req GET "/wp/v2/inquiry/$($inq.id)" $jA
Check 'kupac GET vlastitog upita preko /wp/v2 -> 403' ($u.Code -eq 403) "$($u.Code)"
$u = Req GET "/wp/v2/dog/$dogA" $jA
Check 'kupac GET vlastitog psa preko /wp/v2 -> 403 (nema owner_notes)' ($u.Code -eq 403 -and -not ($u.Raw -match 'TAJNA')) "$($u.Code)"
$u = Req POST '/wp/v2/dog' $jA @{ title = 'X'; status = 'publish' }
Check 'kupac POST /wp/v2/dog -> odbijeno' ($u.Code -eq 403) "$($u.Code)"
$u = Req PUT "/wp/v2/dog/$dogA" $jA @{ title = 'Hack' }
Check 'kupac PUT /wp/v2/dog/{id} -> odbijeno' ($u.Code -eq 403) "$($u.Code)"
$u = Req DELETE "/wp/v2/inquiry/$($inq.id)" $jA
Check 'kupac DELETE /wp/v2/inquiry/{id} -> odbijeno' ($u.Code -eq 403) "$($u.Code)"
$u = Req GET '/wp/v2/day_off' $jA
Check 'kupac GET /wp/v2/day_off -> []' ($u.Raw.Trim() -eq '[]')
foreach ($p in '/wp/v2/users', '/wp/v2/Users', '/wp/v2/users/me', '/wp/v2/USERS/1') {
  $u = Req GET $p $jA; Check "kupac GET $p -> 403" ($u.Code -eq 403) "$($u.Code)"
}
$rr = & curl.exe -s -o NUL -w '%{http_code}' -H "Authorization: Bearer $jA" 'http://localhost:8080/?rest_route=/wp/v2/users'
Check 'kupac ?rest_route=/wp/v2/users -> 403' ($rr -eq '403') "$rr"
$u = Req POST '/wp/v2/users/me' $jA @{ email = "evil$rid@test.invalid" }
Check 'kupac POST /wp/v2/users/me (promjena e-maila) -> 403' ($u.Code -eq 403) "$($u.Code)"
$u = Req POST '/wp/v2/users/me' $jA @{ roles = @('administrator') }
Check 'kupac POST /wp/v2/users/me (roles) -> 403' ($u.Code -eq 403) "$($u.Code)"
$emailNow = (Wp user get $emA --field=user_email | Select-Object -Last 1)
Check 'e-mail kupca nije promijenjen' ("$emailNow".Trim() -eq $emA)
foreach ($p in '/wp/v2/users', '/wp/v2/Users', '/wp/v2/users/1') {
  $u = Req GET $p; Check "anonimno GET $p -> 401" ($u.Code -eq 401) "$($u.Code)"
}
foreach ($p in 'dog', 'inquiry', 'day_off') { $u = Req GET "/wp/v2/$p"; Check "anonimno GET /wp/v2/$p -> []" ($u.Raw.Trim() -eq '[]') }
$u = Req GET "/wp/v2/inquiry/$($inq.id)"; Check 'anonimno GET /wp/v2/inquiry/{id} -> 401' ($u.Code -eq 401) "$($u.Code)"
$u = Req POST '/wp/v2/inquiry' $null @{ title = 'x' }; Check 'anonimno POST /wp/v2/inquiry -> 401' ($u.Code -eq 401) "$($u.Code)"
$u = Req GET '/wp/v2/users' $jO; Check 'admin GET /wp/v2/users -> 200' ($u.Code -eq 200)
$u = Req GET '/wp/v2/inquiry?status=private' $jO; Check 'admin vidi privatne upite' ($u.Code -eq 200 -and $u.Json.Count -ge 2) "n=$($u.Json.Count)"
$aa = & curl.exe -s -o NUL -w '%{http_code}' 'http://localhost:8080/?author=1'
Check '/?author=1 ne otkriva autora (nije 301/302)' ($aa -notin '301', '302') "$aa"
$wa = & curl.exe -s -o NUL -w '%{http_code}' -H "Authorization: Bearer $jA" 'http://localhost:8080/wp-admin/'
Check 'wp-admin sa JWT-om kupca nije dostupan (nema sesije -> preusmjeravanje na login)' ($wa -in '302', '301') "$wa"

"=== otkazivanje ==="
$r = Req POST "/dogsitter/v1/my/inquiries/$($inq.id)/cancel" $jB
Check 'B otkazuje upit od A -> 404' ($r.Code -eq 404) "$($r.Code)"
$r = Req POST "/dogsitter/v1/my/inquiries/$($inq.id)/cancel" $jA
Check 'A otkazuje svoj upit -> storniert' ($r.Code -eq 200 -and $r.Json.status -eq 'storniert') "$($r.Code) $($r.Json.status)"
$r = Req POST "/dogsitter/v1/my/inquiries/$($inq.id)/cancel" $jA
Check 'ponovno otkazivanje -> 409' ($r.Code -eq 409)

"=== 5.5 e-mailovi + dostupnost ==="
$log = docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log | Out-String
Check 'e-mail vlasnici za novi upit u logu' ($log -match 'Betreff: Neue Anfrage')
$st = (Req GET '/wp/v2/inquiry_status' $jO).Json
$conf = ($st | Where-Object { $_.slug -eq 'bestaetigt' }).id
$r = Req POST "/wp/v2/inquiry/$mgInq" $jO @{ inquiry_status = @($conf) }
Check 'owner mijenja status upita (REST)' ($r.Code -eq 200) "$($r.Code)"
$log = docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log | Out-String
Check 'e-mail kupcu pri promjeni statusa u logu' ($log -match [regex]::Escape("An: $emA") + '[^\n]*Betreff: Ihre Anfrage')
$r = Req GET '/dogsitter/v1/availability?from=2027-03-01&to=2027-03-31'
Check 'availability: neradni dani (barem dani ovog testa)' ($r.Code -eq 200 -and (@('2027-03-20','2027-03-21','2027-03-22') | Where-Object { $r.Json.days_off -notcontains $_ }).Count -eq 0) "$($r.Json.days_off -join ',')"
Check 'availability: potvrdjeni termin (barem termin ovog testa)' ($r.Json.booked -contains '2027-03-01') "$($r.Json.booked -join ',')"
Check 'availability: samo ocekivani kljucevi, bez osobnih podataka' ((($r.Json.PSObject.Properties.Name | Sort-Object) -join ',') -eq 'booked,days_off,from,to' -and -not ($r.Raw -match 'test\.invalid|Rex|Kunde|"id"'))
$r = Req GET '/dogsitter/v1/availability?from=2027-03-01&to=2029-01-01'; Check 'availability: prevelik raspon = 400' ($r.Code -eq 400)
$r = Req GET '/dogsitter/v1/availability?from=bla&to=x'; Check 'availability: nevaljan = 400' ($r.Code -eq 400)

"=== izmjena psa ponistava upoznavanje ==="
# Poseban pas, da provjere iznad ne ovise o ovima. Odobrenje ide preko REST-a, isto kao iz dashboarda.
$base1 = @{ name = 'Max & Moritz'; breed = 'Dackel'; sex = 'female'; size = 'klein'; neutered = $false; birth_year = 2020; vaccinated_until = '2027-05-01'; health_notes = "Zeile 1`nZeile 2"; behavior_notes = '' }
$dogC = (Req POST '/dogsitter/v1/my/dogs' $jA $base1).Json.id
function Approve($id, $compat = 'yes') { Req POST "/wp/v2/dog/$id" $jO @{ acf = @{ meet_and_greet_done = $true; compatible_with_meda = $compat } } }
function MyDog($id) { (Req GET '/dogsitter/v1/my/dogs' $jA).Json | Where-Object { $_.id -eq $id } }
Approve $dogC | Out-Null
$d = MyDog $dogC
Check 'vlasnica odobrava preko REST-a (to ne ponistava samo sebe)' ($d.meet_and_greet_done -eq $true -and $d.compatible_with_meda -eq 'yes')
$r = Req PUT "/dogsitter/v1/my/dogs/$dogC" $jA $base1
Check 'spremanje bez ikakve promjene: odobrenje ostaje' ($r.Code -eq 200 -and $r.Json.meet_and_greet_done -eq $true -and $r.Json.compatible_with_meda -eq 'yes') "$($r.Code) mg=$($r.Json.meet_and_greet_done) c=$($r.Json.compatible_with_meda)"
$r = Req PUT "/dogsitter/v1/my/dogs/$dogC" $jA @{ name = 'Anderer Hund'; size = 'gross'; birth_year = 1800 }
$d = MyDog $dogC
Check 'odbijen zahtjev (kriva godina) ne mijenja ni ime ni velicinu' ($r.Code -eq 400 -and $d.name -notmatch 'Anderer' -and $d.size -eq 'klein' -and $d.meet_and_greet_done -eq $true) "$($r.Code) name=$($d.name) size=$($d.size)"
$changes = @(
  @{ name = 'Rex' }, @{ breed = 'Kangal' }, @{ sex = 'male' }, @{ size = 'gross' }, @{ neutered = $true },
  @{ birth_year = 2019 }, @{ vaccinated_until = '2028-05-01' }, @{ health_notes = 'neu' }, @{ behavior_notes = 'neu' }
)
foreach ($c in $changes) {
  Approve $dogC | Out-Null
  $r = Req PUT "/dogsitter/v1/my/dogs/$dogC" $jA $c
  Check "izmjena polja $($c.Keys) ponistava upoznavanje" ($r.Code -eq 200 -and $r.Json.meet_and_greet_done -eq $false -and $r.Json.compatible_with_meda -eq 'pending') "$($r.Code) mg=$($r.Json.meet_and_greet_done) c=$($r.Json.compatible_with_meda)"
}
$walk = @{ dog_id = $dogC; service_id = $sid['WALK']; start_at = '2027-04-01 10:00' }
$r = Req POST '/dogsitter/v1/my/inquiries' $jA $walk
Check 'nakon izmjene: Gassi -> 409 meet_and_greet_required' ($r.Code -eq 409 -and $r.Json.code -eq 'meet_and_greet_required') "$($r.Code) $($r.Json.code)"
Approve $dogC 'no' | Out-Null
$r = Req PUT "/dogsitter/v1/my/dogs/$dogC" $jA @{ breed = 'Pudel' }
Check 'ocjena "no" ostaje i nakon izmjene' ($r.Json.compatible_with_meda -eq 'no' -and $r.Json.meet_and_greet_done -eq $false) "c=$($r.Json.compatible_with_meda)"

"=== otkazivanje: e-mail vlasnici, otkazan upit je konacan ==="
function MailLog { docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log | Out-String }
function StatusMails { [regex]::Matches((MailLog), [regex]::Escape("An: $emA") + ' \| Betreff: Ihre Anfrage').Count }
function CancelMails { [regex]::Matches((MailLog), 'Betreff: Anfrage storniert\r?\n[^\r\n]*' + [regex]::Escape($emA)).Count }
function StatusOf($id) { ((Req GET '/dogsitter/v1/my/inquiries' $jA).Json | Where-Object { $_.id -eq $id }).status }
$termId = @{}; foreach ($t in $st) { $termId[$t.slug] = $t.id }
Approve $dogC | Out-Null
$open = (Req POST '/dogsitter/v1/my/inquiries' $jA $walk).Json.id
$booked = (Req POST '/dogsitter/v1/my/inquiries' $jA (M $walk @{ start_at = '2027-04-02 10:00' })).Json.id
Req POST "/wp/v2/inquiry/$booked" $jO @{ inquiry_status = @($termId['bestaetigt']) } | Out-Null
$n = CancelMails
Req POST "/dogsitter/v1/my/inquiries/$open/cancel" $jA | Out-Null
Check 'otkazivanje otvorenog upita: e-mail vlasnici' ((CancelMails) -eq $n + 1) "$n -> $(CancelMails)"
Req POST "/dogsitter/v1/my/inquiries/$booked/cancel" $jA | Out-Null
$log = MailLog
Check 'otkazivanje potvrdjenog termina: e-mail s upozorenjem i de-AT datumom' ((CancelMails) -eq $n + 2 -and $log -match 'Beginn: 02\.04\.2027, 10:00' -and $log -match 'bereits best')
$mails = StatusMails
foreach ($to in 'bestaetigt', 'neu', 'abgelehnt', 'erledigt') {
  $r = Req POST "/wp/v2/inquiry/$open" $jO @{ inquiry_status = @($termId[$to]) }
  Check "otkazan upit -> $to preko REST-a = 409 inquiry_cancelled" ($r.Code -eq 409 -and $r.Json.code -eq 'inquiry_cancelled' -and (StatusOf $open) -eq 'storniert') "$($r.Code) $($r.Json.code)"
}
$r = Req POST "/wp/v2/inquiry/$open" $jO @{ inquiry_status = @() }
Check 'otkazan upit: ni uklanjanje statusa nije moguce' ($r.Code -eq 409 -and (StatusOf $open) -eq 'storniert') "$($r.Code)"
$r = Req POST "/wp/v2/inquiry/$open" $jO @{ inquiry_status = @($termId['storniert']) }
Check 'otkazan upit: isti status (npr. uz izmjenu napomene) je dopusten' ($r.Code -eq 200) "$($r.Code)"
Check 'otkazan upit: odbijeni REST zahtjevi ne salju kupcu e-mail' ((StatusMails) -eq $mails) "$mails -> $(StatusMails)"
# Mimo REST-a (wp-admin, WP-CLI). CLI kontejner ne pise e-mailove u log, pa se broje filterom u istom pozivu.
# CONTROL je obican upit: pokazuje da brojac zaista vidi e-mail kad promjena prodje.
$control = (Req POST '/dogsitter/v1/my/inquiries' $jA (M $walk @{ start_at = '2027-04-03 10:00' })).Json.id
$php = @'
$mails = 0;
add_filter( 'pre_wp_mail', function () use ( &$mails ) { $mails++; return true; }, 99 );
foreach ( array( false, true ) as $append ) {
	wp_set_object_terms( CANCELLED_ID, 'bestaetigt', 'inquiry_status', $append );
	echo implode( ',', wp_get_object_terms( CANCELLED_ID, 'inquiry_status', array( 'fields' => 'slugs' ) ) ) . ';';
}
echo 'mails=' . $mails;
wp_set_object_terms( CONTROL_ID, 'bestaetigt', 'inquiry_status' );
echo ' control=' . $mails;
'@
$res = "$(PhpRun ($php -creplace 'CANCELLED_ID', $open -creplace 'CONTROL_ID', $control))"
Check 'otkazan upit: mimo REST-a (zamjena i dodavanje statusa) ostaje storniert, bez e-maila' ($res -match 'storniert;storniert;mails=0 control=1') $res

"=== prikaz (& u imenima), datumi u e-mailu, brisanje neobaveznih polja, vremenska zona ==="
# WordPress sprema "&" kao "&amp;" (naslov psa kupca, ime korisnika); API i e-mailovi moraju vracati obican tekst.
$emC = "c$rid@test.invalid"; $pwC = 'Test-Passwort-C1'
Req POST '/dogsitter/v1/register' $null @{ email = $emC; password = $pwC; name = 'Anna & Bert'; phone = '+43 660 1111111' } | Out-Null
$r = Login $emC $pwC
Check 'prijava: user_display_name je obican tekst' ($r.Json.user_display_name -eq 'Anna & Bert') "$($r.Json.user_display_name)"
$me = Req GET '/dogsitter/v1/me' $r.Json.token
Check '/me: display_name je obican tekst' ($me.Json.display_name -eq 'Anna & Bert') "$($me.Json.display_name)"
Check 'e-mail za potvrdu: ime je obican tekst' ((MailLog) -match ('An: ' + [regex]::Escape($emC) + '[^\r\n]*\r?\nHallo Anna & Bert,'))
$r = Req POST '/dogsitter/v1/my/dogs' $jA @{ name = 'Tom & Jerry'; breed = 'Mix'; sex = 'male'; size = 'mittel'; neutered = $true; birth_year = 2018; vaccinated_until = '2027-06-01' }
$dogD = $r.Json.id
Check 'pas: ime s & je obican tekst (POST)' ($r.Code -eq 201 -and $r.Json.name -eq 'Tom & Jerry') "$($r.Json.name)"
Check 'pas: ime s & je obican tekst (popis)' ((MyDog $dogD).name -eq 'Tom & Jerry')
Approve $dogD | Out-Null
$pat = 'Betreff: Neue Anfrage\r?\nEs ist eine neue Anfrage eingegangen:\r?\n\r?\n[^\r\n]*Tom & Jerry\r?\nBeginn: 05\.04\.2027, 10:00\r?\nEnde: 05\.04\.2027, 11:30'
$n = [regex]::Matches((MailLog), $pat).Count
$r = Req POST '/dogsitter/v1/my/inquiries' $jA @{ dog_id = $dogD; service_id = $sid['WALK']; start_at = '2027-04-05 10:00'; end_at = '2027-04-05 11:30' }
Check 'e-mail "Neue Anfrage": naslov s obicnim & i datumi u de-AT obliku' ($r.Code -eq 201 -and [regex]::Matches((MailLog), $pat).Count -eq $n + 1) "$($r.Code)"
$r = Req PUT "/dogsitter/v1/my/dogs/$dogD" $jA @{ breed = 'Beagle' }
Check 'izostavljena polja ostaju (godina, cijepljenje, velicina)' ($r.Code -eq 200 -and $r.Json.birth_year -eq 2018 -and $r.Json.vaccinated_until -match '2027' -and $r.Json.size -eq 'mittel') "$($r.Code) $($r.Json.birth_year) $($r.Json.vaccinated_until) $($r.Json.size)"
$r = Req PUT "/dogsitter/v1/my/dogs/$dogD" $jA @{ birth_year = ''; vaccinated_until = ''; size = '' }
Check 'prazna vrijednost brise godinu, cijepljenje i velicinu' ($r.Code -eq 200 -and $null -eq $r.Json.birth_year -and -not $r.Json.vaccinated_until -and -not $r.Json.size) "$($r.Code) y=$($r.Json.birth_year) v=$($r.Json.vaccinated_until) s=$($r.Json.size)"
$d = MyDog $dogD
Check 'brisanje je trajno (popis)' ($null -eq $d.birth_year -and -not $d.vaccinated_until -and -not $d.size -and $d.name -eq 'Tom & Jerry')
Check 'brisanje polja poništava upoznavanje' ($d.meet_and_greet_done -eq $false -and $d.compatible_with_meda -eq 'pending')
# Svjeza instalacija ima timezone_string = "" i gmt_offset = 0 (UTC). Opcije se privremeno vracaju na to stanje (izravno u bazi), pa natrag.
$php = @'
global $wpdb;
$get = function ( $n ) use ( $wpdb ) { return $wpdb->get_var( $wpdb->prepare( "SELECT option_value FROM {$wpdb->options} WHERE option_name = %s", $n ) ); };
$set = function ( $n, $v ) use ( $wpdb ) { $wpdb->update( $wpdb->options, array( 'option_value' => $v ), array( 'option_name' => $n ) ); wp_cache_delete( 'alloptions', 'options' ); wp_cache_delete( $n, 'options' ); };
$tz = $get( 'timezone_string' ); $off = $get( 'gmt_offset' );
$set( 'timezone_string', '' ); $set( 'gmt_offset', '0' );
echo 'zadano=' . wp_timezone_string();
$set( 'timezone_string', 'UTC' );
echo ' odabrano=' . wp_timezone_string();
$set( 'timezone_string', $tz ); $set( 'gmt_offset', $off );
'@
$tz = "$(PhpRun $php)"
Check 'vremenska zona: zadano Europe/Vienna, a ručni odabir (UTC) se poštuje' ($tz -match 'zadano=Europe/Vienna odabrano=UTC') $tz

"=== ogranicenja, opoziv tokena, brisanje korisnika, XML-RPC ==="
# Svaka provjera koristi vlastitog probnog korisnika, pa ne ovisi o stanju iznad. Svi su @test.invalid i brišu se na kraju.
$tmpMails = @()
function NewUser($tag, $verify = $true) {
  $em = "$tag$rid@test.invalid"; $pw = "Test-Passwort-$($tag.ToUpper())1"
  Req POST '/dogsitter/v1/register' $null @{ email = $em; password = $pw; name = "Test $tag"; phone = '+43 660 2222222' } | Out-Null
  $script:tmpMails += $em
  if ($verify) { PhpRun ('update_user_meta( get_user_by( "email", "' + $em + '" )->ID, "ds_email_verified", "1" ); echo "ok";') | Out-Null }
  [pscustomobject]@{ Email = $em; Pw = $pw; Token = (Login $em $pw).Json.token }
}
function UserPhp($em, $code) { "$(PhpRun ('$uid = get_user_by( "email", "' + $em + '" )->ID; ' + $code))" }

# Ime pri registraciji: bez poveznica i oznaka
foreach ($bad in 'Evil http://x.example', 'www.spam.at', 'spam.example', 'Anna@example.at', 'x{y}') {
  $r = Req POST '/dogsitter/v1/register' $null @{ email = "bad$rid@test.invalid"; password = 'Test-Passwort-X1'; name = $bad; phone = '+43 660 3333333' }
  Check "ime '$bad' -> 400 invalid_name" ($r.Code -eq 400 -and $r.Json.code -eq 'invalid_name') "$($r.Code) $($r.Json.code)"
}
$r = Req POST '/dogsitter/v1/register' $null @{ email = "n1$rid@test.invalid"; password = 'Test-Passwort-X1'; name = "Mag. Anna-Lena O'Brien (Müller)"; phone = '+43 660 4444444' }
$tmpMails += "n1$rid@test.invalid"
Check 'ime s točkom, crticom, apostrofom, umlautom i zagradama je dopušteno' ($r.Code -eq 200 -and "$(Wp user get "n1$rid@test.invalid" --field=ID | Select-Object -Last 1)" -match '^\d+$')
Check 'odbijena registracija ne stvara korisnika' ("$(Wp user list --search="bad$rid@test.invalid" --format=count | Select-Object -Last 1)".Trim() -eq '0')

# Ponovno slanje potvrde i nova lozinka: najviše 5 e-mailova dnevno po računu
$q = NewUser 'q' $false
$resend = { Req POST '/dogsitter/v1/resend-verification' $q.Token }
UserPhp $q.Email 'update_user_meta( $uid, "ds_verify_sent", time() - 120 ); update_user_meta( $uid, "ds_verify_log", array_fill( 0, 5, time() - 60 ) ); echo "ok";' | Out-Null
$r = & $resend
Check 'potvrda: 6. e-mail u 24 sata -> 429 too_many_mails' ($r.Code -eq 429 -and $r.Json.code -eq 'too_many_mails') "$($r.Code) $($r.Json.code)"
UserPhp $q.Email 'update_user_meta( $uid, "ds_verify_log", array_fill( 0, 5, time() - 2 * DAY_IN_SECONDS ) ); echo "ok";' | Out-Null
$r = & $resend
Check 'potvrda: zapisi stariji od 24 h ne računaju se' ($r.Code -eq 200 -and $r.Json.success) "$($r.Code)"
$resetMails = { [regex]::Matches((MailLog), 'An: ' + [regex]::Escape($q.Email) + ' \| Betreff: Neues Passwort festlegen').Count }
UserPhp $q.Email 'update_user_meta( $uid, "ds_reset_sent", time() - 120 ); update_user_meta( $uid, "ds_reset_log", array_fill( 0, 5, time() - 60 ) ); echo "ok";' | Out-Null
$n = & $resetMails
$r = Req POST '/dogsitter/v1/forgot-password' $null @{ email = $q.Email }
Check 'nova lozinka: 6. e-mail u 24 sata se ne šalje, odgovor je isti' ($r.Code -eq 200 -and $r.Json.success -and (& $resetMails) -eq $n) "$n -> $(& $resetMails)"
UserPhp $q.Email 'update_user_meta( $uid, "ds_reset_log", array_fill( 0, 5, time() - 2 * DAY_IN_SECONDS ) ); echo "ok";' | Out-Null
Req POST '/dogsitter/v1/forgot-password' $null @{ email = $q.Email } | Out-Null
Check 'nova lozinka: stari zapisi ne računaju se, e-mail se šalje' ((& $resetMails) -eq $n + 1) "$n -> $(& $resetMails)"

# Otkazivanje termina koji je već počeo; ograničenje broja upita u 24 sata
$d = NewUser 'd'
$dogDid = (Req POST '/dogsitter/v1/my/dogs' $d.Token @{ name = 'Past'; sex = 'male' }).Json.id
$phpPast = @'
$dog = DOGID; $svc = SVCID;
$mk = function ( $status, $start ) use ( $uid, $dog, $svc ) {
	$id = wp_insert_post( array( 'post_type' => 'inquiry', 'post_status' => 'private', 'post_author' => $uid, 'post_title' => 'Vergangen' ) );
	update_field( 'field_dog', $dog, $id ); update_field( 'field_service', $svc, $id );
	update_field( 'field_start_at', $start, $id ); update_field( 'field_end_at', $start, $id );
	wp_set_object_terms( $id, $status, 'inquiry_status' );
	return $id;
};
echo $mk( 'bestaetigt', '2020-01-01 10:00:00' ) . ',' . $mk( 'neu', '2020-01-01 10:00:00' ) . ',' . $mk( 'bestaetigt', '2099-01-01 10:00:00' );
'@
$ids = (UserPhp $d.Email ($phpPast -replace 'DOGID', $dogDid -replace 'SVCID', $sid['MEET_AND_GREET'])).Trim().Split(',') | Select-Object -Last 3
$pastConfirmed, $pastOpen, $futureConfirmed = $ids
$r = Req POST "/dogsitter/v1/my/inquiries/$pastConfirmed/cancel" $d.Token
Check 'potvrdjeni termin koji je vec poceo: otkazivanje -> 409 appointment_past' ($r.Code -eq 409 -and $r.Json.code -eq 'appointment_past') "$($r.Code) $($r.Json.code)"
$r = Req POST "/dogsitter/v1/my/inquiries/$pastOpen/cancel" $d.Token
Check 'otvoreni upit s datumom u proslosti moze se otkazati' ($r.Code -eq 200 -and $r.Json.status -eq 'storniert') "$($r.Code) $($r.Json.status)"
$r = Req POST "/dogsitter/v1/my/inquiries/$futureConfirmed/cancel" $d.Token
Check 'potvrdjeni termin u buducnosti moze se otkazati' ($r.Code -eq 200 -and $r.Json.status -eq 'storniert') "$($r.Code) $($r.Json.status)"
$phpBulk = @'
for ( $i = 0; $i < 20; $i++ ) {
	$id = wp_insert_post( array( 'post_type' => 'inquiry', 'post_status' => 'private', 'post_author' => $uid, 'post_title' => 'Bulk' ) );
	wp_set_object_terms( $id, 'erledigt', 'inquiry_status' );
}
echo 'ok';
'@
UserPhp $d.Email $phpBulk | Out-Null
$r = Req POST '/dogsitter/v1/my/inquiries' $d.Token @{ dog_id = $dogDid; service_id = $sid['MEET_AND_GREET']; start_at = '2027-06-01 10:00' }
Check 'nakon 20 upita u 24 sata: novi -> 429 too_many_inquiries' ($r.Code -eq 429 -and $r.Json.code -eq 'too_many_inquiries') "$($r.Code) $($r.Json.code)"
$phpOld = @'
global $wpdb;
$wpdb->query( $wpdb->prepare( "UPDATE {$wpdb->posts} SET post_date_gmt = DATE_SUB( NOW(), INTERVAL 3 DAY ) WHERE post_type = 'inquiry' AND post_author = %d", $uid ) );
echo 'ok';
'@
UserPhp $d.Email $phpOld | Out-Null
$r = Req POST '/dogsitter/v1/my/inquiries' $d.Token @{ dog_id = $dogDid; service_id = $sid['MEET_AND_GREET']; start_at = '2027-06-01 10:00' }
Check 'upiti stariji od 24 h ne ulaze u ogranicenje' ($r.Code -eq 201) "$($r.Code) $($r.Json.code)"

# Promjena lozinke u samom WordPressu opoziva stare prijave (JWT)
$e = NewUser 'e'
Check 'token radi prije promjene lozinke' ((Req GET '/dogsitter/v1/me' $e.Token).Code -eq 200)
Start-Sleep -Milliseconds 1300   # `iat` je u sekundama: promjena mora biti barem sekundu nakon izdavanja tokena
Wp user update $e.Email --user_pass='Nova-Lozinka-E2x' | Out-Null
Check 'wp-admin/WP-CLI: promjena lozinke opoziva stari token' ((Req GET '/dogsitter/v1/me' $e.Token).Code -eq 401)
$l = Login $e.Email 'Nova-Lozinka-E2x'
Check 'prijava s novom lozinkom radi, novi token vrijedi' ($l.Code -eq 200 -and (Req GET '/dogsitter/v1/me' $l.Json.token).Code -eq 200)
Start-Sleep -Milliseconds 1300
UserPhp $e.Email 'wp_set_password( "Treca-Lozinka-E3x", $uid ); echo "ok";' | Out-Null
Check 'wp_set_password() takodjer opoziva token' ((Req GET '/dogsitter/v1/me' $l.Json.token).Code -eq 401)

# Brisanje korisnika: „sadržaj dodijeli drugome“ se poštuje
$f = NewUser 'f'
$dogF = (Req POST '/dogsitter/v1/my/dogs' $f.Token @{ name = 'Reassign'; sex = 'male' }).Json.id
$inqF = (Req POST '/dogsitter/v1/my/inquiries' $f.Token @{ dog_id = $dogF; service_id = $sid['MEET_AND_GREET']; start_at = '2027-07-01 10:00' }).Json.id
$phpDel = @'
require_once ABSPATH . 'wp-admin/includes/user.php';
$owner = get_user_by( 'login', 'owner' )->ID;
wp_delete_user( $uid, $owner );
$d = get_post( DOGF ); $q = get_post( INQF );
echo 'user_gone=' . ( get_userdata( $uid ) ? 'no' : 'yes' ) . ' dog_author_is_owner=' . ( $d && (int) $d->post_author === $owner ? 'yes' : 'no' ) . ' inquiry_author_is_owner=' . ( $q && (int) $q->post_author === $owner ? 'yes' : 'no' );
if ( $d ) { wp_delete_post( $d->ID, true ); } if ( $q ) { wp_delete_post( $q->ID, true ); }
'@
$res = UserPhp $f.Email ($phpDel -replace 'DOGF', $dogF -replace 'INQF', $inqF)
Check 'brisanje s dodjelom sadrzaja: pas i upit ostaju (autor je vlasnica)' ($res -match 'user_gone=yes dog_author_is_owner=yes inquiry_author_is_owner=yes') $res
$tmpMails = $tmpMails | Where-Object { $_ -ne $f.Email }

# Telefonski broj: obavezan pri registraciji, mijenja ga samo vlasnica
foreach ($badPhone in $null, '', 'abc', '12', '0660 123 (x)', ('1' * 40)) {
  $body = @{ email = "ph$rid@test.invalid"; password = 'Test-Passwort-X1'; name = 'Phone Test' }; if ($null -ne $badPhone) { $body.phone = $badPhone }
  $r = Req POST '/dogsitter/v1/register' $null $body
  Check "telefon '$badPhone' -> 400 invalid_phone" ($r.Code -eq 400 -and $r.Json.code -eq 'invalid_phone') "$($r.Code) $($r.Json.code)"
}
Check 'odbijena registracija zbog telefona ne stvara korisnika' ("$(Wp user list --search="ph$rid@test.invalid" --format=count | Select-Object -Last 1)".Trim() -eq '0')
$uidA = (Wp user get $emA --field=ID | Select-Object -Last 1).Trim()
$ownerUsers = (Req GET '/wp/v2/users?context=edit&roles=customer&per_page=100' $jO).Json
$phoneA = ($ownerUsers | Where-Object { $_.id -eq [int]$uidA }).phone
Check 'vlasnica vidi telefon kupca na /wp/v2/users' ($phoneA -eq '+43 660 1234567') "$phoneA"
Check 'kupac ne vidi /wp/v2/users (ni svoj telefon)' ((Req GET "/wp/v2/users/$uidA?context=edit" $jA).Code -eq 403)
Check 'kupac ne moze promijeniti svoj telefon preko /wp/v2' ((Req POST "/wp/v2/users/$uidA" $jA @{ phone = '+43 1 2345678' }).Code -eq 403)
$r = Req POST "/wp/v2/users/$uidA" $jO @{ phone = '+43 664 9998877' }
Check 'vlasnica mijenja telefon kupca' ($r.Code -eq 200 -and $r.Json.phone -eq '+43 664 9998877') "$($r.Code) $($r.Json.phone)"
$r = Req POST "/wp/v2/users/$uidA" $jO @{ phone = 'nije broj' }
Check 'vlasnica ne moze spremiti neispravan telefon' ($r.Code -eq 400) "$($r.Code)"
Check 'telefon nije u odgovoru /me, prijave ni u tokenu' (-not (((Req GET '/dogsitter/v1/me' $jA).Raw) + ((Login $emA $pwA).Raw) + (Payload $jA | ConvertTo-Json -Compress) -match '9998877'))

# Otkazivanje potvrdjenog termina: besplatno do 24 h prije pocetka, kasnije 50 % procjene cijene
$g = NewUser 'g'
$dogG = (Req POST '/dogsitter/v1/my/dogs' $g.Token @{ name = 'Fee'; sex = 'male' }).Json.id
$phpFee = @'
$dog = DOGID; $svc = SVCID;
$mk = function ( $status, $modify, $hours ) use ( $uid, $dog, $svc ) {
	$start = new DateTimeImmutable( $modify, wp_timezone() );
	$end   = $start->modify( "+$hours hours" );
	$id = wp_insert_post( array( 'post_type' => 'inquiry', 'post_status' => 'private', 'post_author' => $uid, 'post_title' => 'Gebuehr' ) );
	update_field( 'field_dog', $dog, $id ); update_field( 'field_service', $svc, $id ); update_field( 'field_price_cents_snapshot', 1800, $id );
	update_field( 'field_start_at', $start->format( 'Y-m-d H:i:s' ), $id ); update_field( 'field_end_at', $end->format( 'Y-m-d H:i:s' ), $id );
	wp_set_object_terms( $id, $status, 'inquiry_status' );
	return $id;
};
echo implode( ',', array( $mk( 'bestaetigt', '+2 hours', 3 ), $mk( 'bestaetigt', '+3 days', 3 ), $mk( 'neu', '+2 hours', 3 ), $mk( 'bestaetigt', '+23 hours 50 minutes', 1 ), $mk( 'bestaetigt', '+24 hours 30 minutes', 1 ) ) );
'@
$fids = (UserPhp $g.Email ($phpFee -replace 'DOGID', $dogG -replace 'SVCID', $sid['WALK'])).Trim().Split(',') | Select-Object -Last 5
$late, $early, $openLate, $edgeIn, $edgeOut = $fids
$mine = (Req GET '/dogsitter/v1/my/inquiries' $g.Token).Json
Check 'popis: naknada "sada" za potvrdjeni termin za 2 h = 3 sata x 18,00 / 2 = 27,00' (($mine | Where-Object { $_.id -eq [int]$late }).cancel_fee_now_cents -eq 2700) "$(($mine | Where-Object { $_.id -eq [int]$late }).cancel_fee_now_cents)"
Check 'popis: termin za 3 dana nema naknadu' (($mine | Where-Object { $_.id -eq [int]$early }).cancel_fee_now_cents -eq 0)
Check 'popis: nepotvrdjen upit nema naknadu' (($mine | Where-Object { $_.id -eq [int]$openLate }).cancel_fee_now_cents -eq 0)
Check 'granica: za 23 h 50 min naknada, za 24 h 30 min bez naknade' (($mine | Where-Object { $_.id -eq [int]$edgeIn }).cancel_fee_now_cents -eq 900 -and ($mine | Where-Object { $_.id -eq [int]$edgeOut }).cancel_fee_now_cents -eq 0)
$feeRe = 'Stornogeb.{1,4}hr'   # bez umlauta: konzola mijenja kodiranje
$n = [regex]::Matches((MailLog), $feeRe).Count
$r = Req POST "/dogsitter/v1/my/inquiries/$late/cancel" $g.Token
Check 'kasno otkazivanje (< 24 h): storniert i naknada 50 % = 27,00' ($r.Code -eq 200 -and $r.Json.status -eq 'storniert' -and $r.Json.cancellation_fee_cents -eq 2700 -and $r.Json.cancel_fee_now_cents -eq 0) "$($r.Code) $($r.Json.cancellation_fee_cents)"
Check 'e-mail vlasnici navodi naknadu' ([regex]::Matches((MailLog), 'Stornogeb.{1,4}hr .{1,8}27,00 \(50 %').Count -ge 1 -and [regex]::Matches((MailLog), $feeRe).Count -eq $n + 1)
$r = Req POST "/dogsitter/v1/my/inquiries/$early/cancel" $g.Token
Check 'rano otkazivanje (> 24 h): bez naknade' ($r.Code -eq 200 -and $r.Json.cancellation_fee_cents -eq 0) "$($r.Code) $($r.Json.cancellation_fee_cents)"
$r = Req POST "/dogsitter/v1/my/inquiries/$openLate/cancel" $g.Token
Check 'otkazivanje nepotvrdjenog upita: bez naknade' ($r.Code -eq 200 -and $r.Json.cancellation_fee_cents -eq 0) "$($r.Code)"
$ownerView = (Req GET "/wp/v2/inquiry/$late" $jO).Json
Check 'vlasnica vidi naknadu (ACF cancellation_fee_cents)' ($ownerView.acf.cancellation_fee_cents -eq 2700) "$($ownerView.acf.cancellation_fee_cents)"
$r = Req POST "/wp/v2/inquiry/$late" $jO @{ acf = @{ cancellation_fee_cents = 0 } }
Check 'vlasnica moze izmijeniti naknadu (npr. oprostiti)' ($r.Code -eq 200 -and $r.Json.acf.cancellation_fee_cents -eq 0) "$($r.Code)"

# Potvrda upita za psa koji nema (vise) upoznavanje je blokirana
$h = NewUser 'h'
$dogH = (Req POST '/dogsitter/v1/my/dogs' $h.Token @{ name = 'Blocked'; sex = 'male' }).Json.id
$phpBlock = @'
$mk = function ( $svc ) use ( $uid ) {
	$id = wp_insert_post( array( 'post_type' => 'inquiry', 'post_status' => 'private', 'post_author' => $uid, 'post_title' => 'Blokiert' ) );
	update_field( 'field_dog', DOGID, $id ); update_field( 'field_service', $svc, $id );
	update_field( 'field_start_at', '2099-01-01 10:00:00', $id ); update_field( 'field_end_at', '2099-01-01 11:00:00', $id );
	wp_set_object_terms( $id, 'neu', 'inquiry_status' );
	return $id;
};
echo $mk( WALKID ) . ',' . $mk( MEETID );
'@
$bids = (UserPhp $h.Email ($phpBlock -replace 'DOGID', $dogH -replace 'WALKID', $sid['WALK'] -replace 'MEETID', $sid['MEET_AND_GREET'])).Trim().Split(',') | Select-Object -Last 2
$blkWalk, $blkMeet = $bids
$r = Req POST "/wp/v2/inquiry/$blkWalk" $jO @{ inquiry_status = @($conf) }
Check 'potvrda Gassi za psa bez upoznavanja -> 409 meet_and_greet_required' ($r.Code -eq 409 -and $r.Json.code -eq 'meet_and_greet_required') "$($r.Code) $($r.Json.code)"
Check 'upit ostaje neu' ((Req GET '/dogsitter/v1/my/inquiries' $h.Token).Json | Where-Object { $_.id -eq [int]$blkWalk -and $_.status -eq 'neu' })
$r = Req POST "/wp/v2/inquiry/$blkMeet" $jO @{ inquiry_status = @($conf) }
Check 'potvrda samog upoznavanja je uvijek moguca' ($r.Code -eq 200) "$($r.Code)"
UserPhp $h.Email ('update_field( "field_meet_and_greet_done", 1, ' + $dogH + ' ); update_field( "field_compatible_with_meda", "no", ' + $dogH + ' ); echo "ok";') | Out-Null
$r = Req POST "/wp/v2/inquiry/$blkWalk" $jO @{ inquiry_status = @($conf) }
Check 'upoznavanje obavljeno, ali "Passt zu Meda" = nein -> i dalje blokirano' ($r.Code -eq 409) "$($r.Code)"
UserPhp $h.Email ('update_field( "field_compatible_with_meda", "yes", ' + $dogH + ' ); echo "ok";') | Out-Null
$r = Req POST "/wp/v2/inquiry/$blkWalk" $jO @{ inquiry_status = @($conf) }
Check 'upoznavanje obavljeno i "Passt zu Meda" = ja -> potvrda prolazi' ($r.Code -eq 200) "$($r.Code)"
$r = Req POST "/wp/v2/inquiry/$blkWalk" $jO @{ acf = @{ owner_note = 'Notiz' } }
Check 'vec potvrdjeni upit: izmjena napomene prolazi' ($r.Code -eq 200) "$($r.Code)"
UserPhp $h.Email ('update_field( "field_meet_and_greet_done", 0, ' + $dogH + ' ); echo "ok";') | Out-Null
$r = Req POST "/wp/v2/inquiry/$blkWalk" $jO @{ inquiry_status = @($conf) }
Check 'vec potvrdjeni upit: ponovno slanje istog statusa nije blokirano' ($r.Code -eq 200) "$($r.Code)"

# XML-RPC ne odgovara
$x = & curl.exe -s -o NUL -w '%{http_code}' -X POST -d '<?xml version="1.0"?><methodCall><methodName>system.listMethods</methodName></methodCall>' "$($base -replace '/wp-json$','')/xmlrpc.php"
$xg = & curl.exe -s -o NUL -w '%{http_code}' "$($base -replace '/wp-json$','')/xmlrpc.php"
Check 'xmlrpc.php: POST i GET -> 403' ($x -eq '403' -and $xg -eq '403') "POST $x GET $xg"
$hdr = & curl.exe -s -I "$($base -replace '/wp-json$','')/" | Out-String
Check 'nema zaglavlja X-Pingback' (-not ($hdr -match 'X-Pingback'))
foreach ($m in $tmpMails) { $uid = (Wp user get $m --field=ID | Select-Object -Last 1); if ("$uid" -match '^\d+$') { Wp user delete $uid --yes | Out-Null } }

"=== ciscenje ==="
foreach ($e in $emA, $emB) { $uid = (Wp user get $e --field=ID | Select-Object -Last 1); foreach ($pt in 'dog','inquiry') { $ids = Wp post list --post_type=$pt --post_status=any --author=$uid --format=ids | Select-Object -Last 1; if ($ids -match '\d') { Wp post delete ($ids -split ' ') --force | Out-Null } } }
Wp user delete (Wp user get $emA --field=ID | Select-Object -Last 1) (Wp user get $emB --field=ID | Select-Object -Last 1) (Wp user get $emC --field=ID | Select-Object -Last 1) --yes | Out-Null
Wp post delete $dayOffId --force | Out-Null
$left = 0; foreach ($pt in 'dog','inquiry','day_off') { $left += [int](Wp post list --post_type=$pt --post_status=any --format=count | Select-Object -Last 1) }
Check 'nema preostalih probnih zapisa (dog/inquiry/day_off): isti broj kao prije testa' ($left -eq $leftBefore) "prije=$leftBefore poslije=$left"
$servicesAfter = ((Req GET '/wp/v2/service?per_page=50').Json | Sort-Object { $_.acf.sort_order } | ForEach-Object { "$($_.acf.service_key)=$($_.acf.price_cents)" }) -join ','
Check 'usluge i cijene netaknute' ($servicesAfter -eq $servicesBefore -and $servicesAfter) $servicesAfter
foreach ($p in 'dog', 'inquiry', 'day_off') { $u = Req GET "/wp/v2/$p"; Check "anonimno /wp/v2/$p opet []" ($u.Raw.Trim() -eq '[]') }
"=== jednake greske prijave ==="
$l1 = Login "nepostoji$rid@test.invalid" 'x'
$l2 = Login 'owner' 'kriva-lozinka-xyz'
$l3 = Login "nepostoji$rid" 'x'
Check 'prijava: nepoznati e-mail, kriva lozinka vlasnice i nepoznato ime daju isti odgovor' ($l1.Code -eq 403 -and $l1.Raw -eq $l2.Raw -and $l2.Raw -eq $l3.Raw -and $l1.Json.code -eq 'invalid_credentials') $l1.Raw

function WpLoginError($user) {
  $h = & curl.exe -s -b 'wordpress_test_cookie=WP%20Cookie%20check' -d "log=$user&pwd=pogresna-lozinka-1&testcookie=1&wp-submit=Log+In" "$($base -replace '/wp-json$','')/wp-login.php" | Out-String
  if ($h -match 'id="login_error"[^>]*>([\s\S]*?)</div>') { ($Matches[1] -replace '<[^>]+>', '' -replace '\s+', ' ').Trim() } else { 'NO ERROR BOX' }
}
$e1 = WpLoginError "nepostoji$rid@test.invalid"; $e2 = WpLoginError 'owner'
Check 'wp-login.php: isti tekst greske za nepoznat racun i vlasnicu' ($e1 -eq $e2 -and $e1 -ne 'NO ERROR BOX') "$e1 | $e2"
$loc = { param($u) (& curl.exe -s -i -b 'wordpress_test_cookie=WP%20Cookie%20check' -d "user_login=$u&redirect_to=&wp-submit=x" "$($base -replace '/wp-json$','')/wp-login.php?action=lostpassword" | Select-String '^Location:').Line.Trim() }
$l1 = & $loc "nepostoji$rid@test.invalid"; $l2 = & $loc 'owner'
Check 'wp-login.php lostpassword: isto preusmjeravanje za nepoznat racun i vlasnicu' ($l1 -eq $l2 -and $l1) "$l1 | $l2"

"=== UKUPNO NEUSPJEHA: $script:fails ==="
if ($script:fails -gt 0) { exit 1 }



