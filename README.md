# sitemap-differ

Diff two sitemap.xml files and list added and removed URLs. Reads only <loc> and <lastmod>, normalizes fragments and trailing slashes, and exits 1 when the sets differ.

```sh
node --experimental-strip-types src/cli.ts old.xml new.xml
```

Add --jsonl for one JSON object per change, or --quiet for exit status only.

Tests: node --experimental-strip-types --test tests/*.test.ts
