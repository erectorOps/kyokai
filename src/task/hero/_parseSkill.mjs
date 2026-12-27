import Big from 'big.js';

import { calcWaitTime, getFirstHitDelay, getHitCount, timeErrorMsg } from './_util.mjs';

const mp_charge_array = [];

const checkMp = (buff, lv, info) => {
  if (buff["@_get_counter"] && buff["@_get_counter"] != "0") {
    //console.log("Error: get_counterのあるバフをパースしようとしてる [buff id="+buff["@_id"] + "]");
    return "Error: get_counterのあるバフをパースしようとしてる [buff id="+buff["@_id"] + "]";
  }

  const type = buff['@_effect_type'];
  const val1 = buff['@_effect_val1'] ? new Big(buff['@_effect_val1']).round(2, Big.roundHalfEven) : new Big(0);
  const val2 = buff['@_effect_val2'] ? new Big(buff['@_effect_val2']).round(2, Big.roundHalfEven) :new Big(0);
  const val3 = buff['@_effect_val3'] ? new Big(buff['@_effect_val3']).round(2, Big.roundHalfEven) :new Big(0);

  if (type === "MP回復") {
    if (info.target == "自身" || info.target === "我方全體" || (info.target === "技能對象" && (info.skillTarget === "自身" || info.skillTarget === "我方全體")))
      mp_charge_array.push({mp_charge_time: parseInt(info.duration), mp_charge_value: val2.plus(val3.mul(lv)).toNumber(), mp_charge_if: info.if});
  }
};

const parseBuff = (buff, lv, info) => {
  if (buff["@_get_counter"] && buff["@_get_counter"] != "0") {
    // 【浪花】等の蓄積型: スキル説明文側の「1個につき{N}」に1個あたりの効果を埋め込む
    if (buff['@_effect_type'] === '奧義追加傷害') {
      const counterVal1 = new Big(buff['@_counter_effect_val1'] ?? 0).round(2, Big.roundHalfEven);
      const hits = new Big(buff['@_effect_val2'] ?? 0);
      return `奥義発動時追撃(ダメージ<span class="value">${counterVal1}%</span>で${hits}回追加ダメージ)`;
    }
    //console.log("Error: get_counterのあるバフをパースしようとしてる [buff id="+buff["@_id"] + "]");
    return "Error: get_counterのあるバフをパースしようとしてる [buff id="+buff["@_id"] + "]";
  }

  const debuff = buff['@_debuff'] === "true";
  const span = `<span class=\"value ${debuff ? "down" : "up"}\">`;
  const spanHeal = "<span class=\"value heal\">";
  const spanN = "<span class=\"value\">";
  const spanEnd = "</span>";

  const type = buff['@_effect_type'];
  const val1 = buff['@_effect_val1'] ? new Big(buff['@_effect_val1']).round(2, Big.roundHalfEven) : new Big(0);
  const val1_100 = val1.mul(100);
  const val2 = buff['@_effect_val2'] ? new Big(buff['@_effect_val2']).round(2, Big.roundHalfEven) :new Big(0);
  const val3 = buff['@_effect_val3'] ? new Big(buff['@_effect_val3']).round(2, Big.roundHalfEven) :new Big(0);
  const val4 = buff['@_effect_val4'] ? new Big(buff['@_effect_val4']).round(2, Big.roundHalfEven) :new Big(0);
  const val5 = buff['@_effect_val5'] ? new Big(buff['@_effect_val5']).round(2, Big.roundHalfEven) :new Big(0);
  let text = "";
  // 効果量が全て0のステータス系バフは【状態名】の目印用ダミーなので、ゲーム内のバフ説明文を使う
  const noEffectValue = [val1, val2, val3, val4, val5].every(v => v.eq(0)) && !!buff['@_effect_text'];
  let usedUpDown = false;

  const parseUpDown = (v1) => {
    usedUpDown = true;
    let t = "";
    if (v1 === undefined) { v1 = val1; }
    if (v1.gt(0)) {
      t += `<span class=\"value ${debuff ? "down" : "up"}\">`;
      t += `${v1.toString()}%`;
      const v = val2.plus(val3.mul(lv));
      if (v.gt(0)) { t += `+${v.abs().toString()}`; } else if (v.lt(0)) { t += `-${v.abs().toString()}`; }
      t += "</span>";
      t += "UP";
    } else if (v1.lt(0)) {
      t += `<span class=\"value ${debuff ? "down" : "up"}\">`;
      t += `${v1.abs().toString()}%`;
      const v = val2.plus(val3.mul(lv));
      if (v.gt(0)) { t += `+${v.abs().toString()}`; } else if (v.lt(0)) { t += `-${v.abs().toString()}`; }
      t += "</span>";
      t += "DOWN";
    } else {
      t += `<span class=\"value ${debuff ? "down" : "up"}\">`;
      const v = val2.plus(val3.mul(lv));
      t += ((v > 0) ? "+" : "") + `${v.toString()}`;
      t += "</span>";
      //if (v > 0) { t += "UP"; } else if (v < 0) { t += "DOWN"; }
    }
    return t;
  };

  const parseAddSub = (heal) => {
    let t = "";
    if (val1.gt(0)) {
      t += `<span class=\"value ${debuff ? "down" : heal ? "heal" : "up"}\">`;
      t += `${val1.toString()}%`;
      const v = val2.plus(val3.mul(lv));
      if (v.gt(0)) { t += `+${v.abs().toString()}`; } else if (v.lt(0)) { t += `-${v.abs().toString()}`; }

      t += "</span>";
    } else if (val1.lt(0)) {
      t += `<span class=\"value ${debuff ? "down" : heal ? "heal" : "up"}\">`;
      t += `-${val1.abs().toString()}%`;
      const v = val2.plus(val3.mul(lv));
      if (v.gt(0)) { t += `+${v.abs().toString()}`; } else if (v.lt(0)) { t += `-${v.abs().toString()}`; }
      t += "</span>";
    } else {
      t += `<span class=\"value ${debuff ? "down" : heal ? "heal" : "up"}\">`;
      const v = val2.plus(val3.mul(lv));
      t += `${v.toString()}`;
      t += "</span>";
    }
    return t;
  };

  const parseCrit = () => {
    let t = "";
    if (val1.cmp(0) !== 0) {
      if (val1.gt(0)) {
        t += `<span class=\"value ${debuff ? "down" : "up"}\">`;
        t += `${val1.toString()}%`;
        const v = val2.plus(val3.mul(lv));
        if (v.gt(0)) { t += `+${v.abs().toString()}`; } else if (v.lt(0)) { t += `-${v.abs().toString()}`; }
        t += "</span>";
        t += "UP";
      } else {
        t += `<span class=\"value ${debuff ? "down" : "up"}\">`;
        t += `${val1.abs().toString()}%`;
        const v = val2.plus(val3.mul(lv));
        if (v.gt(0)) { t += `+${v.abs().toString()}`; } else if (v.lt(0)) { t += `-${v.abs().toString()}`; }
        t += "</span>";
        t += "DOWN";
      }
    } else {
      t += `<span class=\"value ${debuff ? "down" : "up"}\">`;
      const v = val2.plus(val3.mul(lv));
      t += (v.mul("0.05").gt(0) ? "+" : "") + `${v.mul("0.05").round(2, Big.roundHalfEven).toString()}%`;
      t += "</span>";
    }
    return t;
  }

  switch(type)
  {
      case 'HP上限上升或下降':
          text += "最大HP";
          text += parseUpDown();
          break;

      case 'ATK上升或下降':
        text += "物理攻撃";
        text += parseUpDown();
          break;

      case 'MATK上升或下降':
        text += "魔法攻撃";
        text += parseUpDown();      
          break;

      case 'DEF上升或下降':
        text += "物理防御";
        text += parseUpDown();
          break;

      case 'MDEF上升或下降':
        text += "魔法防御";
        text += parseUpDown();
          break;

      case '命中上升或下降':
        text += "命中";
        text += parseUpDown();
          break;

      case '迴避上升或下降':
        text += "ブロック";
        text += parseUpDown();
          break;

      case 'ATK爆擊上升或下降':
        text += "物理クリティカル";
        text +=  parseCrit();
          break;

      case 'MATK爆擊上升或下降':
        text += "魔法クリティカル";
        text += parseCrit();
          break;

      case '速度上升或下降':
        text += "行動速度";
        if (val1.gt(0)) {
          text += `${span}${val1.toString()}%${spanEnd}UP`;
        } else if (val1.lt(0)) {
          text += `${span}${val1.abs().toString()}%${spanEnd}DOWN`;
        }
          break;

      case 'HP回復':
        text += "毎秒HP";
        text += parseAddSub(true);
          break;

      case 'MP回復':
        if (info.duration && info.duration !== "0") {
          text += "毎秒MP回復";
        } else {
          text += "MP回復";
        }
        text += parseAddSub(true);
          break;

      case '中毒':
          if (buff['@_group_stack'] === 'true') {
            text += `猛毒(毎秒HP${parseAddSub()}、加算可能)`;
          } else {
            text += `中毒(毎秒HP${parseAddSub()})`;
          }
          break;

      case '中毒抗性':
          text += `中毒耐性${parseUpDown(val1_100)}`;
          break;

      case '燒傷':
        if (buff['@_group_stack'] === 'true') {
          text += `火傷(毎秒HP${parseAddSub()}、加算可能)`;
        } else {
          text += `火傷(毎秒HP${parseAddSub()})`;
        }
          break;

      case '燒傷抗性':
        text += `火傷耐性${parseUpDown(val1_100)}`;
          break;

      case '凍結':
          text += `凍結(行動不可、毎秒HP${parseAddSub()})`;
          break;

      case '凍結抗性':
        text += `凍結耐性${parseUpDown(val1_100)}`;
          break;

      case '石化':
        text += "石化(行動不可、ブロック不可)";
          break;

      case '石化抗性':
        text += `石化耐性${parseUpDown(val1_100)}`;
          break;

      case '沉睡':
        text += "睡眠(行動不可、被ダメが必クリ＆起きる)"
          break;

      case '沉睡抗性':
        text += `睡眠耐性${parseUpDown(val1_100)}`;
          break;

      case '沉默':
        text += "沈黙(スキル、奥義不可)";
          break;

      case '沉默抗性':
        text += `沈黙耐性${parseUpDown(val1_100)}`;
          break;

      case '暈眩':
        text += "眩暈(行動不可)";
          break;

      case '暈眩抗性':
        text += `眩暈耐性${parseUpDown(val1_100)}`;
          break;

      case '麻痺':
        text += "麻痺(行動速度＆攻撃力半減)"
          break;

      case '麻痺抗性':
        text += `麻痺耐性${parseUpDown(val1_100)}`;
          break;

      case '混亂':
        text += "混乱(奥義不可、敵味方ランダムに攻撃)"
          break;

      case '混亂抗性':
        text += `混乱耐性${parseUpDown(val1_100)}`;
          break;

      case '魅惑':
        text += "魅了(奥義不可、敵にバフスキルを使ったり、味方を攻撃)";
          break;

      case '魅惑抗性':
        text += `魅了耐性${parseUpDown(val1_100)}`;
          break;

      case '詛咒':
        text += "呪い(HP、MP回復不可、行動速度半減、クリティカル不可)"
          break;

      case '詛咒抗性':
        text += `呪い耐性${parseUpDown(val1_100)}`;
          break;

      case '目盲':
        text += "盲目(ブロック不可)"
          break;

      case '目盲抗性':
        text += `盲目耐性${parseUpDown(val1_100)}`;
          break;

      case '負面狀態抗性':
        text += `デバフ耐性${parseUpDown(val1_100)}`;
          break;

      case '定值傷害吸收':
        if (val3.gt(0)) { 

          text += `回復バリア(${span}${val1.add(val2.mul(lv)).toString()}${spanEnd}、削れたバリアの${spanHeal}${val3.toString()}%${spanEnd}HP回復)`;
        } else {
          text += `バリア(${span}${val1.add(val2.mul(lv)).toString()}${spanEnd})`;
        }
          break;

      case '物理定值傷害吸收':
        if (val3.gt(0)) { 
          text += `物理回復バリア(${span}${val1.add(val2.mul(lv)).toString()}${spanEnd}、削れたバリアの${spanHeal}${val3.toString()}%${spanEnd}HP回復)`;
        } else {
          text += `物理バリア(${span}${val1.add(val2.mul(lv)).toString()}${spanEnd})`;
        }
          break;

      case '魔法定值傷害吸收':
        if (val3.gt(0)) { 
          text += `魔法回復バリア(${span}${val1.add(val2.mul(lv)).toString()}${spanEnd}、削れたバリアの${spanHeal}${val3.toString()}%${spanEnd}HP回復)`;
        } else {
          text += `魔法バリア(${span}${val1.add(val2.mul(lv)).toString()}${spanEnd})`;
        }
          break;

      case '次數傷害吸收':
        if (buff['@_cant_remove'] === 'true' && val2.gt(999)) {
          text += `被ダメージ${span}${val1.abs().toString()}%${spanEnd}減少`;
        } else {
          text += `${val2.lt(999) ? "回数付" : ""}${val3.gt(0) ? "回復" : ""}バリア(${span}${val1.toString()}%`;
          if (val4.plus(val5.mul(lv)).gt(0)) {
            text += `+${val4.plus(val5.mul(lv)).toString()}`;
          }
          text += `${spanEnd}`;
          if (val3.gt(0)) {
            text += `、削れたバリアの${spanHeal}${val3.toString()}%${spanEnd}回復`;
          }

          if (val2.lt(999)) {
            text += `、${spanN}${val2.toString()}${spanEnd}回`;
          }
          text += ")";
        }
        break;

      case '物理次數傷害吸收':
        if (buff['@_cant_remove'] === 'true' && val2.gt(999)) {
          text += `被物理ダメージ${span}${val1.abs().toString()}%${spanEnd}減少`;
        } else {
          text += `${val2.lt(999) ? "回数付" : ""}${val3.gt(0) ? "物理回復" : "物理"}バリア(${span}${val1.toString()}%`;
          if (val4.plus(val5.mul(lv)).gt(0)) {
            text += `+${val4.plus(val5.mul(lv)).toString()}`;
          }
          text += `${spanEnd}`;
          if (val3.gt(0)) {
            text += `、削れたバリアの${span}${val3.toString()}%${spanEnd}回復`;
          }

          if (val2.lt(999)) {
            text += `、${spanN}${val2.toString()}${spanEnd}回`;
          }
          text += ")";
        }
        break;

      case '魔法次數傷害吸收':
        if (buff['@_cant_remove'] === 'true' && val2.gt(999)) {
          text += `被魔法ダメージ${span}${val1.abs().toString()}%${spanEnd}減少`;
        } else {
          text += `${val2.lt(999) ? "回数付" : ""}${val3.gt(0) ? "魔法回復" : "魔法"}バリア(${span}${val1.toString()}%`;
          if (val4.plus(val5.mul(lv)).gt(0)) {
            text += `+${val4.plus(val5.mul(lv)).toString()}`;
          }
          text += `${spanEnd}`;
          if (val3.gt(0)) {
            text += `、削れたバリアの${span}${val3.toString()}%${spanEnd}回復`;
          }

          if (val2.lt(999)) {
            text += `、${spanN}${val2.toString()}${spanEnd}回`;
          }
          text += ")";
        }
        break;

      case '次數傷害反彈':
        text += `反射バリア(${span}${val1.toString()}%${val3.plus(val4.mul(lv)).gt(0) ? "+" + val3.plus(val4.mul(lv)).toString() : ""}${spanEnd}`;
        if (val2.lt(999)) {
          text += `、${spanN}${val2.toString()}${spanEnd}回`;
        }
        text += ")";
          break;

      case '物理次數傷害反彈':
        text += `物理反射バリア(${span}${val1.toString()}%${val3.plus(val4.mul(lv)).gt(0) ? "+" + val3.plus(val4.mul(lv)).toString() : ""}${spanEnd}`;
        if (val2.lt(999)) {
          text += `、${spanN}${val2.toString()}${spanEnd}回`;
        }
        text += ")";
          break;

      case '魔法次數傷害反彈':
        text += `魔法反射バリア(${span}${val1.toString()}%${val3.plus(val4.mul(lv)).gt(0) ? "+" + val3.plus(val4.mul(lv)).toString() : ""}${spanEnd}`;
        if (val2.lt(999)) {
          text += `、${spanN}${val2.toString()}${spanEnd}回`;
        }
        text += ")";
          break;

      case '無敵':
        text += "無敵(ダメージ無効)";
          break;

      case '物理無敵':
        text += "物理無敵(物理ダメージ無効)";
          break;

      case '魔法無敵':
        text += "魔法無敵(魔法ダメージ無効)";
          break;

      case '嘲諷':
        text += `挑発${val1.lt(100) ? "(弱)" : ""}`;
          break;

      case '嘲諷抗性':
        text += `挑発耐性${parseUpDown(val1_100)}`;
          break;

      case '次數傷害加成':
        text += val2.lt(999) ? "回数付" : "";
        text += `ダメージUP(${span}${val1.toString()}%${val3.plus(val4.mul(lv)).gt(0) ? "+" + val3.plus(val4.mul(lv)).toString() : ""}${spanEnd}`;
        if (val2.lt(999)) {
          text += `、${spanN}${val2.toString()}${spanEnd}回`;
        }
        text += ")";
          break;

      case '物理次數傷害加成':
        text += val2.lt(999) ? "回数付" : "";
        text += `物理ダメージUP(${span}${val1.toString()}%${val3.plus(val4.mul(lv)).gt(0) ? "+" + val3.plus(val4.mul(lv)).toString() : ""}${spanEnd}`;
        if (val2.lt(999)) {
          text += `、${spanN}${val2.toString()}${spanEnd}回`;
        }
        text += ")";
          break;

      case '魔法次數傷害加成':
        text += val2.lt(999) ? "回数付" : "";
        text += `魔法ダメージUP(${span}${val1.toString()}%${val3.plus(val4.mul(lv)).gt(0) ? "+" + val3.plus(val4.mul(lv)).toString() : ""}${spanEnd}`;
        if (val2.lt(999)) {
          text += `、${spanN}${val2.toString()}${spanEnd}回`;
        }
        text += ")";
          break;

      case '治療量上升或下降':
        text += "治癒量";
        text += parseUpDown();
          break;

      case '吸血量上升或下降':
        text += "HP吸収";
        text += parseUpDown();
          break;

      case '被治療量上升或下降':
        text += "被治癒量";
        text += parseUpDown();
          break;

      case '恐懼':
        text += `恐怖(毎秒MP${parseAddSub()}、ブロック無効)`;
          break;

      case '恐懼抗性':
        text += `恐怖耐性${parseUpDown(val1_100)}`;
          break;

      case '驅散':
        text += `解消(バフ消去)`;
          break;

      case '驅散抗性':
        text += `解消耐性${parseUpDown(val1_100)}`;
          break;

      // case '戰鬥後角色經驗值增加':
      //     break;

      // case '戰鬥後遊戲幣獲得增加':
      //     break;

      case '風屬性攻擊上升或下降':
        text += `風属性攻撃`;
        text += parseUpDown();
          break;

      case '水屬性攻擊上升或下降':
        text += `水属性攻撃`;
        text += parseUpDown();
          break;

      case '火屬性攻擊上升或下降':
        text += `火属性攻撃`;
        text += parseUpDown();
          break;

      case '聖屬性攻擊上升或下降':
        text += `聖属性攻撃`;
        text += parseUpDown();
          break;

      case '魔屬性攻擊上升或下降':
        text += `魔属性攻撃`;
        text += parseUpDown();
          break;

      case '想屬性攻擊上升或下降':
        text += `想属性攻撃`;
        text += parseUpDown();
          break;

      case '風屬性防禦上升或下降':
        text += "風属性防御";
        text += parseUpDown();
          break;

      case '水屬性防禦上升或下降':
        text += "水属性防御";
        text += parseUpDown();
          break;

      case '火屬性防禦上升或下降':
        text += "火属性防御";
        text += parseUpDown();
          break;

      case '聖屬性防禦上升或下降':
        text += "聖属性防御";
        text += parseUpDown();
          break;

      case '魔屬性防禦上升或下降':
        text += "魔属性防御";
        text += parseUpDown();
          break;

      case '想屬性防禦上升或下降':
        text += "想属性防御";
        text += parseUpDown();
          break;

      case '普攻傷害上升或下降':
        text += `通常攻撃ダメージ`;
        text += parseUpDown();
          break;

      case '技能傷害上升或下降':
        text += "スキルダメージ";
        text += parseUpDown();
          break;

      case '奧義傷害上升或下降':
        text += "奥義ダメージ";
        text += parseUpDown();
          break;

      case '受到傷害上限降低':
        text += `${spanN}${val2.toString()}${spanEnd}以上のダメージ(1撃)を受けると、超過分のダメージが${span}${(new Big("100")).minus(val1).toString()}%${spanEnd}軽減される`;
          break;

      case '風屬性角色技能強化消耗金幣減少':
        text += `風属性聖騎士のスキルLv強化時の消費レゴル${span}-${val1.toString()}%${spanEnd}`;
          break;

      case '水屬性角色技能強化消耗金幣減少':
        text += `水属性聖騎士のスキルLv強化時の消費レゴル${span}-${val1.toString()}%${spanEnd}`;
          break;

      case '火屬性角色技能強化消耗金幣減少':
        text += `火属性聖騎士のスキルLv強化時の消費レゴル${span}-${val1.toString()}%${spanEnd}`;
          break;

      case '聖屬性角色技能強化消耗金幣減少':
        text += `聖属性聖騎士のスキルLv強化時の消費レゴル${span}-${val1.toString()}%${spanEnd}`;
          break;

      case '魔屬性角色技能強化消耗金幣減少':
        text += `魔属性聖騎士のスキルLv強化時の消費レゴル${span}-${val1.toString()}%${spanEnd}`;
          break;

      case '想屬性角色技能強化消耗金幣減少':
        text += `想属性聖騎士のスキルLv強化時の消費レゴル${span}-${val1.toString()}%${spanEnd}`;
          break;

      case '受到風屬性傷害上升或下降':
          text += `風属性の敵からの被ダメージ${span}${val1.abs().toString()}%${spanEnd}${val1.gt(0) ? "UP" : "DOWN"}`;
          break;

      case '受到水屬性傷害上升或下降':
          text += `水属性の敵からの被ダメージ${span}${val1.abs().toString()}%${spanEnd}${val1.gt(0) ? "UP" : "DOWN"}`;
          break;

      case '受到火屬性傷害上升或下降':
          text += `火属性の敵からの被ダメージ${span}${val1.abs().toString()}%${spanEnd}${val1.gt(0) ? "UP" : "DOWN"}`;
          break;

      case '受到聖屬性傷害上升或下降':
          text += `聖属性の敵からの被ダメージ${span}${val1.abs().toString()}%${spanEnd}${val1.gt(0) ? "UP" : "DOWN"}`;
          break;

      case '受到魔屬性傷害上升或下降':
          text += `魔属性の敵からの被ダメージ${span}${val1.abs().toString()}%${spanEnd}${val1.gt(0) ? "UP" : "DOWN"}`;
          break;

      case '受到想屬性傷害上升或下降':
          text += `想属性の敵からの被ダメージ${span}${val1.abs().toString()}%${spanEnd}${val1.gt(0) ? "UP" : "DOWN"}`;
          break;

      case '技能傷害加成無效':
          text += "スキルダメージUP効果無効＆バフ消去";
          break;

      case '奧義傷害加成無效':
          text += "奥義ダメージUP効果無効＆バフ消去";
          break;

      case '受到普攻傷害上升或下降':
          text += `通常攻撃被ダメージ${parseUpDown()}`;
          break;

      case '受到技能傷害上升或下降':
        text += `敵からのスキルの被ダメージ${parseUpDown()}`;
          break;

      case '受到奧義傷害上升或下降':
        text += `敵からの奥義の被ダメージ${parseUpDown()}`;
          break;

      case '普攻傷害加成無效':
        text += "通常攻撃ダメージUP効果無効＆バフ消去";
          break;

      case '流血':
        text += `出血(行動後にHP${parseAddSub()}、消去不可)`;
          break;

      case '流血抗性':
        text += `出血耐性${parseUpDown(val1_100)}`;
          break;

      // case '反擊':
      //     break;

      // 被ダメ増減
      case '受到傷害上升或下降':
        if (val1.lt(0)) {
          text += `被ダメージ${span}${val1.abs().toString()}%${spanEnd}減少`;
        } else {
          text += `被ダメージ${span}${val1.abs().toString()}%${spanEnd}UP`
        }
          break;

      // 与ダメ増減
      case '造成傷害上升或下降':
          text += "ダメージ";
          text += `<span class=\"value ${debuff ? "down" : "up"}\">`;
          const v = val1.plus(val2.mul(lv));
          if (v.gt(0)) { 
            text += `${v.abs().toString()}`;
            text += "%</span>";
            text += "UP";
          } 
          else if (v.lt(0)) { 
            text += `-${v.abs().toString()}`;
            text += "%</span>";
            text += "DOWN";
          }

          break;
      // case '狀態效果時間上升或下降':
      //     break;
      // case 'Buff效果時間上升或下降':
      //     break;
      // case 'Debuff效果時間上升或下降':
      //     break;
      case '狀態持續時間延長或縮短':
        text += `状態異常時間${span}${val2.abs().toString()}秒${spanEnd}${val2.lt(0) ? "短縮" : "延長"}`;
        break;
       case 'Buff持續時間延長或縮短':
        text += `バフ時間${span}${val2.abs().toString()}秒${spanEnd}${val1.lt(0) ? "短縮" : "延長"}`;
        break;
       case 'Debuff持續時間延長或縮短':
        text += `デバフ時間${span}${val2.abs().toString()}秒${spanEnd}${val2.lt(0) ? "短縮" : "延長"}`;
        break;
      case '物理防禦值護盾':
        text += `物理防御力バリア(${span}${val1.toString()}%`;
        if (val2.plus(val3.mul(lv)).gt(0)) {
          text += `+${val2.plus(val3.mul(lv)).toString()}`;
        }
        text += `${spanEnd}`;
        text += ")";
        break;
      case '魔法防禦值護盾':
        text += `魔法防御力バリア(${span}${val1.toString()}%`;
        if (val2.plus(val3.mul(lv)).gt(0)) {
          text += `+${val2.plus(val3.mul(lv)).toString()}`;
        }
        text += `${spanEnd}`;
        text += ")";
        break;
      case '綜合防禦值護盾':
                text += `防御力バリア(${span}${val1.toString()}%`;
        if (val2.plus(val3.mul(lv)).gt(0)) {
          text += `+${val2.plus(val3.mul(lv)).toString()}`;
        }
        text += `${spanEnd}`;
        text += ")";
        break;
      case '物理防禦值反射':
        text += `物理防御力反射バリア(${span}${val1.toString()}%`;
        if (val2.plus(val3.mul(lv)).gt(0)) {
          text += `+${val2.plus(val3.mul(lv)).toString()}`;
        }
        text += `${spanEnd}`;
        text += ")";
        break;
      case '魔法防禦值反射':
        text += `魔法防御力反射バリア(${span}${val1.toString()}%`;
        if (val2.plus(val3.mul(lv)).gt(0)) {
          text += `+${val2.plus(val3.mul(lv)).toString()}`;
        }
        text += `${spanEnd}`;
        text += ")";
        break;
      case '綜合防禦值反射':
        text += `防御力反射バリア(${span}${val1.toString()}%`;
        if (val2.plus(val3.mul(lv)).gt(0)) {
          text += `+${val2.plus(val3.mul(lv)).toString()}`;
        }
        text += `${spanEnd}`;
        text += ")";
        break;
      case '普攻追加傷害': {
          let attackText = '';
          attackText = `ダメージ${spanN}${val1}%${spanEnd}で${val2}回追加ダメージ`;
          text += `通常攻撃時追撃(${attackText})状態を付与`;
          break;
      }
      case '技能追加傷害': {
          let attackText = '';
          attackText = `ダメージ${spanN}${val1}%${spanEnd}で${val2}回追加ダメージ`;
          text += `スキル発動時追撃(${attackText})状態を付与`;
          break;
      }
      case '奧義追加傷害': {
        let attackText = '';
        attackText = `ダメージ${spanN}${val1}%${spanEnd}で${val2}回追加ダメージ`;

        text += `奥義発動時追撃(${attackText})状態を付与`;
        break;
      }
      case '觸發狀態': {
        //text += parseTrigger(buff,info);
        break;
      }
      case '受到一定HIT數傷害上升或下降': {
        if (val1.gt(1)) {
          text += `同一攻撃内で${val1}HIT目以降の`
        }
        text += `被ダメージを${spanN}${val2}%${spanEnd}`
        if (val2.gt(0)) {
          text += "UP"
        } else {
          text += "DOWN"
        }
        break;
      }
      case '受到HIT數攻擊傷害上升或下降': {
        if (val1.gt(1)) {
          text += `${val1}HIT以上の攻撃に対して`
        }
        text += `被ダメージを${spanN}${val2}%${spanEnd}`
        if (val2.gt(0)) {
          text += "UP"
        } else {
          text += "DOWN"
        }
        break;
      }
      default:
          console.log("Unknown buff effect type = "+type);
          break;
  }
  if (usedUpDown && noEffectValue) {
    return buff['@_effect_text'].replace(/<color=(#[A-F0-9]+?)>/ig, `<span class="value">`).replace(/<\/color>/ig, "</span>");
  }
  if (buff['@_cant_remove'] === 'true') {
    //text += "(消去不可)";
  }
  return text;
}

function parseTrigger(buff, info) {
  const name = buff['@_name'];
  const type = buff['@_trigger_condition'];
  const val1 = parseInt(buff['@_trigger_effect_val1']);
  const val2 = buff['@_trigger_effect_val2'];

  const debuff = buff['@_debuff'] === "true";
  const span = `<span class=\"value ${debuff ? "down" : "up"}\">`;
  const spanHeal = "<span class=\"value heal\">";
  const spanN = "<span class=\"value\">";
  const spanEnd = "</span>";
  let text = "";

  switch (type) {
    case '隊友發動傷害技能後': {
      const trigger_skill = info.kf.SkillSetting.find(item => item['@_id'] === val2);
      const trigger_skill_name = trigger_skill['@_name'];
      const cooltime = trigger_skill['@_cool_time'];
      text += `行動不可、MPチャージ${span}${100-val1}%${spanEnd}DOWN、味方がダメージスキル発動時"${trigger_skill_name}"で追撃発動、${cooltime}秒に最大で1回`;
    }
  }
  return text;
}

function parseFixed(text, s) {

  switch (s['@_name']) {
    case "忍法・十面埋伏キリキリ舞":
      text = text.replace(/物理ダメージUP\(LV\d\)/, "物理{C7}") + " ※【分身】{7}";
      break;
    case "Rabit Rave Recital":
      text = text.replace(/水属性攻撃UP\(LV\d\)/, "{C12}");
      break;
    case "夜這イ星・金神七殺ノ祟リ":
      text = text.replace(/行動速度UP\(LV\d\)/, "{C12}");
      break;
    case "マシェリ・シュ・シュ":
      text = text.replace(/5秒間の恐怖\(LV\d\)/, "<color=#BB3D00>5</color>秒間の{C12}");
      break;
    case "ヴェルン神聖槍術　ファントムアクセル":
      text = text.replace(/ダメージUP\(LV\d\)/, "{C12}");
      break;
    case "ソウルサクションショット":
      text = text.replace(/魔属性被ダメージ増加\(LV\d\)/, "{C12}");
      break;
  }

  text = text.replace(/{(\d+)}<\/color>秒間?の(?:恐怖|凍結)\(LV\d\)/, (match, p1) => {
    const repIndex = parseInt(p1) - 1;
    return "{"+p1+"}</color>秒の{"+repIndex+"}";
  });
  return text;
}

// ダメージ技のヒット数。条件で別のスキルに変化してヒット数も変わる技は、変化前、変化後(条件の緩い順)に並べる
const getHitCounts = (s, kf) => {
  const changed = ["@_change_skill_id_c", "@_change_skill_id_b", "@_change_skill_id_a", "@_guild_war_skill_id"]
    .filter(key => s[key] && s[key] !== "0")
    .map(key => kf.SkillSetting.find(item => item['@_id'] === s[key]));
  const counts = [s, ...changed]
    .filter(skill => skill?.['@_target_hp_effect']?.includes("傷害"))
    .map(skill => getHitCount(kf.SkillEffectSetting.find(item => item['@_Id'] === skill['@_effect_id'])))
    .filter(count => count > 0);
  return [...new Set(counts)];
}

export const parseSkill = (sid, lv, kf) => {
  const s = kf.SkillSetting.find(item => item['@_id'] === sid);
  const is_heal = s['@_target_hp_effect'] && s['@_target_hp_effect'] === "回復";

  let text = parseFixed(s['@_effect_text'], s);
  text = text.replace(/<color=(#[A-F0-9]+?)>\{9\}/i, `<span class="value${is_heal ? " heal" : ""}">{9}`)
    .replace(/<color=(#[A-F0-9]+?)>/ig, `<span class="value">`).replace(/<\/color>/ig, "</span>");

  let waitShowTime = "0";
  let hitDelay = "0";
  if (s['@_effect_id'] && kf.SkillEffectSetting.find(item => item['@_Id'] === s['@_effect_id'])) {
    const effect = kf.SkillEffectSetting.find(item => item['@_Id'] === s['@_effect_id']);
    waitShowTime = effect['@_WaitShowTime'];
    hitDelay = getFirstHitDelay(effect);
  }

  const hpScale = s['@_target_hp_scale'] ? new Big(s['@_target_hp_scale']) :new Big(0);
  const hpAdd = s['@_target_hp_add'] ? new Big(s['@_target_hp_add']) :new Big(0);
  const hpGrow = s['@_target_hp_add_grow'] ? new Big(s['@_target_hp_add_grow']) :new Big(0);

  if (text.indexOf('{3:P0}') !== -1) {
    const suck = s['@_dmg_suck_hp_scale'] ? new Big(s['@_dmg_suck_hp_scale']) :new Big(0);
    if (suck.cmp(0) !== 0) {
      text = text.replace('{3:P0}', suck.mul(100).round(0, Big.roundDown).toString() + "%");
    }
  }

  const targetHpEffect = s['@_target_hp_effect'] ? s['@_target_hp_effect'].replace("魔法傷害", "魔法ダメージ").replace("物理傷害", "物理ダメージ") : "";

  if (text.indexOf('{9}') !== -1) {
    const damage = `${hpScale.mul(100).round(0, Big.roundDown).toString()}%+${hpGrow.mul(lv).plus(hpAdd).toString()}`;
    text = text.replace('{9}', damage)
  }

  let speed_value = 0;

  mp_charge_array.length = 0;

  for (const postFix of [
    ['A', "{5}", "{6}"],  //  バフ属性名の末尾, バフ効果量挿入文字列, バフ効果時間挿入文字列
    ['B', "{7}", "{8}"], 
    ['C', "{12}", "{13}"],
    ['D', "{27}", "{28}"]]) {
    const buffId = s['@_buff_id'+postFix[0]];
    const buffDur = s['@_buff_dur'+postFix[0]];
    const buffIf = s['@_buff_if'+postFix[0]];
    const buffTarget = s['@_buff_target'+postFix[0]];
    if (buffId) {
      text = text.replace(postFix[2], buffDur);
      const buff = kf.BuffSetting.find(item => item['@_id'] === buffId);
      if (buff !== undefined) {
        text = text.replace(postFix[1], parseBuff(buff, lv, {id: buffId, duration: buffDur, if: buffIf, target: buffTarget, skillTarget: s["@_target"], kf: kf}));
        if (buff['@_effect_type'] === '速度上升或下降') {
          speed_value += (buff["@_effect_val1"] !== undefined ? parseFloat(buff["@_effect_val1"]) : 0) 
            + (buff["@_counter_effect_val1"] !== undefined ? parseFloat(buff["@_counter_effect_val1"]) : 0);
        }

        checkMp(buff, lv, {id: buffId, duration: buffDur, if: buffIf, target: buffTarget, skillTarget: s["@_target"]});
      } else {
        // 参照先のバフデータが無い場合、ゲーム側では空文字で表示される
        text = text.replace(postFix[1], "");
      }
    }
  }

  // パースが難しい部分を独自仕様"{C5}"で補完
  for (const keyname of ["@_change_skill_id_a", "@_change_skill_id_b", "@_change_skill_id_c"]) {
    if (s[keyname] && s[keyname] !== "0") {
      const c = kf.SkillSetting.find(item => item['@_id'] === s[keyname]);
      if (c) {
        for (const postFix of [
          ['A', "{C5}", "{C6}"],
          ['B', "{C7}", "{C8}"],
          ['C', "{C12}", "{C13}"],
          ['D', "{C27}", "{C28}"]]) {
            const buffId = c['@_buff_id'+postFix[0]];
            const buffDur = c['@_buff_dur'+postFix[0]];
            const buffIf = c['@_buff_if'+postFix[0]];
            const buffTarget = c['@_buff_target'+postFix[0]];
            if (buffId) {
              text = text.replace(postFix[2], buffDur);
              const buff = kf.BuffSetting.find(item => item['@_id'] === buffId);
              text = text.replace(postFix[1], buff !== undefined ? parseBuff(buff, lv, {id: buffId, duration: buffDur, if: buffIf, target: buffTarget, skillTarget: s["@_target"], kf: kf}) : "");
            }
        }
      }
    }
  }

  // 変化後スキル・同盟戦スキルのバフはゲーム側の説明文で{30}以降の番号で参照される
  // スキル毎に12番ずつ、バフA～Dで3番ずつ割り当てられ、先頭が効果時間、次が効果内容
  // バフEは別枠で、同盟戦スキルは{90}から(変化後スキルのE枠は使用例がないため未対応)
  for (const [keyname, offset, offsetE] of [
    ["@_change_skill_id_a", 30],
    ["@_change_skill_id_b", 42],
    ["@_change_skill_id_c", 54],
    ["@_guild_war_skill_id", 66, 90]]) {
    if (!s[keyname] || s[keyname] === "0") continue;
    const c = kf.SkillSetting.find(item => item['@_id'] === s[keyname]);
    if (!c) continue;
    const slots = [['A', offset], ['B', offset + 3], ['C', offset + 6], ['D', offset + 9]];
    if (offsetE !== undefined) slots.push(['E', offsetE]);
    for (const [slot, tokenIndex] of slots) {
      const buffId = c['@_buff_id'+slot];
      if (!buffId || buffId === "0") continue;
      const durToken = "{"+tokenIndex+"}";
      const buffToken = "{"+(tokenIndex + 1)+"}";
      const buffDur = c['@_buff_dur'+slot];
      text = text.replaceAll(durToken, buffDur);
      const buff = kf.BuffSetting.find(item => item['@_id'] === buffId);
      if (text.includes(buffToken)) {
        text = text.replaceAll(buffToken, buff !== undefined ? parseBuff(buff, lv, {id: buffId, duration: buffDur, if: c['@_buff_if'+slot], target: c['@_buff_target'+slot], skillTarget: c["@_target"], kf: kf}) : "");
      }
    }
  }

  // ◯◯か◯◯のスキル
  if (s['@_group']) {
    const groups = kf.SkillSetting.filter(item => item['@_group'] === s['@_group']); 
    if (groups[0]['@_id'] === s['@_id']) {
      for (let i = 1; i < groups.length; i++) {
        if (groups[i]['@_effect_text']) {
          text = text.replace("{"+(20+i)+"}", parseSkill(groups[i]['@_id'], lv, kf).text);
        }
      }
    }
  }

  const result = {
    speed_buff: speed_value,
    hit_counts: getHitCounts(s, kf),
    time: "",
    time2: "",
    icon: s['@_icon'],
    text: text.replace(/&#xD;/ig, "").replace(/&#xA;/ig, "<br>"),
    name: s[`@_name`].replace(/&#x[AD];/ig, "").replace(/<ruby=(.+?)>(.+?)<\/ruby>/ig, "<ruby>$2<rt>$1</rt></ruby>"),
    mp_charge_array: mp_charge_array.map(item => { 
      return {
        mp_charge_time: item.mp_charge_time,
        mp_charge_value: item.mp_charge_value,
        mp_charge_if: item.mp_charge_if
      };
    }),
  };

  if (s['@_freeze_time']) {
    result.time = calcWaitTime(s['@_freeze_time'], waitShowTime).toFixed(2, Big.roundUp);
    result.time2 = calcWaitTime(s['@_freeze_time'], waitShowTime).toFixed(2, Big.roundUp);
    result.freezeTime = new Big(s['@_freeze_time']);
    result.waitShowTime = new Big(waitShowTime);
    result.hitDelay = hitDelay;
  }
  
  result.time_error_msg = timeErrorMsg(s['@_freeze_time'], waitShowTime);
  return result;
}