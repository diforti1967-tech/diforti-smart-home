#!/usr/bin/env bash
# =====================================================================
#  CASA DIFORTI — creazione pacchetti ZIP
#  by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
#  Uso:  bash scripts/make-zip.sh
# =====================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/downloads"
NAME="diforti-smart-home"
VERSION="12.0.0"

mkdir -p "$OUT"
cd "$ROOT"

echo "→ Pulizia pacchetti precedenti"
rm -f "$OUT/$NAME.zip" "$OUT/diforti-docker-dockge.zip" "$OUT/diforti-manuali.zip"

common_excludes=(
  "-x" "node_modules/*" "-x" ".git/*" "-x" "data/*" "-x" "*.log" "-x" ".env"
  "-x" "downloads/*.zip" "-x" "downloads/SHA256SUMS.txt"
  "-x" ".DS_Store" "-x" "tests/output/*" "-x" "windows-vbnet/bin/*" "-x" "windows-vbnet/obj/*"
)

echo "→ Pacchetto completo: $NAME.zip"
zip -r -q "$OUT/$NAME.zip" . "${common_excludes[@]}" -x "downloads/*" >/dev/null

# reintroduce la cartella downloads (vuota + README)
tmp="$(mktemp -d)"
mkdir -p "$tmp/downloads"
cat > "$tmp/downloads/LEGGIMI.txt" <<'TXT'
CARTELLA DOWNLOAD — CASA DIFORTI v12.0.0
by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551

Qui vengono salvati i pacchetti generati da scripts/make-zip.sh:

  diforti-smart-home.zip      progetto completo (app + server + Docker + manuali)
  diforti-docker-dockge.zip   solo Docker / Dockge
  diforti-manuali.zip         tutti i manuali in Markdown

I file sono disponibili anche su GitHub Releases:
  https://github.com/diforti1967-tech/diforti-smart-home/releases/latest
TXT
(cd "$tmp" && zip -q -r "$OUT/$NAME.zip" downloads)
rm -rf "$tmp"

echo "→ Pacchetto Docker/Dockge: diforti-docker-dockge.zip"
docker_tmp="$(mktemp -d)"
mkdir -p "$docker_tmp/diforti-docker-dockge"
cp -R app server docs downloads/Dockerfile 2>/dev/null || true
cp Dockerfile docker-compose.yml docker-compose.dockge.yml .env.example package.json README.md "$docker_tmp/diforti-docker-dockge/" 2>/dev/null || true
cp -R app "$docker_tmp/diforti-docker-dockge/app"
cp -R server "$docker_tmp/diforti-docker-dockge/server"
cp -R docs "$docker_tmp/diforti-docker-dockge/docs"
mkdir -p "$docker_tmp/diforti-docker-dockge/downloads"
cp downloads/LEGGIMI.txt "$docker_tmp/diforti-docker-dockge/downloads/" 2>/dev/null || true
cp docs/GUIDA-DOCKER-DOCKGE.md "$docker_tmp/diforti-docker-dockge/LEGGIMI-DOCKER.md" 2>/dev/null || true
(cd "$docker_tmp" && zip -q -r "$OUT/diforti-docker-dockge.zip" diforti-docker-dockge)
rm -rf "$docker_tmp"

echo "→ Pacchetto manuali: diforti-manuali.zip"
man_tmp="$(mktemp -d)"
mkdir -p "$man_tmp/diforti-manuali"
cp -R docs/. "$man_tmp/diforti-manuali/"
cp README.md "$man_tmp/diforti-manuali/" 2>/dev/null || true
(cd "$man_tmp" && zip -q -r "$OUT/diforti-manuali.zip" diforti-manuali)
rm -rf "$man_tmp"

echo "→ Checksum"
( cd "$OUT" && shasum -a 256 *.zip > SHA256SUMS.txt 2>/dev/null || sha256sum *.zip > SHA256SUMS.txt )

echo
echo "Pacchetti creati in: $OUT"
ls -lh "$OUT"
echo
echo "Fatto. Caricali su GitHub Releases con:"
echo "  gh release upload v$VERSION downloads/diforti-smart-home.zip --clobber"
