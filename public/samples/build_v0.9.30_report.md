# Graph Report - gftest  (2026-07-30)

## Corpus Check
- 3 files · ~1,112 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 22 nodes · 31 edges · 5 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- build.py
- validate_extraction
- cluster.py
- cluster
- Graph

## God Nodes (most connected - your core abstractions)
1. `validate_extraction()` - 5 edges
2. `build_from_json()` - 4 edges
3. `build()` - 4 edges
4. `cluster()` - 4 edges
5. `_split_community()` - 4 edges
6. `cohesion_score()` - 4 edges
7. `build_graph()` - 3 edges
8. `score_all()` - 3 edges
9. `assert_valid()` - 3 edges
10. `Merge multiple extraction results into one graph.` - 1 edges

## Surprising Connections (you probably didn't know these)
- `build_from_json()` --calls--> `validate_extraction()`  [EXTRACTED]
  raw/build.py → raw/validate.py

## Import Cycles
- None detected.

## Communities (5 total, 0 thin omitted)

### Community 0 - "build.py"
Cohesion: 0.60
Nodes (4): build(), build_from_json(), Graph, Merge multiple extraction results into one graph.

### Community 1 - "validate_extraction"
Cohesion: 0.50
Nodes (4): assert_valid(), Validate an extraction JSON dict against the graphify schema. Returns a list of…, Raise ValueError with all errors if extraction is invalid., validate_extraction()

### Community 2 - "cluster.py"
Cohesion: 0.50
Nodes (3): build_graph(), Leiden community detection on NetworkX graphs. Splits oversized communities.…, Build a NetworkX graph from graphify node/edge dicts. Preserves original edge…

### Community 3 - "cluster"
Cohesion: 0.50
Nodes (4): cluster(), Run Leiden community detection. Returns {community_id: [node_ids]}. Community…, Run a second Leiden pass on a community subgraph to split it further., _split_community()

### Community 4 - "Graph"
Cohesion: 0.67
Nodes (4): cohesion_score(), Graph, Ratio of actual intra-community edges to maximum possible., score_all()

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `validate_extraction()` connect `validate_extraction` to `build.py`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Why does `build_graph()` connect `cluster.py` to `Graph`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Why does `cluster()` connect `cluster` to `cluster.py`, `Graph`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._