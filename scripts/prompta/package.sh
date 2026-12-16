#!/usr/bin/env bash
# Desde la raíz del sitio. Requiere build-tools 35, JDK 21, Go, rsrc, ImageMagick y zip.
set -euo pipefail
: "${ANDROID_JAR:?}" "${PROMPTA_KEYSTORE:?}" "${PROMPTA_PASSWORD_FILE:?}"
dest="$PWD/public/prompta"
tmp=$(mktemp -d)
mkdir -p "$tmp"/{assets,res/drawable-nodpi,classes}
cp "$dest/index.html" "$tmp/assets/"
cp scripts/prompta/{AndroidManifest.xml,MainActivity.java,desktop.go} "$tmp/"
cp src/assets/productos/prompta/logo.png "$tmp/res/drawable-nodpi/logo.png"
cd "$tmp"
aapt2 compile --dir res -o art.zip
aapt2 link -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A assets -o base.apk art.zip
java com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d classes MainActivity.java
d8 --lib "$ANDROID_JAR" --min-api 26 classes/com/xapiensys/prompta/*.class
zip -q base.apk classes.dex
zipalign -f 4 base.apk aligned.apk
apksigner sign --ks "$PROMPTA_KEYSTORE" --ks-pass "file:$PROMPTA_PASSWORD_FILE" --v4-signing-enabled false --out "$dest/Prompta-1.0.0.apk" aligned.apk
apksigner verify --verbose "$dest/Prompta-1.0.0.apk"
cp assets/index.html .
convert res/drawable-nodpi/logo.png -define icon:auto-resize=256,64,48,32,16 prompta.ico
rsrc -ico prompta.ico -arch amd64 -o app.syso
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 GO111MODULE=off go build -buildvcs=false -trimpath -ldflags '-s -w -H windowsgui' -o "$dest/Prompta-1.0.0.exe" .
cd "$dest"
sha256sum Prompta-* index.html > SHA256SUMS
