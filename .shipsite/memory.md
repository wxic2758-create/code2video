# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-08 · 改片时保留原稿和预览；下载只代表已通过本机编码并可独立播放的文件。付费卖清晰度、版式复用与批量修订，不卖云端加速。 — why: 站长要求保留收费、换实现方式；冻结方案以作者能否用新片替换旧课片为交付标准。 (from run_2f7ccef3-cd5-design)

## Open issues
- 2026-12-08 · Maker chose stop: 请站长或 Cloudflare 账户管理员在已连接的 Cloudflare 账户中腾出两个 D1 数据库名额，或升级到 Workers Paid。Code2video 的预览站与正式站各需一个专用库；不会删除或借用其他项目的库。 — why: 本轮两位工程人员确认账户已有 10 个 D1 库、没有 Code2video 专用库；创建 code2video-preview 再次被 Cloudflare 以配额用尽拒绝，与官方免费账户上限一致（https://developers.cloudflare.com/d1/platform/limits/）。Worker 缺少 API 路由仍是待修的代码缺陷，但在没有两个可绑定的专用库时，单独补路由不能验证联系表单真实入库、站长收件箱和环境隔离。首发暂不开放登录和支付，不改变 (from run_0f7242ca-bc0)

## Lessons
- 2026-12-12 · Code2video now has separate preview and production D1 bindings and migrations; the earlier D1 capacity block is resolved. — why: Both remote migrations list no pending SQL and the local Worker stores contact payloads and anonymous events. (from run_9baf4e8d-b0c)
- 2026-12-08 · 联系表单须按工作室收件箱的格式写入 D1：`shipsite_contact_messages` 使用 `id`、`path`、`payload`、`created_at`，邮箱和正文放在 `payload` 内；去重字段可以额外加。 — why: 后端方案把邮箱和正文列在表级，但站长收件箱按《联系表单》平台约定读取 JSON；接口返回成功不能代替收件箱实测。 (from run_0f7242ca-bc0)
- 2026-12-08 · 即使首发只开放免费制片，联系表单仍须写入本站数据库；预览与正式站各用一个专用 D1 库，不借用其他项目的库，也不合并两套环境。 — why: 首发暂不开放登录和支付不等于无需后端；真实的联系收件与预览、正式数据隔离仍是发布要求。 (from run_80bb5a48-d6b)
