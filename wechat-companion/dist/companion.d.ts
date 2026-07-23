interface CompanionContext {
    userId: string;
    message: string;
    hour?: number;
}
interface CompanionResponse {
    reply: string;
    scene: string;
    mood?: string;
}
export declare class XiaoyueCompanion {
    private states;
    private readonly MAX_HISTORY;
    private getState;
    respond(ctx: CompanionContext): Promise<CompanionResponse>;
    private detectScene;
    private detectMood;
    private analyzeIntent;
    private smartReply;
    private buildSystemPrompt;
    private callAI;
    proactiveMessage(userId: string, hour: number): Promise<string | null>;
    clearHistory(userId: string): void;
    getStats(): {
        activeUsers: number;
        totalConversations: number;
    };
}
export {};
