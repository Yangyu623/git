export declare const PERSONALITY_PROMPT: string;
export declare const SCENE_TEMPLATES: Record<string, {
    description: string;
    style: string;
}>;
export declare const MORNING_GREETINGS: string[];
export declare const NIGHT_GREETINGS: string[];
export declare function getScenePrompt(sceneType: string): string;
