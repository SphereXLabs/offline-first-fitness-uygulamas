# Windows'ta uygulamanın kalıcı imza anahtarını bir kez oluşturur. Ek program gerekmez.
# PowerShell'de çalıştır:
#   irm https://raw.githubusercontent.com/SphereXLabs/offline-first-fitness-uygulamas/main/scripts/anahtar.ps1 | iex
# Anahtar yalnızca bu bilgisayarda oluşur; betik hiçbir yere bir şey göndermez.
& {
  $ErrorActionPreference = 'Stop'
  $klasor = Join-Path $HOME '.antrenman-defteri'
  $dosya = Join-Path $klasor 'yukleme-anahtari.p12'
  $parolaDosyasi = Join-Path $klasor 'parola.txt'

  if (Test-Path $dosya) {
    Write-Host "Anahtar zaten var, yenisi oluşturulmadı: $dosya" -ForegroundColor Yellow
  } else {
    New-Item -ItemType Directory -Force -Path $klasor | Out-Null
    $bayt = New-Object byte[] 24
    $rastgele = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rastgele.GetBytes($bayt)
    $parola = [Convert]::ToBase64String($bayt).Replace('+', '-').Replace('/', '_')
    $rsa = [System.Security.Cryptography.RSA]::Create(4096)
    $istek = New-Object System.Security.Cryptography.X509Certificates.CertificateRequest('CN=Antrenman Defteri', $rsa, [System.Security.Cryptography.HashAlgorithmName]::SHA256, [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
    $sertifika = $istek.CreateSelfSigned([DateTimeOffset]::UtcNow.AddDays(-1), [DateTimeOffset]::UtcNow.AddDays(10000))
    $veri = $sertifika.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Pfx, $parola)
    [System.IO.File]::WriteAllText($parolaDosyasi, $parola)
    [System.IO.File]::WriteAllBytes($dosya, $veri)
    Write-Host "Anahtar oluşturuldu: $klasor" -ForegroundColor Green
  }

  $adres = 'https://github.com/SphereXLabs/offline-first-fitness-uygulamas/settings/secrets/actions/new'
  Write-Host "`nŞimdi iki gizli değeri GitHub'a ekleyeceğiz: $adres"
  Set-Clipboard -Value ([Convert]::ToBase64String([System.IO.File]::ReadAllBytes($dosya)))
  Write-Host "`n1) Name: ANTRENMAN_ANAHTAR   Secret: Ctrl+V ile yapıştır (şu an panoda), sonra Add secret"
  Read-Host 'Ekleyince Enter tuşuna bas' | Out-Null
  Set-Clipboard -Value ([System.IO.File]::ReadAllText($parolaDosyasi).Trim())
  Write-Host "`n2) Name: ANTRENMAN_PAROLA    Secret: Ctrl+V ile yapıştır, sonra Add secret"
  Read-Host 'Ekleyince Enter tuşuna bas' | Out-Null
  Set-Clipboard -Value ' '
  Write-Host "`nBitti. $klasor klasörünü bir USB belleğe yedekle." -ForegroundColor Green
  Write-Host 'Bu klasör kaybolursa uygulamaya güncelleme çıkarılamaz. Kimseye gönderme, sohbete de yapıştırma.'
}
