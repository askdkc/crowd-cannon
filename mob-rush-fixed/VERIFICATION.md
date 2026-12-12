# 検証結果 — 実配布版の修正

2026-12-12。`npm test` をパッケージのディレクトリで実行して全検査に合格。旧仕様の参照モデルではなく、同梱する実アプリのコードを実行した。実行環境は Node.js v26.13.1 / Python 3.15.2。

## 実行した検査

| 対象 | 結果 | 実行範囲 |
|---|---:|---|
| Stage 1 | 5/5 PASS | 供給bundleから実エンジンを抽出。左右の補給路で中央を放置した場合の警告・敗北、移動、pause/reset、戦車撃破後の勝利経路 |
| Stage 2 | 54/54 PASS | 実simulation。前進、相対衝突、clear、導入、4ボス、回避、retry、ライフ、連戦 |
| UI・時計・入力 | 22/22 PASS | 実entryのUI関数。10/30/60/120Hz、pause、非表示、入力継承、HUD、勝利表示 |
| Three.js描画データ | 19/19 PASS | 25個の実GLBを実GLTFLoaderでparse。実scene、instance行列、AnimationMixer、攻撃範囲 |
| アセット・参照 | 309/309 PASS | ファイル参照、GLB構造、既存素材のSHA-256一致 |
| 退行の検出 | 8/8検出 | 敵/味方の停止、48秒待ち、攻撃遅延、中央復帰、自動回復、入力消去、低FPS時の更新不足 |

描画側でも旧rendererを実行し、先頭表示とpacket位置のずれ、X付き護衛を渡した際の中央描画、後列の過大な表示奥行きの3件を検出した。護衛は今回の追加要素なので、旧アプリに護衛が存在したという意味ではない。

## 連続プレイの計算結果

| 入力方策 | 結果 |
|---|---|
| 標準強化＋回避 | 174.17秒で最終勝利、ライフ3 |
| 最大強化＋回避 | 86.83秒で最終勝利、ライフ3 |
| 最大強化＋ボス戦を無回避 | 41.82秒、第1ボスで敗北 |

砂漠では左で増員し、中央の先鋒を迎撃してから右の強化台を狙う。左右の大型敵を迎撃した後、中央の残敵を倒す。ボス戦では反応時間0.2秒、移動速度8m/sで回避する。表の時間は一定の入力手順による実エンジンでの計算結果。

これとは別に、実際の入力処理にスワイプを送り、3レーンだけで連戦を検査した。標準強化と最大強化で回避すると勝利し、最大強化でもボス戦で回避しないと敗北した。

撃破時に回復する処理を追加した対照も検査した。残ライフ1で撃破すると2に戻る退行を検出できた。

## 修正前について確認できたこと

元のStage 2にも敵移動、敵0の同tick進軍、ボス攻撃は存在した。これらが完全に欠落していたとは報告しない。新契約と旧コードの25件の不一致には、追加した要件も含む。

実コードで再現した差は、死亡1.2秒＋進軍3秒の操作待ち、中央への強制復帰、毎ボスのライフ3化、未出現の大型敵を残した早期クリア、強い導入fixtureが吹き飛ばしを飛ばして勝利する経路など。詳細は `qa/ACTUAL_APP_AUDIT.md` と修正前のレポートを参照。

## ブラウザーでの確認

従来版では Brave で第2ステージを起動し、縦・横画面でタイトルと3D戦闘を確認した。画面の入力と確認範囲は [プレイ記録](qa/PLAYCHECK.md) を参照。

Stage 1の放置試験は未強化の開幕から実行する。戦車撃破後の勝利遷移は専用fixtureで検査する。Stage 2の全行程は通常constructorから最終結果まで同じ実simulationを連続実行している。

次の実機確認は `docs/MANUAL_QA.md`。

## 検査対象のSHA-256

| ファイル | SHA-256 |
|---|---|
| assets/lane-controls.js | `c0465249101e16d576c019739152b22318295838c0e6d4a1f496ccdaca278b8b` |
| assets/stage2-simulation.js | `ab51bf5a3f9b7beb94c294119078b6300bf17f8490e66b13844cbaf433faaef9` |
| assets/stage2-renderer.js | `77f19d5bb019b09f84e8e5689618daf4b2007d2b77e75c4433f3cb9021176b4e` |
| assets/stage-2-fixed.js | `897cba70153f682ed40dfb5ea5cf8f44019b08ab1bba3b6632cf6c6168204feb` |
| stage-2.html | `d34589a339b457f9144e53fa4c79c393c3a72a98ec8e69203480e5e6e73f5c5a` |
| index.html | `4b74c62e701320f9beab9e859b077fe157e81876e895fb1729aa041f7f337032` |
| assets/canyon.js | `276536350135946f9204f456b8316f142e826ef357dde63af3175c36790739e6` |
| assets/blast.js | `b2b9a2ff71e89ee8b8cd2e8d1b869dd7aa82c34f6c8436efaef1ccf9c735d489` |
| assets/tank-explosion.js | `3c90790dac6e4fc7b82d97b9db7d3528ad0faa947d8969e52772e5b7d6854ef4` |
| assets/boss-celebration.js | `120c7c165ccf941331b70a57748a04fa2d727dc7f0511760bbb1c3be45c1d277` |
| assets/sound-effects.js | `273e8f90fbe9f3f7e7eb347ea66261fbcc4a9a1d8fdfc54af6fe96e00e857937` |
| assets/desert-audio.js | `7e258324fd2393c188ba53f609958517187755fded93257649a7bd028199c7e6` |
| assets/figure.js | `c9e7eef7313c3a889e3aff31ca7cb02030406b727b86af536e4d6c0de9b8d4ef` |
| assets/pilot-head.js | `e9e60832642e2785a6e9110b8f8768b21a5106fcd4181ac433b48d76054dee68` |
| assets/pilots.js | `507d2364924360edfa555ccebb494cff61ce6b9254ec03a889809c8ea642e047` |
| assets/desert-characters.js | `dc1fec503cab878e65022b21fe5295660c8ce442cf6caad2955fca157ff217f6` |
| assets/stage2-fixes.css | `f6ab412f0d82cb5cdb06b62010433f46f9f9dc1d94ee67c7a332edab439e38a6` |
| art/ash-return.webp | `22ca69fdd1aa5f5bc4fcb857afc7cba1803b96ecf2488cd3d68352a1fa3cd0f5` |

コード変更後は `npm test` と `npm run data` を実行してから `python3 tools/build_verification.py` でこの報告を再生成する。生成時に検証対象のhash一致を確認する。
