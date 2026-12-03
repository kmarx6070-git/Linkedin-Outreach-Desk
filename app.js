(() => {
"use strict";
const KEY = "outreachDesk.v2", DB_CAMP_KEY = "outreachDesk.dbCamp";
const STAGES = ["New lead","Connection request sent","Connected","Initial message sent","Follow-up 1 sent","Follow-up 2 sent","Follow-up 3 sent","Follow-up 4 sent","Replied","Qualified","Meeting booked","No reply","Nurture","Not interested","Disqualified"];
const ACTIVE_BOARD = STAGES.slice(0,11);
const STAGE_COLOR={"New lead":"#94a3b8","Connection request sent":"#38bdf8","Connected":"#3b82f6","Initial message sent":"#6366f1","Follow-up 1 sent":"#8b5cf6","Follow-up 2 sent":"#a855f7","Follow-up 3 sent":"#c026d3","Follow-up 4 sent":"#db2777","Replied":"#14b8a6","Qualified":"#10b981","Meeting booked":"#059669","No reply":"#94a3b8","Nurture":"#f59e0b","Not interested":"#f43f5e","Disqualified":"#64748b"};
const sc=s=>STAGE_COLOR[s]||"#64717f";
const CLASSES=[{"k": "Enterprise App & ERP", "nick": "The Core Business Software", "desc": "They set up the massive software systems that track a company's money, inventory, and customer lists (like SAP or Salesforce).", "seq": "app", "c": "#6366f1"}, {"k": "Business Automation", "nick": "The Shortcut Builders", "desc": "They build drag-and-drop tools that automate boring manual tasks, like connecting a web form directly to a spreadsheet so a human doesn't have to copy-paste the data.", "seq": "auto", "c": "#0ea5e9"}, {"k": "Cloud Hyperscaler", "nick": "The Rented Computers", "desc": "They help businesses stop buying physical servers and instead rent computer power over the internet from giants like Amazon (AWS), Google, or Microsoft.", "seq": "msp", "c": "#14b8a6"}, {"k": "Data AI & Analytics", "nick": "The Number Crunchers", "desc": "They take massive, messy spreadsheets and turn them into easy-to-read charts, dashboards, and AI tools so the boss knows how the business is doing.", "seq": "data", "c": "#8b5cf6"}, {"k": "Cybersecurity & Networking", "nick": "The Digital Security Guards", "desc": "They install firewalls, antivirus, and secure Wi-Fi to keep hackers out of the company's data.", "seq": "sec", "c": "#f43f5e"}, {"k": "Infrastructure & Storage", "nick": "The Physical Hardware", "desc": "They sell and plug in actual, heavy metal computer servers and hard drives that sit in a company's office basement.", "seq": "infra", "c": "#f59e0b"}, {"k": "Modern Workplace", "nick": "The Everyday Office Tools", "desc": "They set up the things regular employees use every day to do their jobs—like company email, Microsoft Word, Zoom, and Slack.", "seq": "work", "c": "#22c55e"}];
const CLASS_BY=Object.fromEntries(CLASSES.map(c=>[c.k,c]));
const classPill=k=>CLASS_BY[k]?`<span class="pill" style="--c:${CLASS_BY[k].c}">${esc(k)}</span>`:"";
const SEGS=[["msp","MSP"],["si","SI"],["var","VAR"],["app","Enterprise apps"],["auto","Automation / low-code"],["data","Data & AI"],["sec","Cybersecurity"],["infra","Infrastructure / hybrid"],["work","Modern workplace"]];
const COUNTRIES="Australia|AU|Australia/Sydney|Australian|AU;New Zealand|NZ|Pacific/Auckland|New Zealand|NZ;South Africa|ZA|Africa/Johannesburg|South African|ZA;Saudi Arabia|SA|Asia/Riyadh|Saudi|KSA;United Arab Emirates|AE|Asia/Dubai|Emirati|UAE,Dubai;Qatar|QA|Asia/Qatar|Qatari|;Kuwait|KW|Asia/Kuwait|Kuwaiti|;Bahrain|BH|Asia/Bahrain|Bahraini|;Oman|OM|Asia/Muscat|Omani|;Egypt|EG|Africa/Cairo|Egyptian|;Kenya|KE|Africa/Nairobi|Kenyan|;Nigeria|NG|Africa/Lagos|Nigerian|;Morocco|MA|Africa/Casablanca|Moroccan|;Turkey|TR|Europe/Istanbul|Turkish|;Israel|IL|Asia/Jerusalem|Israeli|;India|IN|Asia/Kolkata|Indian|IN;Pakistan|PK|Asia/Karachi|Pakistani|;Sri Lanka|LK|Asia/Colombo|Sri Lankan|;Singapore|SG|Asia/Singapore|Singaporean|SG;Malaysia|MY|Asia/Kuala_Lumpur|Malaysian|;Indonesia|ID|Asia/Jakarta|Indonesian|;Philippines|PH|Asia/Manila|Filipino|;Hong Kong|HK|Asia/Hong_Kong|Hong Kong|HK;Japan|JP|Asia/Tokyo|Japanese|;South Korea|KR|Asia/Seoul|Korean|Korea;China|CN|Asia/Shanghai|Chinese|;United Kingdom|GB|Europe/London|British|UK,England;Ireland|IE|Europe/Dublin|Irish|;Germany|DE|Europe/Berlin|German|;France|FR|Europe/Paris|French|;Netherlands|NL|Europe/Amsterdam|Dutch|Holland;Spain|ES|Europe/Madrid|Spanish|;Italy|IT|Europe/Rome|Italian|;Switzerland|CH|Europe/Zurich|Swiss|;United States|US|America/New_York|American|USA,US;Canada|CA|America/Toronto|Canadian|".split(";").map(r=>{const p=r.split("|");return{name:p[0],flag:p[1],tz:p[2],dem:p[3],al:(p[4]||"").split(",").filter(Boolean)}});
const EXTRA_COUNTRIES="Afghanistan,Albania,Algeria,Andorra,Angola,Argentina,Armenia,Austria,Azerbaijan,Bahamas,Bangladesh,Barbados,Belarus,Belgium,Belize,Bhutan,Bolivia,Bosnia and Herzegovina,Botswana,Brazil,Brunei,Bulgaria,Cambodia,Cameroon,Chile,Colombia,Costa Rica,Croatia,Cuba,Cyprus,Czechia,Denmark,Dominican Republic,Ecuador,El Salvador,Estonia,Ethiopia,Fiji,Finland,Georgia,Ghana,Greece,Guatemala,Guyana,Haiti,Honduras,Hungary,Iceland,Iran,Iraq,Ivory Coast,Jamaica,Jordan,Kazakhstan,Kosovo,Kyrgyzstan,Laos,Latvia,Lebanon,Libya,Liechtenstein,Lithuania,Luxembourg,Maldives,Malta,Mauritius,Mexico,Moldova,Monaco,Mongolia,Montenegro,Mozambique,Myanmar,Namibia,Nepal,Nicaragua,North Macedonia,Norway,Panama,Papua New Guinea,Paraguay,Peru,Poland,Portugal,Romania,Russia,Rwanda,Senegal,Serbia,Slovakia,Slovenia,Somalia,Sudan,Suriname,Sweden,Syria,Taiwan,Tajikistan,Tanzania,Thailand,Trinidad and Tobago,Tunisia,Turkmenistan,Uganda,Ukraine,Uruguay,Uzbekistan,Venezuela,Vietnam,Yemen,Zambia,Zimbabwe".split(","),COUNTRY_ALIAS={ "turkiye": "Turkey", "czech republic": "Czechia", "russian federation": "Russia", "viet nam": "Vietnam", "cote d ivoire": "Ivory Coast", "republic of ireland": "Ireland", "the netherlands": "Netherlands", "great britain": "United Kingdom", "scotland": "United Kingdom", "wales": "United Kingdom", "northern ireland": "United Kingdom", "united states of america": "United States", "america": "United States", "hong kong sar": "Hong Kong", "republic of korea": "South Korea", "burma": "Myanmar", "macedonia": "North Macedonia" };
const plainKey=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const EXTRA_MAP=(()=>{const m=new Map();EXTRA_COUNTRIES.forEach(n=>m.set(plainKey(n),n));Object.keys(COUNTRY_ALIAS).forEach(a=>m.set(plainKey(a),COUNTRY_ALIAS[a]));return m})();
function ctry(n){const k=String(n||"").trim().toLowerCase();const c=COUNTRIES.find(c=>c.name.toLowerCase()===k||c.al.some(a=>a.toLowerCase()===k));if(c)return c;const e=EXTRA_MAP.get(plainKey(n));if(e){return COUNTRIES.find(x=>x.name===e)||{name:e,flag:"··",tz:"",dem:"",al:[]}}return {name:String(n||"").trim(),flag:"··",tz:"",dem:"",al:[]}}
const normCountry=n=>ctry(n).name;
const tagsOf=l=>String(l.tags||"").split(",").map(x=>x.trim()).filter(Boolean);
function localTime(c){if(!c.tz)return null;try{const f=new Intl.DateTimeFormat("en-GB",{timeZone:c.tz,weekday:"short",hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(new Date()),g=t=>f.find(p=>p.type===t).value,h=(+g("hour"))%24,wd=g("weekday");return{text:wd+" "+g("hour")+":"+g("minute"),open:!["Sat","Sun"].includes(wd)&&h>=9&&h<18}}catch(e){return null}}
const STEP_BY_STAGE={"New lead":"cr","Connection request sent":"fm","Connected":"fm","Initial message sent":"m2","Follow-up 1 sent":"m3","Follow-up 2 sent":"m4","Follow-up 3 sent":"fin"};
const fuDays=t=>{const d=t.fu??(t.id==="connect"?3:4);return d?addDays(d):""};
const BY_ID={connect:"Connection request sent",intro:"Initial message sent",follow1:"Follow-up 1 sent",follow2:"Follow-up 2 sent",partner:"Initial message sent",meeting:"Initial message sent"};
const BY_NAME={"Connection request":"Connection request sent","First message":"Initial message sent","Follow-up 1":"Follow-up 1 sent","Follow-up 2":"Follow-up 2 sent","MSP partnership":"Initial message sent","Meeting request":"Initial message sent"};
const SUGGEST={"New lead":"connect","Connected":"intro","Connection request sent":"intro","Initial message sent":"follow1","Follow-up 1 sent":"follow2","Replied":"meeting"};
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const slugKey=u=>{const m=String(u||"").match(/linkedin\.com\/in\/([^/?#]+)/i);return m?m[1].toLowerCase():String(u||"").toLowerCase()};
function avStyle(l){let h=0;for(const c of fullName(l))h=(h*31+c.charCodeAt(0))%360;return `background:hsl(${h} 55% 92%);color:hsl(${h} 45% 32%)`}
function greeting(){const h=new Date().getHours(),g=h<12?"Good morning":h<18?"Good afternoon":"Good evening",n=(db.settings.sender||"").split(" ")[0];return n?g+", "+n:g}
function cleanLinkedIn(u){u=String(u||"").trim();if(!u)return "";try{const x=new URL(/^https?:\/\//i.test(u)?u:"https://"+u);if(!/(^|\.)linkedin\.com$/i.test(x.hostname))return "";const m=x.pathname.match(/^\/in\/([^/]+)/i);return m?"https://www.linkedin.com/in/"+m[1]+"/":"https://"+x.hostname+x.pathname}catch(e){return ""}}
function weekCount(test){const t=Date.now()-6048e5;return db.activities.filter(a=>test(a)&&new Date(a.at).getTime()>t).length}
const DEFAULT_TEMPLATES = [
 {id:"connect",name:"Connection request",body:"Hi {{firstName}}, noticed {{trigger}} at {{company}}. Thought it would be good to connect and exchange notes on cloud infrastructure."},
 {id:"intro",name:"First message",body:"Hi {{firstName}}, thanks for connecting.\n\nI noticed {{trigger}}. We work with teams on cloud infrastructure across AWS, Azure and GCP — usually around cost optimisation, platform engineering and modernisation.\n\nCurious, is cloud infrastructure something your team is actively reviewing at {{company}}?"},
 {id:"follow1",name:"Follow-up 1",body:"Hey {{firstName}}, just bringing this back up in case it got buried.\n\nGiven {{trigger}}, I thought there might be some overlap with the cloud engineering work we support at Transcloud Labs. Is this something you're looking at right now, or is it not a priority at the moment?"},
 {id:"follow2",name:"Follow-up 2",body:"Hi {{firstName}}, one last nudge from my side.\n\nHappy to share a couple of practical ideas around cloud cost, reliability or infrastructure delivery if that would be useful for {{company}}. Either way, appreciate your time."},
 {id:"partner",name:"MSP partnership",body:"Hi {{firstName}}, came across {{company}} and thought it made sense to connect.\n\nWe work with cloud and IT service providers as an engineering delivery partner across AWS, Azure and GCP. The idea is to complement your team when extra cloud engineering capacity is useful, while you keep the customer relationship.\n\nWould you be open to comparing notes?"},
 {id:"meeting",name:"Meeting request",body:"Hi {{firstName}}, based on what you've shared, it could be useful to have a quick conversation and see whether there's a practical fit.\n\nWould you be open to a 20-minute chat next week?"}
];
var repairInfo={n:0,stage:0,linked:0,cls:0};
const EXTRA_TEMPLATES=[{"id": "fu_email_profile", "name": "After emailing profile and case studies", "group": "Follow-ups", "fu": 4, "body": "Hi {{firstName}},\n\nI hope you’ve had a good week. My colleague Karl has just sent you an email with our company profile and links to two case studies on cloud architecture and migration, which I think are relevant to the delivery side of your advisory work. If you can’t find it, please do check your spam folder. Happy to answer any questions here as well."}, {"id": "em1", "kind": "email", "name": "Email 1 · Company profile and case studies", "group": "Email (Gmail)", "emailStage": "Emailed", "fu": 3, "body": "Subject: Our company profile and two cloud case studies\n\nHi {{firstName}},\n\nFollowing our conversation on LinkedIn, here is our company profile and two case studies on cloud architecture and migration, which I think are relevant to the delivery side of your work at {{company}}.\n\n[Link to company profile]\n[Link to case study 1]\n[Link to case study 2]\n\nIf it would help, I'd be glad to set up a short call to see where we could support you.\n\nBest regards,\nKarl"}, {"id": "em2", "kind": "email", "name": "Email follow-up 1", "group": "Email (Gmail)", "emailStage": "Follow-up 1 sent", "fu": 4, "body": "Subject: Re: Our company profile and two cloud case studies\n\nHi {{firstName}},\n\nI wanted to check that my earlier email reached you, as it may have landed in spam. It includes our company profile and two case studies on cloud architecture and migration.\n\nHappy to answer any questions or arrange a short call.\n\nBest regards,\nKarl"}, {"id": "em3", "kind": "email", "name": "Email follow-up 2 (last)", "group": "Email (Gmail)", "emailStage": "Follow-up 2 sent", "fu": 0, "body": "Subject: Re: Our company profile and two cloud case studies\n\nHi {{firstName}},\n\nA final note from me on this. If cloud delivery support isn't a priority right now, that's completely fine. If it becomes one, I'd be glad to pick this up again.\n\nBest regards,\nKarl"}];
const PLAYBOOK=[{"id": "msp_cra", "name": "MSP · Connection request A: with a specific detail", "group": "MSPs", "body": "Hi {{firstName}}, {{company}}’s work in {{area}} caught my eye. I’m connecting with a few {{market}} MSPs to swap notes on scaling cloud delivery. Would be good to connect.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "msp_crb", "name": "MSP · Connection request B: without a detail", "group": "MSPs", "body": "Hi {{firstName}}, I’m connecting with a few {{market}} MSPs to swap notes on scaling cloud delivery. Would be good to have you in my network.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "msp_fma", "name": "MSP · First message A: observation-led", "group": "MSPs", "body": "Thanks for connecting, {{firstName}}.\n\nFor most MSPs, delivery capacity decides which projects they can say yes to. We’re a cloud and DevOps team, and we’ve worked on enterprise environments for companies like Ford and Honeywell.\n\nYou keep the client relationship, and we support the technical delivery when you need extra hands. That way, a bigger project doesn’t have to turn into a hiring decision.\n\nWhen a complex cloud migration comes in, do you usually handle it in-house or work with delivery partners?", "stage": "Initial message sent", "fu": 4}, {"id": "msp_fmb", "name": "MSP · First message B: impact-led", "group": "MSPs", "body": "Thanks for connecting, {{firstName}}.\n\nImagine taking on your next big cloud migration without hiring ahead of the work.\n\nThat’s the gap we help MSPs close. You keep the client relationship, and our cloud and DevOps engineers support the technical delivery alongside your team.\n\nIs that already covered, or does it depend on the project?", "stage": "Initial message sent", "fu": 4}, {"id": "msp_fmc", "name": "MSP · First message C: personal hook", "group": "MSPs", "body": "Thanks for connecting, {{firstName}}. {{trigger}}\n\nWork like that usually needs specialist cloud and Kubernetes skills at short notice. We support MSPs on the technical delivery while you keep the client relationship.\n\nHow do you cover it when a project lands before the team has grown into it?", "stage": "Initial message sent", "fu": 4}, {"id": "msp_m2", "name": "MSP · Message 2: add context (day 4 to 5)", "group": "MSPs", "body": "{{firstName}}, adding a little context to my last note.\n\nWe work with MSPs as a co-delivery partner, not a vendor hand-off. Our engineers work alongside your team on the technical delivery of complex cloud projects, so you can take on bigger projects without adding permanent headcount.\n\nIs extra technical bandwidth on your radar this quarter?", "stage": "Follow-up 1 sent", "fu": 5}, {"id": "msp_m3", "name": "MSP · Message 3: address brand risk (day 9 to 10)", "group": "MSPs", "body": "{{firstName}}, when I talk to other leaders in the MSP space, the biggest hesitation about partnering is usually brand risk.\n\nThat’s a fair concern. Our senior architects work alongside your team, so there’s no blind hand-off and the standard your clients expect stays where it is.\n\nHow does your team handle the technical load when three or four demanding cloud projects land at the same time?", "stage": "Follow-up 2 sent", "fu": 4}, {"id": "msp_m4", "name": "MSP · Message 4: leave the door open (day 14)", "group": "MSPs", "body": "I’ll leave it there, {{firstName}}.\n\nIn short: we support your team with the technical delivery of complex cloud projects, you keep the client relationship, and you don’t add permanent headcount to do it.\n\nIf a conversation makes sense down the road, I’m happy to pick it up then.", "stage": "Follow-up 2 sent", "fu": 0}, {"id": "si_cra", "name": "SI · Connection request A: with a specific detail", "group": "SIs", "body": "Hi {{firstName}}, {{company}}’s work in {{area}} caught my eye. I’m connecting with a few {{market}} SIs to swap notes on scaling cloud delivery. Would be good to connect.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "si_crb", "name": "SI · Connection request B: without a detail", "group": "SIs", "body": "Hi {{firstName}}, I’m connecting with a few {{market}} SIs to swap notes on scaling cloud delivery. Would be good to have you in my network.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "si_fma", "name": "SI · First message A: observation-led", "group": "SIs", "body": "Thanks for connecting, {{firstName}}.\n\nOn integration projects, cloud depth is often what the schedule depends on. We’re a cloud and DevOps team, and we’ve worked on enterprise environments for companies like Ford and Honeywell.\n\nYou keep the client relationship, and we sit alongside your technical team on the cloud, Kubernetes and DevOps side of the build.\n\nDo you usually cover that in-house, or work with specialist delivery partners?", "stage": "Initial message sent", "fu": 4}, {"id": "si_fmb", "name": "SI · First message B: impact-led", "group": "SIs", "body": "Thanks for connecting, {{firstName}}.\n\nImagine bidding on a large integration project without worrying whether you’ll have the cloud skills to deliver it.\n\nThat’s what we help SIs with. You keep the client relationship, and our cloud and DevOps engineers support the technical build alongside your team.\n\nDo you tend to staff that kind of work in-house, or bring in a partner?", "stage": "Initial message sent", "fu": 4}, {"id": "si_fmc", "name": "SI · First message C: personal hook", "group": "SIs", "body": "Thanks for connecting, {{firstName}}. {{trigger}}\n\nWork like that often needs cloud, Kubernetes and DevOps depth at short notice. We support SIs on that side while you keep the client relationship.\n\nHow do you usually cover it when a project needs more of that than the team has?", "stage": "Initial message sent", "fu": 4}, {"id": "si_m2", "name": "SI · Message 2: add context (day 4 to 5)", "group": "SIs", "body": "{{firstName}}, adding a little context to my last note.\n\nWe work with SIs as a co-delivery partner, not a vendor hand-off. Our engineers work alongside your team on the cloud side of complex integration projects, so you can take on larger integration projects without adding permanent headcount.\n\nIs extra technical bandwidth on your radar this quarter?", "stage": "Follow-up 1 sent", "fu": 5}, {"id": "si_m3", "name": "SI · Message 3: address brand risk (day 9 to 10)", "group": "SIs", "body": "{{firstName}}, when I talk to other leaders in the SI space, the biggest hesitation about partnering is usually brand risk.\n\nThat’s a fair concern. Our senior architects work alongside your team, so there’s no blind hand-off and the standard your clients expect stays where it is.\n\nHow does your team handle the technical load when a big integration project hits a cloud capability gap?", "stage": "Follow-up 2 sent", "fu": 4}, {"id": "si_m4", "name": "SI · Message 4: leave the door open (day 14)", "group": "SIs", "body": "I’ll leave it there, {{firstName}}.\n\nIn short: we support your team with the cloud side of complex integration projects, you keep the client relationship, and you don’t add permanent headcount to do it.\n\nIf a conversation makes sense down the road, I’m happy to pick it up then.", "stage": "Follow-up 2 sent", "fu": 0}, {"id": "var_cra", "name": "VAR · Connection request A: with a specific detail", "group": "VARs", "body": "Hi {{firstName}}, {{company}}’s work in {{area}} caught my eye. I’m connecting with a few {{market}} VARs to swap notes on scaling cloud services. Would be good to connect.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "var_crb", "name": "VAR · Connection request B: without a detail", "group": "VARs", "body": "Hi {{firstName}}, I’m connecting with a few {{market}} VARs to swap notes on scaling cloud services. Would be good to have you in my network.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "var_fma", "name": "VAR · First message A: observation-led", "group": "VARs", "body": "Thanks for connecting, {{firstName}}.\n\nWhen a large licensing deal needs a complex cloud implementation behind it, the real question is who can deliver it. We’re a cloud and DevOps team, and we’ve worked on enterprise environments for companies like Ford and Honeywell.\n\nYou sell the solution and own the client relationship, and we support the technical implementation.\n\nDo you usually keep that in-house, or bring in a delivery partner?", "stage": "Initial message sent", "fu": 4}, {"id": "var_fmb", "name": "VAR · First message B: impact-led", "group": "VARs", "body": "Thanks for connecting, {{firstName}}.\n\nImagine closing a larger deal without having to hire cloud architects just to implement it.\n\nThat’s what we do with VARs. You sell the solution and own the client, and our engineers handle the cloud and DevOps implementation alongside your team.\n\nIs that something you cover in-house today?", "stage": "Initial message sent", "fu": 4}, {"id": "var_fmc", "name": "VAR · First message C: personal hook", "group": "VARs", "body": "Thanks for connecting, {{firstName}}. {{trigger}}\n\nDeals like that often need cloud, Kubernetes and DevOps skills for the implementation. We support VARs on that part while you keep the client.\n\nHow do you usually staff it when a big deal needs more implementation capacity than you have?", "stage": "Initial message sent", "fu": 4}, {"id": "var_m2", "name": "VAR · Message 2: add context (day 4 to 5)", "group": "VARs", "body": "{{firstName}}, adding a little context to my last note.\n\nWe work with VARs as a co-delivery partner, not a vendor hand-off. Our engineers work alongside your team on the cloud implementation behind the deals you sell, so you can take on larger, more complex deals without adding permanent headcount.\n\nIs extra technical bandwidth on your radar this quarter?", "stage": "Follow-up 1 sent", "fu": 5}, {"id": "var_m3", "name": "VAR · Message 3: address brand risk (day 9 to 10)", "group": "VARs", "body": "{{firstName}}, when I talk to other leaders in the VAR space, the biggest hesitation about partnering is usually brand risk.\n\nThat’s a fair concern. Our senior architects work alongside your team, so there’s no blind hand-off and the standard your clients expect stays where it is.\n\nHow does your team handle the technical load when three big implementation projects land at once?", "stage": "Follow-up 2 sent", "fu": 4}, {"id": "var_m4", "name": "VAR · Message 4: leave the door open (day 14)", "group": "VARs", "body": "I’ll leave it there, {{firstName}}.\n\nIn short: we support your team with the cloud implementation behind the deals you sell, you keep the client relationship, and you don’t add permanent headcount to do it.\n\nIf a conversation makes sense down the road, I’m happy to pick it up then.", "stage": "Follow-up 2 sent", "fu": 0}, {"id": "app_cra", "name": "Enterprise apps · Connection request A: with a specific detail", "group": "Enterprise apps", "body": "Hi {{firstName}}, {{company}}’s work in {{area}} caught my eye. I’m connecting with a few {{market}} enterprise app partners to swap notes on scaling delivery. Would be good to connect.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "app_crb", "name": "Enterprise apps · Connection request B: without a detail", "group": "Enterprise apps", "body": "Hi {{firstName}}, I’m connecting with a few {{market}} enterprise app partners to swap notes on scaling delivery. Would be good to have you in my network.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "app_fma", "name": "Enterprise apps · First message A: observation-led", "group": "Enterprise apps", "body": "Thanks for connecting, {{firstName}}.\n\nOn a large ERP or CRM rollout, the software is only half of the job. The cloud infrastructure and DevOps behind it can get complicated fast. We’re a cloud and DevOps team, and we’ve worked on enterprise environments for companies like Ford and Honeywell.\n\nYou own the implementation and the client relationship, and we support the cloud engineering behind it.\n\nDo you usually build that infrastructure in-house, or bring in a delivery partner?", "stage": "Initial message sent", "fu": 4}, {"id": "app_fmb", "name": "Enterprise apps · First message B: impact-led", "group": "Enterprise apps", "body": "Thanks for connecting, {{firstName}}.\n\nImagine taking on a larger ERP or CRM transformation without hiring cloud infrastructure architects to support it.\n\nThat’s where we help enterprise app partners. You own the software implementation and the client, and our engineers handle the cloud and DevOps backend alongside your team.\n\nIs that covered in-house for you today, or does it depend on the project?", "stage": "Initial message sent", "fu": 4}, {"id": "app_fmc", "name": "Enterprise apps · First message C: personal hook", "group": "Enterprise apps", "body": "Thanks for connecting, {{firstName}}. {{trigger}}\n\nRollouts like that usually come with real cloud, Kubernetes and DevOps requirements behind them. We support enterprise app partners on that side while you keep the client.\n\nHow do you usually cover it when a rollout needs more infrastructure depth than the team has?", "stage": "Initial message sent", "fu": 4}, {"id": "app_m2", "name": "Enterprise apps · Message 2: add context (day 4 to 5)", "group": "Enterprise apps", "body": "{{firstName}}, adding a little context to my last note.\n\nWe work with enterprise app partners as a co-delivery partner, not a vendor hand-off. Our engineers work alongside your team on the cloud infrastructure behind ERP and CRM rollouts, so you can take on larger ERP and CRM transformations without adding permanent headcount.\n\nIs extra technical bandwidth on your radar this quarter?", "stage": "Follow-up 1 sent", "fu": 5}, {"id": "app_m3", "name": "Enterprise apps · Message 3: address brand risk (day 9 to 10)", "group": "Enterprise apps", "body": "{{firstName}}, when I talk to other leaders in the enterprise app space, the biggest hesitation about partnering is usually brand risk.\n\nThat’s a fair concern. Our senior architects work alongside your team, so there’s no blind hand-off and the standard your clients expect stays where it is.\n\nHow does your team handle the technical load when three big software implementations land at once?", "stage": "Follow-up 2 sent", "fu": 4}, {"id": "app_m4", "name": "Enterprise apps · Message 4: leave the door open (day 14)", "group": "Enterprise apps", "body": "I’ll leave it there, {{firstName}}.\n\nIn short: we support your team with the cloud infrastructure behind ERP and CRM rollouts, you keep the client relationship, and you don’t add permanent headcount to do it.\n\nIf a conversation makes sense down the road, I’m happy to pick it up then.", "stage": "Follow-up 2 sent", "fu": 0}, {"id": "auto_cra", "name": "Automation · Connection request A: with a specific detail", "group": "Automation & low-code", "body": "Hi {{firstName}}, {{company}}’s work in {{area}} caught my eye. I’m connecting with a few {{market}} automation practices to swap notes on scaling delivery. Would be good to connect.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "auto_crb", "name": "Automation · Connection request B: without a detail", "group": "Automation & low-code", "body": "Hi {{firstName}}, I’m connecting with a few {{market}} automation practices to swap notes on scaling delivery. Would be good to have you in my network.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "auto_fma", "name": "Automation · First message A: observation-led", "group": "Automation & low-code", "body": "Thanks for connecting, {{firstName}}.\n\nLow-code gets a team a long way, until the custom API work and cloud infrastructure behind it start to matter. We’re a cloud and DevOps team, and we’ve worked on enterprise environments for companies like Ford and Honeywell.\n\nYou own the automation build and the client relationship, and we support the high-code cloud engineering in the background.\n\nDo you usually build those backend integrations in-house, or bring in a technical partner?", "stage": "Initial message sent", "fu": 4}, {"id": "auto_fmb", "name": "Automation · First message B: impact-led", "group": "Automation & low-code", "body": "Thanks for connecting, {{firstName}}.\n\nImagine taking on a bigger automation rollout without hiring cloud engineers for the custom backend.\n\nThat’s what we help automation practices with. You own the build and the client, and our engineers handle the cloud and integration work alongside your team.\n\nIs that something you cover in-house today?", "stage": "Initial message sent", "fu": 4}, {"id": "auto_fmc", "name": "Automation · First message C: personal hook", "group": "Automation & low-code", "body": "Thanks for connecting, {{firstName}}. {{trigger}}\n\nWork like that can reach a point where custom integrations and cloud infrastructure need specialist skills. We support automation practices on that side while you keep the client.\n\nHow do you usually handle it when a rollout needs more backend depth than the team has?", "stage": "Initial message sent", "fu": 4}, {"id": "auto_m2", "name": "Automation · Message 2: add context (day 4 to 5)", "group": "Automation & low-code", "body": "{{firstName}}, adding a little context to my last note.\n\nWe work with automation practices as a co-delivery partner, not a vendor hand-off. Our engineers work alongside your team on the custom backend and cloud work behind automation rollouts, so you can take on larger automation projects without adding permanent headcount.\n\nIs extra technical bandwidth on your radar this quarter?", "stage": "Follow-up 1 sent", "fu": 5}, {"id": "auto_m3", "name": "Automation · Message 3: address brand risk (day 9 to 10)", "group": "Automation & low-code", "body": "{{firstName}}, when I talk to other leaders in the automation space, the biggest hesitation about partnering is usually brand risk.\n\nThat’s a fair concern. Our senior architects work alongside your team, so there’s no blind hand-off and the standard your clients expect stays where it is.\n\nHow does your team handle the technical load when several heavy workflow implementations land at once?", "stage": "Follow-up 2 sent", "fu": 4}, {"id": "auto_m4", "name": "Automation · Message 4: leave the door open (day 14)", "group": "Automation & low-code", "body": "I’ll leave it there, {{firstName}}.\n\nIn short: we support your team with the custom backend and cloud work behind automation rollouts, you keep the client relationship, and you don’t add permanent headcount to do it.\n\nIf a conversation makes sense down the road, I’m happy to pick it up then.", "stage": "Follow-up 2 sent", "fu": 0}, {"id": "data_cra", "name": "Data & AI · Connection request A: with a specific detail", "group": "Data & AI", "body": "Hi {{firstName}}, {{company}}’s work in {{area}} caught my eye. I’m connecting with a few {{market}} data and AI practices to swap notes on scaling delivery. Would be good to connect.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "data_crb", "name": "Data & AI · Connection request B: without a detail", "group": "Data & AI", "body": "Hi {{firstName}}, I’m connecting with a few {{market}} data and AI practices to swap notes on scaling delivery. Would be good to have you in my network.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "data_fma", "name": "Data & AI · First message A: observation-led", "group": "Data & AI", "body": "Thanks for connecting, {{firstName}}.\n\nBuilding an enterprise data platform or deploying custom AI models depends heavily on the cloud infrastructure and DataOps underneath. We’re a cloud and DevOps team, and we’ve worked on enterprise environments for companies like Ford and Honeywell.\n\nYou own the data strategy, the dashboards and the client relationship, and we support the cloud engineering behind them.\n\nDo you usually build that architecture in-house, or bring in a delivery partner?", "stage": "Initial message sent", "fu": 4}, {"id": "data_fmb", "name": "Data & AI · First message B: impact-led", "group": "Data & AI", "body": "Thanks for connecting, {{firstName}}.\n\nImagine taking on a larger data or AI project without hiring cloud and DataOps engineers first.\n\nThat’s what we help data and AI practices with. You own the strategy and the client, and our engineers handle the cloud infrastructure and pipelines alongside your team.\n\nIs that covered in-house for you today, or does it depend on the project?", "stage": "Initial message sent", "fu": 4}, {"id": "data_fmc", "name": "Data & AI · First message C: personal hook", "group": "Data & AI", "body": "Thanks for connecting, {{firstName}}. {{trigger}}\n\nWork like that usually depends on solid cloud infrastructure and DataOps to get models and insights into production. We support data and AI practices on that side while you keep the client.\n\nHow do you usually cover it when a project needs more of that than the team has?", "stage": "Initial message sent", "fu": 4}, {"id": "data_m2", "name": "Data & AI · Message 2: add context (day 4 to 5)", "group": "Data & AI", "body": "{{firstName}}, adding a little context to my last note.\n\nWe work with data and AI practices as a co-delivery partner, not a vendor hand-off. Our engineers work alongside your team on the cloud and data infrastructure behind analytics and AI projects, so you can take on larger data and AI projects without adding permanent headcount.\n\nIs extra technical bandwidth on your radar this quarter?", "stage": "Follow-up 1 sent", "fu": 5}, {"id": "data_m3", "name": "Data & AI · Message 3: address brand risk (day 9 to 10)", "group": "Data & AI", "body": "{{firstName}}, when I talk to other leaders in the data and AI space, the biggest hesitation about partnering is usually brand risk.\n\nThat’s a fair concern. Our senior architects work alongside your team, so there’s no blind hand-off and the standard your clients expect stays where it is.\n\nHow does your team handle the technical load when three heavy data transformation projects land at once?", "stage": "Follow-up 2 sent", "fu": 4}, {"id": "data_m4", "name": "Data & AI · Message 4: leave the door open (day 14)", "group": "Data & AI", "body": "I’ll leave it there, {{firstName}}.\n\nIn short: we support your team with the cloud and data infrastructure behind analytics and AI projects, you keep the client relationship, and you don’t add permanent headcount to do it.\n\nIf a conversation makes sense down the road, I’m happy to pick it up then.", "stage": "Follow-up 2 sent", "fu": 0}, {"id": "sec_cra", "name": "Security · Connection request A: with a specific detail", "group": "Cybersecurity", "body": "Hi {{firstName}}, {{company}}’s work in {{area}} caught my eye. I’m connecting with a few {{market}} cybersecurity practices to swap notes on scaling delivery. Would be good to connect.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "sec_crb", "name": "Security · Connection request B: without a detail", "group": "Cybersecurity", "body": "Hi {{firstName}}, I’m connecting with a few {{market}} cybersecurity practices to swap notes on scaling delivery. Would be good to have you in my network.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "sec_fma", "name": "Security · First message A: observation-led", "group": "Cybersecurity", "body": "Thanks for connecting, {{firstName}}.\n\nRolling out a Zero Trust architecture or a security platform at enterprise scale depends on the cloud and DevOps work underneath it. We’re a cloud and DevOps team, and we’ve worked on enterprise environments for companies like Ford and Honeywell.\n\nYou own the security strategy, the policies and the client relationship, and we support the cloud engineering behind them.\n\nDo you usually build that in-house, or bring in a delivery partner?", "stage": "Initial message sent", "fu": 4}, {"id": "sec_fmb", "name": "Security · First message B: impact-led", "group": "Cybersecurity", "body": "Thanks for connecting, {{firstName}}.\n\nImagine taking on a larger security rollout without hiring cloud and DevSecOps engineers to support it.\n\nThat’s what we help cybersecurity practices with. You own the strategy and the client, and our engineers handle the cloud and DevOps side alongside your team.\n\nIs that covered in-house for you today, or does it depend on the project?", "stage": "Initial message sent", "fu": 4}, {"id": "sec_fmc", "name": "Security · First message C: personal hook", "group": "Cybersecurity", "body": "Thanks for connecting, {{firstName}}. {{trigger}}\n\nWork like that usually needs cloud and DevSecOps depth behind it. We support cybersecurity practices on that side while you keep the client and own the security strategy.\n\nHow do you usually cover it when a rollout needs more of that than the team has?", "stage": "Initial message sent", "fu": 4}, {"id": "sec_m2", "name": "Security · Message 2: add context (day 4 to 5)", "group": "Cybersecurity", "body": "{{firstName}}, adding a little context to my last note.\n\nWe work with cybersecurity practices as a co-delivery partner, not a vendor hand-off. Our engineers work alongside your team on the cloud and DevSecOps side of security rollouts, so you can take on larger security transformations without adding permanent headcount.\n\nIs extra technical bandwidth on your radar this quarter?", "stage": "Follow-up 1 sent", "fu": 5}, {"id": "sec_m3", "name": "Security · Message 3: address brand risk (day 9 to 10)", "group": "Cybersecurity", "body": "{{firstName}}, when I talk to other leaders in the cybersecurity space, the biggest hesitation about partnering is usually brand risk.\n\nThat’s a fair concern. Our senior architects work alongside your team, so there’s no blind hand-off and the standard your clients expect stays where it is.\n\nHow does your team handle the technical load when three big security implementations land at once?", "stage": "Follow-up 2 sent", "fu": 4}, {"id": "sec_m4", "name": "Security · Message 4: leave the door open (day 14)", "group": "Cybersecurity", "body": "I’ll leave it there, {{firstName}}.\n\nIn short: we support your team with the cloud and DevSecOps side of security rollouts, you keep the client relationship, and you don’t add permanent headcount to do it.\n\nIf a conversation makes sense down the road, I’m happy to pick it up then.", "stage": "Follow-up 2 sent", "fu": 0}, {"id": "infra_cra", "name": "Infrastructure · Connection request A: with a specific detail", "group": "Infrastructure & hybrid", "body": "Hi {{firstName}}, {{company}}’s work in {{area}} caught my eye. I’m connecting with a few {{market}} infrastructure partners to swap notes on scaling hybrid delivery. Would be good to connect.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "infra_crb", "name": "Infrastructure · Connection request B: without a detail", "group": "Infrastructure & hybrid", "body": "Hi {{firstName}}, I’m connecting with a few {{market}} infrastructure partners to swap notes on scaling hybrid delivery. Would be good to have you in my network.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "infra_fma", "name": "Infrastructure · First message A: observation-led", "group": "Infrastructure & hybrid", "body": "Thanks for connecting, {{firstName}}.\n\nLarge hardware and storage deployments often need to connect into a hybrid cloud or DevOps environment, and that integration gets complicated quickly. We’re a cloud and DevOps team, and we’ve worked on enterprise environments for companies like Ford and Honeywell.\n\nYou own the hardware deployment and the client relationship, and we support the cloud engineering that ties it together.\n\nDo you usually build those hybrid architectures in-house, or bring in a delivery partner?", "stage": "Initial message sent", "fu": 4}, {"id": "infra_fmb", "name": "Infrastructure · First message B: impact-led", "group": "Infrastructure & hybrid", "body": "Thanks for connecting, {{firstName}}.\n\nImagine winning a larger compute or storage refresh without having to hire cloud architects for the hybrid side.\n\nThat’s what we help infrastructure partners with. You own the hardware and the client, and our engineers handle multi-cloud connectivity, containerization and cloud disaster recovery alongside your team.\n\nIs that covered in-house for you today, or does it depend on the deal?", "stage": "Initial message sent", "fu": 4}, {"id": "infra_fmc", "name": "Infrastructure · First message C: personal hook", "group": "Infrastructure & hybrid", "body": "Thanks for connecting, {{firstName}}. {{trigger}}\n\nWork like that often needs hybrid cloud, containerization and DevOps skills alongside the hardware. We support infrastructure partners on that side while you keep the client.\n\nHow do you usually cover it when a deal needs more cloud depth than the team has?", "stage": "Initial message sent", "fu": 4}, {"id": "infra_m2", "name": "Infrastructure · Message 2: add context (day 4 to 5)", "group": "Infrastructure & hybrid", "body": "{{firstName}}, adding a little context to my last note.\n\nWe work with infrastructure partners as a co-delivery partner, not a vendor hand-off. Our engineers work alongside your team on the hybrid cloud side of infrastructure deployments, so you can take on larger hybrid infrastructure deals without adding permanent headcount.\n\nIs extra technical bandwidth on your radar this quarter?", "stage": "Follow-up 1 sent", "fu": 5}, {"id": "infra_m3", "name": "Infrastructure · Message 3: address brand risk (day 9 to 10)", "group": "Infrastructure & hybrid", "body": "{{firstName}}, when I talk to other leaders in the infrastructure space, the biggest hesitation about partnering is usually brand risk.\n\nThat’s a fair concern. Our senior architects work alongside your team, so there’s no blind hand-off and the standard your clients expect stays where it is.\n\nHow does your team handle the technical load when three hardware deployments need hybrid cloud integration at the same time?", "stage": "Follow-up 2 sent", "fu": 4}, {"id": "infra_m4", "name": "Infrastructure · Message 4: leave the door open (day 14)", "group": "Infrastructure & hybrid", "body": "I’ll leave it there, {{firstName}}.\n\nIn short: we support your team with the hybrid cloud side of infrastructure deployments, you keep the client relationship, and you don’t add permanent headcount to do it.\n\nIf a conversation makes sense down the road, I’m happy to pick it up then.", "stage": "Follow-up 2 sent", "fu": 0}, {"id": "work_cra", "name": "Workplace · Connection request A: with a specific detail", "group": "Modern workplace", "body": "Hi {{firstName}}, {{company}}’s work in {{area}} caught my eye. I’m connecting with a few {{market}} modern workplace practices to swap notes on scaling delivery. Would be good to connect.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "work_crb", "name": "Workplace · Connection request B: without a detail", "group": "Modern workplace", "body": "Hi {{firstName}}, I’m connecting with a few {{market}} modern workplace practices to swap notes on scaling delivery. Would be good to have you in my network.", "stage": "Connection request sent", "fu": 3, "limit": 200}, {"id": "work_fma", "name": "Workplace · First message A: observation-led", "group": "Modern workplace", "body": "Thanks for connecting, {{firstName}}.\n\nLarge digital workplace rollouts bring tenant migrations, identity management and cloud infrastructure with them, and that side adds up quickly. We’re a cloud and DevOps team, and we’ve worked on enterprise environments for companies like Ford and Honeywell.\n\nYou own the workplace strategy, user adoption and the client relationship, and we support the backend cloud engineering.\n\nDo you usually handle those integrations in-house, or bring in a delivery partner?", "stage": "Initial message sent", "fu": 4}, {"id": "work_fmb", "name": "Workplace · First message B: impact-led", "group": "Modern workplace", "body": "Thanks for connecting, {{firstName}}.\n\nImagine taking on a larger Microsoft 365 or workplace transformation without hiring cloud and identity engineers first.\n\nThat’s what we help modern workplace practices with. You own the strategy, the adoption and the client, and our engineers handle the backend cloud work alongside your team.\n\nIs that covered in-house for you today, or does it depend on the project?", "stage": "Initial message sent", "fu": 4}, {"id": "work_fmc", "name": "Workplace · First message C: personal hook", "group": "Modern workplace", "body": "Thanks for connecting, {{firstName}}. {{trigger}}\n\nWork like that usually needs cloud, identity and DevOps depth behind the scenes. We support modern workplace practices on that side while you keep the client.\n\nHow do you usually cover it when a rollout needs more of that than the team has?", "stage": "Initial message sent", "fu": 4}, {"id": "work_m2", "name": "Workplace · Message 2: add context (day 4 to 5)", "group": "Modern workplace", "body": "{{firstName}}, adding a little context to my last note.\n\nWe work with modern workplace practices as a co-delivery partner, not a vendor hand-off. Our engineers work alongside your team on the cloud and identity side of workplace rollouts, so you can take on larger workplace transformations without adding permanent headcount.\n\nIs extra technical bandwidth on your radar this quarter?", "stage": "Follow-up 1 sent", "fu": 5}, {"id": "work_m3", "name": "Workplace · Message 3: address brand risk (day 9 to 10)", "group": "Modern workplace", "body": "{{firstName}}, when I talk to other leaders in the modern workplace space, the biggest hesitation about partnering is usually brand risk.\n\nThat’s a fair concern. Our senior architects work alongside your team, so there’s no blind hand-off and the standard your clients expect stays where it is.\n\nHow does your team handle the technical load when three big digital workplace deployments need cloud integration at the same time?", "stage": "Follow-up 2 sent", "fu": 4}, {"id": "work_m4", "name": "Workplace · Message 4: leave the door open (day 14)", "group": "Modern workplace", "body": "I’ll leave it there, {{firstName}}.\n\nIn short: we support your team with the cloud and identity side of workplace rollouts, you keep the client relationship, and you don’t add permanent headcount to do it.\n\nIf a conversation makes sense down the road, I’m happy to pick it up then.", "stage": "Follow-up 2 sent", "fu": 0}, {"id": "obj_1", "name": "Reply · We keep everything in-house", "group": "Replies to objections", "body": "That makes sense, {{firstName}}. Keeping delivery in-house protects both quality and margin.\n\nWe’re not set up to replace your core team. We help in the gaps where a full-time hire doesn’t make sense, like FinOps or complex Kubernetes work that comes and goes with the pipeline.\n\nIf a large enterprise RFP landed tomorrow and needed that, how would your team cover it?"}, {"id": "obj_2", "name": "Reply · We already have backend partners", "group": "Replies to objections", "body": "Good to hear, {{firstName}}. A reliable bench makes scaling much easier.\n\nWe’re not trying to replace your existing contractors for standard overflow. We usually get involved when a project needs more depth, like an enterprise-level multi-cloud build similar to work we’ve done for Honeywell.\n\nAre your current partners comfortable with that kind of project, or do they mainly cover standard infrastructure?"}, {"id": "obj_3", "name": "Reply · We’re not seeing big deals right now", "group": "Replies to objections", "body": "That’s fair, {{firstName}}, and I don’t want to push anything before there’s a real need.\n\nSome MSPs we speak with use this as a way to move upmarket. They bid on larger enterprise projects knowing there’s architecture depth behind them, without taking on headcount first.\n\nIf it’s useful, I can send a short overview of what we cover, so you have it ready when the right project comes up."}, {"id": "obj_4", "name": "Reply · Partnering is too risky for our brand", "group": "Replies to objections", "body": "That’s the right thing to worry about, {{firstName}}. Your brand is what your clients are buying.\n\nThat’s why we work inside your systems and your SLAs, and our senior architects stay hands-on in the delivery. Nothing gets handed off and left.\n\nIf it helps, I can share how we set up governance on co-delivery work."}, {"id": "obj_5", "name": "Reply · Can you send some information?", "group": "Replies to objections", "body": "Of course, {{firstName}}. I’ll send a short overview of what we do and how the co-delivery model works.\n\nIs there an area you’d like it to focus on, like migrations, Kubernetes or cost optimization?"}, {"id": "obj_6", "name": "Reply · That’s not something we offer", "group": "Replies to objections", "body": "Thanks for letting me know, {{firstName}}, and no problem at all.\n\nIf your team’s focus ever expands into cloud or DevOps delivery, or a client asks for it, feel free to reach out here.\n\nAll the best with the work at {{company}}."}, {"id": "obj_7", "name": "Final message · no reply after the full sequence", "group": "Replies to objections", "body": "Hi {{firstName}}, I know how busy delivery leads are, so I won’t keep filling your inbox.\n\nIf you ever hit a point where specialist cloud capacity is the bottleneck, or you want to take on larger projects without adding headcount first, feel free to reach out here.\n\nAll the best to you and the team."}, {"id": "disc_1", "name": "Discovery · Capacity and margin", "group": "Discovery questions", "body": "When a large migration lands, do you have a dedicated project team for it, or do your senior engineers get pulled off the managed services desk?"}, {"id": "disc_2", "name": "Discovery · Scope creep", "group": "Discovery questions", "body": "I see {{company}} does a lot of [Azure / AWS] migrations. When a lift-and-shift turns into refactoring or containerization halfway through, is that easy for your team to pivot to, or does it affect the timeline?"}, {"id": "disc_3", "name": "Discovery · Cloud costs after migration", "group": "Discovery questions", "body": "Cloud cost pushback after a migration seems to come up a lot with MSPs lately. Does your team have the time for deeper cost work, or is the focus mostly on getting the environment deployed and stable?"}, {"id": "disc_4", "name": "Discovery · Bidding on bigger work", "group": "Discovery questions", "body": "If a client asked you to lead a large multi-cloud or data and AI rollout, would you bid with your current team, or pass to avoid the delivery risk?"}, {"id": "hook_1", "name": "Hook · Recent win", "group": "Hook lines", "body": "Saw {{company}}’s recent [project / win / award]. Nice work."}, {"id": "hook_2", "name": "Hook · Role", "group": "Hook lines", "body": "As {{role}} at {{company}}, matching technical capacity to project demand probably takes a lot of juggling."}, {"id": "hook_3", "name": "Hook · Niche", "group": "Hook lines", "body": "Noticed {{company}} has been doing a lot of [specific tech / industry] work lately."}, {"id": "hook_4", "name": "Hook · Hiring", "group": "Hook lines", "body": "Noticed {{company}} is hiring a [cloud / DevOps role], so there’s probably a busy pipeline ahead."}, {"id": "pow_1", "name": "Power line · Delivery capacity decides which projects an…", "group": "Power lines", "body": "Delivery capacity decides which projects an MSP can say yes to."}, {"id": "pow_2", "name": "Power line · A bigger project shouldn’t have to…", "group": "Power lines", "body": "A bigger project shouldn’t have to become a hiring decision."}, {"id": "pow_3", "name": "Power line · Say yes to the project your…", "group": "Power lines", "body": "Say yes to the project your team might not have the headcount for."}, {"id": "pow_4", "name": "Power line · You keep the client. We support…", "group": "Power lines", "body": "You keep the client. We support the delivery."}, {"id": "pow_5", "name": "Power line · Capacity when the project needs it,…", "group": "Power lines", "body": "Capacity when the project needs it, not on payroll all year."}, {"id": "pow_6", "name": "Power line · Often it isn’t clients an MSP…", "group": "Power lines", "body": "Often it isn’t clients an MSP lacks. It’s delivery bandwidth."}, {"id": "pow_7", "name": "Power line · Win the bigger deal first. Hire…", "group": "Power lines", "body": "Win the bigger deal first. Hire for it later, or not at all."}, {"id": "pow_8", "name": "Power line · No blind hand-off. Our senior architects…", "group": "Power lines", "body": "No blind hand-off. Our senior architects stay hands-on."}, {"id": "ai_1", "name": "AI prompt · connection note (3 options)", "group": "AI prompts", "body": "ROLE\nYou are a B2B social-selling strategist writing LinkedIn connection notes for technology decision-makers. The goal is to get the connection accepted and make a reply easy. It is not to pitch.\nHARD RULES\n- Maximum 200 characters including spaces. Report the exact count for each option.\n- Use only the facts in the INPUT block. Never invent details about their post, company or results. If the trigger is weak or missing, say so and tell me what to look up.\n- No emojis, hashtags, links, sign-off or product names.\n- No meeting ask. At most one question.\n- Plain words, short sentences and contractions. Write like a peer, not a salesperson. No grammatical errors.\n- Banned: hope this finds you well, passionate, impressed, synergy, game-changer, leverage, pick your brain, quick chat, touch base, amazing, incredible, mutual connections, love what you’re doing.\nSTRUCTURE\n1. Open with the trigger in plain words. Do not start with \"I saw your post\".\n2. Add one useful observation, or a clear reason for connecting.\n3. Optional: one easy question about their view.\nWRITE THREE OPTIONS WITH DIFFERENT MECHANISMS\nA. Direct: trigger, reason for connecting, short close.\nB. Insight-led: trigger plus one observation tied to it.\nC. Peer: a shared problem and an offer to swap notes. Claim no expertise.\nOUTPUT\nFor each option: the note, the exact character count, and one line on why it should work. Then name the best pick and flag any weak or missing input.\nINPUT\nProspect (name, title, company, country):\nTrigger (what, when, where; paste the text if it is a post):\nWhy it matters to them (mark guesses as \"guess\"):\nSender: [your name], Transcloud Labs\nWhat we do: AWS, Azure and Google Cloud, cloud infrastructure, DevOps, Kubernetes, cloud cost optimization, migration, modernization, AI/ML infrastructure\nPartnership model: we support an MSP or IT service provider’s cloud and DevOps delivery while they keep the client relationship\nProof point (optional):"}, {"id": "ai_2", "name": "AI prompt · first message after they accept (3 options plus a follow-up)", "group": "AI prompts", "body": "ROLE\nYou are a B2B sales strategist writing first LinkedIn messages that earn a reply. The goal is a reply and a next step, not a close.\nHARD RULES\n- 250 to 500 characters. Report the exact count for each option.\n- Use only the facts in the INPUT block. Never invent details. If an input is weak or missing, tell me instead of writing around it.\n- No links, attachments, emojis or sign-off. Exactly one question.\n- Do not ask for a call. Ask for their view, or offer to send something I can actually send.\n- Plain words, short sentences and contractions. Sound like a peer. No grammatical errors.\n- Banned: hope this finds you well, I’d love to, pick your brain, quick chat, touch base, synergy, game-changer, leverage, revolutionary, amazing, incredible, just following up.\nTRIGGER\nBegin your output with: \"Trigger used: (type) - (the fact)\". Pick the strongest in this order: a post from the last 30 days, a new role (last 6 months), company news (last 90 days), a hiring signal, one specific company detail. Never compliment. If nothing is usable, say so and tell me what to look up.\nSTRUCTURE\n1. Context line: the trigger, or a half-sentence bridge to my connection note if I sent one.\n2. One power line: a short, plain observation about the problem. Not a claim about us.\n3. One sentence on what we do, as the outcome for someone with their problem.\n4. One question about their situation.\nOPTIONS\nA. Observation-led: open with the power line.\nB. Impact-led: open with \"Imagine ...\" and the outcome.\nC. Question-led: open with the diagnostic question.\nOUTPUT\nFor each option: the message, the exact character count, and one line on why it should work. Then a follow-up for 4 to 5 days of silence that adds new value, not \"bumping this up\". Then your pick and any weak input.\nINPUT\nProspect (name, title, company):\nWhat I know (post, role change, company news, hiring, what they sell, size):\nWhat they are likely trying to solve (mark guesses as \"guess\"):\nNote sent? YES (paste it) / NO\nDid they reply or engage? no / yes (paste it)\nDays since they accepted:\nSender and company: [your name], Transcloud Labs\nWhat we do, as an outcome: you keep the client relationship, we support the cloud and DevOps delivery\nProof point (or \"none\"):"}];
let db = loadDB();
let currentPage = "overview";
let dragLeadId = null;
let editingTemplateId = null;
let prospectsReturnState = {scrollY:0, search:"", stage:"", region:""};
let accountCompanyFilter = "";
function fixStage(s){const t=String(s||"").trim().toLowerCase();if(!t)return "New lead";const hit=STAGES.find(x=>x.toLowerCase()===t);if(hit)return hit;return {"new":"New lead","cold":"New lead","lead":"New lead","pending":"Connection request sent","contacted":"Initial message sent"}[t]||s}
function normCo(n){return String(n||"").toLowerCase().replace(/\s*\([^)]*\)\s*/g," ").replace(/\b(proprietary limited|proprietary|pty ltd|pty|ltd|limited|inc|llc|llp|gmbh|corporation|corp|plc|pvt|est|co|company)\b\.?/g," ").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()}
function repairLeads(d){
 const ri={n:0,stage:0,linked:0,cls:0,country:0},keys=d.companies.map(c=>[normCo(c.name),c]),now=new Date().toISOString();
 d.leads.forEach(l=>{
  let ch=false;const st=fixStage(l.stage);if(st!==l.stage){l.stage=st;ri.stage++;ch=true}
  if(l.region){const cn=normCountry(l.region);if(cn&&cn!==l.region){l.region=cn;ri.country++;ch=true}}
  const p=normCo(l.company),hit=p&&(keys.find(k=>k[0]===p)||keys.find(k=>k[0].length>=4&&(p.startsWith(k[0]+" ")||k[0].startsWith(p+" ")))),rec=hit?hit[1]:null;
  if(rec){
   const bulk=!l.ecosystem||/^Apollo/.test(l.source||"");
   if(l.company!==rec.name){l.company=rec.name;ri.linked++;ch=true}
   if(rec.ecosystem&&bulk&&l.ecosystem!==rec.ecosystem){l.ecosystem=rec.ecosystem;ri.cls++;ch=true}
   if(rec.segment&&bulk&&l.segment!==rec.segment){l.segment=rec.segment;ch=true}
   if(!l.region&&rec.country){l.region=rec.country;ch=true}
  }
  if(ch){l.updatedAt=now;ri.n++}
 });
 d.companies.forEach(c=>{if(c&&c.country){const cn=normCountry(c.country);if(cn&&cn!==c.country){c.country=cn;c.updatedAt=now;ri.country++}}});
 repairInfo=ri;
}
function normalizeDB(d){
 d=d||{};
 const out={leads:Array.isArray(d.leads)?d.leads:[],activities:Array.isArray(d.activities)?d.activities:[],companies:Array.isArray(d.companies)?d.companies:[],templates:Array.isArray(d.templates)&&d.templates.length?d.templates:DEFAULT_TEMPLATES.map(x=>({...x})),settings:d.settings||{sender:""}};
 if(!out.settings.playbookV1){const have=new Set(out.templates.map(t=>t.id));PLAYBOOK.forEach(t=>{if(!have.has(t.id))out.templates.push({...t})});out.settings.playbookV1=true}
 out.templates.forEach(t=>{if(/_m4$/.test(t.id)&&t.stage==="Follow-up 2 sent")t.stage="Follow-up 3 sent";if(t.id==="obj_7"&&!t.stage){t.stage="Follow-up 4 sent";t.fu=0}});
 {const sd=out.settings.seeded=out.settings.seeded||[];EXTRA_TEMPLATES.forEach(t=>{if(!sd.includes(t.id)){if(!out.templates.some(x=>x.id===t.id))out.templates.push({...t});sd.push(t.id)}})}
 repairLeads(out);
 return out;
}
function loadDB(){let d=null;try{const raw=localStorage.getItem(KEY);if(raw)d=JSON.parse(raw)}catch(e){}return normalizeDB(d)}
function saveDB(){db.leads.forEach(l=>{l.market=ctry(l.region).dem||"";l.stage=fixStage(l.stage)});stamp();if(CAMP.active)localStorage.setItem(DB_CAMP_KEY,CAMP.active.id);localStorage.setItem(KEY,JSON.stringify(db));schedSync();campIndexSoon();const si=document.getElementById("saveIndicator");if(si)si.textContent="Saved just now";renderAll();}
function uid(){return "p_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,7)}
function today(){const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function initials(l){return ((l.firstName||"?")[0]+(l.lastName||"")[0]).toUpperCase()}
function fullName(l){return [l.firstName,l.lastName].filter(Boolean).join(" ")}
function toast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200)}
function addActivity(leadId,type,detail){
 const lead=db.leads.find(x=>x.id===leadId);
 db.activities.unshift({id:uid(),leadId,type,detail,at:new Date().toISOString(),name:lead?fullName(lead):"Prospect"});
}
function stageClass(stage){if(["Qualified","Meeting booked","Replied"].includes(stage))return "green";if(["Not interested","Disqualified"].includes(stage))return "red";if(["Connection request sent","Initial message sent","Follow-up 1 sent","Follow-up 2 sent"].includes(stage))return "blue";if(stage==="Nurture")return "amber";return ""}
function stagePill(stage){return `<span class="pill" style="--c:${sc(stage)}">${esc(stage)}</span>`}
function setStageOptions(){
 const opts=STAGES.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join("");
 document.getElementById("leadStage").innerHTML=opts;
 document.getElementById("stageFilter").innerHTML='<option value="">All stages</option>'+opts;
 const so='<option value="">Not set</option>'+SEGS.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join("");["segment","coSegment","pasteSegment"].forEach(id=>document.getElementById(id).innerHTML=so);
 const ce='<option value="">Not set</option>'+CLASSES.map(c=>`<option>${esc(c.k)}</option>`).join("");["ecosystem","coEcosystem"].forEach(id=>document.getElementById(id).innerHTML=ce);
 document.getElementById("classFilter").innerHTML='<option value="">All classifications</option>'+CLASSES.map(c=>`<option>${esc(c.k)}</option>`).join("");
 document.getElementById("accClass").innerHTML='<option value="">All classifications</option>'+CLASSES.map(c=>`<option>${esc(c.k)}</option>`).join("");
 document.getElementById("composeSeg").innerHTML=SEGS.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join("");
 document.getElementById("countryList").innerHTML=COUNTRIES.map(c=>`<option value="${esc(c.name)}">`).join("");
}
function navigate(page){
 currentPage=page;
 document.querySelectorAll("[id^=page-]").forEach(e=>e.classList.add("hidden"));
 document.getElementById("page-"+page).classList.remove("hidden");
 document.querySelectorAll(".nav [data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 const meta={
 today:["Today",greeting(),"Everything you need to do next, in one place."],overview:["More","Dashboard","A clear view of your LinkedIn outreach pipeline."],
 accounts:["Workspace","Companies","Every company once, with its people, lists and outreach progress."],
 prospects:["Workspace","People","Manage people, lists, messages and follow-ups."],
 funnel:["Pipeline","Sales funnel","Move prospects through each stage of your outreach process."],
 composer:["Outreach","Message studio","Create personalised drafts and log the messages you send."],
 activity:["Workspace","Activity log","A timeline of what has happened across your prospects."],
 campaigns:["Campaigns","All campaigns","Every campaign is its own folder with its own people, companies and backups."]
 }[page];
 document.getElementById("eyebrow").textContent=meta[0];document.getElementById("pageTitle").textContent=meta[1];document.getElementById("pageSubtitle").textContent=meta[2];
 if(page==="composer")refreshComposerLeadOptions();
 if(page==="prospects"){setTimeout(()=>window.scrollTo(0,prospectsReturnState.scrollY||0),0)}
 renderAll();
}
function renderStats(){
 const total=db.leads.length,newN=db.leads.filter(l=>l.stage==="New lead").length,connected=db.leads.filter(l=>["Connected","Initial message sent","Follow-up 1 sent","Follow-up 2 sent","Follow-up 3 sent","Follow-up 4 sent","Replied","Qualified","Meeting booked","Nurture"].includes(l.stage)).length;
 const meetings=db.leads.filter(l=>l.stage==="Meeting booked").length,replied=db.leads.filter(l=>["Replied","Qualified","Meeting booked"].includes(l.stage)).length;
 const sent=db.activities.filter(a=>a.type==="Message sent").length,wk=weekCount(a=>a.type==="Message sent");
 const stats=[["Prospects",total,total?newN+" new, not contacted yet":"All contacts in your workspace","◎"],["Connected",connected,total?Math.round(connected/total*100)+"% of prospects":"Awaiting first connections","↔"],["Messages sent",sent,wk+" in the last 7 days","✉"],["Replies and meetings",replied,meetings+" meetings booked","▣"]];
 document.getElementById("stats").innerHTML=stats.map(s=>`<div class="panel stat"><div class="stat-top"><span>${s[0]}</span><span class="stat-icon">${SV({"◎":"users","↔":"link","✉":"send","▣":"reply"}[s[3]])}</span></div><div class="stat-value">${s[1]}</div><div class="stat-foot">${s[2]}</div></div>`).join("");
 renderBackup();renderCountries();renderClasses();refreshBadges();
}
function renderPipeline(){
 const counts=STAGES.map(s=>[s,db.leads.filter(l=>l.stage===s).length]).filter(x=>x[1]),max=Math.max(1,...counts.map(x=>x[1]));
 document.getElementById("pipelineBars").innerHTML=counts.length?`<div class="ribbon">${counts.map(([s,n])=>`<i title="${esc(s)}: ${n}" style="flex:${n};background:${sc(s)}"></i>`).join("")}</div>`+counts.map(([s,n])=>`<div class="pipeline-row"><span>${esc(s)}</span><div class="pipeline-track"><div class="pipeline-fill" style="width:${n/max*100}%;background:${sc(s)}"></div></div><span class="pipeline-num">${n}</span></div>`).join(""):'<div class="empty"><b>Your pipeline is empty</b>Add prospects to see funnel activity here.</div>';
}
function renderDue(){
 const due=db.leads.filter(l=>l.nextFollowup&&!["Meeting booked","Not interested","Disqualified","No reply"].includes(l.stage)).sort((a,b)=>a.nextFollowup.localeCompare(b.nextFollowup)).slice(0,6);
 document.getElementById("dueList").innerHTML=due.length?due.map(l=>`<div class="due-item"><span class="due-dot"></span><div class="due-content"><b>${esc(fullName(l))} · ${esc(l.company)}</b><span>${esc(l.stage)}</span></div><span class="due-date">${l.nextFollowup<today()?"Overdue":l.nextFollowup===today()?"Today":esc(l.nextFollowup)}</span><button class="btn small" data-message="${esc(l.id)}">Message</button></div>`).join(""):'<div class="empty"><b>Nothing due</b>Follow-up dates will appear here.</div>';
}
function activityMarkup(a){
 const icons={"Prospect added":"＋","Stage changed":"⇥","Message sent":"✉","Follow-up scheduled":"◷","Prospect updated":"✎","Prospect deleted":"×","Reply logged":"↩","Meeting booked":"▣","Email sent":"✉"};
 return `<div class="activity-row"><div class="activity-icon">${icons[a.type]||"·"}</div><div><b>${esc(a.name||"Prospect")} · ${esc(a.type)}</b><p>${esc(a.detail||"")}</p></div><time>${new Date(a.at).toLocaleString()}</time></div>`;
}
function renderActivity(){
 const items=db.activities;
 document.getElementById("activityList").innerHTML=items.map(activityMarkup).join("");
 document.getElementById("activityEmpty").classList.toggle("hidden",items.length>0);
 document.getElementById("recentActivity").innerHTML=items.slice(0,4).map(activityMarkup).join("")||'<div class="empty"><b>No activity yet</b>Start adding prospects to build your history.</div>';
}
function renderProspects(){
 const q=(document.getElementById("searchInput")?.value||"").toLowerCase();
 const sf=document.getElementById("stageFilter")?.value||"",rf=document.getElementById("regionFilter")?.value||"",lf=document.getElementById("listFilter")?.value||"",cf=document.getElementById("classFilter")?.value||"";
 const list=db.leads.filter(l=>(!q||[fullName(l),l.company,l.role,l.notes,l.trigger,l.region,l.tags,l.area,l.ecosystem].join(" ").toLowerCase().includes(q))&&(!sf||l.stage===sf)&&(!rf||l.region===rf)&&(!lf||tagsOf(l).includes(lf))&&(!cf||l.ecosystem===cf));
 document.getElementById("prospectCount").textContent=`${list.length} of ${db.leads.length} prospects`;
 document.getElementById("prospectRows").innerHTML=list.map(l=>`<tr data-row="${esc(l.id)}" class="clickrow">
 <td><div class="person"><div class="avatar" style="${avStyle(l)}">${esc(initials(l))}</div><div><b>${esc(fullName(l))}</b><span>${esc(l.role||"Role not added")}</span></div></div></td>
 <td><div class="company-cell"><button class="quick-link" data-account="${esc(l.company)}">${esc(l.company)}</button><span>${l.ecosystem?classPill(l.ecosystem)+" ":""}${esc([l.source,...tagsOf(l)].filter(Boolean).join(" · "))}</span></div></td>
 <td>${l.region?chip(l.region)+" "+esc(l.region):"—"}</td>
 <td><select class="stage-select" data-stage-for="${esc(l.id)}">${STAGES.map(s=>`<option ${s===l.stage?"selected":""}>${esc(s)}</option>`).join("")}</select></td>
 <td>${nextStepHtml(l)}</td>
 <td><div class="row-actions"><button class="btn small" data-open-person="${esc(l.id)}">Open</button><button class="link-button" data-message="${esc(l.id)}">Message</button><button class="link-button" data-delete="${esc(l.id)}">Delete</button></div></td>
 </tr>`).join("");
 document.getElementById("prospectEmpty").classList.toggle("hidden",list.length>0);
 const regions=[...new Set(db.leads.map(l=>l.region).filter(Boolean))].sort();
 const rfEl=document.getElementById("regionFilter"),old=rfEl.value;
 rfEl.innerHTML='<option value="">All countries</option>'+regions.map(r=>`<option value="${esc(r)}">${esc(r)}</option>`).join("");
 rfEl.value=regions.includes(old)?old:"";
 const lists=[...new Set([...db.leads.flatMap(tagsOf),...db.companies.flatMap(tagsOf)])].sort(),lfEl=document.getElementById("listFilter"),lo=lfEl.value;
 lfEl.innerHTML='<option value="">All lists</option>'+lists.map(x=>`<option>${esc(x)}</option>`).join("");lfEl.value=lists.includes(lo)?lo:"";
}
function renderAccounts(){
 const q=(document.getElementById("accountSearch")?.value||"").toLowerCase();
 const sort=document.getElementById("accountSort")?.value||"name";
 const map=new Map();
 db.companies.forEach(c=>map.set(c.name.trim().toLowerCase(),{name:c.name.trim(),leads:[],co:c}));
 db.leads.forEach(l=>{const key=(l.company||"Unknown company").trim().toLowerCase();if(!map.has(key))map.set(key,{name:(l.company||"Unknown company").trim(),leads:[]});map.get(key).leads.push(l)});
 let accounts=[...map.values()].filter(a=>!q||a.name.toLowerCase().includes(q)||a.leads.some(l=>[l.notes,l.tags].join(" ").toLowerCase().includes(q))||(a.co&&[a.co.tags,a.co.industry,a.co.country,a.co.notes,a.co.ecosystem,a.co.vendor].join(" ").toLowerCase().includes(q)));
 const _ac=document.getElementById("accClass").value;if(_ac)accounts.splice(0,accounts.length,...accounts.filter(a=>(a.co&&a.co.ecosystem===_ac)||(!a.co&&a.leads.some(l=>l.ecosystem===_ac))));accounts.sort((a,b)=>sort==="contacts"?b.leads.length-a.leads.length:sort==="active"?b.leads.filter(l=>l.stage!=="New lead").length-a.leads.filter(l=>l.stage!=="New lead").length:a.name.localeCompare(b.name));
 document.getElementById("accountCount").textContent=`${accounts.length} companies · ${accounts.reduce((n,a)=>n+a.leads.length,0)} people`;
 document.getElementById("accountCards").innerHTML=accounts.map(a=>{
  const contacted=a.leads.filter(l=>! ["New lead","Disqualified","Not interested"].includes(l.stage)).length;
  const meetings=a.leads.filter(l=>l.stage==="Meeting booked").length;
  const contacts=a.leads.slice().sort((x,y)=>fullName(x).localeCompare(fullName(y))).map(l=>`<div class="account-person"><div><b>${esc(fullName(l))}</b> <span>· ${esc(l.role||"Role not added")}</span></div><button class="quick-link" data-account-message="${esc(l.id)}">Message</button></div>`).join("");
  return `<article class="account-card"><h3>${esc(a.name)}</h3><div class="account-sub">${a.leads.length} contact${a.leads.length===1?"":"s"} · ${accSub(a)}</div><div class="account-metrics"><span class="pill blue">${contacted} contacted</span><span class="pill green">${meetings} meetings</span><span class="pill">${a.leads.filter(l=>l.stage==="New lead").length} new</span></div>${a.co&&a.co.tags?`<div class="account-metrics">${tagsOf(a.co).map(x=>`<span class="pill">${esc(x)}</span>`).join("")}</div>`:""}${a.leads.some(l=>l.stage==="New lead")?`<div class="account-metrics"><span class="pill" style="--c:#4251f5">${a.leads.filter(l=>l.stage==="New lead").length} new</span></div>`:""}${a.co&&a.co.ecosystem?`<div class="account-metrics">${classPill(a.co.ecosystem)}${a.co.vendor?`<span class="pill">${esc(a.co.vendor)}</span>`:""}</div>`:""}${a.co&&a.co.notes?`<p class="helper" style="margin:0 0 10px">${esc(a.co.notes)}</p>`:""}<div class="account-people">${contacts}</div><div style="display:flex;gap:7px;margin-top:12px"><button class="btn small" data-view-account="${esc(a.name)}">View contacts</button><button class="btn small" data-add-account="${esc(a.name)}"><svg class='i'><use href='#i-plus'/></svg> Add person</button><button class="btn small" data-edit-company="${esc(a.name)}">${a.co?"Edit":"Save"} company</button></div></article>`;
 }).join("");
 document.getElementById("accountEmpty").classList.toggle("hidden",accounts.length>0);
}
function renderBoard(){
 const board=document.getElementById("board");
 document.getElementById("boardTotal").textContent=`${db.leads.length} prospects`;
 board.innerHTML=ACTIVE_BOARD.map(stage=>{
  const leads=db.leads.filter(l=>l.stage===stage);
  return `<div class="board-col" data-drop-stage="${esc(stage)}" style="--c:${sc(stage)}"><div class="board-title"><span>${esc(stage)}</span><span class="board-count">${leads.length}</span></div>
  ${leads.map(l=>`<div class="lead-card" draggable="true" data-drag-lead="${esc(l.id)}"><b>${esc(fullName(l))}</b><small>${esc(l.company)}${l.role?" · "+esc(l.role):""}</small><div class="card-meta"><span>${l.nextFollowup?"◷ "+esc(l.nextFollowup):"No follow-up"}</span><button class="link-button" data-message="${esc(l.id)}">Draft ↗</button></div></div>`).join("")||'<div class="empty" style="padding:20px 4px">Drop a prospect here</div>'}</div>`;
 }).join("");
}
function renderAll(){
 renderStats();renderPipeline();renderDue();renderProspects();renderAccounts();renderBoard();renderActivity();renderToday();renderCampaigns();
}
function openModal(id){document.getElementById(id).classList.add("show")}
function closeModal(id){document.getElementById(id).classList.remove("show")}
function openLeadModal(lead=null){
 document.getElementById("leadForm").reset();
 document.getElementById("leadId").value=lead?.id||"";
 document.getElementById("leadModalTitle").textContent=lead?"Edit prospect":"Add prospect";
 const fields={firstName:"firstName",lastName:"lastName",company:"company",role:"role",linkedin:"linkedin",email:"email",region:"region",source:"source",stage:"leadStage",nextFollowup:"nextFollowup",trigger:"trigger",notes:"notes",segment:"segment",area:"area",tags:"tags",ecosystem:"ecosystem"};
 Object.entries(fields).forEach(([k,id])=>document.getElementById(id).value=lead?.[k]??(k==="stage"?"New lead":""));
 openModal("leadModal");
}
function editLead(id){const l=db.leads.find(x=>x.id===id);if(l)openLeadModal(l)}
document.getElementById("leadForm").addEventListener("submit",e=>{
 e.preventDefault();
 const id=document.getElementById("leadId").value;
 const read=k=>document.getElementById(k).value.trim();
 const values={firstName:read("firstName"),lastName:read("lastName"),company:read("company"),role:read("role"),linkedin:cleanLinkedIn(read("linkedin")),email:read("email"),region:normCountry(read("region")),source:read("source"),stage:read("leadStage"),nextFollowup:read("nextFollowup"),trigger:read("trigger"),area:read("area"),segment:read("segment"),ecosystem:read("ecosystem"),tags:read("tags"),notes:read("notes")};
 if(!values.firstName||!values.company)return;
 let lead;
 if(id){lead=db.leads.find(x=>x.id===id);const oldStage=lead.stage;Object.assign(lead,values, {updatedAt:new Date().toISOString()});if(oldStage!==lead.stage)addActivity(id,"Stage changed",`${oldStage} → ${lead.stage}`);else addActivity(id,"Prospect updated","Prospect details updated");}
 else{lead={id:uid(),...values,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};db.leads.unshift(lead);addActivity(lead.id,"Prospect added",`${lead.company} added to the pipeline`);}
 closeModal("leadModal");saveDB();toast(id?"Prospect updated":"Prospect added");
});
function setStage(id,newStage){
 const l=db.leads.find(x=>x.id===id);if(!l||l.stage===newStage)return;
 const prev=l.stage;l.stage=newStage;l.updatedAt=new Date().toISOString();
 addActivity(id,"Stage changed",`${prev} → ${newStage}`);saveDB();toast("Funnel stage updated");
}
function deleteLead(id){
 const l=db.leads.find(x=>x.id===id);if(!l)return;
 if(!confirm(`Delete ${fullName(l)} from your pipeline? This also removes their activity history.`))return;
 db.leads=db.leads.filter(x=>x.id!==id);db.activities=db.activities.filter(a=>a.leadId!==id);saveDB();toast("Prospect deleted");
}
function refreshComposerLeadOptions(selected=""){
 const el=document.getElementById("composeLead");const old=selected||el.value;
 el.innerHTML='<option value="">Select a prospect…</option>'+db.leads.map(l=>`<option value="${esc(l.id)}">${esc(fullName(l))} · ${esc(l.company)}</option>`).join("");
 if(db.leads.some(l=>l.id===old))el.value=old;
 updateSelectedLead();
}
function refreshTemplateOptions(){
 const build=list=>{const g=new Map();list.forEach(t=>{const k=t.group||"My templates";if(!g.has(k))g.set(k,[]);g.get(k).push(t)});return [...g].map(([k,ts])=>`<optgroup label="${esc(k)}">${ts.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}</optgroup>`).join("")};
 document.getElementById("templateSelect").innerHTML=build(db.templates.filter(t=>t.kind!=="email"));
 document.getElementById("editTemplateSelect").innerHTML=build(db.templates);
}
function fillTemplate(body,l){
 const c=ctry(l.region),v={firstName:l.firstName||"[first name]",lastName:l.lastName||"",fullName:fullName(l),company:l.company||"[company]",role:l.role||"[job title]",region:l.region||"[country]",country:l.region||"[country]",market:c.dem||"local",trigger:l.trigger||"[hook line]",area:l.area||"[specific area]",sender:db.settings.sender||" "};
 return body.replace(/\{\{\s*(firstName|lastName|fullName|company|role|region|country|market|trigger|area|sender)\s*\}\}/g,(_,k)=>v[k]);
}
function pickTemplate(l){
 const sg=l.segment||(CLASS_BY[l.ecosystem]||{}).seq||"msp",st=STEP_BY_STAGE[l.stage];
 if(st==="fin"){const t=db.templates.find(x=>x.id==="obj_7");if(t)return t}
 if(st){const v=st==="cr"?(l.area?"a":"b"):st==="fm"?(l.trigger?"c":"a"):"",t=db.templates.find(x=>x.id===sg+"_"+st+v);if(t)return t}
 return db.templates.find(x=>x.id===(SUGGEST[l.stage]||"intro"))||db.templates[0];
}
let draftKey="",draftDirty=false,replyId=null;
function composerHints(l){
 const m=document.getElementById("draftMeta");if(!m)return;
 const t=document.getElementById("messageText").value,tpl=db.templates.find(x=>x.id===document.getElementById("templateSelect").value)||{},w=[];
 const inv=weekCount(a=>a.type==="Message sent"&&/Connection request/.test(a.detail||"")),holes=[...new Set(t.match(/\[[^\]]+\]/g)||[])],over=tpl.limit&&t.length>tpl.limit;
 if(holes.length)w.push("still to fill in: "+holes.join(", "));
 if(/Ford|Honeywell/.test(t))w.push("names Ford or Honeywell, so only send if you're cleared to mention them");
 if(l&&!l.linkedin)w.push("no LinkedIn URL saved");
 m.innerHTML=`<span style="${over?"color:var(--red);font-weight:700":""}">${t.length}${tpl.limit?" / "+tpl.limit:""} characters</span> · ${inv} connection requests logged this week (LinkedIn limits weekly invitations)`+(w.length?`<br><span style="color:var(--amber)">Heads up: ${w.join("; ")}.</span>`:"");
}
function updateSelectedLead(fromTemplate){
 const id=document.getElementById("composeLead").value,l=db.leads.find(x=>x.id===id),card=document.getElementById("selectedLeadCard");
 if(!l){card.innerHTML="<b>No prospect selected</b><span>Choose a person to personalise your message.</span>";composerHints(null);return}
 card.innerHTML=`<b>${esc(fullName(l))}</b><span>${esc(l.role||"Role not added")} · ${esc(l.company)}</span><span style="margin-top:6px">${stagePill(l.stage)}</span>${CLASS_BY[l.ecosystem]?`<span style="margin-top:10px">${classPill(l.ecosystem)}</span><span class="helper" style="margin-top:5px;line-height:1.45">${esc(CLASS_BY[l.ecosystem].nick)}. ${esc(CLASS_BY[l.ecosystem].desc)}</span>`:""}`;
 document.getElementById("composeSeg").value=l.segment||(CLASS_BY[l.ecosystem]||{}).seq||"msp";
 const ts=document.getElementById("templateSelect");
 if(fromTemplate!==true&&draftKey.split("|")[0]!==id){const sug=pickTemplate(l);if(sug)ts.value=sug.id}
 const template=db.templates.find(t=>t.id===ts.value)||db.templates[0],key=id+"|"+(template&&template.id);
 if(template&&key!==draftKey){
  if(draftDirty&&!confirm("Replace your edited draft with the new template?")){const p=draftKey.split("|");document.getElementById("composeLead").value=p[0];ts.value=p[1];updateSelectedLead(true);return}
  document.getElementById("messageText").value=fillTemplate(template.body,l);draftKey=key;draftDirty=false;
  document.getElementById("composeFollowup").value=l.nextFollowup||fuDays(template);
 }
 composerHints(l);
}
function openReply(id){const l=db.leads.find(x=>x.id===id);if(!l)return;replyId=id;document.getElementById("replyWho").textContent=fullName(l)+" · "+l.company;document.getElementById("replyNote").value="";document.getElementById("replyStage").value="Replied";openModal("replyModal")}
function saveReply(){const l=db.leads.find(x=>x.id===replyId);if(!l)return;const st=document.getElementById("replyStage").value,note=document.getElementById("replyNote").value.trim(),prev=l.stage;l.stage=st;l.nextFollowup="";l.updatedAt=new Date().toISOString();addActivity(l.id,"Reply logged",note||"Reply received");if(prev!==st)addActivity(l.id,"Stage changed",`${prev} → ${st}`);closeModal("replyModal");saveDB();toast("Reply logged")}
function openComposer(id=""){
 if(currentPage==="prospects"){prospectsReturnState={scrollY:window.scrollY,search:document.getElementById("searchInput").value,stage:document.getElementById("stageFilter").value,region:document.getElementById("regionFilter").value};}
 navigate("composer");refreshComposerLeadOptions(id);
}
function copyText(text){
 if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(()=>toast("Message copied")).catch(()=>fallbackCopy(text));}
 else fallbackCopy(text);
}
function fallbackCopy(text){
 const ta=document.createElement("textarea");ta.value=text;document.body.appendChild(ta);ta.select();
 try{document.execCommand("copy");toast("Message copied")}catch(e){toast("Select and copy the message manually")}
 ta.remove();
}
function openLinkedIn(){
 const l=db.leads.find(x=>x.id===document.getElementById("composeLead").value);
 if(!l){toast("Choose a prospect first");return}
 const body=document.getElementById("messageText").value.trim();
 if(!body){toast("Write a message first");return}
 copyText(body);
 if(cleanLinkedIn(l.linkedin)){window.open(cleanLinkedIn(l.linkedin),"_blank","noopener");}
 else{window.open("https://www.linkedin.com","_blank","noopener");toast("Copied. No profile URL saved — opened LinkedIn home.");}
}
function markSent(){
 const id=document.getElementById("composeLead").value,l=db.leads.find(x=>x.id===id);
 if(!l){toast("Choose a prospect first");return}
 const body=document.getElementById("messageText").value.trim();
 if(!body){toast("Write a message first");return}
 const typeName=(db.templates.find(t=>t.id===document.getElementById("templateSelect").value)||{}).name||"Message";
 const tpl0=db.templates.find(t=>t.id===document.getElementById("templateSelect").value)||{};const nextStage=tpl0.stage||BY_ID[tpl0.id]||BY_NAME[typeName];
 const old=l.stage;if(nextStage&&STAGES.indexOf(nextStage)>=STAGES.indexOf(old)&&!["Replied","Qualified","Meeting booked","Not interested","Disqualified"].includes(old))l.stage=nextStage;
 const follow=document.getElementById("composeFollowup").value;
 l.nextFollowup=follow||l.nextFollowup;l.updatedAt=new Date().toISOString();
 addActivity(id,"Message sent",`${typeName} logged · ${body.slice(0,115)}${body.length>115?"…":""}`);
 if(follow)addActivity(id,"Follow-up scheduled",`Next follow-up set for ${follow}`);
 saveDB();toast("Message activity logged");
}
function exportJSON(){
 db.settings.lastBackup=new Date().toISOString();
 const blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"});
 downloadBlob(blob,"outreach-desk-backup-"+today()+".json");saveDB();
}
function downloadBlob(blob,name){
 const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
}
function csvCell(v){return '"'+String(v??"").replace(/"/g,'""')+'"'}
function exportCSV(){
 const keys=["firstName","lastName","company","role","linkedin","email","region","source","stage","nextFollowup","trigger","area","segment","ecosystem","tags","emailStage","emailNext","notes"];
 const rows=[keys.join(","),...db.leads.map(l=>keys.map(k=>csvCell(l[k])).join(","))].join("\r\n");
 downloadBlob(new Blob(["\ufeff"+rows],{type:"text/csv;charset=utf-8"}),"outreach-prospects-"+today()+".csv");
}
function normalizeKey(s){return String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"")}
function mapImportedRow(row){
 const norm={};Object.entries(row||{}).forEach(([k,v])=>norm[normalizeKey(k)]=v);
 const get=(...keys)=>{for(const k of keys){const v=norm[normalizeKey(k)];if(v!==undefined&&v!==null&&String(v).trim()!=="")return String(v).trim()}return ""};
 const first=get("firstName","First Name","first_name","firstname","contact first name");
 const last=get("lastName","Last Name","last_name","lastname","contact last name");
 const company=get("company","Company Name","Account","Organization Name","account name");
 if(!first&&!last&&!company)return null;
 return {firstName:first||"Unknown",lastName:last,company:company||"Unknown company",role:get("role","Title","Job Title","title","headline"),linkedin:cleanLinkedIn(get("linkedin","LinkedIn URL","Person Linkedin Url","linkedin_url","contact linkedin url")),email:get("email","Email","Email Address","Work Email","email address"),region:normCountry(get("region","Company Country","Country","country","Location")),source:get("source","Source","Campaign"),stage:importStage(get("stage","Funnel stage","Status")),nextFollowup:get("nextFollowup","Next follow-up","Next Followup","follow up date"),trigger:get("trigger","Personalisation trigger","Context","Hook line"),area:get("area","Specific area"),ecosystem:get("ecosystem","Primary Ecosystem","Classification"),emailStage:importEmailStage(get("emailStage","Email status")),emailNext:get("emailNext","Next email"),segment:get("segment","Sequence","Partner type"),tags:get("tags","Lists","List","Tags"),notes:get("notes","Notes","Apollo Notes")};
}

// Reads .xlsx files with no outside library (works offline and inside the extension).
async function readXlsx(buf){
 const u8=new Uint8Array(buf),dv=new DataView(buf);let e=-1;
 for(let i=u8.length-22;i>=Math.max(0,u8.length-65558);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}
 if(e<0)throw new Error("not a zip");
 const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};
 for(let k=0;k<n;k++){
  if(dv.getUint32(p,true)!==0x02014b50)break;
  const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
  files[new TextDecoder().decode(u8.subarray(p+46,p+46+nl))]={method,csize,off};p+=46+nl+xl+cl;
 }
 const text=async name=>{
  const f=files[name];if(!f)return "";
  const o=f.off,s=o+30+dv.getUint16(o+26,true)+dv.getUint16(o+28,true),data=u8.subarray(s,s+f.csize);
  if(f.method===0)return new TextDecoder().decode(data);
  const out=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
  return new TextDecoder().decode(out);
 };
 const dec=s=>s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#x([0-9a-f]+);/gi,(_,x)=>String.fromCodePoint(parseInt(x,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(+d)).replace(/&amp;/g,"&");
 const attr=(tag,name)=>{const m=new RegExp("\\b"+name+'="([^"]*)"').exec(tag);return m?dec(m[1]):""};
 const shared=[...(await text("xl/sharedStrings.xml")).matchAll(/<si\b[\s\S]*?<\/si>/g)].map(m=>[...m[0].replace(/<rPh\b[\s\S]*?<\/rPh>/g,"").matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>dec(x[1])).join(""));
 const rels={};for(const m of (await text("xl/_rels/workbook.xml.rels")).matchAll(/<Relationship\b[^>]*>/g)){let t=attr(m[0],"Target");rels[attr(m[0],"Id")]=t.startsWith("/")?t.slice(1):"xl/"+t}
 const sheets=[];
 for(const m of (await text("xl/workbook.xml")).matchAll(/<sheet\b[^>]*>/g)){
  const name=attr(m[0],"name"),path=rels[attr(m[0],"r:id")];if(!path)continue;
  const xml=await text(path),grid=[];
  for(const c of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
   const ref=attr(c[1],"r"),t=attr(c[1],"t"),body=c[2]||"",rm=/^([A-Z]+)(\d+)$/.exec(ref);if(!rm)continue;
   let col=0;for(const ch of rm[1])col=col*26+ch.charCodeAt(0)-64;col--;const row=+rm[2]-1;
   let v="";
   if(t==="s"){const x=/<v>([\s\S]*?)<\/v>/.exec(body);v=x?(shared[+x[1]]||""):""}
   else if(t==="inlineStr"){v=[...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>dec(x[1])).join("")}
   else{const x=/<v>([\s\S]*?)<\/v>/.exec(body);v=x?dec(x[1]):""}
   (grid[row]=grid[row]||[])[col]=String(v).trim();
  }
  const rows=grid.filter(r=>r&&r.some(x=>x));if(rows.length<2){continue}
  const head=rows[0].map(x=>String(x||"").trim());
  sheets.push({name,rows:rows.slice(1).map(r=>{const o={};head.forEach((k,i)=>{if(k)o[k]=r[i]===undefined?"":r[i]});return o})});
 }
 return sheets;
}

let pendingUpload=null;
function openUpload(){pendingUpload=null;renderUploadChoose();document.getElementById("uploadModal").classList.add("show")}
function renderUploadChoose(){
 document.getElementById("uploadBody").innerHTML=`<div class="up-drop"><b>Choose your file</b><p class="helper">Your Outreach Desk <b>.json</b> file brings back everything: people, companies, templates, activity and settings.<br>An Apollo or other <b>.csv</b> or <b>.xlsx</b> list opens the contact importer.</p><button class="btn primary" data-up="pick">Choose a file</button><span class="helper">or drop the file anywhere on this page</span></div>`;
}
function previewBackup(file){
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const inc=JSON.parse(reader.result);
   if(!inc||!Array.isArray(inc.leads))throw new Error("not an Outreach Desk file");
   pendingUpload=inc;
   const fresh=!db.leads.length&&!db.companies.length&&!db.activities.length,tpl=(inc.templates||[]).length,sender=(inc.settings&&inc.settings.sender)||"",saved=(inc._meta&&inc._meta.savedAt)||(inc.settings&&inc.settings.lastBackup)||"";
   document.getElementById("uploadBody").innerHTML=`<p class="helper" style="margin:0 0 12px">${esc(file.name)}${saved?" · saved "+esc(String(saved).slice(0,10)):""}</p>
<div class="up-stats"><div><b>${inc.leads.length}</b><span>people</span></div><div><b>${(inc.companies||[]).length}</b><span>companies</span></div><div><b>${tpl}</b><span>templates</span></div><div><b>${(inc.activities||[]).length}</b><span>activity entries</span></div><div><b>${esc(sender||"not set")}</b><span>sender name</span></div></div>
<p class="helper" style="margin:0 0 6px">This workspace now has ${db.leads.length} people and ${db.companies.length} companies.</p>
<label class="up-opt"><input type="radio" name="upmode" value="replace"${fresh?" checked":""}><span><b>Use my file as it is</b><span class="helper">Replaces this workspace with exactly what is in the file: templates, sender name, everything.</span></span></label>
<label class="up-opt"><input type="radio" name="upmode" value="merge"${fresh?"":" checked"}><span><b>Add to what's here</b><span class="helper">Keeps everything here and adds the people, companies and templates that are new.</span></span></label>
${fresh?"":'<p class="up-note">A copy of what is here downloads first, so nothing is lost.</p>'}
<div class="up-actions"><button class="btn" data-up="back">Choose another file</button><button class="btn primary" data-up="apply">Upload</button></div>`;
   document.getElementById("uploadModal").classList.add("show");
  }catch(e){
   document.getElementById("uploadBody").innerHTML=`<p class="up-note">That doesn't look like an Outreach Desk file. Pick the .json file you saved from the CRM, or an Apollo .csv or .xlsx list.</p><div class="up-actions"><button class="btn primary" data-up="pick">Choose a file</button></div>`;
   document.getElementById("uploadModal").classList.add("show");
  }
 };
 reader.readAsText(file);
}
function mergeIncoming(inc){
 const now=new Date().toISOString(),s={added:0,dup:0,updated:0,companies:0,templates:0,activities:0},byId=new Map(db.leads.map(l=>[l.id,l])),keys=new Set(db.leads.map(dedupeKey));
 (inc.leads||[]).forEach(l=>{
  if(!l||typeof l!=="object")return;
  const ex=l.id&&byId.get(l.id);
  if(ex){if(String(l.updatedAt||"")>String(ex.updatedAt||"")){Object.assign(ex,l);s.updated++}else s.dup++;return}
  const k=dedupeKey(l);if(k&&keys.has(k)){s.dup++;return}
  const n={...l,id:l.id||uid(),createdAt:l.createdAt||now,updatedAt:l.updatedAt||now};db.leads.push(n);byId.set(n.id,n);keys.add(k);s.added++;
 });
 (inc.companies||[]).forEach(c=>{if(c&&c.name&&!db.companies.some(x=>String(x.name).toLowerCase()===String(c.name).toLowerCase())){db.companies.push({...c,id:c.id||uid()});s.companies++}});
 const tid=new Set(db.templates.map(t=>t.id));(inc.templates||[]).forEach(t=>{if(t&&t.id&&!tid.has(t.id)){db.templates.push(t);tid.add(t.id);s.templates++}});
 const aid=new Set(db.activities.map(a=>a.id).filter(Boolean));(inc.activities||[]).forEach(a=>{if(a&&byId.has(a.leadId)&&!(a.id&&aid.has(a.id))){db.activities.push(a);s.activities++}});
 db.activities.sort((a,b)=>String(b.at).localeCompare(String(a.at)));
 db.settings=mergeSettings(db.settings,inc.settings);
 return s;
}
function applyUpload(){
 const inc=pendingUpload;if(!inc)return;
 const mode=(document.querySelector('input[name="upmode"]:checked')||{}).value||"merge",fresh=!db.leads.length&&!db.companies.length&&!db.activities.length;
 if(!fresh)downloadBlob(new Blob([JSON.stringify(db,null,1)],{type:"application/json"}),"outreach-desk-before-upload-"+today()+".json");
 if(mode==="replace"){localStorage.removeItem(baseKey());applyDB(JSON.parse(JSON.stringify(inc)),CAMP.active?CAMP.active.id:undefined);saveDB();toast("Uploaded "+db.leads.length+" people")}
 else{const s=mergeIncoming(inc);saveDB();toast("Added "+s.added+" new people, "+s.dup+" were already here")}
 pendingUpload=null;closeModal("uploadModal");navigate("today");
}
const uploadBanner=()=>`<div class="panel qcard"><div class="panel-body" style="display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap"><div><b style="font-size:15px">Already have your data?</b><p class="helper" style="margin:3px 0 0;font-size:12.5px">Upload your Outreach Desk .json file, or an Apollo list, and carry on where you left off.</p></div><button class="btn primary" id="uploadOpen">Upload my data</button></div></div>`;
document.getElementById("uploadBody").addEventListener("click",e=>{const b=e.target.closest("[data-up]");if(!b)return;const a=b.dataset.up;if(a==="pick")document.getElementById("backupFile").click();if(a==="back")renderUploadChoose();if(a==="apply")applyUpload()});
function importStage(s){const t=fixStage(s);return STAGES.includes(t)?t:"New lead"}
function importEmailStage(s){const t=String(s||"").trim().toLowerCase();return ESTAGES.find(x=>x.toLowerCase()===t)||""}
function parseCSV(text){
 const rows=[];let row=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(c==='"'&&quoted&&n==='"'){cell+='"';i++}else if(c==='"'){quoted=!quoted}else if(c===","&&!quoted){row.push(cell);cell=""}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&n==="\n")i++;row.push(cell);if(row.some(x=>x!==""))rows.push(row);row=[];cell=""}else cell+=c;}
 row.push(cell);if(row.some(x=>x!==""))rows.push(row);if(!rows.length)return [];
 const headers=rows.shift();return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??""])));
}
function dedupeKey(l){return slugKey(l.linkedin)||(l.email||"").toLowerCase()||[l.firstName,l.lastName,l.company].join("|").toLowerCase()}
function importRows(rows,mode="merge"){
 const incoming=rows.map(mapImportedRow).filter(Boolean);if(!incoming.length){alert("No usable contact rows found. Check that the file contains name and company columns.");return}
 const existing=new Map(db.leads.map(l=>[dedupeKey(l),l]));let added=0,updated=0;
 incoming.forEach(raw=>{const key=dedupeKey(raw),match=existing.get(key);if(match&&mode==="merge"){Object.entries(raw).forEach(([k,v])=>{if(v!=="")match[k]=v});match.updatedAt=new Date().toISOString();updated++}else{const l={id:uid(),...raw,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};db.leads.push(l);existing.set(key,l);added++}});
 saveDB();toast(`Import complete: ${added} added, ${updated} updated`);
}
function importBackup(file){
 const ext=file.name.split(".").pop().toLowerCase();
 if(ext!=="json")closeModal("uploadModal");
 if(ext==="json"){
  previewBackup(file);return
 }
 if(ext==="csv"){const reader=new FileReader();reader.onload=()=>{try{openSmart([{name:file.name,rows:parseCSV(reader.result)}],file.name)}catch(e){alert("Could not read this CSV file.")}};reader.readAsText(file);return}
 if(ext==="xlsx"||ext==="xls"){
  if(!window.XLSX){if(ext==="xls"){alert("This is an old .xls file. Please open it in Excel, save it as .xlsx or CSV, and upload that.");return}file.arrayBuffer().then(readXlsx).then(sh=>{if(!sh.length)throw new Error("empty");openSmart(sh,file.name)}).catch(()=>alert("Could not read this Excel file. Try saving it as CSV and uploading that."));return}
  const reader=new FileReader();reader.onload=()=>{try{const wb=XLSX.read(reader.result,{type:"array"});openSmart(wb.SheetNames.map(n=>({name:n,rows:XLSX.utils.sheet_to_json(wb.Sheets[n],{defval:""})})),file.name)}catch(e){alert("Could not read this Excel file.")}};reader.readAsArrayBuffer(file);return}
 alert("Supported formats: JSON backup, CSV, and Excel (.xlsx / .xls).");
}
function exportXLSX(){
 if(!window.XLSX){toast("Excel export is not available in the extension version. Use CSV export instead.");return}
 const rows=db.leads.map(l=>({FirstName:l.firstName,LastName:l.lastName,Company:l.company,Role:l.role,LinkedIn:l.linkedin,Email:l.email,Region:l.region,Source:l.source,Stage:l.stage,NextFollowup:l.nextFollowup,Trigger:l.trigger,Notes:l.notes}));
 const ws=XLSX.utils.json_to_sheet(rows);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Contacts");
 const ar=[...new Map(db.leads.map(l=>[(l.company||"").toLowerCase(),l])).values()].map(l=>({Company:l.company,Region:l.region,Contacts:db.leads.filter(x=>(x.company||"").toLowerCase()===(l.company||"").toLowerCase()).length}));
 XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(ar),"Accounts");XLSX.writeFile(wb,"outreach-desk-export-"+today()+".xlsx");
}
function loadTemplateEditor(id){
 const t=db.templates.find(x=>x.id===id)||db.templates[0];if(!t)return;
 editingTemplateId=t.id;document.getElementById("editTemplateSelect").value=t.id;document.getElementById("editTemplateName").value=t.name;document.getElementById("editTemplateBody").value=t.body;
}
function openSettings(){
 document.getElementById("senderName").value=db.settings.sender||"";
 refreshTemplateOptions();loadTemplateEditor(db.templates[0]?.id);openModal("settingsModal");
}
function saveTemplate(){
 const name=document.getElementById("editTemplateName").value.trim(),body=document.getElementById("editTemplateBody").value.trim();
 if(!name||!body){toast("Template name and message are required");return}
 let t=db.templates.find(x=>x.id===editingTemplateId);
 if(t){t.name=name;t.body=body}else{t={id:uid(),name,body};db.templates.push(t);editingTemplateId=t.id}
 db.settings.sender=document.getElementById("senderName").value.trim();
 refreshTemplateOptions();document.getElementById("templateSelect").value=t.id;loadTemplateEditor(t.id);saveDB();toast("Template saved");
}
function newTemplate(){
 editingTemplateId=null;document.getElementById("editTemplateName").value="";document.getElementById("editTemplateBody").value="Hi {{firstName}},\n\n";document.getElementById("editTemplateSelect").value="";
}
function deleteTemplate(){
 if(!editingTemplateId)return;
 if(db.templates.length===1){toast("Keep at least one template");return}
 if(!confirm("Delete this message template?"))return;
 db.templates=db.templates.filter(t=>t.id!==editingTemplateId);editingTemplateId=null;refreshTemplateOptions();loadTemplateEditor(db.templates[0].id);saveDB();toast("Template deleted");
}
document.querySelectorAll(".nav [data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.goto)));
document.getElementById("addLeadBtn").addEventListener("click",()=>openLeadModal());
document.getElementById("addLeadBtn2").addEventListener("click",()=>openLeadModal());
document.getElementById("quickCompose").addEventListener("click",()=>openComposer());
document.getElementById("searchInput").addEventListener("input",renderProspects);
document.getElementById("stageFilter").addEventListener("change",renderProspects);
document.getElementById("regionFilter").addEventListener("change",renderProspects);document.getElementById("listFilter").addEventListener("change",renderProspects);document.getElementById("classFilter").addEventListener("change",renderProspects);
document.getElementById("clearFilters").addEventListener("click",()=>{document.getElementById("listFilter").value="";document.getElementById("classFilter").value="";document.getElementById("searchInput").value="";document.getElementById("stageFilter").value="";document.getElementById("regionFilter").value="";renderProspects()});
document.getElementById("prospectRows").addEventListener("change",e=>{if(e.target.dataset.stageFor)setStage(e.target.dataset.stageFor,e.target.value)});
document.getElementById("prospectRows").addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.reply)openReply(b.dataset.reply);if(b.dataset.edit)editLead(b.dataset.edit);if(b.dataset.message)openComposer(b.dataset.message);if(b.dataset.delete)deleteLead(b.dataset.delete);
 if(b.dataset.openCopy){const l=db.leads.find(x=>x.id===b.dataset.openCopy);if(l){openComposer(l.id);const draft=document.getElementById("messageText").value.trim();if(draft)copyText(draft);if(cleanLinkedIn(l.linkedin))window.open(cleanLinkedIn(l.linkedin),"_blank","noopener");else window.open("https://www.linkedin.com","_blank","noopener");}}
 if(b.dataset.account){accountCompanyFilter=b.dataset.account;document.getElementById("accountSearch").value=accountCompanyFilter;navigate("accounts")}
});
document.getElementById("accountSearch").addEventListener("input",renderAccounts);
document.getElementById("accountSort").addEventListener("change",renderAccounts);
document.getElementById("clearAccountSearch").addEventListener("click",()=>{document.getElementById("accountSearch").value="";renderAccounts()});
document.getElementById("accountAddContact").addEventListener("click",()=>openLeadModal());
document.getElementById("accountCards").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.accountMessage)openComposer(b.dataset.accountMessage);if(b.dataset.viewAccount){document.getElementById("searchInput").value=b.dataset.viewAccount;navigate("prospects");renderProspects()}if(b.dataset.editCompany)openCompany(b.dataset.editCompany);if(b.dataset.addAccount){openLeadModal();document.getElementById("company").value=b.dataset.addAccount;const co=db.companies.find(c=>c.name.toLowerCase()===b.dataset.addAccount.toLowerCase());if(co){document.getElementById("region").value=co.country||"";document.getElementById("segment").value=co.segment||"";document.getElementById("ecosystem").value=co.ecosystem||"";document.getElementById("tags").value=co.tags||""}}});
document.getElementById("backToProspects").addEventListener("click",()=>{navigate("prospects");document.getElementById("searchInput").value=prospectsReturnState.search;document.getElementById("stageFilter").value=prospectsReturnState.stage;document.getElementById("regionFilter").value=prospectsReturnState.region;renderProspects();window.scrollTo(0,prospectsReturnState.scrollY||0)});
document.getElementById("board").addEventListener("click",e=>{const b=e.target.closest("[data-message]");if(b)openComposer(b.dataset.message)});
document.getElementById("board").addEventListener("dragstart",e=>{const c=e.target.closest("[data-drag-lead]");if(!c)return;dragLeadId=c.dataset.dragLead;e.dataTransfer.setData("text/plain",dragLeadId);e.dataTransfer.effectAllowed="move"});
document.getElementById("board").addEventListener("dragover",e=>{const col=e.target.closest("[data-drop-stage]");if(col){e.preventDefault();col.classList.add("over")}});
document.getElementById("board").addEventListener("dragleave",e=>{const col=e.target.closest("[data-drop-stage]");if(col&&!col.contains(e.relatedTarget))col.classList.remove("over")});
document.getElementById("board").addEventListener("drop",e=>{const col=e.target.closest("[data-drop-stage]");if(!col)return;e.preventDefault();col.classList.remove("over");const id=e.dataTransfer.getData("text/plain")||dragLeadId;setStage(id,col.dataset.dropStage);dragLeadId=null});
document.getElementById("composeLead").addEventListener("change",updateSelectedLead);
document.getElementById("templateSelect").addEventListener("change",updateSelectedLead);
document.getElementById("copyMessage").addEventListener("click",()=>{const t=document.getElementById("messageText").value.trim();if(t)copyText(t);else toast("Nothing to copy")});
document.getElementById("openLinkedIn").addEventListener("click",openLinkedIn);
document.getElementById("markSent").addEventListener("click",markSent);
document.getElementById("composeFollowup").addEventListener("change",()=>{const id=document.getElementById("composeLead").value;if(!id)return;const l=db.leads.find(x=>x.id===id);if(l){l.nextFollowup=document.getElementById("composeFollowup").value;l.updatedAt=new Date().toISOString();addActivity(id,"Follow-up scheduled",`Next follow-up set for ${l.nextFollowup||"not set"}`);saveDB();}});
document.getElementById("exportBtn").addEventListener("click",exportJSON);
document.getElementById("exportProspectsCsv").addEventListener("click",exportCSV);
document.getElementById("exportProspectsXlsx").addEventListener("click",exportXLSX);
document.getElementById("importBtn").addEventListener("click",()=>openUpload());
document.getElementById("backupFile").addEventListener("change",e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value=""});
document.getElementById("exportActivity").addEventListener("click",()=>{const rows=[["Name","Type","Detail","Date"],...db.activities.map(a=>[a.name,a.type,a.detail,a.at])];downloadBlob(new Blob(["\ufeff"+rows.map(r=>r.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}),"outreach-activity-"+today()+".csv")});
document.getElementById("settingsBtn").addEventListener("click",openSettings);
document.getElementById("editTemplateSelect").addEventListener("change",e=>loadTemplateEditor(e.target.value));
document.getElementById("saveTemplate").addEventListener("click",saveTemplate);
document.getElementById("newTemplate").addEventListener("click",newTemplate);
document.getElementById("deleteTemplate").addEventListener("click",deleteTemplate);
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModal(m.id)}));
document.getElementById("senderName").addEventListener("change",e=>{db.settings.sender=e.target.value.trim();saveDB()});
document.getElementById("dueList").addEventListener("click",e=>{const b=e.target.closest("[data-message]");if(b)openComposer(b.dataset.message)});
document.getElementById("messageText").addEventListener("input",()=>{draftDirty=true;composerHints(db.leads.find(x=>x.id===document.getElementById("composeLead").value))});
document.getElementById("saveReply").addEventListener("click",saveReply);
function accSub(a){const co=a.co||{},r=co.country||a.leads[0]?.region||"",b=[r?chip(r)+" "+esc(r):"Country not set"];if(co.hq)b.push(esc(co.hq));if(co.teamSize)b.push(esc(co.teamSize)+" people");if(co.website)b.push(esc(String(co.website).replace(/^https?:\/\/(www\.)?/,"").replace(/\/$/,"")));return a.leads.length+" "+(a.leads.length===1?"person":"people")+" · "+b.join(" · ")}
function renderCountries(){
 const el=document.getElementById("countryGrid");if(!el)return;const m=new Map();
 db.leads.forEach(l=>{if(l.region){if(!m.has(l.region))m.set(l.region,[]);m.get(l.region).push(l)}});
 el.innerHTML=[...m].sort((a,b)=>b[1].length-a[1].length).map(([n,ls])=>{const c=ctry(n),t=localTime(c),nn=ls.filter(l=>l.stage==="New lead").length,ct=ls.filter(l=>!["New lead","Disqualified","Not interested"].includes(l.stage)).length,rp=ls.filter(l=>["Replied","Qualified","Meeting booked"].includes(l.stage)).length;
  return `<button class="country-tile" data-country="${esc(n)}"><span class="flag">${chip(n)}</span><b>${esc(n)}</b><small>${t?`<i class="open-dot${t.open?" on":""}"></i>${t.text} · ${t.open?"working hours":"after hours"}`:"Time zone unknown"}</small><div class="country-nums">${nn?`<span class="newpill">${nn} new</span>`:""}<span>${ls.length} people</span><span>${ct} contacted</span><span>${rp} replies</span></div></button>`}).join("")||'<div class="empty"><b>No countries yet</b>Add a country to your people to see local times here.</div>';
}
function openCompany(name=""){
 const k=String(name).toLowerCase(),co=db.companies.find(c=>c.name.toLowerCase()===k),f=db.leads.find(l=>(l.company||"").toLowerCase()===k),v=co||{name,country:f?.region||"",segment:f?.segment||"",ecosystem:f?.ecosystem||""};
 document.getElementById("companyForm").reset();document.getElementById("companyId").value=co?.id||"";
 document.getElementById("companyModalTitle").textContent=co?"Edit company":"Add company";
 [["coName","name"],["coCountry","country"],["coWebsite","website"],["coIndustry","industry"],["coSegment","segment"],["coTags","tags"],["coNotes","notes"],["coEcosystem","ecosystem"],["coVendor","vendor"],["coHq","hq"],["coTeam","teamSize"],["coLinkedin","linkedin"]].forEach(([id,key])=>document.getElementById(id).value=v[key]||"");
 document.getElementById("coDelete").classList.toggle("hidden",!co);openModal("companyModal");
}
function pasteGo(){
 const g=id=>document.getElementById(id).value.trim(),list=g("pasteList"),dc=normCountry(g("pasteCountry")),seg=g("pasteSegment"),now=new Date().toISOString(),seen=new Set(db.leads.map(dedupeKey));let n=0,dup=0;
 g("pasteText").split(/\r?\n/).forEach(line=>{
  const parts=line.split(/\t|,/).map(x=>x.trim()).filter(Boolean);if(!parts.length)return;
  const name=parts.shift();let url="",country="",site="";const rest=[];
  parts.forEach(p=>{if(/linkedin\.com/i.test(p))url=p;else if(!country&&ctry(p).tz)country=ctry(p).name;else if(!site&&/^(https?:\/\/)?[\w-]+(\.[\w-]+)+\S*$/.test(p))site=p;else rest.push(p)});
  if(g("pasteKind")==="companies"){if(db.companies.some(c=>c.name.toLowerCase()===name.toLowerCase())){dup++;return}db.companies.push({id:uid(),name,country:country||dc,website:site,industry:rest[0]||"",segment:seg,tags:list,notes:"",createdAt:now});n++;return}
  const [first,...ln]=name.split(/\s+/),role=rest.length>1?rest[0]:"",company=rest.length>1?rest[1]:rest[0]||"Unknown company";
  const l={id:uid(),firstName:first,lastName:ln.join(" "),company,role,linkedin:cleanLinkedIn(url),email:"",region:country||dc,source:"Pasted list",stage:"New lead",nextFollowup:"",trigger:"",area:"",segment:seg,tags:list,notes:"",createdAt:now,updatedAt:now};
  const k=dedupeKey(l);if(seen.has(k)){dup++;return}seen.add(k);db.leads.push(l);addActivity(l.id,"Prospect added",company+" added from a pasted list");n++;
 });
 closeModal("pasteModal");saveDB();toast(n+" added"+(dup?", "+dup+" already in your CRM":""));
}
document.getElementById("countryGrid").addEventListener("click",e=>{const b=e.target.closest("[data-country]");if(!b)return;navigate("prospects");document.getElementById("regionFilter").value=b.dataset.country;renderProspects()});
document.getElementById("accountAddCompany").addEventListener("click",()=>openCompany());
document.getElementById("pasteListBtn").addEventListener("click",()=>{document.getElementById("pasteText").value="";openModal("pasteModal")});
document.getElementById("pasteGo").addEventListener("click",pasteGo);
document.getElementById("companyForm").addEventListener("submit",e=>{
 e.preventDefault();const g=id=>document.getElementById(id).value.trim(),id=g("companyId"),name=g("coName");if(!name)return;
 const v={name,country:normCountry(g("coCountry")),website:g("coWebsite"),industry:g("coIndustry"),segment:g("coSegment"),ecosystem:g("coEcosystem"),vendor:g("coVendor"),hq:g("coHq"),teamSize:g("coTeam"),linkedin:g("coLinkedin"),tags:g("coTags"),notes:g("coNotes")};
 if(id){const c=db.companies.find(x=>x.id===id);if(c.name!==name)db.leads.forEach(l=>{if((l.company||"").toLowerCase()===c.name.toLowerCase())l.company=name});Object.assign(c,v)}else db.companies.push({id:uid(),...v,createdAt:new Date().toISOString()});
 db.leads.forEach(l=>{if((l.company||"").toLowerCase()===name.toLowerCase()){if(!l.region&&v.country)l.region=v.country;if(v.segment)l.segment=v.segment;if(v.ecosystem)l.ecosystem=v.ecosystem}});
 closeModal("companyModal");saveDB();toast("Company saved");
});
document.getElementById("coDelete").addEventListener("click",()=>{const id=document.getElementById("companyId").value;if(!id||!confirm("Delete this company record? The people stay in your CRM."))return;db.companies=db.companies.filter(c=>c.id!==id);closeModal("companyModal");saveDB()});
setInterval(()=>{if(currentPage==="overview")renderCountries()},60000);
const snap=d=>({leads:d.leads.map(x=>x.id),companies:d.companies.map(x=>x.id),templates:d.templates.map(x=>x.id)});
const st=v=>JSON.stringify(v,(k,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:1)):x);
const canon=d=>st([["leads","companies","templates","activities"].map(c=>[...(d[c]||[])].sort((a,b)=>String(a.id).localeCompare(String(b.id)))),d.settings||{}]);
function mergeSettings(a,b){const o={...(b||{})};Object.entries(a||{}).forEach(([k,v])=>{if(Array.isArray(v))o[k]=[...new Set([...(Array.isArray(o[k])?o[k]:[]),...v])];else if(v!==""&&v!=null)o[k]=v});return o}
function mergeDB(local,remote,base){
 const none=a=>!(a||[]).length;
 // A brand-new workspace has nothing of its own to protect, so it takes the file exactly as it is.
 if(none(local.leads)&&none(local.activities)&&none(local.companies)&&none(base.leads)&&none(base.companies)&&((remote.leads||[]).length||(remote.companies||[]).length)){return {leads:remote.leads||[],companies:remote.companies||[],templates:(remote.templates&&remote.templates.length)?remote.templates:(local.templates||[]),activities:remote.activities||[],settings:{...(local.settings||{}),...(remote.settings||{})}}}
 const ts=x=>String(x.updatedAt||x.createdAt||"");
 const col=n=>{const L=new Map((local[n]||[]).map(x=>[x.id,x])),R=new Map((remote[n]||[]).map(x=>[x.id,x])),B=new Set(base[n]||[]),out=[];
  new Set([...L.keys(),...R.keys()]).forEach(id=>{const l=L.get(id),r=R.get(id);if(l&&r)out.push(ts(r)>ts(l)?r:l);else if(!B.has(id))out.push(l||r)});return out};
 const m={leads:col("leads"),companies:col("companies"),templates:col("templates"),settings:mergeSettings(local.settings,remote.settings)},ids=new Set(m.leads.map(x=>x.id)),seen=new Set();
 m.activities=[...(local.activities||[]),...(remote.activities||[])].filter(a=>{const k=a.id||(a.at+"|"+a.type+"|"+a.detail);if(seen.has(k)||(a.leadId&&!ids.has(a.leadId)))return false;seen.add(k);return true}).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
 return m;
}
const TAB_ID = "t_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
const campBC = (() => { try { return typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("outreachDesk.camp") : null; } catch (e) { return null; } })();
let fh=null,fhCampId="",fileState="off",lastMod=0,dirty=false,writing=false,syncPromise=null,campEpoch=0,campNextTarget=null,campFollowingId="",wTimer=null,fileInfo="",sig=new Map();
const FS_OK=!!window.showOpenFilePicker,FTYPES=[{description:"Outreach Desk data",accept:{"application/json":[".json"]}}];
const SV=n=>"<svg class='i'><use href='#i-"+n+"'/></svg>";
function chip(n){const c=ctry(n),code=c.tz?c.flag:"··";let h=0;for(const ch of code)h=(h*37+ch.charCodeAt(0))%360;return `<span class="cc" style="--h:${h}">${esc(code)}</span>`}
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open("outreachDesk.fs",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const kvGet=async k=>{try{const d=await idb();return await new Promise(res=>{const q=d.transaction("kv").objectStore("kv").get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)})}catch(e){return null}};
const kvSet=async(k,v)=>{try{const d=await idb();await new Promise(res=>{const t=d.transaction("kv","readwrite");t.objectStore("kv").put(v,k);t.oncomplete=()=>res();t.onerror=()=>res()})}catch(e){}};
const baseKey=(id=CAMP.active?CAMP.active.id:"")=>id?"outreachDesk.base."+id:"outreachDesk.base";
const getBase=(id=CAMP.active?CAMP.active.id:"")=>{try{return JSON.parse(localStorage.getItem(baseKey(id)))||{}}catch(e){return {}}};
const saveBase=(id=CAMP.active?CAMP.active.id:"")=>localStorage.setItem(baseKey(id),JSON.stringify(snap(db)));
function stamp(){const now=new Date().toISOString();["leads","companies"].forEach(c=>db[c].forEach(r=>{const j=st({...r,updatedAt:0}),k=c+r.id;if(sig.has(k)&&sig.get(k)!==j)r.updatedAt=now;sig.set(k,j)}))}
function applyDB(d,campId){db=normalizeDB(d);sig=new Map();stamp();if(campId!==undefined)localStorage.setItem(DB_CAMP_KEY,campId);localStorage.setItem(KEY,JSON.stringify(db));renderAll()}
async function fRead(targetFh=fh){const f=await targetFh.getFile();const t=await f.text();return{data:t.trim()?JSON.parse(t):null,lastModified:f.lastModified}}
async function fWrite(targetFh=fh,expectedCampId=(CAMP.active?CAMP.active.id:""),expectedEpoch=campEpoch){
 if(!targetFh||expectedEpoch!==campEpoch||(CAMP.active?CAMP.active.id:"")!==expectedCampId||fhCampId!==expectedCampId)return false;
 const payloadText=JSON.stringify({...db,_meta:{app:"outreach-desk",savedAt:new Date().toISOString(),...(expectedCampId?{campaignId:expectedCampId}:{})}},null,1);
 const tplsSnapshot=JSON.parse(JSON.stringify(db.templates||[]));
 if(CAMP.active)await campBackupDaily(targetFh,expectedCampId,expectedEpoch);
 if(expectedEpoch!==campEpoch||targetFh!==fh||(CAMP.active?CAMP.active.id:"")!==expectedCampId||fhCampId!==expectedCampId)return false;
 const w=await targetFh.createWritable();
 await w.write(payloadText);
 if(expectedEpoch!==campEpoch||targetFh!==fh||fhCampId!==expectedCampId){try{await w.abort()}catch(e){}return false}
 await w.close();
 if(expectedEpoch===campEpoch&&targetFh===fh){lastMod=(await targetFh.getFile()).lastModified;if(CAMP.active&&expectedCampId)campAfterWrite(expectedCampId,expectedEpoch,tplsSnapshot)}
 return true;
}
function schedSync(){if(fileState!=="on")return;dirty=true;clearTimeout(wTimer);wTimer=setTimeout(()=>syncNow(),500)}
async function syncNow(force){
 if(syncPromise){if(!force)return;const ep=campEpoch;try{await syncPromise}catch(e){}if(ep!==campEpoch)return}
 if(!fh||fileState!=="on")return;
 const myEpoch=campEpoch,myFh=fh,myCampId=CAMP.active?CAMP.active.id:"";
 if(myCampId!==fhCampId)return;
 const stillMine=()=>myEpoch===campEpoch&&myFh===fh&&fileState==="on"&&(CAMP.active?CAMP.active.id:"")===myCampId&&fhCampId===myCampId;
 writing=true;
 const run=(async()=>{
  try{
   const f=await myFh.getFile();
   if(!stillMine())return;
   if(force||f.lastModified!==lastMod){
    const res=await fRead(myFh);
    if(!stillMine())return;
    const raw=res.data,remote=raw&&Array.isArray(raw.leads)?normalizeDB(raw):null;
    if(remote){const merged=mergeDB(db,remote,getBase(myCampId)),same=canon(merged)===canon(remote);if(!stillMine())return;applyDB(merged,myCampId||undefined);lastMod=res.lastModified;if(!same||dirty)await fWrite(myFh,myCampId,myEpoch)}
    else{lastMod=res.lastModified;await fWrite(myFh,myCampId,myEpoch)}
   }else if(dirty){
    await fWrite(myFh,myCampId,myEpoch);
   }
   if(!stillMine())return;
   dirty=false;saveBase(myCampId);fileInfo="saved "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
   const si=document.getElementById("saveIndicator");if(si)si.textContent="Synced to "+myFh.name;
  }catch(e){if(!stillMine())return;if(e&&(e.name==="NotAllowedError"||e.name==="SecurityError"))fileState="perm";else fileInfo="retrying…"}
  finally{writing=false;if(syncPromise===run)syncPromise=null;renderBackup()}
 })();
 syncPromise=run;
 return run;
}
async function connectFile(create){
 try{
  const h=create?await showSaveFilePicker({suggestedName:"outreach-desk-data.json",types:FTYPES}):(await showOpenFilePicker({types:FTYPES}))[0];
  campEpoch++;fh=h;fhCampId="";fileState="on";lastMod=0;dirty=false;await kvSet("fh",h);localStorage.removeItem(baseKey(""));await syncNow(true);toast("Data file connected");
 }catch(e){if(!e||e.name!=="AbortError")toast("Couldn't open that file")}
 renderBackup();
}
async function resumeFile(){
 if(!FS_OK)return;const h=await kvGet("fh");if(!h){renderBackup();return}
 fh=h;fhCampId="";campEpoch++;
 let p="prompt";try{p=await fh.queryPermission({mode:"readwrite"})}catch(e){}
 if(p==="granted"){fileState="on";await syncNow(true)}else{fileState="perm";renderBackup()}
}
async function reconnectFile(){try{if(await fh.requestPermission({mode:"readwrite"})==="granted"){fileState="on";await syncNow(true)}}catch(e){toast("Couldn't reconnect to the file")}renderBackup()}
function renderBackup(){
 const el=document.getElementById("backupNote");if(!el)return;if(CAMP.root){campBackupNote(el);return}el.classList.toggle("warn",fileState==="perm");
 let h;
 if(!FS_OK)h='<div class="fc-t"><i class="dot"></i>Saved in this browser</div><p>Syncing to a file needs Chrome, Edge or Brave. You can still export a backup.</p><button class="btn small" data-act="export">Export backup</button>';
 else if(fileState==="on")h=`<div class="fc-t"><i class="dot on"></i>Synced to file</div><p>${esc(fh.name)} · ${esc(fileInfo)}</p><button class="btn small" data-act="open">Change file</button>`;
 else if(fileState==="perm")h=`<div class="fc-t"><i class="dot warn"></i>Reconnect your file</div><p>Your browser needs one click to open ${esc(fh&&fh.name||"your data file")} again.</p><button class="btn small primary" data-act="reconnect">Reconnect</button>`;
 else h='<div class="fc-t"><i class="dot"></i>Not synced yet</div><p>Save your data to a file so every browser stays up to date.</p><div class="fc-b"><button class="btn small primary" data-act="create">Create data file</button><button class="btn small" data-act="open">Open existing</button></div>';
 el.innerHTML=h;
}
document.getElementById("backupNote").addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act;if(a==="create")connectFile(true);if(a==="open")connectFile(false);if(a==="reconnect")reconnectFile();if(a==="export")exportJSON()});
async function detachStaleCampaign(newCampId){
 if(newCampId&&campFollowingId===newCampId)return;
 campEpoch++;fileState="off";clearTimeout(wTimer);dirty=false;fh=null;fhCampId="";lastMod=0;CAMP.active=null;
 if(newCampId&&CAMP.root&&CAMP.perm==="on"){
  campFollowingId=newCampId;
  try{
   await campScan().catch(()=>{});
   if(CAMP.list.some(x=>x.id===newCampId&&!x.archived)){await campOpen(newCampId,{follow:true,stay:true});return}
  }finally{campFollowingId=""}
 }
 db=loadDB();sig=new Map();stamp();renderCampUi();renderBackup();renderAll();
}
if(campBC){
 campBC.addEventListener("message",e=>{
  const d=e&&e.data;if(!d||d.tabId===TAB_ID)return;
  if(d.type==="campWillSwitch"&&CAMP.active&&d.fromId===CAMP.active.id&&d.toId!==CAMP.active.id){
   campEpoch++;fileState="off";clearTimeout(wTimer);dirty=false;fh=null;fhCampId="";lastMod=0;CAMP.active=null;renderCampUi();renderBackup();
  }else if(d.type==="campSwitched"&&d.campId&&(!CAMP.active||CAMP.active.id!==d.campId)){
   detachStaleCampaign(d.campId);
  }
 });
}
window.addEventListener("outreach-external",e=>{
 const extCamp=(e&&e.detail&&e.detail.campId!==undefined)?String(e.detail.campId||""):(localStorage.getItem(DB_CAMP_KEY)||"");
 const myCamp=CAMP.active?CAMP.active.id:"";
 if(CAMP.root&&myCamp&&extCamp&&extCamp!==myCamp){detachStaleCampaign(extCamp);return}
 if(CAMP.root&&!CAMP.active&&extCamp){db=loadDB();sig=new Map();stamp();renderAll();return}
 db=loadDB();sig=new Map();stamp();renderAll();schedSync();campIndexSoon();
});
window.addEventListener("focus",()=>syncNow());
setInterval(()=>{if(document.visibilityState==="visible")syncNow()},3000);
function renderClasses(){
 const el=document.getElementById("classBars");if(!el)return;
 const rows=CLASSES.map(c=>[c,db.leads.filter(l=>l.ecosystem===c.k).length,db.leads.filter(l=>l.ecosystem===c.k&&l.stage==="New lead").length]),max=Math.max(1,...rows.map(r=>r[1]));
 el.innerHTML=rows.some(r=>r[1])?rows.map(([c,n,k])=>`<div class="pipeline-row" title="${esc(c.nick)}"><span>${esc(c.k)}</span><div class="pipeline-track"><div class="pipeline-fill" style="width:${n/max*100}%;background:${c.c}"></div></div><span class="pipeline-num">${n}${k?` <b class="newtxt">+${k}</b>`:""}</span></div>`).join(""):'<div class="empty"><b>No classifications yet</b>Set a classification on your companies or people.</div>';
}
document.getElementById("ecosystem").addEventListener("change",e=>{const c=CLASS_BY[e.target.value];if(c)document.getElementById("segment").value=c.seq});
document.getElementById("coEcosystem").addEventListener("change",e=>{const c=CLASS_BY[e.target.value];if(c)document.getElementById("coSegment").value=c.seq});
document.getElementById("accClass").addEventListener("change",renderAccounts);
document.getElementById("composeSeg").addEventListener("change",e=>{const l=db.leads.find(x=>x.id===document.getElementById("composeLead").value);if(!l)return;l.segment=e.target.value;draftKey="";saveDB();updateSelectedLead()});
const normH=h=>String(h).toLowerCase().replace(/[^a-z0-9]/g,"");
const ALIAS={firstName:["firstname","first","givenname"],lastName:["lastname","last","surname","familyname"],fullName:["name","fullname","contactname","person"],role:["title","jobtitle","role","position","designation","headline"],company:["companyname","company","organization","organisation","accountname","account","employer","currentcompany"],email:["email","emailaddress","workemail","primaryemail","businessemail"],linkedin:["personlinkedinurl","linkedinprofileurl","linkedinprofile","profileurl","linkedinurl","linkedin","url"],coCountry:["companycountry"],pCountry:["country","countryregion","location"],coCity:["companycity","hqlocation"],pCity:["city"],website:["website","companywebsite","companydomain","domain"],coLinkedin:["companylinkedinurl","companylinkedin","companypage"],employees:["employees","employeecount","teamsize","companysize"],keywords:["keywords","specialties","companykeywords"],tech:["technologies","techstack"],list:["lists","list","tags"],stage:["stage","status"],replied:["replied"],notes:["notes","comments"],revenue:["annualrevenue","revenue"],parent:["parentcompanyapollodata","parentcompany"],eco:["primaryecosystem","classification","ecosystem"],vendor:["targetvendortier","targetvendor"],concerns:["concerns"]};
const CLS_RULES=[["Enterprise App & ERP",/\b(erp|sap|salesforce|crm|dynamics 365|netsuite|odoo|sage|workday|infor|syspro|epicor|business central|oracle fusion)\b/g],["Business Automation",/\b(automation|low[- ]?code|no[- ]?code|power platform|power apps|power automate|uipath|rpa|robotic process|workflow|servicenow|zapier|mulesoft)\b/g],["Cloud Hyperscaler",/\b(cloud|aws|amazon web services|azure|gcp|google cloud|devops|kubernetes|cloud migration|managed services?|msp|hosting|iaas|landing zone)\b/g],["Data AI & Analytics",/\b(data|analytics|business intelligence|ai|artificial intelligence|machine learning|power bi|snowflake|databricks|big data|data warehouse|tableau)\b/g],["Cybersecurity & Networking",/\b(cyber ?security|security|firewall|network(?:ing)?|soc|siem|penetration|zero trust|infosec|vpn|sd-wan)\b/g],["Infrastructure & Storage",/\b(infrastructure|hardware|servers?|storage|data ?cent(?:er|re)s?|vmware|dell|hpe|netapp|backup|hyperconverged|colocation)\b/g],["Modern Workplace",/\b(microsoft 365|office 365|m365|modern workplace|workplace|collaboration|google workspace|intune|endpoint|help ?desk|exchange online|microsoft teams|sharepoint)\b/g]];
const cleanCo=n=>String(n||"").replace(/\s*\([^)]*\)\s*/g," ").replace(/[,]?\s+\b(proprietary limited|proprietary|pty ltd|pty|ltd|limited|inc|llc|llp|gmbh|corporation|corp|plc|pvt)\b\.?/gi,"").replace(/[\s,.]+$/,"").replace(/\s+/g," ").trim();
const deSf=t=>String(t).toLowerCase().replace(/\b(sales|service|marketing|experience|commerce|communications|financial services|health|revenue|nonprofit|data|industries|field service|manufacturing|loyalty) cloud\b/g," salesforce ");
function classify(kw,name){
 const ks=deSf(kw).split(/,\s*/).slice(0,15),sc=CLS_RULES.map(([k,re])=>{let v=0;ks.forEach((w,i)=>{if(w.match(re))v+=i<5?3:i<10?2:1});if(deSf(name).match(re))v+=4;return[k,v]}).sort((a,b)=>b[1]-a[1]);
 return{eco:sc[0][1]>0?sc[0][0]:"",weak:sc[0][1]-sc[1][1]<2};
}
const seqFor=(eco,t)=>/\bmsp\b|managed service provider/i.test(t)?"msp":/system integrat|\bsi\b/i.test(t)?"si":/resell|distribut|value[- ]added|\bvar\b/i.test(t)?"var":(CLASS_BY[eco]||{}).seq||"msp";
const money=v=>{const n=+String(v).replace(/[^0-9.]/g,"");return n>=1e9?"$"+(n/1e9).toFixed(1)+"B":n>=1e6?"$"+(n/1e6).toFixed(1)+"M":n?"$"+Math.round(n/1e3)+"K":""};
function smartRows(rows){
 const heads=Object.keys(rows[0]||{}),idx={};
 for(const f in ALIAS)for(const a of ALIAS[f]){const h=heads.find(x=>normH(x)===a);if(h){idx[f]=h;break}}
 const g=(r,f)=>idx[f]?String(r[idx[f]]??"").trim():"",hs=heads.map(normH);
 const format=hs.includes("apollocontactid")?"Apollo export":hs.includes("connectedon")?"LinkedIn connections export":"Spreadsheet";
 const comps=new Map(),people=[];
 rows.forEach(r=>{
  let first=g(r,"firstName"),last=g(r,"lastName");
  if(!first&&!last&&g(r,"fullName")){const p=g(r,"fullName").split(/\s+/);first=p.shift();last=p.join(" ")}
  const cname=cleanCo(g(r,"company")),key=cname.toLowerCase();
  if(!first&&!last&&!cname)return;
  const pc=normCountry(g(r,"pCountry")),country=normCountry(g(r,"coCountry"))||pc;
  let c=key?comps.get(key):null;
  if(key&&!c){
   const kw=g(r,"keywords"),tech=g(r,"tech"),given=CLASSES.find(x=>x.k.toLowerCase()===g(r,"eco").toLowerCase()),cl=given?{eco:given.k,weak:false}:classify(kw,cname),eco=cl.eco;
   const techs=[...new Set(tech.split(/,\s*/).filter(Boolean))].slice(0,6),rev=money(g(r,"revenue")),extra=[g(r,"concerns"),tech?"Tech: "+techs.join(", "):"",rev?"Revenue ~"+rev:"",g(r,"parent")?"Parent: "+g(r,"parent").replace(/\s*\(.*\)/,""):""].filter(Boolean).join(" · ");
   c={name:cname,country,website:g(r,"website")&&("https://"+g(r,"website").replace(/^https?:\/\/(www\.)?/i,"").replace(/\/$/,"")),linkedin:g(r,"coLinkedin")&&cleanLinkedIn(g(r,"coLinkedin")),teamSize:g(r,"employees").replace(/\.0$/,""),hq:g(r,"coCity"),industry:kw.split(/,\s*/).slice(0,3).join(", "),vendor:g(r,"vendor"),ecosystem:eco,weak:cl.weak,segment:seqFor(eco,kw.split(/,\s*/).slice(0,15).join(", ")+" "+cname+" "+g(r,"concerns")),notes:extra};
   comps.set(key,c)}
  if(!first&&!last)return;
  const loc=pc&&country&&pc!==country?"Based in "+[g(r,"pCity"),pc].filter(Boolean).join(", ")+".":"",stg=STAGES.find(x=>x.toLowerCase()===g(r,"stage").toLowerCase());
  people.push({firstName:first,lastName:last,company:cname||"Unknown company",role:g(r,"role"),email:g(r,"email").toLowerCase(),linkedin:cleanLinkedIn(g(r,"linkedin")),region:country,stage:/^(true|yes|1)$/i.test(g(r,"replied"))?"Replied":stg||"New lead",tags:g(r,"list"),notes:[loc,g(r,"notes")].filter(Boolean).join(" "),_c:c});
 });
 return{format,companies:[...comps.values()],people};
}
let smartDraft=null;
function openSmart(sheets,fileName){
 let companies=[],people=[],format="Spreadsheet";
 sheets.forEach(sh=>{if(!sh.rows||!sh.rows.length)return;const d=smartRows(sh.rows);format=d.format;companies=companies.concat(d.companies);people=people.concat(d.people)});
 if(!people.length&&!companies.length){alert("I couldn't find contacts in this file. It needs a name column or a company column.");return}
 const lists=[...new Set(people.map(p=>p.tags).filter(Boolean))];
 smartDraft={companies,people,format};
 document.getElementById("smartList").value=lists.length===1?lists[0]:fileName.replace(/\.[^.]+$/,"");
 document.getElementById("smartCountry").value="";document.getElementById("smartReclass").checked=false;
 renderSmart();openModal("smartModal");
}
const ecoOpts=v=>'<option value="">Not sure</option>'+CLASSES.map(c=>`<option${c.k===v?" selected":""}>${esc(c.k)}</option>`).join("");
const segOpts=v=>SEGS.map(x=>`<option value="${x[0]}"${x[0]===v?" selected":""}>${x[1]}</option>`).join("");
function renderSmart(){
 const d=smartDraft,seen=new Set(db.leads.map(dedupeKey)),dups=d.people.filter(p=>seen.has(dedupeKey(p))).length;
 document.getElementById("smartSummary").textContent=`${d.format} · ${d.people.length} people · ${d.companies.length} companies`+(dups?` · ${dups} already in your CRM (skipped)`:"");
 document.getElementById("smartRows").innerHTML=d.companies.map((c,i)=>`<tr><td><b>${esc(c.name)}</b>${c.hq?`<span class="helper" style="display:block">${esc(c.hq)}</span>`:""}</td><td>${c.country?chip(c.country)+" "+esc(c.country):"—"}</td><td>${d.people.filter(p=>p._c===c).length}</td><td><select data-sm-eco="${i}">${ecoOpts(c.ecosystem)}</select>${c.weak?'<span class="helper" style="display:block;color:var(--amber)">Low confidence, please check</span>':""}</td><td><select data-sm-seg="${i}">${segOpts(c.segment)}</select></td></tr>`).join("")||'<tr><td colspan="5" class="empty">No company information in this file.</td></tr>';
 document.getElementById("smartGo").textContent=`Import ${d.people.length-dups} people`+(d.companies.length?` and ${d.companies.length} companies`:"");
 document.getElementById("smartNote").textContent="Classification and sequence are guessed from each company's keywords and technologies. Change any that look wrong, because Message studio uses them to pick the ready message.";
}
function smartCommit(){
 const d=smartDraft;if(!d)return;
 const re=document.getElementById("smartReclass").checked,list=document.getElementById("smartList").value.trim(),dc=normCountry(document.getElementById("smartCountry").value),now=new Date().toISOString(),seen=new Set(db.leads.map(dedupeKey)),rec=new Map();let n=0,dup=0;
 d.companies.forEach(c=>{const k=c.name.toLowerCase();if(rec.has(k))return;let r=db.companies.find(x=>x.name.toLowerCase()===k);
  if(!r){r={id:uid(),name:c.name,country:c.country||dc,website:c.website||"",industry:c.industry||"",segment:c.segment,ecosystem:c.ecosystem,vendor:c.vendor||"",hq:c.hq||"",teamSize:c.teamSize||"",linkedin:c.linkedin||"",tags:"",notes:c.notes||"",createdAt:now};db.companies.push(r)}
  else{["country","website","industry","segment","ecosystem","vendor","hq","teamSize","linkedin","notes"].forEach(f=>{if(!r[f]&&c[f])r[f]=c[f]});if(re&&c.ecosystem){r.ecosystem=c.ecosystem;r.segment=c.segment;db.leads.forEach(l=>{if((l.company||"").toLowerCase()===k){l.ecosystem=r.ecosystem;l.segment=r.segment}})}}
  rec.set(k,r)});
 d.people.forEach(p=>{const r=p._c?rec.get(p._c.name.toLowerCase()):null,k=dedupeKey(p);if(seen.has(k)){dup++;return}seen.add(k);
  db.leads.push({id:uid(),firstName:p.firstName,lastName:p.lastName,company:r?r.name:p.company,role:p.role,linkedin:p.linkedin,email:p.email,region:p.region||(r&&r.country)||dc,source:d.format,stage:p.stage,nextFollowup:"",trigger:"",area:"",segment:r?r.segment:"",ecosystem:r?r.ecosystem:"",tags:list||p.tags,notes:p.notes,createdAt:now,updatedAt:now});n++});
 closeModal("smartModal");saveDB();navigate("prospects");
 const lf=document.getElementById("listFilter");if(list){lf.value=list;renderProspects()}
 toast(`${n} people and ${rec.size} companies imported`+(dup?`, ${dup} skipped as duplicates`:""));smartDraft=null;
}
document.getElementById("smartRows").addEventListener("change",e=>{
 const d=smartDraft,t=e.target;if(!d)return;
 if(t.dataset.smEco!==undefined){const c=d.companies[+t.dataset.smEco];c.ecosystem=t.value;c.weak=false;const hint=t.parentNode.querySelector(".helper");if(hint)hint.remove();if(CLASS_BY[t.value]){c.segment=CLASS_BY[t.value].seq;t.closest("tr").querySelector("[data-sm-seg]").value=c.segment}}
 if(t.dataset.smSeg!==undefined)d.companies[+t.dataset.smSeg].segment=t.value;
});
document.getElementById("smartGo").addEventListener("click",smartCommit);
["dragenter","dragover"].forEach(ev=>window.addEventListener(ev,e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes("Files")){e.preventDefault();document.body.classList.add("dragging")}}));
window.addEventListener("dragleave",e=>{if(!e.relatedTarget)document.body.classList.remove("dragging")});
window.addEventListener("drop",e=>{e.preventDefault();document.body.classList.remove("dragging");const f=e.dataTransfer&&e.dataTransfer.files[0];if(f)importBackup(f)});
function refreshBadges(){
 const nw=db.leads.filter(l=>l.stage==="New lead").length,nb=document.querySelector('.nav button[data-page="prospects"]');
 if(nb){let b=nb.querySelector(".nav-badge");if(!b){b=document.createElement("span");b.className="nav-badge";nb.appendChild(b)}b.textContent=nw;b.style.display=nw?"":"none"}
 const sf=document.getElementById("stageFilter");if(sf)[...sf.options].forEach(o=>{o.label=o.value?o.value+" ("+db.leads.filter(l=>l.stage===o.value).length+")":"All stages"});
 const cf=document.getElementById("classFilter");if(cf)[...cf.options].forEach(o=>{o.label=o.value?o.value+" ("+db.leads.filter(l=>l.ecosystem===o.value).length+")":"All classifications"});
 const nbtn=document.getElementById("newOnly");if(nbtn)nbtn.textContent="New leads ("+nw+")";
}
document.getElementById("newOnly").addEventListener("click",()=>{const sf=document.getElementById("stageFilter");sf.value=sf.value==="New lead"?"":"New lead";renderProspects()});
const ESTAGES=["Not emailed","Emailed","Follow-up 1 sent","Follow-up 2 sent","Replied","Bounced"],TERMINAL=["Replied","Qualified","Meeting booked","No reply","Not interested","Disqualified"],QKEY="outreachDesk.queue",PKEY="outreachDesk.panel",HAS_EXT=typeof chrome!=="undefined"&&!!(chrome.storage&&chrome.storage.local);
let tq={country:"",cls:"",list:""},personId=null,queue=null,bgWorkerOk=true,panelPrefs={dailyCap:20,weeklyCap:85};
function nextStep(l){
 const td=today();
 if(["Not interested","Disqualified","No reply"].includes(l.stage))return{t:"Closed",c:""};
 if(l.email&&l.emailNext&&l.emailNext<=td&&!["Replied","Bounced"].includes(l.emailStage))return{t:"Send email follow-up",c:"due"};
 if(l.stage==="New lead")return{t:cleanLinkedIn(l.linkedin)?"Send connection request":"Add a LinkedIn link",c:""};
 if(l.stage==="Connection request sent")return{t:"Wait for them to accept",c:""};
 if(l.stage==="Connected")return{t:"Send first message",c:"due"};
 if(["Replied","Qualified"].includes(l.stage))return{t:"Reply and book a call",c:"due"};
 if(l.stage==="Meeting booked")return{t:"Prepare for the meeting",c:""};
 if(l.nextFollowup)return l.nextFollowup<=td?{t:"Follow up on LinkedIn",c:"due"}:{t:"Follow up on "+l.nextFollowup,c:""};
 return{t:"Choose a follow-up date",c:""};
}
const nextStepHtml=l=>{const s=nextStep(l);return `<span class="step ${s.c}">${esc(s.t)}</span>`};
const sentToday=()=>{const d=new Date().toDateString();return db.activities.filter(a=>a.type==="Message sent"&&/Connection request/.test(a.detail||"")&&new Date(a.at).toDateString()===d).length};
const sentWeek=()=>db.activities.filter(a=>a.type==="Message sent"&&/Connection request/.test(a.detail||"")&&Date.now()-new Date(a.at)<6048e5).length;
const connectList=()=>db.leads.filter(l=>l.stage==="New lead"&&cleanLinkedIn(l.linkedin)&&(!tq.country||l.region===tq.country)&&(!tq.cls||l.ecosystem===tq.cls)&&(!tq.list||tagsOf(l).includes(tq.list)));
function emailTplFor(l){const id={"":"em1","Not emailed":"em1","Emailed":"em2"}[l.emailStage||""]||"em3";return db.templates.find(t=>t.id===id)||db.templates.find(t=>t.kind==="email")}
function splitEmail(t){const m=String(t).match(/^Subject:\s*(.*)\n+([\s\S]*)$/i);return m?{su:m[1].trim(),body:m[2].trim()}:{su:"",body:String(t).trim()}}
function openGmail(l,t){if(!l.email)return toast("Add their email address first");t=t||emailTplFor(l);if(!t)return;const m=splitEmail(fillTemplate(t.body,l));window.open("https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(l.email)+"&su="+encodeURIComponent(m.su)+"&body="+encodeURIComponent(m.body),"_blank","noopener")}
function logEmail(l,t){t=t||emailTplFor(l);const now=new Date().toISOString();l.emailStage=(t&&t.emailStage)||"Emailed";l.emailLast=now;l.emailNext=t?fuDays(t):"";l.updatedAt=now;addActivity(l.id,"Email sent",(t?t.name:"Email")+" · from Gmail");saveDB();toast("Email logged")}
const trow=(l,btn,sub)=>`<div class="trow" data-open-person="${esc(l.id)}"><div class="avatar" style="${avStyle(l)}">${esc(initials(l))}</div><div class="tmain"><b>${esc(fullName(l))}</b><span>${esc(sub||[l.role,l.company].filter(Boolean).join(" · "))}</span></div>${l.region?chip(l.region):""}${btn}</div>`;
function renderToday(){
 const el=document.getElementById("todayBody");if(!el)return;
 const td=today(),cl=connectList(),size=Math.max(1,Math.min(500,+db.settings.queueSize||25));
 const msgs=db.leads.filter(l=>l.nextFollowup&&l.nextFollowup<=td&&!TERMINAL.includes(l.stage)).sort((a,b)=>a.nextFollowup.localeCompare(b.nextFollowup));
 const eDue=db.leads.filter(l=>l.email&&l.emailNext&&l.emailNext<=td&&!["Replied","Bounced"].includes(l.emailStage)),eNew=db.leads.filter(l=>l.email&&!l.emailStage&&!l.emailNext&&["Connected","Initial message sent","Follow-up 1 sent","Follow-up 2 sent","Follow-up 3 sent","Follow-up 4 sent","Replied"].includes(l.stage));
 const emails=[...eDue.map(l=>[l,"Follow-up due "+l.emailNext]),...eNew.map(l=>[l,"Connected, not emailed yet"])];
 const opt=(arr,v)=>'<option value="">All</option>'+arr.map(x=>`<option${x===v?" selected":""}>${esc(x)}</option>`).join("");
 const qs=queue&&queue.active&&!queue.backgroundConnect,bgQ=queue&&queue.backgroundConnect?queue:null,countries=[...new Set(db.leads.map(l=>l.region).filter(Boolean))].sort(),lists=[...new Set(db.leads.flatMap(tagsOf))].sort();
 const runMode=db.settings.bgRunMode||"auto",withNote=!!db.settings.bgWithNote,nPick=Math.min(cl.length,size);
 const staleBanner=(HAS_EXT&&!bgWorkerOk&&runMode!=="fg")?`<div style="margin-bottom:10px;padding:10px 12px;border-radius:10px;border:1px solid #fecaca;background:#fef2f2;color:#991b1b;font-size:12.5px"><b>Extension Reload Needed:</b> Background worker is still cached on the old version. Open <code>chrome://extensions</code>, click <b>Reload (↻)</b> on <b>Outreach Desk</b>, then refresh this tab.</div>`:"";
 const bgRem=bgQ&&bgQ.nextRunAt&&bgQ.nextRunAt>Date.now()?Math.ceil((bgQ.nextRunAt-Date.now())/1000):0;
 const bgStatusBox=bgQ?`<div id="bgStatusBox" style="margin:12px 0 0;padding:10px 12px;border-radius:10px;border:1px solid ${bgQ.phase==="halted"?"#fecaca":"#bfdbfe"};background:${bgQ.phase==="halted"?"#fef2f2":"#eff6ff"};font-size:12.5px;width:100%">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
   <div><b>Background Connect (${bgQ.connectMode==="autononote"?"Blank · No Note":bgQ.connectMode==="dry"?"Dry Run":"With Note"}) · ${esc((bgQ.phase||"active").toUpperCase())}</b> · ${Math.min((bgQ.i||0)+(bgQ.done?0:1),bgQ.ids.length)} of ${bgQ.ids.length} · Sent <b>${bgQ.sent||0}</b> · Skipped <b>${(bgQ.skipped||[]).length}</b></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap">
    ${bgQ.active&&!bgQ.paused?'<button class="btn small" id="qBgPause">Pause</button>':""}
    ${(bgQ.paused||bgQ.phase==="halted")&&!bgQ.done?'<button class="btn small primary" id="qBgResume">Resume</button><button class="btn small" id="qBgSkip">Skip</button>':""}
    ${bgRem>0&&bgQ.active&&!bgQ.paused?'<button class="btn small" id="qBgNextNow">Next now</button>':""}
    ${bgQ.bgTabId!=null?'<button class="btn small" id="qBgFocus">Focus tab</button>':""}
    <button class="btn small danger" id="qStop">${bgQ.done||bgQ.phase==="halted"?"Dismiss":"Stop"}</button>
   </div>
  </div>
  <div style="margin-top:5px;color:#334155">${esc(bgQ.lastStatus||"")} ${bgRem>0&&bgQ.active&&!bgQ.paused?`<b data-bg-cd>(${bgRem}s)</b>`:""}</div>
  ${(bgQ.results&&bgQ.results.length)?`<details open style="margin-top:6px"><summary style="cursor:pointer;font-weight:600">Recent attempts (${bgQ.results.length})</summary><div style="margin-top:4px;max-height:140px;overflow:auto">${bgQ.results.slice(0,12).map(r=>`<div><b>${esc(r.name||r.leadId)}</b> · ${esc(r.outcome)} — ${esc(r.detail||"")}</div>`).join("")}</div><div style="margin-top:4px;display:flex;justify-content:flex-end"><button class="btn small" type="button" id="qBgCopyLog">Copy log</button></div></details>`:""}
 </div>`:"";
 const goLabel=runMode==="fg"?`Start queue · ${nPick} people`:(runMode==="dry"?`Dry run (background) · ${nPick} people`:`Start background connect (${withNote?"with note":"blank"}) · ${nPick} people`);
 const goDisabled=!HAS_EXT||!cl.length||(runMode!=="fg"&&!bgWorkerOk);
 el.innerHTML=`${db.leads.length?"":uploadBanner()}<div class="today-tiles"><div class="ttile"><span>To connect with</span><b>${cl.length}</b><small>new leads with a LinkedIn link</small></div><div class="ttile"><span>LinkedIn messages due</span><b>${msgs.length}</b><small>follow-ups due today or overdue</small></div><div class="ttile"><span>Emails to send</span><b>${emails.length}</b><small>Gmail follow-ups and first emails</small></div></div>
 <div class="panel qcard"><div class="panel-head"><div><h2>Connect queue</h2><p>${qs?`In progress: ${Math.min(queue.i+1,queue.ids.length)} of ${queue.ids.length}. Continue in the LinkedIn tab.`:(runMode==="fg"?"Work through new leads one by one. In the LinkedIn panel you choose whether you press Send yourself or the extension sends for you, with a random wait between people.":"Runs automatically in one background Chrome tab so you can keep working elsewhere. Falls back to trusted clicks when LinkedIn blocks synthetic clicks.")}</p></div>${qs?'<button class="btn small danger" id="qStop">Stop queue</button>':""}</div>
 <div class="panel-body">${staleBanner}<div class="qrow"><div class="field"><label>Country</label><select data-tq="country">${opt(countries,tq.country)}</select></div><div class="field"><label>Classification</label><select data-tq="cls">${opt(CLASSES.map(c=>c.k),tq.cls)}</select></div><div class="field"><label>List</label><select data-tq="list">${opt(lists,tq.list)}</select></div><div class="field"><label>People in this queue</label><input type="number" min="1" max="500" id="qSize" value="${size}"></div></div>
 <div class="qgo"><button class="btn primary" id="qStart"${goDisabled?" disabled":""}>${goLabel}</button><select id="qConnectMode" style="height:36px;border:1px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;background:#fff"><option value="auto"${runMode==="auto"?" selected":""}>Background · Auto-send</option><option value="dry"${runMode==="dry"?" selected":""}>Background · Dry run (test)</option><option value="fg"${runMode==="fg"?" selected":""}>Foreground window (classic)</option></select><span class="qmeter">${HAS_EXT?`Sent today: <b>${sentToday()}</b> / ${panelPrefs.dailyCap??20} · This week: <b>${sentWeek()}</b> / ${panelPrefs.weeklyCap??85} (LinkedIn limit ~100)`:"The connect queue needs the Outreach Desk Chrome extension. Open the CRM from the extension's toolbar icon."}</span>${HAS_EXT?(runMode==="fg"?`<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;color:var(--muted);margin-top:8px;width:100%"><input type="checkbox" id="qWin"${db.settings.queueWindow!==false?" checked":""}> Open the queue in its own window (recommended). It keeps running while you work in another window. Keep it visible: not minimised, not fully covered.</label>`:`<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;color:var(--ink);margin-top:8px;width:100%"><input type="checkbox" id="qWithNote"${withNote?" checked":""}> <span><b>Include connection note</b> (uses your templates; uncheck to send blank connection requests)</span></label>`):""}</div>${bgStatusBox}</div></div>
 <div class="grid-two"><div class="panel"><div class="panel-head"><div><h2>LinkedIn messages due</h2><p>Follow-ups to send today</p></div></div><div class="panel-body">${msgs.slice(0,8).map(l=>trow(l,`<button class="btn small" data-message="${esc(l.id)}">Message</button>`,l.stage+" · due "+l.nextFollowup)).join("")||'<div class="empty"><b>All caught up</b>No LinkedIn follow-ups are due.</div>'}</div></div>
 <div class="panel"><div class="panel-head"><div><h2>Emails to send</h2><p>Gmail follow-ups, one click to open a draft</p></div></div><div class="panel-body">${emails.slice(0,8).map(([l,sub])=>trow(l,`<button class="btn small" data-gmail="${esc(l.id)}">Gmail draft</button><button class="btn small" data-logmail="${esc(l.id)}">Mark sent</button>`,sub)).join("")||'<div class="empty"><b>No emails waiting</b>Add an email address to a person to track Gmail follow-ups.</div>'}</div></div></div>`;
 const tb=document.querySelector('.nav button[data-page="today"]');if(tb){let b=tb.querySelector(".nav-badge");if(!b){b=document.createElement("span");b.className="nav-badge";tb.appendChild(b)}const n=msgs.length+emails.length;b.textContent=n;b.style.display=n?"":"none"}
}
async function startQueue(){
 const size=Math.max(1,Math.min(500,+db.settings.queueSize||25)),ids=connectList().slice(0,size).map(l=>l.id);
 if(!ids.length)return toast("Nobody matches those filters");
 const runMode=db.settings.bgRunMode||"auto",withNote=!!db.settings.bgWithNote;
 if(runMode==="fg"){
  if(HAS_EXT&&queue&&queue.backgroundConnect&&chrome.runtime&&chrome.runtime.sendMessage)await chrome.runtime.sendMessage({type:"od.bgQueue.stop"}).catch(()=>{});
  await chrome.storage.local.set({[QKEY]:{active:true,ids,i:0,size,sent:0,skipped:[],startedAt:Date.now(),campaignId:CAMP.active?CAMP.active.id:""}});
  const url=cleanLinkedIn(db.leads.find(l=>l.id===ids[0]).linkedin);
  if(db.settings.queueWindow!==false&&chrome.windows&&chrome.windows.create){
   const w=Math.min(1000,Math.round(screen.availWidth*0.55)),hh=Math.min(screen.availHeight,1000),left=(screen.availLeft||0)+screen.availWidth-w;
   try{await chrome.windows.create({url,type:"normal",width:w,height:hh,left,top:screen.availTop||0,focused:true});toast("Queue started in its own window. Keep it visible while you work in this one.");return}catch(e){/* odd screen layout: let Chrome place it */}
   try{await chrome.windows.create({url,type:"normal",focused:true});toast("Queue started in its own window. Keep it visible while you work in this one.");return}catch(e){/* fall back to a tab */}
  }
  window.open(url,"_blank");toast("Queue started. Keep that tab on screen while it runs.");return;
 }
 if(!HAS_EXT||!chrome.runtime||!chrome.runtime.sendMessage)return toast("Background queue requires Chrome extension context.");
 if(!bgWorkerOk)return toast("Reload Outreach Desk on chrome://extensions first.");
 if(queue&&queue.active&&!confirm("A queue is already active. Replace it with the new background queue?"))return;
 const connectMode=runMode==="dry"?"dry":(withNote?"autonote":"autononote");
 if(runMode==="auto"&&!confirm(`Start Background Auto-Connect for ${ids.length} people (${withNote?"with personalized template note":"blank · no note"})?\n\nOutreach Desk will open one inactive LinkedIn tab in the background, respect daily/weekly caps and random waits, and send requests automatically.`))return;
 const qObj={id:"bg_"+Date.now().toString(36),active:true,backgroundConnect:true,connectMode,ids,size,i:0,sent:0,skipped:[],results:[],delays:[],tickSeq:0,startedAt:Date.now(),phase:"starting",lastStatus:"Starting background queue...",campaignId:CAMP.active?CAMP.active.id:""};
 queue=qObj;
 await chrome.runtime.sendMessage({type:"od.bgQueue.start",queue:qObj}).catch(()=>{});
 renderToday();
 toast(runMode==="dry"?"Background dry run started.":"Background Connect queue started.");
}
async function stopQueue(){if(HAS_EXT){if(chrome.runtime&&chrome.runtime.sendMessage)await chrome.runtime.sendMessage({type:"od.bgQueue.stop"}).catch(()=>{});await chrome.storage.local.remove(QKEY)}queue=null;renderToday()}
function openPerson(id){personId=id;renderPerson();document.getElementById("personModal").classList.add("show")}
function renderPerson(){
 const l=db.leads.find(x=>x.id===personId);if(!l){closeModal("personModal");return}
 const ems=db.templates.filter(t=>t.kind==="email"),pick=emailTplFor(l),hist=db.activities.filter(a=>a.leadId===l.id).slice(0,5);
 const sel=(f,arr,v)=>`<select data-pp="${f}">${arr.map(x=>`<option${x===v?" selected":""}>${esc(x)}</option>`).join("")}</select>`;
 document.getElementById("personBody").innerHTML=`<div class="pp-head"><div class="avatar big" style="${avStyle(l)}">${esc(initials(l))}</div><div style="min-width:0"><h3>${esc(fullName(l))}</h3><p>${esc([l.role,l.company].filter(Boolean).join(" · "))}</p><div>${l.region?chip(l.region)+" "+esc(l.region)+" ":""}${classPill(l.ecosystem)}</div></div><button class="close" data-close="personModal">×</button></div>
 <div class="pp-sec"><h4>LinkedIn</h4><div class="pp-row"><label>Stage</label>${sel("stage",STAGES,l.stage)}</div><div class="pp-row"><label>Next follow-up</label><input type="date" data-pp="nextFollowup" value="${esc(l.nextFollowup||"")}"></div><div class="pp-act"><button class="btn small primary" data-pact="draft">Draft message</button><button class="btn small" data-pact="profile">Open profile</button><button class="btn small" data-pact="reply">Log reply</button></div></div>
 <div class="pp-sec"><h4>Email (Gmail)</h4><div class="pp-row"><label>Email address</label><input data-pp="email" placeholder="name@company.com" value="${esc(l.email||"")}"></div><div class="pp-row"><label>Email status</label>${sel("emailStage",ESTAGES,l.emailStage||"Not emailed")}</div><div class="pp-row"><label>Next email</label><input type="date" data-pp="emailNext" value="${esc(l.emailNext||"")}"></div><div class="pp-row"><label>Template</label><select id="ppTpl">${ems.map(t=>`<option value="${esc(t.id)}"${pick&&t.id===pick.id?" selected":""}>${esc(t.name)}</option>`).join("")}</select></div><div class="pp-act"><button class="btn small primary" data-pact="gmail">Open Gmail draft</button><button class="btn small" data-pact="logEmail">Mark email sent</button></div><p class="helper" style="margin-top:10px">${l.emailLast?"Last emailed "+new Date(l.emailLast).toLocaleDateString()+". ":""}Gmail opens with the address, subject and message filled in. You press Send, then Mark email sent to set the next follow-up date.</p></div>
 <div class="pp-sec"><h4>Notes</h4><textarea data-pp="notes" style="min-height:90px">${esc(l.notes||"")}</textarea></div>
 <div class="pp-sec"><h4>History</h4><div class="activity-list">${hist.map(activityMarkup).join("")||'<p class="helper">Nothing logged yet.</p>'}</div></div>
 <div class="pp-sec"><button class="btn small" data-pact="edit">Edit all details</button></div>`;
}
document.getElementById("personBody").addEventListener("change",e=>{
 const t=e.target,l=db.leads.find(x=>x.id===personId);if(!l||!t.dataset.pp)return;
 const f=t.dataset.pp,v=t.value.trim(),prev=l[f]||"";if(prev===v||(f==="emailStage"&&v==="Not emailed"&&!prev))return;
 l[f]=f==="emailStage"&&v==="Not emailed"?"":v;l.updatedAt=new Date().toISOString();
 if(f==="stage")addActivity(l.id,"Stage changed",prev+" → "+v);
 saveDB();renderPerson();
});
document.getElementById("personBody").addEventListener("click",e=>{
 if(e.target.closest("[data-close]"))return closeModal("personModal");
 const b=e.target.closest("[data-pact]"),l=db.leads.find(x=>x.id===personId);if(!b||!l)return;
 const a=b.dataset.pact,t=db.templates.find(x=>x.id===(document.getElementById("ppTpl")||{}).value);
 if(a==="draft"){closeModal("personModal");openComposer(l.id)}
 if(a==="profile"){const u=cleanLinkedIn(l.linkedin);u?window.open(u,"_blank","noopener"):toast("No LinkedIn link saved")}
 if(a==="reply"){closeModal("personModal");openReply(l.id)}
 if(a==="gmail")openGmail(l,t);
 if(a==="logEmail"){logEmail(l,t);renderPerson()}
 if(a==="edit"){closeModal("personModal");editLead(l.id)}
});
document.getElementById("prospectRows").addEventListener("click",e=>{
 const b=e.target.closest("[data-open-person]");if(b)return openPerson(b.dataset.openPerson);
 if(e.target.closest("button,select,a,input"))return;
 const tr=e.target.closest("tr[data-row]");if(tr)openPerson(tr.dataset.row);
});
document.getElementById("todayBody").addEventListener("click",e=>{
 const g=e.target.closest("[data-gmail]");if(g){const l=db.leads.find(x=>x.id===g.dataset.gmail);if(l)openGmail(l);return}
 const k=e.target.closest("[data-logmail]");if(k){const l=db.leads.find(x=>x.id===k.dataset.logmail);if(l)logEmail(l);return}
 const m=e.target.closest("[data-message]");if(m){openComposer(m.dataset.message);return}
 if(e.target.id==="uploadOpen")return openUpload();if(e.target.id==="qStart")return startQueue();if(e.target.id==="qStop")return stopQueue();
 if(e.target.id==="qBgPause")return chrome.runtime.sendMessage({type:"od.bgQueue.pause"}).catch(()=>{});
 if(e.target.id==="qBgResume")return chrome.runtime.sendMessage({type:"od.bgQueue.resume"}).catch(()=>{});
 if(e.target.id==="qBgNextNow")return chrome.runtime.sendMessage({type:"od.bgQueue.nextNow"}).catch(()=>{});
 if(e.target.id==="qBgSkip")return chrome.runtime.sendMessage({type:"od.bgQueue.skip"}).catch(()=>{});
 if(e.target.id==="qBgFocus")return chrome.runtime.sendMessage({type:"od.bgQueue.focus"}).catch(()=>{});
 if(e.target.id==="qBgCopyLog"){const res=(queue&&queue.results)||[];const lines=res.map(r=>`${r.name||r.leadId||"?"} | ${r.outcome||""} | ${r.detail||""}`);const copyTxt=lines.join("\n")||((queue&&queue.lastStatus)||"No background attempts recorded yet.");window.__lastBgCopyLog=copyTxt;if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(copyTxt).then(()=>toast("Copied background queue log")).catch(()=>toast("Copied to memory (select Recent attempts if blocked)"));}else{toast("Log ready ("+lines.length+" rows)");}return}
 if(e.target.closest("button,select,input"))return;
 const r=e.target.closest("[data-open-person]");if(r)openPerson(r.dataset.openPerson);
});
document.getElementById("todayBody").addEventListener("change",e=>{const t=e.target;if(t.id==="qWithNote"){db.settings.bgWithNote=t.checked;saveDB();if(HAS_EXT&&queue&&queue.backgroundConnect&&queue.connectMode!=="dry"){chrome.runtime.sendMessage({type:"od.bgQueue.setMode",connectMode:t.checked?"autonote":"autononote"}).catch(()=>{});}renderToday()}if(t.id==="qConnectMode"){db.settings.bgRunMode=t.value;saveDB();renderToday()}if(t.dataset.tq){tq[t.dataset.tq]=t.value;renderToday()}if(t.id==="qWin"){db.settings.queueWindow=t.checked;saveDB()}if(t.id==="qSize"){db.settings.queueSize=Math.max(1,Math.min(500,+t.value||25));saveDB()}});
if(HAS_EXT&&chrome.runtime&&chrome.runtime.sendMessage){chrome.runtime.sendMessage({type:"od.ping"}).then(r=>{bgWorkerOk=!!(r&&r.bgConnect);if(!bgWorkerOk)renderToday();}).catch(()=>{bgWorkerOk=false;renderToday();});}
setInterval(()=>{const el=document.querySelector("[data-bg-cd]");if(!el||!queue||!queue.backgroundConnect||!queue.active||queue.paused||!queue.nextRunAt)return;const rem=Math.max(0,Math.ceil((queue.nextRunAt-Date.now())/1000));el.textContent="("+rem+"s)";},1000);
if(HAS_EXT){chrome.storage.onChanged.addListener((c,a)=>{if(a!=="local")return;if(c[QKEY]){queue=c[QKEY].newValue||null;renderToday()}if(c[PKEY]){const p=c[PKEY].newValue||{};panelPrefs={dailyCap:p.dailyCap??20,weeklyCap:p.weeklyCap??85};renderToday()}});chrome.storage.local.get([QKEY,PKEY]).then(r=>{queue=r[QKEY]||null;const p=r[PKEY]||{};panelPrefs={dailyCap:p.dailyCap??20,weeklyCap:p.weeklyCap??85};renderToday()})}

// ================= Campaigns: every campaign is its own folder =================
const CAMP_OK = !!window.showDirectoryPicker;
const CAMP = { root: null, perm: "off", list: [], active: null, counts: {}, busy: false, tplJson: "", backupDay: "", lastCounts: 0, mig: null };
const IDXKEY = "outreachDesk.index", ACTKEY = "outreachDesk.active";
const liSlug = u => { const m = String(u || "").match(/linkedin\.com\/in\/([^/?#]+)/i); if (!m) return ""; try { return decodeURIComponent(m[1]).toLowerCase(); } catch (e) { return m[1].toLowerCase(); } };
const campSlugOf = n => String(n || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "campaign";
const uniqueCampId = name => { const base = campSlugOf(name), used = new Set(CAMP.list.map(c => c.id)); let id = base, n = 2; while (used.has(id)) id = base + "-" + n++; return id; };
const readJSON = async (dir, name) => { try { const f = await (await dir.getFileHandle(name)).getFile(), t = await f.text(); return t.trim() ? JSON.parse(t) : null; } catch (e) { return null; } };
const readJSONStrict = async (dir, name) => {
  let h;
  try { h = await dir.getFileHandle(name); }
  catch (e) { if (e && e.name === "NotFoundError") return { exists: false, corrupt: false, data: null }; return { exists: false, corrupt: true, error: e, data: null }; }
  try {
    const f = await h.getFile(), t = await f.text();
    if (!t.trim()) return { exists: true, corrupt: false, data: null };
    return { exists: true, corrupt: false, data: JSON.parse(t) };
  } catch (e) { return { exists: true, corrupt: true, error: e, data: null }; }
};
const writeText = async (dir, name, text) => { const h = await dir.getFileHandle(name, { create: true }), w = await h.createWritable(); await w.write(text); await w.close(); return h; };
const writeJSON = (dir, name, obj) => writeText(dir, name, JSON.stringify(obj, null, 1));
const subdir = (dir, name) => dir.getDirectoryHandle(name, { create: true });
const metaOf = c => ({ id: c.id, name: c.name, createdAt: c.createdAt, lastOpened: c.lastOpened || "", archived: !!c.archived, sharedTemplates: c.sharedTemplates !== false });
const countsOf = d => { const t = today(); return { people: d.leads.length, fresh: d.leads.filter(l => l.stage === "New lead").length, due: d.leads.filter(l => l.nextFollowup && l.nextFollowup <= t && !TERMINAL.includes(l.stage)).length }; };
const ago = iso => { if (!iso) return "never"; const d = Math.floor((Date.now() - new Date(iso)) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? d + " days ago" : new Date(iso).toLocaleDateString(); };
const activeCamp = () => CAMP.active && CAMP.list.find(c => c.id === CAMP.active.id);

async function campPerm(ask) {
  if (!CAMP.root) return false;
  try { let p = await CAMP.root.queryPermission({ mode: "readwrite" }); if (p !== "granted" && ask) p = await CAMP.root.requestPermission({ mode: "readwrite" }); CAMP.perm = p === "granted" ? "on" : "prompt"; } catch (e) { CAMP.perm = "prompt"; }
  return CAMP.perm === "on";
}
async function campScan() {
  const list = [];
  for await (const [name, h] of CAMP.root.entries()) {
    if (h.kind !== "directory" || name.startsWith("_")) continue;
    const meta = await readJSON(h, "campaign.json"); if (!meta) continue;
    list.push({ ...meta, id: name, name: meta.name || name, dir: h });
  }
  list.sort((a, b) => String(b.lastOpened || "").localeCompare(String(a.lastOpened || "")) || a.name.localeCompare(b.name));
  CAMP.list = list; return list;
}
async function startFiles() {
  renderCampSwitch();
  if (!CAMP_OK) return resumeFile();
  const root = await kvGet("campRoot");
  if (!root) return resumeFile();
  CAMP.root = root;
  if (!(await campPerm(false))) { renderCampUi(); renderBackup(); return; } // after a browser restart: one click on Reconnect
  await campResume();
}
async function campResume() {
  await campScan();
  const want = localStorage.getItem("outreachDesk.activeCampaign");
  const c = CAMP.list.find(x => x.id === want && !x.archived) || CAMP.list.find(x => !x.archived);
  if (c) await campOpen(c.id, { resume: c.id === want }); else renderCampUi();
}
async function campReconnect() { if (await campPerm(true)) { await campResume(); toast("Reconnected to your campaigns folder"); } else toast("Couldn't reconnect. Try again."); }
async function campChooseRoot() {
  let h; try { h = await showDirectoryPicker({ id: "outreach-campaigns", mode: "readwrite" }); } catch (e) { if (!e || e.name !== "AbortError") toast("Couldn't open that folder"); return; }
  CAMP.root = h; await kvSet("campRoot", h); CAMP.perm = "on";
  await campScan();
  if (CAMP.list.length) { toast("Found " + CAMP.list.length + " campaign" + (CAMP.list.length === 1 ? "" : "s")); return campResume(); }
  openMigration();
}

// ---- open (switch to) a campaign: the screen gets exactly that campaign's data, never a mix
async function campOpen(id, opts = {}) {
  if (CAMP.busy) { campNextTarget = { id, opts }; return; }
  CAMP.busy = true;
  try {
    if (!(await campPerm(true))) { toast("Reconnect to your campaigns folder first"); renderCampUi(); return; }
    const c = CAMP.list.find(x => x.id === id); if (!c) { renderCampUi(); return; }
    const fromRemoteTab = !!opts.follow;
    const prevCampId = CAMP.active ? CAMP.active.id : "";
    const dbCampNow = localStorage.getItem(DB_CAMP_KEY) || "";
    const canResume = !!opts.resume && !opts.force && !fromRemoteTab && dbCampNow === c.id;
    const switching = !canResume;

    if (!fromRemoteTab && CAMP.active && CAMP.active.id !== c.id) {
      if (syncPromise) { try { await syncPromise; } catch (e) { /* flushed before leaving */ } }
      if (fileState === "on" && dirty) { try { await syncNow(true); } catch (e) { /* best-effort flush of previous campaign */ } }
    } else if (syncPromise) {
      try { await syncPromise; } catch (e) { /* ignore */ }
    }

    const dir = c.dir;
    const readRes = await readJSONStrict(dir, "data.json");
    if (readRes.corrupt) {
      toast("Couldn't read “" + c.name + "” (file busy or invalid JSON) — kept your current campaign untouched.");
      console.error("readJSONStrict failed for campaign", c.id, readRes.error);
      renderCampUi();
      return;
    }
    const raw = readRes.data;
    const shared = c.sharedTemplates !== false ? await readJSON(await subdir(CAMP.root, "_shared"), "templates.json") : null;
    const targetFh = await dir.getFileHandle("data.json", { create: true });

    campEpoch++;
    const myEpoch = campEpoch;
    fileState = "off";
    dirty = false;
    clearTimeout(wTimer);
    clearTimeout(idxTimer);

    if (switching && !fromRemoteTab) {
      queue = null;
      if (campBC && prevCampId && prevCampId !== c.id) {
        try { campBC.postMessage({ type: "campWillSwitch", fromId: prevCampId, toId: c.id, tabId: TAB_ID }); } catch (e) { /* ignore */ }
      }
      if (HAS_EXT) {
        try { if (chrome.runtime && chrome.runtime.sendMessage) await chrome.runtime.sendMessage({ type: "od.bgQueue.stop" }).catch(() => {}); await chrome.storage.local.remove(QKEY); } catch (e) { /* ignore */ } // a running queue belongs to the campaign you are leaving
      }
    }

    CAMP.active = { id: c.id, name: c.name, dir, sharedTemplates: c.sharedTemplates !== false };
    fh = targetFh;
    fhCampId = c.id;
    lastMod = 0;

    if (switching || fromRemoteTab) {
      const preNormCanon = raw && Array.isArray(raw.leads) ? canon(raw) : "";
      const incoming = raw && Array.isArray(raw.leads)
        ? JSON.parse(JSON.stringify(raw))
        : { leads: [], companies: [], activities: [], templates: [], settings: { ...(db.settings || {}) } };
      if (Array.isArray(shared) && shared.length) incoming.templates = JSON.parse(JSON.stringify(shared));
      localStorage.setItem("outreachDesk.activeCampaign", c.id);
      applyDB(incoming, c.id); // replace, do not merge across campaigns
      saveBase(c.id);
      fileState = "on"; CAMP.tplJson = st(db.templates); CAMP.backupDay = "";
      const fDisk = await fh.getFile();
      lastMod = fDisk.lastModified;
      await campBackupDaily(fh, c.id, myEpoch);
      if (!fromRemoteTab) {
        if (!preNormCanon || canon(db) !== preNormCanon) {
          await fWrite(fh, c.id, myEpoch);
        } else {
          fileInfo = "loaded " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          const si = document.getElementById("saveIndicator"); if (si) si.textContent = "Synced to " + fh.name;
        }
      }
    } else {
      fileState = "on"; CAMP.tplJson = st(db.templates); CAMP.backupDay = "";
      await campBackupDaily(fh, c.id, myEpoch);
      await syncNow(true);
    }

    c.lastOpened = new Date().toISOString(); await writeJSON(dir, "campaign.json", metaOf(c));
    localStorage.setItem("outreachDesk.activeCampaign", c.id);
    await campPublish();
    if (!fromRemoteTab && campBC) {
      try { campBC.postMessage({ type: "campSwitched", campId: c.id, tabId: TAB_ID }); } catch (e) { /* ignore */ }
    }
    renderCampUi(); renderBackup();
    if (!opts.stay) navigate("today"); else renderAll();
  } catch (e) {
    toast("Couldn't open that campaign");
    console.error(e);
    renderCampUi();
  } finally {
    CAMP.busy = false;
    const next = campNextTarget;
    campNextTarget = null;
    if (next && (!CAMP.active || CAMP.active.id !== next.id)) campOpen(next.id, next.opts);
  }
}

// ---- daily backups (keep 7), shared templates, and the small index the LinkedIn panel uses
async function campBackupDaily(targetFh = fh, expectedCampId = (CAMP.active ? CAMP.active.id : ""), expectedEpoch = campEpoch) {
  const day = today(); if (CAMP.backupDay === day || !CAMP.active || CAMP.active.id !== expectedCampId || expectedEpoch !== campEpoch || !targetFh) return;
  CAMP.backupDay = day;
  try {
    const bdir = await subdir(CAMP.active.dir, "backups"), name = "data-" + day + ".json";
    let there = true; try { await bdir.getFileHandle(name); } catch (e) { there = false; }
    if (!there && expectedEpoch === campEpoch && CAMP.active && CAMP.active.id === expectedCampId) {
      const t = await (await targetFh.getFile()).text();
      if (t.trim() && expectedEpoch === campEpoch && CAMP.active && CAMP.active.id === expectedCampId) await writeText(bdir, name, t); // the file as it was before today's first save
    }
    const names = []; for await (const [n, h] of bdir.entries()) if (h.kind === "file" && /^data-\d{4}-\d{2}-\d{2}\.json$/.test(n)) names.push(n);
    names.sort().reverse(); for (const n of names.slice(7)) await bdir.removeEntry(n);
  } catch (e) { /* a failed backup must never stop saving */ }
}
async function campAfterWrite(expectedCampId = (CAMP.active ? CAMP.active.id : ""), expectedEpoch = campEpoch, tplsSnapshot = db.templates) {
  try { if (expectedEpoch === campEpoch && CAMP.active && CAMP.active.id === expectedCampId && CAMP.active.sharedTemplates) { const j = st(tplsSnapshot); if (j !== CAMP.tplJson) { CAMP.tplJson = j; await writeJSON(await subdir(CAMP.root, "_shared"), "templates.json", tplsSnapshot); } } } catch (e) { /* ignore */ }
  if (expectedEpoch === campEpoch && CAMP.active && CAMP.active.id === expectedCampId) campIndexSoon();
}
const slugMap = d => { const m = {}; d.leads.forEach(l => { const s = liSlug(l.linkedin); if (s) m[s] = STAGES.indexOf(l.stage); }); return m; };
let idxTimer;
function campIndexSoon() { if (!HAS_EXT || !CAMP.active) return; clearTimeout(idxTimer); idxTimer = setTimeout(campPublish, 1200); }
async function campPublish(extra) {
  if (!HAS_EXT) return;
  try {
    const r = await chrome.storage.local.get(IDXKEY), idx = r[IDXKEY] || { camps: {} };
    if (CAMP.active) idx.camps[CAMP.active.id] = { name: CAMP.active.name, slugs: slugMap(db), people: db.leads.length };
    Object.assign(idx.camps, extra || {});
    const live = new Set(CAMP.list.filter(c => !c.archived).map(c => c.id));
    if (CAMP.list.length) Object.keys(idx.camps).forEach(k => { if (!live.has(k)) delete idx.camps[k]; });
    CAMP.list.forEach(c => { if (idx.camps[c.id]) idx.camps[c.id].name = c.name; });
    await chrome.storage.local.set({ [IDXKEY]: idx, [ACTKEY]: CAMP.active ? { id: CAMP.active.id, name: CAMP.active.name } : null });
  } catch (e) { /* ignore */ }
}
async function campRefreshCounts(force) {
  if (CAMP.perm !== "on" || (!force && Date.now() - CAMP.lastCounts < 30000)) return;
  CAMP.lastCounts = Date.now(); const extra = {};
  for (const c of CAMP.list) {
    if (CAMP.active && c.id === CAMP.active.id) continue;
    const raw = await readJSON(c.dir, "data.json"); if (!raw || !Array.isArray(raw.leads)) continue;
    CAMP.counts[c.id] = countsOf(raw); if (!c.archived) extra[c.id] = { name: c.name, slugs: slugMap(raw), people: raw.leads.length };
  }
  await campPublish(extra); renderCampaigns();
}

// ---- creating campaigns, and bringing your current data in
function groupLeads(mode) {
  const by = new Map();
  db.leads.forEach(l => { const k = mode === "country" ? (l.region || "No country") : mode === "list" ? (String(l.tags || "").split(",")[0].trim() || "No list") : "All"; if (!by.has(k)) by.set(k, []); by.get(k).push(l); });
  return [...by].map(([name, leads]) => ({ name, leads })).sort((a, b) => b.leads.length - a.leads.length);
}
function splitData(mode, oneName) {
  const groups = db.leads.length ? groupLeads(mode) : [{ name: "All", leads: [] }];
  const out = groups.map(g => ({ name: mode === "one" ? oneName : g.name, leads: g.leads, companies: [], activities: [] })), placed = new Set(), every = new Set(db.leads.map(l => l.id));
  out.forEach(g => {
    const keys = new Set(g.leads.map(l => normCo(l.company)).filter(Boolean)), ids = new Set(g.leads.map(l => l.id));
    g.companies = db.companies.filter(c => keys.has(normCo(c.name))); g.companies.forEach(c => placed.add(c.id));
    g.activities = db.activities.filter(a => ids.has(a.leadId));
  });
  db.companies.filter(c => !placed.has(c.id)).forEach(c => { (mode === "country" && out.find(g => g.name === c.country) || out[0]).companies.push(c); });
  db.activities.filter(a => !every.has(a.leadId)).forEach(a => out[0].activities.push(a)); // nothing is left behind
  return out;
}
async function campWrite(c, data) {
  const dir = await subdir(CAMP.root, c.id);
  await writeJSON(dir, "campaign.json", metaOf(c)); await writeJSON(dir, "data.json", { ...data, _meta: { app: "outreach-desk", savedAt: new Date().toISOString(), campaignId: c.id } }); await subdir(dir, "backups");
}
async function campMigrate() {
  const m = CAMP.mig; if (!m) return;
  const name = (document.getElementById("migName") ? document.getElementById("migName").value : m.name || "").trim() || "My first campaign";
  try {
    const now = new Date().toISOString(), hhmm = now.slice(11, 16).replace(":", "");
    await writeJSON(await subdir(CAMP.root, "_original"), "original-" + today() + "-" + hhmm + ".json", { ...db, _meta: { app: "outreach-desk", savedAt: now, note: "Everything exactly as it was before campaigns were set up." } });
    const sh = await subdir(CAMP.root, "_shared"); if (!(await readJSON(sh, "templates.json"))) await writeJSON(sh, "templates.json", db.templates);
    const parts = splitData(m.mode, name); CAMP.list = [];
    for (const g of parts) {
      const id = uniqueCampId(g.name), c = { id, name: g.name, createdAt: now, lastOpened: "", archived: false, sharedTemplates: true };
      await campWrite(c, { leads: JSON.parse(JSON.stringify(g.leads)), companies: g.companies, activities: g.activities, templates: db.templates, settings: db.settings });
      CAMP.list.push(c);
    }
    await campScan(); closeModal("campModal"); CAMP.mig = null;
    toast("Created " + parts.length + " campaign" + (parts.length === 1 ? "" : "s") + ". Your original is saved in _original.");
    const first = CAMP.list.find(c => c.name === parts[0].name) || CAMP.list[0];
    await campOpen(first.id, { stay: false, force: true });
  } catch (e) { toast("Couldn't create the campaigns"); console.error(e); }
}
async function campCreateNew() {
  const name = (document.getElementById("ncName").value || "").trim(); if (!name) return toast("Give the campaign a name");
  const mode = (document.querySelector('input[name="ncmode"]:checked') || {}).value || "empty", srcId = document.getElementById("ncFrom").value;
  const id = uniqueCampId(name), now = new Date().toISOString(), base = { playbookV1: true, seeded: (db.settings && db.settings.seeded) || [] };
  let settings = base;
  if (mode === "copy") { const src = CAMP.list.find(c => c.id === srcId); const raw = CAMP.active && CAMP.active.id === srcId ? db : src && await readJSON(src.dir, "data.json"); settings = { ...base, ...((raw && raw.settings) || {}) }; }
  const c = { id, name, createdAt: now, lastOpened: "", archived: false, sharedTemplates: true };
  try { await campWrite(c, { leads: [], companies: [], activities: [], templates: db.templates, settings }); await campScan(); closeModal("campModal"); await campOpen(id); toast("Created “" + name + "”"); } catch (e) { toast("Couldn't create the campaign"); }
}
async function campRename(id) {
  const c = CAMP.list.find(x => x.id === id); if (!c) return;
  const n = (prompt("New name for this campaign", c.name) || "").trim(); if (!n || n === c.name) return;
  c.name = n; await writeJSON(c.dir, "campaign.json", metaOf(c)); if (CAMP.active && CAMP.active.id === id) CAMP.active.name = n;
  await campPublish(); renderCampUi(); toast("Renamed");
}
async function campArchive(id, on) {
  const c = CAMP.list.find(x => x.id === id); if (!c) return;
  if (on && CAMP.active && CAMP.active.id === id) return toast("Open another campaign first, then archive this one");
  if (on && !confirm("Archive “" + c.name + "”? It moves out of your way. Nothing is deleted and you can restore it any time.")) return;
  c.archived = !!on; await writeJSON(c.dir, "campaign.json", metaOf(c)); await campPublish(); renderCampUi(); toast(on ? "Archived" : "Restored");
}

// ---- screens
function openMigration() {
  if (!db.leads.length) return openNewCampaign(true);
  CAMP.mig = { mode: "one", name: "My first campaign" }; paintMigration(); openModal("campModal");
}
function paintMigration() {
  const m = CAMP.mig, groups = groupLeads(m.mode);
  document.getElementById("campModalTitle").textContent = "Bring in your current data";
  document.getElementById("campModalSub").textContent = db.leads.length + " people · " + db.companies.length + " companies";
  const opt = (v, t, d) => `<label class="up-opt"><input type="radio" name="migmode" value="${v}"${m.mode === v ? " checked" : ""}><span><b>${t}</b><span class="helper">${d}</span></span></label>`;
  document.getElementById("campModalBody").innerHTML = `<p class="helper" style="margin:0 0 8px">Your current data becomes your first campaign. A full copy is saved untouched in the folder as <b>_original</b>, and your own data file is never changed.</p>
${opt("one", "Keep it as one campaign", "Everything stays together.")}${opt("country", "Split by country", "One campaign for each country.")}${opt("list", "Split by list", "One campaign for each list (the first list name on each person).")}
${m.mode === "one" ? `<div class="field" style="margin-top:12px"><label>Campaign name</label><input id="migName" value="${esc(m.name)}"></div>` : `<div class="up-stats" style="margin-top:12px;grid-template-columns:repeat(2,1fr)">${groups.slice(0, 10).map(g => `<div><b>${g.leads.length}</b><span>${esc(g.name)}</span></div>`).join("")}</div><p class="helper">${groups.length} campaign${groups.length === 1 ? "" : "s"}${groups.length > 10 ? " (the biggest 10 are shown)" : ""}.</p>`}
<div class="up-actions"><button class="btn primary" data-camp="migrate">${m.mode === "one" ? "Create campaign" : "Create " + groups.length + " campaigns"}</button></div>`;
}
function openNewCampaign(first) {
  const opts = CAMP.list.filter(c => !c.archived).map(c => `<option value="${esc(c.id)}"${CAMP.active && CAMP.active.id === c.id ? " selected" : ""}>${esc(c.name)}</option>`).join("");
  document.getElementById("campModalTitle").textContent = first ? "Create your first campaign" : "New campaign";
  document.getElementById("campModalSub").textContent = "Each campaign gets its own folder, people and backups.";
  document.getElementById("campModalBody").innerHTML = `<div class="field"><label>Name</label><input id="ncName" placeholder="e.g. Australia MSPs" autocomplete="off"></div>
<label class="up-opt"><input type="radio" name="ncmode" value="empty" checked><span><b>Start empty</b><span class="helper">No people yet.</span></span></label>
${opts ? `<label class="up-opt"><input type="radio" name="ncmode" value="copy"><span><b>Copy the setup from another campaign</b><span class="helper">Your sender name and settings, but not the people.</span><select id="ncFrom" style="margin-top:6px;height:34px;border:1px solid var(--line);border-radius:8px;padding:0 8px">${opts}</select></span></label>` : '<select id="ncFrom" class="hidden"></select>'}
<div class="up-actions"><button class="btn primary" data-camp="create">Create campaign</button></div>`;
  openModal("campModal"); setTimeout(() => { const i = document.getElementById("ncName"); if (i) i.focus(); }, 50);
}
function renderCampSwitch() {
  const el = document.getElementById("campSwitch"); if (!el) return;
  if (!CAMP_OK) { el.innerHTML = ""; return; }
  if (!CAMP.root) { el.innerHTML = '<div class="cs-l">Campaigns</div><button class="btn small" data-camp="setup">Set up campaigns</button>'; return; }
  if (CAMP.perm !== "on") { el.innerHTML = '<div class="cs-l">Campaigns</div><button class="btn small primary" data-camp="reconnect">Reconnect</button>'; return; }
  const live = CAMP.list.filter(c => !c.archived);
  el.innerHTML = '<div class="cs-l">Campaign</div><select id="campSelect" aria-label="Switch campaign">' + live.map(c => `<option value="${esc(c.id)}"${CAMP.active && CAMP.active.id === c.id ? " selected" : ""}>${esc(c.name)}</option>`).join("") + '<option value="__all">All campaigns…</option><option value="__new">+ New campaign…</option></select>';
}
function renderCampaigns() {
  if (typeof currentPage === "undefined" || currentPage !== "campaigns") return;
  const el = document.getElementById("campBody"); if (!el) return;
  if (!CAMP_OK) { el.innerHTML = '<div class="empty"><b>Campaigns need Chrome, Edge or Brave</b>This browser can’t keep campaigns in their own folders.</div>'; return; }
  if (!CAMP.root) { el.innerHTML = `<div class="panel"><div class="panel-body" style="display:grid;gap:12px;justify-items:start"><b style="font-size:17px">Give every campaign its own folder</b><p class="helper" style="margin:0;max-width:560px">Pick one folder on your computer, once. Each campaign becomes a subfolder with its own people, companies and daily backups. Your templates are shared by default. Your current data comes along safely.</p><button class="btn primary" data-camp="setup">Choose a folder</button></div></div>`; return; }
  const banner = CAMP.perm !== "on" ? '<div class="camp-banner"><span>Your browser needs one click to open the campaigns folder again.</span><button class="btn primary" data-camp="reconnect">Reconnect</button></div>' : "";
  const card = c => {
    const act = CAMP.active && CAMP.active.id === c.id, k = act ? countsOf(db) : CAMP.counts[c.id];
    return `<div class="camp-card${act ? " active" : ""}"><h3>${esc(c.name)}${act ? '<span class="camp-tag">Open</span>' : ""}</h3>
<div class="camp-stats"><div><b>${k ? k.people : "–"}</b><span>people</span></div><div><b>${k ? k.fresh : "–"}</b><span>new leads</span></div><div><b>${k ? k.due : "–"}</b><span>due today</span></div></div>
<div class="camp-foot"><span>Last opened ${esc(ago(c.lastOpened))}</span><span class="camp-links">${CAMP.perm === "on" && !act ? `<button data-camp="open" data-id="${esc(c.id)}">Open</button>` : ""}<button data-camp="rename" data-id="${esc(c.id)}">Rename</button><button data-camp="archive" data-id="${esc(c.id)}">Archive</button></span></div></div>`;
  };
  const live = CAMP.list.filter(c => !c.archived), arch = CAMP.list.filter(c => c.archived);
  el.innerHTML = `${banner}<div class="camp-grid">${live.map(card).join("")}<div class="camp-card camp-new"><b>New campaign</b><p class="helper" style="margin:0">Empty, or copy the setup from another.</p><button class="btn primary" data-camp="new">+ New campaign</button></div></div>
${arch.length ? `<h3 style="margin:26px 0 10px;font-size:14px">Archived (${arch.length})</h3><div class="camp-grid">${arch.map(c => `<div class="camp-card"><h3>${esc(c.name)}</h3><div class="camp-foot"><span>Nothing deleted</span><span class="camp-links"><button data-camp="restore" data-id="${esc(c.id)}">Restore</button></span></div></div>`).join("")}</div>` : ""}`;
  campRefreshCounts();
}
function renderCampUi() { renderCampSwitch(); renderCampaigns(); }
function campBackupNote(el) {
  el.classList.toggle("warn", CAMP.perm !== "on");
  el.innerHTML = CAMP.perm !== "on"
    ? `<div class="fc-t"><i class="dot warn"></i>Reconnect your folder</div><p>Your browser needs one click to open ${esc(CAMP.root.name)} again.</p><button class="btn small primary" data-act="campReconnect">Reconnect</button>`
    : `<div class="fc-t"><i class="dot on"></i>Campaigns folder</div><p>${esc(CAMP.root.name)} · ${esc(CAMP.active ? CAMP.active.name : "no campaign open")}${fileInfo ? " · " + esc(fileInfo) : ""}</p>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-camp]"); if (!b) return; const a = b.dataset.camp, id = b.dataset.id;
  if (a === "setup") campChooseRoot(); else if (a === "reconnect") campReconnect(); else if (a === "open") campOpen(id);
  else if (a === "new") openNewCampaign(false); else if (a === "create") campCreateNew(); else if (a === "migrate") campMigrate();
  else if (a === "rename") campRename(id); else if (a === "archive") campArchive(id, true); else if (a === "restore") campArchive(id, false);
});
document.addEventListener("change", e => {
  if (e.target.id === "campSelect") { const v = e.target.value; if (v === "__all") { renderCampSwitch(); navigate("campaigns"); } else if (v === "__new") { renderCampSwitch(); openNewCampaign(false); } else if (!CAMP.active || v !== CAMP.active.id) { campOpen(v); } }
  if (e.target.name === "migmode" && CAMP.mig) { const n = document.getElementById("migName"); if (n) CAMP.mig.name = n.value; CAMP.mig.mode = e.target.value; paintMigration(); }
});
document.getElementById("backupNote").addEventListener("click", e => { const b = e.target.closest('[data-act="campReconnect"]'); if (b) campReconnect(); });

setStageOptions();refreshTemplateOptions();navigate("today");stamp();if(!localStorage.getItem(KEY))saveDB();if(repairInfo.n||repairInfo.country){saveDB();toast("Tidied "+repairInfo.n+" people: "+repairInfo.stage+" stage names fixed, "+repairInfo.linked+" linked to their company, "+repairInfo.cls+" classifications updated, "+repairInfo.country+" country names tidied")}startFiles();
})();
