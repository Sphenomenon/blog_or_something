# 失眠档案馆

Next.js App Router + React 静态博客。文章和配置继续保存在 Markdown/YAML，Sveltia CMS、Cloudflare Pages OAuth、美食地图和图片生成流程沿用现有约定。

## 本地运行

使用 Node.js 22，安装后启动：

```bash
npm ci
npm run dev
```

开发地址默认 `http://localhost:3000`。开发脚本监听 `src/content/` 和图片上传目录；有效变更会重新生成内容与图片清单并触发热更新。

构建并预览部署产物：

```bash
npm run build
npm run preview
```

预览默认 `http://127.0.0.1:4173`，可用 `-- --port 4187` 指定端口。产物是 `out/`，不需要常驻 Next 服务。

## 新文章上传

通过 `/admin/` 编辑并保存，CMS 会把 Markdown/YAML 与上传资源提交到 GitHub `main`。也可直接把文章放入 `src/content/posts/`；字段和正文图片语法见 `src/content/README.md`。

构建先校验 frontmatter、栏目、图片引用和美食数据，再枚举文章与栏目路径。内容或校验不合法会使构建失败，避免发布不完整页面。生成的 `src/generated/` 不进入 Git，也不手工编辑。

## 部署

Cloudflare Pages 与 Netlify：构建命令 `npm run build`，发布目录 `out`。Cloudflare Pages 继续使用根目录 `functions/api/` 承接 CMS GitHub OAuth；`public/admin/config.yml` 的认证地址保持原配置。

Vercel 使用 Next 构建入口；配置保留 admin 路径映射，不再将所有路径改写到 SPA 首页。`public/_redirects` 保留旧文章 slug 的跳转。未知路径使用导出的 `404.html`。

美食地图的浏览器配置使用环境变量 `NEXT_PUBLIC_AMAP_KEY`、`NEXT_PUBLIC_AMAP_SECURITY_JS_CODE`。原有 `VITE_AMAP_KEY` 和 `VITE_AMAP_SECURITY_JS_CODE` 在构建配置里兼容；缺少地图配置时仍提供地点列表、详情和外链。CMS OAuth 服务端变量继续只用于 Cloudflare functions。

## 页面转场

普通页面用 Torph 分段，由 React ViewTransition 处理跨页快照。相同词组按距离配对，其余内容淡入。

站内链接由 Next.js App Router 处理。页面从静态导出的路由数据按需加载，发布时保留 `out/` 里的 HTML、JS 和 TXT 文件。根布局常驻，搜索条件和音乐播放器跨页保留。文章在构建时解析 Markdown，首页、归档和栏目只接收文章摘要。

`app/posts/[slug]/page.jsx` 生成文章页，`app/sections/[slug]/page.jsx` 生成通用栏目，`app/sections/travel/page.jsx` 单独处理游记。游记可填写 `provinces: [福建, 浙江]`，足迹清单用 `visited: [四川, 重庆]` 标记到访。点选省市后，地址中的 `province` 参数可用于分享筛选结果。

游记使用完整篇名与省界做共享元素。构建时通过 china-map-geojson、d3-geo 和 polylabel 生成省界、包围盒和省名位置。正文只接收对应地区的几何数据。选省后进入跨省游记，左下角保留所选省份。直接打开跨省文章会保留联合轮廓。点击轮廓可返回地图。

桌面最多采样 80 个可见文字元素，手机最多 48 个；目标页只为配对成功的字创建独立快照，其余内容跟随整页渐显。移动和字号变化使用位移与缩放，避免逐帧改变宽高。长段落只拆分参与动画的前缀，保留剩余正文为普通文本。

文字保持普通 inline 排版、选择复制与阅读语义；代码、地图和音乐 iframe 不拆分。音乐播放器位于持久布局，不随页面卸载。减少动态或缺少浏览器 API 时，页面仍可正常导航。

## 验证

先构建生产产物，然后运行：

```bash
npm run verify:route-motion
npm run verify:startup
npm run verify:reading
npm run verify:site-polish
npm run verify:food-map
npm run verify:food-map-browser
npm run verify:article-media
npm run verify:decorative-accents
npm run verify:visual
node scripts/verify-travel-map.mjs
```

构建后运行 `npm run verify:visual`，检查首页、文章阅读、游记地图的双向转场、页面背景和文字转场。`npm run verify:article-media` 会另外构建 `scripts/media-app/` 下的 Next.js 测试站，验证图片排版、灯箱和生产包隔离。使用 `npm run dev:verification` 可在本机 4174 端口查看测试页面。

外部字体在页面初始化后异步加载，网络不可用时沿用系统字体。`verify:startup` 覆盖字体请求挂起、失败及成功三种情况，检查桌面和手机的欢迎页按钮、背景和导航。
