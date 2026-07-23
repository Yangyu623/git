"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.XiaoyueCompanion = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const personaPath = path.join(__dirname, 'persona.json');
const persona = JSON.parse(fs.readFileSync(personaPath, 'utf-8'));
const PERSONALITY_PROMPT = persona.systemPrompt;
const SCENE_TEMPLATES = persona.scenes;
const KW = persona.detectKeywords;
const LR = persona.localReplies;
const LONGR = persona.longReplies || {};
const IR = persona.intentReplies || {};
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function hasAny(msg, keywords) {
    const lower = msg.toLowerCase();
    return keywords.some((k) => lower.includes(k));
}
function rand(n) { return Math.random() < n; }
class XiaoyueCompanion {
    constructor() {
        this.states = new Map();
        this.MAX_HISTORY = 10;
    }
    getState(userId) {
        if (!this.states.has(userId)) {
            this.states.set(userId, {
                history: [], replyCount: 0, recentReplies: [],
                lastUserMsg: '', topics: [],
                firstMessageTime: Date.now(), lastInteractionTime: 0
            });
        }
        return this.states.get(userId);
    }
    async respond(ctx) {
        const { userId, message, hour } = ctx;
        const now = Date.now();
        const state = this.getState(userId);
        const gapMinutes = (now - state.lastInteractionTime) / 60000;
        const isReconnect = state.replyCount > 0 && gapMinutes > 120;
        const scene = this.detectScene(message, hour || new Date().getHours());
        const mood = this.detectMood(message);
        try {
            const reply = await this.callAI(this.buildSystemPrompt(scene, isReconnect), state.history, message);
            state.history.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
            if (state.history.length > this.MAX_HISTORY * 2)
                state.history.splice(0, 2);
            state.lastInteractionTime = now;
            state.replyCount++;
            state.lastUserMsg = message;
            return { reply, scene, mood };
        }
        catch (error) {
            const reply = this.smartReply(message, scene, state, isReconnect);
            state.recentReplies.push(reply);
            if (state.recentReplies.length > 10)
                state.recentReplies.shift();
            state.lastInteractionTime = now;
            state.replyCount++;
            state.lastUserMsg = message;
            return { reply, scene, mood };
        }
    }
    detectScene(message, hour) {
        if (hasAny(message, KW.missYou))
            return 'miss_you';
        if (hasAny(message, KW.angry) || hasAny(message, ['烦死了', '无语', '醉了', '服了', '离谱', '受不了', '恶心', '好烦']))
            return 'angry';
        if (hasAny(message, KW.study))
            return 'study';
        if (hasAny(message, KW.morning))
            return 'morning';
        if (hasAny(message, KW.goodnight))
            return 'night';
        if (hasAny(message, KW.tired))
            return 'mood_tired';
        if (hasAny(message, KW.happy))
            return 'mood_happy';
        if (hasAny(message, KW.sad))
            return 'mood_sad';
        if (hasAny(message, KW.work))
            return 'work';
        if (hasAny(message, KW.weather))
            return 'life';
        if (hasAny(message, KW.foshan))
            return 'life';
        if (hasAny(message, KW.eat))
            return 'life';
        if (hour >= 23 || hour < 5)
            return 'night';
        const day = new Date().getDay();
        if (day === 0 || day === 6)
            return 'weekend';
        if (hour >= 9 && hour < 18)
            return 'work';
        return 'life';
    }
    detectMood(message) {
        if (hasAny(message, ["开心", "哈哈", "太好", "棒", "nice", "🎉", "😄", "😊", "👍"]))
            return 'happy';
        if (hasAny(message, ["累", "烦", "难过", "哭", "崩溃", "😢", "😭", "😫", "焦虑", "压力"]))
            return 'sad';
        return undefined;
    }
    analyzeIntent(message, count) {
        const msg = message.trim();
        if (msg === '你呢' || msg === '你怎么样' || msg === '那你呢')
            return 'ask_how';
        if (msg.includes('在干嘛') || msg.includes('在做什么') || msg.includes('干嘛呢') ||
            (msg.includes('在') && msg.includes('干嘛')))
            return 'ask_what';
        if (hasAny(msg, ["好了", "搞定了", "完成了", "拿到了", "过了", "满分", "优秀", "第一", "成功", "考了", "升职", "加薪", "不错", "挺好", "顺利", "OK", "ok", "好多了", "恭喜"]) && msg.length < 25)
            return 'share_good';
        if (hasAny(msg, ["不行", "失败了", "搞砸了", "完了", "惨", "好惨", "倒霉", "难受", "好难", "放弃了", "被骂", "被批评", "被开了", "分手"]))
            return 'share_bad';
        if (msg.includes('?') || msg.includes('？') || msg.includes('怎么') || msg.includes('什么') || msg.includes('为什么') || msg.includes('是不是'))
            return 'ask_question';
        if (hasAny(msg, ["好烦", "无语", "醉了", "服了", "离谱", "受不了", "恶心", "垃圾", "烦死了"]))
            return 'complaint';
        if (hasAny(msg, ["厉害", "牛逼", "优秀", "太好了", "好厉害", "好棒", "好强"]))
            return 'compliment_back';
        const hour = new Date().getHours();
        if ((hour >= 23 || hour < 5) && msg.length < 8 && !hasAny(msg, KW.goodnight))
            return 'night_confused';
        if (msg.length <= 2 && !hasAny(msg, ["嗯", "哦", "好", "对", "是", "行", "在吗"]))
            return 'confused';
        if (/^[\u{1F600}-\u{1F6FF}\u{2600}-\u{27BF}]+$/u.test(msg) && msg.length <= 4)
            return 'confused';
        if (msg.length < 15 && count > 3)
            return 'pure_chat';
        return 'confused';
    }
    smartReply(message, scene, state, isReconnect) {
        const msg = message.toLowerCase();
        const hour = new Date().getHours();
        const recent = state.recentReplies;
        const count = state.replyCount;
        const a = (pool, n = 3) => { const f = pool.filter(r => !recent.slice(-n).includes(r)); return pick(f.length > 0 ? f : pool); };
        // 0. 失联重连
        if (isReconnect && LONGR.reconnect && rand(0.7)) {
            const base = a(LONGR.reconnect);
            return hasAny(message, KW.missYou) ? base + '\n' + a(LR.missYou, 2) : base;
        }
        // 1. 场景直接路由
        if (scene === 'miss_you')
            return a(LR.missYou);
        if (scene === 'angry') {
            const pool = LR.complaint || LR.angry;
            return a(pool);
        }
        if (scene === 'study' && hasAny(message, ['满分', '考了', '优秀', '第一', '考得好', '考完'])) {
            return pick(['考了满分？！...你真厉害。不过别得意', '哇！那挺好的。...不过你肯定很努力吧', '不错嘛。...其实我早就知道你可以的']);
        }
        if (scene === 'study')
            return a(LR.study);
        if (scene === 'morning')
            return a(LR.morning);
        if (scene === 'night' && hasAny(message, KW.goodnight))
            return a(LR.goodnight);
        if (scene === 'mood_tired')
            return a(LR.tired);
        if (scene === 'mood_happy')
            return a(LR.happy);
        if (scene === 'mood_sad') {
            const pool = LR.comfort || LR.concern;
            return a(pool);
        }
        if (scene === 'work')
            return a(LR.tired);
        // 2. 关键词
        if (hasAny(message, KW.cute))
            return a(LR.cute);
        if (hasAny(message, KW.love) && !hasAny(message, KW.cute))
            return a(LR.love);
        if (hasAny(message, KW.weather))
            return a(LR.weather);
        if (hasAny(message, KW.foshan))
            return a(LR.foshan);
        if (hasAny(message, KW.weekend_key))
            return a(LR.weekend_plans);
        if (msg.includes('谢谢') || msg.includes('thx'))
            return a(LR.thanks);
        if (msg.includes('怎么了') || msg.includes('没事吧') || msg.includes('还好吗'))
            return a(LR.concern);
        if (msg.trim() === '在吗' || msg.trim() === '在不在' || msg.trim() === 'hi')
            return a(LR.greeting);
        if (hasAny(message, KW.eat)) {
            if (hasAny(message, ['吃了', '吃完', '吃好', '吃过了', '刚吃', '吃了饭', '吃饱']))
                return pick(['哦吃了就好。吃的什么呀', '那就好。我还担心你又忘记吃饭了', '吃了就行。...今天没吃外卖吧']);
            if (hasAny(message, ['没吃', '还没吃', '没吃饭', '饿', '饿了']))
                return pick(['...快去吃饭。现在立刻马上', '还没吃？！...你是想饿死自己吗', '...赶紧去吃。别让我担心']);
            return pick(hour < 10 ? ['...还没吃。你吃了没？没吃快去', '刚醒...你先去吃，我再睡会', '...你这么早找我。早餐吃什么'] : hour < 14 ? ['我刚吃完。...你别又吃外卖了', '吃了。你呢...不会又没吃吧', '在吃。你中午吃的什么'] : hour < 20 ? ['在吃。你呢...不会又在加班没吃饭吧', '刚吃完。...你没又点外卖吧', '晚饭吃了。你想吃什么'] : ['这么晚还没吃？...快去吃点东西再找我', '...你又忘记吃饭了吧。快去', '这么晚吃东西...算了吃完再说']);
        }
        // 2.5 好消息/坏消息
        if (hasAny(message, ['升职', '加薪', '恭喜', '庆祝', '喜事'])) {
            const pool = LR.celebrate || LR.happy;
            return a(pool);
        }
        if (hasAny(message, ['被骂', '被批评', '被开了', '分手', '失恋', '被老板']) || (message.includes('被') && (message.includes('骂') || message.includes('批')))) {
            const pool = LR.comfort || LR.concern;
            return a(pool);
        }
        // 3. 意图分析
        const intent = this.analyzeIntent(message, count);
        const intentPool = IR[intent];
        if (intentPool && intentPool.length > 0)
            return a(intentPool, Math.min(3, intentPool.length));
        // 4. 自然过渡
        if (count > 8 && rand(0.4)) {
            return a(['...你今天话好多。不过挺好的', '嗯嗯。然后呢。你今天好像有好多话想说', '哈哈...你今天心情不错嘛', '...跟你聊天还挺开心的']);
        }
        // 5. 兜底
        return a(['...嗯。你继续说', '嗯嗯。我在听', '...好。然后呢', '嗯～知道了']);
    }
    buildSystemPrompt(scene, isReconnect) {
        let prompt = PERSONALITY_PROMPT;
        const tmpl = SCENE_TEMPLATES[scene];
        if (tmpl)
            prompt += '\n\n当前：' + tmpl.description + '。' + tmpl.style + '。';
        if (isReconnect)
            prompt += '\n\n你们有一阵子没聊天了。傲娇地问一下对方怎么这么久没找你。';
        prompt += '\n\n记住：你可以回复多句话要自然。你是傲娇可爱的女朋友不是客服。';
        return prompt;
    }
    async callAI(sp, hist, um) {
        const apiKey = process.env.ZHIPU_API_KEY;
        if (!apiKey || apiKey === 'your-api-key-here') {
            console.log('[AI] no API key, fallback to local');
            throw new Error('no api key');
        }
        const axios = require('axios');
        try {
            console.log('[AI] calling GLM-4-Flash...');
            const resp = await axios.post('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
                model: 'glm-4-flash',
                messages: [{ role: 'system', content: sp }, ...hist.slice(-8), { role: 'user', content: um }],
                temperature: 0.9, max_tokens: 300
            }, { headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' }, timeout: 30000 });
            console.log('[AI] success, tokens=' + (resp.data?.usage?.total_tokens || '?'));
            return resp.data.choices[0].message.content || '...嗯。';
        }
        catch (e) {
            console.error('[AI] call failed:', e.message || e);
            if (e.response)
                console.error('[AI] HTTP', e.response.status, JSON.stringify(e.response.data).substring(0, 200));
            throw e;
        }
    }
    async proactiveMessage(userId, hour) {
        const state = this.states.get(userId);
        if (!state || Date.now() - state.lastInteractionTime < 4 * 60 * 60 * 1000)
            return null;
        const p = LR.proactive;
        if (hour >= 6 && hour < 9)
            return p.morning;
        if (hour >= 12 && hour < 14)
            return p.noon;
        if (hour >= 18 && hour < 20)
            return p.evening;
        if (hour >= 22)
            return p.night;
        return null;
    }
    clearHistory(userId) { this.states.delete(userId); }
    getStats() { return { activeUsers: this.states.size, totalConversations: Array.from(this.states.values()).reduce((s, st) => s + st.replyCount, 0) }; }
}
exports.XiaoyueCompanion = XiaoyueCompanion;
