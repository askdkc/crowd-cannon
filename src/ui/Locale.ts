const japanese = navigator.language.startsWith('ja');
const copy: Record<string, string> = {
  'Crimson Regent': '紅蓮の覇王',
  'Boss health': 'ボスの体力',
  'Your last cannon was destroyed.': '最後の砲台が破壊されました。',
  'Infantry closing in! Defend the center': '敵兵が接近！ 中央で迎撃しよう',
  'Bridge defense': '橋の耐久',
  'Enemy infantry broke through the defense line.': '敵兵の突破で橋の耐久が尽きました。',
  'Infantry breaking through! Intercept them': '敵兵が防衛線を突破中！ 進路に回って迎撃しよう',
  'Final boss': '最終ボス',
  'Dodge the shells. Keep firing from any lane': '砲弾を横にかわせ！ どのレーンからでも反撃できる',
  'Dodge the shells and collect two gold +99 panels': '砲弾をかわしながら、右の「+99」を2回拾って火力を上げよう',
  Stages: 'ステージ',
  'Select stage': 'ステージ選択',
  'Close stage selection': 'ステージ選択を閉じる',
  'Ash Return': '灰砂の帰還',
  'Frost Crown': '氷の王冠',
  'Eclipse Waltz': '日蝕の輪舞',
  'Dark Rebirth': '黒蝕の再臨',
  'Mission control': '作戦本部',
  'Squad leader · All stages': '全ステージ共通の隊長',
  'Field guide': '隊員名鑑',
  'Sound on': '音声オン',
  'Sound off': '音声オフ',
  'Deploy squad': '出撃する',
  Controls: '操作方法',
  'Break the barriers. Build your squad.': '防壁を破り、仲間を増やそう。',
  'Hold the bridge against the Crimson Legion.': '紅蓮軍団を迎え撃ち、ルビコン川橋を守り抜け。',
  'Battle Field': '作戦区域',
  'Rubicon River': 'ルビコン川',
  'Rubicon River Bridge': 'ルビコン川橋',
  'Hostile faction': '敵勢力',
  'Crimson Legion': '紅蓮軍団',
  'Game mode': 'ゲームモード',
  'Single-player defense': 'ひとり用・橋上防衛戦',
  Squad: '砲台',
  'Mission paused': '一時停止',
  'Resume mission': '作戦を再開',
  'Restart mission': '最初から',
  'Title screen': 'タイトルへ',
  'Mission report': '作戦報告',
  'Continue to Stage 2': '第2ステージへ進む',
  'Bridge secured': '防衛成功',
  'Bridge overrun': '防衛失敗',
  'Deploy again': 'もう一度出撃',
  'Retry mission': '再挑戦',
  'System ready': '出撃準備完了',
  'Mission active': '交戦中',
  paused: '一時停止',
  victory: '防衛成功',
  defeat: '防衛失敗',
  Keyboard: 'キーボード',
  'Touch supported': 'タッチ操作対応',
  'Field manual': '作戦マニュアル',
  'Move one lane': '1回押すと1レーン移動',
  Touch: 'タッチ',
  Mouse: 'マウス',
  'Swipe 1 or 2 lanes': '横スワイプで1〜2レーン移動',
  'Drag 1 or 2 lanes': 'ドラッグで1〜2レーン移動',
  'Pause mission': '一時停止',
  Understood: '閉じる',
  'Your cannon fires automatically. Break the left barrier and catch the blue panels to grow your squad. Intercept infantry before they cross the gold line behind you. If bridge defense reaches zero, the mission ends.':
    '砲台は自動で射撃します。まず左の防壁を壊し、流れてくる青いパネルを拾って砲台を増やしましょう。背後の金色の防衛線を敵兵が越える前に迎撃してください。橋の耐久が0になると敗北です。',
  'Full body': '全身',
  'Portrait': '顔・上半身',
  'Drag to rotate': 'ドラッグで回転',
  'Vanguard / Squad leader': '前衛部隊・隊長',
  'Crimson Legion / Assault ace': '紅蓮軍団・突撃隊長',
  'Mica commands the launch rover. Steer her toward a barrier to open a supply lane, then catch its panels to reinforce the formation.':
    'ミカは前衛部隊の砲手。砲台を左右に操り、防壁を壊して補給路を開く。流れてくるパネルを拾うたびに、新しい砲台が隊列に加わる。',
  'Rook leads the Crimson Legion across Rubicon River Bridge. Look for his swept-back red hair and dark jacket. Switching pilots keeps the rover’s firepower and handling unchanged.':
    'ルビコン川橋に攻め込む紅蓮軍団の突撃隊長。逆立つ赤髪と黒いジャケットが目印。ルークを選んでも戦車の火力と操作性は変わりません。',
  'Break the left barrier': '左の防壁を壊そう',
  'Catch the +1 panels on the left': '左の「+1」で砲台を増やそう',
  'Shift right to open the gold lane': '右の防壁を壊して金色の補給路を開こう',
  'Collect two gold +99 panels for the siege tank': '巨大戦車に備えて、金色の「+99」を2回拾おう',
  'Line up with the enemy aces': '赤髪のエースを正面から狙おう',
  'Hold the bridge until the last wave passes': '最後の敵部隊をしのごう',
  '3D rendering unavailable': '3Dを表示できません',
  'Enable hardware acceleration in your browser to deploy.':
    'ブラウザーのハードウェアアクセラレーションを有効にしてください。',
  'Reload game': '再読み込み',
  'Graphics interrupted': '描画が中断されました',
  'Reload the mission to reconnect to the GPU.': '再読み込みして作戦をやり直してください。',
  'Mute sound': 'ミュート',
  'Enable sound': '音声をオン',
  'Enter fullscreen': '全画面表示',
  'Exit fullscreen': '全画面表示を終了',
  'Close controls': '操作説明を閉じる',
  'Close field guide': '隊員名鑑を閉じる',
};
export const localText = (en: string) => (japanese ? (copy[en] ?? en) : en);
export function battleTally(aces: number, reds: number) {
  const count = reds.toLocaleString();
  return japanese
    ? 'エース ' + aces + '人 ・ 敵兵 ' + count + '人'
    : aces + ' aces • ' + count + ' hostiles';
}
export function missionStats(enemies: number, pickups: number) {
  return japanese
    ? '敵撃破 ' + enemies + '人\n補給パネル ' + pickups + '枚'
    : enemies + ' hostiles neutralized\n' + pickups + ' reinforcements collected';
}
export function applyLocale() {
  if (!japanese) return;
  document.documentElement.lang = 'ja';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const value = node.textContent ?? '';
    const key = value.trim().replace(/\s+/g, ' ');
    if (copy[key]) node.textContent = value.replace(value.trim(), copy[key]);
  }
  document
    .querySelectorAll('[aria-label]')
    .forEach((el) => el.setAttribute('aria-label', localText(el.getAttribute('aria-label')!)));
}
