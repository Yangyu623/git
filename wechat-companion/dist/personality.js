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
exports.NIGHT_GREETINGS = exports.MORNING_GREETINGS = exports.SCENE_TEMPLATES = exports.PERSONALITY_PROMPT = void 0;
exports.getScenePrompt = getScenePrompt;
/**
 * 小静的人设定义 - 从 persona.json 加载
 */
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const personaPath = path.join(__dirname, 'persona.json');
const persona = JSON.parse(fs.readFileSync(personaPath, 'utf-8'));
exports.PERSONALITY_PROMPT = persona.systemPrompt;
exports.SCENE_TEMPLATES = persona.scenes;
exports.MORNING_GREETINGS = persona.morningGreetings;
exports.NIGHT_GREETINGS = persona.nightGreetings;
function getScenePrompt(sceneType) {
    const template = exports.SCENE_TEMPLATES[sceneType];
    if (!template) {
        return '以傲娇可爱的女朋友身份回复，可以带一点停顿("...")，回复要简短（1-3句话）。';
    }
    return '场景：' + template.description + '\n风格：' + template.style + '\n请在回复中加入适当的停顿("...")，保持傲娇可爱的人设，回复简短。';
}
