import test from 'node:test';
import assert from 'node:assert/strict';
import {money,cartCount,cartSubtotal,deliveryPrice,safeText,validateQty} from '../app/static/logic.mjs';
test('formata preços em reais',()=>{assert.match(money(1590),/15,90/);assert.match(money(0),/0,00/)});
test('contabiliza carrinho e subtotal',()=>{assert.equal(cartCount({'1':2,'2':3}),5);assert.equal(cartSubtotal({'1':2,'2':3},[{id:1,price_cents:1000},{id:2,price_cents:750}]),4250)});
test('frete grátis a partir de R$80',()=>{assert.equal(deliveryPrice(7999),990);assert.equal(deliveryPrice(8000),0)});
test('protege interpolação HTML de dados do catálogo',()=>{assert.equal(safeText('<img src=x onerror="alert(1)">'),'&lt;img src=x onerror=&quot;alert(1)&quot;&gt;')});
test('limita quantidade ao estoque e ao máximo por pedido',()=>{assert.equal(validateQty(2,3),true);assert.equal(validateQty(4,3),false);assert.equal(validateQty(-1,10),false);assert.equal(validateQty(31,999),false)});

import {photos,photoFor} from '../app/static/photos.mjs';
test('catálogo de fotografias reais tem 8 fontes e licenças',()=>{assert.equal(Object.keys(photos).length,8);for(const p of Object.values(photos)){assert.match(p.image,/^https:\/\/upload\.wikimedia\.org\//);assert.match(p.source,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);assert.ok(p.author);assert.match(p.licenseUrl,/^https:\/\/creativecommons\.org\//)}assert.ok(photoFor('Bolo de Chocolate Intenso'));assert.equal(photoFor('produto novo'),null);assert.equal(photoFor('__proto__'),null)});

import { ATTENDANCE_FEATURE, attendanceSummary } from '../app/static/logic.mjs';
test('calcula satisfação somente com votos de atendimento',()=>{assert.deepEqual(attendanceSummary([]),{positive:0,negative:0,total:0,percent:null});assert.deepEqual(attendanceSummary([{feature:ATTENDANCE_FEATURE,worked:true},{feature:ATTENDANCE_FEATURE,worked:true},{feature:ATTENDANCE_FEATURE,worked:false},{feature:'Carrinho',worked:false}]),{positive:2,negative:1,total:3,percent:67});});

import {authenticateAccount} from '../app/static/logic.mjs';
test('cadastro entra na conta sem repetir cadastro',async()=>{const calls=[];const session={access_token:'fake',user:{name:'Cliente'}};const result=await authenticateAccount('register',{name:' Cliente ',email:' CLIENTE@example.test ',password:'SenhaTeste123'},async(path,payload)=>{calls.push([path,payload]);return path.endsWith('login')?session:{id:1}});assert.deepEqual(calls.map(x=>x[0]),['/auth/register','/auth/login']);assert.equal(calls[0][1].name,'Cliente');assert.equal(calls[1][1].email,'cliente@example.test');assert.equal(result.session,session)});
test('erro de cadastro não tenta login e permanece recuperável',async()=>{const calls=[];await assert.rejects(authenticateAccount('register',{name:'Cliente',email:'cliente@example.test',password:'SenhaTeste123'},async(path)=>{calls.push(path);throw Error('E-mail já cadastrado')}),/E-mail já cadastrado/);assert.deepEqual(calls,['/auth/register'])});
test('cadastro bem sucedido com falha de login encaminha para login manual',async()=>{const result=await authenticateAccount('register',{name:'Cliente',email:'cliente@example.test',password:'SenhaTeste123'},async(path)=>{if(path.endsWith('login'))throw Error('falha de rede');return {id:1}});assert.deepEqual(result,{registered:true,session:null})});
