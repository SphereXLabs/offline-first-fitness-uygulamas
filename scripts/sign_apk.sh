#!/usr/bin/env bash
# APK'yı kalıcı anahtarla imzalar ve doğrular. Kullanım: sign_apk.sh <girdi.apk> <çıktı klasörü>
# ANTRENMAN_ANAHTAR: anahtar dosyasının base64 hâli, ANTRENMAN_PAROLA: parolası
set -euo pipefail
girdi=$1 cikti=$2
[ -n "${ANTRENMAN_ANAHTAR:-}" ] && [ -n "${ANTRENMAN_PAROLA:-}" ] || { echo "✗ ANTRENMAN_ANAHTAR veya ANTRENMAN_PAROLA eksik"; exit 1; }
araclar=$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)
surum=$(node -p "require('./app.json').expo.version")
gecici=$(mktemp -d); trap 'rm -rf "$gecici"' EXIT
umask 077
printf %s "$ANTRENMAN_ANAHTAR" | base64 -d > "$gecici/anahtar.p12"
unset ANTRENMAN_ANAHTAR
mkdir -p "$cikti"; hedef="$cikti/antrenman-defteri-$surum.apk"
"$araclar/zipalign" -f -P 16 4 "$girdi" "$gecici/a.apk"
"$araclar/apksigner" sign --ks "$gecici/anahtar.p12" --ks-type PKCS12 --ks-pass env:ANTRENMAN_PAROLA --out "$hedef" "$gecici/a.apk"
rm -f "$hedef.idsig"
"$araclar/zipalign" -c -P 16 4 "$hedef"
imza=$("$araclar/apksigner" verify --print-certs "$hedef")
echo "$imza"
if echo "$imza" | grep -q 'Android Debug'; then echo "✗ Deneme anahtarıyla imzalanmış"; exit 1; fi
echo "$imza" | grep -q 'CN=Antrenman Defteri' || { echo "✗ Beklenmeyen imza"; exit 1; }
(cd "$cikti" && sha256sum "$(basename "$hedef")" > "$(basename "$hedef").sha256")
echo "✓ $hedef"
