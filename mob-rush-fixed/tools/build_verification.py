#!/usr/bin/env python3
from pathlib import Path
import hashlib, json, sys, subprocess
ROOT=Path(__file__).resolve().parents[1]
read=lambda name:json.loads((ROOT/'qa'/name).read_text())
engine=read('actual-engine-report.json');ui=read('ui-verification.json');renderer=read('renderer-report.json');assets=read('assets-verification.json');heal=read('no-heal-regression.json')
sha=lambda rel:hashlib.sha256((ROOT/rel).read_bytes()).hexdigest()
assert engine['allPassed'] and ui['passed'] and renderer['failed']==0 and assets['passed'] and heal['pass']
for rel,digest in engine['sourceSha256'].items():assert sha(rel)==digest,rel+' stale'
assert ui['entrySha256']==sha('assets/stage-2-fixed.js')
assert ui['simulationSha256']==sha('assets/stage2-simulation.js')
assert renderer['rendererSha256']==sha('assets/stage2-renderer.js')
assert renderer['threeBundleSha256']==sha('assets/WorldLabels-D45QKlU7.js')
entry=(ROOT/'assets/stage-2-fixed.js').read_text();span=entry[entry.index('function _t('):entry.index('var pn =')]
assert hashlib.sha256(span.encode()).hexdigest()==renderer['loaderSpanSha256']
assert heal['sourceSha256']==sha('assets/stage2-simulation.js')
assert json.loads((ROOT/'data/runtime-tuning.json').read_text())['sourceSha256']==sha('assets/stage2-simulation.js')
report={
 'date':'2026-12-12','scope':'actual supplied distribution repaired in place; rebuilt readable modules',
 'browser':'Desktop Brave playthrough and screenshots: qa/PLAYCHECK.md; physical phone and listening tests pending',
 'automated':{'stage1':len(engine['stage1Checks']),'stage2':engine['passed'],'ui':len(ui['results']),'renderer':renderer['passed'],'assetChecks':len(assets['checks']),'models':len(assets['models']),'sourceMutationsDetected':len(engine['mutations'])+len(ui['mutations']),'rendererBaselineCounterexamples':len(renderer['baseline']['expectedFailures'])},
 'sourceSha256':{name:sha(name) for name in ['assets/lane-controls.js','assets/stage2-simulation.js','assets/stage2-renderer.js','assets/stage-2-fixed.js','stage-2.html','index.html','assets/canyon.js','assets/blast.js','assets/tank-explosion.js','assets/boss-celebration.js','assets/sound-effects.js','assets/desert-audio.js','assets/figure.js','assets/pilot-head.js','assets/pilots.js','assets/desert-characters.js','assets/stage2-fixes.css','art/ash-return.webp']},
 'runtime':{'node':subprocess.check_output(['node','-v'],text=True).strip(),'python':sys.version.split()[0]},
 'scenarios':{'standardDodge':heal['afterStandardDodge'],'maximumDodge':heal['afterMaximumDodge'],'maximumNoDodge':heal['afterMaximumNoDodge']},
 'reports':['qa/actual-engine-report.json','qa/actual-original-baseline.json','qa/ui-verification.json','qa/renderer-report.json','qa/assets-verification.json','qa/no-heal-regression.json'],
 'allAutomatedChecksPassed':True
}
(ROOT/'qa/verification-summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
rows='\n'.join('| '+name+' | `'+digest+'` |' for name,digest in report['sourceSha256'].items())
text=f'''# 検証結果 — 実配布版の修正

2026-12-12。`npm test` をパッケージのディレクトリで実行して全検査に合格。旧仕様の参照モデルではなく、同梱する実アプリのコードを実行した。実行環境は Node.js {report['runtime']['node']} / Python {report['runtime']['python']}。

## 実行した検査

| 対象 | 結果 | 実行範囲 |
|---|---:|---|
| Stage 1 | {len(engine['stage1Checks'])}/{len(engine['stage1Checks'])} PASS | 供給bundleから実エンジンを抽出。左右の補給路で中央を放置した場合の警告・敗北、移動、pause/reset、戦車撃破後の勝利経路 |
| Stage 2 | {engine['passed']}/{engine['total']} PASS | 実simulation。前進、相対衝突、clear、導入、4ボス、回避、retry、ライフ、連戦 |
| UI・時計・入力 | {len(ui['results'])}/{len(ui['results'])} PASS | 実entryのUI関数。10/30/60/120Hz、pause、非表示、入力継承、HUD、勝利表示 |
| Three.js描画データ | {renderer['passed']}/{renderer['passed']} PASS | 25個の実GLBを実GLTFLoaderでparse。実scene、instance行列、AnimationMixer、攻撃範囲 |
| アセット・参照 | {len(assets['checks'])}/{len(assets['checks'])} PASS | ファイル参照、GLB構造、既存素材のSHA-256一致 |
| 退行の検出 | 8/8検出 | 敵/味方の停止、48秒待ち、攻撃遅延、中央復帰、自動回復、入力消去、低FPS時の更新不足 |

描画側でも旧rendererを実行し、先頭表示とpacket位置のずれ、X付き護衛を渡した際の中央描画、後列の過大な表示奥行きの3件を検出した。護衛は今回の追加要素なので、旧アプリに護衛が存在したという意味ではない。

## 連続プレイの計算結果

| 入力方策 | 結果 |
|---|---|
| 標準強化＋回避 | {heal['afterStandardDodge']['elapsedSec']:.2f}秒で最終勝利、ライフ{heal['afterStandardDodge']['lives']} |
| 最大強化＋回避 | {heal['afterMaximumDodge']['elapsedSec']:.2f}秒で最終勝利、ライフ{heal['afterMaximumDodge']['lives']} |
| 最大強化＋ボス戦を無回避 | {heal['afterMaximumNoDodge']['elapsedSec']:.2f}秒、第{1+heal['afterMaximumNoDodge']['finalBossIndex']}ボスで敗北 |

砂漠では左で増員し、中央の先鋒を迎撃してから右の強化台を狙う。左右の大型敵を迎撃した後、中央の残敵を倒す。ボス戦では反応時間0.2秒、移動速度8m/sで回避する。表の時間は一定の入力手順による実エンジンでの計算結果。

これとは別に、実際の入力処理にスワイプを送り、3レーンだけで連戦を検査した。標準強化と最大強化で回避すると勝利し、最大強化でもボス戦で回避しないと敗北した。

撃破時に回復する処理を追加した対照も検査した。残ライフ1で撃破すると2に戻る退行を検出できた。

## 修正前について確認できたこと

元のStage 2にも敵移動、敵0の同tick進軍、ボス攻撃は存在した。これらが完全に欠落していたとは報告しない。新契約と旧コードの{len(engine['baselineFailedRequirements'])}件の不一致には、追加した要件も含む。

実コードで再現した差は、死亡1.2秒＋進軍3秒の操作待ち、中央への強制復帰、毎ボスのライフ3化、未出現の大型敵を残した早期クリア、強い導入fixtureが吹き飛ばしを飛ばして勝利する経路など。詳細は `qa/ACTUAL_APP_AUDIT.md` と修正前のレポートを参照。

## ブラウザーでの確認

従来版では Brave で第2ステージを起動し、縦・横画面でタイトルと3D戦闘を確認した。画面の入力と確認範囲は [プレイ記録](qa/PLAYCHECK.md) を参照。

Stage 1の放置試験は未強化の開幕から実行する。戦車撃破後の勝利遷移は専用fixtureで検査する。Stage 2の全行程は通常constructorから最終結果まで同じ実simulationを連続実行している。

次の実機確認は `docs/MANUAL_QA.md`。

## 検査対象のSHA-256

| ファイル | SHA-256 |
|---|---|
{rows}

コード変更後は `npm test` と `npm run data` を実行してから `python3 tools/build_verification.py` でこの報告を再生成する。生成時に検証対象のhash一致を確認する。
'''
(ROOT/'VERIFICATION.md').write_text(text)
print(json.dumps({'passed':True,'automated':report['automated'],'sourceHashesFresh':True},ensure_ascii=False))
