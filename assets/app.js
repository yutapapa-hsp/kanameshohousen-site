/* =====================================================================
   かなめ｜日干別処方箋サイト  描画ロジック
   site-data.js を読み込んで index / type を描画する。
   コンテンツは触らない（更新は data/site-data.js だけ）。
   ===================================================================== */
(function(){
  "use strict";
  var D = (typeof SITE_DATA !== "undefined") ? SITE_DATA : null;
  var $  = function(s,r){ return (r||document).querySelector(s); };
  var el = function(tag,cls,txt){ var e=document.createElement(tag); if(cls)e.className=cls; if(txt!=null)e.textContent=txt; return e; };

  /* ---- 五行色から派生色を作る ---- */
  function hexRGB(h){ h=h.replace('#',''); if(h.length===3){h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];}
    return [parseInt(h.substr(0,2),16),parseInt(h.substr(2,2),16),parseInt(h.substr(4,2),16)]; }
  function applyTypeColor(node,hex){
    var c=hexRGB(hex);
    node.style.setProperty('--type', hex);
    node.style.setProperty('--type-ink', hex);
    node.style.setProperty('--type-soft','rgba('+c[0]+','+c[1]+','+c[2]+',.14)');
    node.style.setProperty('--type-line','rgba('+c[0]+','+c[1]+','+c[2]+',.42)');
  }

  /* ---- 日付ユーティリティ ---- */
  function fmtDate(s){ var p=(s||'').split('-'); return p.length===3 ? (p[0]+'.'+p[1]+'.'+p[2]) : s; }
  function isNew(s){
    var p=(s||'').split('-'); if(p.length!==3) return false;
    var d=new Date(+p[0], +p[1]-1, +p[2]);
    var diff=(Date.now()-d.getTime())/86400000;
    return diff>=0 && diff<=14;
  }
  function byDateDesc(a,b){ return (b.date||'').localeCompare(a.date||''); }

  function typeById(id){
    for(var i=0;i<D.types.length;i++){ if(D.types[i].id===id) return D.types[i]; }
    return null;
  }

  /* ================================================================
     index.html
  ================================================================ */
  function renderIndex(){
    /* お知らせ */
    if(D.meta && D.meta.notice){
      var n=$('#notice'); n.textContent=D.meta.notice; n.classList.remove('hidden');
    }
    /* タイプ一覧 */
    var list=$('#typeList');
    D.types.forEach(function(t){
      var a=el('a','type-card'); a.href='type.html?t='+encodeURIComponent(t.id);
      a.style.borderLeftColor=t.color;
      var kan=el('span','kan',t.kanji); kan.style.color=t.color;
      var body=el('div','tc-body');
      body.appendChild(el('div','tc-name',t.name));
      body.appendChild(el('div','tc-sub', t.gogyo+'＝'+t.kanji+'（'+t.yomi+'）'));
      a.appendChild(kan); a.appendChild(body); a.appendChild(el('span','arrow','→'));
      list.appendChild(a);
    });
    /* 診断リンク */
    var fb=$('#finderBtn');
    if(D.links && D.links.shindan){ fb.href=D.links.shindan; }
    else { fb.parentNode.style.display='none'; }
    /* 更新型の一言 */
    if(D.meta && D.meta.running_note){
      var rn=$('#runningNote'); if(rn){ rn.textContent=D.meta.running_note; rn.classList.remove('hidden'); }
    }
    /* 更新履歴（最新3件） */
    var up=$('#updates');
    (D.updates||[]).slice(0,3).forEach(function(u){
      var row=el('div','update-row');
      row.appendChild(el('div','u-date',fmtDate(u.date)));
      row.appendChild(el('div','u-text',u.text));
      up.appendChild(row);
    });
    /* 更新日 */
    var uat=$('#updatedAt'); if(uat && D.meta) uat.textContent='最終更新 '+fmtDate(D.meta.updated_at);
  }

  /* ================================================================
     type.html
  ================================================================ */
  function getParam(name){
    var m=new RegExp('[?&]'+name+'=([^&]*)').exec(window.location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g,' ')) : '';
  }

  /* 見出し付きセクションを組む小ヘルパー */
  function block(cls, heading, buildBody){
    var sec=el('section','block '+(cls||''));
    var h=el('h2','block-h'); h.appendChild(el('span','dot')); h.appendChild(el('span',null,heading));
    sec.appendChild(h);
    buildBody(sec);
    return sec;
  }
  function para(text){ return el('p','block-p',text); }
  function bullets(cls,arr){
    var ul=el('ul',cls);
    (arr||[]).forEach(function(x){ ul.appendChild(el('li',null,x)); });
    return ul;
  }

  function renderType(){
    var id=getParam('t');
    var t=id ? typeById(id) : null;

    if(!t){
      $('#typeMain').classList.add('hidden');
      $('#typeError').classList.remove('hidden');
      return;
    }
    document.title=t.name+'｜'+D.meta.title;

    var main=$('#typeMain');
    applyTypeColor(main, t.color);

    /* 帯 */
    $('#bWm').textContent=t.kanji;
    $('#bName').textContent=t.name;
    $('#bKan').textContent=t.gogyo+'＝'+t.kanji+'（'+t.yomi+'）';
    $('#bLead').textContent=t.lead||'';

    var body=$('#typeBody');

    /* 1) 素材 */
    if(t.tale) body.appendChild(block('', 'この素材について', function(s){ s.appendChild(para(t.tale)); }));

    /* 2) あるある */
    if(t.aruaru && t.aruaru.length) body.appendChild(block('', 'こんな自分、ありませんか', function(s){
      s.appendChild(bullets('check-list', t.aruaru));
      if(t.aruaru_note) s.appendChild(el('p','block-note', t.aruaru_note));
    }));

    /* 3) 才能の正体 */
    if(t.talent) body.appendChild(block('', '才能の正体', function(s){ s.appendChild(para(t.talent)); }));

    /* 4) 消耗サイン（特別スタイル） */
    if(t.drain){
      var d=el('section','drain');
      var dh=el('h2'); dh.appendChild(el('span','dot')); dh.appendChild(el('span',null,'消耗サイン'));
      d.appendChild(dh); d.appendChild(el('p',null,t.drain));
      body.appendChild(d);
    }

    /* 5) やりがちだけど、逆効果 */
    if(t.traps && t.traps.length) body.appendChild(block('trap', 'やりがちだけど、逆効果なこと', function(s){
      s.appendChild(bullets('trap-list', t.traps));
    }));

    /* 6) 処方箋 */
    var rxHead=el('div','rx-head'); rxHead.appendChild(el('span','dot')); rxHead.appendChild(el('span',null,'立て直しの処方箋'));
    body.appendChild(rxHead);
    body.appendChild(el('p','rx-note','全部やろうとせず、いまの自分に効きそうなものを、一つだけ。上から新しい順です。'));
    var rxList=el('div','rx-list');
    var rows=(t.prescriptions||[]).slice().sort(byDateDesc);
    if(!rows.length) rxList.appendChild(el('p','rx-note','この素材の処方箋は、これから追加していきます。'));
    rows.forEach(function(rx){
      var card=el('div','rx');
      var meta=el('div','rx-meta');
      if(rx.scene) meta.appendChild(el('span','rx-scene',rx.scene));
      meta.appendChild(el('span','rx-date',fmtDate(rx.date)));
      if(isNew(rx.date)) meta.appendChild(el('span','rx-new','NEW'));
      card.appendChild(meta);
      card.appendChild(el('div','rx-title',rx.title));
      card.appendChild(el('div','rx-body',rx.body));
      rxList.appendChild(card);
    });
    body.appendChild(rxList);

    /* 7) 活きる場所・枯れる場所 */
    if(t.place) body.appendChild(block('', '活きる場所と、枯れる場所', function(s){ s.appendChild(para(t.place)); }));

    /* 8) 向いてる仕事 */
    if(t.jobs && t.jobs.length) body.appendChild(block('', '向いてる仕事・ポジション', function(s){
      s.appendChild(bullets('job-list', t.jobs));
    }));

    /* 9) 才能を収入に変える */
    if(t.money) body.appendChild(block('money', '才能を、収入に変えるヒント', function(s){ s.appendChild(para(t.money)); }));

    /* 10) 人との距離の取り方 */
    if(t.relations) body.appendChild(block('', '人との距離の取り方', function(s){
      s.appendChild(para(t.relations));
      if(t.relations_pts && t.relations_pts.length) s.appendChild(bullets('rel-list', t.relations_pts));
    }));

    /* 11) 一言でいうと */
    if(t.oneword){
      var q=el('blockquote','oneword'); q.appendChild(el('span','ow-label','一言でいうと')); q.appendChild(el('p',null,t.oneword));
      body.appendChild(q);
    }

    /* 個別鑑定リンク（未指定なら出さない） */
    var kb=$('#kojinBtn');
    if(D.links && D.links.kojin){ kb.href=D.links.kojin; kb.classList.remove('hidden'); }

    $('#typeError').classList.add('hidden');
    main.classList.remove('hidden');
  }

  /* ---- 起動 ---- */
  document.addEventListener('DOMContentLoaded', function(){
    if(!D){ return; }
    if(document.body.getAttribute('data-page')==='index') renderIndex();
    else if(document.body.getAttribute('data-page')==='type') renderType();
  });
})();
