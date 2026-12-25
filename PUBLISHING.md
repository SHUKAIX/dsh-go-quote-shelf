# 上架清单（维护者）

包与市场条目已经按 GitHub 用户名 `SHUKAIX` 填好，本地也已完成第一次提交。剩下三步需要你的 GitHub / npm 账号。

- 仓库（还没建）：<https://github.com/SHUKAIX/dsh-go-quote-shelf>
- npm 包（还没发）：<https://www.npmjs.com/package/dsh-go-quote-shelf>
- 本机代码：`/root/.dsh/dsh-go/plugins/dsh-go-quote-shelf`

## 1. 建 GitHub 仓库并推送

在 GitHub 新建一个**公开**仓库 `dsh-go-quote-shelf`（不要勾选 README / LICENSE），然后：

```sh
cd /root/.dsh/dsh-go/plugins/dsh-go-quote-shelf
git remote add origin https://github.com/SHUKAIX/dsh-go-quote-shelf.git
git push -u origin main
```

GitHub 会要求登录（PAT 或 SSH）。推送前可用 `git log -1 --stat` 核对第一次提交。

## 2. 发布 npm 包

本机 npm 默认走 npmmirror 镜像，**发布必须指定 npm 官方 registry**：

```sh
npm login --registry=https://registry.npmjs.org/
npm publish --registry=https://registry.npmjs.org/ --access public --ignore-scripts
npm view dsh-go-quote-shelf --registry=https://registry.npmjs.org/ name version repository dist.integrity --json
```

包没有构建脚本，所以 `--ignore-scripts` 可以直接用。`private` 已去掉，`license` 为 MIT，`dsh.bundle.patch` 与 `dshGo` 都已声明。等 `npm view` 能读到版本后再做下一步。

## 3. 向官方市场提 PR

1. 在 GitHub 上 fork [ccch1mneyyy/dsh-go-market](https://github.com/ccch1mneyyy/dsh-go-market)。
2. 把本仓库的 `market/dsh-go-quote-shelf.json` 复制到 fork 的 `plugins/dsh-go-quote-shelf.json`。
3. 本地预检（会从 npm 拉刚发布的包）：

```sh
git clone https://github.com/SHUKAIX/dsh-go-market.git
cd dsh-go-market
npm ci --ignore-scripts
node scripts/check.mjs plugins/dsh-go-quote-shelf.json
```

4. 预检通过后提交 PR（只改这一个文件）。检查通过会自动合并；合并后约 10–20 分钟进入线上索引，App 的「设置 › 插件 › 插件市场 › DSH Go 市场」下拉刷新即可搜到。

参考：[官方发布与上架说明](https://github.com/ccch1mneyyy/dsh-Go/blob/main/docs/plugins/market.md)、[dsh-go-market 投稿说明](https://github.com/ccch1mneyyy/dsh-go-market)。

## 4. 本机切换成市场版

现在本机装的是这个目录的 link。市场版上架后：

```sh
dsh plugin --profile web remove dsh-go-quote-shelf
```

然后在 App 插件市场搜索 `dsh-go-quote-shelf` 安装。收藏在
`$DSH_HOME/dsh-go/dsh-go-quote-shelf.state.json`，换安装方式不会丢。

以后改版本：升 `package.json` 的 `version`、重新 `npm publish`，并把市场仓库 `plugins/dsh-go-quote-shelf.json` 的 `version` 改成同一个精确版本。
