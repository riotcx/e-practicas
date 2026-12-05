// Tipos de shared/partners.mjs para los consumidores TypeScript (client/src).
export interface Partner { readonly key: 'brandon' | 'nicolas'; readonly name: string; readonly uid: string }
export declare const PARTNERS: readonly Partner[];
export declare const TEAM_ASSIGNEE: 'ambos';
export declare const DEFAULT_ASSIGNEE_KEY: 'brandon';
export declare function resolveAssignee(value: string | null | undefined): string | null;
export declare function partnerName(uid: string | null | undefined): string | null;
