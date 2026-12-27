import { Big } from 'big.js';

export const getAtkSpeed = (value) => {
    if (value <= 0.39) { return "speed-fast"; }
    else if (value <= 0.79) { return "speed-slightly-fast"; }
    else if (value <= 1.09) { return "speed-normal"; }
    else if (value <= 1.29) { return "speed-slightly-slow"; }
    else { return "speed-slow"; }
}

export const getPositionKey = (value) => {
    if (value <= 250) { return "position_front"; }
    else if (value <= 450) { return "position_middle"; }
    else { return "position_back"; }
}

export const getAttrKey = (value) => {
  switch (value) {
    case "火": return "fire";
    case "水": return "water";
    case "風": return "wind";
    case "聖": return "holy";
    case "魔": return "magic";
    case "想": return "mind";
    default: return "attr_none";
  }
}

export const getAtkAttrKey = (value) => {
  switch (value) {
    case "物理": return "physical-attack";  
    case "魔法": return "magic-attack";
    default: return "atk_attr_none";
  }
}

export const getEquipType = (value) => {
  switch (value) {
    case "斬": return "slash";
    case "打": return "blunt";
    case "突": return "pierce";
    case "射": return "ranged";
    case "投": return "throw";
    case "專武": return "exclusive-weapon";
    default: return "equip_type_none";
  }
}

export const getRoleKey = (value) => {
  switch (value) {
    case "アタック": return "attack";
    case "タンク": return "tank";
    case "サポート": return "support";
    default: return "role_set_none";
  }
}

export const getSkillSetKey = (value) => {
  const list = [];
  value.split("、").forEach(t => {
    const trimmedT = t.trim();
    switch (trimmedT) {
      case "妨害": 
        list.push("crowd-control");
        break; // ★ break を追加
      case "弱体化": 
        list.push("debuff");
        break; // ★ break を追加
      case "回復": 
        list.push("heal");
        break; // ★ break を追加
      case "強化": 
        list.push("buff");
        break; // ★ break を追加
      case "デバフ解除": 
        list.push("dispel");
        break; // ★ break を追加
      case "挑発": 
        list.push("taunt");
        break; // ★ break を追加
      case "必中": 
        list.push("unavoidable");
        break; // ★ break を追加
      case "必クリティカル": 
        list.push("guaranteed-critical");
        break; // ★ break を追加
      case "MP回復": 
        list.push("mp-gain");
        break; // ★ break を追加
      default: 
        // どのケースにもマッチしなかった場合
        list.push("unknown-skill-set");
        // default には break は必須ではありませんが、付けても問題ありません
    }
  });
  return list;
}

export const parseIntOnlyString = (value) => {
    if (typeof value === 'string' || typeof value === 'number') {
      const num = parseInt(value, 10);
      if (!isNaN(num)) {
        return num;
      }
    }
    return NaN;
}

export const toBig = (value) => {
  if (value instanceof Big) {
    return value;
  }

  if (typeof value === 'string' || typeof value == 'number') {
    return new Big(value);
  }

  throw new Error('Invalid value type for Big conversion');
}

// ゲームの戦闘は0.02秒ごとに進む
const FRAME_SEC = new Big("0.02");

// 戦闘開始から最初の行動までの秒数(開始時点では動かず、次のコマで動く)
export const FIRST_ACTION_TIME = "0.02";

// 行動速度で縮めた時間が何コマ分か(ゲーム内の時刻の精度に合わせて0.0000001秒未満は切り捨てる)
const toFrameCount = (sec, atk_speed) =>
  toBig(sec).div(new Big(1).plus(toBig(atk_speed ?? 0))).round(7, Big.roundDown).div(FRAME_SEC);

export const ceilToFrame = (sec, atk_speed) => toFrameCount(sec, atk_speed).round(0, Big.roundUp).mul(FRAME_SEC);

/**
 * 行動を始めてから次の行動までの秒数。演出と硬直は別々に0.02秒単位へ切り上げられる。
 * 硬直は終わる時刻を過ぎるまで動けないので、0.02秒で割り切れるときも1コマ多くかかる
 */
export const calcWaitTime = (freeze_time, wait_show_time, atk_speed) => {
  try {
    const freeze = toFrameCount(toBig(freeze_time).plus("0.125"), atk_speed).round(0, Big.roundDown).plus(1).mul(FRAME_SEC);
    return ceilToFrame(wait_show_time, atk_speed).plus(freeze);
  } catch (e) {
    console.error(e);
  }
}

// 行動を始めてから1ヒット目までの秒数(行動速度0%のとき)。HitTimesDelayは「1ヒット目/2ヒット目/…」の形
export const getFirstHitDelay = (effect) => effect?.['@_HitTimesDelay']?.split('/')[0] || "0";

export const getHitCount = (effect) => effect?.['@_HitTimesDelay'] ? effect['@_HitTimesDelay'].split('/').length : 0;

export const calcStatisticValue = (base, growth, level) => {
  return parseFloat(base) + parseFloat(growth) * (level - 1);
}

export const abiNameConvTable = {
  hp: "HP",
  atk: "物理攻擊",
  def: "物理防禦",
  atk_crit: "物理爆擊",
  hit: "命中",
  block: "格擋",
  matk: "魔法攻擊",
  mdef: "魔法防禦",
  matk_crit: "魔法爆擊",
  mp_recovery: "MP回復"
}

export const statisticConvArray = [
  "無",
  "HP",
  "物理傷害",
  "魔法傷害",
  "物理防禦",
  "魔法防禦",
  "命中",
  "格檔",
  "物理爆擊",
  "魔法爆擊",
  "結束回復HP",
  "結束回復MP",
  "傷害吸取HP",
  "治癒力",
  "MP回復",
  "MP消耗降低",
  "胸圍",
  "技能傷害百分比",
  "技能傷害加成值",
  "奧義傷害百分比",
  "奧義傷害加成值",
  "普攻傷害百分比",
  "普攻傷害加成值"
]

export const statisticConvNameArray = [
  "なし",
  "HP",
  "物理攻撃", 
  "魔法攻撃", 
  "物理防御", 
  "魔法防御",
  "命中", 
  "ブロック", 
  "物理クリティカル", 
  "魔法クリティカル", "HP回復", "MP回復", "HP吸収", "治癒", 
  "MPチャージ", "MP消費減少",
  "バスト",
  "スキルダメージ割合",
  "スキルダメージ追加値",
  "奥義ダメージ割合",
  "奥義ダメージ追加値",
  "通常攻撃ダメージ割合",
  "通常攻撃ダメージ追加値"
]

export const statisticConvTable = {
  // 無,
  hp: "HP",
  atk: "物理傷害",
  matk: "魔法傷害",
  def: "物理防禦",
  mdef: "魔法防禦",
  hit: "命中",
  block: "格檔",
  atk_crit: "物理爆擊",
  matk_crit: "魔法爆擊",
  end_hp_recovery: "結束回復HP",
  end_mp_recovery: "結束回復MP",
  dmg_suck_hp: "傷害吸取HP",
  healing_power: "治癒力",
  mp_recovery: "MP回復",
  mp_cost_down: "MP消耗降低",

  // 胸圍,
  // 技能傷害百分比,
  // 技能傷害加成值,
  // 奧義傷害百分比,
  // 奧義傷害加成值,
  // 普攻傷害百分比,
  // 普攻傷害加成值
}

export const timeErrorMsg = (freeze_time, wait_show_time) => {
  if (freeze_time == null || freeze_time == "0") {
    return "硬直時間を取得できません(おそらくバグ)";
  }
  if (wait_show_time == null || wait_show_time == "0") {
    return "エフェクトが無いため短い硬直のスキルです(おそらくバグ)"
  }
  return "";
}