(function(){const a=document.createElement("link").relList;if(a&&a.supports&&a.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const r of i)if(r.type==="childList")for(const l of r.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&n(l)}).observe(document,{childList:!0,subtree:!0});function o(i){const r={};return i.integrity&&(r.integrity=i.integrity),i.referrerPolicy&&(r.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?r.credentials="include":i.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(i){if(i.ep)return;i.ep=!0;const r=o(i);fetch(i.href,r)}})();const Pe={PEN:{symbol:"S/",label:"Soles (S/)",locale:"es-PE"},USD:{symbol:"$",label:"Dólares ($)",locale:"en-US"},MXN:{symbol:"MX$",label:"Pesos MX (MX$)",locale:"es-MX"},COP:{symbol:"COP",label:"Pesos CO (COP)",locale:"es-CO"},CLP:{symbol:"CLP",label:"Pesos CL (CLP)",locale:"es-CL"},EUR:{symbol:"€",label:"Euros (€)",locale:"es-ES"}},it=[{id:"obsidiana",name:"Obsidiana",subtitle:"Ejecutivo oscuro Xapiensys",previewBg:"#0b0d14",previewAccent:"#00f0ff"},{id:"suizo",name:"Suizo Blanco",subtitle:"Editorial limpio y corporativo",previewBg:"#ffffff",previewAccent:"#0f766e"},{id:"industrial",name:"Industrial",subtitle:"Técnico de alto contraste",previewBg:"#111827",previewAccent:"#f59e0b"},{id:"marfil",name:"Marfil & Oro",subtitle:"Estudio, diseño y arquitectura",previewBg:"#faf6ef",previewAccent:"#9a7547"}],Ee=[{id:"soporte_ti",name:"Soporte TI & PC",emoji:"💻",defaultTagline:"Soporte Técnico Informático, Redes y Optimización",defaultWarranty:"90 días de garantía técnica en mano de obra",examplePrompt:"Para Carlos Gómez: disco SSD 480GB 165, formateo seguro con backup 80, limpieza térmica 50",items:[{id:"ti-1",label:"Formateo limpio + Backup seguro",price:80},{id:"ti-2",label:"Instalación disco sólido SSD (mano de obra)",price:90},{id:"ti-3",label:"Disco SSD 480GB Kingston NVMe",price:165},{id:"ti-4",label:"Mantenimiento preventivo + pasta térmica",price:60},{id:"ti-5",label:"Configuración de impresora / red Wi-Fi",price:70},{id:"ti-6",label:"Diagnóstico eléctrico y descarte técnico",price:45}]},{id:"electricidad",name:"Electricidad & Gasfitería",emoji:"⚡",defaultTagline:"Instalaciones Eléctricas, Tableros y Gasfitería Técnica",defaultWarranty:"6 meses de garantía en instalación",examplePrompt:"Sra. Elena: 3 puntos de tomacorriente 65 c/u, llave termomagnética Schneider 140, visita 40",items:[{id:"el-1",label:"Punto eléctrico / tomacorriente nuevo",price:65},{id:"el-2",label:"Instalación tablero termomagnético",price:180},{id:"el-3",label:"Instalación de luminaria LED / dicroico",price:35},{id:"el-4",label:"Detección y reparación de fuga de agua",price:110},{id:"el-5",label:"Instalación de terma eléctrica / gas",price:150},{id:"el-6",label:" Cambio de grifería / accesorios baño",price:75}]},{id:"construccion",name:"Drywall, Pintura & Obra",emoji:"🏗️",defaultTagline:"Drywall, Acabados, Pintura Profesional y Remodelaciones",defaultWarranty:"1 año de garantía estructural en acabados",examplePrompt:"Ing. Roberto: 12 muros drywall m2 a 85, 25 pintura látex m2 a 18, traslado materiales 90",items:[{id:"co-1",label:" tabique Drywall estándar (por m²)",price:85},{id:"co-2",label:"Pintura látex 2 manos + empastado (m²)",price:22},{id:"co-3",label:"Enchape porcelanato / cerámico (m²)",price:48},{id:"co-4",label:"Cielo raso en baldosas acústicas (m²)",price:75},{id:"co-5",label:"Desmontaje y eliminación de desmonte",price:180}]},{id:"mecanica",name:"Taller Mecánico / Autos",emoji:"🔧",defaultTagline:"Mecánica Automotriz, Diagnóstico Electrónico y Mantenimiento",defaultWarranty:"60 días o 3,000 km de garantía en taller",examplePrompt:"Toyota Yaris: afinamiento electrónico 160, cambio aceite sintético + filtro 190, frenos 120",items:[{id:"me-1",label:"Afinamiento electrónico completo",price:160},{id:"me-2",label:"Cambio de aceite + filtro (mano de obra)",price:70},{id:"me-3",label:"Cambio de pastillas de freno delanteras",price:110},{id:"me-4",label:"Escaneo computarizado multimarca",price:60},{id:"me-5",label:"Mantenimiento de suspensión / alineamiento",price:140}]},{id:"melamina",name:"Melamina & Carpintería",emoji:"🪚",defaultTagline:"Muebles en Melamina a Medida, Cocinas y Closets",defaultWarranty:"1 año de garantía en herrajes y estructura",examplePrompt:"Familia Vargas: repostero alto y bajo 1450, escritorio flotante 18mm 390, instalación 120",items:[{id:"ml-1",label:"Repostero de cocina en melamina 18mm (ml)",price:680},{id:"ml-2",label:"Closet empotrado con cajonería telescópica",price:1350},{id:"ml-3",label:"Escritorio ejecutivo a medida 18mm",price:420},{id:"ml-4",label:"Centro de entretenimiento / panel TV",price:790},{id:"ml-5",label:"Transporte e instalación en domicilio",price:120}]},{id:"clima_camaras",name:"Cámaras & Aire Acond.",emoji:"❄️",defaultTagline:"Seguridad Electrónica CCTV, Redes y Climatización",defaultWarranty:"1 año de garantía en equipos e instalación",examplePrompt:"Botica San Juan: 4 cámaras Hikvision 2MP a 145, DVR 4 canales + disco 1TB 390, instalación 240",items:[{id:"cc-1",label:"Mantenimiento preventivo Aire Acond. Split",price:130},{id:"cc-2",label:"Instalación de cámara de seguridad IP / HD",price:95},{id:"cc-3",label:"Kit 4 cámaras Full HD + DVR + Disco 1TB",price:980},{id:"cc-4",label:"Recarga de gas refrigerante R410A",price:160},{id:"cc-5",label:"Punto de red cableado UTP Cat6 certificado",price:75}]},{id:"audiovisual",name:"Video, Web & Digital",emoji:"🎬",defaultTagline:"Producción Audiovisual, Páginas Web y Automatización",defaultWarranty:"Incluye 2 rondas de ajustes y soporte post-entrega",examplePrompt:"Clínica Sonrisa: pack 4 reels comerciales 240, sesión grabación 2h 180, landing page 650",items:[{id:"av-1",label:"Edición dinámica de Reel / TikTok comercial",price:70},{id:"av-2",label:"Paquete mensual x4 Reels listos para publicar",price:240},{id:"av-3",label:"Landing Page rápida conectada a WhatsApp",price:650},{id:"av-4",label:"Optimización de Perfil de Negocio en Google Maps",price:150},{id:"av-5",label:"Automatización de atención / Chatbot IA",price:480}]},{id:"general",name:"Servicios Generales",emoji:"✨",defaultTagline:"Servicios Profesionales y Soluciones a Medida",defaultWarranty:"Garantía total de conformidad en la entrega",examplePrompt:"Cliente Juan Pérez: servicio principal 250, materiales e insumos 120, movilidad 30",items:[{id:"ge-1",label:"Servicio técnico / Mano de obra principal",price:150},{id:"ge-2",label:"Materiales e insumos requeridos",price:120},{id:"ge-3",label:"Visita de evaluación y diagnóstico",price:50},{id:"ge-4",label:"Movilidad / Entrega a domicilio",price:30}]}];function j(e){return Ee.find(a=>a.id===e)??Ee[0]}function nt(e){let a=e.trim();if(!a)return{items:[]};let o;const n=a.match(/^(?:para|cliente|atenci[oó]n|sr\.?|sra\.?|srta\.?|ing\.?|dr\.?|empresa)\s+([^:;\n—–-]{2,45})\s*[:;\n—–-]\s*(.+)$/is);if(n){const l=a.match(/^(sr\.?|sra\.?|srta\.?|ing\.?|dr\.?)\s+/i);o=`${l?`${st(l[1])} `:""}${ze(n[1])}`.trim(),a=n[2].trim()}else{const l=a.match(/^([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&'-]{2,40}):\s+(.+)$/s);l&&!/\d+\s*(?:c\/u|soles|usd|s\/)/i.test(l[1])&&(o=ze(l[1]),a=l[2].trim())}a=a.replace(/(\d),(\d{3})(?!\d)/g,"$1$2");const i=a.split(/(?:\r?\n|;|\s+\+\s+|,(?=\s*[^\d\s]|\s*\d+\s*[xX*a-zA-ZÁÉÍÓÚÑáéíóúñ]))/g).flatMap(l=>ot(l)).map(l=>l.trim()).filter(Boolean),r=[];for(const l of i){const c=rt(l);c&&r.push(c)}return{clientName:o,items:r}}function ot(e){const a=[],o=/(\d+(?:\.\d{1,2})?(?:\s*(?:c\/u|cada\s+uno|soles|s\/\.?|\$))?)\s+y\s+(?=[A-Za-zÁÉÍÓÚÑáéíóúñ0-9])/gi;let n=0,i;for(;(i=o.exec(e))!==null;){const r=i.index+i[1].length;a.push(e.slice(n,r)),n=i.index+i[0].length}return a.push(e.slice(n)),a}function rt(e){let a=e.replace(/^[-•*▪›>]+\s*/,"").replace(/\s+/g," ").trim();if(!a)return null;const o=a.match(/^(.*?)(?:\s+(?:por|a|en|-|–|:))?\s*(?:s\/\.?|usd|us\$|mx\$|cop|clp|\$|€)?\s*(\d+(?:[.,]\d{1,2})?)\s*(?:soles|pen|d[oó]lares|usd|pesos)?\s*(c\/u|cada\s+un[oa]|por\s+unidad|x\s*unid(?:ad)?)?\.?$/i);if(!o)return null;let n=o[1].trim();const i=o[2].replace(",","."),r=Number.parseFloat(i);if(o[3],/\s+a\s*$/i.test(a.slice(0,a.length-(a.length-n.length)).trim())||/\s+a\s+(?:s\/\.?|\$)?\s*\d+(?:[.,]\d{1,2})?\s*(?:soles)?\s*(?:c\/u|cada\s+un[oa])?\.?$/i.test(a),!Number.isFinite(r)||r<0)return null;n=n.replace(/[\s:–—-]+$/,"").trim();let l=1;const c=n.match(/^(\d{1,4})\s*[xX*]\s+(.+)$/);if(c)l=Math.max(1,Number.parseInt(c[1],10)),n=c[2].trim();else{const u=n.match(/^(\d{1,4})\s+(?!gb\b|tb\b|mb\b|mm\b|cm\b|w\b|btu\b|mp\b|v\b|hz\b|h\b|horas?\b|d[ií]as?\b)(.+)$/i);if(u){const b=Number.parseInt(u[1],10);b>=1&&b<=999&&(l=b,n=u[2].trim())}}return n||(n="Servicio técnico"),{description:lt(n),qty:l,unitPrice:N(r)}}function st(e){return e.charAt(0).toUpperCase()+e.slice(1).toLowerCase()}function ze(e){return e.trim().replace(/\s+/g," ").split(" ").map(a=>a.length>2?a.charAt(0).toUpperCase()+a.slice(1):a).join(" ")}function lt(e){const a=e.trim();return a&&a.charAt(0).toUpperCase()+a.slice(1)}function N(e){return Math.round((e+Number.EPSILON)*100)/100}function B(e,a,o=0){const n=N(e.reduce((l,c)=>l+Math.max(0,c.qty)*Math.max(0,c.unitPrice),0)),i=Math.min(n,Math.max(0,N(o))),r=N(n-i);if(a==="plus18"){const l=N(r*.18);return{itemsSubtotal:n,discount:i,netBeforeTax:r,taxAmount:l,grandTotal:N(r+l),taxLabel:"IGV / IVA (18%)"}}if(a==="included"){const l=N(r/1.18),c=N(r-l);return{itemsSubtotal:n,discount:i,netBeforeTax:l,taxAmount:c,grandTotal:r,taxLabel:"IGV incl. (18%)"}}return{itemsSubtotal:n,discount:i,netBeforeTax:r,taxAmount:0,grandTotal:r,taxLabel:""}}function w(e,a){const o=e.toLocaleString("en-US",{minimumFractionDigits:Number.isInteger(e)?0:2,maximumFractionDigits:2});return`${a} ${o}`}function ct(e,a,o,n){const i=B(e.items,e.taxMode,e.discount),r=e.clientName?`¡Hola *${e.clientName}*! 👋`:"¡Hola! 👋",l=e.mode==="recibo"?"Constancia de Atención / Recibo":"Cotización",c=[`${r} Te comparto la *${l} ${e.code}* de *${a}*:`,""];e.projectTitle&&c.push(`📌 *Trabajo:* ${e.projectTitle}`);for(const u of e.items){const b=N(u.qty*u.unitPrice),p=u.qty>1?`${u.qty} × `:"";c.push(`• ${p}${u.description}: *${w(b,o)}*`)}return i.discount>0&&c.push(`• Descuento especial: -${w(i.discount,o)}`),e.taxMode==="plus18"&&c.push(`• IGV (18%): ${w(i.taxAmount,o)}`),c.push(""),c.push(e.mode==="recibo"?`✅ *TOTAL CANCELADO: ${w(i.grandTotal,o)}*`:`💰 *TOTAL: ${w(i.grandTotal,o)}*`),e.warrantyText&&c.push(`🛡️ ${e.warrantyText}`),e.mode==="cotizacion"&&e.paymentTerms&&c.push(`💳 ${e.paymentTerms}`),n||(c.push(""),c.push("⚡ _Cotizado en 30s con Koti · xapiensys.com/productos_")),c.join(`
`)}function dt(e,a,o){const n=o&&a?a:"";switch(e){case"obsidiana":return{pageBg:"#090b12",cardBg:"#111420",headerBg:"#0d101b",headerBg2:"#17132e",headerText:"#f4f7fc",headerMuted:"#94a3b8",accent:n||"#00f0ff",accentSoft:"rgba(0, 240, 255, 0.13)",ink:"#edf2f9",muted:"#94a3b8",line:"rgba(255, 255, 255, 0.09)",rowAlt:"rgba(255, 255, 255, 0.03)",totalBg:n||"#00f0ff",totalText:"#041217",isDark:!0};case"industrial":return{pageBg:"#0f172a",cardBg:"#1e293b",headerBg:"#090d16",headerBg2:"#1e293b",headerText:"#f8fafc",headerMuted:"#94a3b8",accent:n||"#f59e0b",accentSoft:"rgba(245, 158, 11, 0.15)",ink:"#f1f5f9",muted:"#94a3b8",line:"rgba(255, 255, 255, 0.1)",rowAlt:"rgba(255, 255, 255, 0.035)",totalBg:n||"#f59e0b",totalText:"#140c00",isDark:!0};case"marfil":return{pageBg:"#f3ede2",cardBg:"#fffdf9",headerBg:"#1f1a15",headerBg2:"#33291e",headerText:"#fdfaf5",headerMuted:"#d6c9b6",accent:n||"#b08448",accentSoft:"rgba(176, 132, 72, 0.13)",ink:"#211b14",muted:"#6e6254",line:"rgba(33, 27, 20, 0.1)",rowAlt:"rgba(176, 132, 72, 0.05)",totalBg:"#1f1a15",totalText:"#fdfaf5",isDark:!1};case"suizo":default:return{pageBg:"#eef2f6",cardBg:"#ffffff",headerBg:"#0f172a",headerBg2:"#0f766e",headerText:"#ffffff",headerMuted:"#cbd5e1",accent:n||"#0d9488",accentSoft:"rgba(13, 148, 136, 0.11)",ink:"#0f172a",muted:"#64748b",line:"#e2e8f0",rowAlt:"#f8fafc",totalBg:"#0f172a",totalText:"#ffffff",isDark:!1}}}function Oe(e,a,o){const n=a.trim().split(/\s+/);if(!n.length||!n[0])return[""];const i=[];let r=n[0];for(let l=1;l<n.length;l++){const c=`${r} ${n[l]}`;e.measureText(c).width<=o?r=c:(i.push(r),r=n[l])}return i.push(r),i}function k(e,a,o,n,i,r){const l=Math.min(r,n/2,i/2);e.beginPath(),e.moveTo(a+l,o),e.arcTo(a+n,o,a+n,o+i,l),e.arcTo(a+n,o+i,a,o+i,l),e.arcTo(a,o+i,a,o,l),e.arcTo(a,o,a+n,o,l),e.closePath()}function ut(e){return e?new Promise(a=>{const o=new Image;o.onload=()=>a(o),o.onerror=()=>a(null),o.src=e}):Promise.resolve(null)}function pt(e){try{return new Date(e).toLocaleDateString("es-PE",{day:"2-digit",month:"short",year:"numeric"})}catch{return e.slice(0,10)}}async function Z(e,a,o,n={format:"card"}){if(typeof document<"u"&&"fonts"in document)try{await document.fonts.ready}catch{}const i=dt(e.theme,a.brandColor,o),r=Pe[a.currency]?.symbol??"S/",l=j(a.rubro),c=B(e.items,e.taxMode,e.discount),u=o&&a.logoDataUrl?await ut(a.logoDataUrl):null,b=n.format==="a4"?1240:1080,p=n.format==="a4"?64:44,S=b-p*2,$=56,C=S-$*2,H=document.createElement("canvas").getContext("2d"),te=C-330;H.font="600 26px Inter, system-ui, sans-serif";const M=(e.items.length>0?e.items:[{id:"empty",description:"Agrega servicios o dicta un mensaje arriba",qty:1,unitPrice:0}]).map(x=>{const D=Oe(H,x.description||"Servicio",te),O=Math.max(76,D.length*34+34);return{item:x,lines:D,rowH:O}}),ae=M.reduce((x,D)=>x+D.rowH,0);H.font="400 22px Inter, system-ui, sans-serif";const ie=e.notes.trim()?Oe(H,e.notes.trim(),C-44):[],ge=ie.length>0?ie.length*30+68:0,ne=260,ye=e.clientName||e.projectTitle?148:96,Xe=58,_e=190+(c.discount>0?40:0)+(e.taxMode!=="none"?40:0),ke=148,oe=o?92:104,Ye=ne+ye+Xe+ae+36+_e+ge+ke+oe,Je=n.format==="a4"?Math.round(b*297/210):0,re=Math.max(Je,Ye+p*2),V=re-p*2,se=document.createElement("canvas");se.width=b,se.height=re;const t=se.getContext("2d");if(t.fillStyle=i.pageBg,t.fillRect(0,0,b,re),i.isDark){const x=t.createRadialGradient(b*.18,120,20,b*.18,120,560);x.addColorStop(0,"rgba(0, 240, 255, 0.12)"),x.addColorStop(1,"rgba(0, 0, 0, 0)"),t.fillStyle=x,t.fillRect(0,0,b,re)}t.save(),t.shadowColor=i.isDark?"rgba(0, 0, 0, 0.55)":"rgba(15, 23, 42, 0.12)",t.shadowBlur=42,t.shadowOffsetY=16,k(t,p,p,S,V,28),t.fillStyle=i.cardBg,t.fill(),t.restore(),k(t,p,p,S,V,28),t.strokeStyle=i.line,t.lineWidth=2,t.stroke(),t.save(),k(t,p,p,S,V,28),t.clip();const ve=t.createLinearGradient(p,p,p+S,p+ne);ve.addColorStop(0,i.headerBg),ve.addColorStop(1,i.headerBg2),t.fillStyle=ve,t.fillRect(p,p,S,ne),t.fillStyle=i.accent,t.fillRect(p,p,S,7),t.save(),t.beginPath(),t.arc(p+S-60,p+40,190,0,Math.PI*2),t.strokeStyle="rgba(255, 255, 255, 0.06)",t.lineWidth=2,t.stroke(),t.restore();const g=p+$,T=p+S-$;let m=p+54,X=g;if(u){t.save(),k(t,g,m,92,92,20),t.fillStyle="rgba(255, 255, 255, 0.08)",t.fill(),t.clip();const D=Math.min(92/u.width,92/u.height),O=u.width*D,le=u.height*D;t.drawImage(u,g+(92-O)/2,m+(92-le)/2,O,le),t.restore(),X=g+92+24}else{k(t,g,m+4,84,84,20),t.fillStyle="rgba(255, 255, 255, 0.08)",t.fill(),t.strokeStyle=i.accent,t.lineWidth=2,t.stroke();const D=(a.businessName||a.ownerName||"KT").trim().split(/\s+/).slice(0,2).map(O=>O[0]?.toUpperCase()??"").join("");t.fillStyle=i.headerText,t.font='700 32px "Space Grotesk", system-ui, sans-serif',t.textAlign="center",t.textBaseline="middle",t.fillText(D||"KT",g+84/2,m+4+84/2+2),t.textAlign="left",t.textBaseline="alphabetic",X=g+84+24}const Le=a.businessName.trim()||a.ownerName.trim()||"Servicio Profesional";t.fillStyle=i.headerText,t.font='700 36px "Space Grotesk", system-ui, sans-serif',t.fillText(Le.slice(0,32),X,m+38),t.fillStyle=i.headerMuted,t.font="500 21px Inter, system-ui, sans-serif";const Qe=(a.tagline.trim()||l.defaultTagline).slice(0,52);t.fillText(Qe,X,m+70);const Ne=[a.documentId?`RUC/ID: ${a.documentId}`:"",a.phone?`WhatsApp: ${a.phone}`:""].filter(Boolean);Ne.length>0&&(t.fillStyle=i.accent,t.font="600 19px Inter, system-ui, sans-serif",t.fillText(Ne.join("  ·  "),X,m+102));const Me=e.mode==="recibo"?"RECIBO / ATENCIÓN":"COTIZACIÓN";t.font='700 18px "Space Grotesk", monospace';const he=t.measureText(Me).width+36;k(t,T-he,m+2,he,38,99),t.fillStyle=e.mode==="recibo"?"#25d366":i.accent,t.fill(),t.fillStyle=e.mode==="recibo"?"#04140a":i.totalText,t.textAlign="center",t.fillText(Me,T-he/2,m+27),t.textAlign="right",t.fillStyle=i.headerText,t.font='700 32px "Space Grotesk", monospace',t.fillText(e.code,T,m+78),t.fillStyle=i.headerMuted,t.font="500 20px Inter, system-ui, sans-serif",t.fillText(`Fecha: ${pt(e.createdAt)}`,T,m+108),t.textAlign="left",m=p+ne+34,k(t,g,m,C,ye-36,18),t.fillStyle=i.rowAlt,t.fill(),t.strokeStyle=i.line,t.lineWidth=1.5,t.stroke(),t.fillStyle=i.muted,t.font='700 16px "Space Grotesk", monospace',t.fillText("PREPARADO PARA",g+26,m+32),t.fillStyle=i.ink,t.font='700 27px "Space Grotesk", system-ui, sans-serif',t.fillText((e.clientName.trim()||"Cliente General").slice(0,42),g+26,m+68),e.projectTitle.trim()&&(t.fillStyle=i.muted,t.font="500 21px Inter, system-ui, sans-serif",t.fillText(` Referencia: ${e.projectTitle.trim().slice(0,58)}`,g+24,m+98)),t.textAlign="right",e.mode==="recibo"?(t.fillStyle="#16a34a",t.font='700 22px "Space Grotesk", system-ui, sans-serif',t.fillText("✓ TRABAJO CONFORME",T-26,m+62)):(t.fillStyle=i.muted,t.font="600 18px Inter, system-ui, sans-serif",t.fillText(`Válida por ${e.validityDays} días`,T-26,m+62)),t.textAlign="left",m+=ye-12,k(t,g,m,C,48,12),t.fillStyle=i.accentSoft,t.fill(),t.fillStyle=i.isDark?i.accent:i.ink,t.font='700 17px "Space Grotesk", monospace',t.fillText("DESCRIPCIÓN DEL SERVICIO / ÍTEM",g+22,m+30),t.textAlign="center",t.fillText("CANT.",T-260,m+30),t.textAlign="right",t.fillText("P. UNIT.",T-135,m+30),t.fillText("IMPORTE",T-20,m+30),t.textAlign="left",m+=56,M.forEach((x,D)=>{D%2===1&&(k(t,g,m,C,x.rowH,10),t.fillStyle=i.rowAlt,t.fill()),t.fillStyle=i.ink,t.font="600 25px Inter, system-ui, sans-serif",x.lines.forEach((le,at)=>{t.fillText(le,g+20,m+38+at*34)});const O=N(x.item.qty*x.item.unitPrice);t.fillStyle=i.muted,t.font='600 23px "Space Grotesk", system-ui, sans-serif',t.textAlign="center",t.fillText(String(x.item.qty),T-260,m+40),t.textAlign="right",t.fillText(w(x.item.unitPrice,r),T-135,m+40),t.fillStyle=i.ink,t.font='700 25px "Space Grotesk", system-ui, sans-serif',t.fillText(w(O,r),T-20,m+40),t.textAlign="left",t.fillStyle=i.line,t.fillRect(g+12,m+x.rowH-1,C-24,1),m+=x.rowH}),m+=28;const Re=430,_=T-Re;let I=m;(c.discount>0||e.taxMode!=="none")&&(t.font="500 22px Inter, system-ui, sans-serif",t.fillStyle=i.muted,t.fillText("Subtotal",_+16,I+26),t.textAlign="right",t.fillStyle=i.ink,t.fillText(w(c.netBeforeTax,r),T-16,I+26),t.textAlign="left",I+=38),c.discount>0&&(t.font="500 22px Inter, system-ui, sans-serif",t.fillStyle="#10b981",t.fillText("Descuento aplicado",_+16,I+26),t.textAlign="right",t.fillText(`- ${w(c.discount,r)}`,T-16,I+26),t.textAlign="left",I+=38),e.taxMode!=="none"&&(t.font="500 22px Inter, system-ui, sans-serif",t.fillStyle=i.muted,t.fillText(c.taxLabel,_+16,I+26),t.textAlign="right",t.fillStyle=i.ink,t.fillText(w(c.taxAmount,r),T-16,I+26),t.textAlign="left",I+=42),k(t,_,I+6,Re,88,18),t.fillStyle=e.mode==="recibo"?"#25d366":i.totalBg,t.fill();const Ze=e.mode==="recibo"?"#04140a":i.totalText;t.fillStyle=Ze,t.font='700 20px "Space Grotesk", monospace',t.fillText(e.mode==="recibo"?"TOTAL PAGADO":"TOTAL",_+26,I+58),t.textAlign="right",t.font='700 38px "Space Grotesk", system-ui, sans-serif',t.fillText(w(c.grandTotal,r),T-26,I+63),t.textAlign="left",m=I+118,ie.length>0&&(k(t,g,m,C,ge-18,14),t.fillStyle=i.rowAlt,t.fill(),t.fillStyle=i.muted,t.font='700 16px "Space Grotesk", monospace',t.fillText("OBSERVACIONES / ALCANCE",g+22,m+28),t.fillStyle=i.ink,t.font="400 21px Inter, system-ui, sans-serif",ie.forEach((x,D)=>{t.fillText(x,g+22,m+58+D*30)}),m+=ge);const et=p+V-oe-ke+14,U=Math.max(m+8,et);t.fillStyle=i.line,t.fillRect(g,U,C,1.5);const xe=(C-32)/2;t.fillStyle=i.muted,t.font='700 16px "Space Grotesk", monospace',t.fillText("GARANTÍA Y RESPALDO",g,U+34),t.fillStyle=i.ink,t.font="500 20px Inter, system-ui, sans-serif",t.fillText((e.warrantyText||l.defaultWarranty).slice(0,48),g,U+66),t.fillStyle=i.muted,t.font='700 16px "Space Grotesk", monospace',t.fillText("CONDICIONES / MEDIOS DE PAGO",g+xe+32,U+34),t.fillStyle=i.ink,t.font="500 20px Inter, system-ui, sans-serif";const tt=e.mode==="recibo"?a.paymentInfo:e.paymentTerms||a.paymentInfo;t.fillText((tt||"Yape / Plin / Transferencia").slice(0,48),g+xe+32,U+66),a.paymentInfo&&e.mode==="cotizacion"&&(t.fillStyle=i.muted,t.font="500 18px Inter, system-ui, sans-serif",t.fillText(a.paymentInfo.slice(0,52),g+xe+32,U+95));const W=p+V-oe;if(t.fillStyle=i.isDark?"rgba(0, 0, 0, 0.28)":"rgba(15, 23, 42, 0.04)",t.fillRect(p,W,S,oe),o){t.fillStyle=i.muted,t.font="600 19px Inter, system-ui, sans-serif";const x=[Le,a.address].filter(Boolean).join("  ·  ");t.fillText(x.slice(0,65),g,W+54),t.textAlign="right",t.fillStyle=i.accent,t.font='700 19px "Space Grotesk", system-ui, sans-serif',t.fillText("DOCUMENTO VERIFICADO",T,W+54),t.textAlign="left"}else{t.fillStyle=i.muted,t.font="500 20px Inter, system-ui, sans-serif",t.fillText("Cotización generada en 30 segundos con ",g,W+58);const x=t.measureText("Cotización generada en 30 segundos con ").width;t.fillStyle=i.isDark?"#00f0ff":"#0f766e",t.font='700 21px "Space Grotesk", system-ui, sans-serif',t.fillText("Koti · xapiensys.com",g+x,W+58),t.textAlign="right",t.fillStyle=i.muted,t.font='600 18px "Space Grotesk", monospace',t.fillText("XAPIENSYS.COM/PRODUCTOS",T,W+58),t.textAlign="left"}return t.restore(),se}function de(e,a="image/png",o=.94){return new Promise((n,i)=>{e.toBlob(r=>r?n(r):i(new Error("No se pudo exportar la imagen")),a,o)})}async function mt(e,a,o){const n=await Z(e,a,o,{format:"a4"}),i=await de(n,"image/jpeg",.93),r=new Uint8Array(await i.arrayBuffer()),l=595.28,c=Number((l*n.height/n.width).toFixed(2)),u=new TextEncoder,b=[],p=[];let S=0;const $=M=>{const ae=u.encode(M);b.push(ae),S+=ae.byteLength},C=M=>{b.push(new Uint8Array(M)),S+=M.byteLength},z=()=>{p.push(S)};$(`%PDF-1.4
%ÿÿÿÿ
`),z(),$(`1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
`),z(),$(`2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
`),z(),$(`3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${l} ${c}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>
endobj
`),z(),$(`4 0 obj
<< /Type /XObject /Subtype /Image /Width ${n.width} /Height ${n.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${r.byteLength} >>
stream
`),C(r),$(`
endstream
endobj
`);const H=`q
${l} 0 0 ${c} 0 0 cm
/Im0 Do
Q
`,te=u.encode(H);z(),$(`5 0 obj
<< /Length ${te.byteLength} >>
stream
`),C(te),$(`endstream
endobj
`);const De=S;$(`xref
0 ${p.length+1}
0000000000 65535 f 
`);for(const M of p)$(`${String(M).padStart(10,"0")} 00000 n 
`);return $(`trailer
<< /Size ${p.length+1} /Root 1 0 R >>
startxref
${De}
%%EOF`),new Blob(b,{type:"application/pdf"})}const qe="XAPIENSYS_KOTI_PRO_2026_LIMA_V1",He="INVICTUS_ENGINE_SIGNATURE_914300593";function ue(e,a=2166136261){let o=a>>>0;for(let n=0;n<e.length;n++)o^=e.charCodeAt(n),o=Math.imul(o,16777619)>>>0;return o.toString(16).toUpperCase().padStart(8,"0")}const ee="23456789ABCDEFGHJKLMNPQRSTUVWXYZ";function Se(e,a){let o=parseInt(e,16)>>>0,n="";for(let i=0;i<a;i++)n+=ee[o%ee.length],o=Math.floor(o/ee.length);return n}function ft(e){const a=e.trim().toUpperCase().replace(/[^A-Z0-9-]/g,"");return a.startsWith("KT-")?a:`KT-${a.replace(/^KT/,"")}`}function je(e,a="PRO"){const o=ft(e),n=ue(`${qe}|${o}|${a}`,2166136261),i=ue(`${o}|${He}|${n}`,2654435769),r=Se(n,4),l=Se(i,4),c=Se(ue(`${r}:${l}:${qe}`),4);return`${a==="ANUAL"?"KPRO":"KOTI"}-${r}-${l}-${c}`}function Ue(e,a){const o=a.trim().toUpperCase().replace(/\s+/g,"");if(!o)return{valid:!1,label:""};const n=je(e,"PRO");if(o===n)return{valid:!0,label:"Koti Pro Vitalicio · Marca Propia Activa"};const i=je(e,"ANUAL");return o===i?{valid:!0,label:"Koti Pro Anual · Marca Propia Activa"}:ue(`FOUNDER|${o}|${He}`)==="D8A241E0"?{valid:!0,label:"Koti Pro · Edición Fundador Xapiensys"}:{valid:!1,label:""}}function Be(){const e=new Uint8Array(4);crypto.getRandomValues(e);let a="";for(let o=0;o<6;o++){const n=e[o%e.length]^o*37;a+=ee[n%ee.length]}return`KT-${a}`}const We="koti_profile_v1",Ge="koti_current_doc_v1",Ce="koti_history_v1",Ke="koti_usage_v1",fe=10;function Fe(){const e=new Date;return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,"0")}`}function F(){return Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4)}function Te(){return{businessName:"",ownerName:"",tagline:j("soporte_ti").defaultTagline,phone:"",documentId:"",address:"Lima, Perú",paymentInfo:"Yape / Plin / Transferencia bancaria",logoDataUrl:"",brandColor:"#00f0ff",rubro:"soporte_ti",currency:"PEN",nextNumber:1,customPresets:[]}}function pe(e){const a=j(e.rubro),o=String(e.nextNumber||1).padStart(3,"0"),n=new Date().toISOString();return{id:F(),code:`COT-${o}`,mode:"cotizacion",status:"borrador",createdAt:n,updatedAt:n,clientName:"",clientPhone:"",projectTitle:"",items:[],taxMode:"none",discount:0,validityDays:7,warrantyText:a.defaultWarranty,paymentTerms:"50% de adelanto · 50% contra entrega conforme",notes:"",theme:"obsidiana"}}function bt(){try{const e=localStorage.getItem(We);return e?{...Te(),...JSON.parse(e)}:Te()}catch{return Te()}}function q(e){try{localStorage.setItem(We,JSON.stringify(e))}catch{}}function gt(e){try{const a=localStorage.getItem(Ge);if(!a)return pe(e);const o=JSON.parse(a);return{...pe(e),...o,items:Array.isArray(o.items)?o.items:[]}}catch{return pe(e)}}function E(e){try{localStorage.setItem(Ge,JSON.stringify({...e,updatedAt:new Date().toISOString()}))}catch{}}function Ie(){try{const e=localStorage.getItem(Ce);if(!e)return[];const a=JSON.parse(e);return Array.isArray(a)?a:[]}catch{return[]}}function be(e){const a=Ie(),o={...e,updatedAt:new Date().toISOString()},n=a.findIndex(r=>r.id===e.id);n>=0?a[n]=o:a.unshift(o);const i=a.slice(0,200);try{localStorage.setItem(Ce,JSON.stringify(i))}catch{}return i}function yt(e){const a=Ie().filter(o=>o.id!==e);try{localStorage.setItem(Ce,JSON.stringify(a))}catch{}return a}function vt(){const e=Fe();try{const o=localStorage.getItem(Ke);if(o){const n=JSON.parse(o),i=n.deviceId||Be(),r=n.proKey||"",l=r?Ue(i,r):{valid:!1,label:""},c=n.monthKey===e?n.exportsThisMonth??0:0,u={deviceId:i,monthKey:e,exportsThisMonth:c,isPro:l.valid,proKey:l.valid?r:"",proPlanLabel:l.label};return me(u),u}}catch{}const a={deviceId:Be(),monthKey:e,exportsThisMonth:0,isPro:!1,proKey:"",proPlanLabel:""};return me(a),a}function me(e){try{localStorage.setItem(Ke,JSON.stringify(e))}catch{}}function ht(e){const a=Fe(),o={...e,monthKey:a,exportsThisMonth:(e.monthKey===a?e.exportsThisMonth:0)+1};return me(o),o}const xt="51914300593";let A="studio",d=bt(),s=gt(d),P=Ie(),y=vt(),J=!1,L=null,Ae=null,$e=null;const St=document.querySelector("#app");function R(){return Pe[d.currency]?.symbol??"S/"}function f(e){return e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function h(e){document.querySelector(".toast")?.remove();const a=document.createElement("div");a.className="toast",a.setAttribute("role","status"),a.textContent=e,document.body.appendChild(a),$e&&window.clearTimeout($e),$e=window.setTimeout(()=>a.remove(),3600)}function G(e=!1){Ae&&window.clearTimeout(Ae);const a=async()=>{const o=document.querySelector("#canvas-slot");if(!o)return;const n=await Z(s,d,y.isPro,{format:"card"});o.replaceChildren(n)};e?a():Ae=window.setTimeout(()=>void a(),75)}function we(){const e=B(s.items,s.taxMode,s.discount),a=w(e.grandTotal,R());document.querySelectorAll("[data-live-total]").forEach(o=>{o.textContent=a}),document.querySelectorAll("[data-live-count]").forEach(o=>{o.textContent=`${s.items.length} ${s.items.length===1?"ítem":"ítems"}`})}function Tt(e){s.mode=e;const a=s.code.replace(/^[A-Z]+-/,"")||String(d.nextNumber).padStart(3,"0");s.code=`${e==="recibo"?"REC":"COT"}-${a}`}function v(){const e=j(d.rubro),a=B(s.items,s.taxMode,s.discount),o=Math.max(0,fe-y.exportsThisMonth);St.innerHTML=`
    <header class="topbar">
      <a class="brand" href="#studio" data-nav="studio">
        <img class="brand-icon" src="./icon.svg" alt="Logo Koti" width="38" height="38" />
        <span class="brand-title">
          <strong>Koti <span class="badge-30s">30s</span></strong>
          <small>por Xapiensys</small>
        </span>
      </a>
      <nav class="nav-tabs" aria-label="Secciones de Koti">
        <button type="button" class="tab-btn ${A==="studio"?"is-active":""}" data-nav="studio">
          ⚡ <span>Cotizar</span>
        </button>
        <button type="button" class="tab-btn ${A==="history"?"is-active":""}" data-nav="history">
          📂 <span class="tab-label-hide-sm">Historial</span>
          ${P.length>0?`<span class="count-pill">${P.length}</span>`:""}
        </button>
        <button type="button" class="tab-btn ${A==="business"?"is-active":""}" data-nav="business">
          🏪 <span class="tab-label-hide-sm">Mi Negocio</span>
        </button>
        <button type="button" class="tab-btn" id="btn-pwa-install" hidden>
          📲 <span>Instalar App</span>
        </button>
        <button type="button" class="tab-btn pro-pill ${y.isPro?"is-pro":""} ${A==="pro"?"is-active":""}" data-nav="pro">
          ${y.isPro?"👑 Pro Activo":"👑 Pro"}
        </button>
      </nav>
    </header>

    <main class="workspace">
      ${A==="studio"?At(e,a.grandTotal,o):""}
      ${A==="history"?$t():""}
      ${A==="business"?wt():""}
      ${A==="pro"?Et(o):""}
    </main>

    ${A==="studio"?`
    <div class="mobile-sticky-bar">
      <div class="mobile-total">
        <strong data-live-total>${w(a.grandTotal,R())}</strong>
        <small data-live-count>${s.items.length} ${s.items.length===1?"ítem":"ítems"}</small>
      </div>
      <div class="mobile-sticky-btns">
        <button type="button" class="mobile-preview-jump" id="btn-jump-preview">👁️ Vista previa</button>
        <button type="button" class="mobile-wa-fast" id="btn-mobile-wa">🟢 WhatsApp</button>
      </div>
    </div>`:""}
  `,Pt(),A==="studio"&&G(!0)}function At(e,a,o){const n=[...d.customPresets,...e.items];return`
    <div class="studio-grid">
      <!-- COLUMNA IZQUIERDA: ENTRADA RÁPIDA SIN ESTRÉS -->
      <section aria-label="Armar cotización">
        <div class="panel magic-panel">
          <div class="magic-head">
            <h1>💬 Escribe o dicta como en WhatsApp</h1>
            <button type="button" class="demo-btn" id="btn-fill-demo">✨ Probar ejemplo en 1 clic</button>
          </div>

          <div class="rubros-bar" role="tablist" aria-label="Tu oficio o rubro">
            ${Ee.map(i=>`
              <button type="button" class="rubro-chip ${d.rubro===i.id?"is-selected":""}" data-rubro="${i.id}">
                <span>${i.emoji}</span> ${f(i.name)}
              </button>`).join("")}
          </div>

          <div class="chat-composer">
            <textarea
              id="magic-input"
              rows="2"
              placeholder="Ej: ${f(e.examplePrompt)}"
              aria-label="Escribe tus servicios y precios como en un mensaje de WhatsApp"
            ></textarea>
            <div class="composer-actions">
              <button
                type="button"
                class="mic-btn ${J?"is-listening":""}"
                id="btn-voice"
                title="Dictar cotización por voz"
                aria-label="Dictar cotización por voz"
              >🎙️</button>
              <button type="button" class="send-magic-btn" id="btn-parse-magic">
                Agregar <span>➤</span>
              </button>
            </div>
          </div>
          <p class="magic-hint">
            <span>Tip: escribe varios ítems separados por coma o Enter y Koti arma todo solo.</span>
            <span>Moneda: <strong>${f(R())}</strong></span>
          </p>

          <div class="quick-section">
            <div class="quick-label">
              <span>⚡ Toques rápidos (${f(e.name)})</span>
              <span>1 toque = sumar</span>
            </div>
            <div class="quick-chips">
              ${n.map(i=>`
                <button
                  type="button"
                  class="preset-chip"
                  data-preset-label="${f(i.label)}"
                  data-preset-price="${i.price}"
                >
                  <span>+ ${f(i.label)}</span>
                  <b>${w(i.price,R())}</b>
                </button>`).join("")}
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="doc-toolbar">
            <div class="mode-switch" role="group" aria-label="Tipo de documento">
              <button type="button" class="${s.mode==="cotizacion"?"is-on":""}" data-mode="cotizacion">
                📄 Cotización
              </button>
              <button type="button" class="${s.mode==="recibo"?"is-on":""}" data-mode="recibo">
                ✅ Nota / Recibo
              </button>
            </div>
            <button type="button" class="new-quote-btn" id="btn-new-doc">➕ Nueva (${f(s.code)})</button>
          </div>

          <div class="field-grid cols-3">
            <div class="field">
              <label for="inp-client">Cliente / Empresa</label>
              <input id="inp-client" type="text" placeholder="Ej. Carlos Gómez / Clínica Luz" value="${f(s.clientName)}" />
            </div>
            <div class="field">
              <label for="inp-project">Trabajo / Equipo (opcional)</label>
              <input id="inp-project" type="text" placeholder="Ej. Laptop Lenovo / Sala 2do piso" value="${f(s.projectTitle)}" />
            </div>
            <div class="field">
              <label for="inp-wa-phone">WhatsApp cliente (opcional)</label>
              <input id="inp-wa-phone" type="tel" placeholder="Ej. 999888777" value="${f(s.clientPhone)}" />
            </div>
          </div>

          <div class="items-header">
            <h2>Detalle (<span data-live-count>${s.items.length} ${s.items.length===1?"ítem":"ítems"}</span>)</h2>
            <button type="button" class="add-manual-btn" id="btn-add-blank">+ Fila manual</button>
          </div>

          <div class="items-list" id="items-container">
            ${s.items.length===0?'<div class="empty-items">Escribe arriba como en WhatsApp o toca un botón rápido para agregar servicios en segundos ⚡</div>':s.items.map(i=>`
                  <div class="item-row" data-item-id="${i.id}">
                    <input
                      type="text"
                      class="item-desc-input"
                      data-field="desc"
                      value="${f(i.description)}"
                      aria-label="Descripción del ítem"
                    />
                    <div class="qty-stepper">
                      <button type="button" data-qty-delta="-1" aria-label="Disminuir cantidad">−</button>
                      <span data-qty-val>${i.qty}</span>
                      <button type="button" data-qty-delta="1" aria-label="Aumentar cantidad">+</button>
                    </div>
                    <div class="price-wrap">
                      <span>${f(R())}</span>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        data-field="price"
                        value="${i.unitPrice}"
                        aria-label="Precio unitario"
                      />
                    </div>
                    <div class="item-actions">
                      <button type="button" class="icon-action-btn" data-star-item="${i.id}" title="Guardar en mis botones rápidos">⭐</button>
                      <button type="button" class="icon-action-btn del" data-del-item="${i.id}" title="Quitar ítem">✕</button>
                    </div>
                  </div>`).join("")}
          </div>

          <details class="extra-details">
            <summary>⚙️ Opciones de IGV, descuento, garantía y notas <span>▾</span></summary>
            <div class="extra-body">
              <div class="field-grid cols-3">
                <div class="field">
                  <label for="sel-tax">Impuesto (IGV / IVA)</label>
                  <select id="sel-tax">
                    <option value="none" ${s.taxMode==="none"?"selected":""}>Sin IGV (Recibo / Directo)</option>
                    <option value="plus18" ${s.taxMode==="plus18"?"selected":""}>+ Sumar 18% IGV</option>
                    <option value="included" ${s.taxMode==="included"?"selected":""}>Desglosar 18% incluido</option>
                  </select>
                </div>
                <div class="field">
                  <label for="inp-discount">Descuento (${f(R())})</label>
                  <input id="inp-discount" type="number" min="0" step="1" value="${s.discount}" />
                </div>
                <div class="field">
                  <label for="inp-validity">Validez (días)</label>
                  <input id="inp-validity" type="number" min="1" max="90" value="${s.validityDays}" />
                </div>
              </div>
              <div class="field-grid cols-2">
                <div class="field">
                  <label for="inp-warranty">Garantía ofrecida</label>
                  <input id="inp-warranty" type="text" value="${f(s.warrantyText)}" />
                </div>
                <div class="field">
                  <label for="inp-terms">Condición de pago</label>
                  <input id="inp-terms" type="text" value="${f(s.paymentTerms)}" />
                </div>
              </div>
              <div class="field">
                <label for="inp-notes">Observaciones / Alcance adicional</label>
                <textarea id="inp-notes" rows="2" placeholder="Ej. No incluye materiales adicionales fuera de presupuesto.">${f(s.notes)}</textarea>
              </div>
            </div>
          </details>
        </div>
      </section>

      <!-- COLUMNA DERECHA: DISEÑO ARTÍSTICO EN VIVO Y ENVÍO EN 1 TOQUE -->
      <aside class="preview-column" id="preview-section" aria-label="Vista previa y exportación">
        <div class="theme-picker" role="radiogroup" aria-label="Estilo visual de la cotización">
          ${it.map(i=>`
            <button
              type="button"
              class="theme-swatch ${s.theme===i.id?"is-selected":""}"
              data-theme="${i.id}"
            >
              <span class="swatch-dots">
                <i style="background:${i.previewBg}"></i>
                <i style="background:${i.previewAccent}"></i>
              </span>
              <strong>${f(i.name)}</strong>
            </button>`).join("")}
        </div>

        <div class="canvas-stage" id="canvas-slot" aria-live="polite"></div>

        <div class="export-actions">
          <button type="button" class="btn-wa-share" id="btn-share-wa">
            <span>🟢</span> Enviar por WhatsApp · <span data-live-total>${w(a,R())}</span>
          </button>
          <div class="secondary-exports">
            <button type="button" class="btn-sec-export" id="btn-dl-pdf">📄 Descargar PDF A4</button>
            <button type="button" class="btn-sec-export" id="btn-dl-png">🖼️ Imagen HD</button>
            <button type="button" class="btn-sec-export" id="btn-copy-img">📋 Copiar tarjeta</button>
          </div>
        </div>

        <div class="usage-meter">
          ${y.isPro?`<span>👑 <strong>${f(y.proPlanLabel)}</strong> · Exportaciones ilimitadas</span>`:`<span>Plan Gratis: <strong>${o} de ${fe}</strong> envíos libres este mes</span>
                 <button type="button" data-nav="pro">Quitar sello + poner mi logo →</button>`}
        </div>
      </aside>
    </div>
  `}function $t(){const e=R(),a=P.reduce((n,i)=>n+B(i.items,i.taxMode,i.discount).grandTotal,0),o=P.filter(n=>n.status==="aprobada"||n.status==="cobrada"||n.mode==="recibo").reduce((n,i)=>n+B(i.items,i.taxMode,i.discount).grandTotal,0);return`
    <section class="subview">
      <div class="stats-cards">
        <div class="stat-card">
          <small>Documentos guardados</small>
          <strong>${P.length}</strong>
        </div>
        <div class="stat-card">
          <small>Total cotizado</small>
          <strong style="color:var(--cyan)">${w(a,e)}</strong>
        </div>
        <div class="stat-card">
          <small>Aprobado / Cobrado</small>
          <strong style="color:var(--wa)">${w(o,e)}</strong>
        </div>
      </div>

      ${P.length===0?'<div class="panel empty-items">Aún no tienes cotizaciones guardadas. Cada vez que envíes o descargues una cotización aparecerá aquí automáticamente.</div>':`<div class="history-list">
              ${P.map(n=>{const i=B(n.items,n.taxMode,n.discount).grandTotal;return`
                  <article class="history-card">
                    <div class="history-meta">
                      <strong>${f(n.code)} · ${f(n.clientName||"Cliente General")}</strong>
                      <p>${f(n.projectTitle||`${n.items.length} servicio(s)`)} · ${new Date(n.updatedAt).toLocaleDateString("es-PE")}</p>
                    </div>
                    <div class="history-right">
                      <span class="history-amount">${w(i,e)}</span>
                      <select data-hist-status="${n.id}" aria-label="Estado de la cotización" style="padding:6px 10px;border-radius:9px;background:#0a0b11;border:1px solid var(--border-strong)">
                        <option value="borrador" ${n.status==="borrador"?"selected":""}>📝 Borrador</option>
                        <option value="enviada" ${n.status==="enviada"?"selected":""}>📤 Enviada</option>
                        <option value="aprobada" ${n.status==="aprobada"?"selected":""}>🤝 Aprobada</option>
                        <option value="cobrada" ${n.status==="cobrada"?"selected":""}>💰 Cobrada</option>
                      </select>
                      <button type="button" class="btn-sec-export" data-open-hist="${n.id}">Abrir</button>
                      <button type="button" class="btn-sec-export" data-dup-hist="${n.id}">Duplicar</button>
                      <button type="button" class="icon-action-btn del" data-del-hist="${n.id}" title="Eliminar">✕</button>
                    </div>
                  </article>`}).join("")}
            </div>`}
    </section>
  `}function wt(){return`
    <section class="subview">
      <div class="panel">
        <h1 style="margin-top:0;font-family:var(--font-head)">🏪 Datos de tu Negocio o Taller</h1>
        <p style="color:var(--muted);margin-top:-6px">Configúralo una sola vez y saldrá impecable en todas tus cotizaciones y recibos.</p>

        <div class="field-grid cols-2" style="margin-top:16px">
          <div class="field">
            <label for="biz-name">Nombre comercial o tu nombre profesional</label>
            <input id="biz-name" type="text" placeholder="Ej. Soluciones Eléctricas Rojas / Xapiensys" value="${f(d.businessName)}" />
          </div>
          <div class="field">
            <label for="biz-tagline">Especialidad / Subtítulo debajo del nombre</label>
            <input id="biz-tagline" type="text" placeholder="Ej. Soporte Técnico, Redes y CCTV" value="${f(d.tagline)}" />
          </div>
          <div class="field">
            <label for="biz-phone">Tu WhatsApp / Teléfono de contacto</label>
            <input id="biz-phone" type="text" placeholder="Ej. +51 999 888 777" value="${f(d.phone)}" />
          </div>
          <div class="field">
            <label for="biz-doc">RUC / DNI / Identificación fiscal</label>
            <input id="biz-doc" type="text" placeholder="Ej. 10456789012" value="${f(d.documentId)}" />
          </div>
          <div class="field">
            <label for="biz-currency">Moneda principal</label>
            <select id="biz-currency">
              ${Object.entries(Pe).map(([e,a])=>`<option value="${e}" ${d.currency===e?"selected":""}>${f(a.label)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="biz-address">Ciudad / Dirección</label>
            <input id="biz-address" type="text" placeholder="Ej. Lima, Perú · Atención a domicilio" value="${f(d.address)}" />
          </div>
        </div>

        <div class="field" style="margin-top:12px">
          <label for="biz-pay">Tus cuentas de cobro (Yape, Plin, BCP, BBVA, CCI…)</label>
          <input id="biz-pay" type="text" placeholder="Ej. Yape / Plin: 999 888 777 (Juan Rojas) · BCP Soles: 191-..." value="${f(d.paymentInfo)}" />
        </div>

        <div class="panel" style="margin-top:18px;background:var(--surface-2)">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">
            <div>
              <strong style="font-family:var(--font-head);font-size:16px">🎨 Tu propio Logo y Color de Marca ${y.isPro?"👑":"(Koti Pro)"}</strong>
              <p style="margin:4px 0 0;font-size:13px;color:var(--muted)">
                ${y.isPro?"Sube tu logo en PNG/JPG y elige el color corporativo de tus documentos.":"Activa Koti Pro para estampar tu propio logo, color corporativo y eliminar el sello de Koti."}
              </p>
            </div>
            ${y.isPro?`
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                <input type="color" id="biz-color" value="${f(d.brandColor||"#00f0ff")}" title="Color de marca" style="width:44px;height:40px;border:0;background:transparent;cursor:pointer" />
                <label class="btn-sec-export" style="cursor:pointer">
                  📤 Subir Logo
                  <input type="file" id="biz-logo-file" accept="image/*" hidden />
                </label>
                ${d.logoDataUrl?'<button type="button" class="btn-sec-export" id="btn-clear-logo">Quitar logo</button>':""}
              </div>`:'<button type="button" class="send-magic-btn" data-nav="pro">Desbloquear Marca Propia 👑</button>'}
          </div>
        </div>

        <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">
          <button type="button" class="send-magic-btn" id="btn-save-biz">💾 Guardar cambios y volver a cotizar</button>
          <button type="button" class="btn-sec-export" id="btn-export-backup">⬇️ Respaldar mis datos (.json)</button>
          <label class="btn-sec-export" style="cursor:pointer">
            ⬆️ Restaurar respaldo
            <input type="file" id="inp-import-backup" accept="application/json" hidden />
          </label>
        </div>
      </div>
    </section>
  `}function Et(e){const a=encodeURIComponent(`Hola Xapiensys 👋 Quiero activar *Koti Pro* (mi logo propio + sin marca de agua + cotizaciones ilimitadas). Mi código de equipo es: *${y.deviceId}*`),o=`https://wa.me/${xt}?text=${a}`;return`
    <section class="subview">
      <div class="pro-hero">
        <span class="badge-30s">KOTI PRO · EDICIÓN PROFESIONAL</span>
        <h1 style="font-family:var(--font-head);font-size:clamp(26px,4vw,36px);margin:12px 0 8px;letter-spacing:-0.03em">
          Cotiza con tu propia marca.<br /><span style="color:var(--cyan)">Cierra más trabajos hoy.</span>
        </h1>
        <p style="color:var(--text-soft);max-width:620px;margin:0">
          En el modo gratuito tienes ${fe} envíos libres al mes (${e} disponibles hoy) con el sello de Koti.
          Con <strong>Koti Pro</strong> tus clientes ven 100% el prestigio de tu propia empresa.
        </p>

        <div class="pro-perks">
          <div class="perk">
            <strong>🏷️ Tu propio Logo HD</strong>
            <span>Estampa el escudo o logo de tu empresa o taller en cada PDF e imagen.</span>
          </div>
          <div class="perk">
            <strong>✨ Cero marca de agua</strong>
            <span>Elimina el pie de Koti/Xapiensys: el documento es 100% marca blanca tuya.</span>
          </div>
          <div class="perk">
            <strong>♾️ Cotizaciones y Recibos ilimitados</strong>
            <span>Sin topes mensuales, con historial completo de montos aprobados y cobrados.</span>
          </div>
        </div>

        <div class="device-box">
          <div>
            <small style="color:var(--muted);display:block;font-size:11.5px">TU CÓDIGO ÚNICO DE EQUIPO</small>
            <strong class="device-code">${f(y.deviceId)}</strong>
          </div>
          <a
            class="btn-wa-share"
            style="text-decoration:none;padding:0 22px;min-height:48px"
            href="${o}"
            target="_blank"
            rel="noopener noreferrer"
          >
            🟢 Activar por Yape / Plin / WhatsApp
          </a>
        </div>

        <div class="panel" style="margin-top:16px;background:rgba(8,9,15,0.75)">
          <label for="inp-pro-key" style="display:block;font-weight:700;font-size:13.5px;margin-bottom:8px">
            🔑 ¿Ya recibiste tu clave de activación Koti Pro?
          </label>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <input
              id="inp-pro-key"
              type="text"
              placeholder="KOTI-XXXX-XXXX-XXXX"
              value="${f(y.proKey)}"
              style="flex:1;min-width:210px;min-height:46px;padding:0 14px;border-radius:12px;border:1px solid var(--border-strong);background:#05060a;font-family:var(--font-head);letter-spacing:0.06em;text-transform:uppercase"
            />
            <button type="button" class="send-magic-btn" id="btn-verify-pro" style="height:46px;padding:0 22px">
              Activar clave
            </button>
          </div>
          ${y.isPro?`<p style="color:var(--wa);font-weight:700;margin:10px 0 0">✅ Licencia verificada: ${f(y.proPlanLabel)}</p>`:""}
        </div>
      </div>
    </section>
  `}function ce(){return y.isPro?!0:y.exportsThisMonth>=fe?(A="pro",v(),h("Has alcanzado tus envíos gratuitos del mes. ¡Activa Koti Pro al instante por WhatsApp!"),!1):!0}function Y(){s.status==="borrador"&&(s.status="enviada"),E(s),P=be(s),y=ht(y)}function Pt(){if(document.querySelectorAll("[data-nav]").forEach(e=>{e.addEventListener("click",a=>{a.preventDefault();const o=e.dataset.nav;o&&(A=o,v())})}),document.querySelector("#btn-pwa-install")?.addEventListener("click",async()=>{if(!K)return;await K.prompt(),await K.userChoice,K=null;const e=document.querySelector("#btn-pwa-install");e&&(e.hidden=!0)}),K){const e=document.querySelector("#btn-pwa-install");e&&(e.hidden=!1)}A==="studio"&&Ct(),A==="history"&&It(),A==="business"&&Dt(),A==="pro"&&kt()}function Ct(){const e=document.querySelector("#magic-input"),a=r=>{const l=nt(r);if(!l.items.length){h('Escribe al menos un servicio con su monto (ej. "Formateo 80")');return}l.clientName&&!s.clientName.trim()&&(s.clientName=l.clientName);for(const c of l.items)s.items.push({id:F(),...c});E(s),v(),h(`⚡ ${l.items.length} ${l.items.length===1?"servicio agregado":"servicios agregados"} al instante`)};document.querySelector("#btn-parse-magic")?.addEventListener("click",()=>{e&&a(e.value)}),e?.addEventListener("keydown",r=>{r.key==="Enter"&&!r.shiftKey&&(r.preventDefault(),a(e.value))}),document.querySelector("#btn-fill-demo")?.addEventListener("click",()=>{const r=j(d.rubro);s.items=[],s.clientName="",a(r.examplePrompt)}),document.querySelector("#btn-voice")?.addEventListener("click",()=>{const r=window.SpeechRecognition||window.webkitSpeechRecognition;if(!r){h("Tu navegador no soporta dictado directo; usa el micrófono de tu teclado."),e?.focus();return}if(J&&L){L.stop();return}L=new r,L.lang="es-PE",L.continuous=!1,L.interimResults=!1,J=!0,document.querySelector("#btn-voice")?.classList.add("is-listening"),h("🎙️ Escuchando… dicta tus servicios y precios con naturalidad"),L.onresult=l=>{const c=l.results?.[0]?.[0]?.transcript??"";c&&e&&(e.value=c,a(c))},L.onerror=()=>{J=!1,document.querySelector("#btn-voice")?.classList.remove("is-listening")},L.onend=()=>{J=!1,document.querySelector("#btn-voice")?.classList.remove("is-listening")},L.start()}),document.querySelectorAll("[data-rubro]").forEach(r=>{r.addEventListener("click",()=>{const l=r.dataset.rubro,c=j(d.rubro),u=j(l);d.rubro=l,(!d.tagline||d.tagline===c.defaultTagline)&&(d.tagline=u.defaultTagline),(!s.warrantyText||s.warrantyText===c.defaultWarranty)&&(s.warrantyText=u.defaultWarranty),q(d),E(s),v()})}),document.querySelectorAll("[data-preset-label]").forEach(r=>{r.addEventListener("click",()=>{const l=r.dataset.presetLabel??"Servicio",c=Number.parseFloat(r.dataset.presetPrice??"0")||0,u=s.items.find(b=>b.description.toLowerCase()===l.toLowerCase()&&b.unitPrice===c);u?u.qty+=1:s.items.push({id:F(),description:l,qty:1,unitPrice:c}),E(s),v()})}),document.querySelectorAll("[data-mode]").forEach(r=>{r.addEventListener("click",()=>{const l=r.dataset.mode;Tt(l),E(s),v()})}),document.querySelector("#btn-new-doc")?.addEventListener("click",()=>{s.items.length>0&&(P=be(s),d.nextNumber=(d.nextNumber||1)+1,q(d)),s=pe(d),E(s),v(),h(`📄 Nueva ${s.code} lista`)});const o=(r,l)=>{const c=document.querySelector(r);c?.addEventListener("input",()=>{l(c.value),E(s),we(),G(!1)})};o("#inp-client",r=>s.clientName=r),o("#inp-project",r=>s.projectTitle=r),o("#inp-wa-phone",r=>s.clientPhone=r),o("#sel-tax",r=>s.taxMode=r),o("#inp-discount",r=>s.discount=Math.max(0,Number.parseFloat(r)||0)),o("#inp-validity",r=>s.validityDays=Math.max(1,Number.parseInt(r,10)||7)),o("#inp-warranty",r=>s.warrantyText=r),o("#inp-terms",r=>s.paymentTerms=r),o("#inp-notes",r=>s.notes=r),document.querySelector("#btn-add-blank")?.addEventListener("click",()=>{s.items.push({id:F(),description:"Nuevo servicio",qty:1,unitPrice:50}),E(s),v()}),document.querySelectorAll("[data-item-id]").forEach(r=>{const l=r.dataset.itemId,c=s.items.find(u=>u.id===l);c&&(r.querySelector('[data-field="desc"]')?.addEventListener("input",u=>{c.description=u.currentTarget.value,E(s),G(!1)}),r.querySelector('[data-field="price"]')?.addEventListener("input",u=>{c.unitPrice=Math.max(0,Number.parseFloat(u.currentTarget.value)||0),E(s),we(),G(!1)}),r.querySelectorAll("[data-qty-delta]").forEach(u=>{u.addEventListener("click",()=>{const b=Number.parseInt(u.dataset.qtyDelta,10);c.qty=Math.max(1,c.qty+b);const p=r.querySelector("[data-qty-val]");p&&(p.textContent=String(c.qty)),E(s),we(),G(!1)})}),r.querySelector("[data-del-item]")?.addEventListener("click",()=>{s.items=s.items.filter(u=>u.id!==l),E(s),v()}),r.querySelector("[data-star-item]")?.addEventListener("click",()=>{if(!c.description.trim())return;d.customPresets.some(b=>b.label.toLowerCase()===c.description.trim().toLowerCase())?h("Este ítem ya está en tus botones rápidos"):(d.customPresets.unshift({id:F(),label:c.description.trim(),price:c.unitPrice}),q(d),v(),h("⭐ Guardado en tus botones rápidos"))}))}),document.querySelectorAll("[data-theme]").forEach(r=>{r.addEventListener("click",()=>{s.theme=r.dataset.theme,E(s),document.querySelectorAll("[data-theme]").forEach(l=>l.classList.remove("is-selected")),r.classList.add("is-selected"),G(!0)})});const n=()=>{const r=(s.clientName||"Cliente").trim().replace(/[^a-zA-Z0-9ÁÉÍÓÚÑáéíóúñ]+/g,"-").replace(/^-|-$/g,"");return`${s.code}-${r||"Koti"}`},i=async()=>{if(s.items.length===0){h("Agrega al menos un servicio antes de enviar tu cotización");return}if(!ce())return;const r=await Z(s,d,y.isPro,{format:"card"}),l=await de(r,"image/png"),c=new File([l],`${n()}.png`,{type:"image/png"}),u=ct(s,d.businessName||d.ownerName||"Nuestro servicio",R(),y.isPro);if(Y(),await Ve(l,`${n()}.png`,u)){v();return}const b=navigator;if(typeof b.share=="function"&&b.canShare?.({files:[c]}))try{await b.share({files:[c],title:`${s.code} · ${s.clientName||"Cotización"}`,text:u}),v();return}catch(z){if(z?.name==="AbortError")return}let p=!1;if(navigator.clipboard&&"ClipboardItem"in window)try{await navigator.clipboard.write([new ClipboardItem({"image/png":l})]),p=!0}catch{p=!1}p||Q(l,`${n()}.png`);const S=s.clientPhone.replace(/\D/g,""),$=S.length===9?`51${S}`:S,C=$?`https://wa.me/${$}?text=${encodeURIComponent(u)}`:`https://api.whatsapp.com/send?text=${encodeURIComponent(u)}`;window.open(C,"_blank","noopener,noreferrer"),v(),h(p?"✅ ¡Tarjeta HD copiada! Presiona Ctrl+V en el chat de WhatsApp para pegarla":"✅ Tarjeta descargada y resumen abierto en WhatsApp")};document.querySelector("#btn-share-wa")?.addEventListener("click",()=>void i()),document.querySelector("#btn-mobile-wa")?.addEventListener("click",()=>void i()),document.querySelector("#btn-jump-preview")?.addEventListener("click",()=>{document.querySelector("#preview-section")?.scrollIntoView({behavior:"smooth"})}),document.querySelector("#btn-dl-png")?.addEventListener("click",async()=>{if(s.items.length===0){h("Agrega al menos un servicio primero");return}if(!ce())return;const r=await Z(s,d,y.isPro,{format:"card"}),l=await de(r,"image/png");Y(),Q(l,`${n()}.png`),v(),h("🖼️ Imagen HD descargada")}),document.querySelector("#btn-dl-pdf")?.addEventListener("click",async()=>{if(s.items.length===0){h("Agrega al menos un servicio primero");return}if(!ce())return;const r=await mt(s,d,y.isPro);Y(),Q(r,`${n()}.pdf`),v(),h("📄 PDF A4 profesional descargado")}),document.querySelector("#btn-copy-img")?.addEventListener("click",async()=>{if(s.items.length===0){h("Agrega al menos un servicio primero");return}if(!ce())return;const r=await Z(s,d,y.isPro,{format:"card"}),l=await de(r,"image/png");if(navigator.clipboard&&"ClipboardItem"in window)try{await navigator.clipboard.write([new ClipboardItem({"image/png":l})]),Y(),v(),h("📋 ¡Tarjeta HD copiada! Pégala con Ctrl+V en WhatsApp");return}catch{}Y(),Q(l,`${n()}.png`),v(),h("🖼️ Tarjeta HD guardada")})}function It(){document.querySelectorAll("[data-hist-status]").forEach(e=>{e.addEventListener("change",()=>{const a=e.dataset.histStatus,o=P.find(n=>n.id===a);o&&(o.status=e.value,P=be(o),s.id===a&&(s.status=o.status,E(s)),v())})}),document.querySelectorAll("[data-open-hist]").forEach(e=>{e.addEventListener("click",()=>{const a=P.find(o=>o.id===e.dataset.openHist);a&&(s=structuredClone(a),E(s),A="studio",v())})}),document.querySelectorAll("[data-dup-hist]").forEach(e=>{e.addEventListener("click",()=>{const a=P.find(o=>o.id===e.dataset.dupHist);if(a){d.nextNumber=(d.nextNumber||1)+1,q(d);const o=String(d.nextNumber).padStart(3,"0");s={...structuredClone(a),id:F(),code:`${a.mode==="recibo"?"REC":"COT"}-${o}`,status:"borrador",createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},E(s),A="studio",v(),h(`📋 Duplicada como ${s.code}`)}})}),document.querySelectorAll("[data-del-hist]").forEach(e=>{e.addEventListener("click",()=>{P=yt(e.dataset.delHist),v()})})}function Dt(){const e=()=>{d.businessName=document.querySelector("#biz-name")?.value??"",d.tagline=document.querySelector("#biz-tagline")?.value??"",d.phone=document.querySelector("#biz-phone")?.value??"",d.documentId=document.querySelector("#biz-doc")?.value??"",d.currency=document.querySelector("#biz-currency")?.value??"PEN",d.address=document.querySelector("#biz-address")?.value??"",d.paymentInfo=document.querySelector("#biz-pay")?.value??"";const a=document.querySelector("#biz-color");a&&(d.brandColor=a.value),q(d)};document.querySelector("#btn-save-biz")?.addEventListener("click",()=>{e(),A="studio",v(),h("✅ Datos de tu negocio actualizados")}),document.querySelector("#biz-logo-file")?.addEventListener("change",a=>{const o=a.currentTarget.files?.[0];if(!o)return;e();const n=new FileReader;n.onload=()=>{const i=new Image;i.onload=()=>{const l=Math.min(1,256/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=Math.round(i.width*l),c.height=Math.round(i.height*l),c.getContext("2d").drawImage(i,0,0,c.width,c.height),d.logoDataUrl=c.toDataURL("image/png"),q(d),v(),h("🎨 Logo cargado correctamente")},i.src=String(n.result)},n.readAsDataURL(o)}),document.querySelector("#btn-clear-logo")?.addEventListener("click",()=>{e(),d.logoDataUrl="",q(d),v()}),document.querySelector("#btn-export-backup")?.addEventListener("click",()=>{e();const a=JSON.stringify({profile:d,history:P,exportedAt:new Date().toISOString()},null,2);Q(new Blob([a],{type:"application/json"}),"koti-respaldo.json"),h("⬇️ Copia de respaldo descargada")}),document.querySelector("#inp-import-backup")?.addEventListener("change",a=>{const o=a.currentTarget.files?.[0];o&&o.text().then(n=>{try{const i=JSON.parse(n);if(i.profile&&(d={...d,...i.profile},q(d)),Array.isArray(i.history))for(const r of i.history)P=be(r);v(),h("✅ Respaldo restaurado correctamente")}catch{h("Archivo de respaldo no válido")}})})}function kt(){document.querySelector("#btn-verify-pro")?.addEventListener("click",()=>{const e=document.querySelector("#inp-pro-key")?.value??"",a=Ue(y.deviceId,e);a.valid?(y.isPro=!0,y.proKey=e.trim().toUpperCase(),y.proPlanLabel=a.label,me(y),v(),h("🎉 ¡Koti Pro activado! Marca propia e ilimitado desbloqueados")):h("Clave no válida para este equipo. Verifica tu código con Xapiensys por WhatsApp.")})}function Lt(e){return new Promise((a,o)=>{const n=new FileReader;n.onloadend=()=>{const i=String(n.result||"");a(i.includes(",")?i.split(",")[1]:i)},n.onerror=o,n.readAsDataURL(e)})}async function Ve(e,a,o=""){const n=window.KotiAndroid;if(!n||typeof n.shareFile!="function")return!1;try{const i=await Lt(e);return n.shareFile(i,e.type||"application/octet-stream",a,o)}catch{return!1}}function Q(e,a){Ve(e,a,"").then(o=>{if(o)return;const n=URL.createObjectURL(e),i=document.createElement("a");i.href=n,i.download=a,document.body.appendChild(i),i.click(),i.remove(),window.setTimeout(()=>URL.revokeObjectURL(n),4e3)})}let K=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault(),K=e;const a=document.querySelector("#btn-pwa-install");a&&(a.hidden=!1)});"serviceWorker"in navigator&&location.protocol.startsWith("http")&&window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js").catch(()=>{})});v();new URLSearchParams(location.search).get("instalar")==="android"&&window.setTimeout(()=>{h('📲 Toca "Instalar App" arriba o el menú ⋮ → Instalar aplicación en tu Android')},500);
