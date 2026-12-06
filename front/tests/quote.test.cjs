const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=require('node:path').resolve(__dirname,'..','public')+'/';
const store=new Map([['tuplusQuote','{"project":"website"}']]), elements=new Map();
const document={documentElement:{lang:'es'},querySelector(selector){if(!elements.has(selector))elements.set(selector,{textContent:'',innerHTML:'',value:'',checked:false});return elements.get(selector)}};
const context=vm.createContext({window:{},document,Intl,Date,setTimeout,clearTimeout,AbortController,console,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}});
for(const name of ['js/config.js','js/countries.js','js/currencies.js','js/i18n-data.js','js/quote-translations.js'])vm.runInContext(name==='js/i18n-data.js'?require('./helpers/i18n-data.cjs')(base+'js'):fs.readFileSync(base+name,'utf8'),context);
vm.runInContext(`window.TUPLUS_I18N={locale:'es',t:x=>x};`,context);
const source=fs.readFileSync(base+'js/cotizador.js','utf8');
vm.runInContext(source.slice(0,source.indexOf('$("#quoteForm").addEventListener')),context);
const run=s=>vm.runInContext(s,context);
let checks=0;
function eq(actual,expected){assert.equal(actual,expected);checks++}
// Tarifario por niveles del PDF (soles, sin IGV): con lo incluido, el total es el precio del nivel.
const reset=()=>run(`Object.assign(state,{tier:'pro',blocks20:0,blocks50:0,contentPro:false,design:'clean',motion:false,support:'30',rushDays:0,hosting:false,tax:false});state.features=new Set();`);
const tariff={landing:[1090,1490,1990],website:[1690,2790,3990],catalog:[2290,2990,3990],ecommerce:[3490,5490,7490]};
const included={landing:[6,9,12],website:[5,8,12],catalog:[5,8,12],ecommerce:[5,8,12]};
for(const [key,prices]of Object.entries(tariff)){
 ['pro','biz','corp'].forEach((tier,i)=>{
  reset();run(`setProject('${key}');setTier('${tier}')`);
  eq(run('state.pages'),included[key][i]);eq(run('grandTotal()'),prices[i]);
  // Bug corregido: por encima de lo incluido cada unidad suma (S/180 por página, S/90 por sección de landing).
  run('state.pages+=2');eq(run('grandTotal()'),prices[i]+(key==='landing'?90:180)*2);
  // Por debajo de lo incluido el nivel no cambia de precio.
  run('state.pages=1');eq(run('grandTotal()'),prices[i]);
 });
}
reset();run(`setProject('webapp')`);eq(run('state.tier'),'pro');eq(run('grandTotal()'),5090);run('state.pages=10');eq(run('grandTotal()'),5090+360);
// Cambiar de nivel arrastra el deslizador solo si el visitante no había pasado de lo incluido.
reset();run(`setProject('website');setTier('biz')`);eq(run('state.pages'),8);
run(`state.pages=15;setTier('corp')`);eq(run('state.pages'),15);
// Ejemplo del PDF: tienda inicial con 40 productos = S/3,490 + S/280 = S/3,770 netos; con IGV S/4,448.60.
reset();run(`setProject('ecommerce');state.blocks20=1`);eq(run('productCount()'),40);eq(run('grandTotal()'),3770);
run('state.tax=true');eq(run('grandTotal()'),Math.round(3770*1.18));
run('state.tax=false;state.blocks20=0;state.blocks50=2');eq(run('productCount()'),120);eq(run('grandTotal()'),3490+1300);
// Productos solo cuentan en catálogo y tienda.
run(`setProject('website');state.blocks50=2`);eq(run('productCount()'),0);eq(run('grandTotal()'),1690);
// Adicionales: blog incluido en Empresarial/Corporativo; la tienda incluye una pasarela y cobra la segunda.
reset();run(`setProject('website');setTier('biz');state.features=new Set(['blog','seo'])`);eq(run('grandTotal()'),2790+650);
run(`setTier('pro')`);eq(run('grandTotal()'),1690+650);
reset();run(`setProject('ecommerce');state.features=new Set(['payments'])`);eq(run('grandTotal()'),3490+450);
run(`setProject('landing');state.features=new Set(['payments','email'])`);eq(run('grandTotal()'),1090+180);
// Los adicionales con rango siguen por confirmar, pero Premium Motion suma su mínimo al estimado.
reset();run(`setProject('website');state.features=new Set(['security','maps']);state.design='clean';state.motion=true`);
eq(run('grandTotal()'),1690+1200);eq(run('pending().min'),600+600);eq(run('pending().max'),1200+600);eq(run('pending().open'),true);
run('renderSummary()');assert.ok(elements.get('#summaryLines').innerHTML.includes('Por confirmar tras diagnóstico'));assert.ok(elements.get('#summaryLines').innerHTML.includes('S/1,200'));assert.ok(elements.get('#summaryLines').innerHTML.includes('puede llegar a S/2,000'));checks++;
// Contenido profesional: S/150 por página, pack de 5 a S/650.
reset();run(`setProject('website');state.contentPro=true`);eq(run('grandTotal()'),1690+650);run('state.pages=7');eq(run('grandTotal()'),1690+360+650+300);
run(`setProject('landing');state.contentPro=true`);eq(run('grandTotal()'),1090+150);
// Entrega prioritaria: se adelanta hasta la mitad del plazo y el recargo sube en proporción, hasta 20 %.
reset();run(`setProject('website');state.design='clean';state.motion=true`);eq(run('implementationCost()'),1690+1200);eq(run('grandTotal()'),2890);eq(run('pending().min'),0);
reset();run(`setProject('website')`);eq(run('rushMaxDays()'),15);eq(run('rushCost()'),0);
run('state.rushDays=5');eq(run('rushCost()'),Math.round(1690*.20*5/15));eq(run('grandTotal()'),1690+113);
run('state.rushDays=15');eq(run('rushCost()'),338);eq(run('grandTotal()'),1690+338);
run('state.rushDays=99');eq(run('rushDays()'),15);run('state.rushDays=-3');eq(run('rushDays()'),0);
reset();run(`setProject('ecommerce');state.blocks20=1;state.features=new Set(['seo']);state.rushDays=22`);eq(run('rushCost()'),Math.round((3490+280+650)*.20));
// Al cambiar a un proyecto de plazo más corto, los días se ajustan a su tope.
run(`setProject('landing')`);eq(run('state.rushDays'),8);
// Plazos de referencia por tipo de proyecto (días hábiles) y con el adelanto máximo.
reset();
for(const [key,text,rush] of [['landing','14–16 días hábiles','7–8 días hábiles'],['website','20–30 días hábiles','10–15 días hábiles'],['catalog','30–45 días hábiles','15–23 días hábiles'],['ecommerce','30–45 días hábiles','15–23 días hábiles'],['webapp','15 días hábiles','8 días hábiles']]){
 run(`setProject('${key}');state.rushDays=0`);eq(run('deliveryDays()'),text);
 run('state.rushDays=rushMaxDays()');eq(run('deliveryDays()'),rush);
}
reset();run(`setProject('ecommerce');state.rushDays=10`);eq(run('deliveryDays()'),'23–35 días hábiles');
// El plazo es fijo: páginas, productos, funciones, diseño y contenido extra no lo alargan.
for(const [key,text] of [['landing','14–16 días hábiles'],['website','20–30 días hábiles'],['catalog','30–45 días hábiles'],['ecommerce','30–45 días hábiles'],['webapp','15 días hábiles']]){
 reset();run(`setProject('${key}');state.pages=18;state.blocks20=3;state.blocks50=2;state.contentPro=true;state.design='clean';state.motion=true;state.features=new Set(['seo','forms','booking','multilingual','blog','automation','geo'])`);
 eq(run('deliveryDays()'),text);
}
// El detalle de los PDF suma exactamente el subtotal, con cualquier combinación.
for(const key of ['landing','website','catalog','ecommerce','webapp']){
 reset();run(`setProject('${key}');state.pages=18;state.blocks20=2;state.blocks50=1;state.contentPro=true;state.design='custom';state.motion=true;state.support='web';state.rushDays=4;state.features=new Set(['seo','booking','security','whatsapp','payments'])`);
 eq(run('quoteLines().reduce((s,l)=>s+l.pen,0)'),run('subtotal()'));
}
// El servidor recalcula el mismo total que ve el cliente, con cualquier adelanto.
const server=require('node:path').resolve(__dirname,'..','..','back','node','src','services','tarifario.js');
const {calcularCotizacion}=require(server);
for(const key of ['landing','website','catalog','ecommerce','webapp']){
 reset();run(`setProject('${key}');state.contentPro=true;state.features=new Set(['seo'])`);
 for(let days=0;days<=run('rushMaxDays()');days++){
  run(`state.rushDays=${days}`);
  eq(calcularCotizacion({proyecto_clave:key,nivel:'pro',paginas:run('state.pages'),contenido_pro:true,funciones:['seo'],diseno_clave:'clean',soporte_clave:'30',prioritaria:days>0,dias_prioridad:days,igv:false}).totalPen,run('grandTotal()'));
 }
}
// En otra moneda, la nota de Premium motion no deja importes en soles y el texto de WhatsApp no sale partido.
reset();run(`setProject('website');state.motion=true;state.currency='EUR';renderSummary()`);
assert.ok(!elements.get('#summaryLines').innerHTML.includes('S/'));assert.ok(!/Premium motion,/.test(run('quoteText()')));checks+=2;
run(`state.currency='PEN'`);
// El primer mes de soporte suma al total; el alojamiento anual va aparte.
reset();run(`setProject('ecommerce');state.support='store';state.hosting=true`);eq(run('grandTotal()'),3790);eq(run('recurring().length'),2);
// El alojamiento solo existe en la tienda: al cambiar de tipo se quita.
run(`setProject('website')`);eq(run('state.hosting'),false);run(`setProject('ecommerce');state.hosting=true`);
run(`Object.assign(state,{design:'custom',tax:true});state.features=new Set(['booking'])`);
eq(run('subtotal()'),3490+850+450+300);eq(run('grandTotal()'),Math.round((3490+850+450+300)*1.18));
run('renderSummary()');assert.ok(elements.get('#summaryLines').innerHTML.includes('IGV 18%'));checks++;
assert.ok(elements.get('#summaryLines').innerHTML.includes('Pagos recurrentes'));checks++;
// Cada carga empieza de cero: lo que dejó una versión anterior se borra y no se vuelve a guardar.
eq(store.has('tuplusQuote'),false);assert.ok(!source.includes('setItem("tuplusQuote"'));checks++;
reset();run(`setProject('landing')`);
for(const code of run('Object.keys(currencyMeta)')){
 run(`state.currency='${code}';`);const text=run('money(1090)');assert.ok(text.includes(code==='PEN'?'S/':code)&&!text.includes('NaN'));checks++;
}
// Los precios están en soles: en PEN se muestran tal cual; en USD se convierten con el tipo de cambio.
run(`state.currency='PEN'`);assert.match(run('money(1090)'),/1,090|1 090|1090/);checks++;
run(`state.currency='USD'`);eq(run('amountIn(3392)'),Math.round(3392/run('fx.rates.PEN.rate')));
for(const [id,value]of Object.entries({nombre:'Prueba',empresa:'Negocio',pais:'PE',email:'prueba@example.com',telefono:'+51 900000000',mensajeCliente:'Texto con & y ñ'}))document.querySelector('#'+id).value=value;
run('state.currency="EUR"');const quote=run('quoteText()');assert.ok(quote.includes('EUR')&&quote.includes('Perú')&&quote.includes('IGV'));checks++;
eq(new URL(run('whatsappUrl()')).searchParams.get('text'),run('quoteText(true)'));
// Con PDF, el mensaje es corto y nombra el archivo; el detalle no se repite como texto.
const wa=new URL(run("whatsappUrl('Cotizacion.pdf')")).searchParams.get('text');
assert.ok(wa.includes('Cotizacion.pdf')&&wa.includes('EUR')&&!wa.includes('Garantía'));checks++;
for(const locale of ['en','pt','fr','de','ru','zh','ja']){
 run(`window.TUPLUS_I18N.t=x=>window.TUPLUS_TRANSLATIONS['${locale}'][x]||x;`);
 run('renderSummary()');assert.ok(!elements.get('#summaryPriceLabel').textContent.includes('INVERSIÓN ESTIMADA'));checks++;
}
