export interface Config {
  collectionEnabled:boolean; demoMode:boolean; metricaId:number|null; consentVersion:string;
  operatorName:string; operatorAddress:string; operatorContact:string;
}
export const defaultConfig:Config={collectionEnabled:false,demoMode:false,metricaId:null,consentVersion:'2026-12-draft',operatorName:'',operatorAddress:'',operatorContact:''};
