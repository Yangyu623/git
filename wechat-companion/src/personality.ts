/**
 * 小静的人设定义 - 从 persona.json 加载
 */
import * as fs from 'fs';
import * as path from 'path';

const personaPath = path.join(__dirname, 'persona.json');
const persona = JSON.parse(fs.readFileSync(personaPath, 'utf-8'));

export const PERSONALITY_PROMPT: string = persona.systemPrompt;
export const SCENE_TEMPLATES: Record<string, { description: string; style: string }> = persona.scenes;
export const MORNING_GREETINGS: string[] = persona.morningGreetings;
export const NIGHT_GREETINGS: string[] = persona.nightGreetings;

export function getScenePrompt(sceneType: string): string {
  const template = SCENE_TEMPLATES[sceneType];
  if (!template) {
    return '以傲娇可爱的女朋友身份回复，可以带一点停顿("...")，回复要简短（1-3句话）。';
  }
  return '场景：' + template.description + '\n风格：' + template.style + '\n请在回复中加入适当的停顿("...")，保持傲娇可爱的人设，回复简短。';
}