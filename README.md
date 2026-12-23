# Strata

Strata is a local stock screener for the first 1,000 positions in a saved VTI holdings snapshot. Compare companies, inspect financial tests, sort by five-year price growth, and export the current selection to CSV.

[Read the ranked report](Compounders.md) · [Download the full screen](VTI-screen.csv)

## Open the app

Open `Strata.html` in a browser for the standalone version. No installation or API key is needed.

To run the local server, install Node.js 20 or newer, open a terminal in this directory and run

```sh
node server.js --open
```

Visit [localhost:4173](http://localhost:4173). Stop the server with Control+C. On macOS, you can also double-click `Start Strata.command` and press Enter at the optional key prompt. No npm dependencies are required.

The offline assistant searches saved stock data. General AI is optional and requires a separately billed OpenAI API key. The server reads `OPENAI_API_KEY` and accepts an optional `OPENAI_MODEL` override. Online questions, recent chat and research context are sent to OpenAI. Keep credentials out of source files and commits.

## Explore the screen

- The three featured companies rank highest among qualified stocks. Each mini chart shows five annual ROE readings on its own scale.
- **Top 20** shows up to 20 verified passes. **Top 100 overall** includes every review status. Choose **All holdings** before searching the entire snapshot.
- Select a row for the financial tests and sources. Check two or more rows to compare them. Scroll horizontally for additional figures and the thesis.
- **Export CSV** includes all matching rows across pages. **Motion** pauses animations and remembers your choice in the browser.

## Data and scoring

The holdings snapshot is dated November 30, 2026. The analysis is dated December 23, 2026 and uses FY2025 or FY2026 annual results. It does not update automatically.

Qualification requires five-year revenue CAGR above 10%, diluted EPS CAGR above 15%, five-year average ROE above 18%, positive free cash flow, FCF CAGR above 15%, debt/equity below 0.50 and EBIT/interest above 5×. Unverified passes remain incomplete.

| Component | Maximum points |
| --- | ---: |
| Financial tests | 54 |
| EBIT versus sector, forward PEG, reinvestment, diluted shares, insiders and institutional ownership | 36 |
| Annualized share price growth, 2021–2025 | 10 |

Each positive percentage point of annualized price growth earns half a point, capped at 20% growth. Dividends are excluded. Missing measures earn zero. Partial scores cover only financial tests, so the overall ranking favors companies with more complete data. See the [report](Compounders.md) for sources, periods and scoring details.

## Development

Edit `index.html` for layout and styling, `app.js` for interactions and ranking, and `data.js` for snapshot inputs and scoring. Run these commands after edits.

```sh
node test.js
node test-motion.js
node report.js
python3 build.py
```

The tests run locally with mocked browser and AI behavior. The last two commands regenerate the report and standalone HTML. To refresh `VTI-screen.csv`, choose All holdings, clear the search, sort by overall score and export the CSV. Save it under that filename.

This tool is for research. Verify figures against current filings before making investment decisions.
