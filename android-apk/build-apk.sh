#!/bin/bash
set -e
TOOLS=$HOME/workspace/tools/android
export JAVA_HOME=$TOOLS/jdk-17.0.21.1+2
export PATH=$JAVA_HOME/bin:$PATH
BT=$TOOLS/sdk/build-tools/34.0.0
AJAR=$TOOLS/sdk/platforms/android-34/android.jar
cd "$(dirname "$0")"
rm -rf build && mkdir -p build/compiled build/classes build/dex
$BT/aapt2 compile --dir res -o build/compiled/res.zip
$BT/aapt2 link -o build/unsigned.apk -I $AJAR --manifest AndroidManifest.xml -A assets build/compiled/res.zip --min-sdk-version 24 --target-sdk-version 34
$JAVA_HOME/bin/javac -encoding UTF-8 -source 17 -target 17 -cp $AJAR -d build/classes src/br/com/renanaugusto/soaetiqueta/MainActivity.java
$BT/d8 --lib $AJAR --min-api 24 --output build/dex build/classes/br/com/renanaugusto/soaetiqueta/*.class
cd build && zip -q unsigned.apk dex/classes.dex && cd ..
# classes.dex precisa ficar na raiz do APK
python3 - <<'PY'
import zipfile, shutil
src=zipfile.ZipFile('build/unsigned.apk')
out=zipfile.ZipFile('build/with-dex.apk','w',zipfile.ZIP_DEFLATED)
for item in src.infolist():
    if item.filename=='dex/classes.dex':
        out.writestr('classes.dex', src.read(item.filename))
    elif item.filename!='classes.dex':
        out.writestr(item, src.read(item.filename))
out.close()
PY
$BT/zipalign -f -p 4 build/with-dex.apk build/aligned.apk
if [ ! -f debug.keystore ]; then
  $JAVA_HOME/bin/keytool -genkeypair -keystore debug.keystore -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=RA Labs,O=RA Labs,C=BR" >/dev/null 2>&1
fi
mkdir -p $HOME/workspace/your_files/separador-etiquetas-ml
$BT/apksigner sign --ks debug.keystore --ks-pass pass:android --key-pass pass:android \
  --out $HOME/workspace/your_files/separador-etiquetas-ml/so-a-etiqueta-v1.0.2.apk build/aligned.apk
$BT/apksigner verify --print-certs $HOME/workspace/your_files/separador-etiquetas-ml/so-a-etiqueta-v1.0.2.apk | head -3
$BT/aapt2 dump badging $HOME/workspace/your_files/separador-etiquetas-ml/so-a-etiqueta-v1.0.2.apk | head -4
ls -la $HOME/workspace/your_files/separador-etiquetas-ml/so-a-etiqueta-v1.0.2.apk
