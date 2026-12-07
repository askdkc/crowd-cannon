# 同梱アセット

正本は提供された配布版の `assets/models/*.glb`。25点をbyte単位で保持し、実GLTFLoaderでのparseを検査した。個別hash・node名・clip一覧は `qa/assets-verification.json` と `qa/renderer-report.json`。

| モデル | サイズ | アニメーション |
|---|---:|---|
| `boss_cleaver_flame.glb` | 12208 bytes | なし（rigid mesh） |
| `boss_skeleton.glb` | 531064 bytes | idle, windup, slam, recover, death |
| `cannon_nine.glb` | 185208 bytes | なし（rigid mesh） |
| `cannon_pirate.glb` | 158012 bytes | なし（rigid mesh） |
| `cannon_single.glb` | 60792 bytes | なし（rigid mesh） |
| `cannon_triple.glb` | 91896 bytes | なし（rigid mesh） |
| `desert_rock.glb` | 5604 bytes | なし（rigid mesh） |
| `dragon_green.glb` | 203352 bytes | なし（rigid mesh） |
| `enemy_brute.glb` | 338140 bytes | なし（rigid mesh） |
| `fence_tile.glb` | 7644 bytes | なし（rigid mesh） |
| `gate_frame.glb` | 14120 bytes | なし（rigid mesh） |
| `hero_blue.glb` | 332936 bytes | なし（rigid mesh） |
| `hero_gold.glb` | 332956 bytes | なし（rigid mesh） |
| `hero_red_titan.glb` | 333012 bytes | なし（rigid mesh） |
| `mage_crimson.glb` | 177420 bytes | なし（rigid mesh） |
| `mob_blue.glb` | 185184 bytes | なし（rigid mesh） |
| `mob_blue_lod.glb` | 16700 bytes | なし（rigid mesh） |
| `mob_ice.glb` | 185204 bytes | なし（rigid mesh） |
| `mob_red.glb` | 185204 bytes | なし（rigid mesh） |
| `mob_red_lod.glb` | 16740 bytes | なし（rigid mesh） |
| `pickup_panel.glb` | 3752 bytes | なし（rigid mesh） |
| `projectile_gold.glb` | 19332 bytes | なし（rigid mesh） |
| `road_tile.glb` | 6296 bytes | なし（rigid mesh） |
| `upgrade_pedestal.glb` | 5072 bytes | なし（rigid mesh） |
| `vfx_ring.glb` | 42692 bytes | なし（rigid mesh） |

## 音・画像・フォント

MP3は `bridge-drive-CDPhFnCI.mp3`、`crimson-regent-Bq9lEIjA.mp3`、`sortie-signal-Cl6Z6hqe.mp3`。既存のStage 1の音楽データを保持する。Stage 2の効果音は既存のWeb Audio合成方式を使用。

背景は `art/bridge-vanguard.webp`、フォントは `fonts/`。提供物のLICENSEとfonts/OFL.txtを保持。今回、第三者素材の追加取得はしていない。

## 編集時の注意

術者、竜、巨人は結合meshで、任意の腕・顎・翼ボーンを持たない。Blender等でrigを作り直す場合は、既存の名前やclipを前提にせず実際のモデルから接続を作る。骸骨のWeaponAnchorと5clipを変更したらrendererと検査を同時に更新する。

以前のプロトタイプ用Blenderファイルは今回のGLBの編集元ではない。GLBを編集する場合は、今回の実ファイルを読み込んで作業する。

## タイトルと峡谷

第2ステージのタイトル画は、この版のために画像生成で制作したイラスト（`art/ash-return.webp`）。`assets/canyon.js` はプレイ中の地形、路面、道標、防衛線を生成する。
