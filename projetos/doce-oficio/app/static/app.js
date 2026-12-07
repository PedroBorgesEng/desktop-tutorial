import { money, cartCount, cartSubtotal, deliveryPrice, safeText as h, validateQty, ATTENDANCE_FEATURE, attendanceSummary, authenticateAccount } from '/static/logic.mjs?v=20261207-auth2';

import { photoFor } from '/static/photos.mjs';

const $ = sel => document.querySelector(sel);
const state = {products:[], cart:JSON.parse(localStorage.getItem('cupcake_cart')||'{}'), token:sessionStorage.getItem('cupcake_auth')||'', user:null, category:'', query:'', addresses:[]};
let activeModal = null;

async function api(path, options={}) {
  const headers = {...(options.body ? {'Content-Type':'application/json'} : {}), ...(state.token?{'Authorization':`Bearer ${state.token}`}:{})};
  let response;
  try {response=await fetch('/api'+path,{...options,headers:{...headers,...options.headers}})}
  catch {throw Error('Não foi possível conectar ao servidor. Verifique sua internet.');}
  if(response.status===204)return null;
  let data;
  try {data=await response.json()}catch{throw Error('Resposta inesperada do servidor.');}
  if(!response.ok){
    if(response.status===401&&state.user){state.user=null;state.token='';sessionStorage.removeItem('cupcake_auth');setHeader()}
    const msg=Array.isArray(data.detail)?data.detail.map(x=>x.msg).join('; '):data.detail;
    throw Error(msg||`Falha ${response.status}`);
  }
  return data;
}
const post=(path,obj)=>api(path,{method:'POST',body:JSON.stringify(obj)});
const patch=(path,obj)=>api(path,{method:'PATCH',body:JSON.stringify(obj)});
const saveCart=()=>{localStorage.setItem('cupcake_cart',JSON.stringify(state.cart));$('#cartCount').textContent=cartCount(state.cart)};
const toast=(message,error=false)=>{const el=document.createElement('div');el.className='toast'+(error?' error':'');el.textContent=message;$('#toasts').append(el);setTimeout(()=>el.remove(),4000)};
const fail=err=>toast(err.message||'Ocorreu um erro inesperado.',true);
function modal(title,html){activeModal=title;$('#modalTitle').textContent=title;$('#modalContent').innerHTML=html;$('#overlay').hidden=false;document.body.style.overflow='hidden';$('#closeModal').focus()}
function closeModal(){activeModal=null;$('#overlay').hidden=true;document.body.style.overflow=''}
const field=(label,name,type='text',value='',extra='required')=>`<div class="field"><label for="f_${h(name)}">${h(label)}</label><input id="f_${h(name)}" name="${h(name)}" type="${type}" value="${h(value)}" ${extra} /></div>`;
const getFields=form=>Object.fromEntries(new FormData(form).entries());
// O formulário nunca deve navegar ou recarregar a página ao ser enviado.
const formHandlers=new WeakMap();
let pendingForms=0;
const onForm=fn=>{const form=$('#modalContent form');if(form)formHandlers.set(form,fn)};
$('#modalContent').addEventListener('submit',async e=>{
  e.preventDefault();
  const form=e.target;
  const handler=formHandlers.get(form);
  if(!handler||form.dataset.submitting==='1')return;
  const btn=form.querySelector('button[type=submit]');
  const error=form.querySelector('[data-form-error]');
  const values=getFields(form);
  if(error){error.hidden=true;error.textContent='';}
  form.dataset.submitting='1';pendingForms++;if(btn)btn.disabled=true;
  try{await handler(values)}
  catch(err){if(error&&form.isConnected){error.textContent=err.message||'Não foi possível concluir. Tente novamente.';error.hidden=false;error.focus();}else fail(err)}
  finally{pendingForms--;delete form.dataset.submitting;if(btn)btn.disabled=false;}
},true);
function setHeader(){const a=$('#accountLabel');a.textContent=state.user?state.user.name.split(' ')[0]:'Entrar'}
function photoMarkup(p, cls='product-photo'){
  const photo=photoFor(p.name);
  if(!photo)return `<span class="photo-placeholder" aria-hidden="true">${h(p.emoji)}</span>`;
  return `<img class="${cls}" src="${h(photo.image)}" data-photo-original="${h(photo.original)}" alt="Foto ilustrativa de ${h(p.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span class="photo-placeholder" aria-hidden="true" hidden>${h(p.emoji)}</span>`;
}
function imgMarkup(p,index){
  const tone=((p.id-1)%8+8)%8;
  const photo=photoFor(p.name);
  const credit=photo?`<a class="photo-credit" href="${h(photo.source)}" target="_blank" rel="noopener noreferrer">Foto: ${h(photo.author)}</a> · <a href="${h(photo.licenseUrl)}" target="_blank" rel="noopener noreferrer">${h(photo.license)}</a>`:'';
  return `<div class="product-art tone-${tone}${photo?' has-photo':''}">${photoMarkup(p)}<span class="product-pill">${p.featured?'✦ Mais amado':'Feito à mão'}</span></div>${credit?`<div class="photo-attribution">${credit}</div>`:''}`;
}
document.addEventListener('error',event=>{
  const img=event.target;
  if(!(img instanceof HTMLImageElement)||!img.hasAttribute('data-photo-original'))return;
  const original=img.getAttribute('data-photo-original');
  if(img.src!==original){img.src=original;return;}
  img.hidden=true;
  const fallback=img.nextElementSibling;
  if(fallback?.classList.contains('photo-placeholder'))fallback.hidden=false;
},true);
function renderProducts(){const grid=$('#productGrid');let arr=state.products.filter(p=>(!state.category||p.category===state.category)&&(!state.query||`${p.name} ${p.description}`.toLowerCase().includes(state.query)));if(!arr.length){grid.innerHTML='<div class="empty-state">Nenhum sabor encontrado. Experimente outra busca! ✿</div>';return}
grid.innerHTML=arr.map((p,i)=>`<article class="product-card">${imgMarkup(p,i)}<div class="product-detail"><div class="product-category">${h(p.category)} · ${p.stock>0?'disponível':'esgotado'}</div><h3>${h(p.name)}</h3><p>${h(p.description)}</p><div class="product-bottom"><div class="price">${money(p.price_cents)} <small>/ un.</small></div><button class="add-button" data-add="${p.id}" type="button" title="Adicionar ${h(p.name)} ao carrinho" aria-label="Adicionar ${h(p.name)} ao carrinho" ${p.stock<=0?'disabled':''}>+</button></div></div></article>`).join('');
}
function renderCategoryFilters(){
  const box=$('#categories');
  if(!box)return;
  const options=[['','Todos os produtos'],...Array.from(new Set(state.products.map(p=>p.category))).sort().map(c=>[c,c[0].toUpperCase()+c.slice(1)])];
  box.innerHTML=options.map(([value,label])=>`<button class="chip ${state.category===value?'active':''}" data-category="${h(value)}" type="button">${h(label)}</button>`).join('');
  if(!options.some(([value])=>value===state.category))state.category='';
}
async function refreshProducts(){state.products=await api('/products');renderCategoryFilters();renderProducts();saveCart()}
function addCart(pid){const p=state.products.find(x=>x.id===pid);if(!p||!p.active)return;const next=(state.cart[pid]||0)+1;if(!validateQty(next,p.stock)){toast('Estoque ou limite máximo atingido.',true);return}state.cart[pid]=next;saveCart();toast(`${p.name} adicionado! ♡`)}
function setQty(pid,delta){const p=state.products.find(x=>x.id===pid);const n=(state.cart[pid]||0)+delta;if(n<=0)delete state.cart[pid];else if(p&&validateQty(n,p.stock))state.cart[pid]=n;else return toast('Quantidade acima do estoque disponível.',true);saveCart();showCart()}
function cartLines(){return Object.entries(state.cart).map(([id,quantity])=>({product:state.products.find(x=>x.id===Number(id)),quantity})).filter(x=>x.product&&x.quantity>0)}
function showCart(){const lines=cartLines();if(!lines.length){modal('Seu carrinho','<div class="empty-cart"><span>🧁</span><h3>Seu carrinho está vazio</h3><p>O próximo sabor favorito está te esperando!</p><button class="form-button" id="continueShopping">Conhecer sabores</button></div>');$('#continueShopping').onclick=()=>{closeModal();location.hash='#sabores'};return}
const subtotal=cartSubtotal(state.cart,state.products);const delivery=deliveryPrice(subtotal);modal('Seu carrinho',`<p class="note">Revise as delícias escolhidas antes de continuar.</p>${lines.map(({product:p,quantity})=>`<div class="cart-line"><div class="cart-thumb">${photoMarkup(p,'cart-photo')}</div><div class="cart-body"><strong>${h(p.name)}</strong><small>${money(p.price_cents)} · ${h(p.category)}</small></div><div class="qty-tools"><button type="button" data-qty="${p.id}" data-delta="-1" aria-label="Remover uma unidade">−</button><strong>${quantity}</strong><button type="button" data-qty="${p.id}" data-delta="1" aria-label="Adicionar uma unidade">+</button></div></div>`).join('')}<div class="sum-line"><span>Subtotal</span><strong>${money(subtotal)}</strong></div><div class="sum-line"><span>Entrega</span><strong>${delivery?'A partir de '+money(delivery):'Grátis ♡'}</strong></div><div class="sum-line total"><span>Total estimado</span><strong>${money(subtotal+delivery)}</strong></div><button class="form-button" id="checkoutBtn">Finalizar pedido ↗</button><p class="note center">Pagamento de demonstração. Nenhuma cobrança real.</p>`);$('#checkoutBtn').onclick=()=>beginCheckout()}
function showAuth(mode='login',after=null,initialEmail='',notice=''){
  const register=mode==='register',recover=mode==='forgot';
  modal(recover?'Recuperar senha':register?'Criar minha conta':'Bem-vindo de volta',`
    <p class="note">${recover?'Informe seu e-mail para solicitar recuperação da senha.':register?'Crie sua conta e comece a encomendar.':'Entre para salvar endereços e acompanhar pedidos.'}</p>
    ${notice?`<p class="alert" role="status">${h(notice)}</p>`:''}
    <form id="authForm" method="post" action="/api/auth/${recover?'forgot-password':register?'register':'login'}">
      ${register?field('Seu nome','name','text','','required minlength="2" maxlength="90" autocomplete="name"'):''}
      ${field('E-mail','email','email',initialEmail,'required maxlength="160" autocomplete="email"')}
      ${recover?'':register?field('Senha (mín. 8 caracteres)','password','password','','required minlength="8" maxlength="128" autocomplete="new-password"'):field('Senha','password','password','','required maxlength="128" autocomplete="current-password"')}
      <p class="form-error" data-form-error role="alert" tabindex="-1" hidden></p>
      <button type="submit" class="form-button">${recover?'Solicitar recuperação':register?'Criar conta':'Entrar na conta'}</button>
    </form>
    <div class="divider-text">${recover?'Lembrou sua senha?':register?'Já tem conta?':'Ainda não tem conta?'}</div>
    <div class="center"><button id="switchAuth" class="subtle-link" type="button">${recover?'Voltar para login':register?'Entrar':'Criar uma conta'}</button>${!recover&&!register?'<div><button class="subtle-link" id="forgotBtn" type="button">Esqueci minha senha</button></div>':''}</div>`);
  $('#switchAuth').onclick=()=>{if(!pendingForms)showAuth(recover?'login':register?'login':'register',after,$('#f_email').value)};
  if($('#forgotBtn'))$('#forgotBtn').onclick=()=>{if(!pendingForms)showAuth('forgot',after,$('#f_email').value)};
  $('#authForm').querySelector('input')?.focus();
  onForm(async values=>{
    if(recover){const r=await post('/auth/forgot-password',values);if(r.demo_reset_token){showReset(r.demo_reset_token)}else{showAuth('login',after,values.email,r.message)}return}
    const result=await authenticateAccount(register?'register':'login',values,post);
    if(result.registered&&!result.session){showAuth('login',after,values.email,'Conta criada! Entre com sua senha para continuar.');return}
    state.user=result.session.user;state.token=result.session.access_token;
    try{sessionStorage.setItem('cupcake_auth',state.token)}catch{}
    setHeader();toast(register?'Conta criada com sucesso!':`Olá, ${state.user.name.split(' ')[0]}!`);
    // O diálogo permanece aberto e muda para Minha conta ou para a etapa do pedido.
    if(after)await after();else showAccount();
  });
}
function showReset(token){modal('Redefinir senha',`<div class="alert">Ambiente de demonstração: token gerado localmente. Produção requer integração de e-mail.</div><form>${field('Nova senha (mín. 8 caracteres)','new_password','password','', 'required minlength="8"')}<button type="submit" class="form-button">Alterar minha senha</button></form>`);onForm(async ({new_password})=>{await post('/auth/reset-password',{token,new_password});toast('Senha alterada. Faça seu login.');showAuth()})}
function requireAuth(next){if(!state.user)return showAuth('login',next);return next()}
function showAccount(){if(!state.user)return showAuth();modal('Minha conta',`<p>Olá, <strong>${h(state.user.name)}</strong>! ♡</p><p class="note">${h(state.user.email)}</p><button type="button" id="myOrdersBtn" class="form-button">Acompanhar meus pedidos</button><button type="button" id="addressesBtn" class="form-button">Meus endereços</button>${state.user.is_admin?'<button type="button" id="adminBtn" class="form-button">Painel administrativo</button>':''}<button type="button" id="logoutBtn" class="subtle-link">Sair da conta</button>`);$('#myOrdersBtn').onclick=showOrders;$('#addressesBtn').onclick=showAddresses;if($('#adminBtn'))$('#adminBtn').onclick=showAdmin;$('#logoutBtn').onclick=async()=>{try{await api('/auth/logout',{method:'POST'})}catch{}state.token='';state.user=null;sessionStorage.removeItem('cupcake_auth');setHeader();closeModal();toast('Você saiu da conta.')};}
async function loadAddresses(){state.addresses=await api('/addresses');return state.addresses}
async function showAddresses(onComplete){try{await loadAddresses()}catch(err){fail(err);return}modal('Meus endereços',`<p class="note">Seus endereços salvos para entregas.</p>${state.addresses.length?state.addresses.map(a=>`<div class="address-item"><strong>${h(a.label)}</strong><p class="note">${h(a.street)}, ${h(a.number)} · ${h(a.city)}/${h(a.state)} · ${h(a.postal_code)}</p></div>`).join(''):'<p class="note">Nenhum endereço salvo.</p>'}<button id="newAddress" class="form-button" type="button">+ Adicionar endereço</button><button id="addressBack" type="button" class="subtle-link">Voltar</button>`);$('#newAddress').onclick=()=>addressForm(onComplete);$('#addressBack').onclick=()=>onComplete?onComplete():showAccount()}
function addressForm(after){modal('Novo endereço',`<form id="addrForm">${field('Nome do endereço (ex.: Casa)','label','text','Casa')}${field('Rua / avenida','street')}${field('Número','number')}<div class="form-grid">${field('Complemento','complement','text','','')}${field('Bairro','neighborhood')}</div><div class="form-grid">${field('Cidade','city')}${field('UF (2 letras)','state','text','','required maxlength="2"')}</div>${field('CEP (8 dígitos)','postal_code','text','','required inputmode="numeric" pattern="[0-9]{5}-?[0-9]{3}"')}<button type="submit" class="form-button">Salvar endereço</button></form>`);onForm(async values=>{await post('/addresses',values);toast('Endereço salvo!');if(after)await after();else showAddresses()})}
async function beginCheckout(){if(!cartLines().length){showCart();return}if(!state.user)return showAuth('login',beginCheckout);await checkoutScreen()}
async function checkoutScreen(){try{await loadAddresses()}catch(err){fail(err);return}if(!state.addresses.length)return addressForm(checkoutScreen);const subtotal=cartSubtotal(state.cart,state.products);const shipping=deliveryPrice(subtotal);modal('Finalizar pedido',`<div class="alert">Este é um projeto acadêmico. PIX e cartão são simulações: nenhum valor será cobrado.</div><form id="checkoutForm"><div class="field"><label for="addressChoice">Endereço de entrega</label><select name="address_id" id="addressChoice" required>${state.addresses.map(a=>`<option value="${a.id}">${h(a.label)} · ${h(a.street)}, ${h(a.number)} · ${h(a.city)}</option>`).join('')}</select></div><button type="button" class="subtle-link" id="addCheckoutAddress">+ Novo endereço</button><div class="field"><label for="payMethod">Forma de pagamento</label><select id="payMethod" name="payment_method" required><option value="PIX_SIMULADO">PIX (simulação)</option><option value="CARTAO_SIMULADO">Cartão (simulação, sem informar dados)</option><option value="ENTREGA">Pagamento na entrega (sem cobrança no site)</option></select></div><div class="sum-line"><span>Produtos</span><strong>${money(subtotal)}</strong></div><div class="sum-line"><span>Entrega</span><strong>${money(shipping)}</strong></div><div class="sum-line total"><span>Total do pedido</span><strong>${money(subtotal+shipping)}</strong></div><button class="form-button" type="submit">Confirmar pedido de demonstração</button></form>`);$('#addCheckoutAddress').onclick=()=>addressForm(checkoutScreen);onForm(async values=>{const lines=cartLines();const order=await post('/orders',{items:lines.map(({product,quantity})=>({product_id:product.id,quantity})),address_id:Number(values.address_id),payment_method:values.payment_method});state.cart={};saveCart();await refreshProducts();showOrderSuccess(order);toast(`Pedido #${order.id} registrado com sucesso!`)})}
function showOrderSuccess(order){modal('Pedido confirmado!',`<div class="empty-cart"><span>🎉</span><h3>Seu pedido #${order.id} foi recebido!</h3><p>Nosso forno está pronto para essa alegria.</p></div><div class="sum-line total"><span>Valor registrado</span><strong>${money(order.total_cents)}</strong></div><div class="alert">Pagamento ${order.payment_method==='ENTREGA'?'na entrega':'simulado'} · status ${h(order.payment_status)}. Nenhuma cobrança online realizada.</div><button class="form-button" id="trackOrder">Acompanhar meus pedidos</button>`);$('#trackOrder').onclick=showOrders}
async function showOrders(){try{const orders=await api('/orders');modal('Meus pedidos',orders.length?orders.map(o=>`<section class="order-card"><div class="order-top"><strong>Pedido #${o.id}</strong><span class="pill">${h(o.status)}</span></div><p>${new Date(o.created_at).toLocaleString('pt-BR')} · ${o.items.map(x=>`${x.quantity}× ${h(x.product_name)}`).join(', ')}</p><div class="spaced"><strong>${money(o.total_cents)}</strong>${['recebido','preparando'].includes(o.status)?`<button class="small-button" data-cancel-order="${o.id}">Cancelar pedido</button>`:''}</div></section>`).join(''):'<div class="empty-cart"><span>♡</span><h3>Você ainda não fez pedidos</h3><p>Que tal experimentar um cupcake?</p></div>');}catch(err){fail(err)}}
async function showAdmin(view='overview'){if(!state.user?.is_admin)return toast('Acesso restrito',true);try{const [summary,products,orders,pg]=await Promise.all([api('/admin/summary'),api('/admin/products'),api('/admin/orders'),api('/pagbank/status')]);const nav=`<div class="admin-nav"><button data-admin="overview" class="${view==='overview'?'active':''}">Visão geral</button><button data-admin="products" class="${view==='products'?'active':''}">Produtos</button><button data-admin="orders" class="${view==='orders'?'active':''}">Pedidos</button><button data-admin="feedback" class="${view==='feedback'?'active':''}">Avaliações</button></div>`;let content='';if(view==='overview')content=`<div class="stats-grid"><div class="stat"><strong>${summary.products}</strong><span>produtos</span></div><div class="stat"><strong>${summary.orders}</strong><span>pedidos</span></div><div class="stat"><strong>${summary.pending}</strong><span>em andamento</span></div><div class="stat"><strong>${money(summary.revenue_cents)}</strong><span>total de pedidos não cancelados (não é receita recebida)</span></div></div><p class="note">Gerencie os produtos, o estoque e o andamento dos pedidos nas abas acima.</p>`;
if(view==='products')content=`<button id="createProductBtn" class="form-button">+ Novo cupcake</button>${products.map(p=>`<div class="admin-item"><div><strong>${h(p.name)}</strong><p>${money(p.price_cents)} · Estoque: ${p.stock} · ${p.active?'Ativo':'Inativo'}</p></div><button class="small-button" data-edit-product="${p.id}">Editar</button></div>`).join('')}`;
if(view==='orders')content=orders.length?orders.map(o=>`<div class="order-card"><div class="order-top"><strong>Pedido #${o.id} · ${h(o.user_name)}</strong><span class="pill">${h(o.status)}</span></div><p>${h(o.items.map(i=>i.product_name+' × '+i.quantity).join(', '))}<br/>${h(o.address_snapshot)}</p><div class="spaced"><strong>${money(o.total_cents)}</strong>${['recebido','preparando','enviado'].includes(o.status)?`<button class="small-button" data-advance="${o.id}" data-status="${{recebido:'preparando',preparando:'enviado',enviado:'entregue'}[o.status]}">Avançar status ↗</button>`:''}${pg.enabled&&o.payment_status==='pendente'?`<button class="small-button" data-pagbank="${o.id}">Testar PagBank Sandbox</button>`:''}</div></div>`).join(''):'<p class="note">Nenhum pedido ainda.</p>';
if(view==='feedback'){const fb=await api('/admin/feedback');const votes=attendanceSummary(fb);content=`<h3>Avaliação de atendimento</h3><div class="stats-grid"><div class="stat"><strong>${votes.total}</strong><span>votos recebidos</span></div><div class="stat"><strong>${votes.positive}</strong><span>bom atendimento</span></div><div class="stat"><strong>${votes.negative}</strong><span>precisa melhorar</span></div><div class="stat"><strong>${votes.percent===null?'—':votes.percent+'%'}</strong><span>satisfação</span></div></div><p class="note">Votação anônima e demonstrativa; não comprova identidade ou atendimento presencial.</p><h3>Todas as avaliações</h3>`+(fb.length?fb.map(f=>`<div class="order-card"><strong>${h(f.name)} · ${h(f.feature)}</strong><p>${f.worked?'✓ Funcionou':'✕ Encontrou erro'} · ${h(f.description)}</p></div>`).join(''):'<p class="note">Nenhuma avaliação cadastrada.</p>')}
modal('Painel administrativo',nav+content);
$('#modalContent').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.admin){showAdmin(b.dataset.admin);return}if(b.id==='createProductBtn'){productForm(null);return}if(b.dataset.editProduct){productForm(products.find(p=>p.id===Number(b.dataset.editProduct)));return}if(b.dataset.advance){try{await patch(`/admin/orders/${b.dataset.advance}/status`,{status:b.dataset.status});toast('Status atualizado!');showAdmin('orders')}catch(err){fail(err)}}if(b.dataset.pagbank){try{const d=await post('/pagbank/sandbox/checkout',{order_id:Number(b.dataset.pagbank)});modal('Checkout Sandbox PagBank',`<p class="note">Este checkout é exclusivo de testes. Nenhuma cobrança real pode ser realizada.</p><a class="form-button" href="${h(d.url)}" rel="noopener noreferrer" target="_blank">Abrir o PagBank Sandbox ↗</a>`)}catch(err){fail(err)}}}
}catch(err){fail(err)}}
function productForm(p){const isNew=!p;modal(isNew?'Novo cupcake':`Editar ${p.name}`,`<form><div class="form-grid">${field('Nome','name','text',p?.name||'')}${field('Categoria','category','text',p?.category||'Clássicos')}</div><div class="field"><label for="desc">Descrição</label><textarea id="desc" name="description" required>${h(p?.description||'')}</textarea></div><div class="form-grid">${field('Preço (R$)','price','number',p?(p.price_cents/100).toFixed(2):'12.90','required min="0.01" step="0.01"')}${field('Estoque','stock','number',p?.stock??10,'required min="0" step="1"')}</div><div class="form-grid">${field('Sabor','flavor','text',p?.flavor||'')}${field('Emoji','emoji','text',p?.emoji||'🧁')}</div><label class="field"><span>Ativo <input type="checkbox" name="active" ${p?.active!==false?'checked':''}/></span></label><label class="field"><span>Destaque <input type="checkbox" name="featured" ${p?.featured?'checked':''}/></span></label><button class="form-button" type="submit">${isNew?'Cadastrar produto':'Salvar alterações'}</button></form>`);onForm(async v=>{const payload={name:v.name,description:v.description,category:v.category,price_cents:Math.round(Number(v.price.replace(',','.'))*100),stock:Number(v.stock),flavor:v.flavor,emoji:v.emoji,active:v.active==='on',featured:v.featured==='on'};if(isNew)await post('/admin/products',payload);else await patch(`/admin/products/${p.id}`,payload);await refreshProducts();toast('Produto salvo!');showAdmin('products')})}
function showFeedback(){modal('Avalie o sistema',`<p class="note">Seu teste ajuda a melhorar este projeto acadêmico. Não envie dados pessoais sensíveis.</p><form>${field('Nome do avaliador','tester_name')}${field('Funcionalidade testada','feature')}<div class="field"><label>Resultado</label><select name="worked"><option value="yes">Funcionou como esperado</option><option value="no">Encontrei um problema</option></select></div><div class="field"><label for="feedbackDesc">Descrição / sugestões</label><textarea id="feedbackDesc" name="description" required minlength="5"></textarea></div><button class="form-button" type="submit">Enviar avaliação</button></form>`);onForm(async v=>{await post('/feedback',{...v,worked:v.worked==='yes'});toast('Avaliação registrada! Obrigado.');closeModal()})}

$('#closeModal').onclick=()=>{if(!pendingForms)closeModal()};
$('#overlay').addEventListener('click',e=>{if(e.target===$('#overlay')&&!pendingForms)closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#overlay').hidden&&!pendingForms)closeModal()});
$('#cartBtn').onclick=showCart;
$('#accountBtn').onclick=()=>state.user?showAccount():showAuth();
$('#footerOrdersBtn').onclick=()=>requireAuth(showOrders);
$('#footerAccountBtn').onclick=()=>state.user?showAccount():showAuth();
$('#feedbackBtn').onclick=showFeedback;
const voteKey='doce_oficio_atendimento_v1';
const voteBox=$('#attendanceVote');
if(voteBox){
  const voteButtons=Array.from(voteBox.querySelectorAll('button[data-vote]'));
  const status=$('#attendanceStatus');
  const setDisabled=disabled=>voteButtons.forEach(b=>{b.disabled=disabled});
  let hasVoted=false;
  try{hasVoted=localStorage.getItem(voteKey)==='1'}catch{}
  if(hasVoted){setDisabled(true);status.textContent='Sua avaliação já foi registrada neste navegador. Obrigado!';}
  voteBox.addEventListener('click',async event=>{
    const btn=event.target.closest('button[data-vote]');
    if(!btn||btn.disabled||hasVoted)return;
    const good=btn.dataset.vote==='good';
    setDisabled(true);status.textContent='Registrando sua avaliação…';
    try{
      await post('/feedback',{tester_name:'Visitante anônimo',feature:ATTENDANCE_FEATURE,worked:good,description:good?'Bom atendimento':'Atendimento precisa melhorar'});
      hasVoted=true;
      try{localStorage.setItem(voteKey,'1')}catch{}
      status.textContent='Obrigado! Sua avaliação foi registrada.';
      toast('Obrigado pela sua avaliação!');
    }catch(err){status.textContent='Não foi possível registrar o voto. Tente novamente.';setDisabled(false);fail(err);}
  });
}

$('#categories').addEventListener('click',e=>{const b=e.target.closest('button[data-category]');if(!b)return;state.category=b.dataset.category;$('#categories').querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));renderProducts()});
$('#searchInput').addEventListener('input',e=>{state.query=e.target.value.trim().toLowerCase();renderProducts()});
$('#productGrid').addEventListener('click',e=>{const b=e.target.closest('button[data-add]');if(b)addCart(Number(b.dataset.add))});
$('#modalContent').addEventListener('click',async e=>{const btn=e.target.closest('button');if(!btn)return;if(btn.dataset.qty)setQty(Number(btn.dataset.qty),Number(btn.dataset.delta));if(btn.dataset.cancelOrder){if(!confirm('Deseja cancelar este pedido?'))return;try{await post(`/orders/${btn.dataset.cancelOrder}/cancel`,{});await refreshProducts();toast('Pedido cancelado');showOrders()}catch(err){fail(err)}}});
(async()=>{try{await refreshProducts();if(state.token){try{state.user=await api('/auth/me')}catch{state.token='';sessionStorage.removeItem('cupcake_auth')}}setHeader()}catch(err){$('#productGrid').innerHTML='<div class="empty-state">Não foi possível carregar os sabores. Recarregue a página.</div>';fail(err)}})();
