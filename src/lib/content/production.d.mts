export interface ProductionJob {
  version: number;
  maxCalls?: number;
  video: string;
  draft: string;
  n: number;
  title: string;
  text: string;
  mode: string;
}
export function productionJob(input: ProductionJob): ProductionJob;
export function productionId(input: ProductionJob): Promise<string>;
export function estimate(text: string): {
  total: number;
  blocks: number;
  seconds: number;
  gb: number;
};
