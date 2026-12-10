# NSFW 世界书补全（TauriTavern 扩展）

选一本世界书 + 填自己的 API，让它读取当前角色卡，自动生成这个角色的 NSFW 设定，预览改完再写回世界书。

## 安装

**Git 安装**：仓库要是**公开**的匿名 HTTPS 仓库。TauriTavern 里打开扩展抽屉 → Install extension → 填仓库地址。
私有库不支持（只接受匿名 http(s)），这种情况用本地拷贝。

**本地拷贝**：整个文件夹放进数据目录

- 当前用户：`data/default-user/extensions/nsfw-lore-gen/`
- 全局：`data/extensions/third-party/nsfw-lore-gen/`

然后重载页面。扩展资源路径为 `/scripts/extensions/third-party/nsfw-lore-gen/`。

## 用法

1. 打开一张角色卡（生成要用到它的描述、性格、开场白）。
2. 设置 → 扩展 → **NSFW 世界书补全**，选目标世界书（默认会选角色卡绑定的那本）。
3. 填 `Base URL`、`API Key`、模型名。Base URL 填到 `/v1` 就行，`/chat/completions` 会自动补。
4. 勾档位（轻 / 中 / 重），点 **生成**。
5. 预览里逐条改标题、触发词、正文，勾掉不想要的，点 **写入选中条目**。

## 三档字段（共 18 个）

| 档位 | 字段 |
| --- | --- |
| 轻度 | 敏感带与前戏、体香与动情气味、褪衣反应、接吻习惯、胸前触感、私处外观与初湿 |
| 中度 | 内壁纹理、喘息声线与床上淫语、偏爱体位、口舌侍奉、高潮痉挛、核心性癖 |
| 重度 | 后庭开发、尊严粉碎失格、潮吹失禁、拘束凌辱、露出羞耻、事后依恋与驯化 |

生成时会按角色卡自动写出「被 A 时会有 B 反应」这种动态因果，而不是干巴巴的属性列表。

## 写进去的世界书条目长什么样

- `comment`：`[NSFW:轻] 敏感带与前戏开关 (erogenous_zones)` — 括号里是字段指纹，用来判断"这条已经生成过"。
- `content`：外面包一层 `<nsfw_trait char="角色名" type="标题">…</nsfw_trait>`，方便模型区分这是谁的设定。
- `position`：`4`（At Depth），`depth` 默认 `4`，贴着最新几轮对话注入。
- `constant` 默认关（绿灯，靠关键词触发），避免日常聊天也把角色写发情。想常驻就在预览里勾"常驻"。
- `order`：轻 110 / 中 120 / 重 130。

## 数据存在哪

- 配置（baseURL、模型、档位等）：`extension.store` 的 `nsfw-lore-gen/config`，在数据目录 `_tauritavern/extension-store/` 下，随数据目录备份。
- API Key：同目录 `nsfw-lore-gen/apiKey`。**是明文**，只是没放进 `settings.json`。别用主账号的 Key。
- 不是 TauriTavern 时自动退回 `localStorage`。

## 行为细节

- **写入前会重新读一次世界书**，在最新快照上合并，不会盖掉你期间手动改的别的条目。
- 同名条目已存在 → 复用原 `uid` 更新，保留你手调过的牵引概率、分组等属性。
- 切角色卡 / 切聊天 → 预览自动清空，避免把 A 的设定写进 B。
- 接口不支持 CORS 会直接提示；模型拒答会把原始返回开头贴出来。
- 生成中点按钮 = 取消（AbortController）。

## 已知限制

- 纯前端，没有 Node 后端；世界书写入走宿主 `/api/worldinfo/edit`（整本覆盖，所以才有"重新读→合并"）。
- 只写世界书，不改角色卡本体。
- 模型输出的字段对不上 schema 时会被丢掉，状态栏会显示缺哪几个。
