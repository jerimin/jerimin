#!/usr/bin/env bash
# Regenerate k8s/10-configmap-content.yaml from the real website source files.
# Run this whenever index.html, css/styles.css or js/main.js change.
#
#   ./k8s/generate-content-configmap.sh
#
# Requires kubectl (only used client-side for YAML generation — no cluster call).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/k8s/10-configmap-content.yaml"

kubectl create configmap ific-bank-content \
  --namespace ific-bank \
  --from-file=index.html="$ROOT/index.html" \
  --from-file=styles.css="$ROOT/css/styles.css" \
  --from-file=main.js="$ROOT/js/main.js" \
  --dry-run=client -o yaml > "$OUT"

# Add helpful labels (kubectl create doesn't set them).
cat >> "$OUT" <<'EOF'
  # regenerate with: ./k8s/generate-content-configmap.sh
EOF

echo "Wrote $OUT"
