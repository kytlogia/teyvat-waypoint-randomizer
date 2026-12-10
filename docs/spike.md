# 技術検証の結果（2026-12-11）

検証日時点の HoYoLAB テイワットマップ（公式Webアプリ）を調べた結果。非公式APIなので仕様は予告なく変わりうる。

## API

ベース: `https://sg-public-api-static.hoyolab.com/common/map_user/ys_obc`
共通クエリ: `app_sn=ys_obc&lang=ja-jp`

| エンドポイント | 用途 |
|---|---|
| `v3/map/info?map_id=N` | マップ情報。`detail_v2` にタイル用定数（`map_version`, `origin`, `total_size`, `min_zoom`, `max_zoom`） |
| `v2/map/label/tree?map_id=N` | ラベル（種別）ツリー。ルート `id=1`「ワープポイント」の子がワープ可能な種別 |
| `v3/map/point/list?map_id=N&label_ids=1` | ワープポイント一覧（ルートラベル指定で子孫すべて取れる） |
| `v2/map/point_group?map_id=N` | 階層マップ（地下など）。グループ → `floors[]`（`id`, `floor_name`, `overlay{url,l_x,l_y,r_x,r_y}`） |
| `v1/map/map_anchor/list?map_id=N` | 地域名とその `area_id` |

- **CORS**: API は `Access-Control-Allow-Origin` を返さない → ブラウザから直接は呼べない。**ビルド前にスクリプトで取得して JSON を同梱する。**
- タイル画像（`act-webstatic.hoyoverse.com`）は CORS 許可あり。`<img>` で読むので CORS は関係ない。

## マップ

| map_id | 名前 | ワープポイント数 | area_id |
|---|---|---|---|
| 2 | テイワット | 846（うち階層 190） | 1,2,3,4,8,11,13,16 |
| 7 | 淵下宮 | 24 | 5 |
| 9 | 層岩巨淵・地下鉱区 | 15 | 6 |
| 34 | 往日の海 | 17（うち階層 7） | 9 |
| 36 | 古の聖山 | 19（うち階層 11） | 12 |
| 37 | 空の神殿 | 21（うち階層 8） | 14 |
| 40 | 霜月 | 45（うち階層 16） | 15 |

area_id → 地域: 1 モンド / 2 璃月 / 3 稲妻 / 4 スメール / 8 フォンテーヌ / 11 ナタ / 13 ナド・クライ / 16 スネージナヤ / 5 淵下宮 / 6 層岩巨淵・地下鉱区 / 12 古の聖山 / 9 往日の海 / 14 空の神殿 / 15 霜月
（API に地域名の一覧は無い。対応表はアプリ側に持つ。新しい地域が増えたら追記する）

ワープ種別（label_id）は 七天神像(2)・ワープポイント(3)・秘境(154) のほか、群玉閣、メロピデ要塞など単発のものが十数種ある。

`z_level` はフォンテーヌの水中など一部の地点にしか付いておらず、階層の判定には使わない。**階層の判定は `point_group != null`** で行う。

## タイルと座標

- タイルの URL: `https://act-webstatic.hoyoverse.com/map_manage/map/{map_id}/{map_version}/{x}_{y}_N{-zoom}.webp`
- 256px。`N1` から `min_zoom` の縮尺（多くは `N4`、霜月は `N3`、空の神殿は `N2`）までが存在し、`N0` は無い（zoom 0 は N1 を拡大して表示する）
- 座標系: Leaflet の `CRS.Simple` で `transformation(1,0,1,0)`（y は下向き）。画素位置 = `origin + (x_pos, y_pos)`
- Leaflet では `latLng(y_pos + origin_y, x_pos + origin_x)` として扱えば、タイルの番号と一致する（試作で確認済み）
- 階層マップは `L.imageOverlay(overlay.url, [[l_y,l_x],[r_y,r_x]] + origin)` で重ねて表示できる。位置が合うことも確認済み

## 公式マップへのリンク

`https://act.hoyolab.com/ys/app/interactive-map/index.html?lang=ja-jp#/map/{map_id}?shown_types={label_id}&center={y_pos},{x_pos}&zoom=-1.00`

- `center` は `y,x` の順。指定した中心座標が反映されることを確認済み
- 階層（floor）を URL で指定する方法は無い。リンク先では地上が表示され、利用者が自分で階層を切り替える
- 同じタブでハッシュだけを変えても公式マップは再描画されない → 新しいタブで開く
- 公式ページに `X-Frame-Options` / CSP の frame 制限は付いていない（iframe 案は今回不採用）

## 試作

`docs/spike/proto.html` を参照。Leaflet 1.9.4 と公式タイルで、抽選・赤い丸・階層の重ね表示を確認した。
データは `scripts/` で作る想定のため、試作用の JSON はリポジトリに含めていない。

## 決定済み（#1）

- 淵下宮・層岩巨淵・地下鉱区・古の聖山（#23 で追加した往日の海・空の神殿・霜月も）は、親地域に含めず独立した地域として扱う。「階層マップを含める」は floor のある地点だけに効く
- ワープポイントのルートラベル（id=1）の子孫は、単発の種別も含めてすべて抽選対象にする
- 深境螺旋・幻想シアター（控室）・幽境の激戦は API に無い（ラベル・地点・アンカーを検索して確認済み）。座標を持たない「特殊地点」としてアプリ側に手書きで持ち、選ばれたときは地図に描かない

## 未解決

- 公式タイルを直接読み込むことが HoYoLAB の利用規約に触れないか（#11 の調査結果は [terms-research.md](terms-research.md)）
