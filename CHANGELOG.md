# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 风格，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [0.8.1] - 未发布

### Added

### Changed
- **版本分节的发布日期改为在打 tag 那一刻写入仓库 CHANGELOG，不再由下一次 bump 猜日期**：版本分节的「未发布」占位此前一直留到下一次 bump，而 bump 把「bump 当天」写成上一个版本的发布日期——与真实发布日可能差一天（v0.7.8 的轻量 tag 指向 11-09 的提交、发布日是 11-10；v0.7.9 的日期曾因此手工改回；v0.7.10 从未发布却占着一节，条目最终并入 0.8.0）。现在 `task release:tag` 在打 tag 前把真实发布日期写进仓库 CHANGELOG 并单独提交：仓库文件成为日期的唯一权威来源，官网 `changelog.json`、GitHub Release 发布说明与仓库记录三处同源。配套：`bump:version` 不再编日期，旧分节仍是占位时回查 GitHub Release 的 `publishedAt`，查不到（该版本从未发布）则保留占位并告警；`changelog.mjs stamp` 改为幂等（已带日期则原样返回，不覆盖权威日期）并新增 `--in-place`；`generate-changelog-json.mjs` 整节跳过「未发布」分节，官网不再把未发布版本渲染成用户可见的「未发布」。

### Fixed
- **官网「版本更新记录」页完整展示最新版本的全部条目**：官网 changelog.json 此前对所有版本按章节截断 3 条，而用户唯一会逐条读的「最新一次发布」也在截断范围内——v0.8.0 的第 4 条修复因此从未出现在官网页面。改为最新版本完整列出各章节条目，历史版本仍取每章节 3 条摘要（概览用途与页面长度不变）；已重生成并部署 0.8.0 的 changelog.json，私仓与公开仓 Release 留档资产一并覆盖，线上 0.8.0 由 6 条变为 7 条。

- **官网镜像构建走 npm 镜像源，避免 npm ci idle 超时**：镜像构建容器不继承宿主系统代理，国内网络直连 registry.npmjs.org 会在 npm ci 阶段 idle 超时（EIDLETIMEOUT），官网镜像构建整体失败、发布链在官网部署第一步即中止。官网 Dockerfile 新增 `NPM_CONFIG_REGISTRY` 构建参数（默认官方 registry），官网 Taskfile 的镜像构建任务经 `--build-arg` 传 npmmirror 镜像源（环境变量 `NPM_REGISTRY` 可覆盖）；lockfile 完整性哈希不变，安装产物字节一致，基础镜像本就走 DaoCloud 镜像源，本次与该约定对齐。

- **公开仓导出不再被私有文档引用打断**：`scripts/changelog.mjs` 注释里指向私有发布文档的一处引用命中公开仓泄漏扫描（内部文档不进导出面），导出中止、公开仓同步无法进行。去掉该引用，保留语义说明。

### Security


## [0.8.0] - 2026-11-30

### Added
- **新增 Command Code Provider 内置接入（Provider API 多协议网关）**：设置页新增「Command Code」一等公民 provider——端点 `https://api.commandcode.ai/provider/v1/chat/completions`，官方 host `api.commandcode.ai` 进可信表，Key 走独立 secret namespace `provider.command-code.api-key`（上游为所有套餐开放 Provider API，按量计费），并预填 52 个上游在售模型目录（Claude / GPT / Gemini / DeepSeek / Kimi / GLM / MiniMax / Qwen / Grok 等，含两个免费档模型），上下文窗口与上游目录逐条对齐。上游按**模型族**分派协议（Claude 只在 Anthropic Messages 形状的 `/provider/v1/messages` 上服务，GPT 系在 OpenAI Responses 形状的 `/provider/v1/responses` 上服务，其余走 Chat Completions），且目录**每周轮换**（模型每周增删），故新增 provider 级 `wirePrefixes` 前缀路由（`providers.json` 单一来源 → 生成器 fail-closed 校验「前缀 wire 必须与 provider 默认 endpoint 同 origin」→ TS/Rust 两侧按同一份生成表选 transport 类与解析 URL/认证头，`test:capabilities` 断言两侧与契约逐条一致）。前缀按 ASCII 大小写不敏感比较，命中优先级逐模型 wire > 最长前缀 wire > provider 默认；`modelId` 字符集放宽到上游原样大小写与 `:`（上游目录含 `MiniMaxAI/MiniMax-M3`、`recursive/flint-v1.0:free` 等 id）。上游目录**不公布输出 token 上限**（其官方 CLI 也不发 `max_tokens`），故各模型 `maxOutputTokens` 沿用 Axiom 既有同族取值（OpenCode Go 已按家族定档：DeepSeek/Muse 8192、GLM/Kimi/Qwen/Grok/MiniMax 32768、其余 16384），不另造新数字。

### Changed

- **下架 Windows 与 Linux 产物分发，仅维护 macOS 版本**：项目收敛到单一受支持平台——发布链只产 macOS 双架构 DMG（Apple Silicon + Intel），官网只提供 macOS 下载入口，updater 清单（`latest.json`）只承载 `darwin-aarch64` / `darwin-x86_64` 两个平台键。Windows 与 Linux 的产物不再构建、不再分发：公开仓 Actions 流水线删除 Windows NSIS 与 Linux 容器基线两个构建 job，官网发布链不再合并跨平台资产与多平台清单键，`release-gate.mjs` 收敛为 macOS 单平台检查组（并修掉 `--platform` 参数值被误判为未知参数的解析缺陷与 Windows 分支不可达的重复分支）。运行时实现保留不动——Linux bubblewrap 沙箱、Windows 进程树管理等平台代码与 capability 平台声明均按原样保留，仅分发面收敛。历史 Release 条目保留，其 Windows/Linux 资产被移除、清单资产换成只含 darwin 两键的版本。

### Fixed
- **GLM（zhipu-glm）模型目录对齐智谱官方现状，默认模型离开已下架清单**：GLM Coding Plan 的套餐模型清单已收敛为 GLM-5.4 / GLM-5.3 / GLM-5.3-Flash（智谱 FAQ 明示，glm-5.2 与 4.x 系列不在其中），目录却仍以 glm-5.2 为默认并罗列 glm-4.6/4.5/4.5-air/4-flash——经 coding 端点用套餐 Key 调这些模型会失败或不消耗套餐额度。同时补录当前旗舰 **GLM-5.4**（Loop Transformer，1M 上下文、128K 输出、图像输入；模型 API 尚未开放、恰与本 provider 写死的 coding 端点一致）与 **GLM-5.3**（1M/128K 文本旗舰），三款模型的最大输出从 64K 修正为官方 128K。配套注意：智谱自 2026-10-16 起把「标准 API Key」与「套餐 Key」分开管理、互不通用——若调用报 1113 余额不足/401，需到个人版 Coding Plan 页面新建套餐专用 Key；历史兼容 Key 在套餐到期后于 coding 端点直接中断服务。
- **凭据出网扫描第三次精度修正：文档代码片段与占位符值不再触发拦截**：用户会话（Gemini 接入调研）读入官方文档片段后被「模型请求已阻止：检测到凭据赋值 2 处」永久卡死——命中源是两行非凭据文本：`GEMINI_API_KEY = userdata.get('GEMINI_API_KEY')`（Colab 从环境读 key 的代码，被当行赋值凭据）与 `GEMINI_API_KEY = "--enter-your-API-key-here--"`（占位值，恰是错误文案让用户改用的形式）。历史工具结果不可改写、每轮请求全文重发，会话就此持续被拦。修正仍只在分类器精度上动手（拦截面与错误不回显底线不变）：① `credential_value` 新增字面量令牌约束——env 赋值的值是裸凭据（base64/hex/JWT/口令），含括号、引号、逗号等代码字符即跳过，`userdata.get(...)` / `os.environ[...]` / `os.getenv(...)` 一类「从环境读」的代码片段不再命中（结构化「凭据字段」路径共用该判定同步受益）；② 占位符判定补两条——值以 `--` 开头（CLI 占位形态）视为占位，`your` / `here` / `xxx` 加入整段假值词表（`--enter-your-API-key-here--` 命中）。真实凭据赋值（`sk-` 令牌、`AIza` 形态、随机串与口令短语）仍照拦，回归用例锁定。

- **CHANGELOG 版本归属错位修复**：版本分节在 bump 时以「未发布」占位，发布后条目仍写进已发布版本的分节——下一次 bump 会把打 tag 之后才产生的改动算进上一个已发布版本，导致发布说明与产物实际内容不符。现在两条 tag 后改动迁入 0.8.0 分节，0.7.9 分节恢复为与 v0.7.9 产物一致的 7 条；发布日期也改回真实发布日 2026-11-15。
- **官网「版本更新记录」页把「未发布」当发布日期显示**：版本分节的发布日期要到发布那一刻才确定，而官网 changelog.json 恰在发布瞬间生成，标题仍是「未发布」占位 → 官网把「未发布」渲染成该版本的发布日期。新增 `changelog.mjs stamp` 子命令，发布链在生成 changelog.json 前对 CHANGELOG 副本盖上真实发布日期（不改仓库文件，避免污染工作树）。

### Security


## [0.7.9] - 2026-11-15

### Added

- **新增 `design-intent` 内置 Skill，`DESIGN.md` 作者与设计稿生产分离**：项目根 `DESIGN.md` 的创建/更新此前只是 `design` Skill 里的一句前置输入，文档任务既不匹配 `.ax` 触发条件，也要为写一份文档加载 22.8 KB 的设计稿规则。现在 `design-intent` 成为唯一作者契约：五区覆盖（受众与主任务 / 视觉语言 / 语气文案 / 禁用套路 / 唯一视觉主角）、先取证再提问、已有只补缺、token 来源冲突先报告、16 KiB 注入预算、写完回读；不写 `.ax`、不改代码。`design` 改为消费 `<project_design>` 的基调，仅保留五区摘要兜底并在创建/回写处指向 `design-intent`。`BUILTIN_SKILL_BODIES_VERSION` 46→47、`SYSTEM_PROMPT_VERSION` 53→54（SDD 段名单派生），`tool:load_skill` 语义 digest 同步重算。
- **环境档 v4：`secretRefresh` 登录配方，Secret 自动获取**：环境档声明请求序列（如 Beacon 的 CSRF → 登录）与响应 Cookie 捕获，测试批次开跑前由 Rust 自动执行并写入 `secrets` 表；步骤间共享仅存活于本次命令的临时 Cookie Jar，值不回传 WebView、不进会话/报告/Artifact。配方只打环境 `API_BASE_URL` 同源，沿用私网/明文/TLS 策略；执行前原生内容确认（目标 / 步骤数 / Secret ID）+ 手势，用户取消或失败则批次不启动。环境面板 Secret 区新增「刷新 Secret」手动入口；配方引用的凭据本身以 `apitest.*` Secret 保存。SQLite v24 新增 `test_environments.secret_refresh_json`。
- **Secret 更新入口（手动兜底）**：环境 Secret 列表每行新增「更新值」（预填 ID 并聚焦值输入）；运行报告对 401 失败且引用 Secret 的步骤给出「可能已过期 · 更新」，直接定位到该运行环境。API 步骤状态码贯通到报告 `detailsJson`。

### Changed

- **品牌 Logo 重新设计为公理符号变形**：弃用「渐变字母 A + 绿点」，新 mark 为扁平深色圆角板 + 青色左弧与右箭头——由 ⊢（公理/推导）变形而来，左弧表循环与边界、右箭头表推导与执行；配色直接取应用设计令牌（板 = `--bg-main #161514`，符号 = `--accent #14B8A6`），去除渐变、sheen 与描边，16px 下仍可辨识。同步替换 `apps/desktop/src-tauri/icons/` 全套（icon.svg 源稿 + PNG/icns/ico）、官网 `favicon.svg` 与 `BrandMark.tsx`，三者共用同一份 1024 坐标系几何。
- **官网按浏览器语言展示中英文**：官网此前已按 `navigator.languages` 判定中英文，但判定只看偏好列表首项（`["fr-FR","zh-CN"]` 会被判成英文）、文案与语言是两个可脱节的独立来源（`CopyProvider` 与 `LocaleProvider` 并存，文档页还要额外传 `locale` prop 才能保证正文与侧栏同语言）、文档元数据落地既偏晚（title/description 在 effect 里改写）又不完整（`og:title`/`og:description`/`og:locale` 从不随语言改写，中文用户分享出去的卡片仍是英文），且 `index.html` 硬编码一份英文标题/描述与文案表里的那份已漂移。改为：判定按偏好顺序取第一个站点支持的语言（`zh*`→中文、`en*`→英文，兼容 `zh_CN`/`ZH-Hans` 等写法，与浏览器自身的站点语言匹配一致），列表中无支持语言才回落英文；语言在渲染前一次性检出，文案由语言上下文派生（删除 `CopyProvider`），`<html lang>`/title/description/OG 卡片在首帧前整体改写（`og:locale` 用地区码 `en_US`/`zh_CN`）；静态 HTML 的英文兜底文案改为构建期从文案表注入，不再两处维护。首页、文档页与更新记录页的中英文渲染经真实浏览器按 `--accept-lang` 双向验证。
- **测试环境弹窗收敛高级配置，Secret 改为可发现的一键授权**：删除「允许访问回环/私网 API」手勾（`allow_private_network` 随地址推导，保存时统一计算并仍由宿主校验）、存储「档位」展示（与按地址派生的本地/远程徽章互相矛盾）以及为空时仍占行的「服务变量 / Secret 目标白名单」；查看态的高级配置从一排禁用表单改为摘要行（视口 / 证书校验 / 审批档 / 自定义请求头，默认项不出现），只有编辑态展开表单，请求头收进「自定义请求头（N）」折叠。删除「允许的 Secret ID JSON」文本框：Secret 改为列表管理——宿主自动核对每个 ID 的「已保存 / 未保存」，「保存并授权」一次点击写入 `secrets` 表并更新环境授权名单，支持「移出环境」（只撤授权）与「删除值」（全局删值）；测试用例文件里引用但未授权的 `apitest.*` 会作为建议列出，仍需用户点击授权（测试文件不能自行扩大环境白名单）。用例索引新增 `secretIds`（只从请求头收集），使用说明、原生 E2E 与单测断言同步。`api_request` runtimeVersion 7→8 并补单跳迁移（私网拒绝时的引导文案不再指向已移除的勾选；输入/输出 schema 不变）。

### Fixed

- **文档页、设计页、测试页字号改挂全局「界面字号」偏好**：这三页的样式表此前把字号全部硬编码成 px（docs.css 35 处、design.css 34 处、testing.css 82 处），设置页「界面字号」（12–16px）偏好对它们完全无效——改了偏好，文档树、设计画布工具条、测试报告仍是旧尺寸。全量按设置页同一刻度换算为 rem（px÷13：10px=0.7692rem、11px=0.8462rem、12px=0.9231rem、13px=1rem、14px=1.0769rem、16px=1.2308rem、18px=1.3846rem），默认 13px 根字号下视觉逐像素不变（设计助手标题 17px 按 px÷13 记为 1.3077rem，不改刻度外的既有取值），`.ax-component-error` 的 0.85rem 归到 0.8462rem。画布内容（`.ax` 设计稿里的文本尺寸）是设计稿自身度量，仍走 PenNodeView 内联 px，不随界面字号缩放。`npm run audit:design-tokens` 新增第 4 条门禁：`styles/*.css` 的 font-size 出现硬编码 px 即报错（确需例外时同行注释标 `ui-font-size-px-ok`），防止再漂回 px。

### Security


## [0.7.8] - 2026-11-10

### Added

- **`DESIGN.md` 正文注入系统提示词**：根 `DESIGN.md` 从「只进 `<available_docs>` 索引、由模型自愿 read」改为**正文直接注入 `# 项目上下文` 的 `<project_design>` 子块**（16 KiB 上限，超限按行截断并显式注记；与 AGENTS.md 同三态加载、同批次刷新/回滚），块 note 声明仅设计任务使用、非设计任务忽略；索引条目保留用于文档页与追溯。会话激活、后台 run 结束、前台 run 结束三条上下文刷新路径与 `runtime_dependencies_update` 失败回滚全部同步该镜像，`# 项目上下文` 顺序更新为 AGENTS.md 正文 → agents → skills → docs → project_design；design skill 的读取口径同步改为「以注入块为准，仅在未注入/被截断时 read」，`BUILTIN_SKILL_BODIES_VERSION` 45→46 并写回契约。
- **设计功能补审美层，DESIGN.md 升级为带契约的基调输入**：design skill 新增「审美定位」节——主题锚定（受众/主任务/行业语汇）、写稿前的设计计划（4–6 个命名色、字体角色与 type scale、版式概念、差异原则）与「换一个相似需求会不会原样成立」自审、反默认清单（奶油底/近黑底/eyebrow 与中点串/SaaS 卡片套件/大数字 Hero）、排版与文案规则、单一视觉主角与克制；Path A 第 1 步改为「读 DESIGN.md → 出设计计划并自审 → 登记 tokens」，页面清单增加差异点，Path B 与退出条件增加视觉体系一致性、反默认与基调来源对账；pattern 库明确「只定义结构，不定义视觉」。项目根 DESIGN.md 从可选「有就读」升级为最小结构契约（受众与核心任务 / 视觉语言 / 文案规则 / 禁用默认套路 / 唯一视觉主角），缺失时提案后经用户确认回写、已存在只补缺。`BUILTIN_SKILL_BODIES_VERSION` 44→45 并写回契约，设计画布空态提示与 `docs/sdd-workflow.md` 同步。
- **测试页用例文件改由环境条下拉框选择，切换即重渲染**：顶栏不再把所有用例文件铺成横向标签页（文件一多就挤成滚动条），选择器移到环境条 Browser Tab 之后；切换文件会清掉属于旧文件的报告、立即渲染新文件的用例总览，不再等下一次回放结束才更新下方内容。使用说明与模块清单同步。

### Changed

- **测试页创作区整体下线：写用例只剩左侧会话一条路径**：折叠区「测试创作与产物核对」连同其下三块内容一并删除——「为本功能写用例」表单（功能描述输入 + 发送按钮）、「会话产物核对」面板、「固化到用例文件」面板（源/目标会话选择、草稿生成、发送回会话）。理由是同一条路径被实现三遍且都弱于现役路径：表单给中文描述派生的目标文件名只会退化成会话 id 尾段的随机名、把模型诱导去另起一套命名；固化通道把探索轨迹编译成草稿再回灌会话写盘，中间产物无法脱离模型重放，实质仍是让模型自己写；产物核对则重复列举测试页扫描已经给出的清单与校验结论，却只覆盖本会话。写用例纪律在 `test-authoring` 技能正文里，不依赖任何面板；「文件到底写了没有、能不能解析」由测试页扫描（顶栏文件标签 + 环境条）回答，模型正文里的「我写好了」是自然语言断言而非落盘事实。随之删除 `agent/testing/spec/{authoringInstruction,trajectory,solidify}.ts`、`stores/services/{testAuthoringCheck,testSolidify}.ts` 与对应 UI/动作 hook、i18n 键与 CSS 类；`RUNTIME_POLICY.testAutomation` 去掉唯一消费点已消失的 `agentGeneration` 旗标（`externalTargets` 保持）。原生 E2E 的 G1-6 固化旅程与折叠区展开助手同步移除。
- **测试页去掉「运行范围」下拉框：重放只跑选中文件，整批执行改为显式「运行全部」；批次摘要结构化展示**：顶栏不再有「当前用例文件 / 全部 / UI / API / 混合」选择。环境条的「用例文件」下拉框同时决定重放目标与下方展示；主按钮「重放」只跑这一份（title 标出目标路径），只有工作区存在多个校验通过文件时才出现次按钮「运行全部」——按 `batch_id` 串行跑完整批（一个失败不阻断后续），不再让一次重放隐式扩大执行面（`testSpecFilter` 及其单测删除）。运行环境下方的批次条从一行 flex-wrap 长句改为：结论胶囊（全绿 / 未全绿 / 无测试点，解释移入 title）+ 文件计数 + 测试点覆盖（`测试点 1/2 通过 · 失败 1 · 未运行 5`，零值项不显示，「需要修复 / 不适用」按需出现），未通过文件在下方逐条成行（状态胶囊 | 路径 | 原因），不再把路径与原因混进句子折行。使用说明与原生 E2E 同步。

### Fixed

- **sqlx 0.8 → 0.9（依赖审计拦下 RUSTSEC-2026-0459）**：RustSec 新通告（libsqlite3-sys 捆绑 SQLite CVE-2026-119375，medium 6.8）触发 `audit:dependencies` 的 fail-closed 门禁——libsqlite3-sys 0.30.1 由 sqlx 0.8.6 锁定，且 0.8.x 内无升级。升级到 sqlx 0.9.0 顺带把捆绑 SQLite 推进到 0.37（3.53.x），并适配 0.9 的两处接口变化：动态 SQL 语句现需显式 `AssertSqlSafe` 审计标记（migration 语句、PRAGMA、测试计数查询共 5 处，均为编译期常量/内部整数拼接，无注入面）、`SqliteArguments` 不再带生命周期参数、`prepare` 接受 `SqlStr`。捆绑 SQLite 3.54.0 的修复版（libsqlite3-sys >=0.39）上游 sqlx 尚未携带（sqlite feature 隐含 bundled 且依赖上限 <0.38），审计脚本新增带依据与移除条件的豁免机制（触发前提——本地攻击者构造恶意 db+wal 且应用打开——对只打开自有库的 Axiom 不成立）；sqlx 发布携带 0.39 的版本后升级并删除豁免。696 项 Rust 测试与迁移冒烟全绿。
- **重算 `tool:load_skill` 语义 digest**：内置 Skill 正文变化（后缀改名）漏跑 `sync:semantic-digests`，`builtinSkillBodies.ts` 是 `tool:load_skill` 审计面的一员，公开仓 Actions 的 verify 门禁把它拦下（私仓 `check:fast` 与 `release:local` 的门禁面均不含这条 vitest 断言）。digest 已重算写回，组件版本保持 v12（正文变化由 `BUILTIN_SKILL_BODIES_VERSION` 管辖，工具 schema/返回语义未变）。

### Security


## [0.7.7] - 2026-11-09

### Changed

- **测试环境档后缀 `.env.ax` 改为 `.env.axiom`**：`.ax` 后缀归还设计稿专属（`.ax` 格式是设计画布的稿件格式，测试环境档与它共用后缀会让「设计稿/环境档」的识别只能靠猜）。扫描器只认 `tests/environments/*.env.axiom`，旧 `.env.ax` 不再被发现（不兼容旧名，需要继续使用的项目自行改名），测试钉死该切换；内置 test-authoring Skill 正文（zh/en）与测试页上下文提示同步新后缀，`BUILTIN_SKILL_BODIES_VERSION` 43→44 并写回契约。
- **公开仓 release 工作流的 macOS runner 升到 macos-15**：GitHub 已下线 macos-14 镜像（标签解析到不支持的 `macos-14-arm64-us-default`，build:macos 两个 job 在启动后 1 秒内被取消，publish job 因此永远等不到 macOS 产物——v0.7.6 的公开仓发布实际卡在这里，v0.7.5 同字节工作流可跑佐证是平台侧镜像下线而非代码回归）。实测可用标签 macos-15 / macos-26，取 macos-15（与被替代标签同代、uname 实测 arm64），x86_64 交叉构建不变；`docs/github-actions.md` 记录镜像下线事实与下次升级口径。

### Fixed

- **`.env.axiom` 环境档可读（文本白名单补 axiom 扩展名）**：后缀改名后 `read_workspace_text` 的扩展名白名单不含 `axiom`，测试页扫描把读取失败收敛成固定文案「读取文件失败」，环境档无法导入。补白名单并加断言钉死（发现面扫描后缀与读取面 `TEXT_EXTENSIONS` 必须成对）。使用说明补 Secret 值形态/会话 TTL/401 诊断、设计方案补发现面与读取面成对约束，交接清单同步。
- **测试页顶栏常驻窗口操作入口，右栏打开后可收起**：右栏（创作区/报告）打开后顶栏的窗口操作入口（关闭/最小化等）不再被挤掉，且右栏可从顶栏直接收起。
- **侧栏收起态的测试页与文档页顶栏为重开浮层按钮留位**：侧栏收起时测试页与文档页顶栏为「重开浮层」按钮预留位置，避免按钮与顶栏内容重叠。


## [0.7.6] - 2026-11-06

### Added
- **测试环境信任档与本地 dev container 打通**：远程测试环境的配置摩擦集中在四处——环境地址要写两遍、私有 CA 握手必失败、每步两次人工点击、远程档写不了「只探一下」的配方。环境档 v3（`axiom.test-env`）新增 `baseUrl`（一个地址同时作 `WEB_BASE_URL` 与 `API_BASE_URL` 缺省，`vars` 显式声明者优先）、`allowPrivateNetwork`（v3 起缺省按地址推导，显式值优先）、`tlsTrust`（`system` / `insecure`——跳过证书校验只对确定私网/回环开放，公网一律拒绝）、`approvalMode`（`per_step` / `trusted`，受信档只对 `remote` 开放）；远程档可只写就绪探针，命令级下限改由档位判定（`local` 档仍须有就绪命令）。环境信任档落 SQLite v23（`test_environments` 增 `tls_trust` / `approval_mode` 两列，带 CHECK 与缺省值，旧记录语义不变），受信放行的作用域是环境自己声明的 origin 集合（API Base ∪ Web Base ∪ `secretOrigins`）——集合内步骤免逐次审批、集合外照旧；UI 步骤的作用域在目标授权时算一次并冻结在本次运行里，API 步骤按环境记录逐次判定，判定权威在 Rust 侧（受陷渲染进程无法指定），WebView 侧只决定要不要弹卡。面板新增「快速创建」（填一个地址即建出可用环境，可一并勾「不校验（私有 CA）」与「受信」），配方命令此前一个字都看不到（只显示「已配置起停配方」），现在直接展示并提供「复制命令」——本地 dev container 场景下这是「怎么把环境起起来」的唯一事实来源。两处放宽都必经宿主原生内容确认，变更摘要逐条列出「证书校验」「审批档」前后差异。版本契约：`DATABASE_VERSION` 22→23；`tool:api_request` `runtimeVersion` 6→7（宿主语义变化、schema 未变）并补 `toolNameMigrations` 单跳迁移。

### Changed
- **内置测试创作 Skill 更名 `test-design` → `test-authoring`**：名称与文档「测试创作」对齐；协议、正文语义与运行行为不变。`BUILTIN_SKILL_BODIES_VERSION` 40→41、`SYSTEM_PROMPT_VERSION` 52→53。旧名不再作为 `load_skill` 的内置名解析，历史会话与项目同名覆盖需改用新名。
- **内置 Skill 证据链优化**：`test-authoring` 增加回归失败证据、测试质量双检与可选 `tests/verify.md` 项目验证契约；`diagnose` 增加匹配表面复现、二分假设、共享前提检验与失败复现；`implement` 增加 throughput checkpoint、测试双检与真实表面证据；`plan` 增加设计闸门与 unit/live/perf 证据映射；`brainstorm` 增加先复述与验收四问；`finish` 增加决策轨迹与证据摘要；`domain` 增加来源追溯与阈值解释；`design` 增加多变体与视觉证据。不新增内置 Skill，`BUILTIN_SKILL_BODIES_VERSION` 41→42。
- **内置 Skill 证据规则一致性修复**：诊断复现改为无新信息即停止且不在诊断阶段改代码/提交 git；实现退出条件承认测试豁免并明确 INCONCLUSIVE 阻断完成；回归失败证据只来自已有修复前环境/版本，不再要求故意破坏产品源码；修正 Domain 步骤引用，design 方案探索证据进入产出与退出条件，`tests/verify.md` 的 Launch/Drive 改为引用既有环境档而非复制。`BUILTIN_SKILL_BODIES_VERSION` 42→43。
- **测试环境配置收敛为两步弹窗并去重右栏信息**：环境配置改模态弹窗——本地/远程 → 名称 + 服务地址 → 保存即验证，探针七类结论原样展示；视口/证书/审批档/Headers/Secret/配方/环境档导入收进高级配置。私网授权按地址自动推导；环境条只展示环境事实与配置入口，用例文件校验不再伪装成环境结论。右栏去重：三张 KPI 卡并为一条事实行（可点开报告），批次条条件化，运行历史默认收起，页脚只留路径与版本；用例行副行优先展示 verifies 测试点，回退到最后一个断言（共享前置请求不再出现整列相同文本）。创作入口（写用例/产物核对/固化）合并为一个折叠区（summary 为「测试创作与产物核对」），空态改三步引导，运行入口不可用时给出具体原因。

### Fixed
- **长流式会话的窗口贴底跟随恢复稳定（回退 0.7.5 的贴底跟随重写）**：0.7.5 的贴底跟随改写（滚动意图 + 列级 ResizeObserver）在真实 WKWebView 的长流式会话里确定性失效——回合结束后最终回复停留在视口外、被 `content-visibility` 剪出可访问树，窗口停在旧输出且必须手动滚动，比它声称修复的「滞后 250px」更严重（原生 E2E「会话写用例」旅程的最终文案断言 3/3 确定性失败；provider 侧回合完成、文件落盘、消息持久化，仅渲染缺席）。0.7.6 回退到锚点 + IntersectionObserver 的既有实现——旧实现的手动滚动滞后温和且可自愈；意图式跟随待在可复现的 WKWebView 环境下定位失效机制后再重新落地。
- **Runner 变量物化错误保留具体原因**：变量物化与凭据表解析原先落在驱动调用的 try/catch 内，其自产错误（如「运行时凭据变量未产出」）被折叠成驱动固定文案，掩盖根因。现将物化移出驱动 catch 独立结算：错误消息只含计划内变量名（坏基址在 `materializeTestPlan` 准备期已被拒），透传安全；驱动异常仍走固定文案防泄漏。
- **环境弹窗的删除不再被保存探针锁死**：保存后立即释放 saving——探针挂在审批/租约上时不再禁用弹窗内全部按钮（表现为「只能新建，不能删除」）；probing 不再阻塞编辑与删除，删除会先中止在途探针；删除返回 false（环境已不存在或不属于当前工作区）时保留弹窗并给出原因，不再假装成功；关闭弹窗时复位 saving，动作与导入错误固定显示在头部下方（避免滚出视口后「点了没反应」），禁用态补上可见样式。
- **Runtime Fault E2E 的 mutation_batch_committed 断言收窄到 journal 派生批次**：激活边界的提示词对账会正常提交无 journal 的 runless 批次（设计内行为，先于场景批次落库），场景重启断言的「全表总数 = 1」从此恒假。护栏收窄为「journal 派生的场景批次恰好一个 + journal 清空 + run 中断」，保留恢复去重语义、容忍合法对账批次。

## [0.7.5] - 2026-11-04

### Added
- **长任务触限续跑与安全恢复**：任务触及轮次/工具额度上限时不再直接终结——仍有有效进展即自动续跑（最多三次阶段续跑，共用原任务截止时间与子代理总账），用户停止、真实工具错误、无有效进展（重复结果指纹）或任务累计保护触发时暂停。每个阶段保留独立 Run 审计并经 `agent_stage_settled` 完成 save point，累计阶段/轮次/工具数/计费 token 在会话顶部展示；预算暂停时 UI 给出具体原因与「继续」按钮，手动继续复用原 harness——不新增用户消息、不重放已执行工具、不复用旧审批租约。阶段结算以版本化 `axiom.task-summary.v1` 消息在 Run 终结前落盘（排除于模型上下文），重启后恢复暂停状态但不自动执行。产品入口默认开启自动续跑（`autoContinueOnLimit: true`），子代理预算保持独立。
- **文档页保存可回滚并支持历史版本**：文档页保存此前是整文件覆盖，而 `.plans/` 与 `.specs/tasks/` 被 `.gitignore` 排除——一次误保存在那里没有任何恢复途径（git 不管、回收站只收删除）。现在保存前先把旧内容留档进内容寻址版本库（`~/.axiom/document-history/`，每份文档最多 20 版、超出淘汰最旧；留档失败即整体失败），并把旧版本 SHA 返回给 UI 供「撤销本次保存」；文档页新增「历史版本」面板，回滚按原字节写回且先留档当前内容（回滚本身也可撤销），与保存共用同一道手势门、CAS 与路径白名单；孤儿清理只处理「当前已授权工作区 + 目标已不存在 + 空闲超 30 天」同时成立的目录，未授权工作区与无来源标记目录一概不碰。
- **文档页新增 `docs/` 参考文档分组（只读）**：`docs/` 下的历史/运维/实施文档此前在文档页不可见。现在按 `docs/**/*.md`（深度 8、条目 512）只读展示——只进页面分组，不进模型提示词索引、不进保存白名单（编辑按钮禁用并标注只读）；截断与扫描失败提示与其它分组一致。
- **归档标记写法校验与逐文件诊断**：finish 阶段由模型手写的归档标记写成 `Status: done`、`status: DONE`、`status: "done"` 时一律判为「未归档」——文档继续占用活跃索引配额并留在 `<available_docs>` 里，而作者以为它已归档，且没有任何信号提示标记没生效（静默失败长期累积会挤占配额）。新增 `archive_marker_invalid` 诊断：按「意图为 done 但实际未被认作归档」的结果比较判定（`status:done` 无空格写法确实生效，不误报），按 root 聚合计数并携带逐文件 `paths`，同时投影到提示词 `<diagnostic>` 与设置页。

### Fixed
- **切换模型不再丢失当前会话的上下文（压缩摘要 + 确定性账本）**：会话中途换模型（或换 Provider）时，提示词对齐走 `runtime_dependencies_update`，而该事件此前**无条件**作废 context checkpoint——持久化侧在同一事务删掉 `context_checkpoints`，live 侧 `ContextWindowManager.reset()` 清掉当前检查点。结果是历史消息还在、压缩摘要与确定性账本（已读/已改文件游标、执行账本、已加载 Skill、审查结论）却被一次换模型整体抹掉，长会话等于从头再来。checkpoint 记录的是**历史事实**，只依赖对话历史与 Skill 冻结快照，与提示词正文、模型身份无关，因此失效意图改由**调用方声明**：事件新增 `invalidateCheckpoint` 布尔（core mutation、TS wire encoder、Memory repository、Rust DTO `invalidate_checkpoint` 与 canonical effect identity 同步），只有 Skill reload（冻结快照变化 → `load_skill` 的 fail-closed 语义与账本里的 `loadedSkills` 引用随之失效）声明作废；切换模型 / 切换 Provider / 访问模式变更 / 项目上下文刷新 / 激活边界的提示词对账一律保留 checkpoint，摘要与账本继续随会话存活。Rust 侧缺省仍按旧语义作废（只有显式 `false` 才保留），且「声明作废却没带依赖替换事件」的请求直接拒绝。同一轮修掉 Rust 侧一处把依赖替换批次整批拒掉的计数错误：该批次只发一个事件（提示词 + 活动工具 + manifest 原子同属它，TS `eventCount = 1`），Rust 却把三处载荷各计一次操作，导致 `operation_count > event_count` 恒成立——桌面端**每一次** `runtime_dependencies_update`（Skill reload、激活边界提示词对账、访问模式/项目上下文刷新）都会以「事件计数与内容不一致」失败：Skill reload 在桌面端从未成功过，激活边界的提示词对账也一直 fail-soft（live 提示词滞留旧值，靠轮次回流兜底）。现在依赖替换按一次操作计数。
- **会话窗口不再停在旧输出（贴底跟随改由滚动意图 + 内容高度驱动）**：会话消息流的贴底跟随此前用 IntersectionObserver 监视末尾锚点——流式文本在下一帧才落到 DOM，锚点必然短暂移出视口，IO 回调随即把「是否贴底」写成 false，此后无论内容怎么增长都不再跟随；长会话里表现为窗口越落越远、必须手动下滑才能看到最新输出（实测一次真实流式输出中窗口落后 250px 后彻底停摆）。现在跟随与否只看**滚动意图**：用户向上滚动才停止跟随、回到底部自动恢复；贴底时机改由 ResizeObserver 驱动，覆盖流式文本的延迟提交、图片与折叠块异步撑高、`content-visibility` 渲染后真实高度替换占位高度等所有「事后长高」，末尾锚点元素随之删除。用户回看历史时不会被强行拉回底部。
- **文档目录树的文件计数不再小到看不清**：右侧目录树每个分组标题行末尾的文件数（`1` / `5` / `17` …）此前取 10px，是整棵树最小的字号，在 280px 宽的树里几乎看不清，只能靠猜分组里有多少文件。现在提到 12px（与树内条目正文同级，设计稿 `dvd-ga-hn` 同步改为 `$text-sm`），仍保持弱化的三级色与半粗字重，不与条目标题抢视觉。

## [0.7.4] - 2026-10-31

### Added
- **会话触发的扫描/截图点亮扫描验证同款光栅光束**：底部「扫描验证」的扫掠有完整的光束动态效果（相机光栅推进 + 页面扫描光束），但会话触发的同款操作在画布上毫无视觉反馈——会话扫描（`design_query mode=scan`）的在途页广播流向工具调用方（画布不消费），单页截图（`render`/`compare` 设计侧与「导出 PNG」）的取景路径全程不点亮。现在扫掠的在途页经批量渲染入口分接一份到画布本地状态，光束渲染不再依赖扫描面板开合；单页截图取景落定后与批量扫描同一节拍「点亮 → 光带自上而下扫完一个周期（900ms）→ 出 DOM → 截图」，光带像素照旧不进截图统计。项目组件页仍走隔离 Chromium 实拍（不在画布内，无光束）。

### Fixed
- **设计页的会话截图不再放大到全屏**：会话里的 `design_query` render/compare 与画布「导出 PNG」此前会挂一个铺满整个窗口的可见容器来取像素（用户看到的是「设计页突然铺满窗口」）。原生截图现在只在画布内原位采集：画布已打开且稿件同 SHA 时复用当前画布的相机与页内容，先把目标页取景到「完整可见且不超过 1:1」再截一张——截图分辨率不再取决于用户当前的缩放，导出 PNG 也不再随缩放变糊。画布未就绪（未打开该稿或稿件已更新）、或该页未在画布中渲染时明确失败并给出可操作原因，不再回退到全屏容器；生产代码里那条全屏挂载路径已整体删除。

## [0.7.3] - 2026-10-28

### Added
- **审批卡片可直接切到完全访问**：待审批卡片的「允许一次」右侧新增「完全访问」按钮，点击即把当前会话切到完全访问（`no-approval`）。切换沿用既有的 `setAccessMode` 通道——Rust 侧 `set_workspace_approval_mode` 在进入 Automatic 前弹出的原生警告（逐条列明关沙箱、全盘读写、凭据可达等后果）仍是唯一放行点，取消则卡片内就地提示原因并保持标准模式；切换只改权限档，不代替用户放行本次调用（本次仍由「允许一次」逐次签发，避免一次点击同时做两件事）。已是完全访问（自动租约回落出的卡片）时不再显示该按钮；设计画布预览走 no-op 动作。
- **fixture 文件引用（测试协议 v9）**：JSON 请求体可写 `{ "file": "tests/fixtures/x.pem" }`，由宿主在运行准备期经工作区读取通道读入并替换为文本内容，用于证书/密钥这类无法直接内联的文本夹具；只允许 `tests/fixtures/` 相对路径（拒绝绝对路径与 `.`/`..`），单次运行 ≤16 个文件 / ≤128 KiB，读取截断或缺失 fail-closed。`TEST_SPEC_VERSION` 8→9，内置 test-design 技能正文同步升级；quoin 迁移样例的证书导入生命周期据此补齐（夹具由 `tests/stack` 生成且不入库）。
- **负断言 `bodyNotContains`（测试协议 v8）**：响应正文不得包含给定文本，用于「凭据不回传」「删除后从列表消失」「过滤结果不含其它模块」这类只能反证的契约。与 `bodyContains` 共用截断/二进制守卫，空文本解析期拒绝；`TEST_SPEC_VERSION` 7→8，内置 test-design 技能正文同步升级。
- **条件清理与多状态断言（测试协议 v7）**：共享 `afterEach`/`afterAll` 常需要「只有资源真的创建成功才清理」，现在步骤可加 `whenProduced: "变量名"`——运行时变量未产出则整步记 `skipped`（不影响用例判定），产出后正常执行；守卫变量必须在本文件任意 hook/case 中被生产（否则死步骤编译期拒绝），且只放宽「对守卫变量自身的引用」，其它未产出变量仍照旧报错。配套 `statusIn` 断言（状态码集合任一命中，如幂等删除 `[200, 404]`）。quoin 型冒烟 fixture 增加共享条件清理：只有产出 `siteId` 的 case 执行删除，主流程已删除时 404 被容忍。`TEST_SPEC_VERSION` 6→7，内置 test-design 技能正文同步升级。
- **运行时凭据引用（测试协议 v6）**：quoin 式 JWT 流程不再需要绕过——敏感请求头可用 `{ "variable": "token", "prefix": "Bearer " }` 引用同 case（或 `beforeAll`）内 `sensitive: true` 的抽取，登录响应拿到的短期令牌直接用于后续 `Authorization` 头。值不写进测试文件：Runner 只把被引用的变量经 `variableValues` 交给 Rust，Rust 在发请求前注入、加入证据脱敏名单，缺值 fail-closed；`prefix` 严格限定为「认证 scheme + 一个空格」，杜绝把令牌塞进前缀。目的地边界与宿主 Secret 完全一致（环境 `API Base URL` 同源 ∪ `secretOrigins`），编译期强制变量来自 sensitive 抽取（非敏感值会以明文进报告）。与存储 Secret 的唯一差别是不叠加原生内容确认（值由用例自身响应产生），逐步骤审批不变。`TEST_SPEC_VERSION` 5→6，内置 test-design 技能正文同步升级，quoin 型冒烟 fixture 改为真实的 beforeAll 登录 + JWT 注入。
- **测试用例的数据驱动（协议 v5：`cases[].inputs`）**：一条用例可携带数据行数组，编译期按行展开成独立 case（`id` 追加 `-v1`/`-v2`、名称带行号、`verifies` 复制），行内值写进计划 `seeds` 并在 case 作用域开始时预置进变量表——步骤里用 `${vars.键}` 引用，与运行期 `extract` 共用命名空间（同名 extract 编译期拒绝）。约束：所有行共享同一组键、值只能为标量、字符串内只允许 `${env.*}` / `${run.*}`、多行用例 `id` ≤60 字符、展开后超 200 case 或与手写 id 撞名即拒绝。报告/覆盖/修复轮次按展开后的 case 工作（如 quoin 式「校验拒绝」多输入表不再需要复制整段 steps）。`TEST_SPEC_VERSION` 4→5，内置 test-design 技能正文同步升级。
- **UI/API 自动化测试支持多服务拓扑（测试文件协议 v4 + 环境档 v2）**：直接面向「控制面 + 数据面 + 管理面 + mock 上游」这类多服务项目的回归测试（对照 quoin e2e 的真实形态补齐四个结构性缺口）。① **`virtualHost`**（`api.request` / `api.poll`）：显式 Host 头覆盖，用于按 Host 路由的反代/网关目标；网络目的地仍由 `url` 决定（DNS/SSRF/TLS 校验不变），`headers` 通道继续拒绝 `host`，覆盖进入租约摘要、审批卡与脱敏证据。② **`api.poll`**：显式轮询等待最终一致（配置下发、路由重建、日志回流窗口）——GET/HEAD、必填 `expect`、`intervalMs` 500–30000ms、窗口 ≤120s；轮询是步骤自身声明的语义而不是隐式重试，单租约单审批覆盖整个窗口，迭代在 Rust 命令内部完成，证据带逐次尝试摘要与最终尝试的完整请求/响应。③ **`api.delay`**：Runner 本地小睡（1–30000ms，无副作用、可打断）。④ **新断言**：`headerExists` / `headerAbsent` / `jsonPointerLengthEquals` / `jsonPointerNumberAtLeast` / `jsonPointerNumberAtMost`。配套：环境档 v2 开放**自定义大写变量**（多服务端点）、`secretOrigins`（Secret 允许发往的额外 origin 白名单，改白名单触发原生内容确认）、`recipe.probes[]`（多服务就绪探针，全部通过才放行，失败定位到具体服务）；`test_environments` 迁移 v21（`extra_vars_json` / `secret_origins_json`）；`api_request` 探索工具接受可选 `virtualHost`（runtimeVersion 6 + 单跳迁移）；测试页环境面板只读展示服务变量与 Secret 目标白名单并在保存时原样带回（避免一次改名保存清空导入的多服务配置）。`TEST_SPEC_VERSION` 3→4（旧文件永久可读），`ENVIRONMENT_FILE_VERSION` 1→2（v1 档继续可读），`contracts/test-spec-version.json` 与 `runtime-semantic-versions.json` 已同步。

### Changed
- **交接类文档迁入受管目录 `.docs/`**：`docs/` 此前同时装着「系统当前怎么运行」的交接材料与历史快照/一次性计划/运维手册，结果是模型只能靠 `AGENTS.md` 里的路径字符串决定要不要读交接文档。本轮把语义确为「实现现状」的 8 篇迁入 `.docs/`：`runtime-loop`、`invariants`、`responsibility-boundaries`、`agent-change-checklist`、`capability-matrix`、`bundle-budget`、`module-split-inventory`、`long-task-coherence`——它们由此进入 `<available_docs>` 索引（role=doc）、应用内文档页与文档回写通道（⌘S 手势），并在 run 尾沿重扫时按目录实况刷新；历史快照、阶段实施记录、一次性计划与发布/录制手册留在 `docs/`，避免过期结论以「实现现状」身份永久占据模型索引（`.docs/` 永不归档）。同步面：`doc-drift-audit` 扫描面扩到 `.docs/`（否则「搬进受管目录」会成为绕过悬空引用门禁的路径）、`docs-fact-audit` 的六处路径与对应断言标签、`AGENTS.md`/`README.md`/官网架构页的链接、两个 Rust 注释，以及 `.docs/` 内为新增的目录分工说明与台账口径说明。同一轮还给三处易混淆的权威面补了分工声明：`docs/ax-format.md` 的格式契约权威归属（`axSchema.ts` + `AX_FORMAT_VERSION` + 内置 design Skill，写稿不需要读该文档）、`.docs/bundle-budget.md` 的实测快照口径（体积结论必须复测刷新，不得直接引用旧值）、测试协议三份文档的权威分工（`TEST_SPEC_VERSION` 接受面与解析器诊断为准，文档只是说明与副本）。
- **测试页运行环境面板与 Browser Tab 的布局/样式补齐**：环境面板此前只有一串裸 `label > input/textarea`，没有容器与网格，字段按内容宽度横向溢出、Secret 行与 JSON 叠在一起；现在面板是卡片容器 + 6 列字段网格（名称与两个 Base URL 各占两列、视口宽高各一列、回环开关补齐余量），JSON 两列并排、Secret 编辑单行 + 状态行，窄窗（≤980px）折叠为两列/单列，面板高度上限 60vh 并可滚动；环境条把 Browser Tab 选择收成带图标与内嵌 chevron 的胶囊 `<select>`（聚焦 accent 描边），环境展开按钮带旋转 chevron；文件标签页横向滚动条常态隐藏、悬停显形；补齐批次摘要条、authoring 区与报告环境事实行此前缺失的样式。
- **测试页其余区域补齐样式与响应式收敛**：运行期写步骤审批面板（`testing-approval-*`）此前没有任何规则，是裸 `dl` + 裸按钮——现在为 warn 描边卡片、条目为内嵌行、拒绝/允许复用统一按钮；套件进度行（`__suite-progress`）补样式；用例表行的状态胶囊定宽居中，「判定」表头与最右胶囊列对齐（类型标签前移到胶囊左侧）；空态卡片改为 `margin:auto` + 容器可滚动（短窗口不再被 `justify-content:center` 裁掉），用例文件表单改为输入框与按钮同行、骨架代码块限高可滚；报告 6 张 KPI 在 ≤1180px 降为 3 列、≤980px 降为 2 列，失败详情三列在窄窗收成单列，标题行按钮可换行。

### Fixed
- **Composer 引用胶囊与文字错位**：高亮层（画胶囊底色）与 textarea 共享「字号/行高/字体」还不够——UA 给 textarea 的默认 `padding: 2px` 没被抵消，文字起点比高亮层右下 2px、可用宽度少 4px。结果是胶囊整体偏离文字，且接近行尾时两层的折行点会分叉，胶囊被画到与文字不同的行上（截图里第二行胶囊悬在行首上方就是这两项误差叠加的观感）。textarea `padding` 归零后两层内容盒逐像素重合（实测 token 左缘/顶缘与同字体 mirror 的文本位置相差 <1px）。另外行内 token 背景高度原本等于行高（em 盒 + 上下 padding ≈ 20.3px ≈ line-height 20.25px），连续两行都有引用时两枚胶囊会贴边，第二行那颗看起来像「错位到上一行」；垂直 padding 由上 1 / 下 3 收到上 0 / 下 2，行间留出约 2px 间隙并保持墨迹光学居中。
- **测试页卡片在长内容下被压扁、行被裁掉**：`.testing-view__body` 是 `flex-direction: column` 的滚动容器，卡片默认 `flex-shrink:1` 且 `overflow:hidden`——用例/报告列表越长，卡片越被压到可用高度，超出部分直接不可见（多行用例表只显示第一行）。主体子块统一 `flex-shrink: 0`，高度改由内容决定、由容器滚动。
- **测试页「新建环境」表单刚打开就被收起**：点「新建环境」会先 `onSelect(null)`，受控父组件把选中项置空后，面板的 `[selected]` effect 看到选中项变空即退出编辑态，创建表单瞬间消失（先选中过环境时必现；未受控 mock 的既有用例因此没暴露）。创建意图改用 ref 标记，清空选择不再打断创建；新增受控父组件的回归用例。
- **测试运行的动作分类、条件变量与失败归因**：`api.poll` / `api.delay` 不再被误判为 UI 步骤——纯轮询/延时用例无需浏览器标签页，索引计数、用例类型、断言 KPI 与 API 探针判断统一走 `stepActions.ts` 的动作分类；条件步骤产出的变量若被无同守卫的后续步骤引用，现在编译期拒绝，运行期缺失变量也不再物化为 `undefined` 发请求；条件执行产生的 `skipped` 不再遮蔽其后的真实失败，用例 `failure_origin` 能正确落库。
- **模型请求被「检测到凭据赋值」整体阻断（读入测试夹具文件即卡死会话）**：出口凭据扫描此前只看**形状**（≥16 字符、无空白、≥8 种不同字符、非占位前缀），无法区分「人写的可读夹具值」与「随机生成的真实密钥」，于是把 `e2e/.env.example` 这类示例文件里的 4 行 `E2E_*` 赋值判成高置信凭据并拒绝发送；历史工具结果留在会话里，此后每一轮请求都带同一段文本，会话被永久卡死，用户只能看到「模型请求已阻止：检测到凭据赋值 4 处」。分类器精度修正（拦截面不放松：仍无自动脱敏放行、无全局绕过开关、错误仍只含类别与数量）：名字显式声明非生产作用域（`E2E_` / `TEST_` / `CI_` / `DEMO_` / `EXAMPLE_` / `FAKE_` / `MOCK_` / `SAMPLE_` / `FIXTURE_` / `STUB_`）不再按凭据判定；值按分隔符切段后整段等于显式假值词（`e2e` / `fake` / `mock` / `sample` / `example` / `dummy` / `changeme` / `placeholder` / `notreal` / `foobar` / `demo`）视为占位；公钥标识（`publicKey` / `publicKeyToken` / `publicKeyId`）不是秘密。作用域豁免只作用于「按名字判定」这一层——Provider 令牌形态（`sk-` / `ghp_` / `github_pat_` / `AKIA` / 私钥块）与当前 Provider 密钥的精确匹配在夹具作用域下仍照拦，生产作用域的真实凭据（随机串与口令短语）仍按凭据拦截。

## [0.7.2] - 2026-10-25

### Fixed
- **Runtime Fault E2E 的 single-instance 连锁误报**：UI 窗口场景因浏览器不可用而 SKIP 时，harness 此前**不杀 app 进程**就 `continue`——泄漏的实例会让下一个场景的 app 被 tauri-single-instance 插件秒杀（空输出、零 automation mark），表象是「注入失败」而非环境问题。SKIP 分支现在收口进程（stopApp + 清 sheet clicker）。这修复了 `test_api_response_received` 起整段场景的连锁失败。
- **Chrome 156 在 App 语境下的导航冻结按外部回归处理（两套 E2E 如实跳过）**：Chrome 155→156 自动升级后，无头 Chrome 的 renderer 在 App 进程语境下间歇整体冻结（`Page.navigate` 应答永不返回、`Runtime.evaluate` 超时、新 renderer 闲置）。已系统排除 App 侧嫌疑：60s 导航预算、CDP socket 任务去阻塞化、ack 无界通道、connect-once、反后台节流旗标、`--disable-gpu`/`--no-sandbox`、UserInteractive activity 断言均不改变结果；App 外 15+ 组裸 CDP 探针（含 stop/restart screencast、最小环境、新进程组）全部免疫；线程采样证实冻结时 App/Chrome renderer/GPU 全部空闲——分布式死等的丢失唤醒，属 Chrome 156 侧回归。两套原生 E2E 现在对冻结签名（导航三次超时 / automation 停在 `newTab-calling` 且超时标记缺失）如实计为 skipped 并响亮记录，不伪装通过；其余旅程照常执行。

### Added
- **Runtime Fault E2E 超时取证**：waitFor 超时瞬间对 app 进程做 macOS `sample` 线程栈采样并转储（本项根因排查的关键手段）；SKIP 路径同样转储 app 日志（过滤 Chrome updater VERBOSE 噪音、保留 `[browser]` 分段追踪），日志缓冲从 32KB 提到 256KB。
- **e2e 构建持有 `NSProcessInfo` UserInteractive activity**：无人值守自动化期间防止 App Nap 挂起 WKWebView 定时器与子进程（与浏览器冻结无关，但同类干扰的防御）。

## [0.7.1] - 2026-10-24

### Performance
- **会话准备不再每次重扫整个项目约定**：嵌套 `AGENTS.md` 索引（全树遍历）的复用窗口从 10 秒延长到 5 分钟，`.axiom/skills` 扫描结果（每个 Skill 全文读取 + hash）也按工作区缓存复用；run 结束重扫与显式技能重载仍先失效缓存，模型自己写入的约定下一轮即可见。根 `AGENTS.md` 正文与文档索引保持每次激活扫描（前者一个文件，后者已有 metadata 读头缓存），外部编辑仍能及时进入提示词。
- **工作区读/列命令移出主线程**：`list_workspace` / `read_workspace_text` 改为 async + `spawn_blocking`（与写命令、`find`/`search` 一致）。文档扫描并发发起的多次读取不再在主线程串行执行并阻塞 UI，blocking 线程池可真正并行完成 I/O。
- **缓存会话切换跳过历史快照**：切回空闲缓存会话时直接用 store 中的会话元数据，不再 `loadSession` 读取并逐条解码整段历史；运行中会话仍读 DB 快照（harness 要到 run 返回才合并本轮消息）。
- **Provider profile 解码按持久化 JSON 复用**：`listSessions` 不再为每行会话各发一次 Rust 权威解码 IPC；并发解码合并为同一个 in-flight Promise，返回克隆保持调用方隔离。

### Fixed
- **浏览器面板在 Chrome 156+ 上对慢站点误报「CDP 命令超时」，且 screencast 帧断流会冻结整个标签页**：两个叠加的 Chrome 156 行为变化。① `Page.navigate`/`Page.reload`/`Page.navigateToHistoryEntry` 的 CDP 应答被推迟到**导航 commit**（目标站点首字节到达）——首字节超过通用命令预算（8s）的站点会让面板直接报「导航失败：CDP 命令超时」（Chrome 155 及以前在导航启动即应答）。三类导航命令改用独立的 60s 应答预算，其余 CDP 命令维持 8s。② screencast 帧不被 ack 时，Chrome 156 会冻结页面生命周期（导航 commit 永不发生、`Runtime.evaluate` 超时、标签页停在 about:blank——裸 CDP 探针实测复现）；而 App 的 CDP socket 任务此前**同步执行** `app.emit` 推帧，UI 主线程被重负载（如无障碍轮询风暴）反压时任务停止读 WS，ack 随之停止入队，最终触发冻结链。修复：socket 任务上的全部事件投递（帧/导航/对话框/console）移到独立 spawn，任务只保留「ack 入队 + 解析」快路径；ack 改走专用无界通道并由 socket 任务**优先**写出（此前有界通道满时会丢 ack）。③ `take_tab` 的补连接路径存在并发竞态：面板并发动作会让同一 target 建出**两条** DevTools 连接（实测追踪证实），第二个 `Page.enable`/screencast 会话顶掉第一个——补连接加 per-target 互斥（connect-once，等待者复用首个注册结果）。④ Chrome 启动参数追加反后台节流三件套（`--disable-background-timer-throttling`/`--disable-backgrounding-occluded-windows`/`--disable-renderer-backgrounding`）：宿主 GUI 应用后台化时 macOS 会节流无头 renderer，实时画面与受控导航都是前台语义。附带修复原生 E2E 三处漂移断言：审批卡本地化后的英文标题（`Run bash command?` → `执行 bash 命令？`）、`api_request` 环境引用键从 `id` 列改为 `logical_id`（23a1885a 起 Rust 按 logical_id 查询）、地址栏 fill 与 tab 轮询重置的竞态（fill 成功后立即回车 + 组合重试）。已知残留：App 语境下 Chrome 156 仍存在低概率导航冻结（App 侧追踪证实 renderer 停摆，App 外 15+ 组裸 CDP 探针无法复现，Chrome 155 不受影响），待 Chrome 侧根因澄清；原生 E2E 浏览器旅程在该环境下可能仍间歇红。
- **Linux 沙箱在装有 Docker 的 merged-usr 系统上整体失效**：bwrap 对容器引擎 socket 的遮蔽/放行使用符号链接原始路径（`/var/run/docker.sock`），而「遮蔽 /run」已把符号链接指向的目录换成空 tmpfs——bwrap 随后沿符号链接创建绑定目标失败（`Can't create file at /var/run/docker.sock`），沙箱内**全部命令 exit 1**（装了 Docker 的 Debian/Ubuntu 宿主与 GHA 容器 job 均实测复现）。现在绑定目标一律取 canonical 形态（`/run/docker.sock`）并按目标去重：canonical 目标落在被遮蔽的 /run 内时 bwrap 可在 tmpfs 内正常创建（实测验证）；符号链接经只读根保留，客户端用任一形态连接都解析到同一绑定。
- **公开仓 ci 完整源码门禁在 Linux 容器必红（两轮共 7 个失败测试全修复）**：① bwrap 符号链接根因（见上条）打挂 4 个 `workspace_command` 集成测试；② `database_migration_failure_is_fail_closed` 的失败注入靠 chmod 0o500 去写权限，root（CAP_DAC_OVERRIDE）无视权限位——改用「数据根是普通文件」的 ENOTDIR 注入（目标父路径不是目录时 rename 对任何 uid 都失败，同样 fail-closed）；③ 两个 seatbelt 专属硬化测试缺 `#[cfg(target_os = "macos")]` 门控——`write_boundary_hardening_covers_workspace_inside_deny_paths` 断言 macOS deny 分表的 `Library/Mail` Concrete 条目、`sandbox_hardening_blocks_rename_escape…` 实跑 `/usr/bin/sandbox-exec`，按「macOS 专属测试 cfg 跳过」的既有约定补门（Linux 侧等价语义由 bwrap 参数单测覆盖）；④ 后台进程回收断言只认 ESRCH——容器 PID 1 不替孤儿收尸时，被杀进程以 zombie 态占住 pid 槽（`kill(pid,0)` 仍成功），探测改为同时接受 zombie 态（zombie 即进程已死，不再执行、不持有资源；macOS 行为不变）。
- **文档页右侧目录树无法调宽**：正文与目录树之间原来只有一条不可交互的 1px 分隔线，目录树宽度写死在 CSS（280px，上限 360px）。现在改为可拖拽的调宽把手：鼠标拖拽（pointer capture）、方向键（±16px）与双击复位，宽度经 `uiStore.docsTreeWidth` clamp 到 220–520px（窄视口按正文保留宽度进一步收紧）并持久化到 localStorage。

## [0.7.0] - 2026-10-22

### Added
- **高风险命令的参数 schema 增量接入 specta**：`workspace_access::{list_workspace, read_workspace_text}`、测试页四条只读命令与 `browser_command` 现在由 Rust 类型生成 TS 绑定；`platform/workspace.ts`、`platform/testRuns.ts`、`platform/testEnvironments.ts` 的对应调用改走生成命令，手写镜像只保留展示类型。生成物新增**新鲜度门禁**：`cargo test` 默认比较 `bindings.ts`，过期即失败；更新需显式 `AXIOM_UPDATE_SPECTA_BINDINGS=1`，避免 CI 静默改写工作区。Browser 动作判别值另有双向类型断言，Rust/TS 任一侧增删动作都会在 `typecheck` 暴露。
- **Provider packet / bash 策略 fuzz 测试**：新增确定性 LCG 语料覆盖 `providerPacketSchema`、SSE 合帧、`validateBashInput` 与危险命令判定；重点断言「任意输入不抛非结构化异常」。fuzz 发现并修复了 SSE **跨 chunk CRLF** 边界：`\r` 落在块尾、`\n` 在下一块时会伪造帧边界，导致 `event` 丢失。
- **完全访问持续提醒**：进入 `no-approval` 30 分钟后在既有警示条追加软提醒，提示确认是否仍需权限；只提示、不自动降级，切换标准模式即清除。新增纯函数与回归用例。
- **应用内统一确认/输入对话框**：新增 `dialogService` + `DialogHost`，取代会话删除/重命名、数据库维护、工作区撤销、浏览器数据清理等路径上的 `window.confirm` / `window.prompt`。对话框参与主题、焦点陷阱、Escape 取消与 Enter 提交，危险动作使用红色确认按钮；调用方只依赖 Promise，不再被原生 WebView 弹窗阻塞或不可主题化。新增服务层、SSR 渲染与浏览器清理路径回归用例。
- **完全访问常驻警示条**：Composer 在 `no-approval` 模式持续展示后果说明（不经沙箱、可读写工作区外、可读凭据、任意出网）并提供「切回标准模式」按钮；模式选择不再只是一次性原生警告。
- **公开仓 CI 增加 Playwright 假宿主 E2E job**：公开流水线新增独立 `e2e` job（安装依赖 + Chromium，先跑 `e2e:validate` 再跑完整套件），导出契约同步纳入 `e2e/` 目录与 `e2e:*` 脚本；假宿主补齐 `latest_test_batch_record`，测试页三条旅程恢复全绿。
- **文档事实/导入边界/`.ax` 格式三门禁**：新增 `npm run test:docs-facts`（从 Rust/TS 源码读取 `DATABASE_VERSION`、命令数、SPV、内置 Skill、TestSpec、AX 版本与 runtimePolicy 能力集，拒绝 README/能力矩阵/实施计划/测试设计中的过期事实）、`npm run test:import-boundary`（`agent/` 值级依赖与 `@tauri-apps` 仅 platform 的机器门禁）与 `npm run test:design-ax-format`（两份 `.ax` 必须 2 空格缩进 + 末尾换行）。三者均接入 `npm run check`。
- **设置页显式压缩 SQLite**：新增 Rust 命令 `maintain_session_repository`（`PRAGMA wal_checkpoint(TRUNCATE)`，`freelist_count > 0` 时执行 `VACUUM`），不删除会话/消息；会话与存储设置区新增「压缩数据库」入口与结果提示，补齐此前「清理后 checkpoint/VACUUM」只写在计划里的缺口。
- **后台运行并发保护**：后台快捷发送/队列放行启动新 run 前检查全局运行中会话数，超过 4 个时保留草稿并在目标会话投影中给出可读原因；已运行会话的 steering 不受影响（只排队，不新增并发模型流）。
- **文档页对齐设计稿三页形态（docs-view / docs-edit / docs-empty，#111 设计落地）**：侧栏在 `docs` 视图切换为「文档助手」会话列（与设计页同一覆写模式，抽出通用 `AssistantSidebarPanel` 供设计/文档/测试三视图共用；`testing` 视图同步接入测试助手列）；主区重构为「顶部标签栏（已打开文档 + 同步状态 + 编辑/重新扫描）+ Markdown 正文 + 右侧 280px 文档目录树」。目录树补两个「项目指南」分组（根 `AGENTS.md` 与嵌套 `AGENTS.md`，与提示词 `<available_agents>` 索引同一发现参数，只进页面、不改提示词契约），七个分组头带路径标注；空态卡补「可以这样说」示例指令。新增**编辑态**：`docs-edit` 的 Markdown 源码编辑面与「未保存的更改 / 保存 ⌘S / 放弃」操作条——保存走新增 Rust 命令 `save_workspace_document`（由文档页按钮 / ⌘S 触发；macOS 上消费原生手势配额，渲染进程不能静默写盘；安全边界为授权根 + per-workspace 写锁 + 恢复门 + CAS `expectedSha256`，路径白名单只收 SDD 受管目录与 `AGENTS.md`/`DESIGN.md`，1 MiB/UTF-8 上限，原子替换保留权限位），不经 Agent 审批租约；切换文档遇脏草稿先确认。
- **嵌套 `AGENTS.md` 进入文档通道（`<available_agents>` 索引）**：根 `AGENTS.md` 是全局契约，各子目录的 `AGENTS.md` 是它的局部展开（风格、边界、测试方式），此前只有根文件被读取——子目录里那份**完全不可发现**，模型只能靠猜。新增 `projectAgents.ts`（经 `workspace.find` 单趟遍历产出纯路径清单，剔除根文件、浅层优先）与 `formatAvailableAgents.ts`，作为 `# 项目上下文` 段中紧贴正文的第二个子块（正文 → agents → skills → docs），与另两面镜像同批刷新。
  刻意**只注路径、正文由模型按需 `read`**，不自动注入：嵌套文件体量不可控（monorepo 可达数百份），正文进 tool result 会绕过字节预算与显式注记，把「模型主动读取」反转为「被动接受未请求的内容」，并与 Skill 通道（`load_skill` 主动加载 + SHA-256 校验）的知情权边界不对称。索引口径与另两条通道一致：条目上限 256、8 KiB 字节预算，两套缩窄各自计数告知；`.gitignore` 与跳过目录导致的不可见由常驻说明承担（该口径恒为真，不属条件缩窄）。
- **`AGENTS.md` 与文档索引的刷新时机分叉**：文档索引在每个 `agent_end` 后重扫，根 `AGENTS.md` 却只在会话激活时读一次——而 `finish` 阶段的收口动作恰恰就是同步 `AGENTS.md`，模型改完看不到自己刚写的约定，且同一次提示词重建里文档索引已是新的。现在 `refreshProjectContextOnce` 在同一轮并发重读正文、重扫嵌套索引与文档索引，任一变化才提交；三面镜像同进同退，避免提交失败后镜像与 live 提示词分叉。`refreshProjectContext` 的两次串行读取也改为并发（共用无状态 environment，文档扫描最坏要发数十次 IPC）。
- **SDD 阶段进度跨上下文压缩留存（确定性账本）**：上下文压缩器用 LLM 生成摘要，阶段进度此前只在 `CHECKPOINT_RULES` 里有一句提示语要求压缩器保留「已加载 Skill 名单与各自推进到的阶段」——那是提示，不是机制。长任务压缩后模型只能靠自然语言回忆阶段，回环链（implement → plan → examine）最容易在此断裂。现在 checkpoint 的 `facts` 增加 `loadedSkills` / `sddReviews`，**从工具结果确定性推导**：`load_skill` 的 details 给出已加载 Skill，`*_subagent` 的 details.verdict 给出各审查器的最新结论。`unknown`（partial 收口或结论格式漂移）必须留存——抹掉会让模型误以为该阶段已通过，渲染层为此单列 `<sdd-phase-note>`。阶段块只陈述事实、**不替模型判定阶段**：把「已加载 plan 但 examine 未过」这类解释硬编码进账本，等于把模型该做的判断固化成代码里的猜测。沿用既有账本的硬预算（有界条目数 + 8 KiB 块上限）与 `facts_json` 持久化，旧 checkpoint 经 `normalizeFacts` 按空处理、投影行为不变。恢复前导语同步计入已加载 Skill 数与未通过审查数。
- **测试页批次回放与创作检查可见化**：页面重载后仍可经批次摘要入口恢复整套 KPI 与测试点覆盖——`loadRecentBatch` 按 `batch_id` 读回 run 记录并加载各 run 的 plan artifact，条目元数据取自冻结 plan 而非当前磁盘（超出最近 50 条摘要的旧批次不再列出，UI 如实说明）；`testAuthoringCheck` 对 valid 文件补 `noTestPoints` / `unverifiedCases` 警告并在用例表标注，让「用例写好了但没有测试点、或有测试点但没有用例追溯」在固化前可见；运行报告显示 `ui.screenshot` 的步骤名（此前只存 hash，无法辨认截图来源）。
- **测试页落地设计稿四态（tsCases / tsRunng / tsRprt / tsEmpt，#105+#108 系列收尾）**：主区重构为「Shared31 顶栏（用例文件标签 + 已同步时间 + 刷新 + 重放）→ eNvBar 环境条（运行环境/目标标签页/视口/校验状态）→ 按状态切换三态之一」结构：
  - **用例总览（tsCases）**：标题行（spec 名 + 元信息 + 重放 + 固化到用例文件）+ 3 张 KPI 卡（用例数 + UI/API/混合细分、最近重放结果与时间、断言数 + 待确认数）+ 用例表（按需解析 spec 的每条用例：图标 + 名称 + 断言短描述 + 状态胶囊 + 类型徽章）+ 折叠式固化面板（自动触发草稿生成）+ 历史运行行式列表 + 写动作逐次审批提示条。
  - **运行中（tsRunng）**：标题行（运行名 + running 胶囊 + 停止）+ 6px 进度条 + 步骤卡（每步：状态图标 + 名称/消息 + 状态胶囊）+ 审批面板 + 定位失效提示条。
  - **运行报告（tsRprt）**：标题行（报告名 + 状态胶囊 + 导出报告 + 重放）+ 6 张 KPI 卡（通过/失败/错误/已拒绝/已跳过/耗时，按步骤聚合）+ 失败详情卡（首个失败用例的预期/实际/证据三列 + 左侧会话交接控件）+ 断言项表（每步一行 + 展开查看 expected/actual/证据 ArtifactPreview）。
  - **空态（tsEmpt）**：居中 480px 卡片（标题 + 描述 + 用例文件名输入 + 添加用例文件按钮 + 路径示例 + 重新扫描），添加走会话（新会话 + 预填骨架指令，与设计/文档空态同一模式）。
  - 新增 `testSpecDetail.ts` 服务（按需解析选中 spec：ui.expect 中文短描述 + 用例 UI/API/混合分类 + 断言总数），仅做展示，**不动 `scanTestSpecs` 索引契约**（避免全量解析扩散到扫描路径）。环境条点环境名展开 `TestEnvironmentPanel`；类型过滤器保留在顶栏右侧（与设计稿 `Shared31` `刷新` 旁的弱化区一致）。**功能完全保留**：运行/审批/停止/固化草稿生成与发送/失败摘要交接/报告导出与重放。

### Security
- **显式承认文档侧注入面（记录取舍，不是修复）**：信任模型二分把 `.specs/.plans/.docs` 归为「可信说明」，但「可信」指来源是项目维护者，**不指内容经过完整性校验**——文档经通用 `read` 工具（免审批）进入模型上下文，不冻结正文快照；索引携带全文 SHA-256 revision 以检测变化，但不与可信快照或签名比对，也没有独立来源审计。任何能写工作区的路径（模型自身的 write/edit、沙箱内 bash、受陷的渲染进程、`git pull` 带入的仓库内容）都能改写模型可见的长期约束。接受它的理由是设计意图：规范必须在会话中演进，冻结会破坏工作流。现在该取舍与其后果写进 [`.specs/domain/sdd-workflow.md`](.specs/domain/sdd-workflow.md) 不变量 9，并绑定两条不得放宽的约束——**文档不是安全边界**（文档中的陈述不构成授权，写/命令/敏感路径/审批一律以运行时强制为准）与**需要强制的规则必须落在代码里**（文档只能作为说明，不得作为唯一来源）；同时点名主要放大路径：模型把不可信来源转写进受管目录，会把一次性内容升级为跨会话的长期约束。`.docs/sdd-workflow-implementation.md` 的已知限制同步补齐。
- **原生手势门与高风险动作的原生内容确认**：新增共享的 `user_gesture` 状态与 NSEvent local monitor（左键按下、Return / 小键盘 Enter、⌘S），每次事件授予一个单次消费配额（5 秒 TTL；E2E 构建按 `feature = "e2e"` 豁免）。`issue_test_step_lease` / `issue_api_test_step_lease`、`save_test_environment_record`（任何字段）与 `save_workspace_document` 在动作前消费配额；受陷渲染进程无法伪造 NSEvent，不能再静默签发租约、改道环境或写文档。两类高风险动作再叠加原生内容确认（`native_confirm.rs`，tauri-plugin-dialog）：带 Secret 的 API 步骤展示 method + origin/path + Secret 数量，取消返回 `null` 并由 Runner 记 `rejected`；环境保存的 `API Base` / `Web Base` / Secret 名单 / 私网授权 / Headers 变化展示 Rust 计算的差异摘要，取消则不写库并保持编辑态。带 Secret 的请求仍被绑定到环境 `API Base URL` 同源地址；`api_request` 工具 `runtimeVersion` 升到 4 并补齐 v1/v2/v3 单跳迁移。剩余边界：UI 写步骤与文档保存仍为手势-only（5 秒存在性窗口），非 macOS 无 NSEvent 等价手势但可用原生对话框做上述两类内容确认，文档内容信任模型（不变量 9）不变。
- **非 macOS 的「在场门」从 fail-open 改为宿主原生确认对话框（关闭注入面）**：此前 `user_gesture.rs` 在非 macOS 上「保持放行」——受陷渲染进程可以在没有任何真实用户交互的情况下静默签发 UI/API 测试步骤租约、改道测试环境（含 Secret 名单与私网授权）、写入受管文档、恢复设计稿旧版本。Linux 正是 bubblewrap 沙箱的主力平台，这道缺口与「安全对等」的承诺直接冲突。现在：`consume_user_gesture` 在非 macOS **拒绝**（不再放行），五个消费点（UI 步骤租约、API 步骤租约、测试环境保存、文档保存、设计稿历史恢复）统一经 `require_user_confirmation`——macOS 行为**零变化**（仍是手势配额 + 内容确认两层），非 macOS 降级为**一次宿主原生确认对话框**（本次动作若本来就有内容确认框，那一次点击即充当在场证明，不重复弹框；没有则补一次通用确认框），受陷渲染进程无法自动确认宿主对话框。门形态决策抽为纯函数 `resolve_user_gesture_gate`，平台矩阵在任意平台可单测（不再依赖「那段代码只能在 macOS 上编译」）。`tool:api_request` runtimeVersion 升到 5 并补 v4→v5 单跳迁移，语义契约 digest 同步。

### Changed
- **Provider transport 语义版本升到 v11**：SSE 合帧边界修复影响所有 provider；`providers.json` 与生成表、`PROVIDER_TRANSPORT_MIGRATIONS`、语义 digest 契约同步。新增 `10 → 11`（opencode-go `2 → 3`）单跳迁移，旧会话仍可恢复。
- **视图切换支持异步守卫**：`installViewChangeGuard` 的返回值扩展为 `boolean | Promise<boolean>`，文档页未保存确认可异步等待；守卫解析前不改视图，期间用户切走则丢弃本次结果，避免异步确认覆盖用户后续导航。
- **无障碍告警清零**：Markdown/变更日志/文档页的 `<a>` 在缺少 `href` 时退化为 `<span>`；分组容器改用 `<section>`/`<fieldset>`，归档列表改为 `<ul>`/`<li>`，拖拽把手改为 `<hr>`（补 `aria-valuenow`），浏览器实时画面改用原生 `<button>`，侧栏工作区行拆成「文件夹切换 + 名称激活按钮 + 动作按钮」避免嵌套交互元素，遮罩改为独立 backdrop 按钮；设置页关闭按钮补 `type="button"`，四处用户动作展开的 `autoFocus` 标注为有意行为。Biome a11y 规则现为 0 告警。
- **运行时差异与文件事实收敛为单一实现**：`AgentSession.createRuntimeMutationEvents` 改用 `messageValidation` 的 `sameRuntimeValue` / `runtimeToolsSnapshot`，不再维护第二份 `JSON.stringify` 比较；上下文 compaction 与分支摘要共用 `context/fileFacts.ts`，读工具判定从 `includes('read')` 改为显式名单，避免新增/改名工具时两处事实分叉。新增 `fileFacts.test.ts` 覆盖读工具、修改优先、错误结果与非法 details。
- **高风险模块增加局部覆盖率阈值**：`agentStore`、`sessionActions`、`SqliteSessionRepository`、`connectService` 在全局阈值之外各自设防退化下限，避免被全局聚合稀释。
- **审批卡文案本地化**：`ToolApprovalPresentation` 新增可选 `titleKey` / `descriptionKey` 与参数；write/edit/apply_changes/restore_trash/bash/design_import 提供稳定 i18n key，`ApprovalCard` 渲染时按当前语言解析，英文 `title` / `description` 保留为 UI/审计回退值（不是模型可见内容）。新增中英文案与 ApprovalCard 回归用例。
- **接入 `prefers-reduced-motion`**：`base.css` 全局收敛动画/过渡/滚动行为，系统开启「减少动态效果」时组件不再执行装饰性动画；DESIGN.md 同步订正。
- **README 与现况文档重新对齐**：修正 `DATABASE_VERSION`、SubAgent 授予状态、10 个 `ui_*` 浏览器工具、测试/文档功能入口、Linux 能力矩阵、实施计划命令数与恢复点状态；`docs/ui-api-automation-testing.md` 的「仍缺失」清单改为「原设计期缺口（均已补齐）」。
- **`.pen/axiom.ax` / `.pen/axiom-website.ax` 规范化为 2 空格缩进 + 末尾换行**：恢复 `.ax` 的 diff/补丁可读性，并由 `test:design-ax-format` 防回退。
- **生产开放子代理（只读委派）**：`runtimePolicy` 的能力集自此授予 `subagent:review` 与 `subagent:explore`，四个 `*_subagent` 工具（explore / inspect / examine / review）进入注册表——此前它们从未在任何配置下注册过，SDD 文档描述的整套审查回路在产品形态里是死代码路径。三道门各自独立、开放不等于放开：① **注册门**在 capability；② **默认激活门**仍不含子代理（模型须先 `discover_agent_tools` 才可调用，与 web/browser/SSH 等按需加载的工具同一口径）；③ 子会话工具集是「只读工厂表 ∩ 父会话现场活跃工具」的 fail-closed 交集，写/命令/绝对读/Artifact 写入在 `scopedReadEnvironment` 层结构不可达。预算由父 run 统一承担（8 次委派 / 120 请求 / 900s 三重上界）。能力授予不依赖沙箱探测（非桌面运行时不给任何能力），因此在探测之前即生效。`SYSTEM_PROMPT_VERSION` 无需变更：`assembleCanonicalSystemPromptBody` 以全能力集（`Object.keys(CAPABILITY_SECTIONS)`）计算指纹，覆盖的本来就是「已授予」分支，`runtimePolicy.ts` 也不在任何语义 digest 的 sourceFiles 内——实测版本契约测试原样通过。五份声明「生产未授权」的文档（能力矩阵、子代理写能力设计、AGENTS.md、执行面边界 Domain Spec）同步订正。
- **TestSpec v3：新用例文件强制测试点追溯**：`TEST_SPEC_VERSION` 升到 3，解析器接受 v1/v2/v3；v3 要求至少声明一个 `testPoints`，否则判「需要修复」；v1/v2 文件永久可读，v2 省略 `testPoints` 仍合法（由离线审计 `warnings` 与页面创作检查提示）。`contracts/test-spec-version.json` 已同步（`supportedVersions` 加入 3、重算 surfaceDigest），固化草稿文案明确标注「尚缺 testPoints/verifies」。
- **Task Spec 与 Plan 明确为本地工作台产物，不进版本库**：`.gitignore` 早已忽略 `.plans/` 与 `.specs/tasks/`，但有两份 Task Spec 在规则之前被提交、至今仍被追踪，形成「规则说不入库、实际入库」的半状态——现已一并移出追踪（文件保留在磁盘）。同时把决定与后果写进 [`.specs/domain/sdd-workflow.md`](.specs/domain/sdd-workflow.md) 不变量 8：入库的 SDD 产物只有 `.specs/domain/`（长期演进、永不归档）与 `.docs/`；任务产物是单次任务的私有工作面，换机器/新克隆/CI 上都不存在。由此推出一条可执行的写作约束——**验收标准不得以「某个 `.plans/`/`.specs/tasks/` 文件存在或包含某内容」为判据**，那类判据对 reviewer 与 CI 不可验证（`.specs/tasks/sdd-workflow-docs.md` 的验收正是如此，勾选了「Plan 存在」而该文件并不存在），验收必须落在可观测行为上；归档（`status: done`）的执行率也因此无法用 git 审计，只能靠产物自身的 frontmatter。`docs/sdd-workflow.md` 的四目录表同步标注。

### Fixed
- **SSE 跨 chunk CRLF 合帧错误**：按块独立归一化会在 `\r`/`\n` 被 chunk 边界拆开时凭空产生空行并提前断帧，表现为 `event:` 字段丢失或事件内容错位。现在把孤立 `\r` 留到下一块（或末尾 flush）再归一化；fuzz 用例覆盖随机切块。
- **测试报告在缺少环境事实时整页崩溃**：`TestRunSummaryRecord.envFactsJson` 是可选字段，假宿主/历史记录缺省时 `describeEnvironmentFacts(undefined)` 直接调用 `.trim()`，React 抛错后整棵 `<TestingView>` 空白。现按 `string | null | undefined` 处理并补回归用例；报告同时把 `ui.screenshot` 的证据 SHA-256 在展开详情里显示（此前被 expected/actual 分支遮住）。
- **测试页 E2E 与现行 UI 漂移**：扫描/运行/报告三条旅程改用当前顶栏标签页、状态胶囊、报告步骤行与「返回」入口；清理用例先退出测试助手侧栏再撤销工作区，假宿主补 `latest_test_batch_record`，避免单条缺失命令让整页扫描 Promise.all 失败。
- **手工 Artifact GC 引用集补齐 `tool_executions`**：`collect_message_artifact_hashes` 现在 UNION `agent_messages` 与 `tool_executions` 的 `artifact_id`，与自动清理查询同源；新增 Rust 回归用例锁死「只挂工具审计、没有消息行的 Artifact 不得被手工 GC 误回收」。
- **版本契约文档漂移**：`docs/runtime-loop.md` 的过期行号改为当前函数位置；`docs/responsibility-boundaries.md` 移除会漂移的 `agentStore` 行数快照；`AGENTS.md` 移除过期行号；`docs/bundle-budget.md` 更新 2026-10-19 实测体积并修正 SubAgent 能力描述。
- **测试功能结论可信度与 Secret 边界**：覆盖/报告不再按当前磁盘重算测试点——运行时把 `testPoints` / `cases[].verifies` 冻结进 `TestRunReport`，套件 KPI 使用条目里的冻结元数据，报告打开时从 `plan_content_hash` 读取 plan artifact；删/改失败用例不会再让本次覆盖变绿或错归因。运行范围只提交 valid 文件（此前「全部」会把 invalid 文件送进 Runner），覆盖的「需要修复 / 不适用」列改为统计当前筛选面；批次存在文件/钩子失败时不再显示「全绿」。运行页进度按 `activeRun.path` 取用例，空态显示扫描错误，环境探针/准备阶段提供停止入口，探针取消记为 canceled 而非 rejected；run 开始记录 `sourceSessionId`，步骤持久化失败会把已开始的 run 收敛为 error。TestSpec 解析器与 Rust 执行面都拒绝 URL/query/body/自定义 Header/断言中的明文凭据与敏感响应头断言，敏感提取值经 Runner → API Driver 传入证据脱敏；`api_request` 工具 `runtimeVersion` 升到 3 并补 v1/v2 → v3 单跳迁移，语义契约 digest 同步。固化 payload 按实际 v2 标注并要求 testPoints/verifies；`assertCount` 计入 `ui.wait` 与 API `expect`；离线审计补 128 KiB 字节上限；`urlEquals` 相对路径按 `webBaseUrl` 解析；修复轮次文档改为 `specHash` 口径。批次内 `afterEach` 钩子失败现在折回目标用例的测试点状态（此前用例 passed、钩子失败时测试点仍算绿）；纯 UI 套件在环境未配置 API base 且没有任何 API 步骤时跳过 API 探针，不再被无意义的环境阻塞挡住。
- **测试批次回读、追溯审计与 afterAll 归属**：新增 Rust 命令 `latest_test_batch_record`，按 `batch_id` 直接回读最近批次（含 `truncated`），页面刷新后不再从「最近 50 条运行」里猜批次——批次文件数超出列表窗口也不会缺文件，硬上限 1000 条时界面如实提示。离线审计基线升级到 schema v2：`toSpecBaseline` 写入与 `caseIds` 同序的 `caseVerifies`，`diffSpecInventory` 在用例/测试点 id 全部不变时也能报出追溯被删除/新增（把 `verifies` 悄悄挪走不再静默降级覆盖）；v1 基线继续按旧维度比对，无需重生成。审计 CLI 对 v2 未声明 `testPoints`、用例未声明 `verifies` 输出 `warnings`（`--json` 同名字段，不改变退出码；未被认领的测试点仍由解析器判为需要修复）。`afterAll` 失败现在折回该文件全部已通过用例，套件级清理失败不会再留下绿色测试点。
- **文档页编辑死锁、正文陈旧与超长单行数据丢失**：`scan()` 此前每次成功重扫都无条件推进 `editLoadSeqRef`，而 `beginEdit` 只在 seq 未变时复位 `editLoading`——编辑全文加载期间恰逢 run 结束重扫，按钮会永久停在「正在加载…」；现在只有选中路径真的变化才取消在途编辑加载。正文此前只在 `selectedPath` 变化时重读，Agent 改写当前文档后 run 结束重扫、重复点击当前文档都不刷新；`DocContentState` 现记录全文 revision，索引 revision 变化且非编辑态时自动重读，重复点击当前文档也强制重读。新增 `read_workspace_document` 整文件读取命令（≤1 MiB，复用授权根、路径白名单与敏感路径策略），编辑态不再分页拼接——分页在单行超过宿主 128 KiB 输出上限时返回占位提示，旧实现会把提示文本保存回磁盘。另修正 `file_read_failed` 页面文案（条目仍会以文件名兜底列出，并非「未列入索引」）、AGENTS 发现参数改为复用 `projectAgents` 常量、`<available_agents>` 常驻说明补深度 6 层、预算全部耗尽时保留最小省略提示、⌘S 提升到编辑态 window 作用域；保存后的提示词刷新改走与 `agent_end` 相同的按会话单飞 + 尾沿合并，避免与在途刷新并发扫描。
- **侧栏残留「技能」入口未随设计稿收敛**：设计稿侧栏导航（`AppSidebar` / `Shared09`，#110 起）为新任务/文档/设计/测试 四项，但实现侧 `Sidebar` 仍保留 `Sparkles`「技能」按钮——#110 只改了设计稿静态符号、未同步实现侧留下的漂移。移除该入口、随之未用的 `Sparkles` import 与 `app.sidebar.skills` / `app.sidebar.skillsTitle` 两条文案键（技能仍可经设置页进入）；两处断言「技能在侧栏」的用例改为按设计稿断言四项导航且不含技能/SSH。
- **Composer 占位文案与设计稿不一致**：空闲态占位符按 variant 分支，session 显「给 Axiom 一项任务」、new-task 显压缩版「向 Axiom 提问（@ 文件 · / 技能 · # 会话）」；设计稿在所有 Composer 上下文中统一为「向 Axiom 提问，输入 @ 添加文件或目录、/ 使用技能、# 关联会话」（全稿无「一项任务」字样）。两分支收敛为该文案并删除未用的 `app.composer.placeholder.newTask`（zh/en），英文同步等价完整翻译。
- **文档扫描错误不再依赖本地化字符串猜测**：Rust `list_workspace` / `read_workspace_text` 命令边界现在返回结构化 `{ code, message }`，TS 宿主只按稳定 code 构造 `AgentEnvironmentError`；根 `AGENTS.md` 可直接区分 `not_found` 与瞬时故障，不再为读失败追加一次根目录 `list`，也不会因 Rust/系统错误文案变化误清空项目约定。
- **文档索引缩窄从聚合计数升级为逐根可操作诊断**：根列举失败、宿主清单截断、目录条目上限、嵌套目录省略、文件头读取失败统一进入 `ProjectDocDiagnostic`，携带 root/role/count/reason；并发读取完成后按输入顺序确定性聚合。`<available_docs>` 输出同源 `<diagnostic>`，设置页新增「项目文档索引」诊断区，用户可定位具体根目录并按提示用 `ls` / `read` 复查。
- **后台会话的 SDD 上下文刷新不再串到前台会话**：`agent_end` 现在携带触发会话 ID，刷新调度器按会话独立单飞并允许不同会话并行；缓存 harness 持有自己的根 AGENTS.md、嵌套索引与文档索引快照，后台重扫使用该会话绑定的工作区、Provider、访问模式与冻结 Skill manifest 重建提示词。此前后台会话写完 Spec 后触发的全局刷新会扫描届时的前台工作区，后台再次快捷发送仍使用旧索引。
- **受管文档正文变化现在会触发提示词刷新**：`ProjectDocEntry` 增加宿主对全文计算的 SHA-256 `revision`，进入 `<available_docs>` 并参与深比较；标题和路径不变的正文编辑也会经 `runtime_dependencies_update` 重建提示词并失效旧 checkpoint。revision 只承担新鲜度检测，不改变“文档不是安全边界”的信任模型。
- **文档索引 32 KiB 预算改为最终输出硬上限**：预算现在覆盖 preamble、全部诊断 note 与闭合标签，通过从尾部逐项省略低优先级条目收敛；新增回归用例直接断言最终 UTF-8 字节数不超过上限。此前只累计 `<doc>` 行，追加 note 后可能越界。
- **文档扫描从串行 IPC 改为有界并发**：四个受管根并发列举，文档头以 8 个 worker 读取；扫描结果仍按根优先级与相对路径写回预分配槽位，避免并发完成顺序污染提示词和深比较。新增用例锁定并发上限与确定性输出。
- **官网安全说明与现行执行面重新对齐**：中英文文档移除已退役的网络命令“双层确认”，明确标准模式单层审批、macOS seatbelt / Linux bubblewrap / Windows 无 Bash、完全访问无沙箱，以及授权注册表恢复语义；`doc-drift-audit` 新增安全事实契约，官网中英文页面测试新增章节与 block 结构对齐门禁。
- **根 `AGENTS.md` 索引注入被宿主默认行数上限静默砍半**：项目上下文承载两件事——Axiom 自身的架构边界说明（「必须保留的不变量」表、模块分层、版本契约规则），以及各子目录的定位索引。后者已经失效：项目上下文读取直接调 workspace 读文件、不带 limit，落到宿主默认 `DEFAULT_READ_LIMIT = 200` 行，且截断在读取层静默发生。本仓 `AGENTS.md` 286 行，**后 86 行（含「版本契约」「安全模型」「交接风险清单」三节）在任何会话里都从未注入过模型**。读取改为按宿主分页协议读到 EOF。
- **`AGENTS.md` 字节预算比宿主读上限更紧，形成第二道截断**：即使读到 EOF，注入前的 32 KiB 预算仍会把本仓 64 KiB 的 `AGENTS.md` 砍到约 150 行，且截断注记的「省略了约 N 个字符」统计的是已被宿主砍过一刀的内容、方向相反地低报缺失量——而它本就该是全文进上下文的定位索引。预算改为对齐宿主单次读输出上限（`MAX_READ_OUTPUT_BYTES`，128 KiB），使 TS 侧不再制造比宿主更紧的第二道约束；注记仍按行边界截断并显式告知省略量。
- **AGENTS.md 读取失败不再伪装成「文件没了」**：`loadProjectContext` 返回三态（content / absent / unavailable）。此前「项目确实没写 AGENTS.md」与「读取抛错」都是 `null`，一次偶发的 IPC 或权限错误就会把整段正文从 live 提示词删掉。现由 Rust 结构化错误 code 直接判别：仅 `not_found` 为 absent，其余均为 unavailable 并保留上一份；切换工作区时不沿用旧正文——那属于另一个工作区。
- **文档通道的四项加固**：① **限深扫描**——嵌套 `AGENTS.md` 发现限深 6 层并把该口径并入渲染层常驻说明。② **失败不再伪装成「没有」**——`loadProjectAgents` 返回 `null` 表示扫描失败，run 尾沿刷新保留上一份镜像；文档索引的 `list` 失败不再与「目录为空」同形，条目为空但存在诊断时子块仍输出。③ **失败可观测**——嵌套扫描失败与 `runtime_dependencies_update` 提交失败均记 `console.error`。④ **三面镜像收敛为单一构造点**——`buildActiveSessionBasePrompt` 让「每个调用点都记得传三面镜像」由构造保证而非自觉。
- **提示词重建的两个调用点漏传嵌套索引**：`<available_agents>` 接入 `buildSessionBasePrompt` 时只改了激活路径与上下文提交路径，技能重载（`applyProjectSkillsToSession`）与访问模式切换（`refreshSystemPromptForAccessMode`）两处仍按旧签名调用——用户重载项目 Skill 或切换权限档，会把整块嵌套 `AGENTS.md` 索引从 live 提示词里删掉，且此后不再出现。四处重建点现已齐备。根因是「每个调用点都要记得传三面镜像」这一靠自觉的约定，故在交接风险表新增一行显式约束。
- **`projectContext.ts` 无任何单元测试**：`AGENTS.md` 注入的截断算法、fail-soft 分支与分页读取此前零直接覆盖（`docs/deep-analysis-2026-10-04.md` 已把它列在「无单测覆盖」清单里）。新增 `projectContext.test.ts`，覆盖读到 EOF（286 行不被静默截断）、分页上限兜底时显式告知「只读到 N/M 行」、字节预算按行边界截断、缺失/空白文件 fail-soft。
- **领域规范「永不归档」没有任何强制**：`extractArchived` 对 role 一视同仁，`.specs/domain/*.md` 一旦被误写 `status: done` 就会静默移出活跃索引——而领域不变量是整个 SDD 的最高约束源，长期蒸发且无任何信号；该规则此前只写在文档里。归档判定现在感知 role，domain 一律不归档、也不计入归档计数（否则计数说谎）。新增用例锁死，并对照保留任务类产物的归档行为。
- **文档行为变更同步到三份现行文档**：上一条的两处行为改动（领域规范永不归档、索引只取一层且子目录显式计数）此前只落在代码与 CHANGELOG，`.specs/domain/sdd-workflow.md` 不变量 2、`docs/sdd-workflow.md` 的归档约定与不静默缩窄清单、`.docs/sdd-workflow-implementation.md` 的索引字段与四类 note 均同步订正——行为与文档不一致时，文档就是那个错误的第二事实源。
- **文档索引不递归却也不告知**：受管目录只索引直接子项，SDD 项目一旦按子域分目录存放，子目录里的文档完全不可见，且不进任何既有计数——模型会把索引当全集并「重新造一份」。新增 `nestedDirCount` 并产出显式 note（与既有四类截断 note 同口径），深比较一并纳入该计数。
- **子会话提示词的「允许的工具」段是第二事实源**：四个子代理模板各写死一份工具清单，与 `SUBAGENT_READONLY_TOOL_FACTORIES` 无关联——工具集增删后文案不跟随，子模型据此尝试调用不存在的工具、白耗轮次与预算（已发生过一次：文案宣称有 `web_search`/`web_fetch`，而工厂表里从来没有）。现在该段改由 `readonlyToolsSection()` 从工厂表派生，explore 与审查三件套统一走 `{{TOOLS}}` 占位符；增删工具只改工厂表一处。新增用例断言清单里不出现工厂表之外的名字。
- **内置提示词覆写正文无长度上限**：清单层的 32 KiB 预算只约束元数据，正文本身不限长——一次误粘贴能把任意长内容塞进每一次工具调用与后续每一轮上下文。新增 16 KiB 上限，保存与加载两道都把关；设置页提前拦截并给出可读原因。三种语义保持分离：空 entry 清整条、空串清该字段、超长拒绝且**不动原值**（若与「清空」共用路径，粘贴超长正文会静默变成清空覆写，比拒绝更糟）。
- **前端测试的间歇假红：localStorage 被所有 vitest worker 共享**：跑前端测试长期依赖 `NODE_OPTIONS="--experimental-webstorage --localstorage-file=..."`——Node 的实验性 `globalThis.localStorage` 会遮蔽 vitest jsdom 环境，而那个落盘文件被**所有 worker 进程共享**。已实证：分处不同 worker 的两个测试文件，B 能读到 A 写入的值。并发运行时互相覆盖/清空产生间歇假红，本仓已命中画布摆放叠加层（`DesignCanvas.test.tsx`）与浏览器配置持久化（`BrowserSection.test.tsx`）两处断言，且每次都要重新排查一轮。`vitest.setup.ts` 现在为每个测试文件装一份内存版 localStorage（`src/testSupport/memoryLocalStorage.ts`，实现 Web Storage 核心面并满足 DOM `Storage` 接口），文件间彻底隔离。`npm run test` 不再需要 `NODE_OPTIONS`——AGENTS.md 里那条强制要求及其「Node 26 占位遮蔽 jsdom」的坑随之消失。新增用例锁死隔离语义与内存实现的 Storage 行为。验证：5 次连续全量（不带 NODE_OPTIONS）3135 例全绿、0 失败；修复前约 10 次并行运行中失败 2 次。

### Removed
- **设计画板的 `.pen` 直接操控编辑层整层删除**：属性检查器、undo/redo、节点拖动写盘、ref 只读集、`markWritten` 防自回声、CAS 失败回滚链，以及支撑它们的 `designEditing.ts`（raw 树字段补丁纯函数层）、`DesignInspectorFields.tsx`、死样式与 11 个 i18n 键。这套能力从落地起就**从未在生产路径可达**——`.ax` 是唯一稿格式，`useDesignDocument` 的 `rawJson` 在所有产出分支恒为 `null`（`.ax` 的作者是 LLM，画布是评审面），却带着完整的检查器/撤销/属性写回/只读集测试，看上去在维护实则不可用；留着比删掉的代价更大：后续读者会以为画板支持节点级手改。`useDesignDocument` 的 `markWritten` 与 `reload` 随之下线（唯一生产消费者是该层的 CAS 回滚）。**保留**：无限画布、页拖动与 Figma 式吸附、`.ax` 两段式整页删除（`write_design_document` 与其 CAS/原子落盘语义不动）、扫描验证、PNG 导出、实现提示词、引用到会话。`DesignCanvas.test.tsx` 相应由 43 例减至 35 例，`.ax` 评审面能力用例一条不少。

### Performance
- **画布原位扫描的前置判定不再触发 2N² 次强制同步布局**：开始扫描前要算出「哪些页不能原位采集、必须走 staging 回退」（装不进视口的巨页 + 与其它页相交的页——原位截图会拍到覆盖其上的内容，像素统计失真）。原实现是两重两两比较，且**比较的循环体里每次迭代都调 `getBoundingClientRect`**，一次调用就是一次强制同步布局，于是「读矩形」被放大成 2N² 次布局刷新；65 页的稿光这一段就足以让「开始扫描」肉眼卡顿。相交判定与「装不装得下」只依赖页的相对位置与尺寸，相机又是 uniform scale + translate，两者都不改变判定结果，故整段改走画布坐标、一次 DOM 都不碰；规则抽成纯函数 `stagingPageIds` 并补用例锁死路由语义（巨页入列、相交的双方都入列、边界相接不算相交、画布坐标 × scale 与屏幕坐标等价）。顺带把 `stagingPages` 的 `!sweepable.includes` 与每轮 `pending` 的 `!visible.includes` Set 化——后者整轮扫掠累计是 O(N²) 的纯浪费。

### Fixed
- **原生截图对永久性失败也重试，白等一整轮超时**：`capture_webViewViewport` 失败后固定等 250ms 无条件重试一次，而单次失败的代价由 Rust 侧的有界等待决定（14s 收结果 + 15s 外层兜底）——矩形非法、平台不支持这类**永久失败**重试只是再烧一轮 15s，用户看到的是导出/扫描卡十几秒后报同一个错。现在按错误文本分类失败性质，只对瞬时类重试；间隔改为带抖动的递增（黄金比例相位，`captureRetryPolicy.ts` 纯函数）——画布扫描一次并行 4 张截图，固定节奏会让它们在同一时刻先后超时、又在同一瞬间重试，把瞬时拥塞放大成持续拥塞。未知文案按瞬时处理，保持既有行为。新增 5 例锁死分类与节奏语义。
- **`npm run check` 的 `test:design-preview` 长期红**：`.ax` 1.5 具名插槽落地后，节点写 `slot` 内容必须在 `components` 侧声明 default 插槽契约（解析期 fail-closed），而 `scripts/design-preview.test.mjs` 的「store 适配器注入独立快照并运行真实 default 插槽」用例仍在写无契约的插槽内容，解析直接拒绝。用例补上 `components.Button.slots.default` 声明。该红在本次改动前已存在（`a318d55` 复现），非本轮引入。
- **`.ax` 组件注册表的 props 契约与真实组件签名漂移无门禁**：`AX_COMPONENT_REGISTRY` 的 props 是手写的。组件改名或改 props 时画布路径会 fail-closed 拒绝（存量稿报错，这个方向安全）；致命的是反方向——契约漂移后 `validateAxProps` 仍以注册表为准，于是**放行实际不合法的稿**（模型照组件源码写了注册表里没有的 prop，被原样塞进 DOM），或**拒绝实际合法的稿**（报错信息还是错的）。两者都是「校验器与被校验对象不同源」的静默失败。现在注册表每条 props/statics 都挂 `satisfies`：presentational 用全量契约（必填 prop 必须出现且标 `required: true`、组件签名上没有的 prop 直接编译失败）、store-bound 用收窄契约（允许整条为空，但写出来的必须是真实 prop 且必填性不得写错）、statics 的 key 必须是真实 prop。门禁寄生在既有的 `npm run typecheck` 上，零运行时成本，不新增脚本与 CI 步骤；`description`（面向模型的中文说明）仍手写不生成。实测三条故障注入均被拦下并给出可定位的诊断：多声明 prop / 必填标成可选 / 漏声明必填 prop。本次实测**未发现存量漂移**——契约数据零改动，属预防性门禁。
- **`.pen/axiom-implementation.ax` 的失实注释**：`emitPageContract.test.ts` 中一条注释称该稿已随提交 `7012c8d` 删除。它是 `npm run audit:design-axiom`（在 `npm run check` 链内）与 `design:verify:axiom` 的唯一稿件输入（`.axiom/design/verification.json` 指向它，20 份视觉基线的文件名由其路径派生）——是活资产不是残片，按注释清理会直接让 `npm run check` 红。注释已订正并写明它为何不可删。

### Documentation
- **设计画板补上领域规范层**：格式契约、评审面与作者面的分工、写通道的并发与信任模型此前只存在于 `docs/`，不在 `.specs/domain/`——与仓库「技术债走受管目录」的约定相悖。新增 [`.specs/domain/design-canvas.md`](.specs/domain/design-canvas.md)：18 条不变量（单一格式、整稿粒度 fail-closed、禁表达能力由键集结构保证而非运行时检查、评审面不得越界成第二条写路径、CAS 而非最后写入者获胜、中间态不得当最终态呈现、无能力不等于通过、空白可检出、组件即恒等层、写回通道的免审批只对用户手势成立、文档不留版本快照等）+ 状态迁移与信任模型边界。
- **订正设计文档与实况的脱节**（七处，全部经代码核对）：`ax-format.md` §7 写死的版本快照「`.ax` 1.4 / design_query 19 / design_import 7 / Skill 24」全部落后于代码，改为指向代码与契约清单这一唯一真值（快照必然滞后并成为错误事实源）；迁移链表停在 v4/v3/17 而实际链已走到现行版本，改为记录演进事实并指向 bump 点。`design-canvas.md` 第四轮声称「`DesignCompareView.tsx` 已落地、工具栏有对比模式」——该文件与 `compareMode` 在代码中均不存在，面板已于 2026-10-05 下线，改为显式标注；§11 第五轮的「直接操控编辑」层在生产路径不可达（`rawJson` 恒为 null，仅测试驱动），同样标注；头部定位行「设计稿以 `.pen` 存放」与下一行「`.ax` 是唯一格式」的自相矛盾、以及 §2–§10 通篇 `.pen` 主语，改为显式的历史叙述读法提示。`README.md` 的 `ax@1.4` 改为指向 `AX_FORMAT_VERSION`。P2 路线图中已被下线面板的三行（自动方案探索 / 对比文件选择 / 版本历史 UI）改为标注实际状态，并指向 `design-verification.md` 已有的状态注。

### Changed
- **激活边界的提示词对账不再只改一半**：`reconcileSessionPromptOnActivation` 此前只替换 live `systemPrompt`，不更新 per-session basePrompt 镜像——而 `prepare_next_turn` 每轮末从镜像重拼提示词，下一次回流就会把刚修掉的漂移带回（档位镜像正是这样掩盖过一次缺陷）。现在「替换 live + 同步镜像」绑定在 `agentStore::reconcileSessionPrompt` 内；三处激活路径（bindSession / cached 激活 / 重启恢复）原先各自拼装同一组提示词参数（两处 14 行重复），合并为 `buildActivationBasePrompt`，使「对账候选与镜像同源」由构造保证而非靠手工保持一致。
- **远程输入不再继承完全访问**：connect 通道全链路对访问模式零感知——`selectSession` 不触碰 Rust held 模式，因此远程消息可驱动一个「用户已设为完全访问且未收口」的会话，让其免审批执行写命令与 bash（无沙箱、可读写工作区外、可读凭据），而远程侧无从察觉。现在远程输入落盘前若目标会话为 `no-approval` 即先降级（工具调用走逐次卡片，仍可远程回 y/n 放行——人工检查点在远程侧重建）；降级失败或目标非激活会话时**拒绝**本次输入。刻意不自动恢复：重新获得完全访问由本地用户显式操作。
- **会话提示词的访问模式段不再串会话**：此前用一个模块级「活动会话模式镜像」给提示词供档位，写入点只有模式切换与 cached 激活——切换会话时镜像不更新，于是把一个会话的完全访问档写进另一个标准会话的提示词，模型遂按「可写工作区外、不再询问」行事（激活边界的对账只替换 live 提示词、不更新 basePrompt 镜像，故错误会在下一个 turn 边界复现）。改为创建时用快照自带的 `accessMode`、刷新时读 store 权威投影，镜像与相关回调整体删除。
- **运行中切模式的提示词不再停在旧档**：`refreshSystemPromptForAccessMode` 原先在 `isRunning` 时于**更新 basePrompt 镜像之前**早退，而 run 结束唯一触发的文档重扫带「索引未变即返回」的相等门——切一次模式会让该会话后续所有 run 都停在旧档。现改为镜像先更新（运行中唯一生效通道：`prepare_next_turn` 每轮末从 `getBasePrompt()` 重拼），并在 `agent_end` 空闲后补一次完整重建。
- **会话工作区绑定注册表化**：`sessionWorkspacePaths` 由裸 `Map`（8 处直接 `.set`/`.get`/`.delete`，三处同步全靠注释维持）改为具名 API（`bind`/`forget`/`pathOf`/`forgetSessionsForWorkspace`/`sessionsForWorkspace`/`bindings`，实现落在 `stores/services/sessionWorkspaceRegistry.ts`）。漏掉的清理点从静默 stale path 变成类型层可见；`revokeWorkspace` 的「取受影响列表 → 停止运行中会话 → 解绑」由单次 `forgetSessionsForWorkspace` 完成（原先遍历中删除），返回的快照同时作为访问模式降级名单来源，消除同一问题读两处状态的分叉。
- **工作区绑定不变量自检**：`bind` 比对运行时绑定与列表投影，分叉时记 `console.error`（诊断而非抛出——调用点在会话激活路径，抛出会中断激活且无法自愈）。分叉意味着 harness 未按会话自己的工作区构造，该会话的写操作会经 Rust `authorized_root_for(None)` 回落到**当前活动工作区**而非其绑定目录。投影来源经 `setProjectedWorkspacePathSource` 在 store 创建**之后**注入（`createRuntimeSession` 在模块求值期即绑定一次，那时 store 尚不可用，直接读会撞 TDZ）。
- **订正撤销工作区的语义描述**：三处注释与 AGENTS.md 曾称撤销后「保留原路径使审批 fail-closed」，与实际不符——`clearWorkspaceForPath` 已清空 DB 的 `session.workspace`，运行时绑定随之解绑，路径**不保留**。该会话在重新绑定工作区前不可运行，挡住它的是**工作区门**而非审批：激活时全局 `authorizedWorkspace` 由会话自己的工作区推导（已为 null）→ Composer `workspaceReady` 为假；后台 `sendToSession` 要求会话工作区非空且在授权集内。
- **`.ax` 1.5 具名插槽契约（P2-a）**：组件声明新增可选 `slots`（插槽名 → 注入 prop，首版仅 children 形态），1.4 稿迁移只改版本号；校验三层 fail-closed——decl 未声明 `default` 契约的 slot 内容解析即拒、注册表核对插槽名与 prop 撞名、宿主渲染期显式错误框。`AxComponentHost` 把插槽内容注入真实 prop（`PausedBanner` 首个内建 children 契约，零副作用三不变式不动），codegen（TSX/Vue）直译 children/`<template #default>` 并移出 unresolved；项目目录 `defaultSlot` 派生为同一契约词汇，`design_query` v20 的 mode=component 详单新增 slots 段（单跳迁移 v19→v20）。
- **compare 同引擎档（P2-b）**：`design_query` `mode=compare` 新增可选 `via='preview'`——设计侧强制走 design:preview 隔离 Chromium（身份握手复用），与实现侧同引擎后判定阈值从 5% 收紧到 0.5%（`COMPARE_PASS_RATIO_SAME_ENGINE`）；预览服务未配置回落跨引擎档并在结果注明 `engine` 档位，运行失败照常透传原因。

- **完全访问执行契约**：Bash 接受 Rust 权威返回的 `Unrestricted` 结果并记录真实执行边界；标准模式收到无沙箱结果时 fail-closed。审批来源贯通工具执行上下文，新增跨 platform 栈集成测试与 Rust 单次副作用断言。
- **设计验收自证**：恢复并升级 Axiom 正式验收稿到 `ax@1.4`，按当前设置导航收敛为 10 个页面和 20 份明暗主题基线；新增快速设计审计并接入 `npm run check`。
- **能力与安全文档收敛**：新增当前能力矩阵，明确 Browser/SSH Rail 为用户主动操作通道，web/browser/SSH/computer 与 SubAgent 当前不进入生产模型工具表；README、领域规范和历史方案状态同步。
- **画布模块按边界拆分**：`DesignCanvas.tsx` 的纯几何与排布记忆抽为 `canvasGeometry.ts`，属性检查器字段抽为 `DesignInspectorFields.tsx`；组件只消费结果，交互状态机留在原地（1973 → 1716 行，行为不变）。
- **入口体积与模块边界**：`design_query` 的模式执行器改为 `execute` 内按需加载（工具元数据只依赖新的轻量 `designQueryLimits.ts`），入口 chunk 实测 −47.9 KB（−3.6%）；`Composer` 的纯规则/派生抽为 `composerModel.ts`，`AgentSession` 的自动重试策略抽为 `autoRetry.ts`。新增 `docs/bundle-budget.md` 记录实测构成与已评估的优化杠杆（Lucide 逐图标动态加载实测不可行，已撤回）。
- **`.ax` 解析器按边界拆分**：锚点几何抽为 `axAnchors.ts`、幂等序列化抽为 `axSerialize.ts`、画布投影抽为 `axProjection.ts`；`axParser.ts` 作为格式公共入口保留原导出面（1813 → 1309 行），余下为入口与校验器。契约审计面同步纳入新模块。
- **运行时会话按状态边界拆分**：`AgentSession` 的运行时更新解析/快照抽为 `sessionRuntimeUpdates.ts`（2144 行）；拆分清单与状态迁移清单见 `docs/module-split-inventory.md`，`tool:*_subagent` 契约审计面同步纳入新模块。

### Fixed

- **权限降级撤回已入队的审批卡片**：`setAccessMode` / `resetSessionAccessMode` / `revokeWorkspace` 此前都不清 `ApprovalCoordinator` 队列（`cancel` 在生产代码中无调用点）。已入队的卡片按降级**前**的权限状态排队，用户点「允许一次」走 interactive 签发路径——撤销工作区后 native 侧仍短暂为 Automatic，会被授予 `Unrestricted` 租约并放行一次工作区外写入。新增 `cancelForSession`（按会话撤回，多会话互不影响），三条降级路径在成功后调用；升级到完全访问不撤回。
- **访问模式对模型可见**：系统提示词全链路无模式概念，模型被告知「写入必须逐次批准」「不得声称未获批准的写入已经完成」——完全访问下写入直接成功，模型反而会把已落盘的写入误判为失败并重试。新增 `# 访问模式` 段（仅完全访问时注入，标准模式提示词逐字节不变），写/执行能力段改为按档分化表述，并显式声明 sudo 与工作区外重定向两档共同生效。模式变更后经 `runtime_dependencies_update` 重建提示词。SYSTEM_PROMPT_VERSION 43→44。
- **写工具文案与实际能力对齐**：`write`/`edit`/`design_import` 的校验错误仍写「必须是 workspace-relative path」，与 `isMutablePath` 接受绝对路径矛盾；`design_import` 的 guideline 写死「工作区内」而 schema 承诺绝对路径；`apply_changes` 的 `path`/`from`/`to` 完全没有 description（模型无从得知该能力）。三处一并修正。
- **完全访问的风险在 UI 留档**：四项后果中「可读本机凭据」此前在 UI 与 i18n 中零提及。`fullAccessDesc` 与侧栏 tooltip 改为与原生警告对话框同口径（关沙箱 / 工作区外读写 / 凭据 / 出网 + 不再确认），菜单加 `max-width` 让长文案按词换行。
- **撤销工作区的降级失败可见**：此前丢弃 `resetSessionAccessMode` 返回值，降级失败静默；名单只取 `state.sessions`（listSessions 故障时会缺项）。改为并上运行时工作区映射、统计失败数并写入 settingsError。
- **完全访问档在写工具上真正生效**：`write`/`edit`/`design_import` 的 Rust 通道此前丢弃审批租约 tier，工作区外绝对路径在完全访问下仍被 `validate_relative_path` 拒绝——schema、领域规范与 AGENTS.md 已承诺该能力，模型照 schema 发绝对路径却必然失败。`MutationScope` 提升为四个写入口共享类型（`workspace_access`），写通道按租约 tier 构造作用域，与 `apply_changes`/`restore_trash` 同源；敏感路径保护在两档下保持一致（凭据、Axiom 数据根及其祖先仍拒）。工具版本 write→v10 / edit→v11 / design_import→v8 并补单跳迁移。
- **访问模式切换失败可见**：Composer 模式菜单的切换失败原先只写入设置面板的 `settingsError`，会话窗口内无任何反馈（菜单照常关闭、徽标不变）。`setAccessMode` 改为返回可直接展示的失败原因，菜单保持打开并就地显示，重新打开时清除。
- **停止会话的权限降级改为原子收口**：停止原本分两段 IPC——先撤销会话代际、再降级访问模式。第二段失败时 held Automatic 原样保留，用户点了停止却仍能签发 `Unrestricted` 租约：权限**降级**动作失败后保留更高权限（fail-open）。新增 `retire_session_authority_command` 把「删除 held 模式 + 前进会话撤销代际」合成单次 Rust 调用（与归档/清空/删除共用同一原子单元 `retire_session_authority`），窗口从结构上消失；DB 投影退为 best-effort，权威判定留在 Rust。
- **撤销工作区连带降级其全部会话**：撤销只清授权根与注册表，会话的 DB `access_mode` 与 held Automatic 原样保留。撤销期间工具调用已被 `authorized_root_for` fail-closed 挡住，真正的洞在**日后重新授权同一路径**——会话绑回时因路径相同而跳过降级检查，完全访问无原生警告地静默恢复。`revokeWorkspace` 现对每个受影响会话走一次完整降级。
- **发布关卡恢复**：`release:native-gate` 三段重新可跑通。原生 E2E 的 schema 版本断言改为在启动恢复冲突解决之后执行——冲突未解决时 `WorkspaceRecoveryGate` 按设计不挂载 App，会话库本就不初始化，原先的断言位置会把设计行为误判为启动链故障；设置导航断言同步为「已归档」（会话与存储已并入该页）。原生 UI E2E 与 Runtime Fault E2E 均实跑通过。

## [0.6.2] - 2026-09-23

### Added

- **SSH 远程执行强化**（#91 系列）：远程命令执行期心跳进度上报；SSH 终端切 pane 保活；列目录 1000 条上限与真 truncated 提示；文件夹上传取消收口（Cancelled 事件 + 续传材料保留）；exec 通道子进程统一独立进程组与绝对路径解析；done 事件双订阅收敛到幂等状态机。
- **设计工具链**：.ax 1.3 新增 shadow 外阴影字段（格式/校验/投影/画布渲染）；shadow 的 .pen 导入迁移与反向导出（往返零损）、codegen 直译；design_query v6 `mode=reconcile` 结构对账、v7 scan 输出细化与 `mode=compare` 像素对拍；画布原位并行扫描（光栅扫掠 + 扫描环外置）。
- **浏览器**：Agent navigate 同幅联动展开右栏浏览器面板；downloads 指引统一引导 `read_download`（迁移表 v7）。
- **电脑控制 v2**：会话门加固与快照/输入修正。
- **模型图片能力**：model catalog 图片输入能力声明与运行时校验（#101）。

### Fixed

- **SSH 运行时面板**：首开即拉取主机列表，加载/错误分支完整化。
- **设计画布扫掠三处缺陷**：视口坐标换算、中断收口、遮罩吞输入；原生截图 rect 前置有限值校验；画布写通道接入写锁与原子落盘硬化。
- **DMG 图标**：bundle.icon 显式声明 icon.icns（防 bundler 行为变化退化到 PNG 派生）。
- **官网安全加固**（#102）：nginx 安全响应头（CSP/nosniff/DENY/HSTS/server_tokens off）双 include 防继承失效；docs 页 TOC 锚点不再覆盖路由 hash；清单就绪后并发 HEAD 探测全部候选下载地址，未同步平台入口自动隐藏（防 404）。


## [0.6.1] - 2026-09-23

### Added

- **设计画布（Design Canvas）**：无限画布重构 + 直接操控编辑；设计助手侧栏与画布页展示优化；页面拖动智能吸附（边缘/中线阈值对齐 + accent 参考线）；侧栏拖宽上限 440→560（#90-#98 系列）。
- **扫描验证面板 + .ax 补全工具链提速**（#98）。

### Fixed

- **图标词表懒加载兜底**：词表外 lucide 图标不再渲染成虚线方块。
- **挂载失败原因可读化**：根级错误边界 + onUncaughtError + fonts 超时提示。
- **原生截图载荷 camelCase 契约修复**：`WebViewCapture` 漏 `rename_all` 导致截图成功却被误判「返回空数据」，补 rename 并加 Rust 契约单测。
- **DMG 卷图标不再露在安装窗口**：卷图标文件补 hidden 标志（字节变化后按凭据重签 + 重公证）。


## [0.6.0] - 2026-09-22

### Added

- **Windows 版本**（x64 NSIS 安装包）：编译打通——进程平台原语、运行时根因修复、NSIS 打包配置与发布链平台参数化（Windows 主机门禁/审计/产物）；安装包补打 WebView2Loader.dll（缺它安装后无法启动）。未做 Authenticode 签名：首次运行 SmartScreen 提示「更多信息 → 仍要运行」。
- **Linux 版本**（AppImage + deb，x64）：Phase 0 编译打通与平台安全限制、Phase 1 bubblewrap 沙箱后端（seatbelt 的 Linux 替代）与不支持能力页面提示、SSH 首连审批与浏览器引擎 allowlist 跨平台；发布链 Phase 2——rolling 宿主直发与 debian:12 容器（glibc 2.36 兼容）双通道，产物 glibc/libstdc++ 基线实测写入发布说明，AppImage 支持应用内自更新。
- **三平台编译发布流水线**（公开分发仓 axiom-agent 的 GitHub Actions）：tag 触发三平台矩阵（macOS 双架构交叉构建 + Linux 容器基线 + Windows NSIS）→ 汇总生成 SBOM / changelog.json / 多平台 latest.json / SHA256SUMS → GitHub Release；`workflow_dispatch` 手动触发只验证构建不发布；`task release:sync-public -- --tag vX` 一键导出同步并打 tag。私库本地链（release:local / release:local:linux）保留为官网物料生产通道与备份发布路径。
- **Agent 运行时**：中断标记入史、post-turn 空闲压缩、主 Agent token 软预算生效。
- **Composer @ 提及分组候选与可移除引用 chip**。
- 会话输入窗口默认推理强度从「关闭」改为「高」。

### Changed

- **bash 出网取消二次原生确认**：统一为单层卡片审批，网络声明语义不变。
- **seatbelt 写边界硬化**（macOS）：封堵借 rename 逃逸读取 deny 路径的通道。

### Fixed

- **@ 提及弹窗视口钳高**：修复弹层顶部被窗口裁剪。
- **编辑已发送消息**：重发后立即清空输入框。
- **手动压缩加固**：切会话不再串写全局态、弹层不再清空已输入指令。
- **install-local-app 平台守卫的运算符优先级 bug**。


## [0.5.9] - 2026-09-15

### Added

- **设置页-技能 / 子智能体支持内置提示词 i18n 查看与编辑保存**：内置技能正文与四个子智能体 system prompt 模板化（zh-CN/en 双语言变体；zh-CN 基线逐字节等于历史输出，槽位归一比对验证；en 审查模板配 `Verdict: pass/fail` 锚点，`parseReviewerVerdict` 扩展双语解析）。
- **`promptLocalizationHost` 宿主接缝**：语言与用户覆写在执行期解析（agentStore 装配，对 mock/SSR 防御回落）；消费口接入 `load_skill` 内置回退、`<available_skills>` 描述、SubAgentRuntime 子会话 prompt、Composer 候选。
- **`config/builtinPromptOverrides` 叶子模块**：持久化 per-language 覆写。

### Removed

- **「查看日志」死按钮清理**：运行轨迹面板下线后遗留入口随之移除。


## [0.5.8] - 2026-09-15

### Changed

- **连接面板改版**（对齐设计稿 B9OLF/llrFR）：形态从侧边栏贴边抽屉改为全屏遮罩 + 居中 620px 模态（徽章头部/副标题/Esc 关闭）。平台卡片按设计稿重排：品牌色块（飞/钉/微）+ 状态 chip（6px 圆角）单行 Head Row，连接改描边钮、清除凭证改 danger 方块钮、扫码登录 accent 主钮与提示语横排。
- **连接配置面收敛为仅微信个人号**：按设计稿范围移除飞书/钉钉配置卡与配对码区，store 侧删除 `pairing`/`newPairingCode`/`savePlatformConfig` 死投影，i18n 同步清理并改写绑定空态文案；平台标签保留供历史绑定与回发失败提示使用。
- **失败横幅对齐 llrFR**：danger-soft 底 + CircleAlert 图标 + 可关闭，回发失败条同构。


## [0.5.7] - 2026-09-15

### Added

- **@ 提及自动展示工作区文件/目录**：Composer 输入 `@` 触发防抖检索 + 大小写无关段名匹配，按设计稿 NdCPW 渲染候选面板（授权动作行置底、候选行规格、图标与字距对齐）；`find` 命令 async 化避免阻塞输入。
- **Composer 消息队列按设计稿重构**：新增暂停通知、拖拽排序、立即发送 chip、恢复草稿卡。
- **浏览器工具 v6**：`dblclick`（clickCount=2 双段注入）、`set_viewport`（Emulation.setDeviceMetricsOverride 响应式验证）、`downloads` / `read_download`（下载产物观测与受控文本读回：spawn 前经 profile 预置 `download.default_directory=~/.axiom/browser/downloads` + `prompt_for_download=false`，下载自动落盘无保存框；`readDownload` 钉死在数据根内 canonical 化，仅 UTF-8 文本 200 KiB 截断）。
- **队列武装目标即时反馈**：手动放行（`sendQueuedNow`）时武装目标条目的视觉标识，让用户立即看到哪一条已被选中。

### Changed

- **流截断错误改判 network 可重试**：三个 transport（OpenAI-compatible 缺 `[DONE]`/finish_reason、Anthropic 缺 message_stop、Responses 缺终态事件）的流截断守卫从 unknown 不可重试改判为 network 可重试，截断（网关掐断、端点不合规）属传输层瞬时故障，自动重试在 isSafeAutoRetryFailure 安全门槛内接管。
- **provider transportVersion v6→v10**（13 个 provider）+ opencode-go v1→v2；历史 v7/v8/v9 已烧空跳过；迁移表按单跳规则整体直连 v10，当前发布存量（v6）与历史窗口（v7/8/9）会话均可恢复。

### Fixed

- **消息队列机制优化**（v0.5.6 后修）：idle 放行防丢失、武装标记清理、⌥ 方向键重排、缓存激活设置对齐。
- **持久化队列消费落库比对剥除 codecVersion 信封**：修复「消费事实不匹配」误判。
- **排队机制评估项落地**（#86）：发送入口语义、结算分叉、精度兜底、后台放行。


## [0.5.6] - 2026-09-15

### Added

- **队列手动放行与自动出队开关**（#85）：参考 ZCode 会话消息队列的 `sendQueuedNow` / `setAutoDrain` 两个控制轴，补齐运行中队列缺失的「逐条放行」与「暂停自动投递」语义。
  - 「立即发送」按钮把目标队列项提升到 steering 队首并武装单次立即注入（`immediateDispatchId`），下一个 turn 边界出队即消费；`MessageQueue.drainOne()` 保证手动放行只出一条——`all` 模式批量语义仍归自动出队，避免「立即发送这一条」连带整批塞进当前上下文。
  - `autoDrain` 开关（`queueSettings.autoDrain`，默认 true）：关闭时 `drainQueue` 对 steering / follow-up 直接返回空（覆盖 turn 边界与 run 起始注入两条路径），`recoverActiveQueuedMessages` 同时提前返回——暂停的队列跨 run 存活而不被结算回收为恢复草稿。`setAutoDrain` / `reset` 清除悬挂的武装标记，避免切换后错投旧目标。
  - Composer 队列面板增「立即发送」按钮与运行中可切的自动发送开关（含暂停提示），设置页「运行中消息队列」提供同一开关的持久化版本。


## [0.5.5] - 2026-09-15

### Added

- **会话消息队列运行时升级**（#84）：参考 ZCode 把待发送队列从只读计数升级为可操作队列——原位编辑、重排、提升优先级、删除。队列项重写按「先 append 新 entry 再 discard 旧 entry」落盘，discard 失败补偿丢弃新 entry，保证内存状态不领先于 durable 状态（journal 是 append-only 状态机，不支持 payload 原地更新）。后台会话排队投递同步接入。

### Fixed

- **OpenCode Go 推理请求会话头修复**：上游（2026-09-05 起）要求发往 opencode.ai 的请求必须带 `x-opencode-session`（缺失即 400「Request is missing x-opencode-session and cannot be routed efficiently」）。修复两处漏点——测试连接（探针）路径始终注入该头，空白 sessionId 不再误判为「无会话身份」而跳过注入。

### Changed

- **steering 引导后的后续轮只面向 steering 响应**：补行为断言——被 steering 引导后的后续轮必须把 steering 作为最后一个用户消息进入模型上下文，且不再有新的工具调用；避免「发的补充被当成新问题从头做一遍」。


## [0.5.4] - 2026-09-15

### Changed

- **官网头部精简与 Hero 截图更新**：移除页头下载 CTA 按钮与冗余样式，Hero 截图换为新版桌面图，页脚底部间距 28px→32px——同步 Pencil 设计稿。
- **页脚产品链接指向各产品官网**，「下载安装」锚回首页 Hero。
- **CI 构建产物启用 updater 工件与官网更新端点**：`tauri.ci.conf.json` 开启 `createUpdaterArtifacts`，updater 端点设为 `https://axiom.amuluze.com/updates/latest.json` 并写入 minisign 公钥（与 `tauri.release.conf.json` 同源）。


## [0.5.3] - 2026-09-15

### Added

- **推理强度迁入会话输入框**：原设置页 Reasoning Runtime 卡片随提示词系统重构迁出，常用调节就地可达。

### Changed

- **会话底栏预算入口收敛为单一用量环**：会话底栏去掉可见百分比与上下文水位分区，入口只保留缓存命中率环与访问模式（红字语义移除），符合 idle 监控的连续可视化需要。

### Fixed

- **docker 在沙箱网络档内无法解析 context**（#80）：Seatbelt 拒绝 `~/.docker/contexts/**` 读取，凭据 deny 覆盖整个 `.docker` 而放行只补了 config.json/cli-plugins。改整体放行 `~/.docker` 读写（凭据 deny 不变），引擎 socket 放行不再要求 socket 实际存在。
- **落库失败不再毒化会话边界并遗失队列消息**（#73）：`message_end` 持久化屏障失败后内存边界与持久化边界永久失配且队列消息既未落库也未回收。`runAgentLoop` 改为逐消息登记 `message_end` 屏障结果，转发失败即回滚；`appendMessage` 的 user/custom 路径同步修正。
- **Provider v4 strict 解码越界用例回归**（#78）：放宽上限到 512000 后硬编码字面量 99_999 已合法，导致 strict 解码用例 panic。改为以常量 `MAX_OUTPUT_MAX + 1` 表达，下一次调界时由 `contracts/providers.json` 自动驱动。
- **用量查询鉴权头断言改为大小写不敏感**（#79）。


## [0.5.2] - 2026-09-15

### Fixed

- **编排失败空 assistant 不再进入模型上下文**：run 失败补偿构造的编排失败 assistant（content 空、无 tool_calls）此前被投影放行，OpenAI 兼容端以 400（content or tool_calls must be set）拒绝整条请求；现标记 excludeFromModelContext 与 Provider 失败终态同语义，UI 渲染与重试不受影响。
- **用户消息入列前字节预算**：大段粘贴文本/多图 base64 的超限载荷此前在持久化屏障才失败，产生「run 中断 + 半持久化」中间态；现于 run 启动前 fail-fast（1.5 MiB，与工具结果预算同值），超限输入直接拒绝、会话零写入。


## [0.5.1] - 2026-09-15

### Fixed

- **修复带图工具结果撑爆持久化上限导致会话卡死**：browser/computer 截图的 base64 图片块不受文本内联上限约束，单条消息超过持久化 2 MiB 上限后 message_end 屏障失败、run 中断，而 assistant(tool_calls) 已先行落库——历史从此缺少配对的 tool 消息，后续请求被 Provider 以 400 拒绝直至重启。现对整条工具结果消息加 1.5 MiB 字节预算：超限从尾部丢弃图片块并追加省略说明。
- **投影级 tool_calls 配对自愈**：为缺失 tool 结果的 tool_calls 注入投影级错误占位（不落库），插入位置紧随最后一个 tool 结果；存量损坏的会话在下一次投影重建即自愈，无需重启。
- **反馈凭据改构建期注入**：端点与 HMAC 密钥不再写死在源码（源码镜像公开导出即泄露），改经本地凭据文件构建期注入，未配置的构建提交反馈时明确报「未随此构建配置」。


## [0.5.0] - 2026-09-14

### Fixed

- **修复空闲 mutation 回执的 ownership 误判**：Rust 回执的 runId/turn 为空时序列化成 `null`，与 TS 契约的 `undefined` 语义做严格比较即不等——每次成功的空闲会话 mutation（如 reasoning 级别更新）都被误判为 ownership 不一致；Rust 侧 wire 上缺省空值（+形态测试锁定），TS 侧接收归一双保险。


## [0.4.9] - 2026-09-14

### Added

- **浏览器工具大幅扩展**（对齐 zcode / ChatGPT 浏览器控制形态）：新增 hover（悬停触发菜单/tooltip）、wait（AX 树文本轮询或固定时长，SPA 节奏原语）、find（服务端快照关键词检索，省模型上下文预算）、元素区域截图（ref 定位边界盒裁剪）、select_tab（多 tab 切换）、select_option（原生下拉显式选择 + 回读自校验）、upload_file（上传宿主文件给页面，严格限定已授权工作区内路径）；全部走 JS-free 通道（Accessibility/DOM/Input 域），安全模型不变；工具契约 v2→v4 单跳迁移，旧会话恢复不受影响。
- **会话截图灯箱**：点击会话内截图可查看原图，编辑消息时保留原图片块。
- **官网新增开源与安全板块**，页脚链接组重构，文档页 TOC 锚点路由修复。

### Changed

- **多模态模型目录补录**：补齐主流多模态模型清单并放宽目录外模型的图片能力兜底（未知模型不再被粘贴防线误拒，由运行时兜底）。
- **设置页视觉统一**：单行控件统一显式高度 34px，API Key 输入框高度与样式对齐其它输入框。

### Fixed

- **修复空闲 Runtime mutation 挂起永久卡死后续设置**：挂起的 mutation 不再阻塞后续设置变更。


## [0.4.8] - 2026-09-14

### Fixed

- **修复图片发送失败引发崩溃级联**：请求构造期失败（模型不支持图片、上下文 Hook 校验、prepare/auth 回调失败）此前在流层按模型流错误落库，触发持久化层「缺少 Provider response ledger」拒绝与「Turn Save Point 边界不一致」级联补偿失败（deepseek-flash / MiniMax-M3 粘贴截图即触发）；现原样上抛走编排层失败路径，错误原因完整保留落库。
- **修复会话窗口不显示已发送截图**：用户消息的 image 内容块此前被硬编码纯文本渲染吞掉，改走 RichMessageContent 图像渲染。
- **Composer 粘贴防线**：按模型目录在粘贴时直接拒绝非视觉模型并提示「当前模型不支持图片输入」，避免可预知的运行失败（目录未知时放行由运行时兜底）。


## [0.4.7] - 2026-09-14

### Added

- **会话输入支持粘贴截图并发送**：Composer 拦截剪贴板图像（纯文本粘贴不受影响），压缩后以附件缩略图 chips 展示、随消息以 image 内容块发送；空文本 + 纯图可直接发送，运行中带图消息走引导/跟进队列。客户端压缩对齐模型请求体硬上限（原图 ≤384KB 保字节不动，其余长边 1568px JPEG q0.85、仍超限再降 1280px q0.7、拒不达标），单条最多 4 张。

### Fixed

- **反馈弹窗成功态「完成」按钮无反应**：成功态按钮由 type=submit 改为 type=button + 点击关闭，不再被表单 submit 处理器吞掉。


## [0.4.6] - 2026-09-13

### Added

- **需求 / 问题反馈弹窗**：帮助菜单「需求 / 问题」按入口预选类型打开弹窗，类型双卡可反选 + 标题/描述（N/2000 计数）/联系方式逐项校验；提交经 Rust 侧 Pusher Feed hook 直达反馈服务（HMAC-SHA256 签名、密钥编译期内置、WebView 只传表单四项，同进程重试命中服务端幂等去重）；成功回执带单号可「再提一条」，失败 danger 横幅透出原因并保留表单重试。
- **macOS Intel（x86_64）版本**：发布链升级双架构，Release 资产与官网同时提供 Apple Silicon（aarch64）与 Intel（x86_64）两份 DMG 与更新包；`latest.json` 含双平台键，Intel Mac 同样支持应用内自更新；官网新增「下载 Intel 版」入口。

### Changed

- **SQLite 密钥库成为唯一权威存储**：移除 macOS 钥匙串 legacy 迁移通道与设置页「迁移旧版钥匙串密钥」入口（pre-v15 遗留条目不再迁移，受影响用户重新输入 API Key 即可）；Rust 侧删去 security-framework 等钥匙串依赖。


## [0.4.5] - 2026-09-13

### Fixed

- **修复终端连续输出被视口裁切遮挡**：终端承载容器补 height:100%，长时间连续输出不再被视口裁切。
- **修复 bump 脚本 README 版本说明替换的捕获组错位**：替换回调参数与正则捕获组一一对应，闭合反引号不再丢失（此前每次 bump 都会损坏版本说明行）。


## [0.4.4] - 2026-09-12

### Changed

- **Reasoning 设置区块补齐生效性提示**：Demo 提供方下说明保存不可用的原因；当前模型未声明支持推理时，提示保存的强度不会进入请求（按 model catalog 解析，未覆盖的 modelId 按支持处理避免误报）。
- **Provider 观察回调标注为扩展点**：AgentSession/AgentHarness 的 onModelRequest/onModelResponse 明确为扩展用途，并补齐相关文档说明。

### Fixed

- **README 版本徽章 alt 文本纳入 bump 同步集合**：与徽章 URL 一并更新，消除徽章文案与实际版本的漂移。

## [0.4.3] - 2026-09-12

### Changed

- **下线设置页「Provider 运行时」诊断区块**：provider 请求/响应快照采集钩子与展示面板一并移除，SubAgent 运行时观测入参精简，运行时语义版本契约同步更新。
- **Thinking 预算上限统一**：设置页输入上限与保存收敛共用同一上限函数，消除 UI 上限与实际保存值的漂移。

### Fixed

- **agentStore 三个慢用例放宽限时**：coverage 全量并发下初始化/结构锁用例超 5s 边缘限时（基线实测 3.4-4.5s，既有边缘与功能改动无关），放宽到 15s。
- **bump 脚本纳入 README 徽章/版本说明同步**：与 release-gate parity 校验同一集合，并修复替换丢失闭合反引号的问题。


## [0.4.2] - 2026-09-12

### Fixed

- **修复发布关卡在无人值守环境下的间歇性失败**：自动化等待改为 zustand 同步订阅（后台/遮挡窗口的 webview 会强力节流定时器，轮询式等待会超时饿死）；Runtime Fault 全部 14 个故障注入场景补齐工作区登记/绑定与工具名对齐（`apply_changes` / `restore_trash`），审批后弹出的原生确认对话框由外部 AX 驱动自动点击。

## [0.4.1] - 2026-09-12

### Fixed

- **修复生产模式首启初始化失败**：macOS Keychain 元数据存在性检查把「条目不存在」误作致命错误上抛，导致全新环境（含首次安装，无任何钥匙串条目）卡在设置页、初始化无法完成。
- **远程操控连接面板**：动作失败不再静默、失败原因可见；修复连接配置初始化 fail-open。
- **修复发布资产汇集的 SBOM 残留**：sbom 任务不再清理输出目录，旧版本的 SBOM 文件会被通配符一并打进新版本的发布物与校验清单。
- **修复本地签名发布链**：build:dmg 的条件配置生成与凭据注入分处独立 shell，updater 自动检测失效导致签名更新工件静默缺失或陈旧；bundler 的 staple 步骤可能静默跳过，现于构建末尾显式补打并验收。

### Security

- **轮换应用内自更新签名密钥**：旧私钥为空密码、不满足发布门禁要求，已更换为带强密码的新密钥对并更新内置公钥。
## [0.4.0] - 2026-09-11

### Added

- **用户消息支持编辑并从该消息分支重发**：hover 用户消息出现编辑入口——修改后从该消息之前创建分支并把编辑内容作为新分支首条消息发出，原会话历史保留为独立会话（与「从此分支」「重试回答」同一套不可变历史模型）；首条消息前无编辑边界时禁用并说明原因；编辑失败保留修改文本不丢失。
- **消息操作行图标化**：用户消息（复制/编辑）与 Agent 文本块（复制/从此分支/总结后分支/重试）hover 显示统一图标行，取代原文字按钮与浮出式复制按钮；操作行占位不位移、可键盘聚焦。

### Changed

- **亮色主题对比度全面达标（无障碍）**：状态文字对比度从 2.19:1 提到 4.04:1 起，压深次级文字/diff 红/警告色亮色取值，新增 accent-text/warn-text 前景令牌并令牌化全部硬编码前景色。
- **侧栏会话行移除相对时间角标**（按产品决定，与设计稿有意不一致）。

### Fixed

- **修复应用内主题与设计稿偏差**：工具调用卡完成态图标（原误用失败态图形）、终端面板头部图标布局与字重。


## [0.3.9] - 2026-09-11

### Added

- **会话消息一键复制**：hover 消息出现复制按钮（用户气泡与 assistant 文本均支持），复制纯文本内容（不含思考与工具调用），反馈 2 秒自动复位。
- **会话输入框 ↑/↓ 回溯输入历史**：终端 shell 风格的全局输入历史（跨会话共享、本机持久化、上限 100 条），↑ 在光标位于首行时回溯、↓ 前进并可恢复原草稿；输入法组合态与快捷键不误触。

### Changed



## [0.3.8] - 2026-09-10

### Changed

- **内置终端改为按工作区常驻**：每个已授权工作区一个独立终端——关闭面板/切换会话/切到设置页或 SSH 视图都不再结束 shell，后台工作区的终端继续运行并累积输出；切换工作区即换呈现（已有终端恢复原输出不重启，没有则惰性启动）；终端启动显式绑定所在工作区（原用「当前激活工作区」隐式解析，与会话切换竞争可能错绑，撤销授权时漏杀或误杀）；撤销授权时前后端双路回收该工作区终端。
- **应用内主题同步原生窗口外观**：修复暗色主题下原生弹层（右键菜单等）仍为浅色的错位。

### Fixed

- **清除英文界面设置面的中文泄漏**：i18n 迁移遗漏的文案全部入语言包。
- **修复终端焦点上报失效导致不可输入的隐患**：焦点监听原注册在 `term.open()` 之前被可选链静默吞掉，改到首次打开之后注册（stdin 手势配额依赖焦点上报）。


## [0.3.7] - 2026-09-07

### Added

- **界面多语言框架（中文 / English）**：新增 i18n 层（语言包分域 + 偏好持久化），全量界面文案迁入语言包——设置各分区、会话视图、Composer、侧边栏、SSH、浏览器/电脑控制面板与终端，设置页可切换界面语言。
- **Provider 官网地址字段**：模型配置新增可选「官网地址」（纯展示），Provider Profile schema 升级 v4——旧版文档自动迁移不 fail-closed（v3 仅重写持久化、v2 保留密钥前缀迁移）。

### Changed

- **设计令牌体系重建（对比度达标）**：主题色提亮至 WCAG AA（正文文字对比度 4.05→6.4、按钮底字 4.65→7.6）、背景重建六级阶梯、diff 红提亮、次级文字亮度差拉开；间距/圆角/字号全量令牌化（圆角统一六档，7→8、14→16 就近吸附）；暗色调色板全面对齐设计稿并新增令牌审计脚本防漂移；设置页各分区按设计稿补齐与重排；SSH 界面 54 处硬编码颜色接入令牌。

### Fixed

- **修复界面迁移遗留的两处无障碍问题**：终端高度把手与连接面板错误关闭按钮的 aria 标签误用/缺失。


## [0.3.6] - 2026-09-07

### Added

- **OrcaRouter 内置 Provider**：接入 OrcaRouter 聚合网关（openai-compatible 格式），默认模型 `orcarouter/auto` 自动路由，附 5 个代表性模型快照；模型 ID 支持带供应商前缀（`openai/gpt-4o-mini` 等）。
- **侧栏「设计」入口**：应用内直接查看设计稿页面，含空状态引导。

### Fixed

- **会话持久化读后写事务全部改 BEGIN IMMEDIATE**：run/turn 生命周期、分支/检查点/消息/批量变更、会话删除等 13 处「SELECT 后写」事务原为 DEFERRED——WAL 连接池并发写者下读快照升级写锁会得 BUSY_SNAPSHOT 且 busy_timeout 不重试（多会话并行写会话时的随机失败源），按 journal 既有形态统一转换，幂等重放路径同步简化。
- **ssh_hosts 空主机提示变更补版本契约**：上次改提示文案属模型可见内容变更但未 bump 工具版本、无迁移行——补 v2 版本号与单跳迁移，旧会话恢复有版本信号。
- **能力门控工具纳入语义 digest 审计**：browser/computer/ssh/ssh_hosts 四工具原不在 runtimeSemanticVersions 审计注册表（capability 缺失），源码漂移无法被发现——补齐注册与契约组件。

### Security


## [0.3.5] - 2026-09-06

### Changed

- **SFTP 上传文件夹改为整包语义**：远端先出现同名文件夹，内容连同目录结构整体落入其内（原实现把所选文件夹的内容散落在目标目录顶层）；补齐文件夹路径此前绕过的单文件 2 GiB 上限守卫（超限在上传开始前整体拒绝）；上传完成自动刷新当前目录列表。
- **上传中断的续传打回原位**：续传材料补全完整远端目标——原裸文件名会把传到 `~` 以外目录的文件与文件夹内文件的续传统统打到 `~` 根（文件夹上传续传探测的是目录本身，必然失败）。

### Fixed

- **SFTP 列目录失败可见化**：失败显示错误行 + 重试入口——原失败完全静默且列表按主机缓存（不按路径），残留上一个目录的内容，路径标签与列表错位表现为「点击没反应」；列表缓存现带路径归属标签，跨路径的陈旧内容不再渲染。
- **SFTP 返回上级目录支持到根目录**：导航链改为 `~/子目录` → `~` → `/`——在 `~` 下可上到文件系统根，仅在 `/` 顶层禁用按钮。
- **修复上传扁平文件夹（仅文件、无子目录）必失败**：远端根目录没有 mkdir 会创建，首个文件写入因父目录不存在而失败——根文件夹现显式入列 mkdir 队首。


## [0.3.4] - 2026-09-06

### Added

- **长开客户端按小时周期静默检查更新**：启动 8 秒首查只覆盖一次、长开客户端永远收不到新版本提示——新增每 1 小时周期静默复查，发现新版本经侧栏更新徽标即时提示（发布感知时长从「需重启应用」变为「最长约 1 小时」）；周期复查不覆盖「下载完成待重启」提示，跨版本旧更新句柄自动回收防长会话泄漏。
- **SFTP 面板支持拖拽调整高度**：顶部把手拖拽/双击重置/键盘步进（对齐终端面板把手交互），高度偏好跨面板开关与重启持久化。

### Fixed

- **修复 SSH 列目录/建目录的波浪号路径**：`~` 目标被整段单引号包裹后不再展开（单引号内 shell 不展开波浪号），列 `~` 报「can't cd to ~」、建目录会在 home 下创建字面量 `~` 目录——路径前缀保持波浪号展开、余段照旧整段转义。
- **SSH 页面 Header 高度对齐设置页**：窗口栏改用统一标题栏高度 token（40px），清理无引用死样式。


## [0.3.3] - 2026-09-06

### Changed

- **文件读取安全模型重构（read 工具 v6）**：绝对路径任意位置免审批直读（对齐 Codex 全盘读语义，不再弹原生授权对话框打断工作流），安全边界由与 bash 沙箱同一集合的敏感路径拒绝兜底——凭据载体（`~/.ssh`/`~/.aws`/`~/.gnupg` 等）、通讯隐私目录与 Axiom 自身数据根运行时强制拒绝，每次读取先规范化路径再判定（symlink 置换同样被拒），授权工作区内豁免；原「文件读授权」机制降级为引用列表（Composer @ 提及候选与提示词展示，仅原生选择器手势可写入持久注册表）。工具契约 read v5→v6 单跳迁移，系统提示词授权段同步改写。

### Fixed

- **修复 SSH 列目录在 zsh/fish 远端失败**：列目录脚本原依赖 bash 特有行为，zsh（macOS 远端默认）无隐藏文件时直接报错退出、fish 语法不兼容——整段脚本改经 `sh -c` 强制 POSIX shell 执行，与远端登录 shell 解耦；stat 失败回退 BSD `stat -f`（macOS 远端权限/大小/时间不再为空），失败原因不再被吞错掩盖。


## [0.3.2] - 2026-09-06

### Added

- **SSH 独立工作台（全窗口视图）**：侧栏新增「SSH」入口，SSH 从运行时面板迁出为独立全窗口视图——左侧主机管理、右侧终端分栏；SFTP 文件浏览器从终端底部弹出（远程目录列表/进入/返回、创建文件夹、上传文件/文件夹递归上传）；每主机独立终端实例，切换主机保留各自历史与光标；主机支持私钥路径连接（修复 `~/.ssh/config` 别名私钥认证失效）。
- **Agent 远程执行（`ssh` 工具，`ssh:remote` capability）**：模型可读取 `~/.ssh/config` 主机清单、连接远程服务器执行命令（ControlMaster 连接复用、超时与输出预算、凭据脱敏）；密钥/密码全程留在 Rust 进程内不进入模型上下文；主机门禁 fail-closed（只接受 config 别名或注册表主机，任意 IP/URL 拒绝）；首连原生三选一审批（仅此一次/本会话允许/拒绝），授权随会话删除回收。
- **密钥迁移收口与一键完成**：钥匙串存在性检查不再触发授权弹窗（切换模型/状态展示绝不再弹）；设置 →「会话与存储」新增「迁移旧版钥匙串密钥」按钮——枚举全部旧条目逐个回填数据库，回填成功即删除钥匙串旧条目，迁移即移动。
- **界面字号与等宽字体设置**：设置 → 界面新增「界面字号」（12–16px）与「等宽字体」选择，本地/SSH 终端字号随偏好热更新联动；全部样式字号 rem 基准化，补显式中文回退字体栈。

### Changed

- **终端性能优化**：终端事件载荷 base64 化（大输出场景 IPC 开销降约 3 倍）；stdin 写入改专用写线程——断链/对端停读时杀止与关闭链路不再被在途写卡死，本地终端命令路径不再存在可阻塞点，并发键入字节顺序严格有序。

### Fixed

- **修复 SSH 连接导致应用崩溃**：PTY 派生把相对程序名与 HOME/cwd 拼接且误判目录为可执行，叠加 fork 后错误上报管道被关闭触发子进程 abort——现按 PATH 逐项做文件性校验解析绝对路径，兜底 `/usr/bin/ssh`。
- **修复 SSH 套件六处缺陷**：上传与掉线重连实际不可用的状态机断链（连接状态无人置位、done 事件未驱动完整状态机）；切主机中文输出乱码（跨数据块 UTF-8 解码器未共享）；删除主机后 ssh 进程残留；username 携带 `-o` 选项可注入连接参数（拒绝前导 `-` + destination 前置 `--` 双保险）等。
- **SSH 窗口栏让位交通灯**：返回按钮与标题改用 macOS 红绿灯安全区，不再被遮挡。


## [0.3.1] - 2026-09-04

### Added

- **SSH 远程开发套件**：右侧运行时面板新增「SSH 主机」「SSH 终端」——主机管理（注册表持久化 `~/.axiom/ssh/hosts.json`、内联表单增删改）、远程终端（`ssh -tt` 会话、ControlMaster 连接复用、秒级断线感知、意外掉线一键重连）、文件上传（本地文件经原生选择器选取、复用 SSH 主连接流式写入远端、1 MiB 粒度进度、2 GiB 上限、断点续传——以远端实际字节为准续传追加、支持取消）、密码托管（密码存本地数据库密钥表 Rust 专用命名空间，WebView 只见引用；连接时经临时助手注入，助手脚本随会话结束自动清除，写失败回退交互输入）。安全惯例对齐既有模型：连接目标一律取自注册表、stdin 与本地终端共用原生手势门、单一 `ssh_command` 分发契约。
- **会话链接一键在右栏内嵌浏览器打开**：消息内 http(s) 链接 hover 出现「在面板打开」按钮，展开右栏切到浏览器面板打开链接；浏览器面板新增「页面文本」抽屉（读取当前页 accessibility 正文、支持复制/手动刷新/自动重读，与 console 抽屉互斥）。

### Changed

- **实心按钮文本统一反色 token**：新增 `--text-inverse` 主题变量（深浅色各取背景反色），浅色主题下主按钮文本由近黑改近白、对比度更合理；审批卡片/收件箱、暂停横幅、连接徽标/面板、设置主按钮六处硬编码同步替换；Top Right Bar 提为复用组件。
- **官网密钥文档对齐 v0.3.0 存储迁移**：「密钥不落地」页更名「密钥安全」，全部 Keychain 表述改为本地密钥表并补充自动迁移说明。

### Fixed

- **更新卡片 notes 防御性归一化**：剥离安装说明附录、丢弃空分节、修复旧版单行清单的结构解析；更新清单生成端同步剥离附录——更新弹窗不再出现与更新无关的 quarantine 安装说明。
- **密钥迁移回填每密钥每次启动至多尝试一次**：统计页批量查询不再对已拒绝的钥匙串读取反复弹授权框（未找到或拒绝均记账），拒绝提示改为可操作的中文指引。


## [0.3.0] - 2026-09-03

### Added

- **帮助入口改为下拉菜单**：窗口右上角帮助按钮改为「圆圈 + ?」下拉菜单，文档项直达官网文档页（系统浏览器打开），需求/问题入口置灰预留待后续接入；关闭交互与 Composer 下拉同一契约（外点关闭、Escape、选中后关闭）。
- **工作区状态点语义化**：授权态恒亮绿点移除（不携带信息），改为该工作目录下存在运行中会话时亮起高亮光晕点，与会话级运行点同一视觉语言；未授权工作区在侧栏整组隐藏。

### Changed

- **密钥存储迁移：macOS Keychain → SQLite secrets 表**（schema v15）：Provider/connect 密钥迁入 axiom.db secrets 表，SecretState 改为专用 worker 线程单连接串行；读路径 DB 未命中时只读回填旧 Keychain 条目（不回写不删除，显式删除时才清理），平滑过渡无感迁移；axiom.db 文件权限收紧 0600。
- **数据备份与诊断导出功能下线**：删除恢复点备份、诊断报告导出与对应审计脚本；设置导航重组——「备份&诊断」组解散，「统计」「会话与存储」并入新「版本与统计」组。
- **运行轨迹面板下线**：移除运行时间线面板与对应运行时状态，右栏聚焦浏览器与电脑控制；窗口操作图标（帮助/终端/面板开关）常驻视图右上角。
- **lint 门禁收紧**：Biome 8 条规则升级为 error 并清零存量违反；收敛 stores 层 Tauri 依赖、显式化持久化边界；runtime_manifest 校验层补对抗单测。

### Fixed

- **设置「关于 & 更新」新版本 changelog 改 Markdown 渲染**：更新说明经 Markdown 渲染（限高滚动卡片、展示发布日期、底部跳转官网完整更新记录）；发布脚本同步改进——更新清单 notes 不再折叠成单行（保留标题/列表结构、只折叠行内空白），上限 300→4000 字符且截断落在行边界；旧版已发布的单行清单同样正常解析。
- **Composer 上弹菜单在欢迎页被窗口顶部裁剪**：原静态限高隐含「菜单贴近视口底部」假设，欢迎页居中布局下弹层顶缘越界——改为打开菜单时实测触发器顶缘到窗口顶缘的真实可用空间钳高，列表内部滚动，打开期间跟随窗口 resize/scroll 重算；模型/最近打开/访问模式/预算四个上弹弹层统一接入。

### Security


## [0.2.8] - 2026-09-02

### Added

- **多工作区真并行（写锁分片与撤销作用域收窄）**：全局 mutations 互斥锁拆为三把——`registry_mutations`（注册表读-改-写短锁）、per-workspace 写锁（同工作区写互斥、不同工作区写并行）、`recovery_gate`（RwLock：写共享/恢复独占）——不同工作目录的会话写操作不再相互阻塞；锁序约定无死环，写命令在双锁内消费审批租赁，撤销的 generation bump 与在途写全序化。撤销作用域收窄：只取消目标工作区的命令、终端与搜索，不再全量误杀其他工作区并行会话的在途执行。写路径命令改 async + spawn_blocking 整体入 blocking 线程池，锁等待与文件 I/O 不占主线程。
- **多会话持久化并行（SessionRepository 单连接改 WAL 连接池）**：`Mutex<Option<SqliteConnection>>` 全局单连接改为 `SqlitePool`（max 4，WAL 单写多读），读与读、读与写并发，稳态无全局串行点；`busy_timeout`/WAL/外键改 per-connection 选项（FK 是连接级开关，池连接不继承 init 时 PRAGMA）；`append_journal_entry` 的「SELECT 去重 + INSERT」改手工 `BEGIN IMMEDIATE`，journal 幂等契约在并发下成立；新增并发回归测试（写事务持锁期间读旧快照、并发 append 同一 journal ID 幂等收敛）。
- **后台会话操作面（审批收件箱、停止与快捷发送）**：补齐多会话并行的最后一块操作面——审批收件箱在审批卡下方列出后台会话待决审批，不切换会话即可放行/拒绝（danger 项仍要求切到该会话勾选确认），此前后台 run 的审批静默阻塞到 15 分钟超时自动拒绝；侧栏 running 会话行内停止（`stopSession`，直接作用于缓存 harness）；侧栏非激活 idle 会话（绑定已授权工作区）行内快捷发送（`sendToSession`，不触碰前台投影，发起失败保留草稿）。
- **写工具结果可展开查看改动 diff**：edit/write/apply_changes 结果注入 diff 预览（diffAdded/diffRemoved/diffPreview），会话卡片写工具成功结果可展开逐行着色查看改动（+绿/−红/文件头 meta），+N/−N 徽标首次真实生效；details 只进持久化与展示层不回灌模型，结果 diff 整体截断 12k 字符仅事后回看。契约同步：edit v7 / write v6 / apply_changes v5 + 单跳迁移矩阵。

### Changed

- **updater 签名密钥轮换落地**：v0.2.7 起改用新 minisign 密钥对（keyid AC815DFAE205583B）并提交新公钥，`tauri.ci.conf.json` 同步 updater 启用形态——v0.2.6 → v0.2.7 因旧客户端内置旧公钥验签不通过需手动下载，v0.2.7 起内置新公钥，自更新链路恢复。
- **官网快速开始步骤改数字圆徽章布局**：步骤卡改为「数字圆徽章 + 标题正文」横排。

### Fixed

- **审查子 Agent 配额中止五项加固**：时长中止不再丢弃 partial 总结（区分内部 deadline 与父取消，前者重映射 time_limit 语义收口中期总结）；输出 token 配额上调至 6144 tokens/轮（thinking 默认开启的推理模型单轮常超旧 4096 余量）；预算状态消息（≥75% 注入）补齐累计输出 token、工具调用与父 run 共享配额维度；入口级配额拒绝内嵌对症配方（委派次数达限/剩余时间不足的正确动作是父 Agent 亲自收口）；体量类中止追加「diff 按文件分批」定向指引。新增 7 个回归测试。
- **Composer 模型菜单条目过多被窗口顶部遮挡**：菜单自贴底向上弹出且无 max-height，条目多时被会话区 overflow 裁剪——模型列表限高滚动（max-height: min(420px, calc(100vh - 160px))）、「当前会话模型」标题与「管理模型…」入口固定可见；「最近打开」工作区菜单同样处理。
- **CI check 链自 v0.2.6 起在缺失的 test:site 别名脚本处中断**：补齐别名脚本；官网工作流矩阵去除 interactive ARIA 角色（纯颜色表意的展示区块不应进入 Tab 序列，读屏语义改由 sr-only 清单等价提供），修复 lint 门禁 4 处 a11y error。

### Security

- **远程操控配对爆破限速与绑定去重**：配对码尝试按聊天级锁定限速，正确码放行；绑定去重防止重复绑定。


## [0.2.7] - 2026-09-01

### Added

- **官网文档区（`#/docs/<slug>`）**：侧栏分组（入门 / 核心概念 / 运维）+ 正文版式（面包屑、代码块、字段表）+ 本页 TOC（滚动侦测高亮）+ 前后翻页，共 9 页：快速开始、安装与公证说明、配置模型、工作区授权、审批与 Diff 预览、沙箱安全模型、密钥不落地、自更新机制、故障排查；首页原「安全模型」「自更新机制」区块内容并入文档区。
- **官网「内置工作流」矩阵**：4 类任务场景（需求开发 / 复杂 bug 修复 / 简单 bug 修复 / 其他）× 诊断、规划、实施、审查、收口五阶段，生效阶段青绿高亮——直观呈现「灵活编排、不硬编码」。
- **官网应用截图**：Hero 新增桌面应用截图，直观展示会话视图。

### Changed

- **官网按设计稿（website.pen）重构**：主题从紫色换为青绿（accent `#0D9488`）并新增徽章色板与 Noto Sans SC 字体栈；品牌 mark / favicon 改为「深色渐变圆角板 + 渐变字母 A + 绿点」；Hero 重写（版本徽章胶囊、双行标题第二行青绿渐变、单句导语）；特性收敛为 3 张图标卡（SDD 规范驱动 / 内置 Skill 流水线 / 审查 SubAgent 门禁）；导航精简为 首页 / 文档 / 更新日志；页脚改为品牌 + 产品 / 文档 / 安全三列链接结构；更新记录页改为左侧版本导航（点击滚动、随滚动高亮当前版本）+ 徽章列布局。
- **设置页「版本」分组**：「关于 & 更新」从基础设置独立为「版本」分组，导航结构更清晰。
- **侧栏更新角标**：有可用更新时侧栏标题栏显示下载角标按钮，点击直达 设置 →「关于 & 更新」。

### Fixed

### Security


## [0.2.6] - 2026-08-31

### Added

- **设置页「关于 & 更新」分区**：当前版本（get_runtime_info）、检查/下载进度（bytes + 百分比）/待重启状态机，导航更新角标；结果分类（unconfigured/unsupported-target/unavailable）给出针对性指引——无签名构建显示「未启用自更新」，Intel/Rosetta 显示「仅提供 Apple Silicon」。

### Changed

- **签名凭据判定**：`generate-release-config.mjs` 由 Cargo.toml 探测改按签名公钥/私钥判定 updater 启用（插件常驻编译后探测失效），CI `prepare` 同步改为「私钥+公钥成对」才判定 `updater_enabled=true`。
- **闭源**：移除官网与设置页全部 GitHub 入口（导航/页脚/安装说明），GitHub Release 仅作产物留档（资产需授权访问）；官网是用户获取安装包与更新的唯一公开渠道。

### Security

- 自更新端到端强制：https 传输（发布链同样拒绝 http download-base）、minisign 签名校验（公钥随客户端二进制，篡改官网/DNS 无法伪造包）、签名缺失/为空拒绝（fail-closed）、不做降级更新；无凭据构建剥离 updater 字段并保留「未启用」指引。


## [0.2.5] - 2026-08-31

### Added

- **电脑控制（`computer` 工具，`computer:control` capability，discover-gated）**：对齐 zcode/codex Computer Use——macOS Accessibility 观测 + CGEvent/AX 动作注入 + CGWindowList 屏幕捕获，a11y 优先语义动作、坐标/键盘回退、「观察一次 → 动作一次 → 验证」。Rust `computer_control.rs` 全手写 extern "C" FFI（零新 crate）：AX 树快照（`[eid=N]` 锚点、深度 12/节点 4000/200 KiB 截断、stateToken 代际过期）、AXPress/AXSetValue（不移动真指针不抢焦点）、坐标经 AX hit-test 归属鉴权后 CGEventPostToPid、键盘 Unicode 按 ≤20 UTF-16 码元分块（不拆代理对）、截图 PNG 4 MiB 降采样。13 动作（status/apps/open_app/windows/state/click/set_value/click_at/scroll/type_text/key/screenshot/stop）。安全模型：**双权限前提**（辅助功能 + 屏幕录制，未授权 fail-closed 中文引导）+ **会话级门 + 应用 allowlist**（`~/.axiom/computer/allowed_apps.json`，0600 Rust 独占；控制类动作按目标 app 鉴权，未授权弹主窗口 NSAlert 三选一，stop 为 kill switch）；`requiresApproval: false`（门在 Rust 原生确认框，与终端手势门同一 rationale）、子 Agent 结构性封死。UI：设置页「基础设置 → 电脑控制」（开关/双权限引导/allowlist 管理）+ 右栏第三 tab 面板。契约：`SYSTEM_PROMPT_VERSION` 35→36，`computer_command` 四方同步。
- **浏览器面板实时画面（CDP Screencast）**：`Page.startScreencast` 增量 JPEG 帧经 `axiom:browser-frame` 事件推送（收到帧立即 ack 防 Chrome 停流 + 100ms 节流），面板按显示尺寸×DPR 上报捕获边界；引擎不支持自动回退 1.5s 截图轮询；右栏不可见即停流。**事件总线**：tabs 结构 diff、主 frame 导航、JS 对话框开合、进程退出秒级通知（`axiom:browser-*`），面板状态 store 化（`browserStore`）切 tab 不丢状态。**console 观测**：per-tab 环形缓冲（200 条/单条 500 字符）+ 工具 `console` 动作 + 面板 console 抽屉（级别着色/错误徽标/清空）。**面板可交互**：直播画面点击/滚动/键盘经坐标换算转发（用户手势通道，不进 Agent 工具 schema）。browser 工具 `runtimeVersion` 1→2 + 单跳迁移（新增 console 动作与快照控件状态注记，schema 向后兼容）。
- **外创建 tab 完整可用**：Chrome 冷启动默认页、用户在浏览器窗口手动打开的页面只存在于 `/json/list`，此前截图/快照/导航全部误报「tab 不存在」——`take_tab` 改 async 按需补建 CDP 连接（快路径复用已连接会话）；**秒退自愈**：残留实例锁死 profile 时自动终止持有者、清理单实例标记并重试。
- **右侧边栏「打开标签页」卡片选择页 + 常驻收展图标**：tab 多时从行卡片列表改为卡片选择页，浏览器六项体验优化。

### Changed

- **浏览器面板对齐 zcode 形态**：tab 条移到工具栏上方置顶（tab 图标+标题截断+关闭、激活高亮、favicon 首字母徽标——CSP 限制下不加载外网 favicon 的务实选择）；页面主体 stage 占满面板剩余高度（object-fit contain 居中）；**打开浏览器面板即自动开启实时画面**（对齐「进入浏览器即可见页面」，Eye 变暂停/恢复，暂停显示最后帧 + 「已暂停」徽标）；地址栏加锁/地球指示（https/http）；移除「画面可能已暂停」帧龄误报与冗余截图预览按钮；工具栏右区精简为外链/实时/console/新建 tab。
- **实时画面高度改确定性像素实测**：百分比/双层 flex 拉伸在真实渲染链路中不可靠（画面塌缩 256px + 下方空洞），最终改 ResizeObserver 实测「stage 顶到 footer 顶」可视区高度、figure 内联像素定高（mount 量一次 + 双元素 ResizeObserver 持续跟随拖拽调宽/面板开合/console 抽屉展开）；根因修复 `.rail__browser-footer` 的 `margin-top:auto` 在 flex 规范中优先于 stage 的 flex-grow 抢走全部剩余空间。推流帧分辨率跟随面板：启动时持有基准 bounds，容器尺寸首达或变化 ≥48px 时重启推流（maxWidth/maxHeight=面板×dpr），首帧起匹配显示尺寸、Retina 下更锐。
- **浏览器调试端口就绪等待加固**：超时 10s→25s + 启动前崩溃残留锁预清理；秒退与真超时可区分（秒退几乎总是 profile 被占用，给针对性指引）。
- **macOS fill 清空改 Cmd+A**（原 Ctrl 在 mac 清不掉旧值）；active tab 改运行时权威追踪（原硬编码）；快照新增控件状态注记（`[已禁用]`/`[已勾选]`）。

### Fixed

- **修复设置页「去授权」触发崩溃（SIGSEGV）**：两个相互叠加的 FFI 错误——① `AXIsProcessTrustedWithOptions` 的 options 传 NULL，macOS 26 的 HIServices 对 options 调 CFGetTypeID 直接段错误（老系统容忍 NULL），现两条路径都构造显式 CFDictionary、构造失败 fail-closed；② `kCFTypeDictionaryKey/ValueCallBacks` 按指针声明（C 里是结构体，应取地址），从创建起就是损坏字典。补 `element_at_position` system_wide 判空 + 本机真跑两条探测路径的回归测试（修复前该测试自身即 SIGSEGV）。
- **修复 release 构建链接失败**：屏幕录制请求 API 符号名误写为 `CGRequestScreenCapture`，实为 `CGRequestScreenCaptureAccess`（debug/test 构建因 cdylib 链接差异未暴露）。
- **修复 TCC 授权跨构建失效**：本地构建重签固定 identifier（此前每次构建 identifier 漂移，辅助功能/屏幕录制授权反复失效）。
- **「去授权」改打开系统设置深链**：权限请求弹窗在 macOS 26 不可靠，改为直接深链系统设置对应页。
- **修复主区空态与实时画面同框**：有 tab 时空态分支仍渲染「正在等待实时画面…」的条件错误。

### Security


## [0.2.4] - 2026-08-30

### Added

- **右侧边栏拖拽调宽**：左缘把手（pointer capture）+ 键盘 ←/→ ±16px + 双击复位；宽度 280–520 集中在 uiStore clamp（视口感知上限，窄窗自动让位会话主体）并持久化（`axiom.runtime.railWidth.v1`）。关键修复：`.session--with-rail` 固定 grid 轨道会把 aside 内联宽度钳死（拖宽被 overflow 裁掉、拖窄留缝）——改为 `.session` 上内联 `--rail-current-width` 变量同源驱动 grid 轨道与面板宽度。
- **浏览器面板重构为浏览器视图**：导航工具栏（后退/前进/重新加载/地址栏/截图预览/新建 tab）+ tab 列表 + 页脚状态行。新增能力：tab 行点击切换激活（Rust 新增 `activateTab` = `Page.bringToFront`）；地址栏与 active tab 双向同步（编辑中不回写、相同地址跳过重复导航、本机地址补 `http://` 其余补 `https://`）；截图就地预览（限高 300px，动作后自动失效）。
- **导航历史边界**：Rust 新增 `navigationHistory` 动作（`Page.getNavigationHistory`），后退/前进按 `canGoBack`/`canGoForward` 禁用；边界未知时保持可点由 Rust 侧拒绝兜底。
- **JS 对话框就地处理升级**：带对话框的 tab 显示警示标记，展开可见对话框类型（警告框/确认框/输入框）与内容，`prompt()` 可填入回应文本经 `respondDialog.promptText` 提交。

### Changed

- 选项卡图标化（运行轨迹/浏览器）+ 悬浮 pill 形态，激活态抬升为卡片；浏览器面板从状态卡重构为浏览器视图布局；运行轨迹面板不再重复 rail 选项卡标题。
- 浏览器面板挂载只查 status、不再经 spawn 门控拉 tabs——打开面板不会静默拉起浏览器进程，未启动时显示引导空态，由启动按钮/地址栏显式拉起。
- Tauri invoke 拒绝值按字符串优先透传（此前被 `instanceof Error` 检查吞成笼统文案），浏览器相关错误现在展示 Rust 侧真实原因。

### Fixed

- **应用退出不回收 Chrome**：macOS 关窗退出走 Cocoa 终止路径，不执行 Rust drop，`kill_on_drop` 失效——孤儿 Chrome 锁死隔离 profile，导致下次「启动浏览器」必然 10s 超时。修复：`reap_browser_for_exit` 挂到 `RunEvent::ExitRequested` + `Exit` 双事件（关窗路径只发前者），SIGTERM 进程组 → 500ms 宽限 → SIGKILL 兜底；实测关窗/菜单退出均无残留。
- **浏览器进程秒退与真超时可区分**：`ensure_running` 在调试端口就绪等待失败后检查子进程是否已退出——秒退几乎总是 profile 被残留实例占用，给出针对性指引而非笼统超时文案；超时秒数动态取自常量。
- 选项卡最小宽度 220 时浏览器工具栏溢出裁切（+ 按钮与「关闭浏览器」被截断）：最小宽度提至 280、默认 288。

### Security


## [0.2.3] - 2026-08-26

### Added

- **Biome TS/TSX lint 门禁接入 `npm run check` 链**：新增 `lint:ts` / `lint:ts:fix`（根 package.json），CI 与本地 `npm run check` 自动执行，0 error 基线。`biome.json` 首期只开 linter（formatter 与 organize-imports 关闭，避免全库重排巨型 diff）；5 条「提示性/有意模式」规则（`useExhaustiveDependencies` / `useYield` / `noControlCharactersInRegex` / `noAssignInExpressions` / `noArrayIndexKey`）降 warn 并记录为后续专项；a11y 规则簇整体降 warn（桌面受控 UI，留专项治理）。当前基线 0 errors / 205 warnings。

### Changed

- **测试文件纳入 `tsc -b` 类型检查（消除类型检查盲区）**：此前 `tsconfig.json` 的 `exclude` 把 `*.test.*` 排除在 typecheck 之外，vitest 只转译不查型，测试文件与真实类型长期漂移且无人发现。现 `include` 覆盖全部测试文件与 `vitest.setup.ts`（jest-dom 类型增广），并把 `lib` 升至 ES2022（修复 `.at()` 等运行时已支持的标准库类型缺口）。

### Fixed

- **修复全部测试文件存量类型漂移（约 270 处、覆盖 80+ 文件）**：包括 fixture 缺字段（`replayed`/`providerId`/`recoveryPolicy`/`workspacePath` 等）、事件字面量键名变更（`contentIndex`/`requestId`/`authorizedHeaders`/`payload`）、被私有化成员的测试侧访问、JsonValue 上直接取属性、`thinking_*` 流事件改型等。全部为纯类型修复，不改运行时行为——1768 个测试全绿。

### Security


## [0.2.2] - 2026-08-24

### Added

### Changed

### Fixed

- **修复微信个人号连接后收不到 Axiom 回复**：`ConnectEventPayload` 的 enum 级 `rename_all="camelCase"` 只作用于 variant 名（tag 值），variant 字段仍序列化为 snake_case（`chat_id`/`user_id`），WebView 读 `event.chatId` 得到 undefined——入站正常（绑定匹配在 Rust 侧完成），但回发 invoke 的路由字段被 JSON 丢弃、Rust 必填字段反序列化失败，每一次回复必然失败（localStorage 遗留 `weixin:undefined:undefined` 脏 key 即铁证）。修复：两个事件 enum 补 `rename_all_fields="camelCase"` 并新增序列化契约测试锁定字段名；入站事件缺路由字段时丢弃并记录日志；启动时过滤历史 `:undefined` 脏映射（自愈）。同时修复审批应答（y/n）排队死锁：串行队列的队头可能正是挂起等审批的 run，应答排在后面永远无法处理——现在审批应答绕过队列立即生效。
- **CI 质量门禁持续红：锁定依赖 h2 命中新披露公告**：RUSTSEC-2026-0258（2026-08-17 披露，h2 无界空 DATA 帧，unsound 类）导致 `audit:dependencies` 拒绝，CI 自上游重构提交起全红。升级 `h2 0.4.15 → 0.4.16`（锁文件精确升级，无代码变更）。

### Security

- **升级 h2 至 0.4.16**（RUSTSEC-2026-0258，无界空 DATA 帧 DoS 面；该库为 reqwest/tauri 间接依赖，不在 Agent 命令执行面）。


## [0.2.1] - 2026-08-24

### Added

- **侧边栏「连接」入口展示连接状态**：配置并连接飞书/钉钉/微信后，侧边栏底部入口实时反映状态——已连接平台在头像内显示品牌图标（最多两枚，顺序固定飞书→钉钉→微信）、状态点随连接态变化（绿=已连接 / 黄=连接中 / 红=异常 / 灰=已配置未连接）、配对聊天数量以徽标展示，悬停提示汇总已连接平台与配对数；未连接时保持原入口形态。`PLATFORM_LABELS` 提取到 ConnectIcons 供面板与侧边栏共用，避免文案漂移。

### Changed

### Fixed

- **执行结果回发失败不再静默**：此前入站消息接收与执行闭环正常，但回发失败被层层吞掉——聊天侧看到「任务执行了但结果没回来」且桌面侧毫无线索（钉钉 sessionWebhook 约 90 秒过期后企业推送失败、微信 context_token 失效、飞书回复 API 拒绝等场景均如此）。现在回发失败会记录日志并投影到连接面板：面板顶部显示可关闭的错误条（平台 + 具体失败原因），便于针对性恢复（发条新消息刷新回复通道、检查凭证等）；同时修复飞书 `send_reply` 在回复与按 chat_id 创建均失败时静默返回成功的问题（含卡片降级纯文本失败详情一并传播）。新增集成测试（真实 agentStore + demo transport）锁定「入站消息 → 运行结束 → 最终输出回发」闭环与回发失败可见性。

### Security


## [0.2.0] - 2026-08-24

### Added

- **侧边栏「连接」——飞书/钉钉/微信远程操控 Axiom 会话**：侧边栏底部新增「连接」入口与 ConnectPanel 浮层，支持飞书（WebSocket 摘要模式，手写 protobuf 帧编解码 + 心跳 + ack）、钉钉（Stream 模式，JSON 帧 + ACK + sessionWebhook/企业 API 双通道回复）、微信（ilink 网关：扫码登录 QR 点阵生成、getupdates 长轮询、context_token 落盘）三平台长连接接入；凭证进 Keychain 新增 `connect.` 命名空间（Rust 独占），非密配置存 `~/.axiom/connect/config.json`（0600 原子写）；桌面端生成 6 位配对码、聊天内 `/bind` 完成配对，入站去重/水位/群聊过滤；11 个新命令注册（build.rs / lib.rs / capabilities 三处同步，capability 审计通过）；`connectService` 将入站消息路由到 agentStore（绑定↔会话映射持久化），支持 `/help` `/status` `/new` `/stop` 命令与审批 y/n 中继（走同一审批协调器，无旁路），运行结果回流聊天，配套单测覆盖解析与路由守卫。
- **会话输出链接改为系统默认浏览器打开**：原 markdown 链接仅 `target=_blank`，Tauri WKWebView 无 opener 处理、点击无响应；新增 Rust `open_external_url` command（校验 http/https、无凭据后经 `/usr/bin/open` 打开默认浏览器，不经 shell），前端链接点击拦截走系统浏览器，`javascript:` 等危险协议双保险拦截；同步 build.rs manifest、capability 与前端封装三处。

### Changed

- **连接弹窗飞书/钉钉/微信个人号图标替换为官方品牌 SVG**：原为 emoji 占位（💬/🔷/💚），替换为内联品牌图标组件——飞书 IconPark lark 造型（品牌蓝 #3370FF）、钉钉 Ant Design Icons 官方造型（品牌蓝 #0089FF）、微信 Simple Icons 官方造型（品牌绿 #07C160）；无网络依赖，本地优先，图标容器样式适配 SVG 布局。

### Fixed

### Security


## [0.1.12] - 2026-08-24

### Added

- **新增模型用量统计页（备份&诊断 → 统计）**：设置页侧栏新增「统计」入口，Rust `usage_query.rs` 封装用量/余额查询命令并经 build.rs/lib.rs/capability/前端 invoke 四处同步，配套 `UsageSection.tsx` UI + `platform/usageQuery.ts` 前端封装 + 测试。Provider 配额统计首次支持在桌面端集中查看。
- **统计页补充 MiniMax Token Plan 用量查询**：用量查询扩展 MiniMax Token Plan 计费档（`usage_query.rs` 新增 MiniMax 分支），UI 同步展示月度窗口剩余额、已用量与重置时间。
- **统计页完善 GLM 用量查询（槽位模型 + 国内/国际站分流）**：GLM 用量按模型槽位拆分（套餐内/包月/包年各自 quota），自动识别用户走智谱国内站（`bigmodel.cn`）或国际站（`z.ai`）并切换对应查询端点，错误码→友好文案映射。
- **统计页完善 Kimi Coding 用量展示与凭证失效提示**：Kimi Coding 用量展示时间窗口与剩余额度；凭证失效/欠费场景给出明确错误提示与重试入口，引导用户到设置页更新 API Key。

### Changed

### Fixed

- **修复 GLM / Kimi Coding 用量统计导致页面黑屏**：此前 GLM/Kimi Coding 用量接口在异常路径上抛出未捕获错误导致 React 树整体卸载，统计页变全黑；改为在 `UsageSection` 内做 try/catch 降级到占位卡片，并在 `usageQuery.ts` 解析阶段对上游返回的非 JSON/空体/字段缺失做防御（保留旧 provider 行为不变）。

### Security


## [0.1.11] - 2026-08-24

### Added

- **终端面板支持拖拽调整高度并持久化偏好**：内置终端面板此前固定 240px 无法调整，顶部新增拖拽把手（pointer capture 拖拽、方向键 ±24px、双击重置），高度偏好经 `uiStore` 持久化到 localStorage，读写统一 clamp（下限 120px / 上限视口减 180px）；高度变化由既有 `ResizeObserver → fit → PTY resize` 链路自动联动，无需手动重连。
- **新增自定义 Provider 支持中转站接入**：Provider 表新增自定义条目，可填入自有中转站接入点（base URL + 自定义模型映射），用于对接第三方代理或私有化部署的 Claude 兼容网关；设置页 Provider 区补齐输入与校验、`scripts/generate-provider-sources.mjs` 同步生成产物、`runtime-semantic-versions.json` 新增 `provider_custom` v1。
- **补充四份核心领域 Domain Spec**：在 `.specs/domain/` 下新增 `agent-execution-boundary`（审批租赁/沙箱/凭据 deny/bash 策略一致性/recoveryPolicy 幂等分级）、`workspace-authorization`（授权注册表/撤销顺序/generation/会话双源）、`terminal-user-channel`（内置终端用户通道：login shell/完整环境/任意 cwd/手势门不可削弱）、`session-persistence-versioning`（本地持久化/版本契约/checkpoint 代际/Artifact GC/恢复点）四份文档，作为后续契约对齐与外部协作的统一参考。

### Changed

### Fixed

- **多会话并行时审批通知时机缺陷并增加后台审批侧栏标记**：`ApprovalCoordinator` 入队与结算一律通知——此前仅在队列空转非空与队首结算时 `notify`，后台会话占住队首时激活会话入队不触发通知，前台审批卡片不出现、run 静默阻塞至 15 分钟超时自动拒绝；非队首结算不通知还会残留 stale 卡片。修复：新增 `pendingApprovalSessionIds` 查询与 store `awaitingApprovalSessionIds` 状态（集合未变保持旧引用避免无谓重渲染），侧栏任务行显示「待审批」徽标，后台会话等待审批不再不可见；并删除 `ApprovalCard` 中分组改造后不可达的「后台会话」死代码标签。
- **修复不同工作目录会话并行时的跨会话串扰并优化审批分组**：basePrompt 镜像按会话隔离——后台会话 hook 工具准则回流不再读取被前台会话激活覆盖的模块级 `activeSessionBasePrompt`（不同工作目录会话串台）。撤销工作区时停止绑定该工作区的运行中会话并清理工作区映射，避免后台会话徒劳撞审批拒绝；缓存激活路径重建映射保持 fail-closed 语义。审批按激活会话分组展示：后台会话审批不再抢占前台卡片，`respond` 仍按 `toolCallId` 全局定位跨会话安全。工作区已撤销/未授权时审批提前给出友好提示，替代 Rust 通用未授权错误。
- **会话激活边界提示词对账，消除文档漂移的首轮陈旧窗口**：新增 `reconcileSessionPromptOnActivation`——镜像（`AGENTS.md` / `<available_docs>` / 技能扫描）已按被激活会话的工作区刷新，但 live 提示词仍是旧值（cached 激活复用原 harness、snapshot 激活恢复持久化提示词），此前漂移要等下一次 run 首个 `turn_end` 的 `prepare_next_turn` 回流自愈，首轮模型调用仍用旧索引，多会话并行时后台 run 写入的 Spec/Plan 恰好落在该窗口。三处激活边界接入（snapshot 激活 / cached 激活 / initialize 重启恢复），均在结构租约内 await、杜绝 `updateRuntimeDependencies` 与新 run 启动的竞态；fail-soft：对账失败不阻断激活，轮次回流兜底链路不变。候选提示词与回流同输入构建（harness 工具集 + 激活集 + 分支前缀设置），无漂移时深比较相等零副作用（checkpoint 不失效）；manifest 原样作为 previous/current 传递，不把 skills 冻结快照悄悄换成磁盘现状。后台运行中被切回的会话跳过对账（需空闲），由回流在 `turn_end` 自愈。
- **运行时缓存丢弃时同步清理 `sessionWorkspacePaths` 映射**：`runtimeCaches` 新增逐出监听（`setRuntimeEvictionListener`），LRU 逐出与 `dropRuntimeCachesForSession` 统一触发——直接让 `runtimeCaches` import `workspaceActions` 会形成模块环，由 `agentStore` 装配时注册清理回调。被丢弃的会话必然已空闲且 harness 已 dispose（不会再发起审批），条目此前只占内存、随历史会话单调增长；重激活时经 `createRuntimeSession` / `activateCachedRuntimeSession` 重建条目，行为不变。`AGENTS.md` 红线 ① 同步更新：`sessionWorkspacePaths` 两处同步 → 三处同步（bindSession set / 删会话 delete / 缓存丢弃经回调清理）。

### Security


## [0.1.10] - 2026-08-24

### Added

### Changed

- **侧边栏工作目录支持整行切换收起/展开**：将工作目录行的可点击范围从图标扩展到整行——点击行内任意空白处（除会话入口等嵌套交互控件外）即触发折叠/展开，与原生 Finder 列表的整行可点击行为对齐；同时保留图标作为视觉提示与键盘聚焦入口。补充行级 hover/active 视觉态、嵌套控件点击不被冒泡冒触发的回归测试。

### Fixed

- **工作目录 git 分支名随实际分支切换动态刷新**：侧边栏工作目录分支标签之前在仓库切换分支后不会自动更新，需手动重连会话才能看到新分支名。修复：会话头分支信息改为响应当前工作区 HEAD（Git 命令订阅），分支切换后实时刷新；适配本地分支不存在但远程存在、远程分支缺失等多形态。

### Security


## [0.1.9] - 2026-08-21

### Added

- **侧边栏工作目录支持收起/展开**：工作目录组之间不再显示分割线（仅保留间距），改为点击文件夹图标切换收起/展开——展开态显示 `FolderOpen`、收起态显示 `Folder`，折叠时隐藏其下会话列表。`sidebar__project-row` 从 `<button>` 改为 `<div role="button">`，消除按钮嵌套的 HTML 语义问题并补齐键盘可访问性；补充 RTL 折叠交互与空占位测试。

### Changed

- **内置终端放宽为与普通终端一致，保留手势门**：`$SHELL -l` login shell 启动，加载 `.zprofile`/`.zlogin`（brew/nvm 初始化可用）；继承宿主完整环境——移除 `env_clear` 白名单、PATH 过滤、`NO_COLOR`、git 配置中和；cwd 默认授权工作区根并允许任意绝对路径（相对路径仍拒绝 `..`）；stdin 单次写入上限 64 KiB → 4 MiB，支持大段粘贴。原生 keyDown 手势门（单次消费 + TTL）与动态 capability 授予保留不变。

### Fixed

- **放行 VCS 认证命令读取 `~/.ssh` 与 git 凭据，修复 `git push` 被沙箱 deny**：`git clone/fetch/pull/push/ls-remote/submodule update` 命中网络关键字升级为 NetworkRequired 后，沙箱 profile 在凭据 deny 之后额外精确放行 `~/.ssh` 与 `~/.config/git/credentials` 的读取（其余凭据目录 aws/gnupg/npmrc/cargo 仍保持拒绝）。该放行由 Rust 根据命令字符串权威判定、不依赖前端自报，审批文案同步提示；`generate_sandbox_profile` 新增 `allow_vcs_credentials` 参数，含真沙箱内「读取 SSH 目录」回归测试。

### Security


## [0.1.7] - 2026-08-20

### Added

- **Composer `@` 支持文件与目录引用**：`@` 弹窗候选列表现在同时展示已授权文件与已授权目录，目录项带文件夹图标；弹窗顶部新增「选择文件…」「选择目录…」两个入口，可直接唤起原生选择器并加入授权列表。Rust `file_access` 新增 `authorize_read_directory` 命令，`AuthorizedReadFile` 增加 `is_directory` 字段；handler/App Manifest/capability/前端 invoke 四处同步并通过漂移审计。

### Changed

- **Composer 触发符重构**：`/` 从「指定工具」改为「加载技能」（替换原 `$` 触发符）；`#` 保持关联会话。系统提示词输入约定段同步更新：`@` 引用已授权文件或目录，`/` 引用技能名，`#` 关联已有会话。涉及 `SYSTEM_PROMPT_VERSION` 32→33、`load_skill` 工具 v4→v5（promptGuidelines 中手动触发符 `$name` → `/name`）并补全 `toolNameMigrations` 单跳迁移链，同步 `runtime-semantic-versions` 契约。

### Fixed

### Security


## [0.1.6] - 2026-08-17

### Added

- **新增 Browser Use 能力：`browser` 工具 + `web:browser` capability + `browser_session.rs` 原生宿主（对齐 Codex/ZCode 形态）**：Rust 侧管理系统 Chromium 系浏览器子进程并经 CDP WebSocket 驱动——模型只发受限 JSON 动作（tabs/导航/快照/点击/填表/按键/滚动/截图/历史/JS 对话框，单一 `browser_command` 分发命令），观测面以 `Accessibility.getFullAXTree` → compact ARIA 文本快照为主（`[ref=N]` 即 backendDOMNodeId 锚点）、截图为辅（vision 模型收到 image 内容块，非 vision 模型降级文字说明）；点击/填写经 DOM 域坐标注入（`DOM.getBoxModel` + `Input.dispatch*`），不暴露 Runtime evaluate 通道。安全边界全部 Rust 权威强制：可执行文件 allowlist（仅 `/Applications` 或 `~/Applications` 下已知 Chromium 系 bundle 标准布局，防受陷渲染进程注入任意二进制）；独立隔离 profile `~/.axiom/browser/`（0700、无用户登录态）；CDP 端口仅回环 + 不加 `--remote-allow-origins` 且 WS 客户端不发 Origin 头（页面 JS 无法反向接管 DevTools）；子进程 env_clear + 最小 PATH；`kill_on_drop` 随 app 退出回收、显式 shutdown 走 SIGTERM 优雅退出。navigate/newTab 仅 http/https 且**包含 localhost**（dev server 验证是一等公民，与 web_fetch 的公网 only 是两个信任档）；输出上限（快照 200 KiB / 截图 4 MiB 自动降采样 / 文本 20k 字符）。工具契约：discover-gated 不进默认激活集、`recoveryPolicy: never`（点击/填写有副作用崩溃不重放）、串行执行、不消费审批（隔离 profile 无凭据）；**子 Agent 不共享**（`scopedReadEnvironment` 结构性封死 `browser` 节，浏览器是主 Agent 专用的有状态交互通道）；注册只看 capability 不随设置开关漂移（旧会话恢复安全），「未启用」由 Rust 对 spawn 类动作 fail-closed 报错引导到设置。设置页「基础设置 → 浏览器」新配置区：启用开关、引擎自动探测（Google Chrome/Chromium/Edge/Brave）+ 手动路径 allowlist 校验、无头/有头切换、测试连接（显示 Chrome 版本）、进程关闭与运行状态展示；配置存 localStorage `axiom.browser.config.v1`。新增 `browser_command` 的 handler/App Manifest/capability/前端 invoke 四处同步并通过漂移审计。契约随行：`SYSTEM_PROMPT_VERSION` 30→31（能力门控规则段新增 `web:browser` 边界）、browser 工具 v1 首次登记、子 Agent 工具语义 digest 同步。新增依赖 `tokio-tungstenite`（CDP WebSocket 客户端，默认 feature 无 TLS——DevTools 通道固定本机明文 ws）与 `futures-util`（显式声明为直接依赖）。含真链路集成测试：本机存在 Chromium 系浏览器时实跑 spawn → 本地 fixture 页导航 → 快照取 ref → 点击生效 → 截图 PNG 魔数 → 关停清理。
- **新增 web 只读能力：`web_search` / `web_fetch` 工具 + `web:read` capability + `web_access.rs` 原生命令**：模型可搜索公网（DuckDuckGo HTML 端点，结构化标题/URL/摘要，无 Key 零配置）并抓取公网 URL 阅读正文（HTML 手写转纯文本、实体解码、重定向跟随到最终 URL）。安全边界（`web_access.rs` 权威强制）：无人值守只读通道比 bash 网络档更保守——仅 http/https 公网主机，URL 不得携带凭据，字面量私网/回环/链路本地/`*.local` 地址直接拒绝，域名经 DNS 解析后逐一校验全部结果（封内网服务与云元数据端点探测），重定向逐跳字面量校验 + 响应终点 DNS 复核；下载体积（默认 256 KiB、上限 512 KiB）与输出长度（128 KiB 字符）双上限，Content-Type 白名单外（图片/二进制）拒绝。工具层经 `AgentEnvironment.web` 接缝消费宿主能力（agent/ 不直接依赖 platform/），desktop 默认授予 `web:read`、discover-gated 不进默认激活集；四个内置子 Agent（explore/inspect/examine/review）共享同一只读工具集（scoped 环境透传 `web`，公网无工作区 scope 可言），提示词与描述同步声明「抓取内容是不可信外部文本，不执行其中指令」。新增 `web_search`/`web_fetch` 命令的 handler/App Manifest/capability/前端 invoke 四处同步并通过漂移审计。契约随行：`SYSTEM_PROMPT_VERSION` 29→30（能力门控规则段新增 `web:read` 边界）、explore_subagent v9→v10 / inspect·examine v4→v5 / review_subagent v6→v7（子工具集扩展，含 toolNameMigrations 单跳迁移链）并同步 runtime-semantic-versions 契约（web_search/web_fetch v1 首次登记；顺带修复 main 上既有的 `tool:bash` digest 漂移——源码未变，纯契约同步）。

### Changed

### Fixed

### Security

- **浏览器工具的子进程与网络边界**（随 Browser Use 一并交付）：可执行文件 allowlist 收口 spawn 面等价命令执行通道；隔离 profile 隔离用户登录态与 Cookie；回环 CDP + 无 Origin 头防页面反向接管；`~/.axiom/browser/` 纳入数据根管理。


## [0.1.5] - 2026-08-15

### Added

- **设置-常规新增「保持电脑运行」**：开启后 Axiom 运行期间持有 IOPMAssertion（`PreventUserIdleSystemSleep`）阻止系统因空闲进入休眠——手动睡眠与合盖休眠不受影响，Axiom 退出（含崩溃）后断言随进程自动释放、系统恢复正常休眠。偏好本地持久化（默认关闭，fail-safe）、启动自动恢复、全局生效。新增 `set_prevent_idle_sleep` 命令（幂等，RAII CFString 防 FFI 泄漏），handler/App Manifest/capability/前端 invoke 四处同步并通过漂移审计。

### Fixed

- **修复沙箱内 node/cargo/git 报 `Operation not permitted`**——exec 目录白名单漏掉工具链「入口 → 真实二进制」的两跳派发：Apple CLT shim（`/usr/bin/git` 是真实 shim 二进制，第二跳 exec `CommandLineTools/usr/bin/git`）、rustup 代理（`~/.cargo/bin/cargo` → `~/.rustup/toolchains/<tc>/bin/cargo`）、git 子命令助手（`$(git --exec-path)` 在 CLT `libexec/git-core`）、mise shims（shim 再派发到 `installs/…`）的第二跳全部被拒，Agent 无法在会话内运行验证命令。修复：`process-exec` 改为无条件放行——exec 目录白名单从来不是安全边界（设计文档 §8.3：工作区二进制 exec 是已接受的逃逸面；敏感目录 deny `file-read*` 后不可读即不可 exec），沙箱硬边界（写限工作区、网络全禁、mach-lookup 拒绝）不变；删除按 PATH 推导的 `EXEC_N`/`exec_dirs_from_path` 机制（符号链接吸收已是第三轮打地鼠修复）。新增 sandbox-exec 实测回归：真实生成 profile 内锁定「两跳工具链可执行」与「网络拒绝、HOME 写拒绝」双向断言；本机端到端验证 `node/git/cargo --version && git status` 复合命令在沙箱内全通，`~/.axiom`、`~/Documents` 读取仍被拒。
- **GUI（Finder/Dock）启动时命令与内置终端找不到用户工具链**：GUI 进程只继承 launchd 最小 PATH（`/usr/bin:/bin:/usr/sbin:/sbin`），node/cargo/mise 完全不可见（exec 放行解决「找到但被拒」，本条解决「根本找不到」）。bash 工具与内置终端共享 PATH 组装（`sanitized_path_with_toolchain_fallback`）：剔除解析到工作区内的条目（防恶意仓库注入 git/node shim）之外，把常见工具链目录**存在才追加**到继承 PATH 末尾（mise shims / nvm 枚举取最高版本 / volta / asdf / `~/.cargo/bin` / bun / deno / pnpm / `~/go/bin` / `~/.local/bin` / homebrew / `/usr/local` 前缀），canonical 去重、不覆盖用户 shell 已注入条目的优先级。

### Security

### Changed


## [0.1.4] - 2026-08-15

### Added

- **数据根统一迁移至 `~/.axiom/`**：所有本地数据（SQLite、授权注册表、artifacts、备份恢复点、workspace 恢复材料、secrets 迁移意图、seatbelt profile）从 Tauri 默认目录（`~/Library/Application Support/<identifier>`、`~/Library/Caches/axiom`）收拢到用户级数据根 `~/.axiom/`（0700，`storage_paths.rs` 单一权威来源，符号链接数据根 fail-closed 拒绝）。启动时按条目幂等迁移旧数据——**SQLite 三件套（db/-wal/-shm）作为原子单元**，任一失败回滚并阻止启动（防在新位置建空库静默丢全部会话）；新位置已有同名条目整体跳过（不覆盖、不删旧数据）。本机真实迁移演练通过（10 会话/623 消息完整、二次启动幂等）。
- **沙箱敏感目录 deny 联动**：`~/.axiom` 加入 seatbelt 敏感目录默认拒绝清单——数据搬出 Application Support 后，若不加 deny，沙箱内命令将能读取 axiom.db、授权注册表与全部会话历史；工作区位于其内时由既有豁免逻辑跳过。

### Fixed

- **恢复会话窗口思考过程正文展示**：还原 `8628b49` 的占位文案（"思考内容仅用于模型推理与回放，不在界面展示。"），思考块重新渲染 `block.thinking` 正文（markdown 渲染）；Provider 隐去（redacted）分支提示保留。该提交同时加入的「始终用中文回答与思考」提示词约束继续生效，正文按约束为中文。
- **修正 `task release:local` 的 shasum 工作目录**：Task 的 `dir:` 是任务级属性、cmd 项级不生效（实测 `dir: /tmp` 亦不切换），改为 `cd &&` 形式。

### Security


## [0.1.3] - 2026-08-15

### Added


### Fixed

- **沙箱内无法执行符号链接形态的工具链解释器**（git / node / npm / pnpm / python / cargo 等）：seatbelt 按解析后的 vnode 真实路径判定 `process-exec`，而 `exec_dirs_from_path` 注入的 PATH 目录未 canonicalize、也不覆盖目录内符号链接条目的跨目录目标——mise 版本别名目录（`installs/node/22/bin` → `22.22.2/bin`）、homebrew 全系（`/opt/homebrew/bin/*` → `Cellar/...`）、npm/pnpm shim（`bin/pnpm` → `corepack/dist/pnpm.js`）在沙箱内 exec 全部报 `Operation not permitted`。修复：PATH 目录 canonicalize + 吸收符号链接条目解析后的目标所在目录（去重、剔除工作区内目标、dangling 跳过、吸收上限 1024）；本机实测 node/npm/pnpm/python3/cargo/git 在 seatbelt 下全部恢复可执行。

### Security


## [0.1.2] - 2026-08-15

### Added

- **finish 内置 Skill 新增分支提交推送步骤**：收尾阶段按系统提示词「# Git 分支规则」执行——先确认当前分支，严禁直接在 main 或 master 上提交推送；在任务分支（前缀以该节为准、缺省 `feat-`，后缀用 task-id 或简短主题词）上提交并推送到远端同名分支（需出站网络的命令声明 `network: true`），除非用户明确要求不提交或另有分支安排。分支前缀不硬编码第二份真相，与可配置的 Git 分支规则段保持单一权威。
- **finish 简单路径退化基准**：`implement` 直连 `finish` 的简单任务（无 Task Spec/Plan）以用户请求与审查/自查结论为基准收口，不为收口补写追溯性 Spec——对齐 Domain Spec「简单任务必须能直连 implement → finish」不变量。
- **Spec 生命周期归档约定**：frontmatter `status: done` 的 Task Spec / Plan 在 finish 阶段归档（先归档再提交）——归档解析与标题提取同源消费文档头部（零额外 IO）；归档文档移出 `<available_docs>` 活跃索引但显式计数（含 grep 追溯指引），归档计数纳入深比较，不静默缩窄。
- **implement「Plan 中途失效」回退出口**：发现 Plan 有误/不可行/与代码结构冲突时，停下回到 plan 修订并重新通过 `examine_subagent` 检查再继续，不静默偏离（无关紧要的微调可直接推进但须在证据中注明）——补上 examine 与 review 之间的门禁缝隙；另补 TDD 不适用改动（配置/样式/文档）的验证降级路径（类型检查/构建/逐项自查）。
- **压缩保留 Skill 装载记录**：`CHECKPOINT_RULES` 增补保留规则——已加载 Skill 名单 + 各自阶段进度进「关键上下文」（压缩器与分支摘要器共享模板），压缩后可经 `load_skill` 幂等重载（`SUMMARY_PROMPT_VERSION` 3 → 4，旧 checkpoint 按代际语义判过期重压缩）。
- **Spec 编写规范 Domain Spec**：新增 `.specs/domain/spec-authoring.md`——定义 Spec 的定位（约束空间/允许解集）、可验证性强制、应覆盖维度、必须避免的内容与豁免口径、四目录拆分策略、编写与审查软约束流程、Spec 缺陷处理原则与人的职责；`.specs/` 下文档的编写与审查（inspect/examine 门禁）以此为对照物之一。
- **SDD 能力段引用一致性断言**：`buildSddWorkflowSection` 的 `$` 前缀技能引用必须命中内置清单、`*_subagent` 引用必须是已知审查工具、内置 Skill 名单必须与 `BUILTIN_SKILL_BODIES` 派生结果一致——三类「无幻觉引用」断言进入 `systemPrompt.test.ts`，防止提示词再次引用不存在的技能/工具。
- **finish 独有职责结构断言**：分支安全规则（严禁 main/master 直推、前缀以 Git 分支规则段为准）、简单路径退化、AGENTS.md/CLAUDE.md 同步、遗留项显式化、审批约定五组断言进入 `builtinSkillBodies.test.ts`，此前 finish 独有内容被误删不会变红。
- **审查链路集成测试**：SubAgentRuntime 级覆盖 inspect/examine/review 的 prompt 分发、diff 分节进入子首条 user message 链路与未知 kind fail-closed（此前仅有 prompt builder 单测，runtime 链路无回归护栏）。

### Changed

- **审查 fail 判定软门禁收口**：fail 判定在父工具结果前置回环提示——「问题闭环前不要进入 finish 收口，用户显式接受风险是唯一越门路径」；completed 但结论格式漂移无法结构化解析时提示父 Agent 通读全文自行判定。不硬阻断、子会话审查 prompt 不动（审查判定独立不变量保持；review v6 / inspect·examine v4）。
- **verdict 解析改取末次结论**：`parseReviewerVerdict` 取最后一个「结论：」锚定的匹配，审查行文中的假设性表述（「若不修复 X 则结论：不通过」）不再覆盖最终判定；「不通过」整体命中不会被截断成「通过」（同位锚定）。
- **review 无 diff 委派降级处理**：未携带 `diff` 的委派是降级审查——子任务追加「当前状态基准」说明（子 Agent 结论须注明「基于当前状态、未对照 diff」）；会话已授予 `workspace:execute` 时父工具结果前置降级提醒（引导采集 git diff 后重新委派），未授予时不提醒（不宣传不存在的工具）。
- **父 run 子 Agent 预算按返工定容**：从 5 次委派/80 请求/480s 提升到 8 次/120 请求/900s——按「全链路 SDD（inspect/examine/review 3 次 + explore 1 次）+ 最多 3 轮审查返工重审 + 1 次余量」定容，与「审查不通过回上一阶段」的工作流常态匹配。
- **文档索引重扫防抖改「尾沿合并」**：新增 `projectDocsRefresh` 调度器（单飞 + trailing merge），在途刷新期间到达的 `agent_end` 触发不再丢弃、当前轮结束后补扫一轮，消除索引陈旧尾巴。
- **review_subagent diff 上限统一 UTF-8 字节口径**：diff 常含 CJK（每字符最多 3 字节），按 JS 字符数放行会让实际字节接近上限 3 倍；validate 改按字节判定，与子会话 512 KiB 单请求消息预算同口径。
- **宿主目录清单截断显式计数**：消费 Rust `list` 的截断标志——`truncatedRootCount` 显式计数 + 独立 note，「不得静默缩窄」不变量覆盖宿主清单截断场景（截断计数只是下界）。
- **subagent:review 安全边界段按能力组合分化**：未授予 `workspace:execute` 时 diff 采集指引降级为「把关键改动写入 task」，不对可能不存在的 bash 路径做无条件硬引用。
- **diagnose 命令执行引用条件化**：正文改为「若会话已授予命令执行能力」自适配句式，不再出现 bash 字样的无条件引用（`BUILTIN_SKILL_BODIES_VERSION` 3 → 6，与归档步骤、回退出口合并 bump）。
- **SDD 能力段内置 Skill 名单改为派生**：`buildSddWorkflowSection` 的内置 Skill 清单从 `BUILTIN_SKILL_BODIES` 派生（只取 name，职责描述仍由 `<available_skills>` 注入、不重复），消除「新增/改名内置 Skill 需同步两份手工清单」的双份真相。版本边界：name 增删改需同时 bump `SYSTEM_PROMPT_VERSION` 与 `BUILTIN_SKILL_BODIES_VERSION`；description/body 变化仍仅归内置正文契约管（`AGENTS.md` 版本契约节已同步说明）。
- **内置正文结构断言加固**：六段式骨架断言由 `indexOf` 子串匹配改为行首锚定匹配，标题必须独占一行，避免正文中间出现「# 目的」字样被误判为骨架段。
- **能力自适应说明重映射扩展**（`load_skill` v4）：未授予审查能力时追加的说明此前只重映射「由主 Agent 决定调用 *_subagent」的步骤句式，plan/implement/finish 的「何时进入」通过条件按字面不可达；现统一覆盖两类句式——自查通过即视为满足进入条件，不通过则回到对应 Skill 完善（`tool:load_skill` 语义 digest 同步）。

### Fixed

- **移除提示词中的过时 `$review` 引用**：`# SDD 工作流` 段「审查入口区分」一行仍引用已删除的 UI Token Skill `$review`（「快速自查清单」，随 `c84964b` 整体删除，代码库中无任何实现），模型按此会尝试加载不存在的技能。改述为主 Agent 直接自查收口 vs 委派 `review_subagent` 的真实语义（`SYSTEM_PROMPT_VERSION` 27 → 28）。

### Security


## [0.1.1] - 2026-08-14

### Added

- **SDD 工作流（规范驱动开发）**：工作区四目录结构（`.specs/domain/` 领域约束、`.specs/tasks/` 任务规格、`.plans/` 实施计划、`.docs/` 实现现状）检测与 `<available_docs>` 索引注入（只注入 role/路径/标题，正文由模型按需 read；32 KiB 预算）。设计文档 `docs/sdd-workflow.md`。
- **SDD 内置 Skill（5 项）**：brainstorm / diagnose / plan / implement / finish，经 `load_skill` 双通道加载（项目 `.axiom/skills/` 同名覆盖优先、内置回退）；每阶段有明确的前置输入/产出物/退出条件，简单任务可不套全链路。
- **审查 SubAgent（3 项）**：`inspect_subagent`（对照 Domain Spec 审查 Task Spec）、`examine_subagent`（对照 Task Spec 检查 Plan）、`review_subagent`（审查代码改动），独立 capability 门控 `subagent:review`，只读委派（read/ls/grep/find）+ scope fail-closed + 固定预算，返回通过/不通过与按 `path:line` 引用的问题清单。
- **review_subagent diff 通道**：审查子 Agent 无 bash/git，父 Agent 先采集 `git diff` 经 `diff` 参数携带全文（上限 128 KiB，超限分批），消除「只看改动后状态、看不到改了什么」的 diff 盲区（`review_subagent` v2）。
- **审查工具 breadth 档位与结构化 verdict**：inspect/examine/review 支持 `breadth`（light/standard/thorough，映射不同 child 预算）——大规模 Spec 或跨文件高风险审查可用 thorough 避免半途因预算收口；工具结果 `details.verdict` 从结论固定格式解析 pass/fail（partial 收口或格式漂移为 unknown），供 UI 展示与审计聚合（inspect/examine v2、review v3）。
- **文档索引截断显式化**：`<available_docs>` 单目录 64 条目截断不再静默——输出显式 note 提示模型用 ls 补查目录实况，截断计数变化同样触发提示词重建。
- **run 结束后文档索引延迟重扫**：`agent_end` 后 waitForIdle → 重扫受管目录 → 深比较，有变化才重建提示词——会话中途写入的 Spec 下一轮即进 `<available_docs>`，覆盖包括 bash 在内的所有写入路径；未变化零副作用、不触碰 runtime manifest。
- **内置 Skill 正文指纹契约**：`BUILTIN_SKILL_BODIES_VERSION` 与 name/description/body 规范序列化 sha256 单射绑定（`contracts/builtin-skill-bodies-version.json` + `npm run sync:builtin-skill-version`），写回拒绝「正文变但版本未 bump」——补齐动态注入排除项的契约缺口。
- **内置 Skill 正文能力自适应**：`load_skill` v3 感知运行时能力——未授予 `subagent:review` 时内置正文末尾追加「按退出条件自查收口」说明，防止模型按正文调用不存在的审查工具（正文保持单一静态数据源，能力感知在返回口动态补上）。
- **内置 Skill 正文完善**：brainstorm/diagnose 补 task-id 命名与关联规范（小写短横线主题词、撞名改用更具体 id 不改写他人文件）；implement 去除 Axiom 项目私有约定（「跨层对象用冻结快照」改为通用「遵循项目自身硬约束」）——内置 Skill 是随产品分发的通用指令，不得携带出品方仓库私有概念。
- **`$` 技能候选纳入内置 SDD Skill**：无项目 Skill 时也能补全 `$brainstorm` 等，项目同名遮蔽去重（与 load_skill 双通道语义一致）。
- **内置正文结构断言测试**：六段式骨架齐全且顺序固定、阶段引用一致性（退出条件指向下一阶段入口、无幻觉工具引用）、契约回归锁定。

### Security

- **授权工作区注册表（`workspace_registry.rs`）**：重启恢复授权（`authorize_workspace`）只接受 Rust 独占持久注册表登记过的路径。注册表唯一写入方是原生目录选择器（授权时登记，持久化失败即拒绝授权）与撤销移除；受陷渲染进程传入任意绝对路径（如 `$HOME`、`/`）会被 fail-closed 拒绝——此前该命令可直接把 seatbelt 的「写限工作区」扩张为「写限全盘」，再借 SandboxSafe 免手势租约在沙箱内完成持久化（LaunchAgents / shell rc）。注册表损坏时恢复授权 fail-closed（重新经选择器授权即可自愈）；首次升级时用 SQLite 历史绑定的工作区路径播种，既有工作区重启恢复不受影响。
- **撤销跨重启强有效**：`revoke_workspace` 先移除注册表条目（失败即整体失败、可重试）再内存撤销；TS 侧清理顺序改为 SQLite（可失败，在前）→ localStorage（本地同步，在后），消除「DB 清理失败但 localStorage 已清、重启被 DB 反写复活」的半清理状态。

### Changed

- 发布链（`release.yml` build job）接入依赖审计（`npm run audit:dependencies`）与 SBOM 生成（`npm run sbom`）：SBOM（CycloneDX + SPDX）随 DMG 一起进入 Release 资产并纳入 SHA256SUMS——此前两者仅在 PR CI 与本地 `release:check` 执行，未进入 tag 发布路径；README/AGENTS 的发布链描述同步修正。

### Fixed

- 升级 `nanoid` 3.3.17 → 3.3.18（dev-only，经 vite → postcss 传递；GHSA-2v37-7h3g-55p8，high），恢复 `npm audit` 零漏洞基线。

## [0.1.0] - 2026-08-13


### Added

- **自研 Agent 运行时**：流式 Agent Loop（文本/Thinking/ToolCall 的 start/delta/end 事件与隔离 partial 快照）、富消息协议、可插拔上下文转换与 Provider observer、AbortSignal 全链路传播、token 与请求体字节双预算的上下文窗口管理（自动 Compaction Checkpoint）。
- **工具协议与发现**：工具按需发现、跨轮/重启恢复、Anthropic 原生 deferred tools 支持；顺序/并行执行、进度流与迟到事件隔离；大结果（>256 KiB）外置内容寻址 Artifact 存储，模型与 SQLite 仅保留预览与 SHA-256 引用。
- **安全工作区 Harness**：逐文件授权只读；写工具（新建/替换/批量 Patch/移动/可恢复删除）强制串行 + 逐次审批 + 失败回滚；`bash` 自由命令模型（无可执行白名单），审批租赁精确绑定实际执行的命令串；内置终端作为用户亲手操作的交互通道（不消费审批租赁，cwd 限工作区内）。
- **会话、分支与上下文**：SQLite schema（`DATABASE_VERSION` 14）保存父会话/分支边界/Retry 来源；branch / retry / continue；手动 Compaction 与"总结后分支"自定义摘要指令。
- **持久化与恢复**：Rust 独占 SessionRepository SQL、run/tool 审计链、Bundle v1 恢复点（SQLite + Artifact 共享对象池、Manifest SHA-256/schema 校验、原子提交与回滚）。
- **Provider 传输**：OpenAI Responses / OpenAI-compatible / Anthropic-compatible 适配与 Demo 确定性传输；API Key 仅写入 macOS Keychain，端点、apiFormat、Provider Profile 文档与 secretId 解析全部由 Rust 侧权威完成（`provider_profiles.rs` + `secrets.rs`），自定义端点必须命中官方 origin、可信第三方或本地/私网。
- **脱敏诊断导出**：仅含应用/Provider 类型、上下文预算、会话计数与安全能力列表，消息正文与工具参数不进入报告。
- **工程质量门禁**：capability 三处同步审计（invoke / handler / App Manifest / 插件权限 / CSP）、bash 安全策略 TS/Rust 逐字一致审计（含语义对抗矩阵）、诊断 schema 契约审计（版本 + 结构 fail-closed）、SQLite 迁移冒烟、依赖审计（npm + RustSec∩构建图）、SBOM（CycloneDX/SPDX）、原生 bundle smoke 与 macOS 原生 UI / Runtime Fault E2E。
- **CI**：GitHub Actions（`.github/workflows/ci.yml`）——PR/`main` 跑完整质量门禁与原生 bundle smoke，打 `v*` tag 触发发布门禁与 self-hosted 原生 E2E。

### Security

- Provider 端点白名单：自定义端点必须命中官方 origin、可信第三方模型服务（智谱 `open.bigmodel.cn`、MiniMax `api.minimaxi.com`、DeepSeek `api.deepseek.com`）或本地/私网地址，受陷渲染进程无法把密钥发到任意公网 host。
- 工作区授权仅存在于当前 Rust 进程，重启清空；工具只接受授权根目录内、不含 `..` 的相对路径。
- 审批租赁：60s TTL、一次消费即焚毁、generation 漂移作废、命令串 SHA-256 绑定；Interactive 确认收敛到 Rust 侧原生对话框。
- 子进程执行面：`env_clear` + PATH 过滤工作区目录 + git 配置中和；拒绝 sudo 提升与重定向到工作区外。
- 默认命令在 seatbelt OS 沙箱内执行（网络禁用、仅工作区可写、凭据与敏感个人目录 deny），需出站网络的命令保留双层审批；沙箱不可用时 fail-closed 拒绝。
- 终端 stdin 手势门：内置终端每次写入须消费一个「终端聚焦时的原生 keyDown」授予的单次配额（NSEvent local monitor），受陷渲染进程无法伪造原生 keyDown，无法批量注入命令；单次写入上限 64 KiB。

### Changed

- Provider endpoint 与 apiFormat 下沉到 Rust 侧 `provider_profiles` 解析：`ModelHttpRequest` 不再携带 `url`/`apiFormat`，改传 `providerId` + 可选 endpoint 覆盖；删除 `register_provider_endpoint` 独立命令与进程内 `endpoint_registry`。三个真实 provider 的 `transportVersion` 4→5（含单跳迁移表）。
- **Provider Profile 文档与 secretId 解析完全下沉 Rust**：新增 `decode_provider_profile` / `normalize_provider_profile_draft` / `is_provider_secret_compatible` / `is_legacy_provider_secret_compatible` / `is_known_legacy_provider_secret` 命令；持久化 Profile（v3/v2/legacy）解码、字段校验、secretId 规范化/迁移全部由 Rust 权威完成，TS `providerProfile.ts` 仅留类型与 reference 实现（离线测试/浏览器回退）。secret 前缀表单一来源收口到 `provider_profiles.rs`（`secrets.rs` 引用同一常量）。
- **agent/transport 清除 platform 反向依赖**：新增纯 `ProviderHost` 接缝（解析器/密钥/模型流注入）+ `modelHttpContract.ts` 纯类型契约；agent/transport 不再直接 import `@/platform/*`，桌面实现经 `agentStore` 启动时绑定（非 Tauri 回退 reference/fail-closed 桩）。三个真实 provider 的 `transportVersion` 5→6、demo 2→3（含单跳迁移表）。
- 依赖对齐：`vitest` 与 `@vitest/coverage-v8` 固定为同一精确版 4.1.10，恢复可信依赖树（消除 coverage-v8 peer `vitest` 版本错配）。
- 覆盖门禁切 istanbul：真实源级分支插桩替代 v8 的 esbuild 合成近似（全局基线 81.5% 语句 / 72.7% 分支），并新增 `src/components/**` 目录级阈值，防止交互 UI 弱覆盖被全局聚合稀释。
- **agent 环境边界下沉 platform**：`desktopAgentEnvironment` 从 `agent/environment/` 迁至 `platform/`，agent 侧新增 `agentEnvironmentHost` 接缝（`bindAgentEnvironment` + 惰性转发代理，未绑定 fail-closed），agent 层不再运行时依赖 `@/platform/*`。

### Fixed

- **审批对话框盲批**：Rust 原生审批对话框不再只显示"操作数：N"/"路径：X"，`apply_workspace_changes` 现在逐操作展示摘要（新建/修改含行数差、移动 `from → to`、可恢复删除），`create`/`edit` 展示写入内容预览（500 字符兜底），用户批准前可看到将落地的改动。纯展示增强，不影响 lease 的 SHA-256 绑定语义。
- **运行时三处竞态**：① assistant 消息登记与 `message_end` 持久化屏障原子化（去重登记前置），消除"store 已写而 runtime history 缺"的跨轮/跨重启历史发散；② thinking signature 不再计入可见内容字节预算（独立 64 KiB 上限），长 CoT + 大 signature 不再把完整工具调用误判为 `length` 而整体 fail；③ 结束原因归因优先外部用户取消，避免与超时竞态时误报 `time_limit`。
- **工具执行硬超时**：忽略 AbortSignal 的工具由整轮剩余时间兜底切断（`ToolExecutionTimeoutError`，非取消语义、不翻转整轮 reason），不再无限挂起整个 run 与 `AgentSession.abort()` / `AgentHarness.dispose()`；`AgentToolExecutionContext` 新增 `deadlineMs` 供工具自节奏。
- **恢复回滚不再静默**：committed 残留且 live DB 健康检查失败时，不再自动回滚丢弃恢复后数据；改为写待确认标记，前端经 Rust 原生对话框让用户选择"回滚到恢复前数据库"或"保留当前库并丢弃回滚材料"（新命令 `confirm_session_restore_rollback`，三处 capability 同步）。启动继续，绝不因清理失败中止。
- **中断占位语义区分**：`tool-interrupted-*` 占位携带 `executionState`（`completed` / `interrupted`），区分"已执行完成但结果未保存"与"可能未执行"两种文案；工作账本对中断占位标记 `interrupted` 而非 `pending`，不再误导模型视为"进行中"。

### 已知限制

- Provider 默认 fallback 使用占位 modelId，等待用户填写。
- 应用内自动更新（检查/下载/安装）尚未接入，当前仅完成分发工件签名边界。
