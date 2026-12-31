#!/bin/bash
# Signe et publie l'appli Android. Lancé par GitHub après les essais, dans une tâche à part qui n'installe rien : la clé n'y croise aucun autre programme.
# a : l'APK qui vient d'être essayé. AURUM_CLE (le .p12 en texte) et AURUM_MDP : secrets du dépôt.
set -eu
EMPREINTE=74b31f6a3ca7ba14d9bf262b6c8e31a88ff16188c738385624cc5a8c13554208 # toujours la même clé, sinon le téléphone refuse la mise à jour
v=$(node -p "require('./mobile/package.json').version")
etat() { gh release view "android-v$1" --json isDraft --jq .isDraft 2>/dev/null || true; }
if [ -z "${AURUM_CLE:-}" ] || [ -z "${AURUM_MDP:-}" ]; then
  [ "$(etat "$v")" = false ] && exit 0
  echo "::error::Il manque les secrets AURUM_CLE et AURUM_MDP (Settings, Secrets and variables, Actions). Ajoute-les, puis relance cette tâche."; exit 1
fi
t=$(mktemp -d); trap 'shred -u "$t/cle.p12" 2>/dev/null || true' EXIT; umask 077
printf %s "$AURUM_CLE" | base64 -di > "$t/cle.p12"
o=$(ls -d "$ANDROID_HOME"/build-tools/3* | sort -V | tail -1)
signer() { # version, APK sans signature
  local f="$t/Aurum-Android-$1.apk" lu
  "$o/zipalign" -f -p 4 "$2" "$t/aligne.apk"
  "$o/apksigner" sign --ks "$t/cle.p12" --ks-key-alias aurum --ks-pass env:AURUM_MDP --out "$f" "$t/aligne.apk"
  rm -f "$f.idsig"
  lu=$("$o/apksigner" verify --print-certs "$f" | sed -n 's/.*certificate SHA-256 digest: //p' | head -1)
  [ "$lu" = "$EMPREINTE" ] || { echo "::error::Ce n'est pas la clé d'Aurum."; exit 1; }
  "$o/aapt" dump badging "$f" | grep -q "^package: name='app.aurum.mobile' .*versionName='$1'" || { echo "::error::Cet APK n'est pas la version $1."; exit 1; }
}
sortir() { # version : le brouillon reçoit l'APK signé, sa description, puis devient public
  node construction/notes-android.js "$1" "$t/Aurum-Android-$1.apk" "$EMPREINTE" > "$t/notes.md"
  gh release upload "android-v$1" "$t/Aurum-Android-$1.apk" --clobber
  gh release edit "android-v$1" --draft=false --latest=false --title "Aurum pour Android $1" --notes-file "$t/notes.md"
  for x in captures.zip sans-signature.apk; do gh release delete-asset "android-v$1" "$x" --yes 2>/dev/null || true; done
}
if [ "$(etat "$v")" = false ]; then echo "android-v$v est déjà sortie"; else
  signer "$v" "$(find a -name app-release-unsigned.apk)"
  [ "$(etat "$v")" = true ] && gh release delete "android-v$v" --yes
  gh release create "android-v$v" --draft --latest=false --target "$GITHUB_SHA" --title "Aurum pour Android $v" --notes "En cours"
  sortir "$v"
fi
# les versions d'avant, déjà essayées, qui attendaient leur signature
for w in $(node -p "require('./mobile/nouveautes.json').map(x => x.version).reverse().join(' ')"); do
  [ "$w" != "$v" ] && [ "$(etat "$w")" = true ] || continue
  gh release download "android-v$w" -p sans-signature.apk -O "$t/$w.apk" --clobber 2>/dev/null || { echo "Android $w : pas d'APK en attente"; continue; }
  signer "$w" "$t/$w.apk"; sortir "$w"
done
