export const PRIVACY_KEY='vertice-privacy';
export const PRIVACY_VERSION=1;
export const PRIVACY_DURATION=180*24*60*60*1000;
export type PrivacyChoice={version:number;preferences:boolean;updatedAt:string;expiresAt:number};
export function readPrivacyChoice():PrivacyChoice|null{
  try {
    const value=JSON.parse(localStorage.getItem(PRIVACY_KEY)||'null');
    const now=Date.now();const updatedAt=Date.parse(value?.updatedAt);
    return value?.version===PRIVACY_VERSION&&typeof value.preferences==='boolean'&&Number.isFinite(updatedAt)&&updatedAt<=now&&Number.isFinite(value.expiresAt)&&value.expiresAt>now&&value.expiresAt>updatedAt&&value.expiresAt-updatedAt<=PRIVACY_DURATION?value:null;
  }catch{return null;}
}
export function clearOptionalStorage(){try{localStorage.removeItem('vertice-theme');localStorage.removeItem('vertice-favorites');}catch{}}
