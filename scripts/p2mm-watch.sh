#!/usr/bin/env bash
#
# Project2MindMap — Commit Watch Hook
#
# This script runs Graphify on the current repo and saves the output to .p2mm/.
# On subsequent runs, it computes a diff showing what was added/changed/removed.
#
# USAGE:
#   ./scripts/p2mm-watch.sh              # Run manually
#   ./scripts/p2mm-watch.sh --install    # Install as post-commit git hook
#
# INTEGRATION WITH CLAUDE CODE / AI ASSISTANTS:
#   Add this to your CLAUDE.md or project instructions:
#
#   "After every commit, run `./scripts/p2mm-watch.sh` to update the mind map.
#    The diff at .p2mm/diff.md shows what functionality was added, changed, or removed.
#    Open the Project2MindMap web app and load .p2mm/graph.json to visualize."
#
set -euo pipefail

REPO_DIR="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
P2MM_DIR="$REPO_DIR/.p2mm"
PYTHON_BIN="${P2MM_PYTHON:-python3}"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}[p2mm]${NC} Project2MindMap commit watch"

# Check graphify is installed
if ! "$PYTHON_BIN" -c "import graphify" 2>/dev/null; then
  echo -e "${RED}[p2mm] Error: graphify is not installed.${NC}"
  echo -e "Install with: ${YELLOW}pip install graphifyy${NC}"
  exit 1
fi

# Create .p2mm directory
mkdir -p "$P2MM_DIR"

# Save previous graph if it exists
if [ -f "$P2MM_DIR/graph.json" ]; then
  cp "$P2MM_DIR/graph.json" "$P2MM_DIR/graph.prev.json"
  echo -e "${BLUE}[p2mm]${NC} Saved previous graph"
fi

# Run Graphify
echo -e "${BLUE}[p2mm]${NC} Running Graphify on $REPO_DIR..."
"$PYTHON_BIN" -c "
from pathlib import Path
from graphify.watch import _rebuild_code
_rebuild_code(Path('$REPO_DIR'))
print('GRAPHIFY_DONE')
" 2>&1 | tail -5

# Copy output to .p2mm/
if [ -f "$REPO_DIR/graphify-out/graph.json" ]; then
  cp "$REPO_DIR/graphify-out/graph.json" "$P2MM_DIR/graph.json"
  echo -e "${GREEN}[p2mm]${NC} Graph saved to .p2mm/graph.json"
else
  echo -e "${RED}[p2mm] Error: Graphify did not generate graph.json${NC}"
  exit 1
fi

# Copy report if available
if [ -f "$REPO_DIR/graphify-out/GRAPH_REPORT.md" ]; then
  cp "$REPO_DIR/graphify-out/GRAPH_REPORT.md" "$P2MM_DIR/GRAPH_REPORT.md"
fi

# Compute diff if previous graph exists
if [ -f "$P2MM_DIR/graph.prev.json" ]; then
  echo -e "${BLUE}[p2mm]${NC} Computing diff..."
  "$PYTHON_BIN" << 'PYEOF'
import json
import os

p2mm_dir = os.environ.get('P2MM_DIR', '.p2mm')
prev = json.load(open(f'{p2mm_dir}/graph.prev.json'))
curr = json.load(open(f'{p2mm_dir}/graph.json'))

prev_nodes = {n['id']: n for n in prev.get('nodes', [])}
curr_nodes = {n['id']: n for n in curr.get('nodes', [])}

added = [n for id, n in curr_nodes.items() if id not in prev_nodes]
removed = [n for id, n in prev_nodes.items() if id not in curr_nodes]
changed = []
for id, curr_n in curr_nodes.items():
    prev_n = prev_nodes.get(id)
    if prev_n and prev_n.get('label') != curr_n.get('label'):
        changed.append((prev_n, curr_n))

lines = ['# Diff do mapa mental', '']
lines.append(f'- Nós antes: {len(prev_nodes)}')
lines.append(f'- Nós depois: {len(curr_nodes)}')
lines.append(f'- Adicionados: +{len(added)}')
lines.append(f'- Removidos: -{len(removed)}')
lines.append(f'- Alterados: ~{len(changed)}')
lines.append('')

if added:
    lines.append('## Adicionados (novas funcionalidades)')
    for n in added:
        lines.append(f'- {n.get("label", n["id"])}')
    lines.append('')

if removed:
    lines.append('## Removidos (funcionalidades suprimidas)')
    for n in removed:
        lines.append(f'- {n.get("label", n["id"])}')
    lines.append('')

if changed:
    lines.append('## Alterados (funcionalidades modificadas)')
    for prev_n, curr_n in changed:
        lines.append(f'- {prev_n.get("label")} -> {curr_n.get("label")}')
    lines.append('')

with open(f'{p2mm_dir}/diff.md', 'w') as f:
    f.write('\n'.join(lines))

print(f'+{len(added)} -{len(removed)} ~{len(changed)}')
PYEOF

  if [ -f "$P2MM_DIR/diff.md" ]; then
    echo -e "${GREEN}[p2mm]${NC} Diff saved to .p2mm/diff.md"
    echo ""
    cat "$P2MM_DIR/diff.md"
  fi
else
  echo -e "${YELLOW}[p2mm]${NC} First run — no previous graph to diff against"
fi

# Get commit info if available
COMMIT_HASH=$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")
COMMIT_MSG=$(git log -1 --pretty=%s 2>/dev/null || echo "")
echo "$COMMIT_HASH $COMMIT_MSG" > "$P2MM_DIR/last-commit.txt"

echo ""
echo -e "${GREEN}[p2mm]${NC} Done! Open Project2MindMap and load .p2mm/graph.json"
echo -e "${BLUE}[p2mm]${NC} Commit: $COMMIT_HASH $COMMIT_MSG"

# Install as git hook if requested
if [ "${1:-}" = "--install" ]; then
  HOOK_FILE="$REPO_DIR/.git/hooks/post-commit"
  echo -e "${BLUE}[p2mm]${NC} Installing as post-commit hook..."
  cat > "$HOOK_FILE" << 'HOOK'
#!/usr/bin/env bash
# Project2MindMap post-commit hook — updates mind map after each commit
exec "$(git rev-parse --show-toplevel)/scripts/p2mm-watch.sh"
HOOK
  chmod +x "$HOOK_FILE"
  echo -e "${GREEN}[p2mm]${NC} Installed! The mind map will update after every commit."
fi
