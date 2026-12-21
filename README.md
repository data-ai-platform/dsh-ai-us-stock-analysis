# AI US Stock Analysis

[简体中文](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/blob/main/README.zh.md) · [Mac ZIP](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.2.3/dsh-ai-us-stock-analysis-0.2.3-mac.zip) · [DSH .tgz](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.2.3/dsh-ai-us-stock-analysis-0.2.3.tgz)

Which of five stocks gained ground, and which fell furthest from its peak? Compare them over the same 60 trading days, then switch from indexed prices to a correlation heatmap.

> Compare NVDA, AAPL, MSFT, TSLA and GOOGL over the last 60 trading days. Analyze cumulative returns, annualized volatility, maximum drawdown and correlations. Generate a normalized price chart and a correlation heatmap.

[![NVDA, AAPL, MSFT, TSLA and GOOGL over 60 trading days](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/tour-en.gif)](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/comparison-en.png)

[Indexed prices](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/comparison-en.png) · [Correlation heatmap](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/correlation-en.png) · Historical example, 2026-09-25 – 2026-12-18

## Get started

Use DeepSeek Harness 0.3 and a cloud account. **Your question goes to the cloud service and may use account credits.** Run DSH and your browser on the same computer.

1. **Mac desktop:** Start DSH once, then quit. Extract the [Mac installer](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.2.3/dsh-ai-us-stock-analysis-0.2.3-mac.zip) and run `bash install.command` in the extracted folder. The installer backs up your desktop profile. Alternatively, download the [plugin package](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.2.3/dsh-ai-us-stock-analysis-0.2.3.tgz) and install it by local path in DSH.
2. Restart DSH. Open **Plugins → AI US Stock Analysis → Sign in** and authorize in your browser.
3. Send the prompt above. The card checks progress every 12 seconds while the chat is open. Analysis continues in the cloud if you leave.
4. Switch charts or select a chart to enlarge it. Choose **View full report** to inspect the methodology and ask follow-up questions in the original session.

## Two more prompts

- How many US stocks rose and fell in the last five sessions? Show the median daily return and flag gaps in coverage.
- Compare AAPL and MSFT over the last 30 common trading days. Plot both starting at 100 and identify each maximum drawdown.

## Reading the report

Adjusted daily closing prices from US Equity Daily Trading Data. Check the latest session, adjustment basis and any missing dates. For comparisons, ask for trading days shared by all tickers. Historical data is for research only. The plugin has no live quotes or order execution.

The card extracts highlights locally from the cloud report. Time series show recent rows first. Available charts depend on the response. The interface supports English and Chinese and defaults to English. Report text and chart labels may use a different language.

## Troubleshooting

- **Updates paused?** Select Refresh after 20 minutes. If submission was interrupted, check the original session before retrying to avoid a second charge.
- **Missing chart or metric?** Open the full report to check coverage or view charts that could not load in chat.
- **Sign-in stuck?** Complete authorization on the DSH computer. The callback uses a temporary loopback address. Reconnect in plugin settings if access expires.

## Data and permissions

The plugin sends your question, dataset ID and analysis instructions to the cloud service. Follow-ups include the conversation ID. The plugin reads the matching response and loads chart images. Credentials are stored in a local file shared by compatible plugins and profiles under the same OS user. Use a trusted computer. Keep credentials and private account details out of prompts and issue reports.

## Build from source

Run these commands at the repository root with Node.js 22.18+ and npm. Tests use fixtures and do not submit cloud analyses.

```sh
npm ci
npm test
npm run check:package
```

With the DSH CLI installed, add your local build to the web profile.

```sh
dsh plugin --profile web add "file:$PWD/dist/dsh-ai-us-stock-analysis-0.2.3.tgz"
```

For the desktop archive, run `npm run pack:mac`. The installer and package appear in `dist/`.

OAuth and host integration adapted from [AI Visual Data Report](https://github.com/data-ai-platform/dsh-ai-visual-data-report) and [AI Video Generator](https://github.com/data-ai-platform/dsh-ai-video-generator). [Report an issue](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/issues).
