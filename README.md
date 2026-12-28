# Lab.

[实验室首页](https://soapsama7.github.io/lab/) · Vue 3 + TypeScript + Vite

目前开放学科索引与实验预告。运行 `npm ci` 安装依赖，`npm run dev` 启动开发服务，`npm run build` 检查类型并构建。推送 main 后由 GitHub Actions 发布。

学科与图标维护在 `src/data/subjects.ts`。色板在 `src/themes.ts`，与博客共用同源存储键 `journal.poster.theme`。
首个实验 [整数的机器级表示](https://soapsama7.github.io/lab/#/architecture/signed) 的代码位于 `src/experiments/signed/`。使用 Node.js 24 运行 `npm test` 验证编码逻辑。

[移位运算](https://soapsama7.github.io/lab/#/architecture/shift) 位于 `src/experiments/shift/`。算术移位固定符号位，逻辑移位按无符号整数解读，大循环包含 CF。

[补码加减与溢出判断](https://soapsama7.github.io/lab/#/architecture/adder) 支持逐位演示与三种溢出判断。减法以 CF 为 1 表示借位。

在 `src/data/subjects.ts` 的 `chapters` 中维护章节。每章的 `entries` 注册已开放实验的名称、地址和组件加载函数，`planned` 只列预告。移动章节时保留原 URL 即可继续使用旧链接。
