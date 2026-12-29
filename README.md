# AI US Stock Analysis

[简体中文](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/blob/main/README.zh.md) · [Mac ZIP](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.11.15/dsh-ai-us-stock-analysis-0.11.15-mac.zip) · [DSH .tgz](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.11.15/dsh-ai-us-stock-analysis-0.11.15.tgz)

Price and candlestick requests use a lightweight quote workflow. Comparisons, explanations and risk questions use full analysis. KLineChart supports daily, weekly and monthly bars plus technical indicators. Close-only data falls back to a returns chart. Range controls use the retrieved sample, so boundary periods can be partial.

Which of five stocks gained ground, and which fell furthest from its peak? Compare them over the same 60 trading days, then switch from cumulative returns to a correlation heatmap.

> Compare NVDA, AAPL, MSFT, TSLA and GOOGL over the last 60 trading days. Analyze cumulative returns, annualized volatility, maximum drawdown and correlations. Generate a normalized price chart and a correlation heatmap.

[![NVDA, AAPL, MSFT, TSLA and GOOGL over 60 trading days](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/tour-en.gif)](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/comparison-en.png)

[Indexed prices](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/comparison-en.png) · [Correlation heatmap](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/correlation-en.png) · Historical example, 2026-09-25 – 2026-12-18

## Get started

A cloud account is required. **Your question goes to the cloud service and may use account credits.** Run DSH and your browser on the same computer.

1. **Mac desktop:** Start DSH once, then quit. Extract the [Mac installer](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.11.15/dsh-ai-us-stock-analysis-0.11.15-mac.zip) and run `bash install.command` in the extracted folder. The installer backs up your desktop profile. Alternatively, download the [plugin package](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.11.15/dsh-ai-us-stock-analysis-0.11.15.tgz) and install it by local path in DSH.
2. Restart DSH. Open **Plugins → AI US Stock Analysis → Sign in** and authorize in your browser.
3. Send the prompt above. The tool requests `deepseek-v4.1-flash` and shows available preliminary data while the report is being prepared. There is no plugin time limit on the analysis. Stopping the turn stops local polling. The cloud job may continue.
4. Switch charts or select a chart to enlarge it. Choose **View full report** to inspect the methodology and ask follow-up questions in the original session.

## Two more prompts

- How many US stocks rose and fell in the last five sessions? Show the median daily return and flag gaps in coverage.
- Compare AAPL and MSFT over the last 30 common trading days. Plot both starting at 100 and identify each maximum drawdown.

## Reading the report

Adjusted daily closing prices from US Equity Daily Trading Data. Check the latest session, adjustment basis and any missing dates. For comparisons, ask for trading days shared by all tickers. Historical data is for research only. The plugin has no live quotes or order execution.

Charts follow report order and use the supplied ECharts options or the corresponding report image. 


## Troubleshooting

- **Still waiting?** The plugin has no overall analysis deadline. Available previews appear in the conversation. If submission was interrupted, check the original session before retrying to avoid a second charge.
- **Missing chart or metric?** Open the full report to check coverage or view charts that could not load in chat.
- **Sign-in stuck?** Complete authorization on the DSH computer. The callback uses a temporary loopback address. Reconnect in plugin settings if access expires.

## Data and permissions

The plugin sends your question, dataset ID and analysis instructions to the cloud service. Follow-ups include the conversation ID. The plugin reads the matching response and chart images. It reads CSV and Parquet files locally to show provisional charts before completion. Each follow-up requests a unique file prefix to keep older results out. Compact summaries and chart values may be stored in DSH history. Credentials are stored in a local file shared by compatible plugins and profiles under the same OS user. Use a trusted computer. Keep credentials and private account details out of prompts and issue reports.

## Build from source

Run these commands at the repository root with Node.js 22.18+ and npm. Tests use fixtures and do not submit cloud analyses.

```sh
npm ci
npm test
npm run check:package
```

With the DSH CLI installed, add your local build to the web profile.

```sh
dsh plugin --profile web add "file:$PWD/dist/dsh-ai-us-stock-analysis-0.11.15.tgz"
```

For the desktop archive, run `npm run pack:mac`. The installer and package appear in `dist/`.

OAuth and host integration adapted from [AI Visual Data Report](https://github.com/data-ai-platform/dsh-ai-visual-data-report) and [AI Video Generator](https://github.com/data-ai-platform/dsh-ai-video-generator). [Report an issue](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/issues).

Available data and interactive HTML reports appear in chat. Enlarge the preview to explore it. The final view uses the report for this message, with charts or a table as fallback. Open the full report to continue in the original conversation.

After signing in, reply **Signed in, please continue** in the same chat or click **Continue analysis** on the original card. Both use the same request. Confirming sign-in alone does not submit it. Pending requests stay in memory for 30 minutes. Resend the question after expiry or restart if it was never submitted. Submitted task IDs are saved locally so a refresh only checks the existing task.

Host compatibility: DSH `>=0.1.7-alpha.1`. Representative releases through `0.4.0-alpha.1` were tested; newer releases are not blocked by an artificial upper limit. The globe menu switches controls among 12 languages for this chat. Auto follows each question. Reports keep their original language.

## News and interval analysis

Questions about news, announcements or drivers may trigger a public web search by the cloud service. Say “no web search” to opt out. Markers use publication dates. They establish neither event timing nor causality. Source links open external sites.

Drag over the daily series or adjust the two sliders to select an interval. Change uses the first and last observations. Confirm a follow-up before sending it. Follow-ups can use account credits.

### Event dates and public sources

When news is requested the plugin may read up to seven public HTTPS articles on approved sites and the official DeepSeek update log for matching models. It sends no sign-in credentials or conversation text to those sites. Sites can see the network address of the DSH host. Publication dates, search dates, and observed changes are distinct. Hover or select a date to compare. Use “no web search” to opt out.

## Plugin updates

Open the plugin settings to check versions, read release notes or manage **Install when idle**. Automatic checks are enabled by default. Opening a report or returning to DSH reuses checks for 15 minutes. While DSH stays open the plugin also checks hourly. If an update is available, the plugin can fetch public release notes from its GitHub repository. This request contains no analysis or chat content.

Install when idle defaults to on for desktop npm packages managed by DSH Market. You can turn it off at any time. It uses DSH Market for eligible npm releases on desktop, waits for two minutes of inactivity away from the report and defers during analysis or authorization. Local packages stay on their existing source. Save your work and fully restart DSH to load the installed version.
