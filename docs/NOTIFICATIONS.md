# 通用 HTTP 消息推送

入口为「设置 → 消息推送」。HTTPS 看盘页也可以直接打开同一域名下的 `/chart?settings=notifications`，登录后配置。

后台消息需要绝对地址时，在行情服务环境中将 `PUBLIC_TRADING_URL` 设为接收人可以打开的 HTTPS 网关地址，含非标准端口，例如 `https://market.example.com:9443`。未配置时仍发送信号，消息中省略绝对链接。

每渠道填写：名称、完整 HTTP/HTTPS 请求地址、JSON/表单格式、标题与正文字段名、每日请求上限。可以配置请求头、附加字符串字段和响应成功字段。不预设服务商，也不安装服务商 SDK。使用 POST 请求，消息体为一层字段；暂不支持嵌套消息模板。

地址和请求头可能含密钥，服务端保存，读取只返回 has_url/has_headers。编辑留空沿用；换地址时必须重新填写已有请求头，或用 {} 清空。附加字段属于可回读普通配置，敏感鉴权应放在地址或请求头。

不填成功字段时按 HTTP 2xx 判定接收成功；填写 code / data.code 等字段后还要与配置成功值匹配。true/false 不区分大小写。坏回执或缺字段标记 unknown。禁止重定向，不在日志中输出完整地址、请求头或接收端错误正文。

在「设置 → 消息推送」为接收端命名并填写地址，点击「保存方案」。用「读取方案」切换、修改或测试已保存的配置。发送格式、鉴权、成功条件和每日请求上限在「高级设置」中。

个股盯盘和「后台监控 → 新建定时任务」各自选择要使用的推送方案，可以选择多个，或仅记录命中结果。已有任务可以就地修改推送方案。旧任务原有的投递设置继续生效。检查间隔、固定时间、命中频率以及盘中或收盘时机由监控任务决定。

「条件扫描」保存或读取扫描条件，支持立即执行和通过 API 触发。需要按时执行时，在「后台监控」选取已保存条件并设置时间。

每日请求上限按北京时间重置，测试和重试共用预算，到限留至次日。多个渠道可能共享服务商账户额度；本地限额不是账户余额。每渠道请求最小间隔2秒。

状态：pending 等待、sending 请求中、accepted 接收端成功响应、retry 重试、failed 失败、unknown 需核对、cancelled 已取消。超时不盲目重发；明确拒绝最多请求三次。accepted 不代表已读。停用或删除渠道会取消待发消息。仅扩展任务订阅时，既有订阅的待发消息保留。

接口仅注册在 HTTPS 服务，复用会话、同源与 CSRF：

| 路径 | 方法 | 用途 |
| --- | --- | --- |
| `/api/trade/notifications/profiles` | GET | 设置页读取脱敏方案和最近投递记录 |
| `/api/trade/notifications` | GET | 兼容旧客户端的渠道、监控与记录集合 |
| `/api/trade/notifications/channels` | POST | 创建 |
| `/api/trade/notifications/channels/{id}` | PUT / DELETE | 更新/删除 |
| `/api/trade/notifications/channels/{id}/test` | POST | 排队测试 |

字段：name、url（SecretStr，留空沿用）、headers（秘密字典，null沿用/{}清空）、format（json/form）、title_field、body_field、extra_fields（普通字符串字典）、success_field、success_value、enabled、daily_limit（1–1000）。HTTP入口的未知地址可能返回前端HTML，这不表示通知API在HTTP注册。

接 Server酱时，根据其文档填写完整发送地址、表单格式、title/desp字段和code=0成功条件；这些值由用户填写，产品代码没有服务商适配器或预设地址。

监控编辑器通过 `GET /api/scanner/push-profiles` 获取可选方案的 ID、名称和启用状态。创建或修改任务时，`push_channel_ids` 指定本任务使用的方案。空数组表示只记录。
