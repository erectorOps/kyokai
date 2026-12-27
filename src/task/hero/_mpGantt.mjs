import { ceilToFrame, FIRST_ACTION_TIME } from './_util.mjs';

const mpChargedWeapons = [
  { id: "4361", mp_recovery: 29, mp_charge_time: 3, mp_charge_value: 300, chara_id: 2162, equip_type: "專武" }, // ハワイアンバーガーセット
  { id: "4362", mp_recovery: 0, mp_charge_time: 3, mp_charge_value: 200, chara_id: 2168, equip_type: "專武" }, // にじげんファン
//  { id: "4363", mp_recovery: 0, mp_charge_time: 0, mp_charge_value: 0, chara_id: 2169, equip_type: "專武" }, // にじげんサクション
  { id: "4364", mp_recovery: 29, mp_charge_time: 3, mp_charge_value: 250, chara_id: 2170, equip_type: "專武" }, // にじげんチョーク
  { id: "4365", mp_recovery: 29, mp_charge_time: 20, mp_charge_value: 50, chara_id: 2214, equip_type: "專武" }, // 脱力の実
//  { id: "4366", mp_recovery: 0, mp_charge_time: 0, mp_charge_value: 0, chara_id: 2215, equip_type: "專武" }, // イルミナ・ソード
  { id: "4367", mp_recovery: 0, mp_charge_time: 3, mp_charge_value: 200, chara_id: 2216, equip_type: "專武" }, // 首領のカトラス
//  { id: "4368", mp_recovery: 0, mp_charge_time: 0, mp_charge_value: 0, chara_id: 2217, equip_type: "專武" }, // 呪殺のタライ
  { id: "4369", mp_recovery: 29, mp_charge_time: 3, mp_charge_value: 250, chara_id: 2218, equip_type: "專武" }, // 仙蜜草の袋
//  { id: "4370", mp_recovery: 0, mp_charge_time: 0, mp_charge_value: 0, chara_id: 2239, equip_type: "專武" }, // 平天＆渾鉄棍
//  { id: "4371", mp_recovery: 29, mp_charge_time: 0, mp_charge_value: 0, chara_id: 2251, equip_type: "專武" }, // カジノボーイ・バニーズ

  { id: "4219", mp_recovery: 0, mp_charge_time: 10, mp_charge_value: 25, equip_type: "投", atk_attr: "魔法", chara_id: 2201, name: "ｺｽﾞﾐｯｸｸﾘｽﾀﾙ"}, // コズミッククリスタル ニーナの場合は殲滅がパッシブと重複するので性能の低いこちらを優先

  // ここから殲滅シリーズ
  { id: "4311", mp_recovery: 0, mp_charge_time: 3, mp_charge_value: 200, equip_type: "斬", atk_attr: "物理" }, // 殲滅の剣
  { id: "4312", mp_recovery: 0, mp_charge_time: 3, mp_charge_value: 200, equip_type: "斬", atk_attr: "魔法" }, // 殲滅のチャクラム
  { id: "4313", mp_recovery: 0, mp_charge_time: 3, mp_charge_value: 200, equip_type: "突", atk_attr: "物理" }, // 殲滅の槍
  { id: "4314", mp_recovery: 0, mp_charge_time: 3, mp_charge_value: 200, equip_type: "突", atk_attr: "魔法" }, // 殲滅のワンド
  { id: "4315", mp_recovery: 0, mp_charge_time: 3, mp_charge_value: 200, equip_type: "打", atk_attr: "物理" }, // 殲滅の篭手
  { id: "4316", mp_recovery: 29, mp_charge_time: 3, mp_charge_value: 200, equip_type: "打", atk_attr: "魔法" }, // 殲滅のロッド
  { id: "4317", mp_recovery: 0, mp_charge_time: 3, mp_charge_value: 200, equip_type: "射", atk_attr: "物理" }, // 殲滅のクロスボウ
  { id: "4318", mp_recovery: 0, mp_charge_time: 3, mp_charge_value: 200, equip_type: "射", atk_attr: "魔法" }, // 殲滅の弾丸
  { id: "4319", mp_recovery: 0, mp_charge_time: 3, mp_charge_value: 200, equip_type: "投", atk_attr: "物理" }, // 殲滅の斧
  { id: "4320", mp_recovery: 20, mp_charge_time: 3, mp_charge_value: 200, equip_type: "投", atk_attr: "魔法" }, // 殲滅の魔榴弾

  //{ id: "4211", mp_recovery: 0, mp_charge_time: 10, mp_charge_value: 25, equip_type: "打", atk_attr: "魔法" }, // 討滅の剣
  //{ id: "4219", mp_recovery: 0, mp_charge_time: 10, mp_charge_value: 25, equip_type: "投", atk_attr: "魔法" }, // コズミッククリスタル
  
  //{ id: "4123", mp_recovery: 0, mp_charge_time: 5, mp_charge_value: 100, equip_type: "突", atk_attr: "物理" }, // 討滅の槍
  //{ id: "4126", mp_recovery: 0, mp_charge_time: 5, mp_charge_value: 100, equip_type: "打", atk_attr: "魔法" }, // 討滅のロッド

]

class MpAddEvent {
    constructor(time, mpCharge, comment) {
        this.time = time;
        this.mpCharge = mpCharge;
        this.comment = comment;
    }
}

// 小数の足し算の誤差を消す(時刻はすべて0.02秒単位)
const addSeconds = (time, sec) => Math.round((time + parseFloat(sec)) * 100) / 100;

/**
 * MP回復バフの分が入る時刻の一覧。
 * ゲームは戦闘開始からの毎秒ちょうど(0秒、1秒、2秒…)に回復し、その直後に期限の切れたバフを外すので、N秒間のバフはN+1回入る
 * @param {number} appliedTime - バフが付いた時刻
 * @param {number} duration - バフの効果時間(0ならその場限りで、次の回復で1回だけ入る)
 * @param {boolean} onActionStart - 行動を始めた瞬間に付くバフか(その時刻の回復には間に合わない)
 */
const getRecoveryTimes = (appliedTime, duration, onActionStart = false) => {
    const first = onActionStart ? Math.floor(appliedTime) + 1 : Math.ceil(appliedTime);
    const last = Math.max(first, Math.ceil(appliedTime + duration));
    return Array.from({ length: last - first + 1 }, (_, i) => first + i);
};

export class MpGantt {

    static _json;
    static _skillOrder;
    static _weapon;
    static _finalMpRecovery;

    static generateTimelines(json) {
        this._json = json;
        this._skillOrder = json.first_skill_order.split("/");
        this._weapon = this._getWeaponMPRecovery();
        this._finalMpRecovery = parseInt(json.mp_recovery) + this._weapon.mp_recovery;

        const allTimelines = [];
        const baseEvents = this._generateBaseEvents();
        
        this._json.scalecheck.forEach(scale => {
            const timeline = this._calculateTimelineForScale(scale, baseEvents);
            allTimelines.push({
                name: scale.name,
                timeline: timeline
            });
        });

        this._json = null;
        this._skillOrder = null;
        this._weapon = null;
        this._finalMpRecovery = null;

        return allTimelines;
    }


    static _getWeaponMPRecovery() {
        const null_value = { mp_recovery: 0, mp_charge_time: 0, mp_charge_value: 0 };
        for (const w of mpChargedWeapons) {
            
            if (w.chara_id === undefined) {
                if (w.equip_type === this._json.equip_type_jp && w.atk_attr === this._json.atk_attr_jp) {
                    return { ...w };
                }                
            }
            else if (w.chara_id === this._json.id) {
                return { ...w };
            }

        }
        return null_value;
    }

    // 「技能發動前」「…前」のバフは行動を始めた瞬間、それ以外は1ヒット目に付く
    static _addChargeEvents(events, { mp_charge_time: duration, mp_charge_value: value, mp_charge_if: condition }, actionTime, hitTime, comment) {
        const onActionStart = condition.endsWith("前");
        getRecoveryTimes(onActionStart ? actionTime : hitTime, duration, onActionStart)
            .forEach(time => events.push(new MpAddEvent(time, value, comment)));
    }

    static _generateBaseEvents() {
        const events = [];

        // MP継続回復(殲滅など武器の効果)
        for (const time of getRecoveryTimes(0, this._weapon.mp_charge_time)) {
            events.push(new MpAddEvent(
                time,
                this._weapon.mp_charge_value,
                `${(this._weapon.equip_type === "專武" ? "専用" : this._weapon.name !== undefined ? this._weapon.name : "殲滅")}武器のMP継続回復`
            ));
        }
        // バニティアのMP回復
        if (this._json.id !== "2119") {
            events.push(new MpAddEvent(1, 210, 'バニティアの味方全体MP回復'));
        }

        // パッシブスキルによるイベントを生成
        const passives = [this._json.passive1, this._json.passive2, this._json.passive3];
        passives.forEach((passive, i) => {
            if (passive) {
                const passiveName = `パッシブ${i + 1}`;
                passive.mp_charge_array.forEach(chargeEvent => {
                    const { mp_charge_time: duration, mp_charge_value: value, mp_charge_if: condition } = chargeEvent;
                    if (condition === "戰鬥開場" || condition === "第一擊觸發") {
                        for (const time of getRecoveryTimes(0, duration)) {
                            events.push(new MpAddEvent(time, value, `${passiveName}によるMP回復（${time}秒目）`));
                        }
                    }
                });
            }
        });

        return events;
    }

    static _calculateTimelineForScale(scale, baseEvents) {
        let currentTime = parseFloat(FIRST_ACTION_TIME);
        const currentEvents = structuredClone(baseEvents);
        const attackCharges = [];
        const skillCharges = [];
        const skill_order = this._skillOrder;

        // パッシブスキルによる攻撃/スキル前後のMP回復
        const passives = [this._json.passive1, this._json.passive2, this._json.passive3];
        passives.forEach((passive, i) => {
            if (passive) {
                const passiveName = `パッシブ${i + 1}`;
                passive.mp_charge_array.forEach(charge => {
                    const condition = charge.mp_charge_if;
                    if (condition.indexOf("自身施放技能") !== -1) {
                        skillCharges.push([charge, `${passiveName}による自身のスキル使用時MP回復`]);
                    } else if (condition.indexOf("我方施放技能") !== -1) {
                        skillCharges.push([{ ...charge, mp_charge_value: charge.mp_charge_value * 6 }, `${passiveName}による味方のスキル使用時MP回復(6人使用想定)`]);
                    } else if (condition.indexOf("自身施放普通攻擊") !== -1) {
                        attackCharges.push([charge, `${passiveName}による自身の通常攻撃時MP回復`]);
                    }
                });
            }
        });

        // スキル回しに従ってタイムラインを構築
        const skillAction = (skill, name, interval) => ({
            name: name,
            hitDelay: skill.hitDelay,
            interval: interval,
            charges: skillCharges.concat(skill.mp_charge_array
                .filter(charge => charge.mp_charge_if !== "擊倒敵人")
                .map(charge => [charge, `${name}の${charge.mp_charge_time > 1 ? "MP継続回復" : "MP回復"}`]))
        });
        const actions = {
            "0": { name: "攻撃", hitDelay: this._json.atkskill.hitDelay, interval: scale.attack, charges: attackCharges },
            "1": skillAction(this._json.awake_skill1 ?? this._json.skill1, "スキル1", scale.skill1),
            "2": skillAction(this._json.awake_skill2 ?? this._json.skill2, "スキル2", scale.skill2)
        };

        skill_order.forEach(actIndex => {
            const action = actions[actIndex];
            if (!action) return;
            const hitTime = addSeconds(currentTime, ceilToFrame(action.hitDelay, scale.speed));
            currentEvents.push(new MpAddEvent(currentTime, this._finalMpRecovery, `${action.name}によるMPチャージ`));
            action.charges.forEach(([charge, comment]) => this._addChargeEvents(currentEvents, charge, currentTime, hitTime, comment));
            currentTime = addSeconds(currentTime, action.interval);
        });

        currentEvents.sort((a, b) => a.time - b.time);

        let currentMp = 0;
        const finalTimeline = [];
        const maxMp = 1000;

        for (const event of currentEvents) {
            if (currentMp >= maxMp) break;
            const startMp = currentMp;
            currentMp += event.mpCharge;
            finalTimeline.push({
                time: parseFloat(event.time.toFixed(1)),
                comment: event.comment,
                start: startMp,
                duration: event.mpCharge,
                label: `MP+${event.mpCharge}`
            });
        }
        return finalTimeline;
    }
}
 