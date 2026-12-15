import { z } from 'zod';
export const contactSchema=z.object({
 name:z.string().trim().min(5,'Informe seu nome completo.').refine(v=>v.split(/\s+/).length>=2,'Informe nome e sobrenome.'),
 phone:z.string().refine(v=>/^\d{10,11}$/.test(v.replace(/\D/g,'')),'Informe DDD e telefone válido.'),
 consent:z.literal(true,{error:'Autorize o contato para este atendimento.'}),
});
export type ContactData=z.infer<typeof contactSchema>;
export { maskPhone } from "@clarideias/compartilhado/phone";
