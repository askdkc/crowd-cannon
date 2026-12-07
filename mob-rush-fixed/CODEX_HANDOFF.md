# Codex引き継ぎ — 実配布版の修正

今回のタイトル画は `art/ash-return.webp`、砂漠の見た目は `assets/canyon.js`、ブラウザーでの確認結果は [プレイ記録](qa/PLAYCHECK.md) にある。以下は受領時の仕様と検証環境の記録。

## 最初に読む

`README.md` → `SPEC.md` → `VERIFICATION.md` → `qa/ACTUAL_APP_AUDIT.md`。実装の正本はこのパッケージ。以前の仕様書用データの敵速度、ゲート配置、ボスHP式、待機タイマー、撃破時回復を重ねて適用しない。

## ファイルの担当

| パス | 内容・編集範囲 |
|---|---|
| `index.html` | Stage 1画面。Continueは `stage-2.html?continue=1` |
| `stage-2.html` | Stage 2画面。新entryを読み込む |
| `assets/stage2-simulation.js` | 実行中の戦闘処理・配置・調整値。外部依存なし |
| `assets/stage2-renderer.js` | 同梱Three.jsによる描画。実GLB、群れ、攻撃帯、演出 |
| `assets/stage-2-fixed.js` | 実GLTFLoader、音、UI、入力、固定更新ループ |
| `assets/stage2-fixes.css` | 危険表示・HUDの可読性 |
| `assets/WorldLabels-D45QKlU7.js` | 供給済み共有ランタイム。元のバンドルを保持 |
| `assets/index-B9hF-kwP.js` | Stage 1の実装。中央砲台が敵列の左右端まで射撃 |
| `assets/stage-2-Bu_ezQ6n.js` | 元Stage 2。比較試験用。HTMLから読み込まない |
| `assets/models/*.glb` | 実アプリの3Dモデル25点 |
| `data/runtime-tuning.json` | 実行コードから生成した確認用snapshot |
| `tools/` / `qa/` | 再現用検査 / 現在の証跡 |

元の開発ソースやsource mapは提供されていない。ここにあるES moduleは配布コードから再構成したもので、元プロジェクトの完全な復元ではない。Three.jsの短いexport aliasは供給バンドルに合わせている。依存ライブラリを差し替える際はalias/GLTFLoader/実GLBまで含めて接続を検査する。

## 実装上の契約

- `gt` はsimulation。`E` はボス設定。`ct` は主戦配置。`RULES` は時間・当たり判定。
- `step(targetX)` を60Hzで一度だけ呼ぶ。`controllable` は戦闘・death・marchでtrue。
- `phase`、`index`、`elapsed`、`time`、`x/y/z`、`anchor`、`targets`、`packets`、`party`、`lives` が描画とHUDの入力。
- `attack` の動的な `warn/hold/band/kind/safeX/safeHalfWidth` を使用する。固定の `E.warn` のみで分割攻撃を描かない。
- `defeatedBosses` は非blockingな死亡描画用の記録。これを生存数に含めない。
- `feedback` は毎tick処理後に空にする。`events` はQA用の記録。
- `retry()` は入場時のcheckpointへ戻す。ライフを勝手に3へ復元しない。
- runtime-tuning JSONは確認用。調整はsimulationを編集して `npm run data` で再生成する。

## 実行・検証

```sh
python3 -m http.server 8000 --bind 127.0.0.1
npm test
npm run data
```

`npm test` はStage 1/2の実戦闘コード、実UI関数、実GLBとThree.js描画データ、ファイル参照を実行検査する。ブラウザやGPUを実行した検査ではない。現在の実ブラウザ確認はURLポリシーの拒否で未完了なので、`docs/MANUAL_QA.md` の確認を次に行う。

検証結果はコードのSHA-256に結び付く。変更したら必要な検査を再実行し、古いJSONを最新コードの証拠として流用しない。`verify-code-changes` スキルが利用できる環境では読み込んで適用する。

## 今後の作業の優先順位

1. 実ブラウザで起動し、ゲーム画面・GLB読込・音・攻撃帯・吹き飛ばし・4連戦を確認する。
2. PCと縦画面タッチ端末で操作継承と回避を確認する。HUDに隠れる危険帯があれば修正する。
3. FPS、draw calls、GPUメモリ、音の同時発音を実測する。数値未測定の端末へ性能保証しない。
4. 追加調整は実測に基づき、無回避敗北と回避可能性の両方を維持する。

自動回復を戻して無回避でも全快で連戦できる状態、発射数に比例するボスHP、将来spawn待ち、毎遷移の入力リセットを再導入しない。

## アセット制作

既存の実GLBを使用する。腕のないrigid meshへ過去資料のボーン名を適用しない。Blender/Godotを使う場合はオフラインの3D制作に限定し、GLBをブラウザへ渡す。実際のnode/clip一覧は `qa/assets-verification.json`。骨やclip名を変えたらrendererと検査を合わせて変更する。
