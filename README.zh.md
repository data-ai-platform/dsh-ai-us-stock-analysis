# AI US Stock Analysis

[English](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/blob/main/README.md) · [Mac ZIP](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.11.15/dsh-ai-us-stock-analysis-0.11.15-mac.zip) · [DSH .tgz](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.11.15/dsh-ai-us-stock-analysis-0.11.15.tgz)

直接问 K 线或价格会优先获取轻量行情。比较、解读和风险问题会进入深度分析。行情图使用 KLineChart，支持日、周、月聚合与技术指标。仅有收盘数据时改用收益走势。范围取决于本次查询，首尾周期可能不完整。

五只股票中，哪只上涨了？哪只从高点回落最多？用同样的 60 个交易日比较表现，再切换到相关性热力图，查看它们的涨跌有多同步。

> 比较 NVDA、AAPL、MSFT、TSLA 和 GOOGL 最近 60 个交易日的累计收益率、年化波动率、最大回撤和相关性，绘制归一化价格走势图和相关性热力图。

[![五只美股的 60 个交易日表现](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/tour-zh.gif)](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/comparison-zh.png)

[价格走势](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/comparison-zh.png) · [相关性热力图](https://raw.githubusercontent.com/data-ai-platform/dsh-ai-us-stock-analysis/main/assets/correlation-zh.png) · 历史示例 2026-09-25 – 2026-12-18

## 开始使用

需要云端账号。**分析问题会发送至云端，可能消耗账号额度。** 浏览器和 DSH 需要运行在同一台电脑上。

1. **Mac 桌面版**先启动一次 DSH，退出后解压 [Mac 安装包](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.11.15/dsh-ai-us-stock-analysis-0.11.15-mac.zip)，在解压目录中运行 `bash install.command`。安装脚本会备份桌面配置。也可以下载 [插件包](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/releases/download/v0.11.15/dsh-ai-us-stock-analysis-0.11.15.tgz)，在 DSH 中通过本地路径安装。两种方式任选其一。
2. 重启 DSH，打开「插件 → AI US Stock Analysis → 登录授权」，在浏览器中完成登录。
3. 发送上面的示例。插件默认请求 `deepseek-v4.1-flash`，在当前回合逐步展示可用数据，不设分析总时限。停止本轮对话会停止本地查询，云端任务可能仍会继续。
4. 有可比的百分比指标时，可在交互图表中切换指标，也可切回报告原图并点击放大。点击「查看完整报告」进入原会话，核对计算口径或继续追问。

## 再试两个问题

- 最近五个交易日，美股每天有多少股票上涨和下跌？列出每日涨跌幅中位数，标注数据覆盖不全的日期。
- 比较 AAPL 和 MSFT 最近 30 个共同交易日的表现，绘制起点为 100 的走势，标出各自的最大回撤。

## 如何读懂结果

使用 US Equity Daily Trading Data 的复权日收盘价。比较前请查看最近交易日、复权口径和缺失记录。建议指定所有股票都有数据的共同交易日。 历史数据仅供研究，插件不提供实时行情，也不能下单。

图表按报告顺序展示，优先使用报告提供的 ECharts 配置，无法加载时显示对应图片。

## 常见问题

- **还在等待？** 插件没有分析总时限。可用的预览会直接在对话中显示。提交中断时先查看原会话，避免重复扣费。
- **图表或指标没出现？** 先打开完整报告，确认是否有对应数据。网络无法访问图表时也可以通过原会话查看。
- **登录失败？** 请在运行 DSH 的电脑上完成授权，允许浏览器返回本机临时回调地址。授权过期后可在插件设置中重新授权。

## 数据和权限

插件向云端发送问题、数据源标识和分析指令，追问时还会发送会话标识。客户端按消息读取结果和图表，在本地解析本轮 CSV 和 Parquet 文件。追问时按本轮的文件前缀筛选。DSH 对话历史可能保留精简摘要和图表数值。登录凭据保存在当前系统用户的本地文件中，同一用户的多个配置和兼容插件可共用登录。请在可信设备上使用，不要把凭据或私密账户信息粘贴到聊天或问题反馈中。

[从源码构建](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis#build-from-source) · [反馈问题](https://github.com/data-ai-platform/dsh-ai-us-stock-analysis/issues)

分析中的指标和可用看板在对话内更新。看板可放大，定稿后按本轮报告标识加载。无兼容看板时展示报告图表或表格。完整报告入口返回原分析会话。

登录后，在同一对话回复「已登录，请继续分析」，或点击原卡片的「继续分析」，二选一即可。两种方式共用同一任务；只说「已登录」不会提交。待提交的问题仅在插件进程内保留 30 分钟。重启或过期后请重发原问题。提交后本地保存任务标识，刷新卡片只查询原任务。

宿主兼容：DSH `>=0.1.7-alpha.1`。已抽测至 `0.4.0-alpha.1`；不设人为上限，未逐版验证未来版本。地球图标可切换 12 种界面语言，手动选择仅对当前对话生效。选择自动后跟随每轮提问，原报告语言保持不变。

## 资讯与区间分析

询问新闻、公告或变化原因时，云端分析会按需搜索公开资讯。可在问题中注明“不要联网”。来源按报道日期显示，日期不代表事件发生日，也不能证明因果关系。点击标题会离开 DSH，打开外部网站。

有每日序列时，可在报告下方拖选区间，或用两个滑块调整起止日期。区间变化按首尾观测值计算。追问需要确认发送，可能消耗额度。

### 事件与日期核验

请求资讯时，插件可能向限定站点读取最多七篇 HTTPS 公开文章，并为相关模型核对 DeepSeek 官方更新记录。不会向这些网站发送登录凭证或对话正文，网站可见运行 DSH 的设备的网络地址。报道日期、检索日期、数据异动分别标示。点击日期可查看详情。提问中注明“不要联网”可关闭搜索。

## 插件更新

在插件设置中可以检查版本、查看更新记录、管理「空闲时自动安装」。默认开启自动检查，进入报告或回到 DSH 时复用 15 分钟内的检查结果，长时间运行时每小时检查一次。发现可用更新时，插件可能从该插件的 GitHub 仓库获取公开更新说明。请求中不包含对话或分析内容。

市场管理的桌面 npm 包默认开启空闲自动安装，可随时关闭。桌面端通过 DSH Market 安装符合条件的 npm 版本，离开报告且空闲两分钟后才会尝试，分析或授权期间暂缓。本地安装包保留原有来源。保存工作并完全退出再打开 DSH，新版才会生效。
