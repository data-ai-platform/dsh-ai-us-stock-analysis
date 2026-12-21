# AI US Stock Analysis


DeepSeek Harness 0.3 桌面插件。通过云端分析接口使用 US Equity Daily Trading Data 复权日线。无专属 Skill，不提供实时行情和交易。以实际返回的日期、缺失记录和价格口径为准。

## 0.2.3 · 分析摘要

DSH 展示简短结论、精选指标和可切换的图表。点击图表放大，点击「查看完整报告」打开原会话，核对计算口径、完整数据和分析依据。摘要由本机从 Markdown 提取，不额外请求模型。原报告结构不同或图片无法访问时，可直接打开原会话。报告正文沿用云端语言设置。

The plugin name stays in English. Controls follow the DSH interface language, with English as the fallback. Cloud report content follows the service settings.

## 安装和试用

Mac 用户先启动一次 DeepSeek Harness，退出后解压安装包，双击 install.command（或在解压目录执行 bash install.command）。脚本备份 desktop 配置并使用本地 DSH 的 pnpm 添加插件。重新打开 DSH，在插件设置中检查登录状态。浏览器和 DSH 需在同一台机器上。重新授权会影响其他共用登录的插件。问题会发送至云端，可能消耗账号额度。

> 用 AI US Stock Analysis 对比 NVDA 和 AAPL 最近 30 个共同交易日的复权收盘价，列出涨跌幅和最大回撤，绘制起点为 100 的对比图，用中文回答。

> 在刚才的美股分析会话里把时间延长到 90 个交易日。

打开对话时卡片每 12 秒检查一次进度，20 分钟后可手动刷新。失败时先检查原会话，避免重复扣费。图表仅加载受信任域名下的图片。未展示的产物可通过原会话查看。安装多个分析插件时可在提问中指明插件名。

## Development

Use Node 22.18+ and npm. Run npm ci, npm test, npm run pack:mac. Release archives appear under dist/. Tests use mock data. Only us_stock_analyze submits a question. us_stock_status checks a specific message. OAuth and host integration adapted from data-ai-platform/dsh-ai-video-generator and dsh-ai-visual-data-report.
