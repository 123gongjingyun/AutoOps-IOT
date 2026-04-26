# AutoOps-IOT

面向 IOT / 边缘设备 / 网络与基础设施场景的智能运维平台。目标不是做一个泛泛的“大屏”，而是把 `监控告警 -> CMDB 拓扑 -> 根因分析 -> ITIL 工单 -> 责任人闭环` 串成一条可运营、可审计、可扩展的主链路。

## 当前定位

本项目与售前平台 `presales-platform` 完全隔离：

- 独立目录：`/Users/gjy/Projects-IOT/AutoOps-IOT`
- 独立 Git 仓库与分支策略
- 独立 README、AGENTS、依赖、环境变量、数据库与部署目录
- 不复用售前项目的前端、后端、SQLite、Docker Compose 或业务模型

## 参考输入

已完整阅读用户提供的腾讯文档：

- `https://docs.qq.com/aio/DY2RoS0Vvb2NzdVRM`
- 标题：`谈下aiops结合cmdb还有ITIL能落地的案例场景，提前预知故障，结合cmdb拓扑识别故障根因分析，通过ITIL流程进行工单通知到具体负责人`

当前项目方案已不再基于“只读到标题”的初版假设，而是结合文档完整内容与后续多轮讨论，重构为更可落地的版本。

## 最新方案文档

请优先阅读以下主文档：

- [AutoOps-IOT 方案蓝图](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/solution-blueprint.md)
- [AutoOps-IOT 对外平台介绍与主要功能](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/platform-overview-external.md)

该文档已覆盖：

- 平台目标与边界
- MVP 与分阶段实施路径
- 总厂 / 子厂 / 资源域 / 字段级权限模型
- CMDB 模型、实例、关系与字段权限设计
- 外部告警接入与映射链路
- 页面信息架构、深浅色模式和预留入口策略

补充细化文档：

- [统一事件模型设计](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/event-model.md)
- [权限模型与字段级控制](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/permission-model.md)
- [告警映射与告警分析页设计](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/alert-flow-and-analysis-page.md)
- [权限策略 DSL 草案](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/policy-dsl-draft.md)
- [CMDB 关键对象字段字典](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/cmdb-data-dictionary.md)
- [页面原型说明](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/page-prototype-spec.md)
- [API 设计草案](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/api-design-draft.md)
- [数据库表设计草案](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/database-schema-draft.md)
- [前端路由与页面清单](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/frontend-route-map.md)
- [第一阶段 MVP 开发任务树](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/mvp-development-worktree.md)
- [Agent Team 执行方案](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/agent-team-plan.md)
- [快速复制关键字文档](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/rapid-rebuild/platform-keywords.md)
- [当前任务进度与迭代建议](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/rapid-rebuild/current-progress.md)

## 对外介绍文档

如需向外部同事、客户或合作方介绍当前平台，可优先使用：

- [AutoOps-IOT 对外平台介绍与主要功能](/Users/gjy/Projects-IOT/AutoOps-IOT/docs/platform-overview-external.md)

该文档当前面向“非研发、非项目内部跟进”的阅读对象，重点描述：

- 平台定位与价值
- 当前主要功能模块
- 适用场景
- 平台特点与后续演进方向

## 当前项目现状

建议先阅读本节，再进入后文的详细迭代记录。

- 当前项目已具备可演示的前端工作区，`web` 与 `api` 可本地启动，核心主链页面已能覆盖 `指标 -> 事件 -> 告警 -> CMDB -> Incident -> 知识 -> 运营分析` 的演示路径。
- 默认首页与登录后落地页策略已从前端临时判断升级为前后端统一能力：后端 `/preferences/me` 当前会返回 `UserPreferencesView`，前端已直接消费 `resolvedLandingPage / availableLandingPages / recommendedLandingPageReason`。
- `系统设置 -> 个人偏好` 当前已具备更完整的入口治理能力：可显示当前账号可访问的落地页候选、系统推荐入口、推荐原因，以及越权回退提示。
- `知识库` 当前已从命中说明页升级为知识工作面，已具备目录治理、文档治理、命中依据治理、正文治理、独立详情页与本地持久化能力。
- `CMDB` 当前已进入“轻量模型驱动”工作面阶段，模型、字段、关系、实例、实例关系、路径化拓扑和关系治理链路都已有 mock 能力与前端承接页面。
- 多租户前端 mock 当前已从“说明页”升级为“可切换视角”：总部账号可在 `集团全量 / 总部 / 一厂 / 二厂 / 三厂 / 共享平台` 之间切换观察视角，`工作台 / 告警 / Incident / CMDB / 身份页 / 多租户页` 已开始按该视角做前端裁剪与空态承接。
- 为避免 `二厂 / 三厂 / 共享平台` 视角切换后大量空态，后端 mock 数据当前已补入更完整的演示样本：二厂已补在途 Incident，三厂已补 `CMDB + Alert + Incident` 业务链，共享平台已补消息缓冲节点告警与工单，可直接用于多租户前端 mock 演示。
- 多租户 mock 当前已从“前端本地裁剪”进一步推进为“前后端同口径裁剪”：前端会在请求头携带 `x-tenant-scope`，后端 `preferences / alerts / incidents / cmdb / events / raw-events / connectors / audit / mapping` 当前已按该视角返回过滤后的 mock 数据与详情权限判断。
- `事件接入治理` 内部链路当前也已开始跟随租户 mock 视角收口：映射规则、调试样本与调试回放不再默认展示全集团样本，避免在 `二厂 / 共享平台` 视角下仍混入一厂 MES 解释链。
- 前端工程拆分当前已开始进入增量落地：`事件接入治理` 相关 fallback/mock 静态数据、事件共享常量、mapping 配置常量、事件详情与 mapping 请求层、公共壳层组件，以及 `EventsPage / EventDetailPage / RawEventsPage / MappingDebugPage / MappingRulesPage / MappingRuleDetailPage` 六个页面组件已从 `apps/web/src/App.tsx` 抽离到独立模块；同时 `智能指标洞察 / 接入源页 / 告警页` 复用的指标链 mock 数据与图表生成工具也已抽到独立模块，`connectors` 的读取与写回请求也已收口到模块层，后续可继续按页面和能力拆分页组件。
- 平台主表与治理表当前已基本统一到同一套表格规范和公共组件，但 `apps/web/src/App.tsx` 体积仍偏大，前端构建仍保留 Vite 大包体积 warning，后续仍需继续做页面拆分和代码切分。
- 当前最主要的未完成项仍然是：真实鉴权、真实组织/字段级权限、真实持久化、真实工单流转，以及 AI 能力从 mock/说明态进入真实服务化。
- 详细变更记录见下文 [最新开发进展（2026-04-21）](#最新开发进展2026-04-21)。

## 当前任务清单（2026-04-22）

### 已完成

- [x] 独立项目、方案蓝图、权限模型、事件模型、页面原型、数据库/API 草案等文档已建立完成。
- [x] 平台主壳、固定导航、顶部标题区、观察视角、账号菜单、品牌标识已完成。
- [x] 深浅色主题基础能力已落地，并已明确左侧导航壳固定深色。
- [x] `帮助与支持`、`工作台`、`智能指标洞察`、`智能告警研判`、`CMDB 拓扑分析`、`Incident 工单处置中心`、`事件接入治理`、`运营分析`、`IOT 行业场景`、`系统设置` 等一级工作面已具备演示能力。
- [x] `知识库` 已从命中说明页升级为知识工作面，已具备目录治理、文档治理、命中依据治理、正文治理、独立详情页与本地持久化能力。
- [x] 默认首页与登录后落地页策略已升级为前后端统一能力，前端已直接消费 `/preferences/me` 返回的 `UserPreferencesView`。
- [x] 平台主表与治理表已基本统一到同一套表格规范和公共组件，部分表格公共能力已从 `apps/web/src/App.tsx` 抽离。
- [x] 多租户前端 mock 已升级为可切换租户视角：总部账号可切换 `集团全量 / 总部 / 一厂 / 二厂 / 三厂 / 共享平台`，关键页面已按该视角做前端数据裁剪与无权限占位。
- [x] 二厂 / 三厂 / 共享平台 mock 数据已补齐到可演示级别，不再只依赖空态承接；当前已具备对应的告警、Incident 和 CMDB 样本。
- [x] `x-tenant-scope` 已接入前后端链路：关键接口、事件中心、接入源、映射治理与审计页当前已按租户 mock 视角统一裁剪，前端不再只依赖本地过滤。
- [x] 前端工程拆分已开始做增量落地：`事件接入治理` 的 fallback/mock 静态数据、事件共享常量、mapping 配置常量、事件详情与 mapping 请求层、公共壳层组件，以及 `EventsPage / EventDetailPage / RawEventsPage / MappingDebugPage / MappingRulesPage / MappingRuleDetailPage` 页面组件已从 `apps/web/src/App.tsx` 抽离；`智能指标洞察 / 接入源页 / 告警页` 共用的指标链 mock 数据与图表生成工具也已抽离，`connectors` 的读取与写回请求也已收口到模块层，后续可继续拆页面组件。

### 进行中

- [ ] 后端真实化替换：逐步把当前 mock 联动替换为真实 API、真实权限裁剪和真实持久化。
- [ ] 页面密度与层级继续收口：继续把剩余页面统一成横向大卡工作区，减少旧式说明页和散列小卡。
- [ ] 前端工程继续拆分：`apps/web/src/App.tsx` 仍然偏大，仍需继续做页面拆分、组件拆分和代码切分。

### 未完成

- [ ] 真实鉴权与账号体系。
- [ ] 真实多组织权限裁剪。
- [ ] 真实字段级权限过滤。
- [ ] 将当前多租户前端 mock 下沉到真实组织树、真实租户配置与后端裁剪接口。
- [ ] 真实数据库持久化。
- [ ] 真实工单流转与通知下发。
- [ ] AI 能力真实化：异常检测、预测性维护、根因排序、文本摘要与推荐服务。
- [ ] 事件治理深化：规则命中真实计算、调试回放真实联动、更多失败样本、标准事件到告警自动关联。
- [ ] CMDB 深化：更复杂拓扑关系、拓扑编辑、关系维护与图查询优化。
- [ ] 工单闭环深化：`Incident / Problem / Change` 真实流转、SLA、升级路径、通知编排、结论回写。
- [ ] 运营分析深化：更多治理指标、复盘模板、租户/组织级统计。
- [ ] 工程化补齐：独立 CI、Docker / Compose、本地开发脚手架、自动化测试补齐。

### 下一步优先级

1. `[最高]` 补完整 `规则 -> 调试回放 -> 标准事件 -> 告警` 的事件治理闭环。
2. `[高]` 把权限从“说明态”推进到“真裁剪”，按 `组织范围 -> 资源域 -> 字段级` 顺序落地。
3. `[高]` 推进真实后端接入，优先替换 `preferences / 事件治理 / 告警 / CMDB / Incident` 的 mock 数据与写回逻辑。
4. `[中]` 继续拆分 `apps/web/src/App.tsx`，缓解当前构建包体积 warning。

## 我的产品理解

这个平台的核心不是“AI 分析界面”，而是四个能力的闭环：

1. 统一接入多源监控、日志、事件与设备状态，形成标准化事件总线。
2. 维护可信 CMDB 和资源拓扑，把告警准确映射到设备、链路、站点、系统、服务和责任人。
3. 在拓扑和历史事件基础上做异常检测、去重压缩、关联分析和根因候选推荐。
4. 通过 ITIL 工单体系把事件转成 Incident / Problem / Change 的处理流，并推动到具体团队和个人。

平台要先保证“可观测、可关联、可路由、可闭环”，再逐步增加“预测、推荐、辅助处置”。如果一开始就把重点放在复杂 AI 模型，而 CMDB、事件标准化和责任归属不可信，系统会很快失去业务价值。

## 当前 CMDB 设计口径

当前项目将 CMDB 收敛为“轻量模型驱动 CMDB”，而不是只做固定资源读模型。

- 先定义模型：支持新建模型，定义模型名称、编码、资源域和说明。
- 再定义字段：每个模型下可定义字段名称、显示名和数据类型，首版先支持 `string / text / number / boolean / date / datetime / enum / json`。
- 再定义关系：模型与模型之间可配置多个关联关系，并允许按主链路维护默认展示路径。
- 再录入实例：实例必须归属于某个模型，字段表单由模型自动决定。
- 再维护实例关系：实例之间只允许使用模型已定义的关系，避免拓扑失控。
- 最后自动出拓扑：打开实例详情时，系统按模型关系和实例关系自动生成当前实例的拓扑关系与下钻入口。

首版刻意不做复杂版本管理、模型继承、脚本字段、图数据库和任意图查询 DSL，优先把“模型 -> 字段 -> 关系 -> 实例 -> 自动拓扑”这条主链做稳。

## 推荐技术路线

推荐采用“TypeScript 主平台 + Python 智能分析引擎”的双运行时架构：

- `apps/web`
  - React + TypeScript + Vite
  - Ant Design 作为企业后台基础组件
  - React Flow 或 AntV X6 用于拓扑和流程视图
- `apps/api`
  - NestJS + TypeScript
  - 负责鉴权、CMDB、事件中心、告警收敛、工单、通知、规则编排、对外集成
- `apps/ai-engine`
  - Python + FastAPI
  - 负责异常检测、预测性维护、根因候选排序、文本摘要和知识推荐

基础设施建议：

- OLTP 数据库：PostgreSQL
- 缓存 / 队列：Redis
- 时序与事件分析：ClickHouse
- 对象存储：MinIO 或云对象存储
- 异步任务：BullMQ
- 观测标准：OpenTelemetry
- 身份认证：企业 SSO / OIDC，首版可先用本地账号体系

## 架构原则

- 不要一开始上图数据库。第一版 CMDB 用 PostgreSQL 承载模型表、字段表、关系表、实例表和实例关系表即可。
- 不要一开始做“全自动修复”。先做建议、确认、工单闭环，再做受控自动化。
- 不要让 AI 直接主导工单流转。AI 只能给建议、打分、摘要和候选根因。
- 先把事件收敛和责任路由做准，再做预测性维护和复杂 RCA。
- 所有 AI 输出都要可解释，至少保留输入证据、关联链路和置信度。

## 前端设计原则

- 对于承载说明、入口、标签、步骤、角色信息的卡片型内容，桌面端默认采用横向栅格排布，优先服务“扫读”和快速定位。
- 只有在长文本、时间线、明细阅读、长表单等阅读型场景下，才使用纵向单列布局。
- 移动端不强行维持横排，允许自然折叠为单列，但桌面主视图应优先保持横向信息结构。
- 页面评审时，默认先判断“这页是否属于信息型卡片页”；若是，应优先按横向排布设计，而不是纵向堆叠。
- 新开发的前端功能默认必须同时考虑深色模式与浅色模式，不能只在单一主题下验收后提交。
- 左侧导航壳层固定为深色体系，不参与右侧业务内容区的主题切换；左下 `帮助与支持 / 主题模式` 等导航附属工具位应始终沿用深色导航壳样式。
- 右侧业务内容区及其全局控制区仍需考虑深浅色模式，但不能把内容区主题直接套到左侧深色导航壳层上。

## 建议实施顺序

1. 做统一事件模型、CMDB 模型定义底座、责任人模型。
2. 落地 CMDB 模型字段、模型关系、实例录入和实例关系维护。
3. 打通告警接入、去重压缩、CMDB 关联、责任人路由。
4. 落地 Incident 工单流、通知流和处置回写。
5. 再增加拓扑 RCA、异常检测和预测能力。
6. 最后再做知识助手、自动化处置编排、变更风险分析。

## 仓库结构

```text
AutoOps-IOT/
├── AGENTS.md
├── README.md
├── .gitignore
├── .npmrc
├── package.json
├── package-lock.json
├── tsconfig.base.json
├── apps/
│   ├── web/
│   ├── api/
│   └── ai-engine/
├── packages/
│   └── shared/
├── docs/
│   ├── product-vision.md
│   ├── architecture.md
│   └── implementation-roadmap.md
├── scripts/
├── infra/
│   └── docker/
└── output/
```

## 当前初始化状态

- [x] 创建独立项目目录
- [x] 生成基础文档和工程骨架
- [x] 输出第一版产品理解、技术架构和实施路径
- [x] 完整阅读腾讯文档并重做整体方案
- [x] 生成最新版可使用方案主文档
- [x] 细化统一事件模型、权限模型和告警映射设计
- [x] 细化权限策略表达、CMDB 字段字典和页面原型说明
- [x] 细化 API、数据库表结构和前端路由清单
- [x] 收敛第一阶段 MVP 开发任务树
- [x] 固化 Agent Team 并行开发执行方案
- [x] 初始化依赖清单与首个可运行服务骨架
- [ ] 建立独立 CI、Docker 与本地开发脚手架
- [ ] 启动第一阶段模块开发

## 最新开发进展（2026-04-21）

### 当前状态摘要

- 当前项目已具备可演示的前端工作区，`web` 与 `api` 可本地启动，核心主链页面已能覆盖 `指标 -> 事件 -> 告警 -> CMDB -> Incident -> 知识 -> 运营分析` 的演示路径。
- 默认首页与登录后落地页策略已从前端临时判断升级为前后端统一能力：后端 `/preferences/me` 当前会返回 `UserPreferencesView`，前端已直接消费 `resolvedLandingPage / availableLandingPages / recommendedLandingPageReason`。
- `系统设置 -> 个人偏好` 当前已具备更完整的入口治理能力：可显示当前账号可访问的落地页候选、系统推荐入口、推荐原因，以及越权回退提示。
- `知识库` 当前已从命中说明页升级为知识工作面，已具备目录治理、文档治理、命中依据治理、正文治理、独立详情页与本地持久化能力。
- `CMDB` 当前已进入“轻量模型驱动”工作面阶段，模型、字段、关系、实例、实例关系、路径化拓扑和关系治理链路都已有 mock 能力与前端承接页面。
- 平台主表与治理表当前已基本统一到同一套表格规范和公共组件，但 `apps/web/src/App.tsx` 体积仍偏大，前端构建仍保留 Vite 大包体积 warning，后续仍需继续做页面拆分和代码切分。
- 当前最主要的未完成项仍然是：真实鉴权、真实组织/字段级权限、真实持久化、真实工单流转，以及 AI 能力从 mock/说明态进入真实服务化。

### 一、默认首页与入口策略

- 后端 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 与共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 当前已把默认首页策略正式下沉到接口层：`GET/PUT /preferences/me` 不再只返回裸 `UserPreferences`，而是统一返回 `UserPreferencesView`，当前已补入 `preferences / recommendedLandingPage / resolvedLandingPage / preferredLandingPageAllowed / resolutionSource` 五类字段；这样前端不需要再自行猜测“用户想去哪里、系统建议去哪里、当前是否已越权”，后续如果接真实权限中心，也可以继续沿用同一返回结构；
- 后端 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 与前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把“默认首页”候选项和推荐说明一起下沉到接口层：`UserPreferencesView` 现已新增 `availableLandingPages` 与 `recommendedLandingPageReason`，`系统设置 -> 个人偏好` 当前会直接展示后端返回的可选落地页、系统推荐入口和推荐原因，不再在前端单独维护一份候选列表与解释文案；这样后续如果总部、子厂、外包值班员的入口策略再细分，只需改后端返回即可；
- 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已开始直接消费这套后端入口视图：根路径 `/`、登录成功跳转、以及登录页回跳优先读取接口返回的 `resolvedLandingPage`；`系统设置 -> 个人偏好` 当前也会显示“系统推荐入口 / 当前实际落地页”，若用户自定义入口已超出权限范围，会在页内显示显式告警横幅，不再只是在内部静默回退；
- 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把“默认首页”从简单重定向升级为统一入口策略：已新增 `landingPageOptions / getRecommendedLandingPage() / resolveLandingPage()`，现会按 `个人偏好优先 -> 角色/组织推荐 -> 权限范围兜底` 三层顺序解析登录后落地页；根路径 `/`、登录成功后的跳转、以及已登录用户回到 `/login` 时的回跳当前都已复用同一套规则，避免不同入口各自写死跳转目标；
- 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把这套入口策略同步补到 `系统设置 -> 个人偏好`：默认落地页下拉框现只展示当前账号有权限访问的候选页，并会显式标出当前角色的“系统推荐”入口；这样总部账号与厂区值班账号即使都能手动改入口，也能看清系统默认建议，不再只靠 README 或口头约定理解进入路径；
- 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已补齐根路径 `/` 的默认落地逻辑：已新增根路由重定向，优先跳转到当前用户偏好中的 `defaultLandingPage`，若偏好尚未加载则回退到 `/dashboard`；这样本地启动后直接打开 `http://localhost:3100/` 不会再落到平台壳层里的 `404 页面不存在`；

### 二、前端工程收口

- 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与新增的 [apps/web/src/components/table-tools.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/components/table-tools.tsx) 当前已继续做一轮低风险工程收口：已把 `ColumnSettingsPopover / TableToolbar / TablePagination / TableShell / useTablePagination` 从超大体积的 `App.tsx` 中抽离到独立公共模块，现有知识、告警、Incident、CMDB、事件治理与运营分析表格仍继续复用同一套行为；这样后续如果继续拆分页级组件或为主表接真实 API，不需要再在 1.7 万行单文件里同时改公共壳和业务视图；

### 三、知识库工作面

- 已继续把 `知识库` 从“命中说明页”升级为更接近真实运维知识中心的首页工作面：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把原先手写的 `knowledgeOverviewCards / knowledgeRuleHits / knowledgeDocumentMap` 收口为共享知识 mock 结构：已新增 `knowledgeCategories / knowledgeDocuments / knowledgeDocumentPreviews / knowledgeBindings / knowledgeHitRecords` 五类前端共享数据，并通过 `buildKnowledgeLibraryDocumentRecord()` 统一组装目录路径、预览内容、绑定关系和命中记录，为后续让告警、Incident 与 CMDB 共用同一套知识主数据打底；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续重做 `/knowledge/library` 首页：顶部新增 `Knowledge Operations Center` 主大卡与 `文档总数 / 应急预案 / 规则绑定 / 近 24 小时命中` 总览卡；中部则改成 `规则命中推荐带 + 左侧目录树 + 右侧搜索筛选 / 文档表格 / 阅读区` 的三层结构，不再把整页主体都交给“告警命中卡片”；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已补入 `上传知识文档` 二级面板，支持选择目录、文档类型、标签、摘要和文件占位信息，并把新增文档直接写入当前共享 mock 数据；文档表格也已补齐 `预览 / 下载 / 编辑 / 删除` 操作和 `列设置` 勾选区，当前支持按 `文档名称 / 目录 / 类型 / 标签 / 关联规则 / 维护团队 / 更新时间 / 适用业务 / 操作` 控制展示列；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已新增独立知识详情路由 ` /knowledge/library/:id `，并抽出 `KnowledgeDocumentDetailView` 作为首页右侧阅读区与详情页共享的阅读组件；事件治理、告警详情、Incident 详情和页面内推荐入口中的主要知识跳转当前已优先改为直达单篇文档，而不是只能依赖首页 `#hash` 定位；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把“用户新增的 mock 知识文档与预览内容”落到本地存储，保证首页上传的新文档也能继续进入独立详情页，不会因为切换路由就只认内置示例数据；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已新增独立目录治理页 ` /knowledge/categories `：页面采用 `左侧目录树 + 右侧编辑区` 结构，当前支持新增一级目录、新增子目录、目录上移/下移、删除、导入/导出 JSON，以及维护 `目录名称 / 编码 / 说明 / 默认维护团队 / 默认标签 / 允许文档类型`；知识首页中的 `目录维护 / 查看目录治理` 入口当前已改为直接跳转到该治理页；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把知识目录配置改为本地持久化状态，目录维护页保存后的排序和目录名变更会继续影响知识首页与单篇知识详情页的目录路径展示，不再只是静态常量；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把知识首页表格中的 `编辑` 从提示态改为真实可保存的元数据编辑面板：支持修改文档名称、所属目录、文档类型、标签、摘要、适用业务和适用模型；保存后会同步更新知识首页表格、右侧阅读区和 `/knowledge/library/:id` 独立详情页，避免出现“列表已改、详情仍旧”的两套状态；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把文档主数据也收口到本地持久化状态，后续继续做规则绑定编辑、文档版本或预览内容治理时，可以直接在这套状态上扩，不必再临时拼接静态常量与用户新增文档两套来源；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把知识文档的 `命中依据` 从只读展示升级为可编辑面板：支持分别维护 `关联规则 / 标签 / 关键词 / 业务系统 / 适用模型 / 责任团队` 六类绑定；表格 `绑定` 按钮和右侧阅读区 `编辑命中` 当前都会打开同一治理面板，保存后会同步影响文档详情中的命中依据列表、首页统计中的规则绑定数，以及推荐带里展示的命中原因摘要；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把知识绑定关系也纳入本地持久化状态，后续继续扩规则命中治理或接后端接口时，不需要再回到最初那组静态 `knowledgeBindings` 常量单点改值；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把知识文档正文内容纳入治理：表格 `内容` 按钮与右侧阅读区 `编辑内容` 入口现可直接维护 `文档预览 / 建议先核对 / 处置步骤 / 判断依据 / 风险提示 / 附件` 六块内容；保存后首页右侧阅读区与 `/knowledge/library/:id` 独立详情页会读取同一份更新后的 preview 状态，不再只认内置 mock 文本；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把 `告警详情 / 事件详情 / Incident` 里的知识入口拆成“阅读态 + 治理态”双入口：新增 `getKnowledgeWorkbenchLink()` 并让 `/knowledge/library?mode=bindings#文档ID` 自动打开知识首页中的 `命中依据` 治理面板；这样从告警的 `治理命中规则`、事件治理联动里的 `治理知识命中`、以及 Incident 处置链里的 `治理命中规则` 进入时，会直接落到现有知识工作台，而不是再额外新增一套治理页面；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把独立知识详情页从“阅读终点”补成“阅读 + 回治理工作台”的闭环：页头新增 `进入知识治理`，文档动作区新增 `治理元数据 / 治理命中 / 治理内容` 三个直达入口，统一复用 `/knowledge/library?mode=...#文档ID` 深链，不再要求用户从单篇详情返回首页后再手动找对应治理面板；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续重排知识库首页的信息权重：`规则命中推荐` 已压缩成首屏横向推荐带，`网关连接池争抢排查手册` 已抽成独占一行的示例大卡；主工作区则改成 `左侧文档分类 / 右侧文档列表` 的同高双栏，左侧强化 `一级目录说明 + 二级标签` 的差异，右侧列表补入 `序号 / 每页 10-20-50 条 / 横向滚动 / 独立纵向滚动 / 上一页-下一页`，不再让首页继续同时承载重型阅读区与列表浏览区；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续拉开知识库左侧 `一级目录` 与 `二级标签` 的视觉层级：一级目录现已补入独立 `图标位 / 英文眉题 / 左侧色带 / 强化标题行`，例如 `Emergency / Troubleshooting / Experience / Standard` 四类会按不同语义色区分；二级目录继续保持轻量标签式按钮，不再与一级目录抢主视觉，页面阅读时能更直观看出“一级是分类、二级是细分标签”；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已开始固化一版平台主列表的操作列基线：知识文档表当前已把操作列从 6 个换行按钮收成 `查看 / 编辑 / 删除 / 更多` 的单行横排，`下载 / 绑定 / 内容` 已下沉到 `更多` 浮层里；这样表格行高不再因为操作列自动换行而被拉高，后续可把同样的单行操作列、横向滚动容器、分页和列设置规则逐步复用到告警、Incident、CMDB 等主列表页；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已把这套主列表规范继续迁到 `CMDB 实例列表`：运行态实例表现已补入 `序号 / 列设置 / 每页 10-20-50 条 / 横向滚动容器 / 上一页-下一页`，并把操作列固定为单行横排；这样 `CMDB` 列表在桌面端终于不再是“单张大表无分页”，而是和知识文档表开始共享同一类浏览型表格体验；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把同一套主列表规范迁到 `告警列表`：表格现已补入 `序号 / 列设置 / 每页 10-20-50 条 / 上一页-下一页 / 横向滚动容器`，并保留“点标题进入详情”作为主动作；这样告警列表不再只是静态长表，而开始和知识、CMDB 主列表共享一致的浏览与阅读节奏；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把这套主列表规范迁到 `Incident 列表`：表格已补入 `序号 / 列设置 / 每页 10-20-50 条 / 上一页-下一页 / 横向滚动容器`，并保留 `ID` 深链进入详情作为主动作；至此知识文档、CMDB 实例、告警列表、Incident 列表这四张核心主列表都已进入同一类表格口径，后续可再按优先级逐步扩到模型字段、模型关系和同步源等治理型表格；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已统一压缩已迁移主表的 `序号列` 宽度：新增 `table-index-head / table-index-cell` 后，知识文档、CMDB 实例、告警、Incident 及模型字段表的序号列都已收敛为只承载数字的窄列，不再占用过多横向空间；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已开始把同一套治理表格规范继续迁到 `模型字段表`：字段表已补入 `序号 / 每页 10-20-50 条 / 上一页-下一页`，并继续保留现有 `列设置 + 字段筛选`；这样模型字段治理终于不再是“单个长表一次性铺完”，而开始和前面的主列表共享相近的浏览节奏；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把同一套治理表格规范迁到 `CMDB 同步源列表`：同步源区已从卡片网格改成 `序号 / 列设置 / 每页 10-20-50 条 / 上一页-下一页 / 横向滚动容器` 的治理型表格，保留上方同步策略说明和新增面板不变；这样 `CMDB 对接` 页终于也开始共享和主列表一致的浏览节奏，而不是继续停留在“只看卡片摘要”的状态；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已把 `列设置` 交互从“整块平铺勾选区”收口为统一的紧凑小框：现已新增公共 `ColumnSettingsPopover`，支持 `勾选列 / 显示全部 / 恢复默认`，知识文档、CMDB 实例、告警、Incident、模型字段、同步源等已迁移表格当前都改用这套紧凑交互，不再把所有列开关长时间铺在表格上方；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把同一套表格规范迁到 `智能指标洞察` 的 `业务系统列表` 与 `事件接入治理` 的 `标准事件结果`：两张表当前都已补入 `序号 / 列设置 / 每页 10-20-50 条 / 上一页-下一页 / 横向滚动容器`，并开始按 `紧凑列 / 内容列` 做宽度收缩；例如状态、严重度、资源域、联动入口等短列会自然收窄，标题、AI 判断、前置信号、事件类型等文字列允许换行，不再强行平均切宽；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把平台里最后三张残留的原生表 `事件接入治理 -> 原始事件`、`运营分析 -> 责任域分布`、`系统设置 -> 审计日志壳` 全部收进统一表格规范：三张表现已补齐 `序号 / 列设置 / 每页 10-20-50 条 / 上一页-下一页 / 横向滚动容器`，并按 `紧凑列 / 内容列` 重新分配宽度；至此 `apps/web/src/App.tsx` 内已不再保留旧式裸 `data-table`，平台主列表与治理表的浏览节奏已统一到同一套口径；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续收口高频表格的 `操作列`：`知识文档`、`CMDB 实例列表`、`模型字段表` 现已统一改为公共 `table-row-actions` 单行操作组，并把操作头/单元格一并压回紧凑列宽；这样桌面端即使列较多，也不会因为操作按钮自动换行把单行高度继续拉高；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把两类“非标准操作列”一并收口进同一套表格口径：`智能指标洞察 -> 业务系统列表` 的 `查看详情` 单元现已改为紧凑单行入口，`事件接入治理 -> 标准事件结果` 的 `联动` 单元也已从普通 `inline-actions` 改为公共 `table-row-actions`；同时表格工具栏当前已补入更稳定的响应式规则，窄宽下 `列设置 / 每页数量 / 摘要` 会按纵向顺序展开，不再挤在同一行互相抢空间；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把表格公共壳往组件层收口：已新增 `TablePageSizeSelector / TableToolbar / TablePagination` 三个轻量公共组件，并优先接入 `原始事件 / 业务系统列表 / 标准事件结果 / CMDB 实例表 / 告警列表 / Incident 列表 / 运营分析责任域分布 / 审计日志` 这 8 张主表；这样后续继续扩展统一表格规范时，不必再逐页复制 `列设置 + 每页数量 + 摘要 + 分页按钮` 整段 JSX；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把剩余治理型表格并入同一套公共壳：`知识文档表`、`模型字段表`、`CMDB 同步源表` 现也已改用 `TableToolbar / TablePagination`；这样平台里已经完成统一的主表与治理表，当前都可以复用同一套 `列设置 + 每页数量 + 摘要 + 分页` 组件，不再分成两套写法；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把表格最外层滚动壳和最小宽度策略统一为公共能力：已新增 `TableShell` 以及 `table-shell / table-shell-scroll-y / table-min-1040 / table-min-1120 / table-min-1360`，并接入告警、Incident、事件、CMDB、知识、审计、运营分析等主表与治理表；这样各表不再各自手写一层横向滚动容器，只保留差异化外观和所需的宽度级别；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把最重复的分页状态抽成 `useTablePagination`：`原始事件`、`智能指标洞察业务系统列表`、`标准事件结果`、`告警列表`、`Incident 列表` 这 5 张高频主表当前已改为共用同一套 `page / pageSize / totalPages / pagedItems / pageStart / pageEnd` 逻辑，不再逐页手写 `Math.ceil + slice + 区间计算 + 越界修正`；后续继续扩到 `CMDB / 模型字段 / 同步源 / 审计` 时，可直接沿用这套 hook；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续优化 `CMDB 实例详情 -> 拓扑总览` 的边标签显示：原先所有关系文案都压在连线中点，当前已新增 `getTopologyEdgeLabelParts / getTopologyEdgeLabelPosition`，将关系文案拆成连线两侧的小标签，例如 `依赖 / 下游`、`承载 / 应用`、`写入 / 下游` 分别落到边两侧，并通过文本描边提升在浅深色背景下的可读性；这样同区域内多条边同时显示时，不再都挤在同一个中点位置上；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `knowledge-operations-lead / knowledge-library-shell / knowledge-directory-panel / knowledge-toolbar / knowledge-column-settings / knowledge-list-table / knowledge-table-actions` 等样式，承接新的目录树、工具栏、知识表格和阅读区布局，同时保留移动端单列收缩；
  - 现有 `告警详情 -> 查看命中知识` 与 `Incident -> 进入知识预案` 入口当前继续兼容 `#hash` 深链，不会因为本轮首页重构和治理态直达而打断既有跳转路径；
- 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过；仍保留 Vite 大包体积 warning，后续可与知识详情独立路由一起再做代码切分。

### 四、CMDB 工作面与模型驱动能力

- 已继续把 `CMDB` 前端剩余的静态上下文治理信息收口到后端共享 mock 数据源：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把 `CMDB` 列表页的 `业务主链优先` 视图前移为“先判断、再治理”的阅读顺序：每条 `MES / QMS` 主链在横向链路卡下方新增一张独占一行的 `主链补齐摘要` 大卡，直接展示 `节点完成度 / 首个缺口 / 建议从哪个实例进入判断`；若当前主链结构已完整，则自动切换为“优先判断最高风险节点”的摘要，不再强迫用户先点进详情页才能知道先看哪一段；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把 `CMDB` 实例详情里分散的补链推荐逻辑收口为共享 helper：`主链方向命中 / 同组织 / 同责任团队 / 告警 / Incident / 最近变更 / 拓扑风险` 的加分与推荐原因，已统一通过 `buildRankedRelationTarget / formatRecommendationReasons / formatRelationTargetSummary` 生成；这样 `推荐补链目标` 摘要卡、`绑定相邻实例` 的推荐说明和关系约束区不再各自手写一套文案，后续继续调推荐权重时可以单点收口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把 `业务系统链视图` 的下一跳建议、`当前已绑定关系` 卡中的下一跳建议，以及 `绑定相邻实例` 候选卡里的推荐原因列表统一改为共享渲染 helper 输出：`renderRecommendedTargetCaption / renderRecommendationReasonBadges` 已接管“推荐目标标题 + 推荐原因 badge 列表 + 空态文案”这三种重复展示，后续如果继续调词或补标签，不必再逐段找 JSX 改三遍；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把 `CMDB` 实例详情里的 `拓扑总览` 从“固定点位 + 整图平移”升级为“稳定默认布局 + 节点级微调”：
    默认打开时会先按资源类型回到稳定泳道形态；
    当前已支持单节点拖动重排，同时保留整图拖拽；
    已新增 `关键标签 / 全部标签 / 隐藏标签 / 重置布局` 工具条，用于控制关系文字重叠与快速回到默认视图；
    右下角节点信息卡也已增强为节点快照，当前会直接显示组织、资源域、责任团队、责任角色、告警 / Incident 数、最近变更，并补入 `查看该资源 / 进入实例治理` 等动作入口，减少在拓扑与实例页之间来回切换的成本；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续压缩 `CMDB` 推荐区的视觉层级：`推荐补链目标` 摘要卡、路径卡里的 `下一跳补链建议`、已绑定关系卡里的 `下一跳建议`、以及 `绑定相邻实例` 候选卡，当前都已改成“首层只展示结论 + 1 行 lead 文案 + 动作，推荐依据下沉到 `查看推荐依据` 可展开区”的结构，避免首屏同时铺满 badge 和长说明，值班阅读顺序更接近“先判断，再展开证据”；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续重排 `关系治理工作台`：新增 `已绑定关系 / 待补关系 / 当前优先目标` 顶部摘要，主列聚焦 `当前已绑定关系` 的链路现状与下一步建议，右侧次级列再承接 `绑定相邻实例` 与 `当前关系约束`；候选目标卡也已从双列收成单列，阅读顺序更稳定，减少“现状阅读”和“修改动作”同屏互相抢焦点的问题；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把实例详情里的 `治理与维护` 做更明确的权重分层：顶部新增 `实例概览 / 关系治理 / 字段治理` 三张摘要卡，编辑表单前补入只读维护摘要，`删除实例` 已从主操作行中下沉到单独的高风险区；这样页面阅读顺序更接近“先看治理状态，再决定是否编辑，最后才执行删除”等高风险动作；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续压缩 `资源字段与可见性`：字段区已改为 `关键字段优先 + 其余字段折叠` 的结构，当前会按 `可见性 / 名称 / 编码 / 责任 / 环境 / 网络 / 资产标识` 等轻量规则自动提取优先字段直出，其余字段下沉到 `查看其余字段与权限说明` 折叠区，减少全量台账平铺带来的阅读噪音；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续收口 `模型目录 / 单模型维护` 的入口边界：单模型维护页头已移除和页内 tab 重复的 `字段治理 / 关系治理 / 删除当前模型` 等按钮，只保留 `回模型目录 / 查看实例 / 字段类型参考`；新增字段、新增关系和删除模型动作已下沉到概览区的 `治理动作` 卡里，减少“同一能力在页头、概览区和治理页重复出现”的问题；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把 `模型目录` 拉开主次层级：目录页新增独占一行的 `MODEL DRIVEN CMDB` 大卡，统一承接“为什么在这里 / 当前模型总量 / 新建模型 / 查看实例”等主入口；已有模型继续保留并排小卡列表，专门负责进入单模型维护，整体更贴近“主入口一张大卡、已有模型小卡并排”的阅读方式；
  - 共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `CmdbResourceContext / CmdbOwnerSummary / CmdbRecentChange` 等上下文结构，开始统一 `ownerSummary / relatedAlerts / relatedIncidents / recentChanges / fieldAccessNotes / topologyHint` 这些列表与详情页都在使用的上下文字段；
  - 后端已新增 [apps/api/src/mock/view/cmdb/context.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/cmdb/context.ts)，当前会基于共享 `CMDB` 实例、业务系统链、告警详情变更记录、Incident 挂接关系与字段可见性规则，动态生成实例上下文；
  - 后端 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `GET /cmdb/contexts` 与 `GET /cmdb/instances/:id/context`，并按当前登录用户的组织范围过滤可见 `alert / incident`，避免前端继续依赖大块手写 `cmdbContextMap / cmdbListContextMap`；
  - 共享业务链 helper [apps/api/src/mock/core/business-chains.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/business-chains.ts) 已新增 `getBusinessChainResourceIds()`，用于统一把 `业务系统 / 服务 / 主机 / 中间件 / 数据库 / 作业` 归并到同一条真实链路资源集；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已新增 `fetchCmdbContexts / fetchCmdbContext`，`CMDB` 列表页、业务链治理卡和实例详情页会优先读取后端上下文接口，再回退到本地动态推导或旧静态映射，确保过渡期页面不回退；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续删掉旧的 `cmdbContextMap / cmdbListContextMap` 主流程依赖，改为统一通过 `buildCmdbListContextFromResourceContext / getFallbackCmdbResourceContext / getFallbackCmdbListContext` 派生列表卡片、业务链治理卡与详情拓扑风险文案；这两块旧静态 map 已不再参与运行期主阅读流；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把实例详情中 `绑定相邻实例` 的候选排序接入共享上下文：除了原有的主链方向、同组织、同责任团队外，现在还会叠加候选实例的 `alert / Incident / 最近变更 / topologyRisk` 权重，并直接在推荐说明里展示前 3 条推荐原因，减少值班时只能看排序、看不出排序依据的问题；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把这些推荐结果从“下拉框里的隐式排序”提升为“显式候选卡片”：在 `绑定相邻实例` 表单下方新增推荐候选卡带，直接展示目标实例、风险状态、评分、推荐原因，并支持一键选中或跳转查看目标资源，减少值班时在长下拉列表里反复比对的成本；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把推荐能力前推到 `当前已绑定关系` 卡片里：每张关系卡都会基于所属路径组识别第一条待补关系，并给出 `下一跳建议`、推荐目标和一键带入动作，直接告诉值班人员“当前这条链还缺哪一跳”，避免只看到现状而不知道下一步该补什么；
  - 已继续对上述关系治理增强做一轮检修修正：前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已让 `带入下一跳` 明确退出已有“编辑绑定”态并清空旧反馈，避免把“补新关系”误操作成“修改旧关系”；同时已为候选实例评分增加按关系定义的本地缓存，减少同一轮渲染里重复执行多次 `filter / map / sort` 带来的关系工作台性能损耗；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把这套 `下一跳建议` 从治理区同步透出到上方 `业务系统链视图`：每条路径卡现在都会直接显示“当前缺哪一跳、推荐谁来补、为什么推荐它”，并支持一键带入下方绑定区；这样路径阅读区和关系治理区终于使用同一套补链提示，不再上下各说各话；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把补链提示前移到实例详情首屏：新增 `路径完成度 / 首个待补路径 / 推荐补链目标` 三张摘要卡，让值班人员不滚动到路径卡或治理区，也能先看到当前主链完成度和最优先待补缺口；
- API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充 `CMDB` 上下文 builder 与组织隔离用例，覆盖“共享告警/工单引用 + 字段可见性 + 一厂视角过滤”的最小闭环；
- 已再次执行 `npm run test --workspace @autoops-iot/api` 与 `npm run build --workspace @autoops-iot/web`，当前 API 测试 `45/45` 全通过，前端构建通过；仍保留 Vite 大包体积 warning，后续可再做代码切分。

### 五、共享 Mock / Core / Observability 底座

- 已继续把 `告警 / 工单` 从“手写资源名称”推进到“引用共享资源与团队 ID”的 mock 结构：
  - 后端已新增 [apps/api/src/mock/domain/alerts.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/domain/alerts.ts) 与 [apps/api/src/mock/domain/incidents.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/domain/incidents.ts)，当前开始以 `rootResourceId / assignmentTeamId / primaryResourceId / orgId` 作为告警与工单的共享引用事实；
  - API mock [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 当前已改为先从 Domain 记录层 hydrate 出 `alerts / incidents` 视图，再继续对前端输出原有 `rootResourceName / assignedTeamName / assignmentGroup` 等展示字段，保证现有页面接口 shape 不变；
  - `createIncidentFromAlert` 当前已不再直接绕开共享记录层拼临时对象，而是先写入 `incidentRecords`，再同步 hydrate 为 `IncidentSummary / IncidentDetail`，为下一轮事件、知识和运营分析引用同一套主数据打底；
  - 后端已新增 [apps/api/src/mock/domain/events.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/domain/events.ts)，当前事件 mock 也开始收口为共享记录层，并优先引用 `primaryResourceId / businessSystemId`，再由 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) hydrate 为 `EventSummary / EventDetail`，保证事件页与事件详情页接口 shape 保持不变；
  - `observability.ts` 当前已去掉事件详情对数组下标的隐式依赖，改为按 `eventId` 组装 summary，便于后续继续扩展 mock 事件而不把详情映射顺序打乱；
  - [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 当前已进一步补入统一名称解析 helper，并开始以 `buildEventDetailBase / buildIncidentDetailBase` 收口详情视图组装，为下一轮继续拆分 alert / incident / event view builder 做准备；
  - [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 当前已继续新增 `buildAlertDetailBase / buildRelatedMappingChanges / buildResourceMatch`，开始把告警详情基础壳、调试回放里的规则历史映射和资源匹配视图统一到可复用 builder，减少后续拆 view 层时的重复代码；
  - [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 当前已继续把默认 `mappingDebugTrace` 收口为 `buildDefaultMappingDebugTrace()`，并让 `createIncidentFromAlert` 复用 `buildIncidentDetailBase` 生成工单详情壳，减少默认调试样本和新建工单的手写拼装；
  - [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 当前已继续把 `event / alert / incident` 详情里的 `evidence / topology / auditClues / recommendedRunbook / operatorNotes` 等块状数据收口到轻量 builder，主文件开始从“整页静态对象”转为“基础壳 + 片段拼装”；
  - 后端已新增 [apps/api/src/mock/view/observability/builders.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/builders.ts)，当前把 `名称解析 / summary hydrate / detail base / mapping debug / 详情片段 builder` 正式下沉到 `view` 目录；[apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 继续保留对外 mock façade 与运行时写路径；
  - 后端已新增 [apps/api/src/mock/view/observability/static-data.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/static-data.ts)，当前把 `mappingRules / connectors / rawEvents / mappingDebugSamples / mappingRuleHistory` 的初始展示数据从主文件中抽离出来；[apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 仅在启动时克隆这些初始载荷，继续承接运行期可变注册表；
  - 后端已新增 [apps/api/src/mock/view/observability/details.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/details.ts) 与 [apps/api/src/mock/view/observability/debug-traces.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/debug-traces.ts)，当前把 `event / alert / incident` 详情静态视图和 `sample-001 / 002 / 003` 的调试回放分支都从主文件中抽离出来；[apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 现在主要负责导入 summary、history、audit 与运行时可变状态，再调用 view builder 输出最终 mock 视图；
  - 后端已新增 [apps/api/src/mock/view/sessions/static-data.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/sessions/static-data.ts) 与 [apps/api/src/mock/view/sessions/builders.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/sessions/builders.ts)，当前把演示账号凭据、菜单矩阵、资源域范围、主题偏好与 `UserSession / FieldVisibilityState` 组装逻辑从主文件中拆出；[apps/api/src/mock/sessions.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/sessions.ts) 继续保留登录校验、用户态解析与对外 façade，便于后续把团队、权限与组织范围继续接到共享 Core 层；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充默认 mapping debug trace、新建 Incident 详情 root resource hydrate，以及 `alert / event` 详情块状区在 builder 化后仍保持可读数据的用例，覆盖“基础壳与片段 builder 并存”下的最小闭环；
  - 已再次执行 `npm run test --workspace @autoops-iot/api`，当前 API 测试 `38/38` 全通过。

- 已开始把平台 mock 数据向“共享 Core 层”迁移，先落 `CMDB / 组织 / 团队 / 路径组` 的统一数据源：
  - 后端已新增 [apps/api/src/mock/core/types.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/types.ts)、[apps/api/src/mock/core/orgs.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/teams.ts)、[apps/api/src/mock/core/users.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/users.ts)、[apps/api/src/mock/core/path-groups.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/path-groups.ts) 与 `CMDB` 核心对象文件，开始沉淀跨模块共享的主数据；
  - 后端已新增 [apps/api/src/mock/core/cmdb-models.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-models.ts)、[apps/api/src/mock/core/cmdb-model-fields.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-model-fields.ts)、[apps/api/src/mock/core/cmdb-model-relations.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-model-relations.ts)、[apps/api/src/mock/core/cmdb-instances.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-instances.ts)、[apps/api/src/mock/core/cmdb-instance-relations.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-instance-relations.ts)，把原先散落在 `cmdb.ts` 里的模型、字段、关系、实例与实例关系抽成共享 Core 层；
  - 后端已新增 [apps/api/src/mock/core/business-chains.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/business-chains.ts)，当前把 `业务系统 -> 应用主机 -> 数据库 -> 主责团队 / 协同团队 / 值班人` 收口为共享业务链主数据；[apps/api/src/mock/domain/alerts.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/domain/alerts.ts)、[apps/api/src/mock/domain/events.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/domain/events.ts)、[apps/api/src/mock/domain/incidents.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/domain/incidents.ts) 与 observability 的 detail/debug builder 已开始优先从这套链路事实 hydrate，而不是各自手写一份 MES 演示链信息；
  - [apps/api/src/mock/core/business-chains.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/business-chains.ts) 当前已继续补入 `资源名 / 团队展示名` helper；[apps/api/src/mock/view/observability/static-data.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/static-data.ts)、[apps/api/src/mock/view/observability/details.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/details.ts)、[apps/api/src/mock/view/observability/debug-traces.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/debug-traces.ts) 与 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已继续用这套 helper 生成 `资源名 / 路由团队 / 值班提示 / 审计目标名` 等展示文案，减少后续扩第二条业务链时的复制改字工作量；
  - 后端当前已继续补入第二条共享业务链 `QMS 质量追溯系统`：新增 `cmdb-biz-002 / cmdb-host-002 / cmdb-db-002` 与对应实例关系、质量平台组和二厂质量保障组；[apps/api/src/mock/domain/alerts.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/domain/alerts.ts) 已新增 `alert-003`，[apps/api/src/mock/domain/events.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/domain/events.ts) 已新增 `evt-2010`，并在 [apps/api/src/mock/view/observability/details.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/details.ts) 中补齐最小 `event detail / alert detail`，用于验证当前共享链路结构不只适配 MES 一条业务链；
  - [apps/api/src/mock/view/observability/static-data.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/static-data.ts) 当前已继续新增 `sample-004 / raw-evt-1010`；[apps/api/src/mock/view/observability/debug-traces.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/debug-traces.ts) 已新增 `QMS 查询延迟样本` 的调试回放分支，当前第二条业务链也可以完整演示 `接入 -> 字段映射 -> 资源匹配 -> 责任路由 -> 指标派生告警` 这条调试主链；
  - [apps/api/src/mock/core/cmdb-models.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-models.ts) 当前已把模型 `instanceCount` 从手写常量改为按共享 `CMDB` 实例数据动态计算，避免后续继续扩业务链时模型摘要数量失真；
  - 后端已新增 [apps/api/src/mock/domain/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/domain/cmdb.ts)，当前把 `模型/字段/关系/实例` 删除前的约束校验，以及 `instanceCount / fieldCount / relationCount` 刷新逻辑从 façade 中继续下沉，避免 [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 同时承担“接口编排 + 领域规则 + 视图组装”三种职责；
  - API mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 当前已退成 facade：对外函数名和返回 shape 暂不改，但内部已从共享 Core 层读取 `CMDB` 主数据，便于下一轮让 `alerts / incidents / events` 逐步改成按资源 ID 引用；
  - 后端已新增 [apps/api/src/mock/view/cmdb/builders.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/cmdb/builders.ts)，当前把 `模型详情组装 / 实例摘要生成 / 字段可见性应用后的实例详情 hydrate` 从 [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 中拆出；`cmdb.ts` 继续保留创建、更新、删除与约束校验等 façade 写路径；
  - API mock [apps/api/src/mock/sessions.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/sessions.ts) 已开始引用共享 `orgs / users` 数据，不再完全手写组织与用户主信息，为后续统一团队和权限范围做铺垫；
- 已再次执行 `npm run test --workspace @autoops-iot/api`，当前 API 测试 `40/40` 全通过。

### 六、主链页面、文案与阅读顺序收口

- 已继续把第二条业务链透出到前端可见入口，避免 `QMS` 只存在于后端 mock：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已补齐 `QMS 质量追溯系统` 对应的 fallback `event / alert / mapping debug` 映射、知识命中、资源名映射和建单默认带入逻辑；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已新增 `cmdb-biz-002 / cmdb-host-002 / cmdb-db-002` 的路径化拓扑视图、资源上下文和列表治理摘要，保证第二条业务链在 `CMDB` 详情页也有完整阅读入口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把业务系统指标页中的联动按钮和资源模型入口改为按当前选中业务系统动态跳转，`QMS` 可直接从业务系统视角进入对应告警和资源链；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续把 `MES / QMS` 显式做成首屏双链路入口：业务系统指标页新增并排切换卡，`CMDB` 关系拓扑页的 `待确认关系` 改为按业务链分组的横向确认带，便于直接比较两套业务主链；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 当前已继续补齐 `CMDB` 细节联动：`字段结构` 表新增滚动壳和吸顶表头，`待确认关系` 补入直达业务系统/补关系动作，实例详情页中的 `默认路径展开` 与 `当前已绑定关系` 已支持互相定位和高亮；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续增强实例详情里的 `关系维护` 工作流：新增 `路径组过滤`，只看某条默认路径下的可用关系；候选目标实例现在会优先按主链方向、同组织和当前可处置对象排序，并显示推荐目标提示，减少值班时从长下拉中人工辨认的成本；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续把 `目标实例` 下拉拆成 `推荐目标 / 同组织候选 / 其他候选` 三组展示，避免排序虽然已优化但仍需要在单个长列表中人工扫读；
  - 已执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过。

- 已继续收口 `模型定义` 页中的 `字段结构` 表格治理区：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将字段结构表改为更紧凑的治理表格，`字段 / 类型 / 必填 / 唯一 / 可见性` 等核心列的单元格高度和信息密度均已收缩，减少模型页中部表格过高的问题；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `字段结构` 增加 `列设置`，当前可勾选 `字段 / 类型 / 必填 / 唯一 / 可见性 / 说明` 六类列的显示状态，便于按治理视角裁剪表格宽度；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增统一 `操作` 列，当前每个字段都支持 `查看 / 编辑 / 删除` 三个动作；其中 `查看` 会以只读方式打开字段二级面板，不再必须进入编辑态才能看完整字段信息；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-field-table / cmdb-table-toolbar / cmdb-column-toggle / cmdb-table-actions` 等样式，用于承接紧凑表头、列勾选区和操作按钮；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过。

- 已继续按“主阅读流优先、编辑动作下沉”的方向重排 `CMDB` 前端工作面：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `模型定义` 页顶部的 `Model Driven CMDB` 收口为独占一行的主大卡，并将已有模型恢复为并排小卡注册表，不再让首张模型卡跨列放大；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `当前模型焦点` 升级为独占宽卡，内部再拆 `当前模型 / 路径骨架 / 结构治理` 三层信息，避免“焦点摘要”和模型注册表混成同一层级；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `新增模型字段 / 新增模型关系 / 字段类型` 从模型页右侧常驻栏收进二级覆盖面板，主页面改为保留结果视图和明确入口，减少“结构阅读”和“编辑表单”同屏竞争；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `关系拓扑` 页中的 `待确认关系` 从三张并列摘要卡改成单张横向确认链，直接表达 `业务系统 -> 应用主机 -> 数据库` 这条待补主链；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `CMDB` 实例详情中的 `路径化拓扑视图 / 默认路径展开 / 绑定相邻实例 / 当前关系约束` 拆为各自独占一行的大卡，进一步分离“路径阅读”和“关系维护”两种工作节奏；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-focus-band / cmdb-model-registry-strip / cmdb-confirmation-band / cmdb-single-band / cmdb-relation-constraint-grid` 等结构样式，用于承接新的独占宽卡、横向确认链和关系约束区；
  - 已执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过；本地开发服务启动仍受当前运行环境的本地监听限制影响，已转为申请无沙箱启动方式。

- 已继续针对 `模型定义` 页和 `MES 订单履约系统` 等 `CMDB` 实例详情页做结构重排与权重优化：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `模型定义` 页新增 `当前模型焦点` 大卡，把当前选中模型、路径组和结构治理信息提前到模型注册表下方，避免“模型列表 + 编辑表单 + 详情表”全部同权平铺；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-model-focus-grid / cmdb-detail-operate-card-secondary / cmdb-bound-relations-grid` 等样式，让大卡独占宽行、次级卡按双列分布，移动端再自动折回单列；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把实例详情页中的 `实例维护` 与 `关系维护` 拆成主次两张卡：左侧保留实例基础信息编辑与删除，右侧单独给出关系维护摘要和跳转入口，不再把所有维护动作挤在同一张卡内；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `当前已绑定关系` 改成可伸缩的关系卡网格，并继续保留 `查看目标资源 / 编辑绑定 / 移除绑定` 三个动作，覆盖实例关系的查看、编辑、删除闭环；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已统一把模型、字段、模型关系、实例、实例关系的创建/更新/删除结果改为显式页面反馈；若删除触发后端 `409` 约束，页面会直接展示明确失败原因，而不是静默失败；
  - 已基于真实浏览器页面继续收口首屏层级：当前 `模型定义` 页会优先展示 `当前模型焦点`，不再先被大段说明占满首屏；`MES 订单履约系统` 页中的四步值班处理链也已改为桌面端单行优先，减少步骤断行后顺序感被打断的问题；
  - 已再次执行 `npm run build --workspace @autoops-iot/web` 与 `npm run test --workspace @autoops-iot/api`，当前前端构建通过、API 测试 `33/33` 全通过。

- 已继续把 `CMDB` 模型页从只读展示推进到最小可编辑状态：
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `deleteCmdbModel / updateCmdbInstance / deleteCmdbInstance / updateCmdbInstanceRelation`，当前模型、实例和实例关系都具备更完整的对象级维护动作；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `DELETE /cmdb/models/:id`、`PUT /cmdb/instances/:id`、`DELETE /cmdb/instances/:id` 与 `PUT /cmdb/instances/:id/relations/:relationId`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `模型定义` 页补上 `删除当前模型`，并在 `MES 订单履约系统` 等实例详情页补上 `实例维护` 大卡，可直接编辑实例基础信息、删除实例、编辑实例关系与删除实例关系；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续按卡片权重重排 `模型定义` 页和 `CMDB` 实例详情页：高内容卡改为少列或独占宽行，摘要卡收敛到双列，避免所有卡片按同权重平铺；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充模型删除、实例更新、实例删除约束、实例关系更新等用例，覆盖对象级维护动作的最小闭环；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已继续为删除动作补充约束校验：当前若字段仍被实例数据使用，或模型关系仍被实例拓扑使用，会直接阻止删除；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已把上述删除冲突以 `409` 返回前端，确保页面能收到明确的失败原因，而不是通用空返回；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充字段删除冲突和关系删除冲突用例，覆盖“被引用时不能删除”的最小约束闭环；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `deleteCmdbInstanceRelation`，当前支持从实例详情中移除已绑定的实例关系；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `DELETE /cmdb/instances/:id/relations/:relationId`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `绑定相邻实例` 工作区扩成 `当前已绑定关系 + 新增绑定` 两层结构：当前可查看已绑定目标、直接跳转到目标资源，也可执行 `移除绑定`；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充实例关系删除用例，覆盖“删除后当前实例详情中不再出现该关系”的最小闭环；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `updateCmdbModelField / updateCmdbModelRelation`，当前支持修改字段名称、类型、可见性、说明，以及修改出边关系的关系标识、关系名称、目标模型、路径组和基数；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `PUT /cmdb/models/:id/fields/:fieldId` 与 `PUT /cmdb/models/:id/relations/:relationId`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把右侧 `新增模型字段 / 新增模型关系` 表单升级为可回填编辑：点击 `编辑字段 / 编辑关系` 后会把当前项回填到表单，并切换为 `保存字段修改 / 保存关系修改`；
  - 当前关系编辑仅对当前模型的 `出边关系` 开放，避免在某个模型页中误修改其他模型作为源头定义的入边关系；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充字段编辑与关系编辑用例，覆盖“更新后模型详情中对应定义发生变化”的最小闭环；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `deleteCmdbModelField / deleteCmdbModelRelation`，当前支持从模型详情中移除字段定义和模型关系，并自动刷新字段数、关系数与对应详情视图；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `DELETE /cmdb/models/:id/fields/:fieldId` 与 `DELETE /cmdb/models/:id/relations/:relationId`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `字段结构` 表格和 `出边关系 / 入边关系` 卡片中补入 `移除字段 / 移除关系` 动作，当前删除后会立即刷新当前模型详情和顶部统计摘要；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充字段删除与关系删除用例，覆盖“删除后不再出现在模型详情中”的最小闭环；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续把 `CMDB 实例列表` 中的 `新建资源实例` 表单改为按模型字段类型动态渲染：当前 `enum / boolean / number / date / datetime / json` 已分别切换为下拉、布尔选择、数值输入、日期、时间和多行 JSON 输入，不再一律使用文本框；
  - 实例创建表单当前会按字段类型自动补默认值：`enum` 默认取首个可选值，`boolean` 默认 `false`，并把字段说明、可见性、数组标记和枚举可选值同步展示到字段帮助文案里；
  - 共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `CmdbModelDraft`，用于承接模型创建请求；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `createCmdbModel`，当前支持按模型名称、编码、资源域和说明动态创建 `draft` 状态模型；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `updateCmdbModel`，当前支持更新现有模型的名称、编码、资源域和说明，并同步刷新关系中的模型名称与已挂实例的 `modelName` 元数据；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `POST /cmdb/models`，用于提交模型草稿；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `PUT /cmdb/models/:id`，用于保存当前模型元信息；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `模型草稿` 区升级为 `模型草稿 / 当前模型` 工作面：当前选中模型后会自动回填表单，可执行 `保存当前模型` 或 `另存为新模型` 两种动作；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充模型创建和模型更新用例，覆盖“新模型进入模型注册表且默认状态为 draft”以及“模型更新后关系中的模型名称同步刷新”的最小闭环；
  - 共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `CmdbModelFieldDraft`，用于承接模型字段创建请求；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `createCmdbModelField`，当前支持按字段标识、显示名、数据类型、可见性、必填/唯一/数组标记动态追加模型字段，并自动刷新模型字段计数；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `POST /cmdb/models/:id/fields`，用于提交模型字段草稿；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `模型定义` 页右侧新增 `新增模型字段` 表单：当前可填写字段标识、字段名称、数据类型、可见性、必填/唯一/数组标记和字段说明，若数据类型为 `enum` 还可补充枚举值；
  - 当前模型字段保存后会立即刷新 `字段结构` 表格和顶部字段数摘要，确保模型页能直接验证“定义字段 -> 表格更新 -> 实例录入可承接”这条主链；
  - 共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `CmdbModelRelationDraft`，用于承接模型关系创建请求；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `createCmdbModelRelation`，当前支持按源模型、目标模型、关系标识、路径组和基数动态追加模型关系，并自动刷新模型关系计数；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `POST /cmdb/models/:id/relations`，用于提交模型关系草稿；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `模型定义` 页右侧升级为 `新增模型关系` 表单：当前可选择目标模型、填写关系标识/名称、路径组、基数和说明，保存后会立即刷新当前模型的出边关系和入边关系；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充模型关系创建用例，覆盖“新增出边后目标模型同步出现对应入边”的最小闭环。

- 已继续把 `CMDB` 实例详情从“一跳关系”收口为“默认路径 + 当前绑定”的模型驱动阅读方式：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `CmdbDetailPage` 的 `拓扑影响与当前路径` 区新增 `默认路径展开` 工作面：当前会按实例所属模型的 `pathGroup` 聚合模型入边、出边和实例已绑定关系，不再只把关系说明平铺成一组无分组列表；
  - 当前每个路径组都会同时展示 `模型默认骨架` 与 `当前实例已绑定` 两层信息，前者用于说明模型级约束，后者用于说明当前实例实际挂上的相邻资源，形成 `模型关系 -> 当前绑定 -> 继续补关系` 的阅读顺序；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续在同一区新增 `路径化拓扑视图`：当前会把每条路径组收口为 `上游模型 -> 当前实例 -> 已绑定下游 / 待绑定模型` 的链式拓扑阅读卡，图板负责看整体风险，路径卡负责看主链顺序；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-path-card-anchored / cmdb-path-stack / cmdb-path-subsection` 等样式，让默认路径区保持大卡分组和上下文层次，不再和其他证据卡混成同一视觉权重；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续补充 `cmdb-topology-reading-grid / cmdb-topology-reading-card / cmdb-topology-pill` 等样式，并兼顾窄屏折叠，保证路径化拓扑不会在移动宽度下挤成一排；
  - `补充判断依据 -> 关系说明` 当前也会优先按路径组输出关系摘要，避免继续暴露“只有技术关系名、没有路径上下文”的旧阅读方式。

- 已继续落 `CMDB` 实例关系绑定与详情页关系面板：
  - 共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `CmdbInstanceRelationDraft`，用于承接实例关系创建请求；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已将实例关系从固定映射改为可变注册表，并新增 `createCmdbInstanceRelation`，当前会校验“当前实例模型 -> 目标实例模型”是否满足模型层已定义的可用关系；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `POST /cmdb/instances/:id/relations`，用于创建实例关系；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `CmdbDetailPage` 中新增 `绑定相邻实例` 工作区：当前会根据实例所属模型拉取可用出边关系，并按目标模型自动过滤可选实例，创建后会立即刷新当前实例详情与拓扑；
  - 当前关系绑定口径已与先前设计一致：`模型先定义可用关系，实例层只做具体绑定`，不允许实例层随意创建未定义关系；
  - 已执行 `npm run test --workspace @autoops-iot/api` 与 `npm run build --workspace @autoops-iot/web`，当前均通过。

- 已继续落 `CMDB` 实例补录表单与创建接口：
  - 共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `CmdbInstanceDraft`，用于承接按模型动态提交的实例创建请求；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `createCmdbInstance`，当前会按选中的模型字段结构生成实例字段值，并把新实例写入内存 mock 注册表；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `POST /cmdb/instances`，用于接收模型驱动的实例创建请求；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `CMDB 实例列表` 的 `mode=create` 场景下接入动态实例表单：当前支持选择模型、填写实例基础信息，并按模型字段自动渲染输入项，创建后直接跳转到新实例详情页；
  - `CMDB 实例列表` 表格当前已补充 `所属模型` 展示，不再只显示资源类型，便于把实例与模型结构对应起来；
  - 已执行 `npm run test --workspace @autoops-iot/api` 与 `npm run build --workspace @autoops-iot/web`，当前均通过。

- 已继续落 `CMDB` 模型层 mock 结构，并接入前后端：
  - 共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `CmdbModelSummary / CmdbModelDetail / CmdbModelField / CmdbModelRelation` 等结构，并为 `CMDB` 实例补充 `modelId / modelName` 元数据；
  - 后端 mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `CMDB` 模型、字段、模型关系与实例元数据，并提供 `getCmdbModelSummaries / getCmdbModelDetail`；
  - API [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `/cmdb/models` 与 `/cmdb/models/:id` 接口，用于前端读取模型列表与模型详情；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `fetchCmdbModels / fetchCmdbModelDetail`，并将 `模型定义` 页从静态说明卡升级为基于真实 mock 数据的模型工作面，当前可查看模型列表、字段结构、出边关系与入边关系；
  - 已执行 `npm run test --workspace @autoops-iot/api` 与 `npm run build --workspace @autoops-iot/web`，当前均通过；
  - 本轮仍未开始真实持久化和模型编辑提交，仅完成可开发的 `CMDB` 模型层数据骨架与前端读取。

- 已继续推进 `CMDB` 模块工作面重排与展示优化：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `CMDB 实例列表 / 模型定义 / 关系拓扑 / CMDB 对接` 四个页面从“平均卡片平铺”调整为 `首屏大卡说明 -> 顺序流 -> 分区工作面` 的结构；
  - 当前 `模型定义` 页已明确收口为 `模型边界 -> 字段与类型 -> 模型关系 -> 实例承接` 的设计顺序，并补入首版字段类型说明区，避免模型页同时承载过多运行态摘要；
  - 当前 `关系拓扑` 页已明确收口为 `模型关系 -> 默认展示路径 -> 实例绑定 -> 详情页自动出图` 的阅读顺序，并新增默认路径展示卡，突出“路径先于乱图”的设计原则；
  - 当前 `实例列表` 页已收口为“模型驱动的资源实例入口”，首屏先讲实例与模型、拓扑和联动的关系，表格区只承担筛选与进入详情职责，不再把所有说明卡与运行态表格混堆在一屏；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-workbench-hero / cmdb-hero-grid / cmdb-board-grid / cmdb-composer-grid / cmdb-path-grid` 等样式，用于支持大卡独占一行、分区工作面和路径卡展示；
  - 本轮重点是 `CMDB` 页面结构与说明重排，尚未开始接真实模型 CRUD 与实例关系编辑接口。

- 已将 `帮助与支持 -> 模块导览` 的模块说明同步到当前链路口径：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `工作台 / 智能告警研判 / 工单处置中心 / 智能指标洞察 / CMDB 与拓扑 / 知识库 / 事件接入治理 / IOT 行业场景 / 运营分析 / 系统设置` 的说明统一更新为当前实现语义；
  - 其中已明确写入当前 `CMDB` 更新逻辑：平台先定义模型、字段类型和模型关系，再由实例自动承接拓扑，并通过第三方 CMDB 同步持续补齐数据；
  - 其中已明确写入当前 `ITSM` 更新逻辑：平台 `Incident` 作为主工作面，状态、评论和结论按策略回写来源告警及第三方 ITSM；
  - 本轮仅调整帮助页模块说明文案，不改动其他页面交互与数据逻辑。

- 已更新平台内 `CMDB` 模块原有简介与 README 口径：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把左侧导航摘要、路由级页面摘要，以及 `CMDB 实例列表 / 模型定义 / 关系拓扑 / CMDB 对接` 四个页面的主说明统一切换为“轻量模型驱动 CMDB”表述；
  - 当前平台内 `CMDB` 相关简介已统一强调 `模型 -> 字段类型 -> 模型关系 -> 实例 -> 自动拓扑` 这条主链，而不再只按“固定资源台账 / 外部同步读模型”描述；
  - README 已新增 `当前 CMDB 设计口径`，并同步调整 `架构原则 / 建议实施顺序 / 最新开发进展` 中与 CMDB 相关的旧描述。

- 已继续按值班排障顺序重构 `CMDB 拓扑分析` 详情页首屏：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `CmdbDetailPage` 从“字段台账 + 拓扑 + 多个附录区块”重排为 `当前判断大卡 -> 拓扑影响与当前路径 -> 继续处置入口 -> 补充判断依据 -> 资源字段与可见性` 的阅读流，先突出告警下钻后的影响面、责任归属和继续联动入口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在首屏新增 `01 看当前告警 ALERT -> 02 看拓扑影响 TOPOLOGY -> 03 看责任归属 OWNER -> 04 决定工单闭环 INCIDENT` 的值班步骤标识，并把 `进入告警研判 / 进入工单处置 / 进入相邻资源` 收口到右侧大卡动作区；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续把 `继续下钻` 从“固定取第一条关系”改为按当前资源类型、节点风险和链路优先级选择更合理的 `优先下钻` 目标；当前业务系统页会优先下钻主机，主机页会优先下钻数据库，数据库页会优先回看高风险上游主机；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已补充 `contains_service / served_by / writes_to / supports / serves` 等关系的中文语义映射，当前顶部动作区和补充判断依据中的关系说明都不再直接暴露技术字段名；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-priority-panel / cmdb-priority-header / cmdb-duty-step / cmdb-evidence-list` 等样式，用于承接新的首屏大卡、步骤标签、辅助证据列表与更紧凑的 CMDB 详情布局；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器强刷校验：
    - `http://127.0.0.1:3100/cmdb/instances/cmdb-host-001` 当前首屏已先显示 `当前判断 / 步骤标识 / 联动入口`，字段信息已下沉到页面底部辅助区；
    - `http://127.0.0.1:3100/cmdb/instances/cmdb-biz-001` 当前 `优先下钻` 已优先落到 `MES 网关应用主机`；
    - `http://127.0.0.1:3100/cmdb/instances/cmdb-db-001` 当前 `优先下钻` 已优先落到高风险上游 `MES 网关应用主机`，关系文案已显示为 `承载上游` 等中文语义。

- 已继续统一 `智能告警研判 -> 拓扑与影响 -> CMDB` 的值班下钻语义：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `AlertDetailPage` 中为 `拓扑与影响` 区补充 `优先下钻资源 / 进入 CMDB 先看什么` 两张判断卡，避免这里只剩一个普通跳转按钮；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `进入 CMDB 拓扑分析` 按钮改为 `进入 CMDB 看影响链 ↗`，并把告警拓扑列表中的关系标签从 `depends_on / served_by` 等技术字段改为 `依赖下游 / 由主机承载` 等中文语义，同时给主资源补上 `优先下钻` 标识与单独动作；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续统一告警页内部动作命名：当前指标区改为 `进入业务系统指标链 ↗ / 进入优先资源链 ↗ / 查看资源模型 ↗`，拓扑区改为 `进入优先资源链 ↗ / 补看关联资源 ↗`，避免同页内出现多套不同的跳转语义；
  - 当前 `alert-001` 的拓扑区会优先引导进入 `MES 网关应用主机`，`alert-002` 会优先引导进入 `MES 交易库主实例`，和各自的当前主判断保持一致；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器强刷校验：
    - `http://127.0.0.1:3100/alerts/alert-001` 当前拓扑区已显示 `优先下钻资源 / 进入 CMDB 先看什么`，主按钮已改为 `进入 CMDB 看影响链 ↗`；
    - `http://127.0.0.1:3100/alerts/alert-002` 当前已优先下钻到 `MES 交易库主实例`，并提示先看数据库与上游主机的依赖链；
    - `http://127.0.0.1:3100/alerts/alert-001` 当前指标区和拓扑区按钮已统一为 `进入业务系统指标链 ↗ / 进入优先资源链 ↗ / 查看资源模型 ↗ / 补看关联资源 ↗` 这套动作语言。

- 已继续统一 `事件接入治理 / 标准事件详情` 的主链路入口语义：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `标准事件详情 -> 治理联动` 中的 `看 CMDB / 看告警 / 看工单 / 看知识` 统一收口为 `进入资源影响链 / 进入告警判断 / 进入工单闭环 / 进入知识预案`，并把 `看 Raw Event / 看映射规则 / 看调试回放` 改为 `进入原始事件 / 进入映射规则 / 进入调试回放`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步把 `指标派生说明 / 调试回放 / 指标洞察联动入口` 中的 `查看关联告警 / 查看 CMDB 资源 / 看业务系统指标 / 看关联告警 / 查看关联资源` 等旧文案改为与主链路一致的 `进入关联告警判断 / 进入资源影响链 / 进入业务系统指标链`；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器强刷校验：`http://127.0.0.1:3100/events/evt-2002` 当前 `治理联动` 与 `指标派生说明` 区按钮已统一为上述 `进入...` 语义。

- 已继续清理平台内残留的旧动作按钮文案，统一联动入口语义：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `运营分析 -> 今日重点问题` 中残留的 `看告警 / 看 CMDB / 看工单 / 看事件治理 / 看知识命中` 全部统一为 `进入告警判断 / 进入资源影响链 / 进入工单闭环 / 进入事件治理 / 进入知识预案`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `映射规则详情 / 调试回放 / 事件治理流程卡 / 告警详情联动` 中残留的 `查看标准事件 / 查看原始事件 / 查看工单详情 / 进入 CMDB 拓扑` 继续收口为 `进入标准事件详情 / 进入原始事件 / 进入工单闭环 / 进入资源影响链`；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器强刷校验：
    - `http://127.0.0.1:3100/analytics/overview` 当前 `今日重点问题` 区已全部使用 `进入...` 语义；
    - `http://127.0.0.1:3100/events/debug` 当前调试回放结果区已显示 `进入标准事件详情 / 进入资源影响链`；
    - `http://127.0.0.1:3100/events/evt-2002` 当前标准事件详情页已显示 `进入原始事件 / 进入资源影响链 / 进入工单闭环 / 进入知识预案`。

- 已继续收口主页面顶部重复说明，减少“标题说明 + 页面定位”双重表达：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已对 `工作台 / CMDB 实例列表 / 智能指标洞察 / 知识库 / 事件接入治理 / 智能告警研判 / 工单处置中心 / 运营分析 / IOT 行业场景` 这批首页型与列表型页面收掉顶部重复的 `页面定位` 条，仅保留标题下的一句主说明；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步把这些页面的首句介绍改短，当前更偏“这页先做什么”，不再重复解释整个平台定位；
  - 当前保留 `PagePurposeStrip` 的页面已收缩到详情页和部分解释型页，优先用于承接确实需要补充阅读上下文的页面，不再默认出现在所有主入口页；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器强刷校验：
    - `http://127.0.0.1:3100/alerts` 当前顶部仅保留一条 `主链第 03 步...` 说明；
    - `http://127.0.0.1:3100/analytics/overview` 当前顶部仅保留一条 `晨会、交接和复盘入口...` 说明；
    - `http://127.0.0.1:3100/events` 当前顶部仅保留一条 `先看接入、规则和标准事件结果...` 说明；
    - `http://127.0.0.1:3100/incidents` 当前顶部仅保留一条 `Incident 执行与回写中心...` 说明；
    - `http://127.0.0.1:3100/integrations/connectors` 与 `http://127.0.0.1:3100/knowledge/library` 当前首屏说明也已同步收短。

- 已继续收口页面内部重复说明，减少“主说明 + 使用建议 + 推荐顺序”多层重复：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `智能指标洞察` 首页中的 `阅读方式` 收短为 `查看方式`，并把 `指标来源与补充接入` 的说明压成更直接的二级操作提示；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `事件接入治理 -> 治理总览` 中的 `推荐阅读顺序` 收口为 `当前建议`，并把 `本类事件先看什么` 收短为 `当前先看`，同时压缩 `标准事件结果` 区的说明语气；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续把 `标准事件详情` 内部的 `治理联动 / 回到指标派生链路 / 指标派生说明` 等区块说明改成更短的动作语句，避免与页头定位重复解释；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器强刷校验：
    - `http://127.0.0.1:3100/events` 当前已显示更短的 `当前建议 / 当前先看 / 标准事件结果` 文案；
    - `http://127.0.0.1:3100/events/evt-2002` 当前 `治理联动` 与 `指标派生说明` 的说明文案已明显收短；
    - `http://127.0.0.1:3100/integrations/connectors` 当前 `查看方式` 与二级操作区提示已收短；
    - `http://127.0.0.1:3100/knowledge/library` 当前首屏保持单条主说明，未再叠加额外解释条。

- 已继续优化页面首屏标题层级，避免“顶部模块名 + 页面内同名标题”重复：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将页面内首个 `h2` 从模块同名改为更具体的工作面标题，当前采用 `告警列表 / Incident 列表 / 业务系统列表 / 业务系统详情 / 知识总览 / 晨会总览 / 场景总览` 这组表达；
  - `事件接入治理` 页本身已使用 `治理总览`，本轮未继续改动；
  - 当前页面标题组织方式已统一为“顶部保留模块名，页面内标题表达当前工作面”，更适合首次进入时快速理解这页在做什么；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器回看：
    - `http://127.0.0.1:3100/alerts` 当前已显示 `智能告警研判 -> 告警列表`
    - `http://127.0.0.1:3100/incidents` 当前已显示 `工单处置中心 -> Incident 列表`
    - `http://127.0.0.1:3100/integrations/connectors` 当前已显示 `智能指标洞察 -> 业务系统列表`
    - `http://127.0.0.1:3100/knowledge/library` 当前已显示 `知识库 -> 知识总览`
    - `http://127.0.0.1:3100/analytics/overview` 当前已显示 `运营分析 -> 晨会总览`
    - `http://127.0.0.1:3100/industry/line-health` 当前已显示 `IOT 行业场景 -> 场景总览`

- 已继续统一小标题与设置页工作面命名：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `智能告警研判` 页中的 `本页使用建议` 改为 `查看建议`，将 `事件接入治理` 分类工作区中的 `推荐入口 / 当前关注点` 改为 `继续入口 / 当前重点`，减少附录感；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `系统设置 -> 个人偏好` 右侧 `Current View` 标题从 `系统设置` 改为 `个人偏好`，并把下方主卡标题收口为 `偏好选项`，避免右侧再次出现重复的 `系统设置 / 个人偏好` 命名；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `偏好说明` 改为 `查看说明`，与其他页面的工作面命名风格保持一致；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器强刷校验：`http://127.0.0.1:3100/settings/profile` 当前右侧已显示 `个人偏好 -> 偏好选项`，不再重复显示 `系统设置`。

- 已补齐“平台能力主链 / 值班排障路径”双视角说明，并完成页面定位回收：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `帮助与支持` 首屏两块说明正式收口为 `平台使用视角` 与 `故障排障视角`，不再继续混用同名的“建议使用路径”；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将 `平台使用视角` 明确定位为“适合演示、培训和首次理解平台能力”的导览入口，用于解释平台主链 `智能指标洞察 -> 事件接入治理 -> 标准事件 -> 智能告警研判 -> CMDB 拓扑定位 -> Incident 闭环 -> 知识沉淀` 在整个平台中的位置；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将 `故障排障视角` 明确定位为值班人员的真实处理路径，并按 `01 接单 ALERT -> 02 研判 ANALYSIS -> 03 下钻 CMDB / INSIGHT / KNOW -> 04 闭环 CLOSURE` 组织实际排障顺序；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步更新 `工作台` 首屏说明与主流程大卡，当前主视角已切换为值班排障路径，强调“先接工单或源告警，再做智能告警研判，再下钻资源/指标/知识，最后回写工单与知识”；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步更新 `工单处置中心` 页面定位，当前明确这里不是排障起点，而是 Incident 接单执行、升级协同、结论回写和审计闭环的统一落点；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器回看：
    - `http://localhost:3100/help/support` 当前已同时展示“平台能力位置”和“值班实际排障路径”两套说明；
    - `http://localhost:3100/dashboard` 当前首屏流程已切换为值班排障顺序；
    - `http://localhost:3100/incidents` 当前标题区与页面定位已明确“执行 / 记录 / 闭环”职责，而不是排障起点。

- 已继续细化 `帮助与支持 -> 模块导览` 的模块说明层级：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `模块导览` 中补齐 `工作台 / 知识库 / 运营分析 / IOT 行业场景` 四张同风格导览小卡，当前与 `智能指标洞察 / 智能告警分析 / CMDB 与拓扑 / 工单处置中心 / 事件接入治理` 保持同一组阅读语言；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `系统设置` 从模块小卡组中独立出来，改为下方单独横向大卡，当前用一句话集中说明 `平台 Logo / 图标库 / 审计日志壳` 的定位；
  - 已再次执行 `npm run build`，当前通过。

- 已继续加强 `帮助与支持 -> 模块导览` 的主次入口辨识：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `工作台 / 智能告警研判 / 工单处置中心` 三张卡改为带 `主入口 01 / 02 / 03` 标签的优先卡，明确进入平台后的主阅读顺序；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `智能指标洞察 / 事件接入治理 / CMDB 与拓扑 / 知识库 / 运营分析 / IOT 行业场景` 补充 `信号层 / 治理层 / 上下文层 / 知识层 / 复盘层 / 场景层` 标签，帮助快速识别模块职责；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `help-module-card-priority` 的提亮样式，并统一模块标签胶囊的视觉语言；
  - 已再次执行 `npm run build`，当前通过。

- 已继续按值班阅读顺序调整 `帮助与支持 -> 模块导览` 卡片排布：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将模块卡片的真实 DOM 顺序明确调整为 `主入口 01 / 02 / 03`，然后 `信号层 / 上下文层 / 知识层`，最后 `治理层 / 场景层 / 复盘层`，避免三列网格下出现“代码已改但页面文本顺序仍交错”的问题；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器强刷校验：`http://localhost:3100/help/support` 当前 `模块导览` 文本顺序已与上述三行结构一致。

- 已继续收紧 `工作台` 流程卡中的软链动作尺寸：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `FlowSequenceCard` 增加页面级样式入口，并仅在 `DashboardPage` 挂载 `dashboard-flow-sequence`，避免影响帮助页、告警页和 Incident 详情页的流程卡；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已把工作台中的 `进入工单处置 / 进入告警研判 / 进入 CMDB 拓扑` 三个软链按钮统一增大到同一固定宽度，并强制保持单行显示，避免 `进入 CMDB 拓扑` 出现换行；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `当前可见范围` 两张卡切换为与 `已预留能力` 一致的 `field-card` 小卡体系，并放入同一套 3 列尺寸语义中；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已同步轻微压缩工作台小卡的间距和说明行距，保持页面整体更紧凑但仍统一；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已将 `当前可见范围 / 已预留能力` 两张外层大卡统一为固定最小高度，当前不再受内部小卡数量影响，外层高度保持一致；
  - 已清理旧的 [apps/web/src/App.js](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.js) 与 [apps/web/src/main.js](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/main.js) 产物文件，并恢复 [apps/web/src/main.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/main.tsx) 只走 TypeScript 入口，修复“源码已改但浏览器仍显示旧页面”的根因；
  - 已再次执行 `npm run build`，当前通过。

- 已继续统一 `帮助与支持 -> 建议使用路径` 的软链动作尺寸：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为帮助页中的 `FlowSequenceCard` 单独挂载 `help-journey-sequence`，与工作台流程卡分开控制；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已把 `进入工单处置 / 进入告警研判 / 进入 CMDB 拓扑` 三个软链按钮统一为同一固定宽度，并强制 `进入 CMDB 拓扑` 单行显示，保持三张卡片尺寸一致；
  - 已再次执行 `npm run build`，当前通过。

- 已继续压缩 `帮助与支持` 页中 `系统设置 / 角色支持` 两块的留白密度：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `系统设置` 横向大卡补充紧凑类名，并为 `角色支持` 外层大卡及三张内部角色卡补充单独的紧凑类名，避免影响帮助页其他区块；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续缩小 `系统设置` 大卡与 `角色支持` 外层/内层卡的 `padding / gap / min-height / line-height`，当前 `角色支持` 外层已进一步收口，内部三张角色卡已统一压到更紧凑的高度；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步将 `系统设置` 说明文案收短，避免仅靠样式压缩导致视觉变化不明显；
  - 前端 [apps/web/tsconfig.json](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/tsconfig.json) 已补充 `noEmit: true`，并已清理旧的 [apps/web/src/App.js](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.js) 与 [apps/web/src/main.js](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/main.js)，修复前端构建把旧 JS 重新写回 `src/`、导致帮助页继续命中旧页面的问题；
  - 已再次执行 `npm run build`，当前通过。

- 已继续收口 `智能指标洞察 / 知识库` 两页的首屏层级，改为“主体大卡优先、次级能力下沉”：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `智能指标洞察` 页改为单列工作区，并把 `MES 订单履约系统` 的 `业务系统 AI 判断 + 关键概览 + 预警生成链路 + 直达动作` 合并为首屏横向优先大卡，优先突出信号判断而不是接入源管理；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `指标来源状态 / 补充指标来源` 合并为同一张二级操作大卡，通过按钮切换内容；当前来源健康和新增接入不再与主指标判断并列抢占首屏注意力；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `知识库` 页改为单列大卡结构，当前 `告警命中规则 + 预案详情` 保持为主体大卡，`使用建议` 则下沉为独立单行大卡，不再与知识主体同排展示；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续把 `知识库 -> 告警命中规则` 中的命中卡改为“单条一行的大卡”，当前采用 `左侧命中摘要 / 右侧软链动作` 结构，并按置信度补充 `高权重命中 / 重点命中` 颜色标识，进一步拉开优先级；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已进一步取消 `知识库 -> 告警命中规则` 的左右分栏工作台，当前命中卡与 `网关连接池争抢排查手册` 详情卡都统一为横向独立大卡；右侧动作已改为与工作台一致的软链样式，并带 `↗` 斜箭头；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `metric-priority-card / metric-priority-layout / metric-secondary-tabs / knowledge-advice-grid` 等样式，用于承接指标优先大卡、二级切换区和知识库分层大卡；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器回看：
    - `http://localhost:3100/integrations/connectors` 当前首屏已收口为单张指标优先大卡，`指标来源状态 / 补充指标来源` 已降为二级按钮切换区
    - `http://localhost:3100/knowledge/library` 当前 `使用建议` 已独立为下方单行大卡，不再与知识主体并排，`告警命中规则` 中的命中卡和当前预案详情卡都已改为横向独立大卡，且软链带 `↗`
    - 浏览器控制台当前无错误
  - 已补充浅色模式自动验证截图：
    - [output/playwright/metrics-light-priority-card-and-tabs.png](/Users/gjy/Projects-IOT/AutoOps-IOT/output/playwright/metrics-light-priority-card-and-tabs.png)
    - [output/playwright/knowledge-library-light-stacked-cards.png](/Users/gjy/Projects-IOT/AutoOps-IOT/output/playwright/knowledge-library-light-stacked-cards.png)
    - [output/playwright/knowledge-hit-row-cards-weighted.png](/Users/gjy/Projects-IOT/AutoOps-IOT/output/playwright/knowledge-hit-row-cards-weighted.png)

- 已继续收口 `智能指标洞察` 页的阅读逻辑，明确“判断 -> 证据 -> 定位”：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在首屏主卡中新增轻量的 `信号推进链`，当前按 `01 指标异常 -> 02 AI 判断 -> 03 预警生成 -> 04 继续下钻` 的顺序解释信号层如何进入后续链路；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `预警生成链路` 从普通说明卡收口为更偏“当前建议”的阅读提示，先引导用户看主指标曲线、再看分层信号、最后再去告警/CMDB/事件；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `业务分层 / 指标建模与 CMDB 绑定` 后移到主曲线与信号卡之后，并统一归入 `风险定位与建模` 分区，避免与首屏主判断抢权重；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `metric-journey-strip / metric-journey-step / metric-journey-arrow` 等样式，用于承接这条轻量顺序带；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续把这条推进链从横排小卡改为“单条横向大卡纵向排列 + 中间竖向箭头”的形式，避免原来的横排箭头带看起来过碎、过散；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已再次收掉该竖向箭头方案，当前改为与 `工作台` 更一致的“同一张大卡里的连续步骤条 + 下方四格说明”；顶部步骤现为 `01 指标异常 METRIC / 02 AI 判断 AI / 03 预警生成 ALERT / 04 继续下钻 DRILL`，整体更像单条连贯主链；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续把该页改为“列表页 -> 详情页”的主从结构：当前默认 `/integrations/connectors` 只展示业务系统列表与少量摘要，不再把说明、信号链、图表、分层建模混在首页；只有进入 `/integrations/connectors?system=...` 后，才显示该业务系统的 AI 判断、关键曲线、分层指标与 CMDB 绑定细节；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续收紧业务系统详情态：当前 `信号推进链` 仅保留顶部连续步骤标签，不再带下方整排说明卡；`当前建议` 独立卡与底部 `AI 解读 / 优先观察` 两块已移除，详情页主线收敛为 `业务系统主判断 -> 关键曲线与分层信号 -> 风险定位与建模`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续压缩详情页尾部噪音：当前主图中的 `AI 解读` 已并回图表标题区，图表下方仅保留 `联动入口` 单卡；`指标来源与补充接入` 在详情页默认改为折叠态，仅保留 `展开指标来源区` 按钮，按需再打开；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续把 `风险定位与建模` 区再分主次：当前默认只显示各层级风险卡，`指标建模与 CMDB 绑定` 已改为二级展开区，仅在需要核对来源、绑定方式和转告警策略时再打开；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续压缩 `动态基线监测 / 异常偏移指标 / 前置预警信号` 三张摘要小卡的 `padding / gap / 字号 / 行距`，让右侧摘要卡的高度和密度与当前详情页整体保持一致；
  - 已再次执行 `npm run build`，当前通过。
  - 已完成浏览器回看：
    - `http://127.0.0.1:3100/integrations/connectors` 当前已变为业务系统列表入口
    - `http://127.0.0.1:3100/integrations/connectors?system=mes-order-system` 当前才显示该业务系统的连续步骤条、图表、分层指标与建模详情，且来源区、绑定明细都默认为折叠态

- 已继续把 `帮助与支持 / 智能告警研判` 收口到同一条四步主链大卡：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将通用 `FlowSequenceCard` 扩展为支持 `INSIGHT / GOVERN / ANALYSIS / CLOSURE` 等更通用的流程语义，便于后续跨页面复用统一的主链表达；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `帮助与支持 -> 平台总览 / 建议使用路径` 两块都改为连续流程大卡，不再保留旧的分散阶段小卡；当前两块都统一为 `01 洞察 / 02 治理 / 03 研判 / 04 闭环` 的顺序结构，并保留右侧直达动作入口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续消除 `帮助与支持` 页中 `平台总览 / 建议使用路径` 的内容重叠：当前 `平台总览` 只保留主线总述，不再重复放流程大卡；主导览职责已完全并入 `建议使用路径`，并补充了“首次看平台如何阅读”的说明文案；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `智能告警研判` 列表页的顶部说明同步收口到同一条四步主链，当前明确标识本页属于第 `03` 步 `ANALYSIS`，并要求先回看洞察与治理，再在本页完成判断与转工单决策；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已为通用流程卡新增 `insight / govern / analysis` 三类色板及浅色模式增强样式，保证新增标签、序号块和类型胶囊在浅色主题下仍有足够对比度；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器回看：
    - `http://localhost:3100/help/support` 当前 `平台总览` 已只保留主线总述，`建议使用路径` 已独立承接四步连续流程大卡与完整导览说明
    - `http://localhost:3100/alerts` 当前顶部已展示 `洞察 -> 治理 -> 研判 -> 闭环` 四步主链，且本页落在 `03 ANALYSIS`
    - 浏览器控制台当前无错误
  - 已补充浅色模式自动验证截图：
    - [output/playwright/help-support-light-four-step-flow.png](/Users/gjy/Projects-IOT/AutoOps-IOT/output/playwright/help-support-light-four-step-flow.png)
    - [output/playwright/alerts-light-four-step-flow.png](/Users/gjy/Projects-IOT/AutoOps-IOT/output/playwright/alerts-light-four-step-flow.png)

- 已继续同步 `工作台 / 帮助与支持` 的平台主链口径，统一前置 `智能指标洞察`：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `工作台 -> 当前推进重点` 的顶部主链更新为 `智能指标洞察 -> 事件接入治理 -> 智能告警研判 -> CMDB 拓扑定位 -> 工单闭环 -> 知识沉淀`，并让大卡步骤顺序与该主链保持一致；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `工作台` 第二步文案从 `先看事件治理与标准化` 调整为 `再看事件治理与标准化`，使其与“先看智能指标洞察”的前置步骤形成连续阅读顺序；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步更新 `帮助与支持 -> 平台总览 / 建议使用路径`，当前帮助页也按 `智能指标洞察 -> 事件接入治理 -> 智能告警研判 / CMDB -> Incident / 知识 / 运营复盘` 的顺序组织首轮演示路径；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器回看：
    - `http://localhost:3100/dashboard` 当前已显示 `01 洞察 INSIGHT / 02 治理 GOVERN / 03 研判 ANALYSIS / 04 闭环 CLOSURE`，且第二步正文已为 `再看事件治理与标准化`
    - `http://localhost:3100/help/support` 当前 `建议使用路径` 已扩展为四步，且第一步为 `先看智能指标洞察`
    - `http://localhost:3100/events` 当前治理页仍保持 `入站 -> 映射 -> 联动` 的顺序逻辑，未受本次同步影响
  - 已补充浅色模式自动验证截图：
    - [output/playwright/dashboard-light-synced-flow.png](/Users/gjy/Projects-IOT/AutoOps-IOT/output/playwright/dashboard-light-synced-flow.png)
    - [output/playwright/help-support-light-synced-flow.png](/Users/gjy/Projects-IOT/AutoOps-IOT/output/playwright/help-support-light-synced-flow.png)

- 已继续收紧 `工单处置中心 -> Incident 详情页` 的主卡与下半区密度：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `MES 交易库连接数逼近上限 / P2 / 处理中` 对应的 Incident 主卡改为跨整行大卡，当前与 `处置建议 / 规则与审计 / 处置记录` 保持同级的大卡阅读节奏，不再挤在半幅列宽中；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 Incident 详情页补充 `incident-overview-grid / incident-analysis-grid / incident-editor-grid` 专用紧凑布局类，用于单独压缩摘要区、分析中枢和编辑区间距；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把主卡内的 `Alert / CMDB / Knowledge / Closure` 四块改成带 `01 -> 02 -> 03 -> 04` 顺序表达的流程卡，并把编辑区收口为带步骤动作的横向操作带，进一步明确值班处理顺序；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续将该流程区重构为 `顶部彩色步骤条 + 下方纵向说明卡`，当前 `01 ALERT / 02 CMDB / 03 KNOWLEDGE / 04 CLOSURE` 已通过颜色、字重与左侧强调线进一步拉开层次，不再让四段说明并排压缩；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已进一步把顺序区合并为一张连续的 `流程大卡`：顶部保留 `01 -> 02 -> 03 -> 04` 串联标签，卡内再按步骤分段说明；`回到源告警 / 查看资源拓扑 / 查看相关知识 / 查看回写区` 已改成更明显的下钻按钮样式；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续将流程大卡中的下钻入口调整到每个步骤段右侧，当前形成 `左侧说明 / 右侧动作` 的双列结构，进一步压缩纵向高度并保持步骤内容可读；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为流程大卡补充“当前建议步骤”强调态：当前会根据 Incident 状态提亮顶部步骤标签、对应步骤段以及右侧下钻按钮，使流程区兼具顺序表达和下一步建议；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续把步骤段标题调整为“动作标题优先、模块类型后置”，当前采用 `先确认来源告警 ALERT`、`再核对资源拓扑 CMDB` 这种写法，并用彩色胶囊保留模块识别；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已针对浅色主题继续加强流程区的序号块、顶部步骤标签、模块类型胶囊和当前激活步骤的对比度，避免在浅底下出现颜色发虚、识别不清的问题；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把顶部步骤标签同步调整为与下方一致的语义风格，当前采用 `01 告警 ALERT / 02 拓扑 CMDB / 03 预案 KNOWLEDGE / 04 回写 CLOSURE`；右侧下钻按钮已统一宽高，并在浅色模式下进一步提高饱和度；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续把 `工作台 / 智能告警研判 / 事件接入治理` 三页中的阅读顺序区块统一升级为单张流程大卡，当前均采用 `序号 + 颜色 + 箭头 + 右侧动作入口` 的表达，和 Incident 详情页保持一致的导航语义；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续缩小 Incident 详情页的摘要卡、规则与审计区、处置记录卡的内边距、圆角与网格间距，使页面整体更紧凑；

- 已继续优化 `智能告警研判 -> 告警详情页` 的整体排布，降低纵向阅读负担：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `AlertDetailPage` 进一步收口为 `首屏判断区 + 连续编号工作区` 结构，当前已去掉右侧页内导航，避免页面再次回到“说明页 + 目录”的阅读方式；
  - 当前单条告警详情已按 `01 分析中枢 / 02 处置编排 / 03 拓扑与影响 / 04 关键指标 / 05 根因研判 / 06 工单回写 / 07 事件活动流` 组织为连续大卡，更接近值班工作台的顺序浏览节奏；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `处置编排` 调整为带序号的横向阶段卡，并把 `拓扑与影响 / 关键指标 / 工单回写 / 事件活动流` 从双列并排改为独立大卡，减少窄列压缩带来的阅读负担；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `runbook-list-horizontal / runbook-card-horizontal / compact-entity-list-wide` 等样式，用于承接新的横向阶段卡与大卡化详情结构；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续把告警首屏收口为更紧凑的摘要区，当前补充了 `alert-overview-grid / alert-closure-grid` 等页面级紧凑类，减少顶部状态卡与工单回写卡的纵向高度；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已进一步压缩告警详情页专用 `panel / reading card / analysis card / metric card / timeline item` 的内边距、圆角和间距，并为中等宽度视口补充首屏五列摘要的响应式兜底；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步收口 `智能告警研判` 列表页，当前改为 `顶部阅读顺序条 + 五列统计摘要 + 紧凑表格`，表格单元格增加双行摘要，帮助先在列表页完成排序和选案；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `alert-list-panel / alert-list-reading-strip / alert-list-summary-grid / alert-list-table-shell` 等样式，使列表页与详情页的密度和阅读节奏保持一致；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `事件活动流` 从“一条一张卡”的时间线改为单卡紧凑记录列表，当前采用 `时间 + 标题 + 类型` 同行、`审计/变更说明` 下一行的结构，更接近 `关联日志` 的阅读方式；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `Incident 详情` 的 `相关规则变更 / 审计线索 / 处理备注` 收口为紧凑记录卡，当前统一采用与告警页活动流一致的单卡列表结构，减少页面下半区的附录感；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续把 `Incident 详情 -> 处置记录` 改为带序号的横向大卡，当前采用与告警研判工作区一致的卡片表达，并进一步压缩卡片内边距与留白；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `处置建议 / 规则与审计 / 处置记录` 三个区块调整为跨整行的大卡，不再与其他分栏并排压缩，Incident 详情页下半区阅读顺序更稳定；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已进一步把 `MES 交易库连接数逼近上限` 主卡调整为跨整行主大卡，同时将 `规则与审计` 改为上下紧凑排布的记录区，避免 `相关规则变更 / 审计线索` 左右并排后被压窄；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器回看：`http://localhost:3100/alerts/alert-001` 当前已按新布局展示，控制台无错误。

- 已继续细修 `智能告警研判 -> 告警详情页` 中信息最重的两块区域：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `分析中枢` 增加 `当前建议` 顶部提示，先告诉值班人员应先看知识与指标还是先转 Incident，减少四张卡同权重并列带来的判断成本；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `根因研判` 增加 `当前主判断 / 最需要回看` 两张摘要卡，让值班人员先看到结论和最关键的回看点，再进入 AI 建议、最近变更、规则变更和审计线索细项；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已为告警页新增 `alert-analysis-grid / alert-judgment-grid / alert-judgment-headline` 的紧凑样式，进一步压低这两块的视觉重量；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器回看：`http://localhost:3100/alerts/alert-001` 当前已展示新的 `当前建议 / 当前主判断 / 最需要回看` 结构。

- 已继续收敛 `智能告警研判 -> 告警详情页` 的关键指标区，减少重复阅读：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `关键指标` 区增加顶部说明与 `先看分层证据` 提示，明确优先阅读顺序；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将底部原来的纯文本指标列表改为紧凑摘要卡，只保留 `指标名 / 当前值 / 基线 / 趋势` 四项核心信息，避免与上方分层证据卡重复；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `metric-summary-grid / metric-summary-card` 样式，用于承接更紧凑的指标摘要区；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器回看：`http://localhost:3100/alerts/alert-001` 当前已展示新的关键指标摘要卡结构。

- 已继续按值班判断逻辑重排 `智能告警研判 -> alert-001` 详情页：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将原先重复的 `分析中枢` 改为 `当前判断与下钻顺序`，当前把 `当前主判断 / 下一步动作 / 最需要回看` 前置到概览之后，并补充 `指标 / 拓扑 / 变更 / 闭环` 四步顺序标签与直达入口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把阅读主线调整为 `关键指标 -> 拓扑与影响 -> 补充判断依据 -> 处置编排 -> 工单回写 -> 事件活动流`，不再在上半页先堆并列入口，再在下半页重复展示相同判断内容；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将原 `根因研判` 更明确改为 `补充判断依据`，当前主要承接最近变更、规则变更、知识命中和审计线索，避免与顶部主判断区重复；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续删除 `告警概览` 顶部原有的 `01 / 02 / 03` 阅读提示条，避免与新的 `当前判断与下钻顺序` 再次重复，首屏高度进一步收短；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器回看：
    - `http://127.0.0.1:3100/alerts/alert-001` 当前上半页已按“先判断，再闭合证据，再补充依据”的顺序展示
    - `http://127.0.0.1:3100/alerts/alert-002` 当前也已继承同样的首屏顺序结构

- 已继续把 `智能告警研判` 列表页收敛为“先选案”入口：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `alerts` 列表增加按优先级推荐的 `优先处理 01 / 02 / 03` 卡片，当前会综合 `critical / 是否已开单 / 是否 acknowledged / 是否指标派生` 给出首轮推荐处理项；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已让告警表格按相同优先逻辑排序，并在首列摘要中直接说明“未开单优先判断是否转 Incident”或“已有关联工单需先核对结论是否一致”；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `alert-priority-picks / alert-priority-pick-card` 样式，用于承接列表页顶部的优先选案卡；
  - 已再次执行 `npm run build`，当前通过；
  - 已完成浏览器回看：`http://127.0.0.1:3100/alerts` 当前已先展示优先选案卡，再展示按相同优先级排序的告警表格。

- 已继续优化 `映射规则详情页 / 调试回放页` 的阅读结构，减少长页平铺：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `MappingRuleDetailPage` 增加 `顶部阅读顺序提示 + 页内导航 + 主内容区 / 右侧摘要侧栏` 结构，当前会按 `基础概览 / 参数策略 / 关联对象 / 变更审计` 四段组织单条规则详情；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `MappingDebugPage` 增加 `阅读顺序提示 + 页内导航 + 结果摘要侧栏`，当前会按 `结果概览 / 规则回放 / 指标链路 / 复合收敛 / 变更影响` 的顺序组织调试解释内容；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已让非复合类规则在详情页也保留 `参数配置` 分区，避免不同规则类型出现阅读结构断层；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `detail-reading-strip / detail-anchor-grid / mapping-detail-layout / debug-detail-layout` 等样式，用于承接新的详情台布局和页内导航；
  - 已再次执行 `npm run build`，当前通过。

- 已继续压缩 `规则详情页 / 调试回放页` 的说明密度，弱化次要卡片：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `关联样本 / 关联标准事件` 从重卡片改为更轻的摘要式对象列表，并补充 `当前建议` 顶部提示，避免关联区抢占主线注意力；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `规则变更历史 / 调试变更影响` 从普通列表改为更紧凑的时间线式记录卡，当前优先突出 `动作 / 时间 / 结论摘要`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为调试页的 `结果概览 / 回放步骤 / 指标链路 / 复合收敛 / 变更影响` 增加分区顶部说明，进一步强调“先看什么、后看什么”；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `compact-entity-list / compact-history-list / detail-section-topline` 等样式，用于承接更紧凑的摘要对象区与变更区；
  - 已再次执行 `npm run build`，当前通过。

- 已继续调整 `调试回放页` 的样本导航布局，减轻右侧过长问题：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将调试页文案从 `左侧选样本 / 右侧看解释` 调整为 `上方选样本 / 下方看解释`，使页面逻辑与当前排版一致；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把每个调试样本改为横向大卡结构，当前会展示 `接入源 / 样本标题 / 场景说明 / 来源信息 / 当前样本状态`，更接近导航式工作区；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已将 `debug-workspace` 调整为上下结构，并为 `debug-sample-card` 新增横向大卡样式，避免样本选择区显得像狭窄侧栏；
  - 已再次执行 `npm run build`，当前通过。

- 已继续收紧 `调试回放页` 的卡片密度，使页面整体更紧凑：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为调试页摘要区增加 `debug-summary-grid`，便于单独收紧当前页的摘要卡密度，而不影响其他页面；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已进一步缩小 `调试样本卡 / 阅读顺序卡 / 调试步骤卡 / 右侧摘要卡 / 分区面板` 的内边距、圆角和间距；
  - 当前调试页已形成“顶部导航式样本区 + 紧凑详情区”的阅读节奏，页面纵向长度和视觉松散感均已下降；
  - 已再次执行 `npm run build`，当前通过。

- 已继续强化 `调试回放页` 的导航层级，突出顶部样本区：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为样本区增加 `样本导航` 顶部说明和 `全部样本 / 当前样本` 摘要，进一步明确这里是一级入口而不是普通说明区；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已弱化未选中样本卡的透明度和视觉重量，同时加强当前样本卡的高亮边框、背景和阴影；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已同步压低右侧页内导航的间距、描边和悬停强度，避免与顶部样本导航竞争注意力；
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `映射规则` 收口为“列表工作台 + 规则详情页”的两级结构：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `事件接入治理 -> 映射规则` 首页收口为轻量工作台，当前只承接 `规则分组 / 状态摘要 / 查看详情 / 调试关联样本 / 新增规则弹层`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `MappingRuleDetailPage`，路由为 `/events/mapping/:id`，当前会承接单条规则的 `命中条件 / 治理影响 / 参数配置 / 关联样本 / 关联标准事件 / 变更历史`；
  - 当前 `map-rule-004` 的复合收敛参数与策略已从首页迁入独立详情页，不再占用规则列表工作台的主阅读区；
  - 映射规则首页右侧当前已退化为 `本页使用建议 + 最近变更` 的轻量辅助区，不再承载重详情；
  - 已完成浏览器回看：
    - `http://localhost:3100/events/mapping` 当前已为轻量规则工作台
    - `http://localhost:3100/events/mapping/map-rule-004` 当前已可查看独立规则详情，并能返回规则工作台
  - 已再次执行 `npm run build`，当前通过。

- 已继续优化 `事件接入治理 -> 映射规则` 页的使用路径与排版：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将页面重排为 `顶部三步引导 + 左侧规则工作区 + 右侧规则详情`，避免新增规则、说明卡和规则详情同时平铺，降低阅读干扰；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `新增映射规则` 改为按钮触发的弹层面板，当前新增或编辑规则只在需要时打开，不再常驻占用主页面空间；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将卡片操作文案从 `查看说明` 收口为 `查看详情`，并让右侧详情区集中承接 `参数 / 影响面 / 调试入口 / 变更历史`；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `mapping-workspace / mapping-usage-strip / rule-editor-overlay / rule-editor-panel` 等样式，用于承接新工作区和规则弹层；
  - 已完成浏览器回看：`http://localhost:3100/events/mapping` 当前已展示新的左右分栏结构，点击 `新增映射规则` 已能正常弹出规则创建面板；
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `map-rule-004` 从说明卡升级为“复合收敛规则详情面板”：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `correlationRuleConfigMap`，当前会为 `MES Compound Correlation` 演示 `业务系统范围 / 收敛时间窗 / 最少信号数 / 拓扑约束` 等核心参数；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `当前聚焦规则` 下新增 `复合收敛规则详情` 区块，当前可查看 `必需信号 / 保留入口策略 / 抑制与并入策略 / 升级建议策略`，使 `map-rule-004` 更接近真实治理规则工作台；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `correlation-rule-grid / correlation-rule-panel` 样式，用于承接复合收敛规则详情面板；
  - 已完成浏览器回看：`http://localhost:3100/events/mapping` 当前切换到 `MAP-RULE-004` 后，已能看到完整的复合收敛规则详情与策略说明；
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `复合事件` 前推到 `映射规则治理 / 调试回放`：
  - 共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已为 `MappingDebugTrace` 增加 `compoundReplay`，用于表达复合事件的上游信号、收敛步骤与下游联动入口；
  - API mock [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已新增 `map-rule-004 / MES Compound Correlation`、`sample-003 / MES 复合收敛样本`，并补齐 `runMappingDebugBySample("sample-003")` 的完整复合收敛解释链；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `映射规则治理` 从三层扩展到四层，当前已支持 `字段映射 / 资源匹配 / 团队路由 / 复合收敛` 四类治理层，并可直接从 `map-rule-004` 进入复合样本回放；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `调试回放` 增加 `复合收敛解释链`，当前可展示上游信号、时间窗与拓扑收敛步骤，以及 `CMDB / 告警 / 工单 / 知识` 下钻入口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已继续补运行态 fallback：即使本地 API mock 尚未热更新，`sample-003` 的基础 trace、规则、标准事件与复合解释链也会按最新版本展示；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `debug-correlation-grid / debug-correlation-card` 样式，用于承接复合收敛解释链中的上游信号卡片；
  - 已完成浏览器回看：
    - `http://localhost:3100/events/mapping` 当前已展示 `复合收敛层 = 1` 和 `MAP-RULE-004`
    - `http://localhost:3100/events/debug?sample=sample-003&rule=map-rule-004` 当前已展示 `MES 复合收敛样本` 的完整复合解释链
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `事件接入治理 -> 治理总览` 升级为“分类工作区”：
  - API mock [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已新增 `evt-2000 / evt-2003`，分别用于演示 `原始接入事件` 与 `复合事件`，补齐此前只有 `指标派生事件` 的治理视角缺口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `治理总览` 增加 `全部标准事件 / 原始接入事件 / 指标派生事件 / 复合事件` 四类工作区切换卡，并按当前分类动态更新结果表、推荐入口和关注点；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已修正 `fetchEvents` 的 fallback 合并逻辑：当前会在保留 API 返回数据的同时补入前端本地兜底事件，避免新增 mock 已写入但运行中页面未展示的问题；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `复合事件详情` 新增 `回到复合收敛链路` 区块，可直接下钻 `CMDB 拓扑影响 / 智能告警研判 / 工单处置中心`；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `governance-workspace-grid / governance-source-card / governance-focus-grid` 等样式，使治理总览具备更明确的分类工作面；
  - 已完成浏览器回看：
    - `http://localhost:3100/events` 当前已可切换并筛选 `原始接入事件 / 指标派生事件 / 复合事件`
    - `http://localhost:3100/events/evt-2003` 当前已展示 `复合事件` 的治理说明、证据链和回到复合收敛链路入口
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `指标派生事件` 接入 `调试回放` 解释链：
  - 共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已为 `MappingDebugTrace` 增加 `derivedMetricReplay`，用于表达调试样本在命中映射规则之外，是否还存在业务系统分层指标的派生链路；
  - API mock [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已为 `sample-001 / sample-002` 补入 `业务系统层 -> 应用层 -> 数据库层 -> 事件派生` 的指标派生回放步骤与关键信号；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `调试回放` 新增 `指标派生解释链` 区块，当前会展示业务系统、关联告警、业务系统指标入口、分层指标信号卡和派生步骤说明；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `debug-derived-grid / debug-derived-card` 等样式，用于承接调试页中的指标派生解释内容；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已补本地 fallback：即使当前运行中的 API mock 未热更新，`调试回放` 页面也会按最新事件结构展示指标派生解释链；
  - 已完成浏览器回看：`http://localhost:3100/events/debug?sample=sample-001&rule=map-rule-001` 当前已展示 `指标派生解释链`，并可继续跳到关联告警和业务系统指标链路；
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `指标派生事件` 正式接入 `事件接入治理`：
  - 共享类型 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已为 `EventSummary / EventDetail` 增加 `eventSourceType / sourceLabel / businessSystemName / governanceContext / derivedFromMetric` 等字段，用于表达事件是否来自指标链路，以及其业务系统上下文；
  - API mock [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已将 `evt-2001 / evt-2002` 收口为 `metric_derived_event`，并补入事件治理说明、业务系统名称和指标派生信号；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `事件接入治理 -> 治理总览` 增加 `指标派生事件` 摘要卡、治理风险提示和推荐阅读顺序，使治理首页能够明确区分普通外部事件与指标链路派生事件；
  - `标准事件结果` 当前已新增 `事件类型` 列，并在 `指标派生事件` 场景下展示 `MES 订单履约系统` 业务系统标识，便于直接判断该事件是否需要优先回看业务系统指标链路；
  - `标准事件详情` 当前已新增 `来源链路 / 指标派生事件说明 / 回到指标派生链路 / 指标派生说明` 等区块，可直接从 `evt-2001` 下钻到 `智能指标洞察` 的业务系统链路，也能回到关联告警；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增本地 fallback：即使当前运行中的 API mock 未热更新，治理总览和标准事件详情也会按最新事件模型展示 `指标派生事件` 语义；
  - 已完成浏览器回看：
    - `http://localhost:3100/events` 当前已展示 `指标派生事件 = 2`
    - `http://localhost:3100/events/evt-2001` 当前已展示 `来源链路 = 智能指标洞察`、`指标派生说明` 和回到业务系统指标链路入口
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `业务系统` 从说明概念升级为 `CMDB / 告警` 中的正式分析对象：
  - API mock [apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts) 已新增 `cmdb-biz-001 / MES 订单履约系统`，当前已具备字段、敏感字段脱敏和到 `主机 / 数据库` 的关系定义；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `MES 订单履约系统` 纳入 `cmdbNameToIdMap / cmdbTopologyVisualMap / cmdbContextMap / cmdbListContextMap`，当前可在 `CMDB 实例列表` 中作为正式资源查看，也可在资源详情页继续下钻主机和数据库；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `CMDB` 增加本地 fallback：即使当前运行中的 API mock 还未热更新，页面也会先合并 `MES 订单履约系统` 到列表与详情，保证本地演示链路不被运行态缓存阻塞；
  - `智能告警研判` 当前已把 `关键指标` 从单一摘要列表升级为 `业务系统层 / 应用层 / 中间件层 / 数据库层` 的分层证据卡，且每张证据卡都可继续跳到对应 `CMDB` 模型；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `alert-metric-layer-grid / alert-metric-layer-card` 等样式，用于承接告警页的分层指标证据区；
  - 已完成浏览器回看：
    - `http://localhost:3100/cmdb/instances` 当前已展示 `MES 订单履约系统`
    - `http://localhost:3100/cmdb/instances/cmdb-biz-001` 当前已可查看业务系统拓扑与联动入口
    - `http://localhost:3100/alerts/alert-001` 当前已展示分层指标证据卡
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `智能指标洞察 -> 智能告警研判` 收口成“业务系统分层指标链路”：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `MES 订单履约系统` mock 业务系统视角，当前会从 `业务系统层 -> 应用层 -> 中间件层 -> 数据库层 -> 主机层` 展示分层模型，明确一个业务系统如何关联多层 CMDB 资源与责任团队；
  - `智能指标洞察` 当前已新增 `指标建模与 CMDB 绑定` 区块，用 mock 数据演示业务 KPI、应用指标、中间件指标和数据库指标如何按 `businessSystemId / hostname / middleware 标签 / assetCode` 等方式绑定到 CMDB 模型；
  - 当前已新增 `预警生成链路` 说明，明确表达 `指标异常 -> AI 基线分析 -> 前置预警事件 -> 事件接入治理 -> 智能告警研判` 的主路径，而不是让指标页只停留在图表展示；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `alert-001 / alert-002` 增加业务系统上下文映射，当前从 `智能告警研判` 进入 `智能指标洞察` 时会自动带上 `system + fromAlert` 参数，并在指标页显示“指标派生告警”提示；
  - `智能告警研判` 当前已补齐 `业务系统联动` 提示和直达入口，适合先看单条告警，再回到对应业务系统的分层指标和动态阈值链路继续研判；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `metric-business-panel / metric-layer-grid / metric-binding-grid` 等样式，用于承接业务系统分层模型和指标绑定卡片；
  - 已完成浏览器回看：`http://localhost:3100/integrations/connectors?system=mes-order-system&fromAlert=alert-001#metric-business-system` 当前已能看到业务系统分层模型、指标绑定和预警生成链路；从指标页点击 `查看已生成告警` 已可返回 `http://localhost:3100/alerts/alert-001`，且告警页已显示对应的业务系统联动入口；
  - 已再次执行 `npm run build`，当前通过。

- 已继续打通 `事件接入治理 -> 映射规则 -> 调试回放` 的定向联动：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `mappingRuleToSampleMap`，当前会为规则治理台中的规则绑定默认调试样本，便于从治理层直接进入解释层验证结果；
  - `映射规则治理` 当前已在 `规则卡操作 / 关联样本 / 下一步动作建议` 三处统一补齐直达 `调试回放` 的入口，进入时会自动携带 `sample + rule` 参数，不再需要人工二次选择样本；
  - `调试回放` 当前已支持根据 URL 中的 `sample` 自动切换左侧样本，并根据 `rule` 在页内显示 `当前来源规则` 提示，便于明确这次回放是从哪条规则发起的定向验证；
  - 已完成浏览器回看：从 `http://localhost:3100/events/mapping` 点击 `直接进入调试回放` 后，当前会跳到 `http://localhost:3100/events/debug?sample=sample-001&rule=map-rule-001`，且样本、来源规则提示与右侧解释面板均正常；
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `CMDB 拓扑分析` 的返回逻辑升级为面包屑下钻链：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `CMDB 下钻路径` 面包屑逻辑，当前会基于 `trail` 参数在资源详情页顶部显示 `CMDB 实例列表 / 上一级资源 / 当前资源` 的连续路径；
  - 拓扑节点、悬浮卡和相邻资源入口当前已统一改为带 `from + trail` 的下钻链接，连续多层下钻时不会丢失来源上下文；
  - 当前仍保留 `返回上一个资源 / 返回资源列表` 两类快速返回入口，用于兼顾连续下钻和快速回退；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-breadcrumbs` 相关样式，保证面包屑在桌面端阅读清晰；
  - 已完成浏览器回看：从 `http://localhost:3100/cmdb/instances/cmdb-db-001` 下钻到 `MES 网关应用主机` 后，顶部面包屑和返回入口均正常；
  - 已再次执行 `npm run build`，当前通过。

- 已继续收口工作台、帮助页和 CMDB 下钻交互口径：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已更新 `工作台` 的 `当前推进重点` 与 `页面定位`，当前已从“平台正在建设什么”收口为“平台当前可演示的主链路是什么、值班时应从哪里开始看”；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步优化 `帮助与支持` 页中的 `平台总览 / 建议使用路径 / 模块导览` 文案，使其与当前真实能力一致，统一强调 `事件接入治理 -> 标准事件 -> 智能告警研判 -> CMDB 拓扑定位 -> Incident 闭环 -> 知识沉淀` 的阅读主线；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `CMDB 拓扑分析` 详情页补充平台内显式返回逻辑：拓扑节点、悬浮卡和相邻资源入口当前都会带上 `from` 参数，详情页顶部与联动区当前已支持 `返回上一个资源 / 返回资源列表` 两类返回方式，不再只依赖浏览器后退；
  - 已完成浏览器回看：`http://localhost:3100/dashboard`、`http://localhost:3100/help/support`、`http://localhost:3100/cmdb/instances/cmdb-db-001` 当前均为最新页面；
  - 已再次执行 `npm run build`，当前通过。

- 已继续收口深浅色模式下的全局控制区样式：
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续调整左侧导航壳层逻辑：左下 `帮助与支持 / 主题模式` 当前不再跟随页面浅色模式切换，而是固定沿用深色导航壳样式，与左侧品牌区和一级菜单保持同一视觉体系；
  - 当前已明确区分 `左侧导航壳层` 与 `右侧业务内容区`：右上 `观察视角 / 账号菜单` 继续按业务内容区主题适配，而左下导航附属工具位永久保持深色壳层语义，避免浅色模式下出现不协调的浅色块；
  - [README.md](/Users/gjy/Projects-IOT/AutoOps-IOT/README.md) 的 `前端设计原则` 当前已收口为两条全局约束：新功能默认必须同时考虑深色模式与浅色模式；左侧导航壳层固定深色，不参与右侧业务主题切换；
  - 已再次执行 `npm run build`，当前通过。

- 已继续补齐 `事件接入治理 -> 映射规则` 的团队路由层与规则影响面：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `映射规则治理` 补充 `团队路由` 演示规则，并在前端增加运行态兜底，保证当前本地页面即使 API mock 尚未刷新，也能稳定展示 `字段映射 / 资源匹配 / 团队路由` 三层规则；
  - 规则聚焦区当前已继续补齐 `关联样本 / 关联标准事件 / 下一步动作建议` 三组影响面说明，用于表达“修改这条规则会影响哪些样本、哪些标准事件，以及值班时下一步该怎么验证”；
  - 前端 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已同步补入 `map-rule-003` 团队路由 mock 规则与历史记录，后续在 API 运行态刷新后会与前端兜底保持一致；
  - 已完成浏览器回看：`http://localhost:3100/events/mapping` 当前已确认 `团队路由层 = 1`，且规则页已能看到关联样本与关联标准事件；
  - 已再次执行 `npm run build`，当前通过。

- 已继续深化 `事件接入治理 -> 映射规则` 工作区：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `映射规则` 从单一表格页升级为规则治理台，当前已新增 `规则总数 / 已启用 / 资源匹配层 / 团队路由层` 四张摘要卡，用于先看规则健康度和治理覆盖面；
  - `映射规则` 当前已按 `字段映射 / 资源匹配 / 团队路由` 三层进行分组展示，每组都补齐了职责说明、规则数量和卡片化规则列表，更适合从治理角度阅读规则而不是只看原始字段；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `当前聚焦规则` 区块，当前会结合选中规则展示 `治理层 / 优先级 / 当前作用 / 命中条件说明 / 治理影响`，并把变更历史收口为当前规则的局部历史，减少干扰信息；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已保留原有新增、编辑和启停能力，并把 `查看说明 / 编辑 / 启停` 统一收口到规则卡片操作中；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `mapping-rule-group-list / mapping-rule-card-list / mapping-rule-card-active / mapping-rule-focus-panel` 等样式，用于承接规则治理台的分组卡片和聚焦态；
  - 已完成浏览器回看：`http://localhost:3100/events/mapping` 当前为最新页面；
  - 已再次执行 `npm run build`，当前通过。

- 已继续深化 `事件接入治理` 工作区：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `治理总览` 从简单入口页升级为治理工作区首页，当前已新增 `接入源健康 / 规则可用性 / 可进入研判 / 重点关注` 四张治理摘要卡，以及 `原始事件入站 -> 映射规则命中 -> 调试回放解释 -> 标准事件结果` 的主链路说明；
  - `治理总览` 当前已新增 `当前治理风险 / 推荐阅读顺序` 两组治理视角说明，并在标准事件表格内补齐到 `智能告警研判 / 工单处置中心 / 知识库` 的联动出口，减少从治理层继续下钻时的跨页寻找成本；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `调试回放` 重构为 `左侧样本列表 + 右侧解释面板` 的调试工作区，当前会集中展示 `命中规则 / 资源匹配 / 责任团队 / 进入告警条件 / 原始样本上下文 / 标准事件结果 / 调试回放步骤 / 近期规则变更影响`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `标准事件详情` 升级为治理详情页，当前已补齐 `治理联动` 区块，可直接从标准事件继续跳到 `原始事件 / 映射规则 / 调试回放 / CMDB / 告警 / 工单 / 知识库`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步增强 `原始事件` 页面，补充 `总入站事件 / 已解析 / 推荐下一步` 摘要卡和接入核对提示，使原始事件页不再只是单纯表格；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `governance-flow-grid / governance-insight-grid / debug-workspace / debug-sample-card / debug-step-card` 等样式，用于承接治理总览、调试解释台和标准事件详情的新布局；
  - 已完成浏览器回看：`http://localhost:3100/events`、`http://localhost:3100/events/debug`、`http://localhost:3100/events/evt-2002` 当前均为最新页面；
  - 已再次执行 `npm run build`，当前通过。

- 已完成第一批主壳与品牌层调整：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已按新的值班主链路重排一级菜单顺序，当前为 `工作台 -> 智能告警研判 -> 工单处置中心 -> 智能指标洞察 -> CMDB 拓扑分析 -> 事件接入治理 -> 运营分析 -> 行业场景 -> 系统设置`；
  - 左侧一级菜单当前已收口为纯标题展示，不再在菜单项内重复显示描述；顶部栏保留 `菜单名称 + 本页简要概述`，并新增单图标的左侧菜单收缩按钮；
  - 顶部全局操作区当前已新增总部账号的 `观察视角` 下拉切换壳，可在 `集团全量视角 / 仅看总部 / 查看一厂 / 查看二厂 / 查看三厂` 间切换，并已从左侧菜单栏中移出；子厂账号当前保持本厂单视角；
  - 平台品牌设置当前已补充 `平台主名称` 配置项，不再只有顶部品牌标识文案；登录页、左侧导航和浏览器标题现已同步使用 `品牌标识 + 平台主名称 + Logo` 的三层结构；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增主壳折叠态、顶部页标题区和视角切换器样式，并进一步将 `帮助与支持 / 主题模式` 调整为带文字的轻量工具按钮，避免纯图标不易辨识；
  - 顶部全局权限提示条当前已移除，避免在每个页面重复占用阅读空间；
  - 右上角当前已收口为账号下拉菜单，统一承接 `个人资料 / 修改密码 / 退出登录` 三项操作；其中 `个人资料` 当前跳转到 `系统设置 -> 当前身份`，`修改密码` 当前跳转到新增的 `系统设置 -> 修改密码` mock 安全页壳；
  - 左侧菜单栏当前已移除 `观察视角` 模块，只保留品牌、一级菜单与底部工具位，进一步缓解纵向拥挤；右上角则改为统一承接 `观察视角` 与账号操作的全局控制区；
  - 左下 `帮助与支持 / 主题模式` 当前已进一步改为整行小卡按钮，边框、圆角、背景和 hover 阴影已显式向 `总部运维经理` 身份卡与一级菜单激活态对齐，避免“看起来没变化”的问题；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续把左下 `帮助与支持 / 主题模式` 收口为与 `总部运维经理` 身份卡同层级的辅助卡片样式，统一了圆角、渐变底色、边框厚度、阴影层级与 hover 抬升，并分别补齐浅色 / 深色模式下的显式参数，修正“底部工具位仍显得偏轻”的问题；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将页面顶部原先单独展示的 `当前视角：...` 文本与总部视角切换能力合并为右上角 `观察视角` 下拉控件，减少页面重复文案，并让“数据范围切换”与账号菜单保持同一使用区域；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续精修右上角全局操作区，将 `观察视角` 与账号菜单统一为同一套顶部控制卡样式，统一高度、圆角、背景、阴影、hover 抬升与下拉面板层次，避免顶部控件显得零散；
  - 已完成浏览器回看：`http://localhost:3100/dashboard`、`http://localhost:3100/settings/branding`、`http://localhost:3100/settings/security` 以及隔离上下文下的 `http://localhost:3100/login` 当前均为最新页面；
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `智能指标洞察` 升级为图形化分析页：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `智能指标洞察` 新增监控曲线、动态基线带、异常点高亮和 AI 解读 mock 数据结构，不再只以文字指标卡承载异常信息；
  - 当前指标页已新增主图区，围绕 `MES 网关 P95 响应时间` 展示大图曲线、动态基线、趋势说明、AI 解读与联动入口；
  - 指标页当前已新增三张小型趋势图卡片，分别覆盖 `MES 网关 P95 响应时间 / MES 交易库连接使用率 / 产线核心交换机接口丢包` 三个典型信号；
  - 页面当前已统一补齐从指标页进入 `智能告警研判` 与 `CMDB 资源详情` 的联动入口，强化“信号层 -> 判断层 -> 上下文层”的主链路；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `metric-chart-hero / metric-chart-board / metric-mini-chart` 等样式，用于承接动态图表、基线带和趋势卡；
  - 已完成浏览器回看：`http://localhost:3100/integrations/connectors` 当前已确认为图形化指标页最新形态；
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `CMDB 实例列表` 升级为资源态势入口：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `CMDB 实例列表` 新增本地 `cmdbListContextMap`，当前会为资源补充 `关联告警数 / 关联 Incident 数 / 最近变更风险 / 拓扑风险提示` 等上下文摘要；
  - `CMDB 实例列表` 当前已新增 `有风险资源 / 关联告警资源 / 关联 Incident 资源 / 字段授权提醒` 四张摘要卡，使列表页先表达资源态势，再进入具体实例；
  - 资源表格当前已新增 `关联告警 / 关联 Incident / 最近变更 / 拓扑风险` 四列，并将资源状态改为 badge 展示，方便快速区分正常、关注和高风险资源；
  - 列表数据当前已按 `状态风险 -> 拓扑风险 -> 告警 / Incident -> 变更风险` 进行优先级排序，确保值班时先看到风险资源而不是普通清单；
  - 当前列表页已继续补齐主告警与主 Incident 的直达链接，值班时可从资源表直接跳到 `智能告警研判` 或 `工单处置中心`；
  - `CMDB 详情页` 当前已新增 `联动入口` 区块，并支持从拓扑中的 CMDB 邻接节点继续下钻到对应资源详情页；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-list-cell-stack` 等样式，用于承接表格内的风险 badge 与说明文案；
  - 已完成浏览器回看：`http://localhost:3100/cmdb/instances` 与 `http://localhost:3100/cmdb/instances/cmdb-db-001` 当前已确认为资源态势入口 + 详情联动入口的最新形态；
  - 已再次执行 `npm run build`，当前通过。

- 已继续完成平台导航与品牌设置收口：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已按当前 AIOps 平台逻辑稳定主导航顺序：`工作台 -> 智能指标洞察 -> 智能告警分析 -> CMDB 与拓扑 -> 工单处置中心 -> 事件中心 -> 运营分析 -> 行业扩展 -> 系统设置`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `告警工作台` 等残留旧命名统一收口为 `智能告警分析`，并将帮助页中的接入路径文案统一到 `智能指标洞察` 口径；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已补齐 `系统设置 -> 平台品牌与 Logo 设置` 与 `系统设置 -> 图标/Logo 插件库` 的独立实现接线，当前支持本地 mock 持久化、切换当前 Logo、恢复默认品牌，并同步到登录页、左侧导航与浏览器标题；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续优化帮助页页内导航的深色模式表现，并增强系统设置左侧导航与当前内容区的层次、渐变和 hover 反馈；
  - 已完成浏览器回看：`http://localhost:3100/help/support`、`http://localhost:3100/settings/profile`、`http://localhost:3100/settings/branding` 当前均为最新页面；
  - 已再次执行 `npm run build`，当前通过。
- 已继续按“信号层 -> 判断层 -> 上下文层 -> 处置层 -> 治理层”重排主链路：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将一级菜单顺序调整为 `工作台 -> 智能指标洞察 -> 智能告警分析 -> CMDB 与拓扑 -> 工单处置中心 -> 事件中心 -> 运营分析 -> 行业扩展 -> 系统设置`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `工单中心` 的用户可见文案统一升级为 `工单处置中心`，并同步更新工作台和帮助页中的主链路表达；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增统一的 `页面定位` 说明条，当前已覆盖 `工作台 / 智能指标洞察 / 智能告警分析 / CMDB 与拓扑 / 工单处置中心 / 事件中心（标准事件、原始事件、映射规则、调试回放）` 等主页面；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充页面定位说明条样式，保证深浅色模式下都能清晰阅读；
  - 已完成浏览器回看：`http://localhost:3100/dashboard` 当前已确认菜单顺序与页面定位说明同时生效；
  - 已再次执行 `npm run build`，当前通过。
- 已继续收拢事件中心与品牌设置语义：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `事件中心` 从单一“标准事件列表页”升级为治理首页，当前首页已统一提供 `原始事件 / 映射规则管理 / 映射调试台 / 标准事件结果` 四类入口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `平台品牌与 Logo 设置` 中的“平台名称”语义纠正为“顶部品牌标识文案”，并明确该字段只作用于登录页与左侧导航中主标题上方的品牌文案，不替换平台主标题 `智能运维平台`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步调整品牌设置页的说明文案、预览描述和应用范围说明，使“品牌标识文案”和“平台主标题”边界更清楚；
  - 已完成浏览器回看：`http://localhost:3100/events` 与 `http://localhost:3100/settings/branding` 当前均为最新页面；
  - 已再次执行 `npm run build`，当前通过。
- 已继续把事件中心收拢为独立治理模块：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `EventCenterShell`，为 `治理总览 / 原始事件 / 映射规则 / 调试回放` 提供统一的二级导航壳；
  - 前端已新增 `事件中心` 下的新路径：`/events`、`/events/raw`、`/events/mapping`、`/events/debug`，并将旧路径 `/integrations/mapping`、`/integrations/mapping/debug` 兼容重定向到新的事件治理路径；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把指标页中的治理跳转口径统一改到 `事件中心`，减少 `智能指标洞察` 与事件治理语义的混杂；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充事件中心二级导航样式，并适配移动端折叠；
  - 已完成浏览器回看：`http://localhost:3100/events`、`http://localhost:3100/events/mapping` 以及旧链接 `http://localhost:3100/integrations/mapping` 当前均正常；
  - 已再次执行 `npm run build`，当前通过。
- 已继续把智能指标洞察收口为指标分析首页：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `智能指标洞察` 的主视图改为 `核心指标覆盖 / 异常指标 / 前置信号` 概览卡片、异常信号卡片以及 `异常趋势 / 优先观察` 两组分析区块，不再以接入源表格作为页面主内容；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将接入源能力降为右侧次级区，当前以 `指标来源状态` 和 `补充指标来源` 两个区块承接来源可用性与补充接入动作，并统一引导到 `事件中心` 继续做治理配置；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步更新帮助页中 `智能指标洞察` 的入口描述，强调该模块当前主要用于查看指标总览、异常趋势、优先观察和来源状态；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `metric-headline-card / metric-signal-grid / connector-status-list` 等样式，保证指标页在桌面端保持分析优先的横向排布；
  - 已完成浏览器回看：`http://localhost:3100/integrations/connectors` 当前已确认为指标分析优先、来源状态次级的新版页面；
  - 已再次执行 `npm run build`，当前通过。
- 已继续把智能告警分析强化为分析中枢：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `智能告警分析` 列表页新增 `待判断告警 / 根因线索 / 上下文下钻 / 处置联动` 四张摘要卡，使列表页先表达“这页怎么用”，再进入具体告警；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在告警详情页新增 `分析中枢` 区块，把 `知识规则与证据 / CMDB 拓扑 / 关键指标 / Incident 处置` 四类核心下钻入口集中到首屏；
  - 告警详情页当前已补充页内跳转锚点和跨模块跳转：可直接从 `分析中枢` 进入 `事件中心规则页 / CMDB 主资源 / 指标洞察 / Incident 详情`，减少值班时的跨页寻找成本；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `analysis-hub-grid / analysis-hub-card / info-card-grid-4` 等样式，保证告警分析页在桌面端优先保持中枢化横向阅读结构；
  - 已完成浏览器回看：`http://localhost:3100/alerts` 与 `http://localhost:3100/alerts/alert-002` 当前均为最新页面；
  - 已再次执行 `npm run build`，当前通过。
- 已继续把告警详情页收敛为“根因研判 -> 下钻分析 -> 处置闭环”的阅读顺序：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将原先分散的 `AI 建议 / 最近变更 / 规则变更影响 / 审计线索 / 证据链` 五个区块合并为单一 `根因研判` 区；
  - `根因研判` 当前以 `AI Judgment / Recent Change / Rule Change / Audit Clue` 四张判断卡片加 `证据链与补充线索` 汇总区承载，优先回答“为什么当前根因候选成立”；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `root-cause-grid / root-cause-evidence-panel` 样式，并保持深浅色模式下的可读性；
  - 已完成浏览器回看：`http://localhost:3100/alerts/alert-002` 当前已确认为 `分析中枢 -> 处置编排 / 拓扑 / 指标 / 日志 -> 根因研判 -> 工单回写 / 时间线` 的新版阅读顺序；
  - 已再次执行 `npm run build`，当前通过。
- 已继续把 CMDB 详情页升级为真正的拓扑视图：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `CMDB 详情页` 新增基于 mock 数据的拓扑可视化，当前以“中心资源 + 上下游节点 + 连线标签”的形式展示资源关系，不再只保留文字关系列表；
  - 已新增 `cmdbTopologyVisualMap` 本地 mock 拓扑数据，覆盖 `MES 网关应用主机` 与 `MES 交易库主实例` 两类演示资源，并补充 `应用服务 / 边缘网关 / 数据库代理 / 批量导入任务 / 归档任务` 等关联节点；
  - 前端会根据 mock 告警级别与资源状态对节点进行风险着色，当前 `critical / warning / degraded` 节点会以红橙高亮展示，用于模拟“有告警的节点标红”的效果；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-topology-board / cmdb-topology-node / cmdb-topology-line` 等样式，并补移动端降级布局；

- 已继续把 `知识库` 从说明壳升级为可交互的知识工作区：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增知识条目详情数据，当前每条命中知识都会补充 `分类 / 维护团队 / 适用范围 / 命中来源 / 标签 / 建议先核对 / 处置步骤` 等结构化内容；
  - `知识库` 页面当前已升级为 `左侧命中规则卡片 + 右侧详情面板` 的工作区布局，不再只是静态说明卡；
  - 原先空壳的 `查看预案文档` 按钮当前已接成真实交互，点击后会切换右侧详情面板，并同步更新 URL hash，便于从告警详情通过锚点直接落到对应知识；
  - 已保持与告警详情页的知识跳转链路兼容，当前 `alert-001 / alert-002` 仍可直接命中对应知识条目；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `knowledge-workspace / knowledge-detail-panel / knowledge-hit-card-active` 等样式，用于承接知识工作区、命中高亮和详情面板；
  - 已完成浏览器回看：`http://localhost:3100/knowledge/library` 当前已确认详情面板生效，且点击第二条 `查看预案文档` 会切换到 `数据库连接耗尽应急预案`；
  - 已再次执行 `npm run build`，当前通过。

- 已继续优化 `CMDB 拓扑分析` 详情页的阅读性与交互性：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `CMDB 详情页` 新增拓扑缩放状态与节点悬停状态，当前支持 `缩小 / 放大 / 重置` 三个基础操作，并在拓扑右下角显示悬停节点信息卡；
  - `CMDB 详情页` 当前已从原先平均分散的小块栅格，收口为 `拓扑工作区 / 关系说明 / 资源上下文 / 联动入口 / 关联告警 / 关联 Incident / 最近变更 / 字段授权说明` 的纵向阅读结构，更适合值班时逐段扫读；
  - `资源上下文` 与 `联动入口` 当前已改为更宽的双列卡片，不再把长文本压缩在四列小卡中；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-detail-layout / cmdb-topology-stage / cmdb-topology-hover-card / cmdb-readable-panel` 等样式，用于承接拓扑缩放层、悬停信息卡和宽阅读卡片；
  - 已完成浏览器回看：`http://localhost:3100/cmdb/instances/cmdb-db-001` 当前已确认拓扑缩放按钮、悬停信息卡和新版阅读布局同时生效；
  - 已再次执行 `npm run build`，当前通过。
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已继续补充拓扑平移与节点固定详情能力：按住空白区域可拖动拓扑舞台，点击节点后右下角信息卡会固定为该节点详情，并支持 `取消固定`；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已继续补充 `cmdb-topology-viewport / cmdb-topology-node-selected` 等样式，用于承接拖拽光标和选中节点高亮；
  - 已完成浏览器回看：`http://localhost:3100/cmdb/instances/cmdb-db-001` 当前已确认右下角信息卡会显示 `当前选中节点`，并提供取消固定操作；
  - 已再次执行 `npm run build`，当前通过。

- 已修复 `智能告警研判 -> 查看拓扑影响` 无法进入对应 `CMDB` 详情页的问题：
  - 问题根因不是路由缺失，而是告警详情中的 `查看拓扑影响` 原先只是页内锚点；同时 `topology[0].id` 使用的是 `n1 / n4` 这类拓扑节点 ID，而不是 `cmdb-host-001 / cmdb-db-001` 这类真实资源 ID；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将 `查看拓扑影响` 改为真正跳转到 `/cmdb/instances/:id` 的链接，并把原先的页内动作保留为 `查看本页影响摘要`，避免两个动作语义混杂；
  - 当前已新增基于 `alert id / rootResourceName / topology.name` 的前端兜底映射，即使本地 API 进程仍返回旧版 mock 数据，也能正确打开对应 `CMDB` 页面；
  - `拓扑与影响` 摘要区内的资源名称当前也已补成可点击，可直接下钻到 `CMDB` 资源详情；
  - 已完成浏览器验证：从 `http://localhost:3100/alerts/alert-002` 点击 `查看拓扑影响`，当前会正确进入 `http://localhost:3100/cmdb/instances/cmdb-db-001`；
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `工单处置中心` 从基础表单壳升级为处置工作区：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `工单处置中心` 列表页新增 `处理中 Incident / 待验证工单 / 已回写结论 / 重点关注` 四张摘要卡，使列表页先表达当前在途态势，再进入具体工单；
  - `Incident 详情页` 当前已新增 `Alert / CMDB / Knowledge / Closure` 四张联动卡，并继续统一为 `进入来源告警判断 / 进入资源影响链 / 进入知识预案 / 进入回写结论区` 这套动作语言，不再混用 `回到 / 查看` 等不同风格的按钮命名；
  - `Incident 详情页` 顶部当前已补充页面定位说明和状态 badge，并将 `处置建议` 区块升级为更适合扫读的三张卡片：`根因候选 / 推荐动作 / 当前结论`；
  - 当前已打通 `Incident -> Alert`、`Incident -> CMDB` 与 `Incident -> Knowledge` 三条下钻链路，避免工单处理脱离上下文；
  - 已完成浏览器回看：`http://localhost:3100/incidents` 当前已确认列表页摘要卡生效；`http://localhost:3100/incidents/inc-3001` 当前已确认联动中枢与回写区入口生效；
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `运营分析` 从占位页升级为晨会 / 复盘视图：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `今日活动告警 / 在途 Incident / 已回写结论 / 规则治理动作` 四张概览卡，用于先看平台主链路运行结果；
  - 页面当前已新增 `闭环效率` 区块，展示 `告警成立率 / 平均转单时长 / 平均恢复时长 / 知识命中率` 四类效率指标，便于晨会先看趋势再决定补哪里；
  - 页面当前已新增 `今日重点问题` 区块，并打通从运营分析直接下钻到 `告警 / CMDB / Incident / 事件治理 / 知识库` 的入口；
  - 页面当前已新增 `责任域分布` 表格与 `晨会建议顺序 / 今日治理收获` 两组复盘区块，用于总部快速判断风险域分布与当天治理效果；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `analytics-layout / analytics-focus-grid` 等样式，用于承接晨会视图与重点问题区块；
  - 已完成浏览器回看：`http://localhost:3100/analytics/overview` 当前已确认为真实运营分析页，不再是占位页面；
  - 已再次执行 `npm run build`，当前通过。

- 已继续把 `行业场景` 升级为 `IOT 行业场景`，并落地第一张平台化场景页：
  - 左侧一级菜单与顶部页面标题当前已统一改为 `IOT 行业场景`，语义从通用“行业场景”收口到与 `AutoOps-IOT` 更一致的 IOT / 车厂 / 产线方向；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把原先的 `产线健康` 占位页改为正式场景页，不再只是占位文案；
  - 页面当前已新增自绘的 `产线健康场景架构图`，按 `现场数据源 -> AutoOps-IOT 平台分析层 -> 场景输出` 三层结构表达数据源、平台模块和管理输出之间的关系；
  - 该架构图没有直接引用外部网站原图，而是基于当前平台已有模块名称重新组织为平台内场景示意图，避免版权与风格割裂问题；
  - 页面当前已新增 `建议入口`，可从场景页直接进入 `告警 / CMDB / 工单 / 知识库 / 运营分析`，让行业页与平台主链路形成真实联动；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `industry-architecture-board / industry-chip-grid / industry-module-grid` 等样式，用于承接自绘架构图与工业控制台风格布局；
  - 已完成浏览器回看：`http://localhost:3100/industry/line-health` 当前已确认为正式 `IOT 行业场景` 页面，自绘架构图与联动入口均生效；
  - 已再次执行 `npm run build`，当前通过。
  - 已完成浏览器回看：`http://localhost:3100/cmdb/instances/cmdb-db-001` 当前已显示真实拓扑图形布局与高风险节点高亮；
  - 已再次执行 `npm run build`，当前通过。
- 已继续把 CMDB 详情页补成资源上下文页：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `cmdbContextMap` 本地 mock 数据，用于为资源详情补充 `责任团队 / 升级路径 / 支持窗口 / 字段授权策略数` 等上下文摘要；
  - 资源详情页当前已新增 `资源上下文` 区块，并补充 `关联告警 / 关联 Incident / 最近变更 / 字段授权说明` 四类信息，使 CMDB 详情页不再只看字段和拓扑，还能直接看到资源当前发生了什么；
  - 当前 `MES 交易库主实例` 已可在资源页直接下钻到 `alert-002` 与 `inc-3001`，并看到与报工导入任务相关的高风险变更和字段访问控制口径；
  - 已完成浏览器回看：`http://localhost:3100/cmdb/instances/cmdb-db-001` 当前已显示完整的资源上下文页；
  - 已再次执行 `npm run build`，当前通过。

- 已完成第一波开发的首轮代码落地：
  - 根目录已切换为 `npm workspaces`，并补充 [`.npmrc`](/Users/gjy/Projects-IOT/AutoOps-IOT/.npmrc) 国内镜像源配置；
  - 已新增共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts)，统一 `UserSession / MenuPermission / OrgScope / ResourceDomain / FieldVisibility / CmdbInstanceSummary / CmdbInstanceDetail`；
  - 已新增最小 API 服务骨架：[apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts)、[apps/api/src/mock/sessions.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/sessions.ts)、[apps/api/src/mock/cmdb.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/cmdb.ts)，当前已提供 `/health`、`/auth/login`、`/auth/me`、`/cmdb/instances`、`/cmdb/instances/:id`、`/cmdb/instances/:id/relations` 示例接口，演示总部经理与子厂值班员的菜单差异、组织范围、资源域范围以及字段 `visible / masked / hidden`；
  - 已新增最小前端平台壳：[apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx)、[apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css)，当前包含登录页、应用壳层、左侧导航、顶栏、深浅色模式切换、工作台占位页、CMDB 列表页、CMDB 详情页、系统设置占位页和 403/404 占位页；
  - 根目录 `npm install` 已完成，已生成 `package-lock.json` 与 `node_modules`；
  - 已执行 `npm run build`，前后端构建通过。
- 当前受环境限制的项：
  - 当前沙箱环境禁止本地监听端口，直接运行 `node apps/api/dist/server.js` 会返回 `listen EPERM`；
  - 因此本轮已完成“代码和构建验证”，但未完成真正的本地 HTTP 联调或浏览器联调。
- 已继续完成第二波最小链路落地：
  - API 侧已新增 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts)，补充第二波独立 mock 数据：映射规则、映射调试 trace、告警列表和告警详情；
  - API 侧已在 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 新增 `/mapping/rules`、`/mapping/debug/run`、`/raw-events`、`/events`、`/events/:id`、`/alerts`、`/alerts/:id`、`/incidents`、`/alerts/:id/create-incident` 接口，形成“raw event -> 标准事件 -> alert -> incident”的最小独立链路；
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `MappingRuleSummary`、`MappingDebugTrace`、`AlertSummary`、`AlertDetail`，为第二波页面和接口统一 DTO；
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 进一步新增 `RawEventSummary`、`EventSummary`、`EventDetail`、`IncidentSummary`，用于承接第二波剩余链路；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增第二波最小页面：`Raw Events`、`标准事件`、`映射规则管理`、`映射调试台`、`告警工作台`、`告警分析页`、`Incident 工单`；相应样式已补到 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css)；
  - 第二波改动完成后，已再次执行 `npm run build`，前后端构建继续通过。
- 已完成本地联调可访问性验证：
  - 已重新执行根目录 `npm run build`，确认登录表单改造后的前后端仍可正常构建；
  - 已确认前端本地入口为 `http://localhost:3100/login`，浏览器实际可打开并进入登录页；
  - 已确认后端本地入口为 `http://localhost:3101`，`/health` 正常返回，`/auth/login` 可返回 demo token 与 session；
  - 已通过浏览器完成一次总部经理账号登录，成功进入 `dashboard`；
  - 当前已知非阻塞问题仅剩登录页和设置页的持续细化，不再存在 `favicon.ico` 缺失。
- 已完成本轮基础能力补强：
  - API 侧已新增用户偏好与审计日志 mock 能力，并在 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 暴露 `/preferences/me`、`/audit/logs` 两个接口；
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `AuditLogEntry`、`UserPreferences`，用于承接设置页与审计页壳；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把 `系统设置` 从占位页升级为可用页面，支持查看身份、保存默认落地页与紧凑表格偏好、查看审计日志壳、执行退出登录；
  - 登录页已补为标准表单提交流程，并增加 `autocomplete`；前端 [apps/web/index.html](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/index.html) 与 [apps/web/public/favicon.svg](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/public/favicon.svg) 已补齐 favicon；
  - 已修复会话恢复时的深链跳转问题：刷新 `/settings/profile` 等页面时，不再因恢复时序问题被错误打回 `/login`；
  - API 侧已新增最小测试集 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts)，当前覆盖 demo 登录、组织隔离、偏好持久化和重复建单幂等四类冒烟场景；
  - 已再次执行 `npm run build` 与 `npm test`，当前均通过；
  - 已重启本地 API 进程并验证 `/preferences/me`、`/audit/logs` 可用，浏览器已回归通过 `http://localhost:3100/settings/profile`。
- 已完成“接入源管理 + 可编辑映射规则”第一批可操作页面：
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `ConnectorSummary`、`ConnectorDraft`、`MappingRuleDraft`，用于承接接入源和规则配置；
  - API 侧 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已新增接入源 mock 数据与可变更内存仓；[apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `/connectors`、`POST /connectors`、`PATCH /connectors/:id`、`POST /mapping/rules`、`PATCH /mapping/rules/:id`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `接入源管理` 从占位页升级为可创建、可启停的页面，并将 `映射规则管理` 从只读表格升级为可新增、可编辑、可启停的页面；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充编辑区表单布局样式，支撑配置型页面继续扩展；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已新增接入源创建/更新、映射规则创建/更新的冒烟覆盖，当前 `npm test` 通过；
  - 已重启本地 API 并完成浏览器联调，当前 `http://localhost:3100/integrations/connectors` 可创建新接入源，`http://localhost:3100/integrations/mapping` 可创建新规则；本地演示过程中已成功生成 `conn-003` 和 `map-rule-003`。
- 已完成“映射调试回放 + 规则变更历史”增强：
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `MappingDebugSample`、`MappingRuleHistoryEntry`，并扩展 `MappingDebugTrace` 的回放步骤结构；
  - API 侧 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已新增调试样本池、规则变更历史仓与按样本返回不同调试 trace 的能力；
  - API 侧 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `/mapping/debug/samples`、`/mapping/rules/history`，并让 `/mapping/debug/run` 支持基于样本 ID 回放；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `映射规则管理` 页面补充为“规则列表 + 编辑器 + 变更历史”三段式布局，并将 `映射调试台` 升级为支持样本切换和回放步骤查看；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已新增规则历史与调试样本切换覆盖，当前 `npm test` 继续通过；
  - 已完成浏览器联调：`http://localhost:3100/integrations/mapping` 可查看规则历史，`http://localhost:3100/integrations/mapping/debug` 可在 `Prometheus 延迟异常` 与 `MES 数据库连接告警` 两个样本间切换，并看到不同的回放解释。
- 已完成“规则变更 -> 审计日志 -> 调试影响”闭环：
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已扩展 `AuditLogEntry` 与 `MappingDebugTrace`，支持 `targetId / relatedResourceId / relatedChanges / auditLogId` 等关联字段；
  - API 侧 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已在规则创建和更新时同步写入 `mappingRuleHistory` 与 `auditLogs`，并让调试回放返回近期相关变更与对应审计 ID；
  - 已修复规则更新时 `undefined` 覆盖字段的问题，避免 `PATCH` 请求把规则名或接入源字段污染为空；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `映射调试台` 补充“相关规则变更影响”区块，在 `规则历史` 中补充规则 ID 与历史记录 ID；
  - 已重启本地 API 并完成浏览器联调，当前 `http://localhost:3100/integrations/mapping/debug` 可直接看到 `规则 ID / 历史 ID / 审计日志 ID` 三者联动，例如 `map-rule-001 -> mrh-004 -> audit-005`；
  - 已再次执行 `npm run build` 与 `npm test`，当前均通过。
- 已将配置变更影响带入告警分析页：
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已扩展 `AlertDetail`，补充 `relatedMappingChanges` 与 `auditClues`；
  - API 侧 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已为告警详情补充“相关规则变更影响”和“审计线索”数据；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `告警分析页` 新增 `相关规则变更影响` 与 `审计线索` 两个区块，用于辅助判断根因候选是否受近期规则、权限或流程操作影响；
  - 已重启本地 API 并完成浏览器联调，当前 `http://localhost:3100/alerts/alert-001` 可直接看到 `map-rule-001 / mrh-004 / audit-005` 等联动线索；
  - 已再次执行 `npm run build` 与 `npm test`，当前均通过。
- 已将告警分析上下文带入 Incident 工单流：
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已扩展 `IncidentSummary` 与新增 `IncidentDetail`，用于承载根因候选、推荐动作、规则变更计数、审计线索计数和工单详情上下文；
  - API 侧 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已让 `createIncidentFromAlert` 在建单时继承告警分析上下文，并新增 `incidentDetails` 与 `getIncidentDetail`；
  - API 侧 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `GET /incidents/:id`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `Incident` 列表补充 `规则变更 / 审计线索` 摘要列，并新增 `Incident` 详情页，展示 `处置建议 / 相关规则变更 / 审计线索 / 处理备注`；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已新增“工单创建继承告警上下文”的覆盖，当前 `npm test` 继续通过；
  - 已重启本地 API 并完成浏览器联调，当前 `http://localhost:3100/incidents` 可查看上下文摘要，`http://localhost:3100/incidents/inc-3001` 可查看工单详情上下文。
- 已完成 Incident 状态流转与备注回写：
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `IncidentUpdateDraft`；
  - API 侧 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已新增 `updateIncident`，支持更新工单状态、追加处理备注，并将动作写入审计日志；
  - API 侧 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `PATCH /incidents/:id`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `Incident` 详情页补充 `更新工单状态` 与 `追加处理备注` 两个操作入口；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已新增状态流转与备注回写覆盖，当前 `npm test` 继续通过；
  - 已完成浏览器联调：`http://localhost:3100/incidents/inc-3001` 已实际追加备注“已联系业务侧确认，当前进入验证阶段。”，并将工单状态从 `处理中` 更新为 `待验证`；
  - 已验证审计日志新增 `incident.status.update` 与 `incident.note.add` 两条记录。
- 已完成 Incident -> Alert 状态联动闭环：
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已为 `AlertSummary` 增加 `linkedIncidentId`，并为 `IncidentSummary` 增加 `sourceAlertStatus`，用于承接告警与工单双向关联；
  - API 侧 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已新增工单状态到告警状态的映射逻辑：`新建/处理中 -> acknowledged`、`待验证 -> monitoring`、`已解决 -> resolved`，并在工单更新时同步回写 `alerts` 与 `alertDetails`；
  - API 侧同时补充 `incident.alert.sync` 审计动作，用于记录工单状态变更后对来源告警的联动结果；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在告警工作台补充 `关联 Incident` 列，在告警详情页补充 `告警状态 / 开单状态 / 关联 Incident`，并在 Incident 页面补充 `来源告警状态` 展示；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已新增“建单后回写告警状态”和“工单状态更新联动告警状态”的覆盖，当前 `npm test` 继续通过；
  - 已完成浏览器联调：`http://localhost:3100/incidents/inc-3001` 将工单状态更新为 `待验证` 后，`http://localhost:3100/alerts/alert-002` 已同步显示 `告警状态 = monitoring`、`开单状态 = 待验证`，并可反向跳转到 `inc-3001`。
- 已完成本轮检修修复：
  - API 侧 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已补齐告警详情、工单列表、工单详情、工单更新、从告警建单五类接口的组织范围校验，避免出现“列表已隔离，但详情和工单接口仍可越权读取”的漏洞；
  - API 侧新增 [apps/api/src/server.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.test.ts)，对 `hq_admin / plant_operator` 的组织范围访问辅助逻辑做了最小回归覆盖；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `createIncident / fetchIncidents / fetchIncidentDetail / updateIncidentRequest` 补充 `x-user-key` 透传，保证后端权限校验生效后前端仍可正常访问；
  - 前端已修复 Incident 详情页的状态下拉默认值问题，进入工单详情时会自动使用当前工单状态初始化，避免默认值与真实状态不一致；
  - 本轮检修后已再次执行 `npm run build` 与 `npm test`，当前均通过。
- 已完成告警分析页可操作化增强：
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已为 `AlertDetail` 增加 `recommendedRunbook`，用于承载值班动作清单；
  - API 侧 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已为两个演示告警补充分步骤 runbook，覆盖数据库平台组、一厂应用负责人、总部值班经理等责任建议；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在告警详情页新增 `处置编排` 区块、`通知责任团队` 操作入口，以及聚合 `最近变更 / 规则变更 / 审计线索 / 工单联动` 的 `事件时间线`；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 runbook 卡片和时间线样式，并修复开发态入口显式指向 `App.tsx`，避免 `App.js / App.tsx` 双轨导致页面与源码不一致；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充 runbook 数据存在性回归；
  - 已完成浏览器联调：`http://localhost:3100/alerts/alert-002` 可看到 `处置编排`、`事件时间线`、`查看 Incident`、`通知责任团队` 等新入口。
- 已完成平台内建“帮助与支持”入口：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在顶栏新增 `帮助与支持` 按钮，并新增 `/help/support` 页面；
  - 帮助页当前已覆盖平台目标、模块总览、建议使用路径、总部/子厂角色视角、字段级权限说明和当前开放模块状态，作为 AutoOps-IOT 的内建使用总览；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充帮助页卡片和总览布局样式；
  - 已修复开发态 `App.js / App.tsx` 入口兼容方式：当前 [apps/web/src/App.js](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.js) 仅作为 shim 转发到 `App.tsx`，确保浏览器开发态和 TypeScript 构建态一致；
  - 已完成浏览器联调：`http://localhost:3100/dashboard` 顶栏可见 `帮助与支持`，点击后 `http://localhost:3100/help/support` 可正常展示平台说明页。
- 已完成平台壳布局与帮助页重排：
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已将应用壳调整为 `侧栏固定 + 主内容独立滚动`，当前 `app-shell` 使用 `100vh`，左侧菜单和右侧内容区分离滚动；
  - 已将 `帮助与支持` 与 `深浅色模式` 从顶栏迁移到左侧底部工具区，形成“上方导航、下方全局工具”的后台布局；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已重排帮助页为更接近平台导览首页的结构，新增 `Hero 区`、`新用户先看这三件事`、`模块导览卡片`、`支持与后续` 等分区；
  - 已完成浏览器联调和脚本验证：滚动 `.main-content` 后 `.side-nav` 顶部位置保持不变，确认左侧菜单不会随内容下拉一起滑动；
  - 本轮完成后已再次执行 `npm run build` 与 `npm test`，当前均通过。
- 已完成告警页真实闭环动作接入：
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已新增 `AlertRunbookStep` 与 `AlertRunbookUpdateDraft`，用于承载 runbook 步骤和状态更新请求；
  - API 侧 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已新增 `notifyAlertTeam` 与 `updateAlertRunbookStep`，并在动作发生时同步写入 `auditLogs` 与 `alertDetails.auditClues`；
  - API 侧 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已新增 `POST /alerts/:id/notify` 与 `PATCH /alerts/:id/runbook/:stepId`，并复用既有组织范围权限校验；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `通知责任团队`、`runbook 步骤推进` 接到真实接口，动作完成后会刷新告警详情、审计线索和事件时间线；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已新增“通知责任团队写入审计线索”和“推进 runbook 步骤写入审计轨迹”两条覆盖；
- 已完成平台壳与设置中心重排：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将退出登录从“个人偏好”移到顶栏右上角，符合后台壳层的常见使用路径；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将系统设置拆成 `个人偏好 / 当前身份 / 审计日志壳 / 权限说明 / 多租户说明` 五个子页，先用 mock 与现有接口承接页面逻辑；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `团队管理` 页面和侧边导航入口，用于展示责任团队、值班角色、负责组织范围、资源域和通知方式；
  - API 侧 [apps/api/src/mock/sessions.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/sessions.ts) 已补充 `teams.view` 菜单权限，使总部与子厂演示账号都能进入团队管理页；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 与 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已重排 `帮助与支持` 页面，改为更偏首页式的横向卡片布局，并补上团队管理、权限说明、多租户说明三类导览卡；
  - 已再次执行 `npm run build` 与 `npm test`，当前均通过。
- 已补充全局前端排布约束：
  - [README.md](/Users/gjy/Projects-IOT/AutoOps-IOT/README.md) 已新增“前端设计原则”，明确说明型、入口型、标签型、步骤型卡片内容在桌面端默认横向栅格排布；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已隐藏左侧菜单内部滚动条样式，保留滚动能力但去掉上下滑动光标，减少侧栏视觉噪音；
  - 已再次执行 `npm run build`，当前通过。
- 已继续统一横向信息栅格：
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增通用 `info-card-grid` 横向信息栅格类，用于后续说明页、入口页和设置页复用；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `工作台` 中的重点概览、能力预留、权限范围说明改成更明确的横向卡片排布；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `系统设置` 中的偏好说明、权限说明、多租户说明统一切换到横向信息栅格，减少纵向堆叠；
  - 已再次执行 `npm run build`，当前通过。
- 已收紧整体后台排布并重做设置壳结构：
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已整体压缩后台密度，包括侧栏宽度、主内容边距、面板内边距、圆角、字段卡片间距和说明横幅尺寸，使页面更接近紧凑型后台控制台；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `系统设置` 改为“左侧菜单、右侧内容”结构，菜单固定显示全部设置项，点击后在右侧展示对应内容；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已为设置侧栏与右侧标题区补充渐变背景层，使设置区域和普通内容页形成更明显的视觉分层；
  - 已再次执行 `npm run build`，当前通过。
- 已继续做页面视觉收边：
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已进一步压缩帮助页 Hero、说明卡片和模块卡片的高度、圆角与间距，降低“首页宣传页”感，增强后台页面感；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `帮助与支持` 的各分区补 `section-panel` 节奏控制，并为 `团队管理` 首屏与团队卡片增加更稳定的管理页结构类；
  - 已再次执行 `npm run build`，当前通过。
- 已重排帮助与支持页横向栅格：
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已将 `平台总览` 调整为 4 张卡片横向一排，将 `建议使用路径` 调整为 3 张卡片横向一排；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已将 `模块导览` 调整为稳定的 3 列横向网格，并将 `角色与支持` 调整为 4 张卡片横向一排；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已同步把帮助页外层固定为单列分区容器，避免外层自动栅格干扰区块内横向布局；
  - 已再次执行 `npm run build`，当前通过。
- 已调整帮助页团队管理入口归属：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将帮助页中的 `查看团队管理` 入口改为跳转到 `系统设置 -> 团队管理`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `/settings/teams` 子页，并将原 `/teams` 路由改为重定向，避免旧链接失效；
  - 已重新执行 `npm run build` 并重启前端本地开发服务，当前 `http://localhost:3100/` 为最新页面。
- 已按“可读性优先”继续重做帮助页：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `平台总览` 调整为更接近生命周期阶段说明的 4 张宽卡结构，并把阶段标签改成 `阶段 01-04`；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已将帮助页的 `平台总览` 调整为 2 列宽卡、`模块导览` 调整为 2 列宽卡、`角色与支持` 调整为 2 列宽卡，避免中文被压成碎行；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将工作台中的 `接入与映射 / 告警分析 / 闭环联动` 三张重点卡固定为整行横向排布；
  - 已再次执行 `npm run build`，当前通过。
- 已继续优化帮助页与系统设置页层级：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已保持帮助页按“宽卡可读”方式组织，允许不同区块使用不同列数，不再强制所有卡片一行塞满；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将系统设置右侧内容调整为 `主内容卡 + 说明卡` 的双栏结构，团队管理则保留单列全宽内容；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `settings-page-grid / settings-note-panel / settings-readable-grid` 等样式，用于增强设置页的层次感和留白节奏；
  - 已再次执行 `npm run build`，当前通过。
- 已继续优化集成与采集页与内容防溢出约束：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `接入源管理` 调整为 `主表格区 + 右侧配置说明区` 结构，并补接入源概览卡片；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `映射规则管理` 的编辑区和规则历史区统一切到说明型侧栏风格，减少页面块之间的割裂；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充卡片、按钮、标题、表格单元的 `overflow-wrap / word-break / min-width` 防护，降低长文本、长标签、长字段把卡片或表格撑坏的风险；
  - 已再次执行 `npm run build`，当前通过。
- 已按“大卡优先”继续重排帮助页与团队管理：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `平台总览` 调整为单独一张大卡，按阶段顺序在卡片内完整展开；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `建议使用路径 / 模块导览 / 角色与支持` 调整为大卡主导的混排结构，允许两张一行、宽窄搭配，但不再使用密集小卡网格；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `系统设置 -> 团队管理` 顶部摘要区改为 `Current Section + Summary` 结构，去掉重复的 `Team Management` 主标题，并保留 `团队路由 / 字段授权 / 升级路径` 的宽摘要布局；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `help-mixed-grid / help-card-span-2 / team-header-grid / team-summary-grid` 等样式，用于支持宽窄混排和横向摘要；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support` 与 `http://localhost:3100/settings/teams` 两个页面。
- 已继续完成帮助页最终精修：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `平台总览 / 建议使用路径 / 模块导览 / 角色与支持` 的大卡补充辅助说明层，形成“主句 + 辅助说明”的更成熟说明页结构；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为阶段卡、步骤卡、模块卡和角色卡增加 `关键词 / 常看入口 / 适合场景` 这类短辅助信息，提升扫读效率；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已为帮助页引导卡补充 `help-intro-card` 和辅助说明行高设置，进一步改善大卡阅读节奏；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support`。
- 已继续完成帮助页页内导航与团队管理首屏修整：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `帮助与支持` 新增 `页内导航` 卡片，当前支持在同页内跳转 `平台总览 / 建议使用路径 / 模块导览 / 角色与支持` 四个稳定区块；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已参考售前平台的实现思路，改为按真实滚动容器和顶部遮挡区计算偏移，而不是直接使用原生 `scrollIntoView`，避免章节标题被顶栏或导航卡片压住；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已将帮助页的说明区块进一步改为“宽窄搭配”的横向阅读布局，并为 `系统设置 -> 团队管理` 补充 `team-management-layout`，降低首屏摘要与团队卡片的拥挤感；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support` 与 `http://localhost:3100/settings/teams`。
- 已继续收口帮助页入口与侧栏导航表达：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已移除 `帮助与支持` Hero 区中的 `进入告警分析 / 查看团队管理 / 查看权限说明` 三个快捷入口，避免帮助页首屏出现重复跳转按钮；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为左侧主导航九个一级菜单补充独立图标，并保持全部为本项目内重写的轻量 SVG，不与售前平台形成代码耦合；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `nav-item-icon` 与菜单行内布局样式，确保图标加入后侧栏仍保持紧凑、对齐和可读；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support`。
- 已继续完成帮助页与侧栏视觉精修：
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已进一步调整左侧菜单的图标尺寸、图标底板、菜单圆角与 hover 位移，使导航从“纯文字列表”更接近稳定的后台模块导航；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已同步放大 `帮助与支持` 中的 Hero 卡、页内导航卡和区块卡片的内边距与间距，并微调标题与正文行高，提升页面的阅读节奏；
  - 本轮只收口样式比例，没有扩展新功能或改动业务逻辑；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support`。
- 已继续完成帮助页最终版式收口：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `模块导览` 与 `角色与支持` 的卡片补充 `standard / compact / featured / focus / wide` 分层类名，不再让所有说明卡片使用完全平均的网格关系；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已为上述卡片层次补充最小高度、强调底色和拉伸对齐规则，使帮助页更接近“有主次的产品说明页”，而不是均匀拼卡；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support`。
- 已继续按售前平台风格收紧帮助页阅读节奏：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `平台总览` 从纯段落说明改为“总述 + 四张阶段卡片”结构，使 `平台总览 / 建议使用路径 / 模块导览 / 角色与支持` 在视觉语言上统一为卡片体系；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已同步压缩帮助页卡片内边距、辅助文案字号和行高，并将卡片内文本从更激进的 `overflow-wrap: anywhere` 调整为更自然的换行方式，减少中文说明被窄列挤成碎行的问题；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support`。
- 已继续统一帮助页 section 结构：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已去掉 `平台总览` 外层多余的包裹卡片，并将 `建议使用路径 / 模块导览 / 团队管理 / 角色支持 / FAQ` 全部改为与 `平台总览` 一致的“单层主卡 + 内部子卡”结构；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增帮助页独立的 `团队管理` 和 `FAQ` section，同时把页内导航扩展到 6 个稳定区块；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已同步收敛模块导览、角色支持和 FAQ 的网格规则，减少不同 section 之间的结构跳变；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support`。
- 已继续调整帮助页首屏层级：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `页内导航` 提升到帮助页最上方，使页面进入后先看到目录，再进入正文阅读；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将原先较重的 `帮助与支持` Hero 收缩为更轻的首屏说明卡，并把平台主线口径合并进 `平台总览`，减少首屏重复表达；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `help-summary-bar` 相关样式，用于支持“顶部导航 + 轻量说明卡”的新层级；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support`。
- 已继续合并帮助页首屏信息：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已去掉独立的 `帮助与支持` 说明卡，并把其中的 `当前角色 / 阅读建议 / 首屏阅读说明` 合并到页内导航顶部；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已将页内导航改为“顶部说明区 + 下方导航按钮区”的统一块级结构，避免首屏再次出现两张相邻说明卡；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support`。
- 已继续压缩页内导航顶部文案与层次：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已去掉页内导航顶部的 `帮助与支持` 标题和“先通过页内导航...”引导语，改为更直接的 `页内导航` 主标题；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `当前角色` 与 `阅读建议` 改为横向说明块，不再使用独立说明卡；
  - 前端 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已增强页内导航整体的色阶对比，并为导航按钮区增加独立浅色承载层，使其与正文区更容易区分；
  - 已再次执行 `npm run build`，并通过浏览器实际检查 `http://localhost:3100/help/support`。
  - 已完成浏览器联调：`http://localhost:3100/alerts/alert-002` 点击 `通知责任团队` 后，页面出现 `alert.team.notify` 审计线索；点击 `开始执行` 后，runbook 步骤状态变为 `执行中`，并新增 `alert.runbook.step.update` 时间线记录。
- 已完成 Incident 处置结论回写到告警页：
  - 共享类型包 [packages/shared/src/index.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/packages/shared/src/index.ts) 已为 `IncidentSummary / IncidentDetail` 增加 `resolutionSummary`，并为 `AlertDetail` 增加 `latestIncidentConclusion`；
  - API 侧 [apps/api/src/mock/observability.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/observability.ts) 已让 `updateIncident` 支持 `conclusion`，并在回写时同步更新来源告警的最新结论、审计线索与时间线；
  - API 侧 [apps/api/src/server.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/server.ts) 已补齐 `PATCH /incidents/:id` 对 `conclusion` 字段的透传；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 Incident 详情页新增 `处置结论回写` 输入与操作按钮，并在告警分析页新增 `工单结论回写` 区块；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已补充“工单结论回写后同步告警结论”的覆盖；
  - 已完成浏览器联调：`http://localhost:3100/incidents/inc-3001` 回写结论后，`http://localhost:3100/alerts/alert-002` 已同步展示最新结论，并新增 `incident.conclusion.sync` 审计线索与事件时间线。
- 已继续落地“平台原生最小闭环 + 第三方增强对接”的 CMDB / Incident 能力入口：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `CMDB 模型定义 / 关系拓扑 / CMDB 对接` 三个原生工作面，对应路由为 `/cmdb/models`、`/cmdb/relations`、`/cmdb/sync`，分别承接模型字段定义、实例关系维护和第三方 CMDB 同步策略；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `新建工单 / 建单规则 / ITSM 对接` 三个工单工作面，对应路由为 `/incidents/create`、`/incidents/rules`、`/incidents/sync`，分别承接原生建单、自动建单规则和第三方 ITSM 对接；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步在 `CMDB 实例列表` 顶部加入 `模型定义 / 资源实例 / 关系拓扑 / CMDB 对接` 入口，在 `Incident 列表` 顶部加入 `新建工单 / 建单规则 / ITSM 对接` 入口，避免值班排障链路必须跳出当前主工作面；
  - 这组页面当前采用的产品口径已统一为：平台可以独立建模、建关系、建工单，未接第三方时也能形成最小闭环；接入第三方 CMDB / ITSM 后，则作为主数据与协同增强能力使用；
  - 已重新执行 `npm run build`，当前通过，构建产物仅保留 Vite chunk size 警告，无阻塞错误；
  - 已完成浏览器回看：
    - `http://127.0.0.1:3100/cmdb/instances` 顶部已可见 `模型定义 / 资源实例 / 关系拓扑 / CMDB 对接`
    - `http://127.0.0.1:3100/incidents` 顶部已可见 `新建工单 / 建单规则 / ITSM 对接`
    - `http://127.0.0.1:3100/cmdb/models` 已显示原生模型定义与字段权限工作面
    - `http://127.0.0.1:3100/cmdb/relations` 已显示关系维护、拓扑校验与规则推断工作面
    - `http://127.0.0.1:3100/cmdb/sync` 已显示第三方 CMDB 同步与字段冲突策略工作面
    - `http://127.0.0.1:3100/incidents/create` 已显示原生建单草稿与来源对象选择工作面
    - `http://127.0.0.1:3100/incidents/rules` 已显示自动建议建单、自动建单与关联已有工单规则工作面
    - `http://127.0.0.1:3100/incidents/sync` 已显示第三方 ITSM 双向同步与回写策略工作面
- 已继续把原生 CMDB / Incident 能力嵌回值班主链路，而不是只停留在列表页入口：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `智能告警研判 -> 告警详情` 新增 `就地补录与关联` 区，当前提供 `新建工单 / 关联已有工单 / 新建资源实例 / 关联现有资源` 这组上下文动作，值班人员在判断告警时可直接补齐闭环对象；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `事件接入治理 -> 标准事件详情` 新增 `原生补录动作` 区，当前提供 `新建资源实例 / 绑定模型或关联现有资源 / 生成工单 / 进入当前工单` 这组动作，避免标准事件确认可信后还要跳出当前页面找入口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已修正 `resolvePageMeta()` 中 `/incidents/create`、`/incidents/rules`、`/incidents/sync` 的匹配顺序，避免这些页面被 `/incidents/:id` 的详情口径误命中，导致页头摘要和实际工作面不一致；
  - 已重新执行 `npm run build`，当前通过，构建仍仅保留 Vite chunk size 警告；
  - 已完成浏览器回看：
    - `http://127.0.0.1:3100/alerts/alert-002` 当前已显示 `就地补录与关联`，并可见 `再建工单草稿 ↗ / 进入当前工单 ↗ / 新建资源实例 ↗ / 关联现有资源 ↗`
    - `http://127.0.0.1:3100/events/evt-2002` 当前已显示 `原生补录动作`，并可见 `新建资源实例 ↗ / 关联现有资源 ↗ / 生成工单 ↗ / 进入当前工单 ↗`
    - `http://127.0.0.1:3100/incidents/create` 当前页头摘要已修正为 `原生创建 Incident，并关联告警、资源、知识和责任组。`
- 已继续把“上下文动作”推进到实际预填，而不只是跳转入口：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已让 `/incidents/create` 支持读取 `fromAlert` 与 `fromEvent` 参数，当前会自动带入 `工单标题 / 来源对象 / 主资源 / 责任组 / 优先级 / 处置说明`，并在页首显示 `当前带入` 提示，减少值班人员重复录入；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已让 `/cmdb/instances?mode=create` 支持读取 `fromAlert` 与 `fromEvent` 参数，当前会在 `CMDB 实例列表` 顶部显示 `待补录资源上下文`、建议模型、推荐主资源和补录建议，帮助用户从告警/事件直接回到资源补录流程；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已顺手去重 `新建工单 -> 来源对象` 下拉中的重复选项，避免参数预填时出现两条相同来源；
  - 已重新执行 `npm run build`，当前通过，构建仍仅保留 Vite chunk size 警告；
  - 已完成浏览器回看：
    - `http://127.0.0.1:3100/incidents/create?fromAlert=alert-001` 当前已自动带入 `MES 网关应用响应时间异常升高 / P1 / MES 网关应用主机 / MES 平台组`
    - `http://127.0.0.1:3100/incidents/create?fromEvent=evt-2002` 当前已自动带入 `MES 交易库连接数逼近上限 / 标准事件 evt-2002 / MES 交易库主实例 / 数据库平台组`
    - `http://127.0.0.1:3100/cmdb/instances?fromAlert=alert-002&mode=create` 当前已显示 `待补录资源上下文`、`数据库模型` 建议和 `MES 交易库主实例` 推荐资源
- 已继续把 `告警 runbook` 与 `Incident 状态` 做协同约束，避免工单提前进入收尾状态：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `Incident 详情` 中回读来源告警详情，当前会显示 `runbook 完成度` 与未完成步骤清单；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `待验证 / 已解决` 的状态推进规则改为受来源告警 runbook 和结论回写共同约束：
    - 进入 `待验证` 前，需要来源告警 runbook 全部完成；
    - 进入 `已解决` 前，需要来源告警 runbook 全部完成，且当前 Incident 已补充处置结论；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前会在状态下拉下方直接展示阻断原因，例如 `来源告警仍有 2 个 runbook 步骤未完成` 或 `请先补充处置结论回写，再推进到已解决`，避免只做静默禁用；
  - 已重新执行 `npm run build`，当前通过，构建仍仅保留 Vite chunk size 警告；
  - 已完成浏览器回看：
    - `http://127.0.0.1:3100/incidents/inc-3001` 当前已显示 `runbook 完成度 1/3`
    - `http://127.0.0.1:3100/incidents/inc-3001` 当前状态下拉已限制为仅可选 `新建 / 处理中`，`待验证 / 已解决` 未放开
    - `http://127.0.0.1:3100/incidents/inc-3001` 当前已显示阻断说明：来源告警仍有 `核对批量导入任务和长事务清单 / 回写 Incident 结论并沉淀知识条目` 两个步骤未完成
- 已继续把 `Incident 状态 -> 告警状态` 的反向协同结果显式展示出来：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `Incident 详情` 概览区新增 `反向同步结果` 字段，当前会根据工单目标状态直接预览来源告警将被回写为 `acknowledged / monitoring / resolved` 中哪一个状态；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `更新工单状态` 下方补充 `同步预览` 提示，避免值班人员只看到工单状态变化，看不到来源告警会如何联动；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前在状态更新成功后，会将成功提示改为 `工单已更新，来源告警同步为 ...`，不再只给出泛化的“工单已更新”；
  - 已重新执行 `npm run build`，当前通过，构建仍仅保留 Vite chunk size 警告；
  - 已完成浏览器回看：
    - `http://127.0.0.1:3100/incidents/inc-3001` 当前已显示 `来源告警状态 acknowledged`
    - `http://127.0.0.1:3100/incidents/inc-3001` 当前已显示 `反向同步结果 acknowledged`
    - `http://127.0.0.1:3100/incidents/inc-3001` 当前状态下拉下方已显示 `同步预览：来源告警将回写为 ACKNOWLEDGED`
- 已继续把同一套闭环语言回显到 `告警详情`，避免工单侧和告警侧读到两套口径：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `告警详情 -> 工单回写` 区新增 `闭环同步结果` 说明条，当前会按 `Incident` 状态直接给出值班动作提示，例如“仍在处理中”“已进入恢复验证”“已完成闭环”这组表达；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `工单回写` 区新增 `告警同步状态` 卡片，并使用与告警列表一致的状态色阶，让值班人员在告警页就能直接看到当前是否已被 `Incident` 推动到 `acknowledged / monitoring / resolved`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步把 `下一步动作` 的说明改成“告警状态、责任团队、工单结论和 Incident 阶段一致回写”，使告警页的闭环语义与工单页保持一致；
  - 已重新执行 `npm run build`，当前通过，构建仍仅保留 Vite chunk size 警告；
  - 已完成浏览器回看：
    - `http://127.0.0.1:3100/alerts/alert-002` 当前已显示 `闭环同步结果`
    - `http://127.0.0.1:3100/alerts/alert-002` 当前已显示 `告警同步状态 acknowledged`
    - `http://127.0.0.1:3100/alerts/alert-002` 当前 `工单回写` 区已明确说明“当前已由处理中的 Incident 反向推动告警状态同步”
- 下一步建议：
  - 继续把 `工单回写 / 闭环同步结果` 做成更强的状态卡样式，例如对 `monitoring / resolved` 使用更醒目的横向大卡提示；
  - 或继续扩展 `帮助与支持`，补 FAQ、接入规范、规则编写规范、字段权限申请说明和常见处置 SOP。
- 已继续完成 `CMDB 模型页` 的第一阶段职责拆分：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `/cmdb/models` 收口为轻量 `模型目录页`，当前只保留 `Model Driven CMDB` 主卡、模型新建入口和已有模型目录卡片，不再在目录页混放字段与关系编辑工作面；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `/cmdb/models/:id` 对应的 `单模型维护页`，当前统一承接 `概览 / 字段 / 关系` 三个视图，并保留 `编辑模型 / 删除模型 / 查看实例 / 字段类型 / 新增字段 / 新增关系` 这组动作；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已把原先混在模型页里的字段表格和关系维护工作面完整迁入单模型页，其中 `字段结构` 仍保留紧凑列设置与 `查看 / 编辑 / 删除` 操作，`模型关系` 仍保留出边/入边分区与二级编辑面板；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-model-directory-card / cmdb-maintain-shell / cmdb-maintain-tab-strip / cmdb-maintain-tab` 等样式，用于承接目录卡片和维护页页签导航；
  - 已执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续增强 `CMDB 单模型维护页` 的第二阶段治理效率：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `概览` 视图中新增 `概览治理 / 字段治理 / 关系治理` 三张维护入口卡，当前可直接从摘要区跳到对应工作面，不必再先读完整页后手动找入口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `字段结构` 新增 `全部字段 / 必填字段 / 受控字段 / 枚举字段` 四类筛选，当前可以更快聚焦高权重治理字段，而不是始终在整张字段表里扫读；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `模型关系` 新增按 `路径组` 的过滤条，当前可按默认主链或上游约束分别查看出边/入边关系，避免关系稍多后再次退化成无差别列表；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-maintain-entry-grid / cmdb-maintain-entry-card / cmdb-filter-strip / cmdb-filter-chip` 等样式，用于承接治理入口卡和筛选条；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续完成 `CMDB 单模型维护页` 的第三阶段主链提示：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在模型维护页顶部新增 `模型主链` 横向切换带，当前会把 `业务系统 / 主机 / 数据库` 三段标准模型并排展示，并支持直接在这三段之间切换维护；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `模型关系` 视图中新增 `主链推荐 / 邻接模型 / MES/QMS 主链提示` 区块，当前会根据当前模型所处层级自动给出推荐关系预设，并可一键带入到关系编辑面板；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已复用平台现有的 `MES 主链 / QMS 主链` mock 提示，把“业务系统 -> 主机 -> 数据库”这套业务链口径前移到模型层，而不是只在实例详情页里出现；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-model-switch-band / cmdb-model-switch-chip / cmdb-model-peer-card / cmdb-relation-recommend-card / cmdb-chain-hint-card` 等样式，用于承接主链切换带和关系推荐卡；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续打通 `CMDB 实例详情 -> 模型维护页` 的上下文回跳：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `buildCmdbModelMaintainPath()`，当前支持带 `tab / pathGroup / relationKey / fromInstance / fromInstanceName` 等参数跳转到单模型维护页；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已让 `实例维护 / 关系维护 / 默认路径展开 / 当前已绑定关系 / 当前关系约束` 这些实例详情区块都能直接回到所属模型的 `概览` 或 `关系治理` 视图，不再需要人工回模型目录再二次查找；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已让模型维护页读取上述上下文参数：若从实例详情回跳并带了 `relationKey / pathGroup`，当前会自动切到 `关系` 视图、过滤到对应路径组，并高亮对应模型关系卡；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-model-relation-card-focused`，用于承接实例回跳后的关系卡聚焦状态；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把 `CMDB 实例列表` 接入模型治理闭环：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `运行态实例表` 中新增 `操作` 列，当前每条实例记录都可直接执行 `查看实例 / 字段治理 / 关系治理`；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前会在从实例列表进入 `字段治理 / 关系治理` 时自动带入 `fromInstance / fromInstanceName` 上下文，保证模型维护页知道是从哪条实例记录回跳上来的；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前在从实例列表进入 `关系治理` 时，会默认落到 `service_stack` 主路径组，先服务 `业务系统 -> 主机 -> 数据库` 这条业务主链的阅读与治理；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续增强 `CMDB 实例列表` 的模型视角：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `按模型看实例` 区块，当前支持按模型筛选实例，并先按模型聚合出实例数、风险实例数、告警数与 Incident 数，再进入具体实例明细；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在每张模型分组卡中补入样本实例、`进模型字段治理` 与 `进模型关系治理` 两个入口，使用户可以先从模型视角判断，再回到实例或模型维护页继续操作；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前运行态实例表会自动承接上方模型筛选结果，只展示当前模型下的实例明细；若筛选结果为空，会给出明确的空态提示；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-instance-group-grid / cmdb-instance-group-card / cmdb-instance-group-sample` 等样式，用于承接模型分组卡和样本实例入口；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续增强 `CMDB 实例列表` 的值班阅读模式：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已新增 `风险优先 / 业务主链优先 / 当前模型优先` 三种实例列表视图切换，不再只依赖单一的模型分组或表格阅读方式；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `风险优先` 视图中新增风险实例卡，当前会优先显示高风险或带告警/Incident 上下文的实例，并直接给出 `查看实例 / 回模型治理` 入口；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `业务主链优先` 视图中复用现有 `MES 主链 / QMS 主链` 配置，将 `业务系统 -> 应用主机 -> 数据库` 三段实例在列表层直接并排展示，避免必须进入实例详情后才看到业务链；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前运行态实例表会自动承接上方视图切换结果：`风险优先` 下走风险排序，其余模式继续承接模型筛选；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-instance-priority-grid / cmdb-instance-priority-card` 等样式，用于承接风险实例卡视图；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续收口 `CMDB 模型目录 / 模型维护` 的信息架构：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `/cmdb/models` 的页面口径统一为 `模型目录`，当前页面只承担模型浏览、模型创建和进入维护三类动作，不再继续混用“模型定义”称呼；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将目录页中的常驻 `新建模型` 大面板移除，改为右上 `新建模型` 按钮触发的二级创建面板；创建成功后仍直接进入 `/cmdb/models/:id` 的 `模型维护` 页面；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已统一多处关键文案与动作命名，包括 `进入模型目录 / 回模型目录 / 查看模型目录 / 模型维护`，避免“模型定义 / 模型目录 / 模型维护”三种说法混用；
  - 这一轮没有改后端接口，只收敛前端页面职责、按钮层级和命名逻辑；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续清理 `模型定义` 旧称呼在用户可见区域的残留：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已补齐 `/cmdb/models/:id` 的页头摘要，使其明确对应 `模型维护` 页面，而 `/cmdb/models` 则明确对应 `模型目录` 页面；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已同步调整顺序流与入口动作中的文案，例如 `查看模型目录 / 进入模型维护 / 回模型目录`，不再在页头或入口里出现旧的“模型定义”表达；
  - 当前代码中的用户可见文案已不再残留 `模型定义 / 回模型定义 / 查看模型定义` 这类旧命名，后续功能迭代可统一基于 `模型目录 / 模型维护` 两层口径继续推进；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续收口 `模型创建 / CMDB 对接 / 实例关系维护` 的优先级与闭环：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已将 `模型目录` 页中的完整 `模型 -> 字段 -> 关系 -> 实例` 顺序流移除，避免与 `模型维护` 页重复表达；当前目录页只承担浏览、创建和进入维护三类动作；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `CMDB 对接` 页补齐 `新增同步源` 的最小可用闭环：点击后会打开二级创建面板，可录入同步源名称、来源类型、接入地址、同步范围和状态，并立即回显到同步源列表；
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已重新排布实例详情中的关系工作面：`当前已绑定关系` 现已独立前提为单独大卡，优先于 `绑定相邻实例` 与 `当前关系约束`，更符合“先看已补链路，再执行补关系动作”的值班节奏；
  - 这一轮没有新增后端接口，仍以现有 mock 和前端状态承接交互闭环；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续增强 `CMDB 实例列表 -> 业务主链优先` 的治理导向：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已在 `MES / QMS` 两条业务主链卡下补入三类治理提示：`待补关系 / 待补字段 / 待补责任归属`，当前不再只是横向展示 `业务系统 -> 主机 -> 数据库`，而是直接给出下一步治理入口；
  - 这组三类提示会复用现有共享 mock 上下文，按每条业务链的告警、Incident 和责任团队摘要动态给出提示文案，并分别跳转到 `模型关系治理 / 模型字段治理 / 实例责任链阅读`；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-chain-governance-card / cmdb-chain-governance-grid / cmdb-chain-governance-item`，并增加移动端单列收缩规则，保证主链卡片在桌面和窄屏下都能稳定阅读；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把 `业务主链优先` 下的治理提示收口为状态化优先级：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为 `待补关系 / 待补字段 / 待补责任归属` 三张治理卡补入 `需立即处理 / 建议补齐 / 当前稳定` 三级状态，当前会按拓扑风险、告警、Incident 和责任闭环情况自动判定卡片权重；
  - `待补关系` 当前会优先放大主机侧拓扑高风险和数据库告警抬升场景，`待补责任归属` 会优先放大已进入 Incident 但仍需核对升级路径的场景，而相对稳定的字段或责任卡则回落为更轻的稳定样式；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-chain-governance-head` 以及 `critical / warning / stable` 三档卡面视觉层级，桌面端保持并排阅读，移动端仍按单列收缩；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续增强 `业务主链优先` 治理卡的可解释性：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 已为三张治理卡补入 `触发原因摘要`，当前会直接回显 `风险实例数 / 链路告警数 / Incident 数 / 近期变更 / 当前责任团队` 等依据，不再只给出状态结论；
  - `待补关系` 会显示诸如 `主机侧拓扑高风险`、`数据库告警数` 这类证据，`待补字段` 会显示 `业务系统告警 / 主机告警 / 近期变更`，`待补责任归属` 会显示 `Incident / 链路告警 / 应用责任团队`，便于值班人员理解为什么当前卡片被判为高权重；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-chain-governance-reasons` 用于承接这组标签化原因摘要，并继续复用现有 badge 体系保持整页风格一致；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把 `业务主链优先` 中的证据标签推进为可点击上下文入口：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已让治理卡里的 `风险实例 / 数据库告警 / 主机侧拓扑高风险 / 近期变更 / Incident / 应用责任团队` 等证据标签直接跳到对应实例详情或关系维护锚点，不再只是静态说明；
  - 关系类证据当前优先跳到链路上的业务系统、主机或数据库实例详情，责任团队标签则会直接落到实例详情中的 `关系维护` 区块，减少值班人员在链路页和详情页之间二次查找；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补齐这组 badge 链接的展示约束，保证其仍保持证据标签的视觉，不退化为普通正文链接；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续重排 `CMDB 实例详情` 的主阅读区与次级治理区：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已在实例详情首屏新增 `实例阅读导航`，把 `路径化拓扑视图 / 默认路径展开 / 治理与维护` 三组入口前置出来，用户进入详情后可先按“读当前资源”而不是立即进入编辑表单；
  - 原先放在首屏的 `实例维护 / 关系维护` 工作面已整体下沉到新的 `治理与维护` 区块；`绑定相邻实例 / 当前关系约束 / 资源字段与可见性` 也已补齐锚点，使实例页更明确地区分“先读路径与影响”与“再做治理动作”；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-reading-nav-grid / cmdb-reading-nav-card`，并补齐窄屏下的单列收缩规则，保证实例详情的首屏信息密度仍可控；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把 `实例详情` 的辅助信息压缩为右侧辅助列：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将 `继续处置入口` 与 `补充判断依据` 从主阅读流中抽出，和 `默认路径展开` 并排形成 `主阅读区 + 右侧辅助列`，让实例详情首屏更聚焦主链路径与影响判断；
  - 右侧辅助列当前统一承接 `责任团队 / 升级路径 / 回收动作 / 关系说明 / 关联告警 / Incident / 最近变更 / 字段授权说明`，同时修正了锚点口径：`看已绑定关系` 现在会落到真正的 `当前已绑定关系` 区块，不再误跳到证据区；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-detail-focus-layout / cmdb-detail-focus-main / cmdb-detail-focus-side / cmdb-side-evidence-grid`，并补齐窄屏回退为单列的布局规则；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把 `实例详情` 中分散的关系区收口为单一工作台：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将 `当前已绑定关系 / 绑定相邻实例 / 当前关系约束` 三段独立大卡合并为一个 `关系治理工作台`，减少在三张卡之间来回跳读；
  - 工作台当前采用 `左侧看已绑定关系，右侧做绑定和核对约束` 的结构：左侧先确认当前链路补到了哪一步，右侧直接完成 `路径组过滤 / 选关系 / 选目标实例 / 核对模型约束`，保持“先读现状，再动作”的节奏；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-relation-workbench / cmdb-relation-workbench-grid / cmdb-relation-workbench-side / cmdb-relation-workbench-section`，并补齐窄屏下的单列回退；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把 `CMDB 实例列表` 的视图切换区收口为工作台头部：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将原先一排 `风险优先 / 业务主链优先 / 当前模型优先` 切换按钮升级为三张 `值班模式卡`，每张卡都会直接说明当前模式的阅读目的，不再只是普通筛选器；
  - 列表页头部当前会按模式同步显示摘要信息：`风险优先` 展示高优实例、告警上下文和 Incident 数；`业务主链优先` 展示主链条数与活动链路数；`当前模型优先` 展示模型组、实例数和当前范围，帮助用户在切模式前就理解当前工作台口径；
  - `按模型看实例` 区块也已补入对应的范围摘要，当前可直接看到所选模型范围内的模型组数、实例数和风险实例数，避免模型筛选只剩一排 chip；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-workbench-switch / cmdb-workbench-mode-card / cmdb-workbench-summary`，并补齐窄屏下的单列回退；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续按“业务链阅读优先”的思路重排 `CMDB 实例详情`：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已把 `路径化拓扑视图` 改为横向业务链排布，每条路径会按 `上游 -> 当前实例 -> 下游` 的顺序在一行内优先完整展示；当链路较长时，节点会自动收缩并自然折行，不再维持之前分段块状的阅读方式；
  - `默认路径展开 / 继续处置入口 / 补充判断依据` 当前已从“默认路径 + 右侧辅助列”的布局改回三张独立大卡，均独占一行，阅读节奏改为 `先看路径 -> 再看默认骨架 -> 再决定动作 -> 最后看证据`；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-topology-sequence / cmdb-topology-sequence-node / cmdb-topology-sequence-arrow` 用于承接横向链式排布，同时移除旧的右侧辅助列布局样式；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把 `默认路径展开` 收口为“每条业务链一张横向大卡”：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将默认路径从多列小卡改为单列独占一行的大卡；每张卡内部按 `卡头摘要 -> 主链骨架 -> 当前绑定状态 -> 动作区` 的优先级排布，更符合分析业务系统链时的阅读顺序；
  - 每张默认路径卡当前会先展示路径标题、路径组和主链是否补齐，再用横向链条展示 `上游 -> 当前实例 -> 下游`，并在下方回显 `模型默认骨架` 与 `当前绑定状态`，避免用户在多个同权小块之间自己拼接链路；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-path-card-head / cmdb-path-card-summary / cmdb-path-sequence / cmdb-path-sequence-node / cmdb-path-sequence-arrow`，并把 `cmdb-path-grid` 收口为单列布局；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把 `路径化拓扑视图` 与 `默认路径展开` 合并为统一的 `业务系统链视图`：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已移除实例详情里两套重复的链路卡展示，不再先显示一组 `路径化拓扑视图` 卡、再显示一组 `默认路径展开` 卡；
  - 页面现在保留一套统一的 `业务系统链视图` 大卡：上方图板仍负责整体风险感知，下方只保留一组链路卡，统一承接 `主链阅读 + 模型骨架 + 当前绑定状态 + 动作入口`，减少用户反复阅读同一条业务链；
  - 这一轮没有新增后端接口，只收口前端链路表达与模块命名，保留原有下钻、补关系和回模型定义等动作；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续收敛 `实例详情` 顶部的自由拓扑图板：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将该区块口径从 `拓扑影响与当前路径` 收口为 `拓扑总览`，并补入 `风险节点数 / 拓扑关系数 / 可视节点数 / 当前焦点节点` 摘要条，明确它只承担整体风险感知与可下钻对象提示；
  - 页面当前的主阅读位已明确下沉到下方统一的 `业务系统链视图`，上方图板不再试图承担第二套主链阅读职责；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已进一步压低图板视觉权重，包括更轻的背景、更克制的连线、更紧凑的节点卡和悬浮卡，减少它和主链大卡之间的竞争；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续为 `业务系统链视图` 补入主链 / 支链层次：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将统一链路卡拆成 `主链骨架` 与 `扩展节点 / 支链` 两层：主链继续保留高权重横向展示，扩展节点则下沉到更轻的支链区块，不再与主链同级竞争；
  - 当前规则会优先把链路前段核心节点放入主链，剩余节点下沉到 `扩展节点 / 支链`，帮助值班人员第一眼先读业务系统、当前实例和核心下游；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-path-branch-block / cmdb-path-branch-sequence / cmdb-path-branch-node`，用更轻的背景和更弱的节点权重承接支链表达；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续强化 `业务系统链视图` 中主链节点的状态辨识：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已在主链节点内部直接补入 `当前实例 / 已绑定 / 待补 / 主链上游` 等状态标识，用户无需再下读绑定说明区，也能一眼判断主链每一段当前处于什么状态；
  - 主链节点当前会优先使用 `当前实例 / 已绑定 / 待补` 这组三态，扩展节点和支链仍沿用更弱的表达，继续保持“先读主链，再读扩展”的层级；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `cmdb-path-sequence-node-head` 用于固定状态 badge 的位置，避免节点卡内信息重心漂移；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。

## 今日收尾

- 今天的收口重点已完成在 `CMDB 实例详情`：
  - `业务系统链视图` 已统一承接主链阅读、模型骨架、当前绑定状态和补链动作；
  - 上方自由拓扑图板已降级为 `拓扑总览`，不再与主链阅读竞争；
  - 主链节点当前已具备 `当前实例 / 已绑定 / 待补` 的直接状态辨识。
- 当前前端最新已验证命令：
  - `npm run build --workspace @autoops-iot/web`
  - 构建通过，仅保留 Vite chunk size 警告。
- 下一步建议从 `CMDB 实例列表 -> 业务主链优先` 开始：
  - 将 `MES / QMS` 主链卡同步成与实例详情一致的 `主链 / 支链 / 状态标识` 语言；
  - 再视效果决定是否继续统一 `当前模型优先` 下的模型组卡表达。

- 已继续把 `CMDB 实例列表 -> 业务主链优先` 同步为统一链路语言：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将 `MES / QMS` 主链卡中的核心链路表达改为与实例详情一致的 `主链节点 + 节点内状态标识` 语言，不再只是简单的 `业务系统 / 主机 / 数据库` 三段并排；
  - 列表页主链节点当前已直接显示 `主链起点 / 已绑定 / 待关注 / 高风险` 等状态，用户在列表层就能先判断当前主链每一段的状态，再进入下方的治理提示卡；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-confirmation-sequence` 并让链路节点支持横向优先、自动折行的排布，与实例详情的主链卡语言保持一致；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把 `CMDB 实例列表 -> 当前模型优先` 收口为状态化模型组卡：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已为模型组卡补入统一治理状态，例如 `关系待补 / 字段待核 / 运行稳定`，不再只是模型说明加样本实例链接；
  - 模型组卡中的样本实例当前也已直接显示 `高风险 / 待关注 / 稳定` 状态，方便在模型层先判断这一组实例是否需要继续下钻；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已补充 `cmdb-instance-group-card-warning / attention / stable`，用于拉开不同模型组卡的治理状态层级；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续统一 `CMDB 实例列表` 三种视图的状态命名：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将列表页中分散的 `链路稳定 / 当前稳定 / 待关注 / 稳定` 等近义表达进一步收口为一套主口径：通用状态优先使用 `高风险 / 需关注 / 运行稳定`，治理动作再用 `需补关系 / 需核字段` 这类动作型词；
  - `业务主链优先`、`当前模型优先` 和治理提示卡当前已不再混用多套相似词，用户在同一页里切视图时更容易形成稳定认知；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把共享 mock 业务链从“三跳主链”增强为“可复用业务链节点集”：
  - 后端 [apps/api/src/mock/core/business-chains.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/business-chains.ts) 当前已为 `MES / QMS` 两条共享业务链补入 `服务节点 / 中间件缓存节点 / 批处理任务节点`，不再只有 `业务系统 / 主机 / 数据库` 三跳；
  - 同文件当前已新增 `getBusinessChainTopologyNodes()`，统一输出 `主链节点 + 支撑作业节点` 的共享结构，便于后续 `CMDB / 告警 / 事件 / 调试回放` 共用一套业务链事实，而不是继续在各页面散落手写 `service / cache / job` mock；
  - 告警详情视图 [apps/api/src/mock/view/observability/details.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/view/observability/details.ts) 当前已开始复用这套共享链节点生成 `alert-001 / 002 / 003` 的拓扑上下文，`MES Redis 会话缓存 / 追溯查询缓存节点 / 报工批量导入任务 / 批次复判查询任务` 现在会从共享 Core 层透出，而不是各自手写在详情里；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已新增“扩展节点命中同一业务链”和“告警拓扑复用扩展节点”的回归用例；
  - 已执行 `npm run test --workspace @autoops-iot/api`，当前 API 测试 `42/42` 全通过。
- 已继续把共享业务链扩展节点正式上收为 `CMDB` 主数据：
  - 后端 [apps/api/src/mock/core/cmdb-models.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-models.ts) 当前已新增 `应用服务模型 / 中间件模型 / 作业任务模型`，模型目录已不再只包含 `业务系统 / 主机 / 数据库` 三类；
  - 字段定义 [apps/api/src/mock/core/cmdb-model-fields.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-model-fields.ts) 当前已补入服务编码、服务层级、运行语言、中间件类型、访问地址、作业编码、执行窗口等字段，使新增模型具备最小可维护结构；
  - 实例主数据 [apps/api/src/mock/core/cmdb-instances.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-instances.ts) 当前已把 `一厂 MES 应用服务 / MES Redis 会话缓存 / 报工批量导入任务 / 二厂 QMS 追溯服务 / 追溯查询缓存节点 / 批次复判查询任务` 落为真实 `CMDB` 实例，不再只是业务链 helper 中的虚拟节点；
  - 关系定义 [apps/api/src/mock/core/cmdb-model-relations.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-model-relations.ts) 与实例关系 [apps/api/src/mock/core/cmdb-instance-relations.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/cmdb-instance-relations.ts) 当前已补入 `业务系统 -> 应用服务 -> 主机 / 中间件 -> 数据库` 主链，以及 `作业 -> 数据库 / 作业 -> 业务系统` 支撑链；同时保留了旧的 `主机 -> 数据库` 关系，避免当前前端维护流和既有测试回退；
  - 共享业务链 helper [apps/api/src/mock/core/business-chains.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock/core/business-chains.ts) 当前已改为优先从这些真实 `CMDB` 实例 hydrate `service / middleware / job` 的名称与 `resourceId`，因此告警拓扑中的扩展节点现在已经具备真正的实例下钻目标；
  - API 测试 [apps/api/src/mock.test.ts](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/api/src/mock.test.ts) 已新增“新模型进入模型目录”和“扩展节点成为可下钻实例”的回归用例；
  - 已再次执行 `npm run test --workspace @autoops-iot/api`，当前 API 测试 `43/43` 全通过。
- 已继续把前端 `CMDB` 拓扑图板和实例详情联动到这些真实扩展实例：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将 `cmdbTopologyVisualMap` 中原先的假节点 ID，例如 `svc-mes-app / cache-qms-01 / job-qms-01 / batch-import-01`，替换为真实 `CMDB` 实例 ID，例如 `chain-node-mes-service-001 / chain-node-mes-middleware-001 / chain-node-mes-job-001 / chain-node-qms-service-001 / chain-node-qms-middleware-001 / chain-node-qms-job-001`；
  - 同文件当前已补齐 `cmdbNameToIdMap`、`cmdbContextMap` 与 `cmdbListContextMap` 对这些扩展实例的映射、责任摘要、变更线索和风险提示，因此服务/缓存/作业节点现在不仅能显示，还能进入实例详情并承接右侧上下文信息；
  - `CMDB` 实例详情页当前已把“可下钻”判断从原先的 `id.startsWith("cmdb-")` 改为按真实实例集合判断，因此 `service / middleware / job` 这类扩展实例在拓扑图板中现在会被视为真正可点击资源，而不是只显示名称的装饰节点；
  - `service_stack` 路径说明当前已同步为 `业务系统 -> 应用服务 -> 主机 / 中间件 -> 数据库`，并补齐了 `service / middleware / job` 在关系目标排序中的优先级，减少新实例页进入关系治理时仍按旧三跳模型排序的割裂感；
  - 已执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把前端 `CMDB` 拓扑阅读从“静态摆图”推进到“优先按真实实例关系组装”：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已新增 `buildDynamicTopologyVisual()`，实例详情页会优先基于当前实例、全量实例详情与真实关系动态拼装图板节点和连线，原先的 `cmdbTopologyVisualMap` 只作为摆位与缺省数据兜底；
  - `CMDB` 实例详情页当前已开始把入边关系、出边关系和二跳支撑关系一起纳入拓扑图板，因此 `业务系统 / 应用服务 / 主机 / 中间件 / 数据库 / 作业` 六类节点现在会更稳定地按真实关系闭合，而不是仅依赖单页静态配置；
  - `CMDB` 列表页中的 `待确认关系` 与 `业务主链优先` 当前也已补入 `应用服务` 节点，主链表达已经从旧的三段式 `业务系统 -> 主机 -> 数据库` 过渡为四段式 `业务系统 -> 应用服务 -> 主机 -> 数据库`，与实例详情页的主链语言保持一致；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把前端 `CMDB` 责任摘要与治理提示从“静态写死”收口为动态汇总：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已新增 `resolveRelatedCmdbResourceIds()`、`buildDynamicCmdbListContextMap()` 与 `buildDynamicCmdbResourceContext()`，开始基于真实 `alerts / incidents` 返回结果按资源和业务链动态扩散上下文；
  - `CMDB` 列表页当前已在加载实例列表的同时拉取告警与 Incident，并优先使用动态聚合结果生成 `alertCount / incidentCount / primaryAlertId / primaryIncidentId / topologyHint`，原先的 `cmdbListContextMap` 退为兜底；
  - `CMDB` 实例详情页当前也已在加载实例详情的同时拉取告警与 Incident，并用动态聚合结果生成 `relatedAlerts / relatedIncidents`，因此 `业务系统 / 应用服务` 这类并非告警根资源的节点现在也能因链路扩散拿到真实的上下文信息；
  - 当前仍保留 `recentChanges / fieldAccessNotes / ownerSummary` 的前端静态兜底，避免在尚未补齐 API 字段前把值班说明区直接清空；但告警、工单和主风险提示已经开始以动态数据为主；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续把前端大表格的分页状态统一到共享 hook，并补一层 `CMDB` 拓扑链路文字防重叠策略：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已将 `CMDB 实例列表 / 模型字段表 / 同步源表 / 审计日志表` 这 4 处剩余手写分页状态收口到 `useTablePagination()`；至此平台内高频表格的 `页码 / 每页数量 / 页码重置 / 越界收缩` 已基本统一，不再各页各写一套 `slice + totalPages + useEffect`；
  - 同文件当前已继续优化 `CMDB` 拓扑连线文字定位：除原有“关系文案拆到连线两侧”外，现已按横向链路再增加切向错位与更大的法向偏移，减少主链横向排布时两段文字贴在线中部互相压住的问题；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 继续沿用 `cmdb-topology-line-label-source / target` 的双侧标签样式与描边可读性，和新的位置 helper 共同承接链路说明；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。
- 已继续补齐 `知识库` 操作按钮的真实反馈，并把高风险删除统一收口到二次确认弹框：
  - 前端 [apps/web/src/App.tsx](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/App.tsx) 当前已为 `知识文档列表` 与 `知识文档详情` 补齐真实 `下载` 行为，不再只是状态提示；下载内容会按当前文档的摘要、检查项、处置步骤、命中依据与风险提示导出为 markdown 文本；
  - `知识文档` 的 `编辑 / 绑定 / 内容` 当前已补上自动滚动到对应治理面板的交互，避免用户在表格区点击后因为面板展开在上方而误以为“按钮没反应”；
  - 同文件当前已新增复用型确认弹框，并将 `知识文档删除 / 知识目录删除 / CMDB 模型删除 / 模型字段删除 / 模型关系删除 / 实例关系移除 / 实例删除` 统一接入，不再允许直接点击后立即删除；
  - 前端样式 [apps/web/src/styles.css](/Users/gjy/Projects-IOT/AutoOps-IOT/apps/web/src/styles.css) 已新增 `confirm-dialog-panel / confirm-dialog-actions`，用于承接统一删除确认弹框的紧凑样式；
  - 已再次执行 `npm run build --workspace @autoops-iot/web`，当前前端构建通过，仍仅保留 Vite chunk size 警告。

## 下一轮建议

- 下一步建议继续把 `recentChanges / fieldAccessNotes / ownerSummary` 这三块也逐步改成由后端返回或由共享 mock builder 统一 hydrate，而不是继续在前端保留整块静态 `cmdbContextMap`；
- 同时可以考虑把 `cmdbConfirmationChains` 也改为从真实模型关系和共享业务链主数据自动生成，这样列表页、模型维护页和实例详情页的“默认路径”口径就不会再存在三份前端逻辑。
