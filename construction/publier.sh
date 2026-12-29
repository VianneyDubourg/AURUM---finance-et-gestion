#!/bin/bash
# Publie la version de package.json avec l'installeur qui vient d'être essayé (dossier a/v1). Lancé par GitHub.
set -eu
v=$(node -p "require('./package.json').version")
[ "${PRIVE:-}" = true ] && echo "::warning::Le dépôt est privé : les logiciels installés ne verront pas cette version."
etat=$(gh release view "v$v" --json isDraft --jq .isDraft 2>/dev/null || true)
if [ "$etat" = false ]; then
  git fetch -q --depth 1 origin "refs/tags/v$v"
  git diff --quiet FETCH_HEAD HEAD -- src package.json || echo "::warning::v$v est déjà sortie et le logiciel a changé depuis : augmente la version pour publier ces changements."
  echo "v$v est déjà sortie"; exit 0
fi
[ "$etat" = true ] && gh release delete "v$v" --yes # envoi interrompu la dernière fois
# les versions du téléphone (android-v…) ne comptent pas
derniere=$(gh release list --exclude-drafts --limit 100 --json tagName --jq '.[].tagName' | grep -E '^v[0-9]' | sed 's/^v//' | sort -V | tail -1 || true)
recente=true; [ -n "$derniere" ] && [ "$(printf '%s\n%s\n' "$derniere" "$v" | sort -V | tail -1)" != "$v" ] && recente=false
node -p "require('./src/nouveautes.json')[0].points.map(x => '- **' + x.nom + '** : ' + x.detail).join('\n')" > notes.md
ls a/v1; test "$(ls a/v1/*.exe)" = "a/v1/Aurum-Installation-$v.exe"
gh release create "v$v" a/v1/*.exe a/v1/*.blockmap a/v1/latest.yml --target "$GITHUB_SHA" --title "Aurum $v" --notes-file notes.md --latest=$recente
