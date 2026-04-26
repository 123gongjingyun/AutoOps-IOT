# AutoOps-IOT Agent Rules

## 隔离原则

- 本项目必须与 `/Users/gjy/Projects-mygetpre/presales-platform` 完全隔离。
- 禁止直接复制售前平台代码、配置、数据库、测试产物或 Docker 文件到本项目。
- 若需要借鉴思路，只能重写实现，不得形成隐式耦合。

## 会话规则

- 每次进入本项目时，先读本目录下的 `README.md`。
- 每完成一个明确任务，都要同步更新 `README.md` 或 `docs/implementation-roadmap.md`。
- 新功能一律在功能分支上开发，禁止直接在 `main` 上做功能实现。

## 工程约定

- `apps/web`：前端控制台
- `apps/api`：主业务 API 与集成层
- `apps/ai-engine`：智能分析与推理服务
- `packages/shared`：共享类型、协议和工具
- `infra/`：部署与基础设施清单

## 设计原则

- 先保证事件、CMDB、工单链路可信，再增加 AI 能力。
- 先做可解释推荐，不做黑盒自动处置。
- 先做 MVP，再做大而全的 ITSM 平台。
