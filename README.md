# NAS Market V1 · v1.0.0

> [!IMPORTANT]
> **NAS Market 的后续开发、更新和使用说明已全部迁至 [NAS Market V2](https://github.com/LibraHo/personal-tradingview-2#readme)。**
>
> **为什么迁移到 V2？** 随着多图看盘、多周期指标和全市场扫描的加入，V1 在 NAS 上读取历史 K 线、反复计算指标时的等待越来越明显。V2 用 Rust 重写了这些核心环节，并在浏览器中使用自研的 Rust/WASM K 线引擎，同时保留原来的操作习惯、SQLite 数据格式和 API 路径。[查看主要变化与性能实测](https://github.com/LibraHo/personal-tradingview-2#为什么迁移到-v2)。
>
> 新部署请从 [V2 部署指南](https://github.com/LibraHo/personal-tradingview-2#部署) 开始。已有 V1 实例请先阅读 [从 V1 迁移](https://github.com/LibraHo/personal-tradingview-2#从-v1-迁移)。本仓库保留 V1 源码和历史文档，供现有用户对照与回退。更新仓库不会自动切换已部署的服务。

## 版本说明

`v1.0.0` 是 V1 的维护基线。查看历史代码时请使用同名 Git 标签。后续功能开发在 V2 进行。已部署的 V1 实例不会因仓库更新而自动升级。

## 项目缘起

上班时，我只能用手机看行情。手机屏幕小，看图不方便，行情 App 里也看不到我自己写的指标。所以我决定在 NAS 上搭一个网页看盘工具，打开浏览器就能看行情，也能用上自己习惯的指标。

NAS Market 是部署在 NAS 上的 A 股与美股看盘、交易计划和复盘工作台。它连接已有的 moomoo OpenD，提供实时与历史 K 线、技术指标、扫描结果，以及按市场保存的交易档案。看盘页面默认只读；可选的 HTTPS 美股交易台见 [交易平台说明](TRADING.md)。

## 重点功能

| 功能 | 可以做什么 |
| --- | --- |
| 开放 API | 行情、扫描和复盘接口分别提供机器凭证与权限范围；可在 HTTPS「API 管理」查看 OpenAPI、签发或撤销凭证。API 请求有独立的读写权限，浏览器登录不会直接变成 Agent 凭证。 |
| 行情扫描与持续检测 | 自选分组或板块范围内，使用已接入扫描目录的指标自定输出线、参数、比较方式和多周期条件；按 AND/OR、历史窗口与连续根数筛选命中。方案可保存，后台监控按间隔运行并记录事件，网页关闭后仍可继续。详见 [扫描 API](docs/SCANNER-API.md)。 |
| 沪深打板行情 | 在 A 股板块雷达中回看最近五个交易日的封板、炸板和回封情况，查看封板时间、换手率及封单金额占比。字段与单位见[扫描 API](docs/SCANNER-API.md)。 |
| 交易计划与复盘 | 在图表创建结构化计划，记录入场/出场条件、前高前低、平台、缺口、防守位、止盈位和仓位安排；保存版本历史，关联真实成交。每日与每周复盘可引用计划和成交，并回查引用来源。 |
| Agent 接入 | Agent 可凭 `review:read` / `review:write` 访问复盘 API，读取计划、成交、持仓及日周记录，再按当前版本写入更新。仓库提供 [API 文档](docs/REVIEW-API.md)和 [OpenClaw skill 与客户端](integrations/openclaw/review/SKILL.md)；Agent 草稿也可复制到图表计划编辑器，由用户检查后保存。 |
| AI 盘面分析与计划填表 | 在安全看盘入口的「设置 → AI 助手」配置 OpenClaw。图表中的「AI 盘面分析」展示各周期的行情样本和解读。交易计划编辑器可一键补齐草稿中的空项，核对后保存。详见[交易计划 Agent 接入](docs/PLAN-AGENT.md)。 |
| 特色指标 | 除内置指标外，可编写简易价格公式或受限 Python 指标，设置参数、主图/副图及适用周期，并保存模板。Agent 可用独立画线 API 把分析出的支撑位、压力位标在图表上；美股挂单密集线则按 OpenD 盘口深度和自定金额、股数门槛显示买卖盘价位。详见 [指标说明](docs/INDICATORS-20261105.md)。 |

扫描支持自定指标条件和已接入的移植公式；在图表中临时编写的 Python 指标目前不会自动加入后台扫描目录。

行情与交易权限以 OpenD 登录账号和券商实际授权为准。Agent 接入用于查询、记录和复盘；计划保存不等于自动下单。

## 官方能力与边界

| 项目 | 结论 |
| --- | --- |
| 全时段历史 K 线 | `request_history_kline(..., session=Session.ALL)`；仅美股、60 分钟及以下，OpenD 至少 9.2.4207。日线仅提供常规时段视图。 |
| A 股历史与实时 K 线 | 使用 `SH.600519`、`SZ.000001` 格式，按北京时间解析；请求使用 `Session.NONE`。A 股不使用美股的 `Session.ALL`；行情权限取决于 OpenD 登录账号。 |
| 全时段实时 K 线 | `subscribe(..., session=Session.ALL)`；仅支持 K 线、分时与逐笔等相应订阅类型。隔夜行情需美股 LV1 或更高权限。 |
| 单独隔夜 K 线 | `Session.OVERNIGHT` 不能用于历史 K 线或实时订阅；本项目从 `ALL` 数据中按美东时间筛选。 |
| 权限 | OpenAPI 行情权限可能与 moomoo App 不同。若权限不足，接口返回真实错误。某些证券可能没有隔夜交易或对应数据。 |
| 额度 | 订阅每只股票每种数据类型占 1 个额度；官方列出的基础订阅额度为 100，具体账号可能不同。历史 K 线配额按过去 7 天请求过的不同股票计算，不按周期重复计数。 |
| 频率 | 官方建议请求间隔至少 0.5 秒；服务对历史分页延迟 0.52 秒，缓存避免重复查询。 |
| 自选报价 | `get_market_snapshot` 可批量获取价格、昨收，以及美股盘前、盘后和隔夜独立价格与涨跌幅字段。只有 OpenD 实际返回数值时网页才显示对应标签；数值与实时性仍受账号权限及证券交易情况限制。 |

文档：[订阅](https://openapi.moomoo.com/moomoo-api-doc/en/quote/sub.html)、[历史 K 线](https://openapi.moomoo.com/moomoo-api-doc/en/quote/request-history-kline.html)、[市场快照](https://openapi.moomoo.com/moomoo-api-doc/en/quote/get-market-snapshot.html)、[实时回调](https://openapi.moomoo.com/moomoo-api-doc/en/quote/update-kl.html)、[权限与额度](https://openapi.moomoo.com/moomoo-api-doc/en/intro/authority.html)、[股票代码与时段](https://openapi.moomoo.com/moomoo-api-doc/en/qa/quote.html)。A 股 OpenAPI 行情权限可能因账户和 OpenD 登录地区而不可用，网页会显示真实错误。

## 部署

OpenD 容器的构建、目录准备与启动步骤见 [moomoo-opend-docker 部署说明](https://github.com/LibraHo/moomoo-opend-docker#部署)。NAS Market 只连接该容器；更新本项目无需重建或重启 OpenD。NAS Market 自身的生产配置与回滚说明见 [部署状态](DEPLOYMENT.md)和[合并部署说明](docs/COMBINED-DEPLOYMENT.md)。

1. 确认 OpenD 已登录，版本至少 9.2.4207；确认 NAS 容器可访问 OpenD TCP 端口。例如 OpenD 在 `moomoo-opend_default` Docker 网络中，本项目可用容器名 `moomoo-opend:11111` 连接，无须公开 OpenD 端口。本项目只部署看盘网页，不会启动第二个 OpenD。
2. 在本目录复制 `.env.example` 为 `.env`，按实际 Docker 网络、容器名、端口和 RSA 私钥路径调整 `OPEND_NETWORK`、`OPEND_HOST`、`OPEND_PORT`、`OPEND_RSA_SOURCE`。Compose 将已有的私钥只读挂载进看盘容器；私钥不要提交到仓库。
3. 执行 `docker compose up -d --build`。局域网使用时可设置 `WEB_BIND=0.0.0.0`，然后访问 `http://<NAS局域网IP>:8088`。OpenD 本身仍只在 Docker 网络或宿主机回环地址可见。
4. 如通过极空间远程访问，在登录后的入口中添加 `http://<NAS局域网IP>:8088`。外层认证与 HTTPS 由远程访问服务提供；应用的 8088 端口在家庭局域网内仍是 HTTP，默认无独立密码。不要在路由器上将 8088 转发到公网。
5. `/api/status` 可查看 OpenD 连接及订阅数量；初次访问图表才会连 OpenD。若极空间远程访问不代理 WebSocket，历史图表可用，但实时推送需要另设支持 WebSocket 的 HTTPS 反向代理。

如果只在 NAS 本机的反向代理后使用，可把 `WEB_BIND` 改回 `127.0.0.1`。配置文件可设置缓存目录、默认自选股、活动订阅上限与历史天数。

Compose 默认使用 `Dockerfile.nas`，复用本机已有的 `moomoo-opend:local` Python 镜像与 SDK；新容器的入口已覆盖，只启动 FastAPI，不启动第二个 OpenD。`Dockerfile` 是可移植版本；没有该本地镜像时，把 Compose 的 `dockerfile` 改成 `Dockerfile`。

## AI 双向接入

在「设置 → AI 助手」配置 Agent，NAS Market 可以向它发送所选标的的行情，获取盘面分析、画线候选和交易计划草稿。反过来，外部 Agent 可以在「API 管理」查看接口及凭证范围，按授权读取行情、运行扫描、记录复盘；管理图上对象使用独立的画线凭证。模型网关凭证保存在服务端。

## 功能与交互

- 在「设置 → AI 助手」启用 OpenClaw（或已配置 Agent 的服务端默认连接）后，选中图表并点击「AI 盘面分析」。1 分钟图默认参考小时线和日线，小时图参考日线和周线，日线图参考周线和月线。可以取消参考周期，或自选最多三个更高周期。
- 点击「开始分析」时读取该标的的最新行情。主周期最多取 80 根 K 线，每个参考周期最多取 40 根，包含开高低收和成交量。美股分时沿用当前图表时段，日、周、月线和 A 股使用常规时段。结果列出各周期的实际根数、最后一根的时间及缓存状态。普通看盘、安全看盘和外网反向代理入口都在当前页面弹出分析面板，提交后面板保持打开，完成后原地展示报告。分析期间也可点「返回看盘」，任务完成时会自动打开报告。可以在同一浏览器、同一入口的「归档」中按完成时间重读报告。
- 交易计划的「点位候选 → 斐波那契回撤」按所选参考周期列出最近已确认波段的起止时间、价格与七档回撤位，可选作防守或止盈。在「AI 画线」可预览并添加回撤线；顺势扩展默认在已收盘 K 线突破波段终点后显示，也可手动选择。
- 「AI 画线 → 附近支撑 / 压力」根据最新价、距离及测试后的价格反应筛选候选，并展示所选价位的依据。
- 自选股快速切换、1/2/4 图、每图独立周期；选中图后顶部周期按钮作用于该图。
- 美股和 A 股为两个独立工作区，各自保存图表布局、周期、指标、自选分组和“精选”组。可创建、重命名、删除分组，在当前分组添加或移除股票；星标可快速加入或移出精选。旧版美股自选会迁入美股精选组。
- 左侧“从 moomoo 导入分组”通过 OpenD 只读接口读取自定义自选分组和 Favorites；美股和沪深 A 股按代码分别放入对应工作区。同名组按稳定 ID 更新，手工建立的组会保留。导入是手动操作；再次导入会用 moomoo 当前组内股票覆盖上次导入的对应组，不向 moomoo 写回。香港股等当前不支持的市场不会进入工作区。OpenD 对自选接口有限频，分组较多时导入可能需要约一分钟。
- Python 自定义指标允许受限导入 `math` 与 `statistics` 中常用函数，例如 `import math`、`from statistics import mean`。其他包和对象属性访问仍受限制；计算在短时、限内存的独立进程中执行。
- BBI 默认叠加在主图，常用参数为 3/6/12/24。美股与 A 股的指标配置分别保存，可在各自的“指标管理”中增删与调整。分钟线初次只读取最近几天以节省资源；向左拖动至图表边缘或点击“更早 K 线”会按需从本地缓存及 OpenD 加载更早数据，分钟线默认最多保留 30 天。日线默认读取约两年，可按需向前加载至本地五年保留范围。断线重连时会补齐最新 K 线，日线在网页可见时每五分钟校正一次。
- 左侧按“工作区切换 → 自选分组 → 组内股票”排列。股票行展示 OpenD 快照当前价、相对昨收涨跌幅、美股盘后及隔夜涨跌幅（若有）。当前分组每 20 秒批量刷新一次；浏览器页签隐藏时暂停刷新，关闭网页后不再请求快照。后端对相同股票组合做 15 秒缓存。
- 1m、5m、15m、30m、60m、2小时、4小时、日线；全时段、盘前+盘中+盘后、常规时段筛选。
- A 股支持同样的 K 线周期，但只显示常规交易时段；时间轴使用北京时间。美股继续使用美东时间和原有时段选择。
- 日线默认读取最近 730 天，可通过 `DAILY_HISTORY_DAYS` 调整；分钟线默认读取最近 5 天，可通过 `HISTORY_DAYS` 调整。历史范围由 OpenD 权限、股票上市日期及可提供的数据决定。
- MACD、VWAP、BBI、ATR、DMI/ADX、EMA、SMA、BOLL、RSI、成交量与均量；指标无限数量，参数用 JSON 编辑，模板存 SQLite。例：MACD `{"fast":12,"slow":26,"signal":9}`，VWAP `{"reset":"session"}` 或 `day` / `never`。
- 在“指标管理”中，每个指标可分别选择适用的图 1–4 和周期 1m、5m、15m、30m、60m、2小时、4小时、日线；两个条件同时满足才绘制。已有指标没有范围配置时默认用于所有图和周期，已有工作区与模板可继续使用。范围随工作区和指标模板保存到 NAS SQLite。
- 自定义指标可选“简易公式”或“Python”。Python 模式提供 `O/H/L/C/V` 价格与成交量序列、`TIME/SESSION/TRADE_DATE` 元数据、`PARAMS` 数值参数，以及 `SMA/EMA/REF/HHV/LLV` 函数。把一条序列或最多 8 条序列组成的字典赋给 `result`；编辑后可保存进指标模板，并同样选择主图/副图及适用图、周期。新建时可设置参数默认值，添加后在指标管理中单独调整每个参数。语法错误在编辑处标出行号，运行错误显示在图表。示例见下方。Python 代码在独立进程按需计算，限制 4000 字符、500 个语法节点、5000 根 K 线、128 MB 内存及 3 秒运行时间；仅允许受限导入 `math` 和 `statistics`，不允许文件、网络操作或第三方包。它是受限的 Python 指标环境，不是通用 Python 控制台。
- 可画水平价格线和两点趋势线并持久化。多图可同步时间轴与十字光标；不同股票价格轴不共用尺度，十字光标的横向价格值仅作参考。现版本应视为首个可用版本，而非与 TradingView 功能完全对等。
- 当前 K 线通过 OpenD 回调写入缓存和 WebSocket；同时间戳用 SQLite 主键覆盖，处理校正与重复推送。浏览器断线 5 秒重连；后端每 20 秒检查订阅并重新订阅，每 10 分钟重新拉取最近两天用于修正缺口。最近历史默认 2 分钟以内不重复请求。非交易时段或无成交时不会生成虚假 K 线。

## 行情源与复权

复权用于消除拆股、分红等公司行动给历史走势图带来的价格跳变。例如一股拆成两股，拆股前收盘 100 元，拆股后每股 50 元。前复权把此前的 100 元调整到约 50 元，便于跨日计算均线和涨跌幅。后复权以较早的价格为基准向后调整。不复权保留当时的成交价格。图表和指标默认前复权，报价、成交、交易计划价位及下单校验使用实际价格。每个市场可以单独选择图表口径。

看盘服务启动时读取 MARKET_DATA_PROVIDER（默认 opend）、MARKET_DATA_ADJUSTMENT（默认 qfq，也支持 none、hfq）和 MARKET_DATA_ROUTES（JSON 对象）。先合并公共配置 * 和市场配置 US 或 CN，同名项以市场配置为准。每项能力先取合并后的单项设置，再取 default，最后使用全局源。更改后重启服务。禁用某项能力可显式设为 disabled。下面的示例将美股交给 Alpaca，沪深日线读腾讯本地归档，券商关闭。

~~~dotenv
MARKET_DATA_PROVIDER=disabled
MARKET_DATA_ROUTES={"US":{"default":"app.alpaca_data:factory","adjustment":"qfq"},"CN":{"history":"app.tencent_archive:factory","adjustment":"none","limit_pool":"disabled"}}
BROKER_PROVIDER=disabled
~~~

路由键包括 history（历史 K 线）、live（推送）、snapshots（报价快照）、search_symbols（搜索）、names（名称）、depth（盘口）、ticks（逐笔）、option_profile（期权分布）、catalog 和 members（板块与成分）、heatmap 和 emotion（热力图与涨跌分布）、limit_pool（涨跌停池）、chip_summary（当前筹码汇总）、trading_days（日历）、watchlists（自选）。可通过 GET /api/status?market=CN 核对各项来源和能力。

启动前配置 Alpaca 凭证及 TENCENT_ARCHIVE_DIR。[Alpaca 配置](docs/ALPACA-DATA.md) · [腾讯归档配置](docs/TENCENT-ARCHIVE.md) · [券商配置](docs/BROKER-PROVIDERS.md)

历史和实时使用不同源时，两侧必须声明相同的 bar_profiles[复权口径] 和相同的 bar_label（start 或 end），明确保证价格、量、时间及公司行动口径兼容。否则图表显示原因并通过历史接口定时刷新。OpenD 原生推送只用于前复权，每批检查推送口径。

接入新源时，将服务端的 `MARKET_DATA_PROVIDER` 设置为可导入的 `模块名:工厂函数`。工厂无参数，返回满足 [行情适配器协议](app/market_data.py) 的实例。使用长期稳定、独有的 `source_id`，声明可用的 `adjustments` 与 `live_adjustments`。适配器负责交易所代码、交易时段、币种、手数和字段别名的转换。

| 适配器入口 | 约定 |
| --- | --- |
| `fetch_bars(key, days, end_date, adjustment)` | key 是 (证券代码、周期、时段)。返回覆盖结束日及前 days 个自然日的 K 线，days 为 0 时只取结束日。结束日缺省取当地今天。时间为 UTC 秒，价格使用指定口径，成交量以股计，成交额以报价货币计。无法核实单位或没有数值时返回 null。可选 `fields` 保存附加的数值字段。 |
| `snapshots(symbols)` | 返回 (快照列表, 是否过期)。使用统一的 symbol、price、change_percent，按数据源覆盖范围提供盘前、盘后与夜盘字段。 |
| `subscribe_bars(key, adjustment, emit)` | 支持推送时实现。把指定周期的标准 K 线列表传给 emit，并返回取消订阅函数。仅提供历史行情时将 live_adjustments 设为空。 |
| 其他可选能力 | 股票目录 search_symbols、names，盘口 depth、逐笔 ticks、期权 option_profile，板块 catalog、members、heatmap、emotion，交易日历 trading_days。沪深涨跌停池默认使用东方财富，也可实现 limit_pool(kind, day) 并返回同结构数据。自选导入使用 watchlists()，返回由 name、kind 和 symbols 构成的分组列表。历史归档可实现 history_status(symbol)，返回 stale、archive_as_of 和 history_notice。账户、订单与成交由独立的 BROKER_PROVIDER 配置。 |

[指标输入清单](app/indicator_inputs.json) 由图表、后端指标和扫描共用。指标可声明所需字段、复权口径及允许的 providers。缺少必需数据时，图表标出指标、字段和受影响的 K 线根数，其他指标继续计算。例如价格数据可以计算 MACD，VWAP 需要成交量，主力共振还要用实际成交额与原始价格作比较。

K 线、历史抓取状态和分页覆盖范围按来源、复权口径隔离。前复权按交易所当地日期分开缓存，每天首次读取会重新抓取所需区间，以反映公司行动。升级前的无标记缓存保存在原数据库的 legacy_bars、legacy_cache_sync、legacy_history_windows 表。首次加载需要上游可用；布局、自选和交易记录沿用原数据。历史和实时源组合拥有独立缓存，逐根 K 线记录实际来源。

### 筹码快照与机构动向

在设置的连接页展开“筹码汇总快照”，可按市场分页查看获利比例、筹码区间重合度。行情路由使用 chip_summary，接口为 GET /api/chips/summary?market=CN&offset=0&limit=20。两个比例使用 0 至 1，页面显示为百分比。空值表示该证券的对应字段缺失。OpenD 的这两个字段是当次查询的快照，上游未提供筹码计算时间。

历史行情适配器能提供逐根筹码时，声明 historical_chips = True，设置页才开放添加「机构动向」。有两种输入形式。

- 每根 K 线的 fields 提供 chip_winner_95（成本低于本根收盘价 95% 的筹码占比，0 至 1）和 chip_cost_85（累计达到 85% 对应的成本价，与本根收盘价使用相同复权口径）。
- 或在该根 K 线的 chip_distribution 对象中提供 symbol、period、mode、time、adjustment，以及 levels。levels 的每项为 [价格, 持股数量]，数量为非负整数股。适配器负责把证券、交易周期、当期有效的持仓分布和价格基准对齐；服务再核对五个标识，按价位计算上述两个输入。密度区间须由数据源先明确其离散价位语义。相同价位等于获利判定阈值时不计入获利股数。

任一必需输入缺失时，机构动向的图表、HTTP 指标和选股都提示受影响的字段并停止该指标计算。换手率、今日汇总及其他时点的分布均无法补足这一历史输入。OpenD 当前仅接入汇总快照。

## 数据与 API

| 接口 | 用途 |
| --- | --- |
| `GET /api/bars?symbol=US.SNDK&period=5m&mode=all&days=5` | 历史数据与缓存状态；日线使用 `period=1d&mode=regular`，省略 `days` 时默认 730 天 |
| `GET /api/bars?symbol=SH.600519&period=5m&mode=regular` | A 股历史 K 线；深市使用 `SZ.000001` 格式 |
| `GET /api/indicators?symbol=US.SNDK&period=5m&mode=all&name=MACD&params={...}` | 服务端指标计算 |
| `WS /api/stream?symbol=US.SNDK&period=5m&mode=all` | 实时 K 线与连接心跳 |
| `GET /api/status` | OpenD 状态、订阅数量 |
| `POST /api/python-indicator/validate` | 检查自定义 Python 指标语法及可用函数 |
| `POST /api/python-indicator` | 按当前图表的 SQLite K 线计算 Python 指标，不重复请求 OpenD |
| `GET /api/quotes?symbols=US.SNDK,US.SNXX` | 批量股票快照，最多 100 只；价格、涨跌幅和可用的盘前/盘后/夜盘字段 |
| `GET/PUT /api/settings/workspace`、`templates` | 保存布局、自选与模板 |

`bars` 表以 `(symbol, period, mode, time)` 为主键；时间是 UTC Unix 秒。美股按美东时间解析，隔夜 20:00 至次日 04:00 归入次交易日；A 股按北京时间解析，VWAP 默认按交易日重置，午间休市不另起一日。MACD/EMA 默认连续跨时段计算，但先按选择的时段过滤数据，切换时段后重算。无交易时段没有补零 K 线。时区转换由 IANA 数据处理。

Python 指标示例（在“指标管理 → 新建自定义指标 → Python”粘贴，选择主图或副图）：

```python
fast = EMA(C, PARAMS["fast"])
slow = EMA(C, PARAMS["slow"])
diff = fast - slow
signal = EMA(diff, PARAMS["signal"])
result = {"MACD": diff, "Signal": signal, "Histogram": diff - signal}
```

参数默认值填写 `{"fast":12,"slow":26,"signal":9}`。参数仅支持有限大小的数字，最多 20 个；名称须以字母开头。

输出每条线必须与当前 K 线根数相同；没有数值的位置用 `None`。网页打开且图表有数据时才计算，实时 K 线更新时最多约 10 秒重算一次。Python 指标只读取本地 SQLite 中已有的 K 线，不连接交易接口。

## 备用数据源

可配置 OpenD、Alpaca 美股只读接口、腾讯沪深本地日线归档，以及东方财富沪深涨跌停池。沪深未显式设置 limit_pool 且默认源缺少该能力时，使用东方财富，状态接口显示实际选源。行情源临时不可用时可读取同一配置下的缓存。归档图表显示最后交易日期，实时扫描使用过期数据时提示原因。

## 资源预算

这是容量预估，需在实际 NAS 上量测：单进程容器建议预留 **200–384 MB RAM**、**1 vCPU**；静止浏览器时 CPU 通常很低，初次加载历史与页面绘制时会短时升高。每根 K 线 SQLite 记录约 100–250 字节（含索引与 WAL 的粗估）；3 股票 × 5 周期 × 5 天若平均 2,000 根/组合，约 3–8 MB，实际隔夜数据密度和缓存保留时间会改变占用。日线每只股票约数百根，两年通常只增加少量缓存。服务端只广播 K 线更新，网络用量取决于订阅数与推送频率。`MAX_ACTIVE_STREAMS=32` 为本服务的资源保护上限，并非 moomoo 账号额度；实际订阅仍受 OpenD 额度和行情权限限制。默认每日清理 30 天前的分钟线和 1825 天前的日线，分别由 `CACHE_RETENTION_DAYS`、`DAILY_CACHE_RETENTION_DAYS` 调整；SQLite 文件不会立刻缩小，需停服务后执行维护压缩。

## 开发顺序

1. 已实现：OpenD 历史和实时接入、缓存、只读图表、指标、布局、自选与 HTTPS 部署路径。
2. 下一步：真实 NAS 与账号权限验收，包括 SNDK/SNXX/SNDQ 是否各自有隔夜数据；细化不同股票间的十字光标价格标示。
3. 后续：按月归档缓存、图形化指标参数编辑、精细的订阅合并与多用户配置隔离。

## 验收

本机：`python -m unittest discover -s tests -v`，`cd web && npm ci && npm run build`。真实 OpenD 验收需在 NAS 上对有行情权限的股票检查：历史全时段跨 20:00/04:00 数据、实时重复 K 线覆盖、关闭 OpenD 后重启并观察 `/api/status` 与图表恢复。没有真实 OpenD 时无法声称这些集成场景已经通过。

## 看盘与交易合并部署

准备好原交易证书及 trade-data 后，执行 `docker compose -f docker-compose.yml -f docker-compose.trade.yml up -d --build market`。只运行一个应用容器，保留 HTTP 8088 看盘、HTTPS 8443 看盘交易两个入口。OpenD 仍使用现有容器。具体迁移、备份及回滚见 [合并部署说明](docs/COMBINED-DEPLOYMENT.md)。

两小时/四小时的数据边界与 A 股适配见 [HOUR-PERIODS-20261104.md](docs/HOUR-PERIODS-20261104.md)。

开盘5分钟高低线：设置 → 指标管理 → ORB5，规则及接口见 [OPENING-RANGE-20261104.md](docs/OPENING-RANGE-20261104.md)。

常用指标扩展与工具栏快捷开关见 [INDICATORS-20261104.md](docs/INDICATORS-20261104.md)。

新增20种常用指标（总计41项）与测试证据见 [INDICATORS-20261105.md](docs/INDICATORS-20261105.md)。
