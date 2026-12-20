# Python in Motion reports

The shared template in this directory generates both standalone edition pages. Edit the sources here, then run these commands from the project root.

```sh
python3 _source/build.py
node _source/render-infographic.cjs ai
node _source/render-infographic.cjs data-and-ml
```

The first command uses the Python standard library. The rendering commands use Node.js, puppeteer-core and local Chrome. Set CHROME_PATH to the browser executable if it differs from the macOS default.

- report.html, report.css and report.js control layout, styling and behavior.
- methodology.html supplies the shared explanation of how the reports are compiled.
- Each edition JSON holds the December 2026 package data, repository metrics, category names and default overview size. Daily download counts are ordered oldest first. The first 30 entries form the prior period and the last 30 form the current period.
- The graphics show three libraries per category across 27 categories per edition. Both use all ten packages per category to calculate growth.

The build uses local snapshots. It does not fetch fresh data or publish the site.

The descriptions.json file supplies library summaries. Each report generates its downloadable CSV in the browser from the embedded snapshot.
