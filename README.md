# Teyvat Waypoint Randomizer

原神のワープポイントをランダムに抽選し、選ばれた地点を中心にマップを表示する Web アプリです。

- 抽選の対象にするエリア（モンド・璃月・稲妻…）を選べます
- 階層マップ（地下など）の地点を抽選に含めるかどうかを選べます
- 選ばれた地点を赤い丸で囲み、階層マップの地点ならその階層を重ねて表示します
- HoYoLAB 公式テイワットマップの同じ地点を開くリンクを表示します

## 権利表記

非公式の二次創作ツールです。HoYoverse / COGNOSPHERE とは関係ありません。
地図の画像、種別のアイコン、地点のデータの出典は HoYoLAB テイワットマップです。

© All rights reserved by COGNOSPHERE. Other properties belong to their respective owners.

## 技術構成

Vue 3 / Vuetify 4 / TypeScript / SCSS / Vite / Leaflet / Vitest

## 開発

Node.js 26 で動作を確認しています。

```bash
npm install
```

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバを起動する（http://localhost:3000/teyvat-waypoint-randomizer/） |
| `npm run build` | 型チェックして `dist/` にビルドする |
| `npm run preview` | ビルド結果を確認する |
| `npm run type-check` | 型チェックだけを実行する |
| `npm run lint` | ESLint を実行する（自動修正は `npm run lint:fix`） |
| `npm test` | テストを1回実行する |
| `npm run test:watch` | ファイルの変更を監視してテストを実行する |
| `npm run fetch` | HoYoLAB からワープポイントのデータを取得して `src/data/` を更新する |

Vuetify の SASS 変数は `src/styles/settings.scss` で上書きします。

## ドキュメント

- [技術検証の結果](docs/spike.md)
- [公開前の利用条件の調査](docs/terms-research.md)

## 公開の手順

**先に[利用条件の調査](docs/terms-research.md)を読んでください。** 現状のままの公開は、利用規約の文言上は認められていないと読めます。リポジトリを公開するだけでも、同梱している地点データの再公開になります。

1. リポジトリを公開する（Settings > General > Danger Zone > Change repository visibility）
2. Settings > Pages の Source を「GitHub Actions」にする
3. Actions の「Deploy」workflow を実行する（Run workflow）。以後は main への push で自動的に配信されます

配信先は `https://kytlogia.github.io/teyvat-waypoint-randomizer/` です。リポジトリが非公開のあいだ、Deploy workflow はジョブをスキップします。

## タスク管理

タスクは GitHub Issues で管理します。ラベル `model:opus` / `model:sonnet` は、そのタスクの実装を任せる Claude のモデルの目安です。

## 今後の予定

- 抽選履歴
- 公開と GitHub Pages へのデプロイ（[利用条件の調査](docs/terms-research.md)を踏まえて判断する）
- ワープポイントデータの定期自動更新
