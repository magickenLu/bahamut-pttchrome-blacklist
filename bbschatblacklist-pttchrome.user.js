// ==UserScript==
// @name         巴哈姆特 BBS 指定 ID 遮罩（PttChrome 版）
// @namespace    https://iamchucky.github.io/PttChrome/bahamut-mask
// @version      1.0.2
// @license      MIT
// @description  PttChrome 巴哈姆特 BBS 專用：遮罩指定 ID、標題、文章、引述及圖片預覽。
// @match        https://iamchucky.github.io/PttChrome/*
// @grant        GM.getValue
// @grant        GM.setValue
// @run-at       document-idle
// @noframes
// ==/UserScript==

// 來源：巴哈姆特 BBS Chat 板 maply73（落葉）的 Term 版「巴哈姆特 BBS 指定 ID 遮罩」v1.1.1。
// PttChrome 版由 magickenLu 透過 ChatGPT 協助，經原作者授權重新實作；請保留來源署名。
// 本 PttChrome 移植版採 MIT License；不代表原 Term 版或 PttChrome 本體改採 MIT。
/*
MIT License

Copyright (c) 2026 magickenLu

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// 不修改終端文字、不傳送資料、不使用 PttChrome 內建黑名單。
(async function () {
    'use strict';
    if (new URL(location.href).searchParams.get('site')?.toLowerCase() !== 'bbs.gamer.com.tw') return;
    const SEL = 'span[type="bbsrow"][srow]';
    const ID = /^[a-z0-9_][a-z0-9_-]*$/i;
    const LIST = /編\s*號\s+日\s*期\s+作\s*者\s+文\s*章\s*標\s*題/;
    const AUTHOR = /^\s*作\s*者\s+([a-z0-9_][a-z0-9_-]*)(?=\s|[（(]|$)/i;
    const TITLE = /^\s*標\s*題\s+/;
    const DATE = /^\s*時\s*間\s+/;
    const STATUS = /^\s*(?:瀏覽\s*P\s*\.\s*(\d+)(?:\/\d+)?\s*\(\s*\d+%\s*\)|文章選讀|瀏覽\s*第\s*(\d+)(?:\/\d+)?\s*頁)/;
    const CITE = /^※\s*引述\s*[《〈]\s*([a-z0-9_][a-z0-9_-]*)(?=[\s(（》〉])/i;
    const normalize = s => s.replace(/\u00a0/g, ' ');
    const keyLine = s => s.trimEnd();
    const listEntry = s => {
        // 日期之前保留固定終端欄位；作者與標題之間至少一個空格。
        const m = s.match(/^[ >＞][ \d]{5}[\x20-\x7e]{4}\d{1,2}\/\d{1,2}\s+([a-z0-9_][a-z0-9_-]*)(?=\s)/i);
        if (!m) return null;
        const start = m[0].length - m[1].length;
        return { author: m[1].toLowerCase(), start, selected: /^[>＞]/.test(s) };
    };
    function headerOf(rows) {
        for (let i = 0; i < Math.min(4, rows.length - 2); i++) {
            const a = rows[i].match(AUTHOR), t = rows[i+1].match(TITLE);
            if (!a || !t || !DATE.test(rows[i+2])) continue;
            const board = /\s+看\s*板\s*[:：]?\s+\S+\s*$/.exec(rows[i]);
            let start = i+3;
            while (/^\s*[─━═\-]{5,}\s*$/.test(rows[start] || '')) start++;
            return { i, author:a[1].toLowerCase(), aStart:a[0].length-a[1].length,
                aEnd:rows[i].slice(0,board?.index ?? rows[i].length).trimEnd().length,
                tStart:t[0].length, start, identity:rows.slice(i,i+3).map(keyLine).join('\n') };
        }
        return null;
    }
    let article = null, selected = null, navHint = false;
    function analyze(rows) {
        const result = [];
        const add = (i, owner, from=0, to=rows[i].length) => { if(owner && to>from) result.push({i,owner,from,to}); };
        if (rows.slice(0,4).some(s=>LIST.test(s))) {
            article = null; selected = null; navHint = false;
            rows.forEach((s,i)=>{ const e=listEntry(s); if(e){add(i,e.author,e.start); if(e.selected) selected=e.author;} });
            return result;
        }
        const h = headerOf(rows);
        let statusIndex = -1, page = null;
        for(let i=rows.length-1;i>=Math.max(0,rows.length-4);i--){
            const m=rows[i].match(STATUS); if(m){statusIndex=i;page=Number(m[1]||m[2])||null;break;}
        }
        const easy = statusIndex<0 && rows.length>24 && !!h;
        if(statusIndex<0 && !easy) { article=null;selected=null;navHint=false;return result; }
        const end = statusIndex<0 ? rows.length : statusIndex;
        if(h){
            if(!article || article.identity!==h.identity) article={author:h.author,identity:h.identity,screens:new Map(),last:null};
            add(h.i,h.author,h.aStart,h.aEnd);add(h.i+1,h.author,h.tStart);
        } else if(!article && selected && page===1) {
            article={author:selected,identity:null,screens:new Map(),last:null};
        }
        selected=null;
        const start=h?.start ?? 0;
        const body=rows.slice(start,end).map(keyLine);
        const key=JSON.stringify([page,body]);
        let authors=[article?.author];
        if(!h && article){
            const exact=article.screens.get(key);
            if(exact) authors=exact.initial.slice();
            else {
                // 以唯一、非空的連續重疊行找回該行開始前的引述上下文。
                let best=null, ambiguous=false;
                for(const prev of article.screens.values()){
                    for(let j=0;j<prev.body.length;j++){
                        let n=0, useful=0;
                        while(j+n<prev.body.length && n<body.length && prev.body[j+n]===body[n]){
                            if(body[n].trim() && !/^[-─━═>\s]+$/.test(body[n])) useful++;n++;
                        }
                        if(!useful) continue;
                        const candidate={n,useful,context:prev.before[j]};
                        if(!best || useful>best.useful || useful===best.useful && n>best.n){best=candidate;ambiguous=false;}
                        else if(useful===best.useful && n===best.n && JSON.stringify(candidate.context)!==JSON.stringify(best.context)) ambiguous=true;
                    }
                }
                const adjacent=page!==null && article.last?.page!=null && Math.abs(page-article.last.page)===1;
                if(best && !ambiguous) authors=best.context.slice();
                else if(navHint || adjacent) authors=[article.author]; // 跳頁時未知引述不猜測
                else if(!best){article=null;authors=[];}
            }
        }
        const initial=authors.slice(), before=[];
        for(let i=start;i<end;i++){
            before.push(authors.slice());
            const text=rows[i].trim();
            if(!text){ // 空白 ANSI 色塊也遮罩；不改變引述上下文
                add(i,authors[authors.length-1]);continue;
            }
            const prefix=text.match(/^(?:[>＞]\s*)+/)?.[0]||'';
            const depth=(prefix.match(/[>＞]/g)||[]).length;
            const content=text.slice(prefix.length);
            if(!content) {add(i,authors[depth]);continue;}
            authors.length=depth+1;
            const cited=content.match(CITE);
            if(cited){authors[depth+1]=cited[1].toLowerCase();add(i,authors[depth+1]);}
            else if(!/^(?:--$|※\s*(?:Origin|發信站)\s*[:：])/i.test(content)) add(i,authors[depth]);
        }
        if(article){
            const snap={body,before,initial,page};article.screens.set(key,snap);article.last=snap;
            if(article.screens.size>64) article.screens.delete(article.screens.keys().next().value);
        }
        navHint=false;return result;
    }
    let ids=new Set(), enabled=true;
    const saved=await Promise.allSettled([GM.getValue('blockedIds',[]),GM.getValue('maskEnabled',true)]);
    if(saved[0].status==='fulfilled' && Array.isArray(saved[0].value)) ids=new Set(saved[0].value.filter(x=>typeof x==='string'&&ID.test(x)).map(x=>x.toLowerCase()));
    if(saved[1].status==='fulfilled') enabled=saved[1].value!==false;
    const css=document.createElement('style');
    css.textContent=`#bhpc-mask-layer{position:fixed;inset:0;pointer-events:none;z-index:1;overflow:hidden} #bhpc-mask-layer>div{position:absolute;background:#333;pointer-events:none} #picPreview[data-bhpc-hide],#picLoading[data-bhpc-hide]{visibility:hidden!important} [data-bhpc-media]{visibility:hidden!important}`;
    document.head.append(css);
    const layer=document.createElement('div');layer.id='bhpc-mask-layer';layer.setAttribute('aria-hidden','true');
    const controls=document.createElement('div');controls.style.cssText='position:fixed;top:5px;right:5px;z-index:4;display:flex;gap:4px';
    const btnStyle='padding:4px 8px;background:#282828;color:white;border:1px solid #858585;border-radius:4px;font:13px sans-serif;cursor:pointer;white-space:nowrap';
    function button(text){const b=document.createElement('button');b.type='button';b.textContent=text;b.style.cssText=btnStyle;return b;}
    const toggle=button(''), settings=button('名單');controls.append(toggle,settings);
    const dialog=document.createElement('dialog');dialog.style.cssText='background:#232323;color:#fff;color-scheme:dark;border:1px solid #888;border-radius:8px;padding:18px;width:min(24em,80vw);font:16px/1.5 sans-serif;';
    const form=document.createElement('form');const label=document.createElement('label');label.textContent='ID 遮罩名單';
    const input=document.createElement('textarea');input.rows=8;input.spellcheck=false;input.style.cssText='display:block;box-sizing:border-box;width:100%;background:#121212;color:#fff;border:1px solid #aaa;padding:6px;font:inherit';label.append(input);
    const help=document.createElement('div');help.textContent='每行一個 ID，也可用空格或逗號分隔。';
    const notice=document.createElement('p');notice.setAttribute('role','status');
    const save=button('儲存'),cancel=button('取消');save.type='submit';form.append(label,help,notice,save,cancel);dialog.append(form);
    document.body.append(layer,controls,dialog);
    const focusTerm=()=>document.getElementById('t')?.focus({preventScroll:true});
    for(const el of [controls,dialog]) for(const type of ['keydown','keyup','keypress','mousedown','mouseup','click','mouseover','mousemove','contextmenu','input','paste','compositionstart','compositionend']) el.addEventListener(type,e=>e.stopPropagation());
    window.addEventListener('mousewheel',e=>{if(dialog.open)e.stopImmediatePropagation();},true);
    function updateToggle(){toggle.textContent=enabled?'遮罩：開':'遮罩：關';toggle.style.background=enabled?'#174434':'#282828';toggle.setAttribute('aria-pressed',String(enabled));}
    updateToggle();
    toggle.addEventListener('click',async()=>{const old=enabled;enabled=!enabled;toggle.disabled=true;updateToggle();refresh();try{await GM.setValue('maskEnabled',enabled);}catch{enabled=old;updateToggle();refresh();}finally{toggle.disabled=false;focusTerm();}});
    settings.addEventListener('click',()=>{input.value=[...ids].join('\n');notice.textContent='';dialog.showModal();input.focus();});
    cancel.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',focusTerm);
    form.addEventListener('submit',async e=>{e.preventDefault();const entries=input.value.split(/[\s,，、]+/).filter(Boolean);const invalid=entries.find(x=>!ID.test(x));if(invalid){notice.textContent='ID 格式有誤：'+invalid;return;}const next=[...new Set(entries.map(x=>x.toLowerCase()))];save.disabled=true;try{await GM.setValue('blockedIds',next);ids=new Set(next);dialog.close();refresh();}catch{notice.textContent='儲存失敗，請再試。';}finally{save.disabled=false;}});
    let maskedLinks=new Set(), media=new Set(), pointer=null, queued=false, previousKey=null, classification=[];
    const previewHide=hide=>{for(const id of ['picPreview','picLoading'])document.getElementById(id)?.toggleAttribute('data-bhpc-hide',hide);};
    function isMaskedLink(target){return target instanceof Element && maskedLinks.has(target.closest('a'));}
    document.addEventListener('mouseover',e=>{pointer=e.target;if(enabled&&isMaskedLink(e.target)){previewHide(true);e.stopImmediatePropagation();}else previewHide(false);},true);
    document.addEventListener('mousemove',e=>{pointer=e.target;previewHide(enabled&&isMaskedLink(e.target));},true);
    document.addEventListener('mouseout',e=>{pointer=e.relatedTarget;previewHide(enabled&&isMaskedLink(pointer));},true);
    document.addEventListener('keydown',e=>{if(!dialog.open && !controls.contains(e.target)) navHint=['PageUp','PageDown','Home','End',' ','ArrowUp','ArrowDown'].includes(e.key);},true);
    document.addEventListener('wheel',()=>{if(!dialog.open)navHint=true;},true);
    function ranges(el,from,to){
        const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let offset=0;const found=[];
        while(walker.nextNode()){
            const node=walker.currentNode, length=node.length, next=offset+length;
            if(next>from && offset<to){const r=document.createRange();r.setStart(node,Math.max(0,from-offset));r.setEnd(node,Math.min(length,to-offset));found.push(r);}
            offset=next;if(offset>=to)break;
        }return found;
    }
    function refresh(){
        queued=false;const root=document.getElementById('mainContainer');
        const nodes=root&&root.getClientRects().length?[...root.querySelectorAll(SEL)]:[];
        const rows=nodes.map(el=>normalize(el.textContent));
        const screenKey=JSON.stringify(rows.map(keyLine));
        if(screenKey!==previousKey){classification=analyze(rows);previousKey=screenKey;}
        maskedLinks=new Set();const nextMedia=new Set(), blocks=[];
        if(enabled)for(const m of classification){if(!ids.has(m.owner))continue;const el=nodes[m.i];if(!el)continue;
            // Whole-row opaque rectangles cover ANSI background and glyphs; partial ranges leave date/cursor intact.
            const rr=el.getBoundingClientRect();
            const rects=[];
            for(const r of ranges(el,m.from,m.to)){
                for(const rect of r.getClientRects())if(rect.width>0&&rect.height>0)rects.push(rect);
                const anchor=r.startContainer.parentElement?.closest('a');if(anchor)maskedLinks.add(anchor);
            }
            if(rects.length){
                const left=Math.min(...rects.map(r=>r.left)),right=Math.max(...rects.map(r=>r.right));
                const top=Math.min(...rects.map(r=>r.top),rr.top),bottom=Math.max(...rects.map(r=>r.bottom),rr.bottom);
                const b=document.createElement('div');b.style.cssText=`left:${left}px;top:${top}px;width:${right-left}px;height:${bottom-top}px`;blocks.push(b);
            }
            if(m.from===0&&m.to>=rows[m.i].length){for(const item of el.querySelectorAll('img,video,iframe'))nextMedia.add(item);}
        }
        for(const item of media)if(!nextMedia.has(item))item.removeAttribute('data-bhpc-media');
        for(const item of nextMedia)item.setAttribute('data-bhpc-media','');media=nextMedia;
        layer.replaceChildren(...blocks);
        previewHide(enabled&&isMaskedLink(pointer));
    }
    function schedule(){if(!queued){queued=true;requestAnimationFrame(refresh);}}
    // PttChrome may replace complete rows or their contents. Ignore our own UI and preview changes.
    new MutationObserver(changes=>{if(changes.some(m=>m.target===document.body||m.target instanceof Element&&m.target.closest('#BBSWindow')||m.target.parentElement?.closest('#BBSWindow')))schedule();}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['style','class','hidden']});
    window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,true);document.fonts?.ready.then(schedule);schedule();
})();
