#!/usr/bin/env bash
# Baut die Android-App ohne Gradle. Aufruf: ./bauen.sh [test]
# Braucht WERKZEUG (Ordner mit jdk/ und sdk/) und SCHLUESSEL (Ordner mit schluessel.jks und passwort.txt, nie ins Repository!).
set -euo pipefail
cd "$(dirname "$0")"
WERKZEUG=${WERKZEUG:-C:/dev/android-werkzeuge}; SCHLUESSEL=${SCHLUESSEL:-C:/dev/ernaehrungskompass-schluessel}
export JAVA_HOME="$WERKZEUG/jdk"; BT="$WERKZEUG/sdk/build-tools/35.0.1"; PL="$WERKZEUG/sdk/platforms/android-35/android.jar"
NR=$(tr -d '\r\n' < version.txt); ART=${1:-fertig}; Z=bau/$ART; rm -rf "$Z"; mkdir -p "$Z/klassen" "$Z/gen" "$Z/dex" "$Z/res"
cp -r res/. "$Z/res/"; cp AndroidManifest.xml "$Z/"; MEHR=()
if [ "$ART" = test ]; then sed -i 's|https://pappamap70-dot.github.io/ernaehrungskompass/|http://localhost:8180/|' "$Z/res/values/werte.xml"; sed -i 's|<application |<application android:usesCleartextTraffic="true" |' "$Z/AndroidManifest.xml"; MEHR=(--debug-mode); fi
"$BT/aapt2" compile --dir "$Z/res" -o "$Z/res.zip"
"$BT/aapt2" link -I "$PL" --manifest "$Z/AndroidManifest.xml" --java "$Z/gen" --min-sdk-version 26 --target-sdk-version 35 --version-code "$NR" --version-name "$NR" ${MEHR[@]+"${MEHR[@]}"} -o "$Z/roh.apk" "$Z/res.zip"
"$JAVA_HOME/bin/javac" -encoding UTF-8 --release 11 -Xlint:-options -cp "$PL" -d "$Z/klassen" $(find java "$Z/gen" -name '*.java')
"$JAVA_HOME/bin/java" -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib "$PL" --output "$Z/dex" $(find "$Z/klassen" -name '*.class')
"$JAVA_HOME/bin/jar" uf "$Z/roh.apk" -C "$Z/dex" classes.dex
"$BT/zipalign" -f 4 "$Z/roh.apk" "$Z/gerade.apk"
"$JAVA_HOME/bin/java" -jar "$BT/lib/apksigner.jar" sign --ks "$SCHLUESSEL/schluessel.jks" --ks-pass "file:$SCHLUESSEL/passwort.txt" --out "$Z/ernaehrungskompass.apk" "$Z/gerade.apk"
"$JAVA_HOME/bin/java" -jar "$BT/lib/apksigner.jar" verify "$Z/ernaehrungskompass.apk" && ls -la "$Z/ernaehrungskompass.apk"
