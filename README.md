# Next App Template

一个可复用的 Next.js 16 前端模板，内置 SSR 国际化（基于 cookie）、主题切换、Web3 钱包连接、测试与代码规范。

## 技术栈

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS 4 + shadcn/ui
- wagmi + RainbowKit
- Vitest + Testing Library
- ESLint + Prettier + Husky + lint-staged

## 快速开始

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)。

## 环境变量

在 `.env.local` 中配置：

```bash
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=
```

## 常用命令

```bash
npm run dev        # 启动开发
npm run lint       # 代码检查
npm run test       # 运行测试
npm run build      # 生产构建
npm run deploy     # 一键部署到服务器
```

## 一键部署（PM2）

1. 复制部署配置：

```bash
cp .deploy.env.example .deploy.env
```

2. 编辑 `.deploy.env`，填写服务器信息（host/user/path/app name）。

3. 本地执行部署：

```bash
npm run deploy
```

脚本会自动执行：同步代码 -> 服务器 `npm ci` -> `npm run build` -> `pm2 restart/start`。

## 模板特性

- SSR 国际化：通过 `i18nextLng` cookie 选择语言，首屏无闪烁
- 暗黑模式：基于 `next-themes`
- Web3：集成 RainbowKit + wagmi
- 工程质量：提交前自动执行 ESLint / Prettier

## 目录结构

```text
app/                # 路由与页面（layout/page/error/loading/not-found）
components/         # 页面组件与 UI 组件
hooks/              # 自定义 hooks（如 useMounted/useMediaQuery）
lib/                # API、locale、utils
providers/          # 全局 provider 组合
locales/            # 多语言文案 JSON
__tests__/          # 测试
```

## 添加 shadcn/ui 组件

```bash
npx shadcn add <component-name>
```
