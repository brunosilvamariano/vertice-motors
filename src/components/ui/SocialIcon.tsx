import type { CSSProperties } from 'react';
import styles from './SocialIcon.module.css';

export function SocialIcon({name,size=22}:{name:'facebook'|'instagram';size?:number}){
 return <span aria-hidden="true" className={styles.icon} style={{width:size,height:size,'--social-mask':`url('/icons/${name}.svg')`} as CSSProperties}/>;
}
