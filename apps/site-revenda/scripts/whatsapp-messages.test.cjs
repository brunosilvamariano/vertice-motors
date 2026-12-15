const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
const path=require('node:path');
function load(file){
 const module={exports:{}};
 const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(source,{module,exports:module.exports,require:name=>name==='@clarideias/compartilhado/phone'?load('../../packages/compartilhado/src/phone.ts'):name.startsWith('@/')?load(`src/${name.slice(2)}.ts`):name.startsWith('.')?load(path.resolve(path.dirname(file),`${name}.ts`)):require(name)});
 return module.exports;
}
const {buildContactMessage,buildVisitMessage}=load('src/features/contact/messages.ts');
const vehicle=load('src/data/vehicles.ts').vehicles[0];
const customer={name:'Cliente de teste',phone:'47991597258',origin:'https://example.com/',vehicle};
const contact=buildContactMessage(customer);
assert.ok(contact.includes('*Dados do cliente*\nNome: Cliente de teste\nTelefone: (47) 99159-7258'));
assert.ok(contact.includes(`Modelo: ${vehicle.brand} ${vehicle.model}\nVersão: ${vehicle.version}\nAno: ${vehicle.year}\nValor anunciado: R$`));
assert.ok(contact.includes(`*Link do anúncio*\nhttps://example.com/veiculos/${vehicle.slug}`));
assert.ok(!contact.includes('example.com//'));
const visit=buildVisitMessage({...customer,date:'2026-12-20',time:'14:00'});
assert.ok(visit.includes('*Visita desejada*\nData: 20/12/2026\nHorário: 14:00'));
assert.ok(visit.includes('Aguardo a confirmação'));
const generic=buildContactMessage({...customer,vehicle:undefined});
const genericVisit=buildVisitMessage({...customer,vehicle:undefined,date:'2026-12-20',time:'14:00'});
for(const message of [contact,visit,generic,genericVisit]){
 assert.ok(message.includes('\n\n'));
 assert.ok(!message.includes('undefined'));
 assert.equal(new URL(`https://wa.me/5547991597258?text=${encodeURIComponent(message)}`).searchParams.get('text'),message);
 assert.ok(encodeURIComponent(message).includes('%0A%0A'));
}
assert.ok(!generic.includes('*Veículo de interesse*'));
assert.ok(!genericVisit.includes('*Link do anúncio*'));
assert.ok(buildContactMessage({...customer,name:'Cliente\n*teste*'}).includes('Nome: Cliente teste\nTelefone:'));
console.log('Mensagens: quatro fluxos, campos separados, telefone, data, link, caracteres e quebras de linha validados.');
console.log(visit);
