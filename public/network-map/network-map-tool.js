/* Network Map Tool V0.5 - CubeWork integration.
 *
 * Generated from "Network Map/Network_Map_Tool_v0.5.html" (kept in the repo, untouched) with only the
 * changes needed to run inside the CubeWork dashboard:
 *   - runs in a Shadow DOM root inside #networkMapMount (native, not an iframe) so its CSS, ids
 *     (#app, #themeToggleBtn, ...) and class names (.panel, .row, .icon, ...) never touch the host app;
 *   - `:root`/`html[data-theme]` CSS -> `:host` (the tool keeps its own dark/light toggle, it no
 *     longer writes data-theme onto <html>);
 *   - document-level keyboard shortcuts only act while the view is visible;
 *   - SheetJS / pdf.js come from the app's lazy loaders (window.ensureXLSX / window.ensurePdfJs);
 *   - Print renders into a hidden same-page iframe instead of swapping the whole page.
 * This file is only ever fetched by src/app.js after the Admin / Full Admin role check passes.
 * Exposes window.NetworkMapTool.mount(container) -> { onShow(), onHide() }.
 */
(function(){
const NMT_CSS = `
  :host{
    display:block;
    --bg:#0d1117; --panel:#151b23; --panel2:#1c2530; --border:#2a3542;
    --text:#d7dee6; --text-dim:#7d8a99; --mono: 'SFMono-Regular', Consolas, monospace;
    --accent:#4fd1c5; --accent-dim:#2c7a72;
    --checker1:#11161c; --checker2:#0a0e13;
  }
  :host([data-theme="light"]){
    --bg:#eef1f4; --panel:#ffffff; --panel2:#eef1f4; --border:#d5dbe1;
    --text:#1b232c; --text-dim:#5a6672;
    --accent:#0d9488; --accent-dim:#0f766e;
    --checker1:#e4e8ec; --checker2:#f7f9fa;
  }
  #themeToggleBtn{margin-left:auto;}
  *{box-sizing:border-box;}
  .nmt-shell{position:relative;background:var(--bg);color:var(--text);font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:13px;line-height:normal;text-align:left;height:max(560px,calc(100vh - 40px));height:max(560px,calc(100dvh - 40px));min-width:900px;border:1px solid var(--border);border-radius:8px;overflow:hidden;}
  #app{display:grid;grid-template-columns:280px minmax(0,1fr) 300px;height:100%;}
  .panel{background:var(--panel);border-right:1px solid var(--border);overflow-y:auto;overflow-x:hidden;padding:14px;}
  .panel h2{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-dim);margin:18px 0 8px;font-weight:600;}
  .panel h2:first-child, .panel-head + h2{margin-top:0;}
  /* collapsible side panels: a thin rail with only the toggle + a vertical title remains when collapsed */
  #app.anim{transition:grid-template-columns .15s ease;}
  #app.left-collapsed{grid-template-columns:30px minmax(0,1fr) 300px;}
  #app.right-collapsed{grid-template-columns:280px minmax(0,1fr) 30px;}
  #app.left-collapsed.right-collapsed{grid-template-columns:30px minmax(0,1fr) 30px;}
  .panel-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:10px;}
  .panel-title{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-dim);font-weight:600;white-space:nowrap;}
  .panel-toggle{flex:none;width:24px;height:24px;padding:0;line-height:1;}
  #app.left-collapsed > .panel.pl, #app.right-collapsed > .panel.pr{padding:8px 2px;overflow:hidden;}
  #app.left-collapsed > .panel.pl > :not(.panel-head), #app.right-collapsed > .panel.pr > :not(.panel-head){display:none;}
  #app.left-collapsed > .panel.pl > .panel-head, #app.right-collapsed > .panel.pr > .panel-head{flex-direction:column;justify-content:flex-start;gap:10px;margin:0;}
  #app.left-collapsed > .panel.pl .panel-title, #app.right-collapsed > .panel.pr .panel-title{writing-mode:vertical-rl;}
  button{background:var(--panel2);color:var(--text);border:1px solid var(--border);border-radius:5px;padding:6px 10px;font-size:12px;cursor:pointer;}
  button:hover{border-color:var(--accent-dim);}
  button.active{background:var(--accent-dim);border-color:var(--accent);color:#fff;}
  .row{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;align-items:center;}
  .type-row{display:flex;gap:4px;margin-bottom:5px;}
  .type-btn{display:flex;align-items:center;gap:6px;flex:1;justify-content:flex-start;}
  .icon-edit-btn{flex:none;width:30px;padding:0;}
  .swatch{width:10px;height:10px;border-radius:2px;flex:none;}
  input[type=file]{font-size:11px;width:100%;color:var(--text-dim);}
  select,input[type=text],input[type=number]{background:var(--panel2);color:var(--text);border:1px solid var(--border);border-radius:5px;padding:5px;font-size:12px;width:100%;margin-bottom:6px;}
  input[type=color]{width:34px;height:28px;padding:2px;border:1px solid var(--border);border-radius:5px;background:var(--panel2);margin-bottom:6px;}
  label.chk{display:flex;align-items:center;gap:6px;margin-bottom:5px;font-size:12px;color:var(--text-dim);cursor:pointer;}
  #canvasWrap{position:relative;overflow:hidden;background:
    linear-gradient(45deg,var(--checker1) 25%,transparent 25%),
    linear-gradient(-45deg,var(--checker1) 25%,transparent 25%),
    linear-gradient(45deg,transparent 75%,var(--checker1) 75%),
    linear-gradient(-45deg,transparent 75%,var(--checker1) 75%);
    background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0;
    background-color:var(--checker2); cursor:grab;}
  #canvasWrap.placing{cursor:crosshair;}
  #canvasWrap:active{cursor:grabbing;}
  #stage{position:absolute;top:0;left:0;transform-origin:0 0;}
  #bgImg{display:block;user-select:none;pointer-events:none;max-width:none;}
  .marker{position:absolute;cursor:pointer;}
  .icon{position:absolute;left:0;top:0;transform:translate(-50%,-50%);border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid #888;box-shadow:0 0 0 1px rgba(0,0,0,.4);overflow:visible;cursor:grab;}
  .icon:active{cursor:grabbing;}
  .icon-inner{width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:50%;}
  .icon-inner svg{width:60%;height:60%;}
  .icon-inner img{width:100%;height:100%;object-fit:cover;}
  .rot-handle{position:absolute;width:20px;height:20px;cursor:grab;z-index:3;filter:drop-shadow(0 0 2px rgba(0,0,0,.8));}
  .rot-handle:active{cursor:grabbing;}
  .label{position:absolute;color:#000;background:rgba(255,255,255,.9);padding:1px 4px;border-radius:2px;line-height:1.25;white-space:pre;font-family:var(--mono);}
  .marker.selected .icon{outline:3px solid #4fd1c5;outline-offset:3px;box-shadow:0 0 0 6px rgba(79,209,197,.4);}
  #topbar{position:absolute;top:0;left:0;right:0;height:44px;display:flex;gap:8px;padding:8px 12px;background:linear-gradient(180deg,rgba(13,17,23,.92),rgba(13,17,23,.5));z-index:5;}
  #zoomInfo{color:var(--text-dim);font-size:11px;align-self:center;font-family:var(--mono);}
  .detail-field{margin-bottom:8px;}
  .detail-field .k{font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:.05em;margin-bottom:3px;}
  .statusdot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px;}
  #tooltip{position:fixed;background:#0b0e13;color:#fff;padding:8px 10px;border-radius:6px;font-size:11px;font-family:var(--mono);pointer-events:none;z-index:50;display:none;box-shadow:0 4px 14px rgba(0,0,0,.6);white-space:pre-wrap;max-width:280px;word-break:break-word;border:1px solid #2a3542;}
  #tooltip table{border-collapse:collapse;}
  .hint{color:var(--text-dim);font-size:11px;line-height:1.5;margin-bottom:10px;}
  .small-btn{font-size:11px;padding:4px 8px;}
  #emptyMsg{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:var(--text-dim);text-align:center;font-size:13px;}
  #mappingPanel{border:1px solid var(--border);border-radius:6px;padding:10px;margin-top:6px;}
  .col-map-row{display:flex;align-items:center;gap:6px;margin-bottom:5px;}
  .col-map-row .k{flex:1;font-size:11px;color:var(--text-dim);}
  .col-map-row select{width:110px;margin-bottom:0;}
  .chip{display:inline-flex;align-items:center;gap:4px;background:var(--panel2);border:1px solid var(--border);border-radius:12px;padding:2px 4px 2px 10px;font-size:11px;margin:0 5px 5px 0;}
  .chip button{background:none;border:none;color:var(--text-dim);padding:2px 6px;font-size:12px;cursor:pointer;}
  .chip button:hover{color:#fff;}
  .rule-row{display:flex;align-items:center;gap:5px;font-size:11px;margin-bottom:5px;padding:5px;background:var(--panel2);border-radius:5px;}
  .rule-row .rswatch{width:16px;height:16px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;overflow:hidden;}
  .rswatch svg{width:70%;height:70%;}
  .rswatch img{width:100%;height:100%;object-fit:cover;}
  #mapKeyOverlay svg{width:70%;height:70%;}
  #mapKeyOverlay img{width:100%;height:100%;object-fit:cover;border-radius:50%;}
  .rule-row .rtext{flex:1;color:var(--text-dim);}
  .devtable{width:100%;border-collapse:collapse;margin-bottom:6px;}
  .devtable td{padding:2px;}
  .devtable input{margin-bottom:0;font-size:11px;padding:3px;}
  .modal-backdrop{display:none;position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100;align-items:center;justify-content:center;}
  .modal-backdrop.open{display:flex;}
  .modal-box{background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:18px;width:460px;max-height:80vh;overflow-y:auto;}
  .modal-box h3{margin:0 0 4px;font-size:14px;}
  #layoutKindSel{display:none;/* hidden 2026-10-21: layer toggles cover it; remove this to bring back the Camera/AP-Node views */width:130px;margin-bottom:0;padding:3px 5px;font-size:11px;align-self:center;}
  #locSel{width:180px;margin-bottom:0;padding:3px 5px;font-size:11px;align-self:center;}
  #locMenu{display:none;position:absolute;top:40px;right:150px;min-width:230px;background:var(--panel);border:1px solid var(--border);border-radius:8px;padding:6px;box-shadow:0 6px 20px rgba(0,0,0,.5);z-index:30;flex-direction:column;gap:3px;}
  #locMenu.open{display:flex;}
  #locMenu .small-btn{text-align:left;width:100%;}
  #locMenu .small-btn:disabled{opacity:.45;cursor:not-allowed;}
  #locMenu hr{border:0;border-top:1px solid var(--border);margin:3px 0;width:100%;}
  #locMenu .hint{margin:2px 4px;}
  .loc-radio{display:flex;gap:6px;align-items:center;font-size:12px;margin:4px 0;}
  .modal-close{float:right;}
  .icon-tile{text-align:center;cursor:pointer;padding:6px;border:1px solid var(--border);border-radius:6px;background:var(--panel2);}
  .icon-tile:hover{border-color:var(--accent);}
  .icon-tile svg{width:28px;height:28px;}
  .icon-edit-btn svg{width:16px;height:16px;display:block;}
  #placeGhost svg{width:14px;height:14px;display:block;}
  .dup-flag{cursor:help;font-size:11px;margin-left:4px;}
  .icon-tile .tlabel{font-size:9px;color:var(--text-dim);margin-top:4px;}
  #shapeSvg{position:absolute;top:0;left:0;overflow:visible;pointer-events:none;}
  #shapeSvg.drawing *{pointer-events:none !important;}
  #shapeToolbar{position:absolute;z-index:30;display:flex;flex-direction:column;width:288px;background:var(--panel);border:1px solid var(--border);border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.45);overflow:hidden;user-select:none;-webkit-user-select:none;}
  #shapeToolbar.dragging{box-shadow:0 10px 26px rgba(0,0,0,.6);border-color:var(--accent-dim);}
  .st-head{display:flex;align-items:center;gap:6px;padding:6px 8px;background:var(--panel2);border-bottom:1px solid var(--border);cursor:grab;touch-action:none;flex:none;}
  #shapeToolbar.dragging .st-head{cursor:grabbing;}
  .st-grip{color:var(--text-dim);font-size:15px;line-height:1;letter-spacing:-1px;}
  .st-title{flex:1;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-dim);font-weight:600;}
  .st-toggle{width:26px;height:24px;padding:0;font-size:13px;line-height:1;flex:none;}
  .st-activeicon{display:none;width:20px;height:20px;color:var(--accent);flex:none;}
  .st-activeicon svg{width:100%;height:100%;display:block;}
  .st-body{padding:8px;overflow-y:auto;overflow-x:hidden;min-height:0;}
  .st-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px;}
  .st-grid[hidden]{display:none;}
  .st-tabs{display:flex;gap:4px;margin-bottom:8px;}
  .st-tab{flex:1;padding:5px 6px;font-size:11px;font-weight:600;}
  .st-tab.active{background:var(--accent);color:#fff;border-color:var(--accent);}
  .st-btn svg.solid{fill:currentColor;}
  .st-hint[hidden]{display:none;}
  .st-btn{display:flex;align-items:center;gap:6px;padding:5px 6px;font-size:11px;text-align:left;min-width:0;}
  .st-btn svg{width:18px;height:18px;flex:none;display:block;}
  .st-btn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .st-style{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:8px;padding-top:8px;border-top:1px solid var(--border);font-size:11px;color:var(--text-dim);}
  .st-style label{display:flex;align-items:center;gap:5px;}
  .st-style input[type=color]{width:28px;height:24px;margin:0;padding:1px;}
  .st-style input[type=number]{width:52px;margin:0;padding:3px 4px;}
  .st-style input[type=checkbox]{margin:0;}
  #shapeTextEditor{position:absolute;margin:0;border:0;outline:1.5px dashed #4fd1c5;background:rgba(255,255,255,.6);resize:none;overflow:hidden;box-sizing:border-box;white-space:pre-wrap;overflow-wrap:anywhere;font-family:"Segoe UI",-apple-system,Helvetica,Arial,sans-serif;z-index:6;transform-origin:50% 50%;text-align:left;}
  .st-rot{display:flex;align-items:center;gap:4px;}
  .st-rot button{padding:2px 7px;font-size:13px;line-height:1.2;}
  .st-style .st-rot input[type=number]{width:52px;}
  .st-hint{margin:8px 0 0;font-size:10.5px;color:var(--text-dim);line-height:1.45;}
  .st-status{margin-top:4px;font-size:10.5px;color:var(--accent);min-height:14px;}
  #shapeToolbar.collapsed{width:40px;}
  #shapeToolbar.collapsed .st-body{display:none;}
  #shapeToolbar.collapsed .st-head{flex-direction:column;border-bottom:none;padding:6px 6px 10px;gap:8px;}
  #shapeToolbar.collapsed .st-title{flex:none;writing-mode:vertical-rl;}
  #shapeToolbar.collapsed .st-grip{order:3;}
  #shapeToolbar.collapsed .st-activeicon.on{display:block;}

  /* ===== "Camera Plan" theme (2026-10-22): the look of "Network Map/Meet Savani Layout.html" - near-black panels,
     neon-green accent, JetBrains Mono, square uppercase letter-spaced buttons, glowing solid-green active state.
     Everything is scoped to data-theme="camera"; Dark/Light are unaffected. Chrome + panels only - marker, shape and
     status colours on the map are not themed. ===== */
  :host([data-theme="camera"]){
    --bg:#07090a; --panel:#0c1012; --panel2:#11171a; --border:#2a363d;
    --text:#d4dcd6; --text-dim:#8a978f; --text-mute:#5a6661;
    --accent:#8aff5a; --accent-dim:#5fb83a; --danger:#ff4d6a; --line:#1c2429; --grid:rgba(138,255,90,.06);
    --font:'JetBrains Mono',ui-monospace,Consolas,monospace; --mono:'JetBrains Mono',ui-monospace,Consolas,monospace;
    --checker1:#07090a; --checker2:#07090a;
  }
  :host([data-theme="camera"]) .nmt-shell{font-family:var(--font);font-size:12px;border-radius:0;-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision;accent-color:var(--accent);
    background:radial-gradient(1200px 600px at 80% -10%,rgba(138,255,90,.04),transparent 60%),radial-gradient(800px 400px at 0% 100%,rgba(255,174,58,.03),transparent 70%),var(--bg);}
  :host([data-theme="camera"]) button, :host([data-theme="camera"]) select, :host([data-theme="camera"]) input, :host([data-theme="camera"]) textarea{font-family:var(--font);}
  :host([data-theme="camera"]) .panel{border-right:1px solid var(--line);}
  :host([data-theme="camera"]) .panel::-webkit-scrollbar, :host([data-theme="camera"]) .st-body::-webkit-scrollbar{width:8px;}
  :host([data-theme="camera"]) .panel::-webkit-scrollbar-track, :host([data-theme="camera"]) .st-body::-webkit-scrollbar-track{background:transparent;}
  :host([data-theme="camera"]) .panel::-webkit-scrollbar-thumb, :host([data-theme="camera"]) .st-body::-webkit-scrollbar-thumb{background:var(--border);border-radius:4px;}
  :host([data-theme="camera"]) .panel::-webkit-scrollbar-thumb:hover, :host([data-theme="camera"]) .st-body::-webkit-scrollbar-thumb:hover{background:var(--text-mute);}
  /* section headings: tiny, wide-tracked, muted, with a rule between sections */
  :host([data-theme="camera"]) .panel h2{font-size:10px;font-weight:500;letter-spacing:.22em;color:var(--text-mute);margin:16px 0 10px;padding-top:14px;border-top:1px solid var(--line);}
  :host([data-theme="camera"]) .panel h2:first-child, :host([data-theme="camera"]) .panel-head + h2{margin-top:0;padding-top:0;border-top:none;}
  :host([data-theme="camera"]) .panel-title, :host([data-theme="camera"]) .st-title{font-size:10px;font-weight:500;letter-spacing:.22em;color:var(--text-mute);}
  :host([data-theme="camera"]) .detail-field .k{font-size:10px;letter-spacing:.18em;color:var(--text-mute);}
  :host([data-theme="camera"]) .hint, :host([data-theme="camera"]) .st-hint{color:var(--text-mute);font-size:10px;letter-spacing:.04em;}
  /* buttons: square, uppercase, tracked; active = solid green + glow */
  :host([data-theme="camera"]) button{background:var(--panel2);color:var(--text-dim);border:1px solid var(--border);border-radius:0;text-transform:uppercase;letter-spacing:.1em;font-size:10px;transition:120ms;}
  :host([data-theme="camera"]) button:hover{border-color:var(--text-mute);color:var(--text);}
  :host([data-theme="camera"]) button.active, :host([data-theme="camera"]) .st-tab.active{color:var(--bg);background:var(--accent);border-color:var(--accent);box-shadow:0 0 14px rgba(138,255,90,.3);font-weight:600;}
  :host([data-theme="camera"]) #exportBtn{background:var(--accent);color:var(--bg);border-color:var(--accent);font-weight:600;}
  :host([data-theme="camera"]) #exportBtn:hover{background:#a4ff7a;color:var(--bg);border-color:#a4ff7a;}
  :host([data-theme="camera"]) button[style*="e5484d"]:hover{color:var(--danger);border-color:var(--danger);}
  :host([data-theme="camera"]) .st-btn{letter-spacing:.04em;}
  :host([data-theme="camera"]) .st-btn.active svg{color:var(--bg);}
  :host([data-theme="camera"]) .st-rot button{letter-spacing:0;}
  :host([data-theme="camera"]) .chip button{background:none;border:none;box-shadow:none;}
  :host([data-theme="camera"]) .panel-toggle, :host([data-theme="camera"]) .st-toggle{letter-spacing:0;}
  /* fields */
  :host([data-theme="camera"]) select, :host([data-theme="camera"]) input[type=text], :host([data-theme="camera"]) input[type=number], :host([data-theme="camera"]) input[type=color], :host([data-theme="camera"]) textarea{background:var(--bg);border:1px solid var(--line);border-radius:0;color:var(--text);outline:none;}
  :host([data-theme="camera"]) select:focus, :host([data-theme="camera"]) input[type=text]:focus, :host([data-theme="camera"]) input[type=number]:focus, :host([data-theme="camera"]) textarea:focus{border-color:var(--accent);}
  :host([data-theme="camera"]) label.chk{letter-spacing:.04em;}
  :host([data-theme="camera"]) input[type=file]{font-family:var(--font);color:var(--text-mute);}
  :host([data-theme="camera"]) #mappingPanel, :host([data-theme="camera"]) .rule-row, :host([data-theme="camera"]) .icon-tile{border-radius:0;}
  :host([data-theme="camera"]) .chip{border-radius:0;}
  /* canvas: faint 24px green grid instead of the checkerboard; dimmer top bar */
  :host([data-theme="camera"]) #canvasWrap{background:linear-gradient(var(--grid) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,var(--grid) 1px,transparent 1px) 0 0/24px 24px,var(--bg);}
  :host([data-theme="camera"]) #topbar{background:linear-gradient(180deg,rgba(7,9,10,.92),rgba(7,9,10,.5));border-bottom:1px solid var(--line);}
  :host([data-theme="camera"]) #zoomInfo{color:var(--accent);}
  :host([data-theme="camera"]) #topbar{gap:5px;padding:8px 8px;}
  :host([data-theme="camera"]) #topbar button{letter-spacing:.03em;padding:4px 6px;white-space:nowrap;}
  :host([data-theme="camera"]) #locSel{width:130px;}
  :host([data-theme="camera"]) input[type=file]::file-selector-button{background:var(--panel2);color:var(--text-dim);border:1px solid var(--border);border-radius:0;padding:4px 8px;margin-right:8px;font-family:var(--font);font-size:10px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;}
  :host([data-theme="camera"]) input[type=file]::file-selector-button:hover{color:var(--text);border-color:var(--text-mute);}
  /* floating pieces */
  :host([data-theme="camera"]) #shapeToolbar, :host([data-theme="camera"]) .modal-box, :host([data-theme="camera"]) #locMenu{border-radius:0;}
  :host([data-theme="camera"]) .modal-box h3{font-size:11px;text-transform:uppercase;letter-spacing:.18em;font-weight:500;color:var(--accent);}
  :host([data-theme="camera"]) .st-head{background:var(--panel);}
  :host([data-theme="camera"]) #tooltip{border-radius:0;background:var(--panel);border-color:var(--border);}
  :host([data-theme="camera"]) .marker.selected .icon{outline-color:var(--accent);box-shadow:0 0 0 6px rgba(138,255,90,.35);}
  :host([data-theme="camera"]) #shapeTextEditor{outline-color:var(--accent);}

`;
const NMT_HTML = `
<div id="app">

  <!-- LEFT -->
  <div class="panel pl">
    <div class="panel-head"><span class="panel-title">Tools</span><button class="panel-toggle" id="leftPanelToggle" title="Collapse left panel">◀</button></div>
    <div id="dateInfo" class="hint" style="margin-bottom:14px;">Revised: —  ·  Updated: —</div>
    <h2>Background</h2>
    <div class="hint">Image (PNG/JPG/SVG) or PDF — PDF renders at high resolution automatically.</div>
    <input type="file" id="bgFile" accept="image/*,.pdf">

    <h2>Place object</h2>
    <div class="detail-field">
      <div class="k">Active group (optional)</div>
      <input type="text" id="activeGroupInput" placeholder="e.g. Exterior — leave blank for none">
    </div>
    <div id="typeButtons"></div>
    <button id="addTypeBtn" class="small-btn" style="width:100%;margin-top:4px;">+ New device type</button>
    <div class="hint" style="margin-top:8px;">Drag empty space to pan · drag a marker's icon to move it · drag the small white dot to rotate it · Ctrl+C / Ctrl+X / Ctrl+V to copy, cut, paste a selected marker · Delete key removes it.</div>

    <h2>Excel / CSV data</h2>
    <div class="hint">Multi-sheet supported. Pick a sheet, map its columns, import — repeat per sheet. To update a "contained devices" table instead (e.g. patch panel entries inside an IDF), map one column to "Parent Marker ID" — it must match a placed marker's ID exactly.</div>
    <input type="file" id="dataFile" accept=".xlsx,.xls,.csv">
    <div id="mappingPanel"></div>
    <div id="importSummary2" class="hint"></div>

    <h2>Layout</h2>
    <div class="row">
      <button id="newLayoutBtn" class="small-btn" style="flex:1;" title="Start a fresh, empty layout (clears background, markers, shapes, labels and imported data)">New</button>
      <button id="saveLayoutBtn" class="small-btn" style="flex:1;">Save</button>
      <button id="loadLayoutBtn" class="small-btn" style="flex:1;">Load</button>
    </div>
    <div class="row">
      <button id="exportJsonBtn" class="small-btn" style="flex:1;" title="Save this layout to a .json file you choose">Save as</button>
      <button id="importJsonBtn" class="small-btn" style="flex:1;" title="Pick a saved .json layout file to load">Load as</button>
    </div>
    <div class="row">
      <select id="exportFormatSel" style="flex:1;margin-bottom:0;">
        <option value="png">PNG</option>
        <option value="jpeg">JPEG</option>
      </select>
      <button id="exportBtn" class="small-btn" style="flex:1;">Export</button>
      <button id="printBtn" class="small-btn" style="flex:1;">Print</button>
    </div>
    <input type="file" id="importJsonFile" accept=".json" style="display:none;">
    <div id="layoutMsg" class="hint"></div>
  </div>

  <!-- CENTER -->
  <div id="canvasWrap">
    <div id="topbar">
      <button id="zoomOut" class="small-btn">−</button>
      <span id="zoomInfo">100%</span>
      <button id="zoomIn" class="small-btn">+</button>
      <button id="zoomReset" class="small-btn">Fit</button>
      <button id="selectAllBtn" class="small-btn" title="Select every marker on the layout whose layer is ticked (and that matches the group filter)">Select all</button>
      <span style="flex:1;"></span>
      <select id="locSel" title="Location — each location is its own saved layout"></select>
      <select id="layoutKindSel" title="Each location has a Camera layout and an AP/Node layout"><option value="camera">Camera Layout</option><option value="apnode">AP/Node Layout</option></select>
      <button id="locMenuBtn" class="small-btn" title="Rename, add, remove, save and store locations">Location ▾</button>
      <div id="locMenu">
        <button id="locRenameBtn" class="small-btn">✎ Rename…</button>
        <button id="locAddBtn" class="small-btn">＋ Add location…</button>
        <button id="locRemoveBtn" class="small-btn">🗑 Remove location</button>
        <hr>
        <button id="locSaveBtn" class="small-btn">💾 Save</button>
        <button id="locSaveAsBtn" class="small-btn">💾 Save as…</button>
        <hr>
        <button id="locStoreBtn" class="small-btn">☁ Store online</button>
        <div id="locMenuInfo" class="hint"></div>
      </div>
      <button id="openIconRulesBtn" class="small-btn">Icon variants…</button>
      <button id="openRulesBtn" class="small-btn">Status colors…</button>
      <button id="themeToggleBtn" class="small-btn" title="Toggle light/dark">🌙</button>
    </div>
    <div id="stage">
      <img id="bgImg" style="display:none;">
      <svg id="topoSvg" style="position:absolute;top:0;left:0;pointer-events:none;display:none;"></svg>
      <svg id="shapeSvg" width="1" height="1"></svg>
    </div>
    <div id="emptyMsg">Upload a background image or PDF to begin,<br>then choose a device type and click the map to place markers.</div>
  </div>

  <!-- RIGHT -->
  <div class="panel pr">
    <div class="panel-head"><button class="panel-toggle" id="rightPanelToggle" title="Collapse right panel">▶</button><span class="panel-title">Properties</span></div>
    <h2>Marker size</h2>
    <div class="row">
      <label class="hint" style="margin:0;">Icon (px)</label>
      <input type="number" id="markerSizeInput" min="10" max="150" style="width:70px;margin-bottom:0;">
      <label class="hint" style="margin:0;">Label (px)</label>
      <input type="number" id="labelFontInput" min="6" max="30" style="width:60px;margin-bottom:0;">
    </div>

    <h2>Layers</h2>
    <div id="layerToggles"></div>
    <label class="chk" style="margin-top:6px;border-top:1px solid var(--border);padding-top:8px;">
      <input type="checkbox" id="topologyToggle"><span class="swatch" style="background:#ffb400;"></span> Topology (switch connections)
    </label>
    <div class="hint">Draws a line from each device to the marker whose "Contained devices" table lists its Switch value — also links IDF-to-IDF if one cage's Switch field matches a switch listed in another. Click-drag any line to bend it around obstacles; double-click a line to straighten it.</div>

    <h2>Group filter</h2>
    <select id="groupFilter"><option value="">All groups</option></select>

    <h2>Label fields</h2>
    <select id="labelTypeSelect"></select>
    <div id="fieldChips"></div>
    <div class="row">
      <select id="addFieldSelect" style="flex:1;"></select>
      <button id="addFieldBtn" class="small-btn">+ Add</button>
    </div>
    <div class="row">
      <input type="text" id="newCustomFieldInput" placeholder="New field name, e.g. Serial #" style="flex:1;">
      <button id="addCustomFieldBtn" class="small-btn">+ Create</button>
    </div>

    <h2>Map key</h2>
    <div class="hint">Auto-built from the device variants actually present on this map — only what's used shows up, not your whole library of status/icon rules.</div>
    <label class="chk"><input type="checkbox" id="mapKeyToggle"> Show on map &amp; in exports</label>
    <div id="mapKeyList"></div>
    <button class="small-btn" id="regenMapKeyBtn" style="width:100%;">Regenerate from map</button>

    <h2>Selected device</h2>
    <div id="detailPanel" class="hint">Click a marker to view / edit it.</div>
  </div>

</div>

<!-- Shape tool buttons bar: floats over the workspace, collapsible + draggable by its header -->
<div id="shapeToolbar">
  <div class="st-head" id="stHead" title="Drag to move the toolbar">
    <button class="st-toggle" id="stToggle" title="Collapse / expand">◀</button>
    <span class="st-activeicon" id="stActiveIcon"></span>
    <span class="st-title" id="stTitle">Shapes 1</span>
    <span class="st-grip" aria-hidden="true">⠿</span>
  </div>
  <div class="st-body">
    <div class="st-tabs">
      <button class="st-tab" id="stTab1" data-tab="1" title="Outline shapes (fill optional)">Shapes 1</button>
      <button class="st-tab" id="stTab2" data-tab="2" title="Solid (filled) shapes">Shapes 2</button>
    </div>
    <div class="st-grid" id="stGrid"></div>
    <div class="st-grid" id="stGrid2" hidden></div>
    <div class="st-style">
      <label title="Outline color (text color for Insert Text)">Line <input type="color" id="stStroke" value="#e5484d"></label>
      <label title="Font size of the selected text (map pixels)">Text <input type="number" id="stFont" min="6" max="400"></label>
      <label title="Fill color (tick to fill)">Fill <input type="color" id="stFill" value="#4fd1c5"><input type="checkbox" id="stFillOn"></label>
      <label title="Outline width (map pixels)">Width <input type="number" id="stWidth" min="1" max="60"></label>
      <span class="st-rot" title="Rotate the selected shape(s)">Rotate
        <button class="small-btn" id="stRotL" title="Rotate 15° counter-clockwise">↺</button>
        <input type="number" id="stRot" min="0" max="360" step="any" value="0">°
        <button class="small-btn" id="stRotR" title="Rotate 15° clockwise">↻</button>
      </span>
    </div>
    <div class="st-hint" id="stSolidHint" hidden>Shapes 2 draws solid shapes in the Fill colour. Change the Fill colour on a selected shape to recolour it; Line adds a different outline colour.</div>
    <div class="st-hint">Pick a tool, then drag on the map (a plain click drops a default-size shape). Polygon: click each corner, then double-click / Enter to finish. Esc cancels the tool. Insert Text: drag a box (or click), type, then click away or press Ctrl+Enter; double-click a text to edit it.</div>
    <div class="st-status" id="stStatus"></div>
  </div>
</div>
<div id="tooltip"></div>

<!-- Status colors modal -->
<div class="modal-backdrop" id="rulesModal">
  <div class="modal-box">
    <button class="small-btn modal-close" id="closeRulesBtn">Close</button>
    <h3>Status colors</h3>
    <div class="hint">Outline + interior color by device type, status, and optional model match. Rules with a model match win over type-only rules.</div>
    <div id="statusRules"></div>
    <select id="ruleTypeSel"></select>
    <input type="text" id="ruleModelInput" placeholder="Model contains any of: CMIP9763W-SDZ, CMIP7943WLPR-32R (comma or | separated)">
    <input type="text" id="ruleStatusInput" placeholder="status contains, e.g. offline  (or a list: offline, needs ran, down)">
    <div class="row">
      <span class="hint" style="margin:0;">Outline</span><input type="color" id="ruleOutline" value="#4fd1c5">
      <span class="hint" style="margin:0;">Interior</span><input type="color" id="ruleInterior" value="#4fd1c5">
    </div>
    <button id="addRuleBtn" class="small-btn" style="width:100%;">+ Add rule</button>
  </div>
</div>

<!-- Location add / save-as modal -->
<div class="modal-backdrop" id="locModal">
  <div class="modal-box" style="width:380px;">
    <h3 id="locModalTitle">Save as</h3>
    <div class="hint" id="locModalHint"></div>
    <input type="text" id="locNameInput" list="locCatalogList" placeholder="Start typing an address, then pick from the list" maxlength="120" autocomplete="off">
    <datalist id="locCatalogList"></datalist>
    <label class="loc-radio"><input type="radio" name="locStore" value="local" checked> This browser only</label>
    <label class="loc-radio" id="locOnlineRadioRow"><input type="radio" name="locStore" value="online"> Online (shared with everyone who has Layout access)</label>
    <div class="row" style="margin-top:10px;">
      <button id="locModalOk" class="small-btn" style="flex:1;">Save</button>
      <button id="locModalCancel" class="small-btn" style="flex:1;">Cancel</button>
    </div>
  </div>
</div>

<!-- Icon variants modal -->
<div class="modal-backdrop" id="iconRulesModal">
  <div class="modal-box">
    <button class="small-btn modal-close" id="closeIconRulesBtn">Close</button>
    <h3>Icon variants</h3>
    <div class="hint">Show a different icon image for the same device type based on its Model — e.g. Camera → Dome vs Bullet vs 180°, matching your map key. Falls back to the type's default/custom icon when nothing matches.</div>
    <div id="iconRules"></div>
    <select id="iconRuleTypeSel"></select>
    <input type="text" id="iconRuleModelInput" placeholder="Model contains any of: dome, PTZ (comma or | separated)">
    <div class="detail-field"><div class="k">Choose a built-in pictogram</div></div>
    <div id="iconRuleGrid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px;"></div>
    <div class="detail-field"><div class="k">— or upload a custom image —</div></div>
    <input type="file" id="iconRuleFile" accept="image/*">
    <button id="addIconRuleBtn" class="small-btn" style="width:100%;">+ Add icon variant</button>
  </div>
</div>

<!-- Icon picker modal (choose a type's default icon) -->
<div class="modal-backdrop" id="iconPickerModal">
  <div class="modal-box" style="width:340px;">
    <button class="small-btn modal-close" id="closeIconPickerBtn">Close</button>
    <h3>Choose icon</h3>
    <div id="iconPickerGrid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0;"></div>
    <button class="small-btn" id="iconPickerUploadBtn" style="width:100%;">Upload custom image instead…</button>
    <input type="file" id="iconPickerFile" accept="image/*" style="display:none;">
  </div>
</div>
`;

function init(root, hostEl, shell, services){
  // The original tool addresses the page through `document`. Inside the CubeWork shell it lives in
  // a shadow root (its CSS/ids can't collide with the host app's), so `document` is shadowed here
  // with a thin shim that routes element lookups into that root; everything else is the original code.
  const document = {
    getElementById: id => root.getElementById(id),
    querySelectorAll: sel => root.querySelectorAll(sel),
    createElement: t => window.document.createElement(t),
    createElementNS: (ns, t) => window.document.createElementNS(ns, t),
    addEventListener: (...a) => window.document.addEventListener(...a),
    get activeElement(){ return root.activeElement || window.document.activeElement; },
    get body(){ return shell; },
    get documentElement(){ return hostEl; }
  };


  // ---- CubeWork integration helpers (not in the original v0.5 file) ----
  let needsRefit = false;
  // Collapsible side panels: each folds to a 30px rail. State is per browser session (like the Shapes toolbar).
  const PANEL_W = {left:280, right:300}, PANEL_RAIL = 30;
  let panelState = {left:false, right:false};
  try{ const sv = JSON.parse(sessionStorage.getItem('netmap_panels')||'null'); if(sv) panelState = {left:!!sv.left, right:!!sv.right}; }catch(e){}
  let lastDetailSel = '';
  function applyPanels(){
    const app = document.getElementById('app');
    app.classList.toggle('left-collapsed', panelState.left);
    app.classList.toggle('right-collapsed', panelState.right);
    [['left','leftPanelToggle','left panel'], ['right','rightPanelToggle','right panel']].forEach(([side, id, name])=>{
      const b = document.getElementById(id), c = panelState[side];
      b.textContent = (side==='left') === !c ? '◀' : '▶';
      b.title = (c ? 'Expand ' : 'Collapse ') + name;
    });
  }
  function setPanel(side, collapsed){
    if(panelState[side] === collapsed) return;
    panelState[side] = collapsed;
    // A left-panel change moves the canvas's left edge: shift the pan so the floor plan stays put on screen.
    if(side==='left') panX += (collapsed ? 1 : -1) * (PANEL_W.left - PANEL_RAIL);
    document.getElementById('app').classList.add('anim');
    applyPanels(); updateTransform(); placeToolbar();
    try{ sessionStorage.setItem('netmap_panels', JSON.stringify(panelState)); }catch(e){}
  }
  function isViewVisible(){ return hostEl.isConnected && hostEl.getClientRects().length > 0; }
  // The original printed by swapping the whole page for #printArea via @media print. Inside the
  // CubeWork shell that would print the sidebar/other views too, so render the map into a hidden
  // same-page iframe and print just that.
  function printImageInFrame(dataUrl){
    return new Promise(resolve=>{
      const f = window.document.createElement('iframe');
      f.setAttribute('aria-hidden','true');
      f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
      const cleanup = ()=>{ setTimeout(()=>{ f.remove(); }, 1000); resolve(); };
      f.onload = ()=>{
        const w = f.contentWindow;
        w.addEventListener('afterprint', cleanup);
        const img = w.document.querySelector('img');
        const go = ()=>{ w.focus(); w.print(); setTimeout(cleanup, 60000); };
        if(img.complete) go(); else img.onload = go;
      };
      f.srcdoc = '<!doctype html><html><head><style>@page{margin:0}html,body{margin:0}img{width:100%;height:auto;display:block}</style></head><body><img src="' + dataUrl + '"></body></html>';
      window.document.body.appendChild(f);
    });
  }
  function onShow(){ if(needsRefit && bgWidth){ needsRefit = false; fitBackground(); } placeToolbar(); }
  function onHide(){ ghostEl.style.display = 'none'; hideTooltip(); }

  const TOPBAR_H = 44, PAD = 30;

  // ---------- state ----------
  let deviceTypes = {
    camera: {label:'Camera',       color:'#4fd1c5', icon:'camera', customIcon:null},
    ap:     {label:'Access Point', color:'#7c9eff', icon:'ap',     customIcon:null},
    idf:    {label:'IDF Cage',     color:'#e0a840', icon:'idf',    customIcon:null},
    panel:  {label:'Access Panel', color:'#c47cff', icon:'panel',  customIcon:null}
  };
  let markers = [];
  let dataById = {};
  let labelFields = { camera:['name','mac','ip','model'], ap:['name','mac','ip','model'], idf:['name'], panel:['name'] };
  let layerVisible = {};
  let customFields = []; // {key,label}
  let deviceTableColumns = [{key:'name',label:'Name'},{key:'mac',label:'MAC'},{key:'ip',label:'IP'},{key:'note',label:'Note'}];
  let statusStyles = [
    {type:'camera', modelContains:'LTS|Hik|CMIP|LXIP|VSIP|DS', status:'online',  outline:'#f08c00', interior:'#00ff00'},
    {type:'camera', modelContains:'LTS|Hik|CMIP|LXIP|VSIP|DS', status:'offline', outline:'#f08c00', interior:'#ff0000'},
    {type:'camera', modelContains:'G4|G5|G6|AI',               status:'online',  outline:'#008cf0', interior:'#00ff00'},
    {type:'camera', modelContains:'G4|G5|G6|AI',               status:'offline', outline:'#008cf0', interior:'#ff0000'},
    {type:'panel',  modelContains:'',         status:'online',  outline:'#00aa00', interior:'#00aa00'},
    {type:'panel',  modelContains:'',         status:'offline', outline:'#00aa00', interior:'#ff0000'}
  ];
  let iconRules = []; // {type, modelContains, iconDataUrl} - picks an icon image by model match, overriding the type's default/custom icon
  let editingRuleIndex = null;
  let activeType = null;
  let activeGroup = '';
  let selectedMarkerIds = new Set();
  let wheelResizeActive = false, wheelResizeTimer = null;
  let scale = 1, panX = 0, panY = 0;
  let bgDataUrl = null, bgWidth = 0, bgHeight = 0;
  let workbookRef = null;
  let dragState = null, canvasDrag = null, rotateState = null;
  let clipboardMarker = null; // fallback array of marker(s) used only if the system clipboard is unavailable
  let showTopology = false;
  let topologyBends = {}; // key "id1|id2" (sorted) -> {x,y}
  let topoDragKey = null;
  let markerSize = 36;
  let labelFontSize = 9;
  let undoStack = [], redoStack = [];
  let revisedDate = null, updatedDate = null;
  let mapKeyEntries = [];
  let showMapKey = false;
  let mapKeyPos = null; // {x,y} in image-space coords; null = default bottom-right corner
  let mapKeyDragState = null;
  // shape layer (Layout tool buttons bar)
  let shapes = [];                       // {id, kind, x,y,w,h | pts:[{x,y}], stroke, sw, fill}
  let selectedShapeIds = new Set();
  let shapeTool = null;                  // key of the active shape tool, or null
  let shapeToolSolid = false;            // true when the active tool came from the Shapes 2 (solid) tab
  let shapeStyle = {stroke:'#e5484d', fill:'#4fd1c5', fillOn:false, sw:0, font:0};   // sw 0 = auto (scales with the background)
  let shapeDraw = null, shapeDrag = null, shapeResize = null, shapeRotate = null, polyDraft = null, shapeDraft = null;
  let shapeClipboard = [], lastCopyWasShapes = false;
  let textEditId = null, textEditNew = false, lastShapeClick = {id:null, t:0};

  Object.keys(deviceTypes).forEach(t=>{ if(!labelFields[t]) labelFields[t]=['name']; layerVisible[t]=true; });
  const DEFAULT_STATE_JSON = JSON.stringify({deviceTypes, labelFields, statusStyles, deviceTableColumns});   // for the New button

  const icons = {
    camera: `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2"><rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg>`,
    dome:   `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2"><path d="M4 15a8 8 0 0116 0"/><rect x="4" y="15" width="16" height="4" rx="1"/><circle cx="12" cy="12.5" r="2" fill="#000"/></svg>`,
    turret: `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2"><rect x="7" y="9" width="10" height="8" rx="2"/><circle cx="12" cy="13" r="2" fill="#000"/><path d="M9 9l3-4 3 4"/></svg>`,
    intercom: `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8"><rect x="7" y="3" width="10" height="18" rx="2"/><circle cx="12" cy="8" r="2"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="16" x2="15" y2="16"/></svg>`,
    cam180: `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2"><path d="M3 15a9 9 0 0118 0"/><circle cx="12" cy="15" r="2" fill="#000"/></svg>`,
    cam360: `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2" fill="#000"/></svg>`,
    ap:     `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2"><circle cx="12" cy="17" r="1.5" fill="#000"/><path d="M7 13a7 7 0 0110 0"/><path d="M4 9a12 12 0 0116 0"/></svg>`,
    idf:    `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2"><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 8h16M4 13h16M4 18h16"/></svg>`,
    panel:  `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2"><rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="9" cy="9" r="1" fill="#000"/><circle cx="15" cy="9" r="1" fill="#000"/><circle cx="9" cy="14" r="1" fill="#000"/><circle cx="15" cy="14" r="1" fill="#000"/></svg>`,
    eyewash: `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.7"><circle cx="9" cy="12" r="2.5"/><circle cx="15" cy="12" r="2.5"/><path d="M12 16v4M6 3l3 4M18 3l-3 4"/></svg>`,
    firstaid: `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V6a2 2 0 012-2h4a2 2 0 012 2v2"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>`,
    defib: `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.6"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M6 12h3l2-5 3 10 2-5h3"/></svg>`
  };
  const ICON_LIBRARY = [
    ['camera','Bullet'],['dome','Dome'],['turret','Turret'],
    ['cam180','180°'],['cam360','360°'],['intercom','Intercom'],
    ['ap','Access Point'],['idf','IDF Cage'],['panel','Access Panel'],
    ['eyewash','Eye Wash Station'],['firstaid','First Aid Kit'],['defib','Defibrillator (AED)']
  ];
  const FIELD_DEFS = [['name','Name'],['mac','MAC'],['ip','IP'],['model','Model'],['switchport','Switch/Port'],['status','Status']];
  function allFieldDefs(){ return [...FIELD_DEFS, ...customFields.map(c=>[c.key,c.label])]; }

  // ---------- device type buttons ----------
  function renderTypeButtons(){
    const wrap = document.getElementById('typeButtons');
    wrap.innerHTML = '';
    Object.entries(deviceTypes).forEach(([key,t])=>{
      const row = document.createElement('div');
      row.className = 'type-row';
      const b = document.createElement('button');
      b.className = 'type-btn' + (activeType===key ? ' active':'');
      b.innerHTML = `<span class="swatch" style="background:${t.color}"></span>${t.label}`;
      b.onclick = ()=>{ activeType = (activeType===key)?null:key; if(activeType && shapeTool) setShapeTool(null); syncToolClasses(); if(!activeType){ const g=document.getElementById('placeGhost'); if(g) g.style.display='none'; } renderTypeButtons(); };
      const iconPickBtn = document.createElement('button');
      iconPickBtn.className = 'icon-edit-btn small-btn';
      iconPickBtn.style.width = '34px';
      iconPickBtn.innerHTML = t.customIcon
        ? `<img src="${t.customIcon}" style="width:16px;height:16px;object-fit:cover;border-radius:3px;vertical-align:middle;">`
        : `<span style="display:inline-block;width:16px;height:16px;vertical-align:middle;">${icons[t.icon]||icons.panel}</span>`;
      iconPickBtn.title = 'Choose icon for '+t.label;
      iconPickBtn.onclick = (ev)=>{ ev.stopPropagation(); openIconPicker(key); };
      const delBtn = document.createElement('button');
      delBtn.className = 'small-btn';
      delBtn.style.cssText = 'flex:none;width:30px;padding:0;';
      delBtn.textContent = '×';
      delBtn.title = 'Remove device type '+t.label;
      delBtn.onclick = (ev)=>{ ev.stopPropagation(); removeDeviceType(key); };
      row.appendChild(b); row.appendChild(iconPickBtn); row.appendChild(delBtn);
      wrap.appendChild(row);
    });
  }
  // Removes a device type plus everything keyed to it (its markers, status/icon rules, label fields, layer toggle). One undo step restores all of it.
  function removeDeviceType(key){
    const t = deviceTypes[key]; if(!t) return;
    const count = markers.filter(m=>m.type===key).length;
    const msg = count
      ? `Remove device type "${t.label}" and its ${count} placed marker${count===1?'':'s'} from the map? (Undo restores them.)`
      : `Remove device type "${t.label}"?`;
    if(!confirm(msg)) return;
    pushHistory();
    delete deviceTypes[key]; delete labelFields[key]; delete layerVisible[key];
    markers = markers.filter(m=>m.type!==key);
    statusStyles = statusStyles.filter(r=>r.type!==key);
    iconRules = iconRules.filter(r=>r.type!==key);
    selectedMarkerIds = new Set([...selectedMarkerIds].filter(id=>markers.some(m=>m.id===id)));
    if(activeType===key){ activeType = null; syncToolClasses(); const g=document.getElementById('placeGhost'); if(g) g.style.display='none'; }
    if(editingRuleIndex!==null) cancelRuleEdit();
    renderTypeButtons(); renderLayerToggles(); renderLabelFieldEditor(); renderRuleTypeOptions(); renderStatusRules(); renderIconRuleTypeOptions(); renderIconRules();
    renderGroupFilter(); renderMarkers(); renderDetail();
  }
  document.getElementById('addTypeBtn').onclick = ()=>{
    const name = prompt('New device type name (e.g. "Switch", "NVR"):');
    if(!name) return;
    let key = name.toLowerCase().replace(/[^a-z0-9]+/g,'_');
    if(deviceTypes[key]) key = key+'_'+Date.now();
    const color = '#'+Math.floor(Math.random()*0xffffff).toString(16).padStart(6,'0');
    deviceTypes[key] = {label:name, color, icon:'panel', customIcon:null};
    labelFields[key]=['name']; layerVisible[key]=true;
    renderTypeButtons(); renderLayerToggles(); renderLabelFieldEditor(); renderRuleTypeOptions(); renderIconRuleTypeOptions();
  };
  document.getElementById('activeGroupInput').oninput = e=>{ activeGroup = e.target.value.trim(); };
  document.getElementById('markerSizeInput').value = markerSize;
  document.getElementById('labelFontInput').value = labelFontSize;
  document.getElementById('markerSizeInput').oninput = e=>{ markerSize = parseInt(e.target.value)||36; renderMarkers(); };
  document.getElementById('labelFontInput').oninput = e=>{ labelFontSize = parseInt(e.target.value)||9; renderMarkers(); };

  // ---------- icon picker (visual, not a text dropdown) ----------
  let iconPickerTargetKey = null;
  function openIconPicker(typeKey){
    iconPickerTargetKey = typeKey;
    const grid = document.getElementById('iconPickerGrid');
    grid.innerHTML = ICON_LIBRARY.map(([k,l])=>`
      <div class="icon-tile" data-k="${k}">${icons[k]}<div class="tlabel">${l}</div></div>`).join('');
    grid.querySelectorAll('.icon-tile').forEach(tile=>{
      tile.onclick = ()=>{
        deviceTypes[iconPickerTargetKey].icon = tile.dataset.k;
        deviceTypes[iconPickerTargetKey].customIcon = null;
        renderTypeButtons(); renderMarkers();
        document.getElementById('iconPickerModal').classList.remove('open');
      };
    });
    document.getElementById('iconPickerModal').classList.add('open');
  }
  document.getElementById('closeIconPickerBtn').onclick = ()=> document.getElementById('iconPickerModal').classList.remove('open');
  document.getElementById('iconPickerModal').addEventListener('click', e=>{ if(e.target.id==='iconPickerModal') e.currentTarget.classList.remove('open'); });
  document.getElementById('iconPickerUploadBtn').onclick = ()=> document.getElementById('iconPickerFile').click();
  document.getElementById('iconPickerFile').onchange = e=>{
    const f = e.target.files[0]; if(!f || !iconPickerTargetKey) return;
    const r = new FileReader();
    r.onload = ()=>{
      deviceTypes[iconPickerTargetKey].customIcon = r.result;
      renderTypeButtons(); renderMarkers();
      document.getElementById('iconPickerModal').classList.remove('open');
      e.target.value = '';
    };
    r.readAsDataURL(f);
  };

  // ---------- layer toggles ----------
  function renderLayerToggles(){
    const wrap = document.getElementById('layerToggles');
    wrap.innerHTML = '';
    Object.entries(deviceTypes).forEach(([key,t])=>{
      const lbl = document.createElement('label');
      lbl.className = 'chk';
      lbl.innerHTML = `<input type="checkbox" ${layerVisible[key]?'checked':''}><span class="swatch" style="background:${t.color}"></span> ${t.label}`;
      lbl.querySelector('input').onchange = e=>{ layerVisible[key]=e.target.checked; renderMarkers(); };
      wrap.appendChild(lbl);
    });
  }

  // ---------- label field editor ----------
  function renderLabelFieldEditor(){
    const sel = document.getElementById('labelTypeSelect');
    const keep = sel.value && deviceTypes[sel.value] ? sel.value : Object.keys(deviceTypes)[0];
    sel.innerHTML = Object.entries(deviceTypes).map(([k,t])=>`<option value="${k}" ${k===keep?'selected':''}>${t.label}</option>`).join('');
    sel.onchange = ()=>renderFieldChips(sel.value);
    renderFieldChips(keep);
  }
  function renderFieldChips(typeKey){
    if(!labelFields[typeKey]) labelFields[typeKey]=['name'];
    const wrap = document.getElementById('fieldChips');
    const current = labelFields[typeKey];
    const defs = allFieldDefs();
    wrap.innerHTML = current.length ? current.map(fk=>{
      const flabel = (defs.find(f=>f[0]===fk)||[fk,fk])[1];
      return `<span class="chip">${flabel}<button data-fk="${fk}">×</button></span>`;
    }).join('') : '<div class="hint" style="margin:0 0 6px;">No fields — marker will show only its ID.</div>';
    wrap.querySelectorAll('button').forEach(b=>{
      b.onclick = ()=>{ labelFields[typeKey] = labelFields[typeKey].filter(f=>f!==b.dataset.fk); renderFieldChips(typeKey); renderMarkers(); };
    });
    const addSel = document.getElementById('addFieldSelect');
    const remaining = defs.filter(([fk])=>!current.includes(fk));
    addSel.innerHTML = remaining.length ? remaining.map(([fk,fl])=>`<option value="${fk}">${fl}</option>`).join('') : '<option value="">(all fields added)</option>';
    document.getElementById('addFieldBtn').onclick = ()=>{
      const fk = addSel.value; if(!fk) return;
      labelFields[typeKey].push(fk); renderFieldChips(typeKey); renderMarkers();
    };
  }
  document.getElementById('addCustomFieldBtn').onclick = ()=>{
    const inp = document.getElementById('newCustomFieldInput');
    const label = inp.value.trim(); if(!label) return;
    const key = 'custom_' + label.toLowerCase().replace(/[^a-z0-9]+/g,'_');
    if(!customFields.some(c=>c.key===key)) customFields.push({key, label});
    inp.value = '';
    const sel = document.getElementById('labelTypeSelect');
    if(!labelFields[sel.value].includes(key)) labelFields[sel.value].push(key);
    renderFieldChips(sel.value); renderMarkers(); renderDetail();
  };

  // ---------- status color rules ----------
  document.getElementById('openRulesBtn').onclick = ()=> document.getElementById('rulesModal').classList.add('open');
  document.getElementById('closeRulesBtn').onclick = ()=> document.getElementById('rulesModal').classList.remove('open');
  document.getElementById('rulesModal').addEventListener('click', e=>{ if(e.target.id==='rulesModal') e.currentTarget.classList.remove('open'); });

  function renderRuleTypeOptions(){
    const sel = document.getElementById('ruleTypeSel');
    const keep = sel.value;
    sel.innerHTML = Object.entries(deviceTypes).map(([k,t])=>`<option value="${k}" ${k===keep?'selected':''}>${t.label}</option>`).join('');
  }
  function renderStatusRules(){
    const wrap = document.getElementById('statusRules');
    wrap.innerHTML = statusStyles.map((r,i)=>{
      const tlabel = deviceTypes[r.type]?deviceTypes[r.type].label:r.type;
      return `<div class="rule-row">
        <span class="rswatch" style="background:${r.interior};border:2px solid ${r.outline};"></span>
        <span class="rtext">${tlabel}${r.modelContains?(' · '+r.modelContains):''} · ${r.status}</span>
        <button class="small-btn" data-edit="${i}">Edit</button>
        <button class="small-btn" data-i="${i}">Delete</button>
      </div>`;
    }).join('') || '<div class="hint">No rules yet.</div>';
    wrap.querySelectorAll('button[data-i]').forEach(b=>{
      b.onclick = ()=>{ statusStyles.splice(parseInt(b.dataset.i),1); if(editingRuleIndex===parseInt(b.dataset.i)) cancelRuleEdit(); renderStatusRules(); renderMarkers(); };
    });
    wrap.querySelectorAll('button[data-edit]').forEach(b=>{
      b.onclick = ()=>{
        const i = parseInt(b.dataset.edit); const r = statusStyles[i];
        editingRuleIndex = i;
        document.getElementById('ruleTypeSel').value = r.type;
        document.getElementById('ruleModelInput').value = r.modelContains||'';
        document.getElementById('ruleStatusInput').value = r.status;
        document.getElementById('ruleOutline').value = r.outline;
        document.getElementById('ruleInterior').value = r.interior;
        document.getElementById('addRuleBtn').textContent = 'Update rule';
      };
    });
  }
  function cancelRuleEdit(){
    editingRuleIndex = null;
    document.getElementById('addRuleBtn').textContent = '+ Add rule';
    document.getElementById('ruleModelInput').value=''; document.getElementById('ruleStatusInput').value='';
  }
  document.getElementById('addRuleBtn').onclick = ()=>{
    const type = document.getElementById('ruleTypeSel').value;
    const modelContains = document.getElementById('ruleModelInput').value.trim();
    const status = document.getElementById('ruleStatusInput').value.trim().toLowerCase();
    const outline = document.getElementById('ruleOutline').value;
    const interior = document.getElementById('ruleInterior').value;
    if(!status){ alert('Enter a status to match, e.g. "online".'); return; }
    if(editingRuleIndex!==null){ statusStyles[editingRuleIndex] = {type, modelContains, status, outline, interior}; cancelRuleEdit(); }
    else { statusStyles.push({type, modelContains, status, outline, interior}); document.getElementById('ruleModelInput').value=''; document.getElementById('ruleStatusInput').value=''; }
    renderStatusRules(); renderMarkers();
  };

  // ---------- icon variants ----------
  let pendingVariantIconSrc = null;
  document.getElementById('openIconRulesBtn').onclick = ()=>{ renderIconRuleTypeOptions(); renderIconRuleGrid(); document.getElementById('iconRulesModal').classList.add('open'); };
  document.getElementById('closeIconRulesBtn').onclick = ()=> document.getElementById('iconRulesModal').classList.remove('open');
  document.getElementById('iconRulesModal').addEventListener('click', e=>{ if(e.target.id==='iconRulesModal') e.currentTarget.classList.remove('open'); });
  function renderIconRuleTypeOptions(){
    const sel = document.getElementById('iconRuleTypeSel');
    const keep = sel.value;
    sel.innerHTML = Object.entries(deviceTypes).map(([k,t])=>`<option value="${k}" ${k===keep?'selected':''}>${t.label}</option>`).join('');
  }
  function renderIconRuleGrid(){
    const grid = document.getElementById('iconRuleGrid');
    pendingVariantIconSrc = null;
    grid.innerHTML = ICON_LIBRARY.map(([k,l])=>`<div class="icon-tile" data-k="${k}">${icons[k]}<div class="tlabel">${l}</div></div>`).join('');
    grid.querySelectorAll('.icon-tile').forEach(tile=>{
      tile.onclick = ()=>{
        grid.querySelectorAll('.icon-tile').forEach(t=>t.style.borderColor='');
        tile.style.borderColor = 'var(--accent)';
        const svgStr = icons[tile.dataset.k];
        pendingVariantIconSrc = 'data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(svgStr)));
        document.getElementById('iconRuleFile').value = '';
      };
    });
  }
  function renderIconRules(){
    const wrap = document.getElementById('iconRules');
    wrap.innerHTML = iconRules.map((r,i)=>{
      const tlabel = deviceTypes[r.type]?deviceTypes[r.type].label:r.type;
      return `<div class="rule-row">
        <span style="width:20px;height:20px;border-radius:50%;overflow:hidden;flex:none;"><img src="${r.iconDataUrl}" style="width:100%;height:100%;object-fit:cover;"></span>
        <span class="rtext">${tlabel} · ${r.modelContains}</span>
        <button class="small-btn" data-i="${i}">Delete</button>
      </div>`;
    }).join('') || '<div class="hint">No icon variants yet.</div>';
    wrap.querySelectorAll('button').forEach(b=>{
      b.onclick = ()=>{ iconRules.splice(parseInt(b.dataset.i),1); renderIconRules(); renderMarkers(); };
    });
  }
  document.getElementById('addIconRuleBtn').onclick = ()=>{
    const type = document.getElementById('iconRuleTypeSel').value;
    const modelContains = document.getElementById('iconRuleModelInput').value.trim();
    const file = document.getElementById('iconRuleFile').files[0];
    if(!modelContains){ alert('Enter model text to match, e.g. "dome".'); return; }
    if(!file && !pendingVariantIconSrc){ alert('Choose a pictogram above, or upload a custom image.'); return; }
    const finish = (dataUrl)=>{
      iconRules.push({type, modelContains, iconDataUrl:dataUrl});
      document.getElementById('iconRuleModelInput').value=''; document.getElementById('iconRuleFile').value='';
      pendingVariantIconSrc = null; renderIconRuleGrid();
      renderIconRules(); renderMarkers();
    };
    if(file){
      const r = new FileReader();
      r.onload = ()=> finish(r.result);
      r.readAsDataURL(file);
    } else {
      finish(pendingVariantIconSrc);
    }
  };
  function fieldMatches(valueStr, patternStr){
    // Case-insensitive "contains any of" match. patternStr may be a single term or a comma/pipe separated list.
    if(!patternStr) return true;
    const parts = patternStr.split(/[,|]/).map(s=>s.trim().toLowerCase()).filter(Boolean);
    if(!parts.length) return true;
    const v = (valueStr||'').toLowerCase();
    return parts.some(p=>v.includes(p));
  }
  function getMarkerColors(m){
    const t = deviceTypes[m.type] || {color:'#888'};
    let best=null, bestScore=-1;
    statusStyles.forEach(r=>{
      if(r.type && r.type!==m.type) return;
      if(!fieldMatches(m.status, r.status)) return;
      let score = 1;
      if(r.modelContains){
        if(!fieldMatches(m.model, r.modelContains)) return;
        score += 2;
      }
      if(score>bestScore){ bestScore=score; best=r; }
    });
    if(best) return {interior:best.interior, outline:best.outline};
    const fallbackOutline = dataById[m.id] ? (m.status==='online'?'#48bb78':m.status==='offline'?'#e5484d':'#c9a13b') : t.color;
    return {interior:t.color, outline:fallbackOutline};
  }
  function getMarkerIcon(m, t){
    let best=null, bestScore=-1;
    iconRules.forEach(r=>{
      if(r.type && r.type!==m.type) return;
      if(!r.modelContains || !fieldMatches(m.model, r.modelContains)) return;
      if(1>bestScore){ bestScore=1; best=r; }
    });
    if(best) return `<img src="${best.iconDataUrl}">`;
    if(t.customIcon) return `<img src="${t.customIcon}">`;
    return icons[t.icon]||icons.panel;
  }

  // ---------- Bullet camera vision field ----------
  // A translucent triangle fixed to the marker: tip at the lens (front of the glyph, which faces +x at rotation 0),
  // 75 long x 50 wide at the far end (half-angle atan(25/75) = 18.43deg, 36.87deg total) when the icon is the
  // default 36px; everything scales with the icon's size. Drawn from the marker's own x/y/rotation/size on every
  // render, never stored, so it cannot drift from the camera.
  const VISION_REF_SIZE = 36, VISION_LEN = 75, VISION_HALF_W = 25;
  const BULLET_ICON_SRC = 'data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(icons.camera)));
  function isBulletCamera(m, t){
    const variant = findMatchingIconRule(m);   // same precedence as getMarkerIcon(): variant, then custom icon, then built-in
    if(variant) return variant.iconDataUrl === BULLET_ICON_SRC;
    return !t.customIcon && t.icon === 'camera';
  }
  function visionFieldPoints(iconPx){
    const k = iconPx/VISION_REF_SIZE, ox = iconPx*0.25;   // glyph spans 60% of the icon; its front edge (incl. stroke) is 10/24 of that right of centre
    return [[ox,0],[ox+VISION_LEN*k,-VISION_HALF_W*k],[ox+VISION_LEN*k,VISION_HALF_W*k]];
  }

  // ---------- background ----------
  document.getElementById('bgFile').onchange = async e=>{
    const f = e.target.files[0]; if(!f) return;
    await handleBgFile(f);
  };
  async function handleBgFile(f){
    if(f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')){ await loadPdfBackground(f); }
    else { const reader = new FileReader(); reader.onload = ev=> setBackground(ev.target.result); reader.readAsDataURL(f); }
  }
  {
    const cw = document.getElementById('canvasWrap');
    cw.addEventListener('dragover', e=>{ e.preventDefault(); cw.style.outline = '3px dashed #4fd1c5'; cw.style.outlineOffset='-3px'; });
    cw.addEventListener('dragleave', ()=>{ cw.style.outline = ''; });
    cw.addEventListener('drop', async e=>{
      e.preventDefault(); cw.style.outline = '';
      const file = e.dataTransfer.files && e.dataTransfer.files[0];
      if(file) await handleBgFile(file);
    });
  }
  async function loadPdfBackground(file){
    try{ await window.ensurePdfJs(); }catch(err){
      alert('PDF support failed to load from the network just now. Try again in a moment, or convert the PDF to an image (PNG/SVG) and upload that instead.');
      return;
    }
    document.getElementById('layoutMsg').textContent = 'Rendering PDF at high resolution...';
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({data:buf}).promise;
    const page = await pdf.getPage(1);
    const base = page.getViewport({scale:1});
    const renderScale = 2600 / base.width;
    const viewport = page.getViewport({scale:renderScale});
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width; canvas.height = viewport.height;
    await page.render({canvasContext: canvas.getContext('2d'), viewport}).promise;
    setBackground(canvas.toDataURL('image/png'));
    document.getElementById('layoutMsg').textContent = '';
  }
  function setBackground(dataUrl){
    bgDataUrl = dataUrl;
    const img = document.getElementById('bgImg');
    img.onload = ()=>{ bgWidth = img.naturalWidth; bgHeight = img.naturalHeight; document.getElementById('emptyMsg').style.display = 'none'; fitBackground(); renderShapes(); syncStyleControls(); };
    img.src = dataUrl;
    img.style.display = 'block';
  }
  function fitBackground(){
    if(!bgWidth) return;
    const rect = canvasWrap.getBoundingClientRect();
    const availW = rect.width - PAD*2, availH = rect.height - TOPBAR_H - PAD*2;
    scale = Math.min(1, availW/bgWidth, availH/bgHeight) || 1;
    panX = (rect.width - bgWidth*scale)/2;
    panY = TOPBAR_H + PAD + Math.max(0,(availH - bgHeight*scale)/2);
    updateTransform();
  }

  // ---------- canvas: pan / place / zoom ----------
  const canvasWrap = document.getElementById('canvasWrap');
  const stage = document.getElementById('stage');

  canvasWrap.addEventListener('mousedown', e=>{
    if((!shapeTool && e.target.closest('.marker')) || e.target.closest('#topbar')) return;
    if(shapeTool && shapeTool!=='polygon' && bgDataUrl && e.button===0){ startShapeDraw(e); return; }
    canvasDrag = {startX:e.clientX, startY:e.clientY, origPanX:panX, origPanY:panY, moved:false, clientX:e.clientX, clientY:e.clientY};
  });
  const ghostEl = document.createElement('div');
  ghostEl.id = 'placeGhost';
  ghostEl.style.cssText = 'position:fixed;width:24px;height:24px;border-radius:50%;border:3px solid #fff;opacity:.6;pointer-events:none;z-index:20;display:none;transform:translate(-50%,-50%);';
  document.body.appendChild(ghostEl);
  canvasWrap.addEventListener('mousemove', e=>{
    if(activeType && bgDataUrl){
      const t = deviceTypes[activeType];
      ghostEl.style.display = 'flex'; ghostEl.style.alignItems='center'; ghostEl.style.justifyContent='center';
      ghostEl.style.background = t.color;
      ghostEl.style.left = e.clientX+'px'; ghostEl.style.top = e.clientY+'px';
      ghostEl.innerHTML = t.customIcon ? `<img src="${t.customIcon}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">` : `<span style="width:14px;height:14px;">${icons[t.icon]||icons.panel}</span>`;
    } else {
      ghostEl.style.display = 'none';
    }
  });
  canvasWrap.addEventListener('mouseleave', ()=>{ ghostEl.style.display='none'; });
  window.addEventListener('mousemove', e=>{
    if(canvasDrag){
      const dx = e.clientX-canvasDrag.startX, dy = e.clientY-canvasDrag.startY;
      if(Math.abs(dx)>4 || Math.abs(dy)>4) canvasDrag.moved = true;
      if(canvasDrag.moved){ panX = canvasDrag.origPanX+dx; panY = canvasDrag.origPanY+dy; updateTransform(); }
    }
  });
  window.addEventListener('mouseup', ()=>{
    if(canvasDrag){
      if(!canvasDrag.moved){
        if(!bgDataUrl){ if(activeType || shapeTool) alert('Upload a background image or PDF first.'); }
        else if(shapeTool==='polygon'){
          const pt = stagePt({clientX:canvasDrag.clientX, clientY:canvasDrag.clientY});
          addPolyPoint(pt.x, pt.y);
        }
        else if(shapeTool){ /* drag-type tools are handled by startShapeDraw */ }
        else if(activeType){
          const rect = stage.getBoundingClientRect();
          const x = (canvasDrag.clientX-rect.left)/scale, y = (canvasDrag.clientY-rect.top)/scale;
          placeMarkerAt(x,y);
        } else {
          selectedMarkerIds.clear(); clearShapeSelection(); renderMarkers(); renderDetail();
        }
      }
      canvasDrag = null;
    }
  });
  function placeMarkerAt(x,y){
    let id = null;
    while(true){
      id = prompt(id ? 'That ID is already used — enter a different unique ID:' : 'Unique ID for this device (e.g. MAC address):', id||'');
      if(id === null) return;
      id = id.trim();
      if(!id) continue;
      if(markers.some(m=>m.id===id)) continue;
      break;
    }
    pushHistory();
    markers.push({id, type:activeType, group:activeGroup, x, y, pos:'right', rotation:0,
                   name:'', mac:'', ip:'', model:'', switch:'', port:'', status:'unknown', deviceTable:[], custom:{}});
    applyDataToMarkers();
    renderMarkers();
    renderGroupFilter();
  }
  canvasWrap.addEventListener('wheel', e=>{
    e.preventDefault();
    const rect = canvasWrap.getBoundingClientRect();
    const cx = e.clientX-rect.left, cy = e.clientY-rect.top;
    const stageX = (cx-panX)/scale, stageY = (cy-panY)/scale;
    const delta = e.deltaY < 0 ? 1.1 : 0.9;
    scale = Math.min(4, Math.max(0.1, scale*delta));
    panX = cx - stageX*scale; panY = cy - stageY*scale;
    updateTransform();
  }, {passive:false});
  document.getElementById('zoomIn').onclick = ()=>{
    const rect = canvasWrap.getBoundingClientRect(); const cx=rect.width/2, cy=rect.height/2;
    const stageX=(cx-panX)/scale, stageY=(cy-panY)/scale;
    scale=Math.min(4,scale*1.2); panX=cx-stageX*scale; panY=cy-stageY*scale; updateTransform();
  };
  document.getElementById('zoomOut').onclick = ()=>{
    const rect = canvasWrap.getBoundingClientRect(); const cx=rect.width/2, cy=rect.height/2;
    const stageX=(cx-panX)/scale, stageY=(cy-panY)/scale;
    scale=Math.max(.1,scale/1.2); panX=cx-stageX*scale; panY=cy-stageY*scale; updateTransform();
  };
  document.getElementById('zoomReset').onclick = fitBackground;
  // Select all: every marker that is actually drawn - its layer is ticked and it passes the group filter
  // (same test renderMarkers() uses). Shapes have no layer, so they are left out (and deselected).
  document.getElementById('selectAllBtn').onclick = ()=>{
    const gf = document.getElementById('groupFilter').value;
    clearShapeSelection();
    selectedMarkerIds.clear();
    markers.forEach(m=>{ if(layerVisible[m.type] && (!gf || m.group===gf)) selectedMarkerIds.add(m.id); });
    renderMarkers(); renderDetail();
    layoutMsg(selectedMarkerIds.size + ' marker' + (selectedMarkerIds.size===1?'':'s') + ' selected.');
  };
  let lastShapeScale = 1;
  function updateTransform(){
    stage.style.transform = `translate(${panX}px,${panY}px) scale(${scale})`;
    document.getElementById('zoomInfo').textContent = Math.round(scale*100)+'%';
    if(scale !== lastShapeScale){ lastShapeScale = scale; if(shapes.length || polyDraft) renderShapes(); }
  }

  // ---------- markers ----------
  function applyDataToMarkers(){
    markers.forEach(m=>{
      const d = dataById[m.id];
      if(d){
        m.name=d.name||m.name; m.mac=d.mac||m.mac; m.ip=d.ip||m.ip;
        m.model=d.model||m.model; m.switch=d.switch||m.switch; m.port=d.port||m.port;
        m.status=d.status||m.status; if(d.group) m.group=d.group;
      }
    });
  }
  function labelText(m){
    const fields = labelFields[m.type] || [];
    if(!fields.length) return m.id;
    const parts = [];
    fields.forEach(fk=>{
      let v;
      if(fk==='name') v=m.name;
      else if(fk==='mac') v=m.mac;
      else if(fk==='ip') v=m.ip;
      else if(fk==='model') v=m.model;
      else if(fk==='switchport') v=(m.switch||m.port)?((m.switch||'—')+(m.port?('/'+m.port):'')):'';
      else if(fk==='status') v=m.status && m.status!=='unknown' ? m.status : '';
      else v = m.custom ? m.custom[fk] : '';
      if(v) parts.push(v);
    });
    return parts.length ? parts.join('\n') : m.id;
  }
  function renderMarkers(){
    stage.querySelectorAll('.marker').forEach(el=>el.remove());
    const groupFilter = document.getElementById('groupFilter').value;
    markers.forEach(m=>{
      if(!layerVisible[m.type]) return;
      if(groupFilter && m.group!==groupFilter) return;
      const t = deviceTypes[m.type] || {color:'#888', icon:'panel'};
      const colors = getMarkerColors(m);
      const selected = selectedMarkerIds.has(m.id);
      const iconPx = m.sizeOverride || markerSize;
      const el = document.createElement('div');
      el.className = 'marker' + (selected?' selected':'');
      el.style.left = m.x+'px'; el.style.top = m.y+'px';
      const iconContent = getMarkerIcon(m, t);
      let handleHtml = '';
      if(selected && selectedMarkerIds.size===1){
        const rad = iconPx*0.9, rot = m.rotation||0;
        const hx = rad*Math.sin(rot*Math.PI/180), hy = -rad*Math.cos(rot*Math.PI/180);
        const rotArrow = `<svg viewBox="0 0 24 24" width="20" height="20" style="transform:rotate(${rot}deg);"><path d="M12 3a9 9 0 106.4 2.6" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><path d="M12 3l4 0 0 4z" fill="#fff"/></svg>`;
        handleHtml = `<div class="rot-handle" style="left:calc(50% + ${hx}px - 10px);top:calc(50% + ${hy}px - 10px);">${rotArrow}</div>`;
      }
      const labelOffset = iconPx/2 + 6;
      let labelStyle;
      if(m.pos==='left') labelStyle = `left:${-labelOffset}px;top:0;transform:translate(-100%,-50%);`;
      else if(m.pos==='top') labelStyle = `left:0;top:${-labelOffset}px;transform:translate(-50%,-100%);`;
      else if(m.pos==='bottom') labelStyle = `left:0;top:${labelOffset}px;transform:translate(-50%,0%);`;
      else labelStyle = `left:${labelOffset}px;top:0;transform:translateY(-50%);`;
      let visionHtml = '';
      if(isBulletCamera(m, t)){
        const pts = visionFieldPoints(iconPx).map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join(' ');
        visionHtml = `<svg class="vision-field" width="1" height="1" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none;"><polygon points="${pts}" transform="rotate(${m.rotation||0})" fill="${colors.interior}" fill-opacity="0.2" stroke="${colors.interior}" stroke-opacity="0.5" stroke-width="${Math.max(1, 1.5*iconPx/VISION_REF_SIZE)}" stroke-linejoin="round"/></svg>`;
      }
      el.innerHTML = `${visionHtml}
        <div class="icon" style="width:${iconPx}px;height:${iconPx}px;background:${colors.interior};border-color:${colors.outline}">
          <div class="icon-inner" style="transform:rotate(${m.rotation||0}deg)">${iconContent}</div>
          ${handleHtml}
        </div>
        <div class="label" style="font-size:${labelFontSize}px;${labelStyle}">${labelText(m)}</div>`;
      const iconEl = el.querySelector('.icon');
      iconEl.addEventListener('mousedown', ev=>{
        if(ev.target.closest('.rot-handle') || shapeTool) return;
        ev.stopPropagation();
        const isCtrl = ev.ctrlKey || ev.metaKey;
        const dragIds = (!isCtrl && selectedMarkerIds.has(m.id) && selectedMarkerIds.size>1) ? [...selectedMarkerIds] : [m.id];
        const origPositions = {};
        dragIds.forEach(id=>{ const mm=markers.find(x=>x.id===id); origPositions[id]={x:mm.x,y:mm.y}; });
        dragState = {ids:dragIds, clickedId:m.id, ctrl:isCtrl, startX:ev.clientX, startY:ev.clientY, origPositions, moved:false};
      });
      iconEl.addEventListener('wheel', ev=>{
        if(!selectedMarkerIds.has(m.id)) return; // not selected: let it bubble up to canvas zoom
        ev.preventDefault(); ev.stopPropagation();
        if(!wheelResizeActive){ pushHistory(); wheelResizeActive = true; }
        clearTimeout(wheelResizeTimer);
        wheelResizeTimer = setTimeout(()=>{ wheelResizeActive = false; }, 500);
        const delta = ev.deltaY < 0 ? 2 : -2;
        const targets = selectedMarkerIds.size ? [...selectedMarkerIds] : [m.id];
        targets.forEach(id=>{ const mm=markers.find(x=>x.id===id); const cur = mm.sizeOverride||markerSize; mm.sizeOverride = Math.max(10, Math.min(150, cur+delta)); });
        renderMarkers();
      }, {passive:false});
      const handleEl = el.querySelector('.rot-handle');
      if(handleEl){
        handleEl.addEventListener('mousedown', ev=>{
          ev.stopPropagation();
          const r = iconEl.getBoundingClientRect();
          rotateState = {id:m.id, cx:r.left+r.width/2, cy:r.top+r.height/2};
        });
      }
      el.addEventListener('mouseenter', ev=>showTooltip(ev,m));
      el.addEventListener('mousemove', ev=>showTooltip(ev,m));
      el.addEventListener('mouseleave', hideTooltip);
      stage.appendChild(el);
    });
    renderTopology();
    renderMapKeyOverlay();
  }

  // ---------- topology (auto-links devices to the marker whose contained-devices table lists their Switch) ----------
  function findSwitchHost(switchVal, excludeId){
    const val = String(switchVal||'').trim().toLowerCase();
    if(!val) return null;
    for(const cand of markers){
      if(cand.id===excludeId || !cand.deviceTable) continue;
      for(const row of cand.deviceTable){
        for(const k in row){
          if(String(row[k]||'').trim().toLowerCase()===val) return cand;
        }
      }
    }
    return null;
  }
  function renderTopology(){
    const svg = document.getElementById('topoSvg');
    if(!showTopology || !bgWidth){ svg.style.display='none'; svg.innerHTML=''; return; }
    svg.style.display='block';
    svg.setAttribute('width', bgWidth); svg.setAttribute('height', bgHeight);
    svg.setAttribute('viewBox', `0 0 ${bgWidth} ${bgHeight}`);
    svg.innerHTML = '';
    const seen = new Set();
    markers.forEach(m=>{
      if(!layerVisible[m.type] || !m.switch || !m.switch.trim()) return;
      const host = findSwitchHost(m.switch, m.id);
      if(!host || !layerVisible[host.type]) return;
      const key = [m.id, host.id].sort().join('|');
      if(seen.has(key)) return;
      seen.add(key);
      const bend = topologyBends[key];
      const pts = bend ? `${m.x},${m.y} ${bend.x},${bend.y} ${host.x},${host.y}` : `${m.x},${m.y} ${host.x},${host.y}`;
      const poly = document.createElementNS('http://www.w3.org/2000/svg','polyline');
      poly.setAttribute('points', pts);
      poly.setAttribute('fill', 'none');
      poly.setAttribute('stroke', '#ffb400');
      poly.setAttribute('stroke-width', '3');
      poly.setAttribute('stroke-dasharray', bend ? '' : '');
      poly.style.pointerEvents = 'stroke';
      poly.style.cursor = 'grab';
      poly.addEventListener('mousedown', ev=>{
        ev.stopPropagation();
        const rect = stage.getBoundingClientRect();
        topologyBends[key] = {x:(ev.clientX-rect.left)/scale, y:(ev.clientY-rect.top)/scale};
        topoDragKey = key;
        renderTopology();
      });
      poly.addEventListener('dblclick', ev=>{ ev.stopPropagation(); delete topologyBends[key]; renderTopology(); });
      svg.appendChild(poly);
    });
  }
  window.addEventListener('mousemove', e=>{
    if(topoDragKey){
      const rect = stage.getBoundingClientRect();
      topologyBends[topoDragKey] = {x:(e.clientX-rect.left)/scale, y:(e.clientY-rect.top)/scale};
      renderTopology();
    }
  });
  window.addEventListener('mouseup', ()=>{ topoDragKey = null; });
  document.getElementById('topologyToggle').onchange = e=>{ showTopology = e.target.checked; renderMarkers(); };

  // ---------- auto-generated map key ----------
  function mapKeySignature(m, t){
    const variant = findMatchingIconRule(m);
    const colors = getMarkerColors(m);
    const iconKey = variant ? ('variant:'+variant.iconDataUrl) : (t.customIcon ? ('custom:'+t.customIcon) : ('builtin:'+t.icon));
    return `${m.type}|${iconKey}|${colors.interior}|${colors.outline}`;
  }
  function defaultMapKeyLabel(m, t){
    let best=null, bestScore=-1;
    statusStyles.forEach(r=>{
      if(r.type && r.type!==m.type) return;
      if(!fieldMatches(m.status, r.status)) return;
      let score=1;
      if(r.modelContains){ if(!fieldMatches(m.model, r.modelContains)) return; score+=2; }
      if(score>bestScore){ bestScore=score; best=r; }
    });
    const parts = [t.label];
    if(best && best.modelContains) parts.push(best.modelContains.split(/[,|]/)[0].trim());
    if(m.status && m.status!=='unknown') parts.push(m.status);
    return parts.join(' — ');
  }
  function generateMapKey(){
    const bySig = {};
    markers.forEach(m=>{
      const t = deviceTypes[m.type]; if(!t) return;
      const sig = mapKeySignature(m,t);
      if(!bySig[sig]) bySig[sig] = {m,t};
    });
    Object.entries(bySig).forEach(([sig,{m,t}])=>{
      if(mapKeyEntries.some(e=>e.sig===sig)) return; // preserve existing entries/edits — only adds new combos
      const colors = getMarkerColors(m);
      const variant = findMatchingIconRule(m);
      const iconSrc = variant ? variant.iconDataUrl : (t.customIcon || null);
      const builtinIcon = (!variant && !t.customIcon) ? t.icon : null;
      mapKeyEntries.push({ sig, interior:colors.interior, outline:colors.outline, label:defaultMapKeyLabel(m,t), iconSrc, builtinIcon });
    });
    renderMapKeyList();
    renderMarkers();
  }
  function mapKeySwatchHtml(e){
    return e.iconSrc ? `<img src="${e.iconSrc}">` : (e.builtinIcon ? (icons[e.builtinIcon]||'') : '');
  }
  function renderMapKeyList(){
    const wrap = document.getElementById('mapKeyList');
    wrap.innerHTML = mapKeyEntries.map((e,i)=>`
      <div class="rule-row">
        <span class="rswatch" style="background:${e.interior};border:2px solid ${e.outline};">${mapKeySwatchHtml(e)}</span>
        <input type="text" data-i="${i}" value="${e.label.replace(/"/g,'&quot;')}" style="flex:1;margin-bottom:0;font-size:11px;">
        <button class="small-btn" data-del="${i}">×</button>
      </div>`).join('') || '<div class="hint">No entries yet — click Regenerate.</div>';
    wrap.querySelectorAll('input').forEach(inp=>{ inp.onchange = ev=>{ mapKeyEntries[ev.target.dataset.i].label = ev.target.value; renderMarkers(); }; });
    wrap.querySelectorAll('button[data-del]').forEach(b=>{ b.onclick = ()=>{ mapKeyEntries.splice(parseInt(b.dataset.del),1); renderMapKeyList(); renderMarkers(); }; });
  }
  document.getElementById('regenMapKeyBtn').onclick = generateMapKey;
  document.getElementById('mapKeyToggle').onchange = e=>{ showMapKey = e.target.checked; renderMarkers(); };
  function renderMapKeyOverlay(){
    let el = document.getElementById('mapKeyOverlay');
    if(!showMapKey || !mapKeyEntries.length || !bgWidth){ if(el) el.remove(); return; }
    if(!el){
      el = document.createElement('div');
      el.id = 'mapKeyOverlay';
      el.style.position = 'absolute';
      el.style.background = '#fff';
      el.style.border = '2px solid #000';
      el.style.fontFamily = 'monospace';
      el.style.color = '#000';
      el.style.minWidth = '190px';
      el.style.zIndex = '1';
      el.style.cursor = 'move';
      el.title = 'Drag to reposition';
      stage.appendChild(el);
      el.addEventListener('mousedown', ev=>{
        ev.stopPropagation();
        const curLeft = mapKeyPos ? mapKeyPos.x : (bgWidth - el.offsetWidth - 30);
        const curTop = mapKeyPos ? mapKeyPos.y : (bgHeight - el.offsetHeight - 30);
        mapKeyDragState = {startX:ev.clientX, startY:ev.clientY, startLeft:curLeft, startTop:curTop};
      });
    }
    const fs = Math.max(10, markerSize*0.32);
    el.style.fontSize = fs+'px';
    if(mapKeyPos){ el.style.left = mapKeyPos.x+'px'; el.style.top = mapKeyPos.y+'px'; el.style.right = ''; el.style.bottom = ''; }
    else { el.style.right = '24px'; el.style.bottom = '24px'; el.style.left = ''; el.style.top = ''; }
    el.innerHTML = `<div style="text-align:center;font-weight:700;border-bottom:2px solid #000;padding:4px;">MAP KEY</div>` +
      mapKeyEntries.map(e=>`<div style="display:flex;align-items:center;gap:6px;border-bottom:1px solid #ccc;padding:3px 6px;">
        <span style="width:${fs+8}px;height:${fs+8}px;border-radius:50%;flex:none;background:${e.interior};border:2px solid ${e.outline};display:flex;align-items:center;justify-content:center;overflow:hidden;">${mapKeySwatchHtml(e)}</span>
        <span>${e.label}</span>
      </div>`).join('');
  }
  window.addEventListener('mousemove', e=>{
    if(mapKeyDragState){
      const dx = (e.clientX-mapKeyDragState.startX)/scale, dy = (e.clientY-mapKeyDragState.startY)/scale;
      mapKeyPos = {x: mapKeyDragState.startLeft+dx, y: mapKeyDragState.startTop+dy};
      const el = document.getElementById('mapKeyOverlay');
      if(el){ el.style.left = mapKeyPos.x+'px'; el.style.top = mapKeyPos.y+'px'; el.style.right=''; el.style.bottom=''; }
    }
  });
  window.addEventListener('mouseup', ()=>{ mapKeyDragState = null; });
  window.addEventListener('mousemove', e=>{
    if(dragState){
      const dx = (e.clientX-dragState.startX)/scale, dy = (e.clientY-dragState.startY)/scale;
      if(Math.abs(dx)>3 || Math.abs(dy)>3){
        if(!dragState.moved) pushHistory();
        dragState.moved = true;
      }
      if(dragState.moved){
        dragState.ids.forEach(id=>{
          const m = markers.find(x=>x.id===id);
          const orig = dragState.origPositions[id];
          if(m && orig){ m.x = orig.x+dx; m.y = orig.y+dy; }
        });
        renderMarkers();
      }
    }
    if(rotateState){
      if(!rotateState.historyPushed){ pushHistory(); rotateState.historyPushed = true; }
      const dx = e.clientX-rotateState.cx, dy = e.clientY-rotateState.cy;
      let deg = Math.atan2(dx, -dy) * 180/Math.PI;
      deg = (deg+360)%360;
      const m = markers.find(x=>x.id===rotateState.id);
      m.rotation = Math.round(deg);
      renderMarkers();
      const rotInput = document.getElementById('rotInput');
      if(rotInput) rotInput.value = m.rotation;
    }
  });
  window.addEventListener('mouseup', ()=>{
    if(dragState){
      if(!dragState.moved){
        if(dragState.ctrl){
          if(selectedMarkerIds.has(dragState.clickedId)) selectedMarkerIds.delete(dragState.clickedId);
          else selectedMarkerIds.add(dragState.clickedId);
        } else {
          selectedMarkerIds = new Set([dragState.clickedId]);
        }
        clearShapeSelection();
        renderDetail();
      }
      dragState = null; renderMarkers();
    }
    if(rotateState){ rotateState = null; }
  });

  function showTooltip(e,m){
    const tt = document.getElementById('tooltip');
    const t = deviceTypes[m.type];
    tt.style.display='block';
    tt.style.left = (e.clientX+14)+'px';
    tt.style.top = (e.clientY+14)+'px';
    if(m.deviceTable && m.deviceTable.length){
      let html = `<div style="font-weight:600;margin-bottom:5px;">${t.label}: ${m.name||m.id}</div><table>`;
      html += `<tr>${deviceTableColumns.map(c=>`<th style="text-align:left;padding:2px 8px;border-bottom:1px solid #333;color:#7d8a99;">${c.label}</th>`).join('')}</tr>`;
      m.deviceTable.forEach(r=>{ html += `<tr>${deviceTableColumns.map(c=>`<td style="padding:2px 8px;border-bottom:1px solid #1c2530;">${r[c.key]||'—'}</td>`).join('')}</tr>`; });
      html += '</table>'; tt.innerHTML = html;
    } else {
      let lines = [`${t.label}`, `ID: ${m.id}`, `Name: ${m.name||'—'}`, `MAC: ${m.mac||'—'}`, `IP: ${m.ip||'—'}`];
      if(m.model) lines.push(`Model: ${m.model}`);
      if(m.switch || m.port) lines.push(`Switch/Port: ${m.switch||'—'}/${m.port||'—'}`);
      lines.push(`Status: ${m.status}`, `Group: ${m.group||'—'}`);
      (m.custom?Object.keys(m.custom):[]).forEach(k=>{ if(m.custom[k]){ const def=customFields.find(c=>c.key===k); lines.push(`${def?def.label:k}: ${m.custom[k]}`); } });
      tt.textContent = lines.join('\n');
    }
  }
  function hideTooltip(){ document.getElementById('tooltip').style.display='none'; }

  // ---------- detail panel ----------
  function findDuplicates(field, value, excludeId){
    if(!value || !value.trim()) return [];
    const v = value.trim().toLowerCase();
    return markers.filter(mm=>mm.id!==excludeId && mm[field] && mm[field].trim().toLowerCase()===v);
  }
  function renderDetail(){
    const wrap = document.getElementById('detailPanel');
    // a new selection while the right panel is folded away opens it, so the click doesn't look like it did nothing
    const selKey = [...selectedMarkerIds].join('|');
    if(selKey && selKey!==lastDetailSel && panelState.right) setPanel('right', false);
    lastDetailSel = selKey;
    if(selectedMarkerIds.size===0){ wrap.innerHTML = 'Click a marker to view / edit it. Ctrl+click to select several.'; wrap.className='hint'; return; }
    if(selectedMarkerIds.size>1){
      wrap.className='';
      const ids = [...selectedMarkerIds];
      wrap.innerHTML = `
        <div class="detail-field"><div class="k">${ids.length} devices selected</div></div>
        <div class="hint">Drag any of them to move the group together. Scroll over one to resize the whole selection. Ctrl+C / Ctrl+X / Ctrl+V works across the group — and across browser tabs/windows via the system clipboard.</div>
        <div class="row">
          <button class="small-btn" id="bulkGroupBtn">Set group</button>
          <button class="small-btn" id="bulkResetSizeBtn">Reset size</button>
          <button class="small-btn" id="bulkDeleteBtn" style="border-color:#e5484d;">Delete all</button>
        </div>`;
      wrap.querySelector('#bulkGroupBtn').onclick = ()=>{
        const g = prompt('Set group for all selected devices:', '');
        if(g!==null){ pushHistory(); ids.forEach(id=>{ const m=markers.find(x=>x.id===id); if(m) m.group=g.trim(); }); renderMarkers(); renderGroupFilter(); }
      };
      wrap.querySelector('#bulkResetSizeBtn').onclick = ()=>{ pushHistory(); ids.forEach(id=>{ const m=markers.find(x=>x.id===id); if(m) delete m.sizeOverride; }); renderMarkers(); };
      wrap.querySelector('#bulkDeleteBtn').onclick = ()=>{ pushHistory(); markers = markers.filter(mm=>!selectedMarkerIds.has(mm.id)); selectedMarkerIds.clear(); renderMarkers(); renderDetail(); };
      return;
    }
    const m = markers.find(x=>selectedMarkerIds.has(x.id));
    if(!m){ wrap.innerHTML = 'Click a marker to view / edit it.'; wrap.className='hint'; return; }
    wrap.className='';
    if(!m.deviceTable) m.deviceTable = [];
    if(!m.custom) m.custom = {};
    const t = deviceTypes[m.type];
    const dupFlag = (field, label) => {
      const dups = findDuplicates(field, m[field], m.id);
      if(!dups.length) return '';
      const list = dups.map(d=>d.id).join(', ');
      return `<span class="dup-flag" data-tip="${label} ${m[field]} is also assigned to: ${list}">🚩</span>`;
    };
    const editRow = (label, field) => `
      <div class="detail-field"><div class="k">${label} ${(field==='mac'||field==='ip')?dupFlag(field,label):''}</div>
        <input type="text" data-field="${field}" value="${(m[field]||'').replace(/"/g,'&quot;')}"></div>`;
    let customRows = customFields.map(c=>`
      <div class="detail-field"><div class="k">${c.label}</div>
        <input type="text" data-custom="${c.key}" value="${(m.custom[c.key]||'').replace(/"/g,'&quot;')}"></div>`).join('');
    wrap.innerHTML = `
      <div class="detail-field"><div class="k">Type</div>
        <select id="typeSel">${Object.keys(deviceTypes).map(k=>`<option value="${k}">${deviceTypes[k].label}</option>`).join('')}</select></div>
      <div class="detail-field"><div class="k">ID</div>
        <input type="text" id="markerIdInput" value="${m.id.replace(/"/g,'&quot;')}"></div>
      ${editRow('Name','name')}
      ${editRow('MAC','mac')}
      ${editRow('IP','ip')}
      ${editRow('Model','model')}
      ${editRow('Switch','switch')}
      ${editRow('Port','port')}
      ${editRow('Status','status')}
      ${customRows}
      <div class="detail-field"><div class="k">Group</div><div class="row">
        <span style="flex:1;">${m.group||'—'}</span><button class="small-btn" id="editGroupBtn">Edit</button></div>
      </div>
      <div class="detail-field"><div class="k">Label position</div>
        <select id="posSel"><option value="right">Right</option><option value="left">Left</option><option value="top">Top</option><option value="bottom">Bottom</option></select>
      </div>
      <div class="detail-field"><div class="k">Rotation (drag the white dot on the map, or set here)</div>
        <div class="row"><button class="small-btn" id="rotL">↺ 15°</button><input type="number" id="rotInput" min="0" max="359" style="width:70px;"><button class="small-btn" id="rotR">15° ↻</button></div>
      </div>
      <div class="detail-field"><div class="k">Size (scroll on the marker to resize)</div>
        <div class="row"><span class="hint" style="margin:0;">${m.sizeOverride||markerSize}px</span>${m.sizeOverride?'<button class="small-btn" id="resetSizeBtn">Reset to default</button>':''}</div>
      </div>
      <div class="detail-field"><div class="k">Contained devices (hoverable table — drag rows to reorder)</div>
        <div id="devColChips"></div>
        <div class="row"><input type="text" id="newDevColInput" placeholder="New column, e.g. Model" style="flex:1;"><button class="small-btn" id="addDevColBtn">+ Column</button></div>
        <table class="devtable" id="devTable"></table>
        <button class="small-btn" id="addDevRowBtn">+ Add row</button>
      </div>
      <div class="row">
        <button class="small-btn" id="deleteBtn" style="border-color:#e5484d;">Delete</button>
      </div>`;
    wrap.querySelectorAll('.dup-flag').forEach(el=>{
      el.addEventListener('mouseenter', ev=>{
        const tt = document.getElementById('tooltip');
        tt.style.display='block'; tt.style.left=(ev.clientX+14)+'px'; tt.style.top=(ev.clientY+14)+'px';
        tt.textContent = el.dataset.tip;
      });
      el.addEventListener('mousemove', ev=>{ const tt=document.getElementById('tooltip'); tt.style.left=(ev.clientX+14)+'px'; tt.style.top=(ev.clientY+14)+'px'; });
      el.addEventListener('mouseleave', ()=>{ document.getElementById('tooltip').style.display='none'; });
    });
    wrap.querySelectorAll('input[data-field]').forEach(inp=>{
      inp.onchange = e=>{ pushHistory(); m[e.target.dataset.field] = e.target.value; renderMarkers(); renderDetail(); };
    });
    wrap.querySelectorAll('input[data-custom]').forEach(inp=>{
      inp.onchange = e=>{ pushHistory(); m.custom[e.target.dataset.custom] = e.target.value; renderMarkers(); };
    });
    // Editing a placed marker's ID / device type (ID must stay unique; topology bend keys are "id1|id2")
    const typeSel = wrap.querySelector('#typeSel');
    typeSel.value = m.type;
    typeSel.onchange = e=>{ pushHistory(); m.type = e.target.value; renderMarkers(); renderDetail(); };
    const idInp = wrap.querySelector('#markerIdInput');
    idInp.onchange = e=>{
      const newId = e.target.value.trim();
      if(!newId || newId===m.id){ e.target.value = m.id; return; }
      if(markers.some(x=>x!==m && x.id===newId)){ alert('That ID is already used — enter a different unique ID.'); e.target.value = m.id; return; }
      pushHistory();
      const oldId = m.id;
      Object.keys(topologyBends).forEach(k=>{
        const ids = k.split('|');
        if(!ids.includes(oldId)) return;
        const nk = ids.map(i=>i===oldId?newId:i).sort().join('|');
        topologyBends[nk] = topologyBends[k]; delete topologyBends[k];
      });
      selectedMarkerIds.delete(oldId); m.id = newId; selectedMarkerIds.add(newId);
      renderMarkers(); renderDetail();
    };
    wrap.querySelector('#posSel').value = m.pos;
    wrap.querySelector('#posSel').onchange = e=>{ pushHistory(); m.pos=e.target.value; renderMarkers(); };
    wrap.querySelector('#rotInput').value = m.rotation||0;
    wrap.querySelector('#rotInput').onchange = e=>{ pushHistory(); m.rotation=((parseInt(e.target.value)||0)%360+360)%360; renderMarkers(); };
    wrap.querySelector('#rotL').onclick = ()=>{ pushHistory(); m.rotation=((m.rotation||0)-15+360)%360; renderMarkers(); renderDetail(); };
    wrap.querySelector('#rotR').onclick = ()=>{ pushHistory(); m.rotation=((m.rotation||0)+15)%360; renderMarkers(); renderDetail(); };
    wrap.querySelector('#editGroupBtn').onclick = ()=>{ const g=prompt('Group / subgroup:', m.group||''); if(g!==null){ pushHistory(); m.group=g.trim(); renderMarkers(); renderGroupFilter(); renderDetail(); } };
    const resetBtn = wrap.querySelector('#resetSizeBtn');
    if(resetBtn) resetBtn.onclick = ()=>{ pushHistory(); delete m.sizeOverride; renderMarkers(); renderDetail(); };
    wrap.querySelector('#deleteBtn').onclick = ()=>{ pushHistory(); markers = markers.filter(x=>x.id!==m.id); selectedMarkerIds.delete(m.id); renderMarkers(); renderDetail(); };
    renderDevColChips(m);
    renderDevTable(m);
    wrap.querySelector('#addDevRowBtn').onclick = ()=>{
      const row = {}; deviceTableColumns.forEach(c=>row[c.key]='');
      m.deviceTable.push(row); renderDevTable(m);
    };
    wrap.querySelector('#addDevColBtn').onclick = ()=>{
      const inp = document.getElementById('newDevColInput');
      const label = inp.value.trim(); if(!label) return;
      const key = label.toLowerCase().replace(/[^a-z0-9]+/g,'_');
      if(!deviceTableColumns.some(c=>c.key===key)){ deviceTableColumns.push({key,label}); markers.forEach(mm=>{ if(mm.deviceTable) mm.deviceTable.forEach(r=>{ if(!(key in r)) r[key]=''; }); }); }
      inp.value=''; renderDevColChips(m); renderDevTable(m);
    };
  }
  function renderDevColChips(m){
    const wrap = document.getElementById('devColChips');
    if(!wrap) return;
    wrap.innerHTML = deviceTableColumns.map(c=>`<span class="chip">${c.label}<button data-key="${c.key}">×</button></span>`).join('');
    wrap.querySelectorAll('button').forEach(b=>{
      b.onclick = ()=>{
        if(deviceTableColumns.length<=1){ alert('Keep at least one column.'); return; }
        deviceTableColumns = deviceTableColumns.filter(c=>c.key!==b.dataset.key);
        renderDevColChips(m); renderDevTable(m);
      };
    });
  }
  let devRowDragIndex = null;
  function renderDevTable(m){
    const tbl = document.getElementById('devTable');
    if(!tbl) return;
    tbl.innerHTML = '<tr><th></th>' + deviceTableColumns.map(c=>`<th style="text-align:left;font-size:10px;color:var(--text-dim);padding:2px;">${c.label}</th>`).join('') + '<th></th></tr>' +
      m.deviceTable.map((row,i)=>`
      <tr draggable="true" data-row="${i}">
        <td style="width:14px;color:var(--text-dim);cursor:grab;font-size:10px;">⠿</td>
        ${deviceTableColumns.map(c=>`<td><input type="text" placeholder="${c.label}" value="${row[c.key]||''}" data-i="${i}" data-f="${c.key}"></td>`).join('')}
        <td><button class="small-btn" data-del="${i}">×</button></td>
      </tr>`).join('');
    tbl.querySelectorAll('input').forEach(inp=>{ inp.onchange = e=>{ m.deviceTable[e.target.dataset.i][e.target.dataset.f] = e.target.value; }; });
    tbl.querySelectorAll('button[data-del]').forEach(b=>{ b.onclick = ()=>{ m.deviceTable.splice(parseInt(b.dataset.del),1); renderDevTable(m); }; });
    tbl.querySelectorAll('tr[draggable]').forEach(tr=>{
      tr.addEventListener('dragstart', ()=>{ devRowDragIndex = parseInt(tr.dataset.row); tr.style.opacity='0.4'; });
      tr.addEventListener('dragend', ()=>{ tr.style.opacity=''; });
      tr.addEventListener('dragover', ev=>{ ev.preventDefault(); });
      tr.addEventListener('drop', ev=>{
        ev.preventDefault();
        const targetIndex = parseInt(tr.dataset.row);
        if(devRowDragIndex===null || devRowDragIndex===targetIndex) return;
        const [moved] = m.deviceTable.splice(devRowDragIndex,1);
        m.deviceTable.splice(targetIndex,0,moved);
        devRowDragIndex = null;
        renderDevTable(m);
      });
    });
  }

  // ---------- copy / cut / paste ----------
  // ---------- undo / redo ----------
  const HISTORY_MAX = 60;
  function snapshotState(){
    return JSON.stringify({markers, shapes, deviceTypes, labelFields, layerVisible, statusStyles, customFields, iconRules, deviceTableColumns});
  }
  function pushHistory(bumpRevised=true){
    undoStack.push(snapshotState());
    if(undoStack.length>HISTORY_MAX) undoStack.shift();
    redoStack.length = 0;
    if(bumpRevised){ revisedDate = new Date().toISOString(); renderDateInfo(); }
  }
  function restoreSnapshot(json){
    const d = JSON.parse(json);
    markers = (d.markers||[]).map(m=>({deviceTable:[], custom:{}, ...m}));
    deviceTypes = d.deviceTypes||deviceTypes;
    labelFields = d.labelFields||labelFields;
    layerVisible = d.layerVisible||layerVisible;
    statusStyles = d.statusStyles||statusStyles;
    customFields = d.customFields||[];
    iconRules = d.iconRules||[];
    deviceTableColumns = d.deviceTableColumns||deviceTableColumns;
    shapes = d.shapes||[]; selectedShapeIds.clear(); polyDraft = null; shapeDraft = null; cancelTextEdit();
    // Deliberately NOT calling applyDataToMarkers() here — the snapshot already holds the
    // fully-resolved state including any manual edits made after the last Excel import.
    // Re-applying the cached import data on top would silently overwrite those edits
    // (this was the "undo resets status to unknown" bug).
    selectedMarkerIds.clear();
    renderTypeButtons(); renderLayerToggles(); renderLabelFieldEditor(); renderRuleTypeOptions(); renderStatusRules(); renderIconRuleTypeOptions(); renderIconRules();
    renderGroupFilter(); renderMarkers(); renderDetail(); renderShapes(); syncStyleControls();
  }
  function undo(){
    if(!undoStack.length) return;
    redoStack.push(snapshotState());
    restoreSnapshot(undoStack.pop());
  }
  function redo(){
    if(!redoStack.length) return;
    undoStack.push(snapshotState());
    restoreSnapshot(redoStack.pop());
  }
  function renderDateInfo(){
    const el = document.getElementById('dateInfo');
    if(!el) return;
    const fmt = d => d ? new Date(d).toLocaleString() : '—';
    el.textContent = `Revised: ${fmt(revisedDate)}  ·  Updated: ${fmt(updatedDate)}`;
  }

  function copySelectionToClipboard(){
    const ids = [...selectedMarkerIds];
    if(!ids.length) return;
    const payload = {__networkMapClipboard:true, markers: ids.map(id=>JSON.parse(JSON.stringify(markers.find(x=>x.id===id))))};
    clipboardMarker = payload.markers; // in-memory fallback, set synchronously so it's always available
    const text = JSON.stringify(payload);
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).catch(()=>{ /* system clipboard denied — in-memory fallback above still works within this tab */ });
    }
  }
  async function pasteFromClipboard(){
    let payload = null;
    try{
      if(navigator.clipboard && navigator.clipboard.readText){
        const text = await navigator.clipboard.readText();
        const parsed = JSON.parse(text);
        if(parsed && parsed.__networkMapClipboard) payload = parsed.markers;
      }
    }catch(err){ /* clipboard unreadable (permissions, non-JSON, etc.) — fall back below */ }
    if(!payload && clipboardMarker) payload = clipboardMarker;
    if(!payload || !payload.length) return;
    pushHistory();
    const newIds = [];
    payload.forEach(orig=>{
      let id = orig.id, n = 1;
      while(markers.some(mm=>mm.id===id)){ n++; id = orig.id+'-copy'+(n>2?n:''); }
      const copy = JSON.parse(JSON.stringify(orig));
      copy.id = id; copy.x += 25; copy.y += 25;
      markers.push(copy);
      newIds.push(id);
    });
    selectedMarkerIds = new Set(newIds);
    renderMarkers(); renderGroupFilter(); renderDetail();
  }
  document.addEventListener('keydown', e=>{
    if(!isViewVisible()) return;
    const ae = root.activeElement || document.activeElement;
    const tag = ((ae && ae.tagName)||'').toLowerCase();
    if(['input','select','textarea'].includes(tag) || (ae && ae.isContentEditable)) return;
    if(e.key === 'Escape'){
      if(polyDraft){ cancelPolygon(); return; }
      if(shapeTool){ setShapeTool(null); return; }
      selectedMarkerIds.clear(); clearShapeSelection(); renderMarkers(); renderDetail(); return;
    }
    if(polyDraft && e.key === 'Enter'){ finishPolygon(); e.preventDefault(); return; }
    if(polyDraft && e.key === 'Backspace'){ polyDraft.pts.pop(); if(polyDraft.pts.length) renderShapes(); else cancelPolygon(); e.preventDefault(); return; }
    if(e.key === 'Delete' || e.key === 'Backspace'){
      if(selectedShapeIds.size || selectedMarkerIds.size){
        pushHistory();
        deleteSelectedShapes();
        if(selectedMarkerIds.size){ markers = markers.filter(mm=>!selectedMarkerIds.has(mm.id)); selectedMarkerIds.clear(); renderMarkers(); renderDetail(); }
        e.preventDefault();
      }
      return;
    }
    if(!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if(key==='z' && !e.shiftKey){ undo(); e.preventDefault(); return; }
    if((key==='y') || (key==='z' && e.shiftKey)){ redo(); e.preventDefault(); return; }
    if(key==='c'){
      if(selectedShapeIds.size && !selectedMarkerIds.size) copyShapes();
      else { lastCopyWasShapes = false; copySelectionToClipboard(); }
      e.preventDefault();
    } else if(key==='x'){
      if(selectedShapeIds.size && !selectedMarkerIds.size){
        copyShapes(); pushHistory(); deleteSelectedShapes();
      } else if(selectedMarkerIds.size){
        lastCopyWasShapes = false;
        copySelectionToClipboard();
        pushHistory();
        markers = markers.filter(mm=>!selectedMarkerIds.has(mm.id));
        selectedMarkerIds.clear();
        renderMarkers(); renderDetail();
      }
      e.preventDefault();
    } else if(key==='v'){
      if(lastCopyWasShapes && shapeClipboard.length) pasteShapes(); else pasteFromClipboard();
      e.preventDefault();
    }
  });

  // ---------- group filter ----------
  function renderGroupFilter(){
    const sel = document.getElementById('groupFilter');
    const cur = sel.value;
    const groups = [...new Set(markers.map(m=>m.group).filter(Boolean))];
    sel.innerHTML = '<option value="">All groups</option>' + groups.map(g=>`<option value="${g}">${g}</option>`).join('');
    sel.value = groups.includes(cur) ? cur : '';
  }
  document.getElementById('groupFilter').addEventListener('change', renderMarkers);

  // ---------- excel / csv import ----------
  document.getElementById('dataFile').onchange = async e=>{
    const f = e.target.files[0]; if(!f) return;
    if(typeof XLSX === 'undefined'){
      try{ await window.ensureXLSX(); }catch(err){ alert('Spreadsheet support failed to load from the network just now. Try again in a moment.'); return; }
    }
    const reader = new FileReader();
    reader.onload = ev=>{ workbookRef = XLSX.read(ev.target.result, {type:'binary'}); buildMappingUI(workbookRef.SheetNames[0]); };
    reader.readAsBinaryString(f);
  };
  function guessField(h){
    const s = String(h).toLowerCase();
    if(/parent|marker.?id|belongs.?to/.test(s)) return 'parent';
    if(/mac/.test(s)) return 'mac';
    if(/^ip\b|ip.?address/.test(s)) return 'ip';
    if(/model/.test(s)) return 'model';
    if(/switch/.test(s)) return 'switch';
    if(/port/.test(s)) return 'port';
    if(/status|state/.test(s)) return 'status';
    if(/group|location|area|building/.test(s)) return 'group';
    if(/name/.test(s)) return 'name';
    return 'ignore';
  }
  function buildMappingUI(sheetName){
    const sheet = workbookRef.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet, {header:1, defval:''});
    const headers = data[0] || [];
    const panel = document.getElementById('mappingPanel');
    let html = `<div class="detail-field"><div class="k">Sheet</div>
      <select id="sheetSelect">${workbookRef.SheetNames.map(n=>`<option value="${n}" ${n===sheetName?'selected':''}>${n}</option>`).join('')}</select></div>
      <div class="hint">Map columns, then import. Repeat per sheet. Leave "Parent Marker ID" unmapped for a normal device sheet (merges by Unique ID); map it to update a contained-devices table instead.</div>`;
    headers.forEach((h,idx)=>{
      const col = XLSX.utils.encode_col(idx);
      html += `<div class="col-map-row"><div class="k">${col}: ${h||'(blank)'}</div>
        <select data-col="${idx}" class="mapSel">
          <option value="ignore">Ignore</option><option value="uid">Unique ID</option><option value="name">Name</option>
          <option value="mac">MAC</option><option value="ip">IP</option><option value="model">Model</option>
          <option value="switch">Switch</option><option value="port">Port</option><option value="status">Status</option>
          <option value="group">Group</option><option value="parent">Parent Marker ID</option>
          ${deviceTableColumns.map(c=>`<option value="dev_${c.key}">${c.label} (contained device)</option>`).join('')}
        </select></div>`;
    });
    html += `<button id="importSheetBtn" style="width:100%;margin-top:6px;">Import "${sheetName}"</button>`;
    panel.innerHTML = html;
    headers.forEach((h,idx)=>{ panel.querySelector(`select[data-col="${idx}"]`).value = guessField(h); });
    panel.querySelector('#sheetSelect').onchange = e=>buildMappingUI(e.target.value);
    panel.querySelector('#importSheetBtn').onclick = ()=>importSheet(sheetName, data);
  }
  function importSheet(sheetName, data){
    pushHistory(false); // Excel import bumps "Updated", not "Revised" — see updatedDate below
    const mapping = {}, devMapping = {};
    document.querySelectorAll('.mapSel').forEach(s=>{
      if(s.value==='ignore') return;
      if(s.value.startsWith('dev_')) devMapping[s.value.slice(4)] = parseInt(s.dataset.col);
      else mapping[s.value] = parseInt(s.dataset.col);
    });

    if(mapping.parent!==undefined){
      // contained-devices mode: rows become entries in the matched parent marker's table
      let updated = 0, skippedNoParent = 0;
      for(let r=1; r<data.length; r++){
        const row = data[r];
        if(!row || row.every(c=>c==='')) continue;
        const get = f => mapping[f]!==undefined ? String(row[mapping[f]]||'').trim() : (devMapping[f]!==undefined ? String(row[devMapping[f]]||'').trim() : '');
        const parentId = get('parent');
        if(!parentId) continue;
        const parent = markers.find(mm=>mm.id===parentId);
        if(!parent){ skippedNoParent++; continue; }
        if(!parent.deviceTable) parent.deviceTable = [];
        const rowObj = {};
        deviceTableColumns.forEach(c=>{ rowObj[c.key] = get(c.key); });
        const dedupeKey = deviceTableColumns.some(c=>c.key==='name') ? 'name' : deviceTableColumns[0].key;
        const existingIdx = parent.deviceTable.findIndex(er=>er[dedupeKey] && rowObj[dedupeKey] && er[dedupeKey]===rowObj[dedupeKey]);
        if(existingIdx>=0) parent.deviceTable[existingIdx] = {...parent.deviceTable[existingIdx], ...rowObj};
        else parent.deviceTable.push(rowObj);
        updated++;
      }
      updatedDate = new Date().toISOString(); renderDateInfo();
      renderMarkers(); renderDetail();
      document.getElementById('importSummary2').textContent =
        `Updated ${updated} contained-device row(s) from "${sheetName}".` + (skippedNoParent?` ${skippedNoParent} row(s) skipped — no marker matched their Parent Marker ID.`:'');
      return;
    }

    if(mapping.uid===undefined && mapping.mac===undefined){
      alert('Map at least one column to "Unique ID" or "MAC" — or map a column to "Parent Marker ID" to update a contained-devices table instead.');
      return;
    }
    let count = 0;
    for(let r=1; r<data.length; r++){
      const row = data[r];
      if(!row || row.every(c=>c==='')) continue;
      const get = f => mapping[f]!==undefined ? String(row[mapping[f]]||'').trim() : '';
      const uid = get('uid') || get('mac');
      if(!uid) continue;
      dataById[uid] = { name:get('name'), mac:get('mac'), ip:get('ip'), model:get('model'), switch:get('switch'), port:get('port'),
                         status:(get('status')||'unknown').toLowerCase(), group:get('group') };
      count++;
    }
    applyDataToMarkers();
    updatedDate = new Date().toISOString(); renderDateInfo();
    renderMarkers(); renderGroupFilter(); renderDetail();
    const matched = markers.filter(m=>dataById[m.id]).length;
    document.getElementById('importSummary2').textContent = `Imported ${count} rows from "${sheetName}". ${matched}/${markers.length} placed markers matched.`;
  }

  // ---------- layout save/load ----------
  function currentLayout(){ return {markers, shapes, deviceTypes, labelFields, layerVisible, statusStyles, customFields, iconRules, deviceTableColumns, showTopology, topologyBends, markerSize, labelFontSize, mapKeyEntries, showMapKey, mapKeyPos, revisedDate, updatedDate, bgDataUrl, bgWidth, bgHeight}; }
  function applyLayout(d){
    markers = (d.markers||[]).map(m=>({deviceTable:[], custom:{}, ...m}));
    shapes = Array.isArray(d.shapes) ? d.shapes : []; selectedShapeIds.clear(); polyDraft = null; shapeDraft = null; cancelTextEdit();
    deviceTypes = d.deviceTypes||deviceTypes;
    labelFields = d.labelFields||labelFields;
    layerVisible = d.layerVisible||layerVisible;
    statusStyles = d.statusStyles||statusStyles;
    customFields = d.customFields||customFields||[];
    iconRules = d.iconRules||iconRules||[];
    deviceTableColumns = d.deviceTableColumns||deviceTableColumns;
    showTopology = d.showTopology||false;
    topologyBends = d.topologyBends||{};
    markerSize = d.markerSize||markerSize;
    labelFontSize = d.labelFontSize||labelFontSize;
    mapKeyEntries = d.mapKeyEntries||[];
    mapKeyPos = d.mapKeyPos||null;
    showMapKey = d.showMapKey||false;
    revisedDate = d.revisedDate||null;
    updatedDate = d.updatedDate||null;
    document.getElementById('markerSizeInput').value = markerSize;
    document.getElementById('labelFontInput').value = labelFontSize;
    document.getElementById('topologyToggle').checked = showTopology;
    document.getElementById('mapKeyToggle').checked = showMapKey;
    renderMapKeyList();
    renderDateInfo();
    selectedMarkerIds.clear();
    cancelRuleEdit();
    Object.keys(deviceTypes).forEach(k=>{ if(!labelFields[k]) labelFields[k]=['name']; if(layerVisible[k]===undefined) layerVisible[k]=true; });
    applyDataToMarkers();
    if(d.bgDataUrl){ setBackground(d.bgDataUrl); }
    renderTypeButtons(); renderLayerToggles(); renderLabelFieldEditor(); renderRuleTypeOptions(); renderStatusRules(); renderIconRules();
    renderGroupFilter(); renderMarkers(); renderDetail(); renderShapes(); syncStyleControls();
    unlinkLocation();
  }
  // "New": reset every piece of layout state (incl. background, imported data, device types, label/status/icon rules,
  // map key, undo history) to a blank, first-load layout. Saved copies (Save / Save as) are untouched.
  function clearLayoutState(){
    const def = JSON.parse(DEFAULT_STATE_JSON);
    applyLayout({markers:[], shapes:[], deviceTypes:def.deviceTypes, labelFields:def.labelFields, layerVisible:{}, statusStyles:def.statusStyles,
                 customFields:[], iconRules:[], deviceTableColumns:def.deviceTableColumns, showTopology:false, topologyBends:{},
                 markerSize:36, labelFontSize:9, mapKeyEntries:[], showMapKey:false, mapKeyPos:null, revisedDate:null, updatedDate:null});
    dataById = {}; workbookRef = null;
    undoStack.length = 0; redoStack.length = 0;
    activeType = null; activeGroup = ''; syncToolClasses(); renderTypeButtons();
    const ghost = document.getElementById('placeGhost'); if(ghost) ghost.style.display = 'none';
    document.getElementById('activeGroupInput').value = '';
    document.getElementById('bgFile').value = ''; document.getElementById('dataFile').value = '';
    document.getElementById('mappingPanel').innerHTML = ''; document.getElementById('importSummary2').textContent = '';
    bgDataUrl = null; bgWidth = 0; bgHeight = 0;
    const img = document.getElementById('bgImg'); img.onload = null; img.removeAttribute('src'); img.style.display = 'none';
    document.getElementById('emptyMsg').style.display = '';
    scale = 1; panX = 0; panY = 0; updateTransform();
    renderGroupFilter(); renderShapes(); renderMarkers(); renderDetail();
  }
  // Blank everything: the on-screen layout AND the stashed other view (Camera / AP-Node), back on Camera.
  function resetToBlank(){ clearLayoutState(); slots = {camera:null, apnode:null}; activeKind = 'camera'; renderKindSel(); }
  document.getElementById('newLayoutBtn').onclick = ()=>{
    if(!confirm('Start a new layout? This clears the background, all markers, shapes, labels, imported data and undo history of BOTH the Camera and AP/Node layouts. Anything not saved (Save / Save as) will be lost.')) return;
    resetToBlank();
    layoutMsg('New layout started.');
  };
  // ---------- Locations (2026-10-21) ----------
  // Each location is its own saved layout. Stored either in this browser (localStorage: an index under
  // 'netmap_locs_v1' + one 'netmap_loc_<id>' key per layout) or online (shared, via the host-supplied
  // `services` -> networkMapLocation* callables). "Save" overwrites the selected location; "Save as" /
  // "Add" create one in the store chosen in the modal; "Store online / in this browser" moves the
  // selected location between stores (target is written first, the source removed only after success).
  const online = (services && typeof services.list==='function') ? services : null;
  const LOC_INDEX_KEY = 'netmap_locs_v1', LOC_KEY_PREFIX = 'netmap_loc_';
  let locations = [];            // {id, name, store:'local'|'online'}
  let currentLoc = null;         // the entry the on-screen layout is saved to, or null
  let lastSavedJson = null;      // JSON of the layout as last saved/loaded (dirty check)
  let locBusy = false, lastOnlineRefresh = 0;
  const locKey = e=>e.store+':'+e.id;
  const locSel = document.getElementById('locSel'), locMenu = document.getElementById('locMenu');
  // Each location holds two layouts: Camera Layout and AP/Node Layout. One is live on screen (`activeKind`);
  // the other is stashed as JSON text in `slots`. A location is stored as {__nmLocationV:2, layouts:{camera, apnode}};
  // a pre-2026-10-21 location (a single bare layout) opens as its Camera Layout with an empty AP/Node Layout.
  let activeKind = 'camera', slots = {camera:null, apnode:null};
  const kindSel = document.getElementById('layoutKindSel');
  function renderKindSel(){ kindSel.value = activeKind; }
  function locationJson(){
    const part = k=> k===activeKind ? JSON.stringify(currentLayout()) : (slots[k]||'null');
    return '{"__nmLocationV":2,"layouts":{"camera":'+part('camera')+',"apnode":'+part('apnode')+'}}';
  }
  function parseLocationText(text){
    let d; try{ d = JSON.parse(text); }catch(e){ throw new Error('this location\'s data is not valid JSON'); }
    const ok = l=> l && typeof l==='object' && !Array.isArray(l) && (Array.isArray(l.markers) || Array.isArray(l.shapes) || l.bgDataUrl);
    if(d && d.__nmLocationV===2 && d.layouts && typeof d.layouts==='object'){
      const out = {};
      ['camera','apnode'].forEach(k=>{ const l = d.layouts[k]; if(l && !ok(l)) throw new Error('this location\'s '+k+' layout is damaged'); out[k] = l || null; });
      return out;
    }
    if(!ok(d)) throw new Error('this is not a saved network map layout');
    return {camera:d, apnode:null};
  }
  function showKind(kind){
    if(kind===activeKind || !slots.hasOwnProperty(kind)) { renderKindSel(); return; }
    const loc = currentLoc, saved = lastSavedJson, wasDirty = isDirty();
    slots[activeKind] = JSON.stringify(currentLayout());
    const next = slots[kind]; slots[kind] = null;
    clearLayoutState();
    if(next) applyLayout(JSON.parse(next));
    activeKind = kind; currentLoc = loc; lastSavedJson = saved;
    if(!wasDirty && saved!==null) lastSavedJson = locationJson();   // loading normalizes the JSON; don't report that as an edit
    renderLocSel(); renderKindSel();
    layoutMsg('Showing the ' + (kind==='camera' ? 'Camera' : 'AP/Node') + ' layout' + (loc ? ' of "'+loc.name+'".' : '.'));
  }
  kindSel.onchange = ()=>showKind(kindSel.value);
  function unlinkLocation(){ currentLoc = null; lastSavedJson = null; renderLocSel(); }
  function localIndex(){ try{ const d = JSON.parse(localStorage.getItem(LOC_INDEX_KEY)||'{}'); return Array.isArray(d.list) ? d.list : []; }catch(e){ return []; } }
  function writeLocalIndex(list){ localStorage.setItem(LOC_INDEX_KEY, JSON.stringify({list})); }
  function newLocalId(){ return 'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
  async function refreshLocations(){
    const list = localIndex().map(x=>({id:x.id, name:x.name, store:'local'}));
    if(online){
      try{ const r = await online.list(); (r.locations||[]).forEach(x=>list.push({id:x.id, name:x.name, store:'online'})); lastOnlineRefresh = Date.now(); }
      catch(err){ layoutMsg('Could not load online locations: ' + (err.message||err)); }
    }
    list.sort((a,b)=>a.name.localeCompare(b.name, undefined, {sensitivity:'base'}));
    locations = list;
    if(currentLoc){ currentLoc = locations.find(e=>locKey(e)===locKey(currentLoc)) || null; }   // picks up a rename; drops a location removed elsewhere
    renderLocSel();
  }
  function escHtml(v){ return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
  function renderLocSel(){
    locSel.innerHTML = '<option value="" disabled>— Select a location —</option>' +
      locations.map(e=>`<option value="${escHtml(locKey(e))}">${e.store==='online'?'☁ ':''}${escHtml(e.name)}</option>`).join('');
    locSel.value = currentLoc ? locKey(currentLoc) : '';
  }
  function isDirty(){
    if(lastSavedJson===null) return !!(markers.length || shapes.length || bgDataUrl || slots.camera || slots.apnode);
    return locationJson() !== lastSavedJson;
  }
  function confirmDiscard(){ return !isDirty() || confirm('You have unsaved changes to the current layout. Discard them?'); }
  async function readLocationJson(e){
    if(e.store==='online') return (await online.get({id:e.id})).layoutJson;
    const raw = localStorage.getItem(LOC_KEY_PREFIX+e.id);
    if(raw===null) throw new Error("This location is missing from this browser's storage.");
    return raw;
  }
  async function writeLocationJson(e, json, name){
    if(e.store==='online'){
      const r = await online.save(e.id ? {id:e.id, layoutJson:json, name} : {layoutJson:json, name});
      return {id:r.id, name:r.name||name};
    }
    const id = e.id || newLocalId();
    try{ localStorage.setItem(LOC_KEY_PREFIX+id, json); }
    catch(err){ throw new Error('This browser has no room for that layout (' + err.message + '). Store it online instead, or use Save as to a file.'); }
    const list = localIndex(), i = list.findIndex(x=>x.id===id);
    if(i>=0){ if(name) list[i].name = name; } else list.push({id, name});
    writeLocalIndex(list);
    return {id, name: name || (list.find(x=>x.id===id)||{}).name};
  }
  async function removeLocationData(e){
    if(e.store==='online') await online.remove({id:e.id});
    else { writeLocalIndex(localIndex().filter(x=>x.id!==e.id)); localStorage.removeItem(LOC_KEY_PREFIX+e.id); }
  }
  async function guarded(fn){
    if(locBusy) return; locBusy = true;
    try{ await fn(); }catch(err){ alert('Location action failed: ' + (err.message||err)); layoutMsg('Location action failed.'); }
    finally{ locBusy = false; }
  }
  async function openLocation(e){
    layoutMsg('Loading "'+e.name+'"…');
    const parsed = parseLocationText(await readLocationJson(e));
    resetToBlank();
    slots.apnode = parsed.apnode ? JSON.stringify(parsed.apnode) : null;
    if(parsed.camera) applyLayout(parsed.camera);
    undoStack.length = 0; redoStack.length = 0;
    currentLoc = e; lastSavedJson = locationJson(); renderLocSel(); renderKindSel();
    layoutMsg('Opened "'+e.name+'"' + (e.store==='online'?' (online).':' (this browser).'));
  }
  locSel.onchange = ()=>guarded(async ()=>{
    const e = locations.find(x=>locKey(x)===locSel.value);
    if(!e || (currentLoc && locKey(currentLoc)===locKey(e))){ renderLocSel(); return; }
    if(!confirmDiscard()){ renderLocSel(); return; }
    try{ await openLocation(e); }catch(err){ renderLocSel(); throw err; }
  });
  // -- menu
  function updateLocMenu(){
    const has = !!currentLoc;
    ['locRenameBtn','locRemoveBtn','locSaveBtn'].forEach(id=>{ document.getElementById(id).disabled = !has; });
    const st = document.getElementById('locStoreBtn');
    st.disabled = !has || !online;
    st.textContent = !has ? '☁ Store online' : (currentLoc.store==='online' ? '💻 Store in this browser instead' : '☁ Store online instead');
    document.getElementById('locMenuInfo').textContent = !online ? 'Online storage unavailable here — locations are kept in this browser.'
      : has ? 'Selected: ' + (currentLoc.store==='online' ? 'online (shared)' : 'this browser only') : 'Pick a location, or use Save as… to store the current layout.';
  }
  const closeLocMenu = ()=>locMenu.classList.remove('open');
  document.getElementById('locMenuBtn').onclick = e=>{
    e.stopPropagation();
    const open = !locMenu.classList.contains('open');
    locMenu.classList.toggle('open', open);
    if(open){ updateLocMenu(); if(online && Date.now()-lastOnlineRefresh>15000) refreshLocations().then(updateLocMenu); }
  };
  locMenu.addEventListener('click', e=>e.stopPropagation());
  root.addEventListener('click', closeLocMenu);
  // -- rename
  async function doRename(name){
    if(!currentLoc || name===currentLoc.name) return;
    if(locations.some(x=>x.store===currentLoc.store && x.id!==currentLoc.id && x.name.toLowerCase()===name.toLowerCase())){ alert('A location with that name already exists in the same store.'); return; }
    if(currentLoc.store==='online') await online.rename({id:currentLoc.id, name});
    else { const list = localIndex(), i = list.findIndex(x=>x.id===currentLoc.id); if(i>=0){ list[i].name = name; writeLocalIndex(list); } }
    await refreshLocations(); layoutMsg('Renamed to "'+name+'".');
  }
  document.getElementById('locRenameBtn').onclick = ()=>{ closeLocMenu(); if(currentLoc) openLocModal('rename'); };
  // -- save
  document.getElementById('locSaveBtn').onclick = ()=>{ closeLocMenu(); guarded(async ()=>{
    if(!currentLoc) return;
    const json = locationJson();
    await writeLocationJson(currentLoc, json);
    lastSavedJson = json;
    layoutMsg('Saved "'+currentLoc.name+'"' + (currentLoc.store==='online'?' online':' in this browser') + ' at ' + new Date().toLocaleTimeString() + '.');
  }); };
  // -- save as / add (shared modal)
  const locModal = document.getElementById('locModal'), locNameInput = document.getElementById('locNameInput');
  let locModalMode = null;
  // Location names come from the app's shared catalog (public/locations.js -> window.CUBEWORK_LOCATIONS, same list the
  // Email Request / Roadmap / Standup location pickers use). If the catalog isn't loaded, free text is accepted.
  const catalogLabels = ()=>Array.isArray(window.CUBEWORK_LOCATIONS) ? window.CUBEWORK_LOCATIONS.map(l=>l&&l.label).filter(Boolean) : [];
  const normLabel = v=>String(v||'').replace(/\s+/g,' ').trim().toLowerCase();
  function openLocModal(mode){
    locModalMode = mode;
    document.getElementById('locModalTitle').textContent = mode==='add' ? 'Add location' : mode==='rename' ? 'Rename location' : 'Save as';
    document.getElementById('locModalHint').textContent = (mode==='add'
      ? 'Creates a new, blank layout for this location and opens it.'
      : mode==='rename' ? 'Pick the location this layout belongs to.'
      : 'Saves the current layout under a location. An existing entry for the same location in the same store is overwritten.')
      + (catalogLabels().length ? ' Locations come from the shared Cubework location catalog.' : '');
    document.getElementById('locModalOk').textContent = mode==='add' ? 'Add' : mode==='rename' ? 'Rename' : 'Save';
    document.getElementById('locCatalogList').innerHTML = catalogLabels().map(l=>'<option value="'+escHtml(l)+'"></option>').join('');
    document.getElementById('locOnlineRadioRow').style.display = online && mode!=='rename' ? '' : 'none';
    root.querySelectorAll('.loc-radio').forEach(r=>{ if(r.id!=='locOnlineRadioRow') r.style.display = mode==='rename' ? 'none' : ''; });
    root.querySelector('input[name="locStore"][value="'+((online && currentLoc && currentLoc.store==='online')?'online':'local')+'"]').checked = true;
    locNameInput.value = ((mode==='saveas' || mode==='rename') && currentLoc) ? currentLoc.name : '';
    locModal.classList.add('open'); locNameInput.focus();
  }
  document.getElementById('locSaveAsBtn').onclick = ()=>{ closeLocMenu(); openLocModal('saveas'); };
  document.getElementById('locAddBtn').onclick = ()=>{ closeLocMenu(); openLocModal('add'); };
  document.getElementById('locModalCancel').onclick = ()=>locModal.classList.remove('open');
  locModal.addEventListener('click', e=>{ if(e.target.id==='locModal') locModal.classList.remove('open'); });
  locNameInput.addEventListener('keydown', e=>{ if(e.key==='Enter') document.getElementById('locModalOk').click(); });
  document.getElementById('locModalOk').onclick = ()=>guarded(async ()=>{
    let name = locNameInput.value.replace(/\s+/g,' ').trim();
    if(!name){ locNameInput.focus(); return; }
    if(catalogLabels().length){
      const canon = catalogLabels().find(l=>normLabel(l)===normLabel(name));
      if(!canon){ alert('"'+name+'" is not in the location catalog. Start typing and pick a location from the list.'); locNameInput.focus(); return; }
      name = canon;
    }
    if(locModalMode==='rename'){ locModal.classList.remove('open'); await doRename(name); return; }
    const store = (root.querySelector('input[name="locStore"]:checked')||{}).value==='online' && online ? 'online' : 'local';
    const existing = locations.find(x=>x.store===store && x.name.toLowerCase()===name.toLowerCase());
    if(locModalMode==='add'){
      if(existing){ alert('A location with that name already exists in that store.'); return; }
      if(!confirmDiscard()) return;
      locModal.classList.remove('open');
      resetToBlank();
      const blank = locationJson();
      const r = await writeLocationJson({store}, blank, name);
      currentLoc = {id:r.id, name:r.name||name, store}; lastSavedJson = blank;
      await refreshLocations(); layoutMsg('Added "'+name+'" — blank layout opened.');
      return;
    }
    if(existing && !(currentLoc && locKey(existing)===locKey(currentLoc)) && !confirm('"'+name+'" already exists in that store. Overwrite it with the current layout?')) return;
    locModal.classList.remove('open');
    const json = locationJson();
    const r = await writeLocationJson(existing ? {store, id:existing.id} : {store}, json, name);
    currentLoc = {id:r.id, name:r.name||name, store}; lastSavedJson = json;
    await refreshLocations();
    layoutMsg('Saved as "'+name+'"' + (store==='online'?' online':' in this browser') + '.');
  });
  // -- remove
  document.getElementById('locRemoveBtn').onclick = ()=>{ closeLocMenu(); guarded(async ()=>{
    if(!currentLoc) return;
    const e = currentLoc;
    if(!confirm('Remove location "'+e.name+'"' + (e.store==='online' ? ' from the shared online list for everyone' : ' from this browser') + '? Its saved layout is deleted and the layout on screen is cleared.')) return;
    await removeLocationData(e);
    resetToBlank();
    await refreshLocations(); layoutMsg('Removed "'+e.name+'".');
  }); };
  // -- move between stores
  document.getElementById('locStoreBtn').onclick = ()=>{ closeLocMenu(); guarded(async ()=>{
    if(!currentLoc || !online) return;
    const from = currentLoc, to = from.store==='online' ? 'local' : 'online';
    if(locations.some(x=>x.store===to && x.name.toLowerCase()===from.name.toLowerCase())){ alert('A location named "'+from.name+'" already exists in '+(to==='online'?'the online list':'this browser')+'. Rename one first.'); return; }
    if(!confirm('Move "'+from.name+'" '+(to==='online'?'online (shared with everyone who has Layout access)':'into this browser only')+'? The current on-screen layout is what gets stored, and the old copy is removed.')) return;
    const json = locationJson();
    const r = await writeLocationJson({store:to}, json, from.name);   // write the target first
    await removeLocationData(from);
    currentLoc = {id:r.id, name:r.name||from.name, store:to}; lastSavedJson = json;
    await refreshLocations(); layoutMsg('"'+from.name+'" is now stored '+(to==='online'?'online.':'in this browser.'));
  }); };
  refreshLocations();
  document.getElementById('saveLayoutBtn').onclick = ()=>{
    try{ localStorage.setItem('netmap_layout_v4', JSON.stringify(currentLayout()));
      document.getElementById('layoutMsg').textContent = 'Saved to this browser at ' + new Date().toLocaleTimeString() + '.';
    }catch(err){ document.getElementById('layoutMsg').textContent = 'Save failed (' + err.message + '). Try Save as instead.'; }
  };
  document.getElementById('loadLayoutBtn').onclick = ()=>{
    const raw = localStorage.getItem('netmap_layout_v4');
    if(!raw){ document.getElementById('layoutMsg').textContent = 'No saved layout in this browser. Use Save as / Load as to move a layout between machines.'; return; }
    try{ applyLayout(JSON.parse(raw)); document.getElementById('layoutMsg').textContent = 'Layout loaded.'; }
    catch(err){ document.getElementById('layoutMsg').textContent = 'Load failed: ' + err.message; }
  };
  // "Save as" / "Load as": layout <-> a .json file the user picks. Uses the native file dialogs
  // (File System Access API: Chrome/Edge) and falls back to a download / hidden <input type=file>.
  const LAYOUT_FILE_TYPES = [{ description:'Network map layout (JSON)', accept:{ 'application/json':['.json'] } }];
  function layoutMsg(t){ document.getElementById('layoutMsg').textContent = t; }
  function layoutFromText(text){
    let d; try{ d = JSON.parse(text); }catch(e){ throw new Error('not a valid JSON file'); }
    if(!d || typeof d!=='object' || Array.isArray(d) || (!Array.isArray(d.markers) && !Array.isArray(d.shapes) && !d.bgDataUrl))
      throw new Error('this is not a saved network map layout');
    return d;
  }
  document.getElementById('exportJsonBtn').onclick = async ()=>{
    const json = JSON.stringify(currentLayout(), null, 2);
    if(window.showSaveFilePicker){
      try{
        const h = await window.showSaveFilePicker({ suggestedName:'network_map_layout.json', types:LAYOUT_FILE_TYPES });
        const w = await h.createWritable(); await w.write(json); await w.close();
        layoutMsg('Saved to "' + h.name + '" at ' + new Date().toLocaleTimeString() + '.');
      }catch(err){
        if(err && err.name==='AbortError') return;   // user cancelled the dialog
        layoutMsg('Save as failed: ' + err.message);
      }
      return;
    }
    const url = URL.createObjectURL(new Blob([json], {type:'application/json'}));
    const a = document.createElement('a'); a.href = url; a.download = 'network_map_layout.json'; a.click();
    setTimeout(()=>URL.revokeObjectURL(url), 1000);
    layoutMsg('Saved as network_map_layout.json in your Downloads folder.');
  };
  document.getElementById('importJsonBtn').onclick = async ()=>{
    if(window.showOpenFilePicker){
      try{
        const [h] = await window.showOpenFilePicker({ types:LAYOUT_FILE_TYPES, multiple:false });
        const f = await h.getFile();
        applyLayout(layoutFromText(await f.text()));
        layoutMsg('Loaded "' + f.name + '".');
      }catch(err){
        if(err && err.name==='AbortError') return;
        layoutMsg('Load as failed: ' + err.message);
      }
      return;
    }
    document.getElementById('importJsonFile').click();
  };
  document.getElementById('importJsonFile').onchange = e=>{
    const f = e.target.files[0]; if(!f) return;
    const reader = new FileReader();
    reader.onload = ev=>{ try{ applyLayout(layoutFromText(ev.target.result)); layoutMsg('Loaded "' + f.name + '".'); } catch(err){ layoutMsg('Load as failed: ' + err.message); } };
    reader.readAsText(f);
    e.target.value = '';   // allow re-picking the same file
  };
  document.getElementById('printBtn').onclick = async ()=>{
    if(!bgWidth){ alert('Upload a background image or PDF first.'); return; }
    document.getElementById('layoutMsg').textContent = 'Preparing print view...';
    const canvas = await renderMapToCanvas();
    const dataUrl = canvas.toDataURL('image/png');
    document.getElementById('layoutMsg').textContent = '';
    await printImageInFrame(dataUrl);
  };
  window.addEventListener('resize', ()=>{ if(!bgWidth) return; if(isViewVisible()) fitBackground(); else needsRefit = true; });

  // ---------- full-resolution PNG/JPEG export ----------
  function loadImg(src){ return new Promise((res,rej)=>{ const im=new Image(); im.onload=()=>res(im); im.onerror=rej; im.src=src; }); }
  function rr(ctx,x,y,w,h,rad){ ctx.moveTo(x+rad,y); ctx.arcTo(x+w,y,x+w,y+h,rad); ctx.arcTo(x+w,y+h,x,y+h,rad); ctx.arcTo(x,y+h,x,y,rad); ctx.arcTo(x,y,x+w,y,rad); ctx.closePath(); }
  // Hand-drawn built-in icons for canvas export — draws in a local 24x24 unit space, ctx already translated/rotated/scaled to the marker.
  const canvasIcons = {
    camera(ctx){ ctx.beginPath(); rr(ctx,3,7,13,10,2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(16,10); ctx.lineTo(21,7); ctx.lineTo(21,17); ctx.lineTo(16,14); ctx.closePath(); ctx.stroke(); },
    dome(ctx){ ctx.beginPath(); ctx.arc(12,15,8,Math.PI,2*Math.PI); ctx.stroke(); ctx.beginPath(); rr(ctx,4,15,16,4,1); ctx.stroke(); ctx.beginPath(); ctx.arc(12,12.5,2,0,2*Math.PI); ctx.fill(); },
    turret(ctx){ ctx.beginPath(); rr(ctx,7,9,10,8,2); ctx.stroke(); ctx.beginPath(); ctx.arc(12,13,2,0,2*Math.PI); ctx.fill(); ctx.beginPath(); ctx.moveTo(9,9); ctx.lineTo(12,5); ctx.lineTo(15,9); ctx.stroke(); },
    intercom(ctx){ ctx.beginPath(); rr(ctx,7,3,10,18,2); ctx.stroke(); ctx.beginPath(); ctx.arc(12,8,2,0,2*Math.PI); ctx.stroke(); ctx.beginPath(); ctx.moveTo(9,13); ctx.lineTo(15,13); ctx.stroke(); ctx.beginPath(); ctx.moveTo(9,16); ctx.lineTo(15,16); ctx.stroke(); },
    cam180(ctx){ ctx.beginPath(); ctx.arc(12,15,9,Math.PI,2*Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(12,15,2,0,2*Math.PI); ctx.fill(); },
    cam360(ctx){ ctx.beginPath(); ctx.arc(12,12,8,0,2*Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(12,12,2,0,2*Math.PI); ctx.fill(); },
    ap(ctx){ ctx.beginPath(); ctx.arc(12,17,1.5,0,2*Math.PI); ctx.fill(); ctx.beginPath(); ctx.arc(12,13,7,Math.PI,2*Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(12,9,12,Math.PI,2*Math.PI); ctx.stroke(); },
    idf(ctx){ ctx.beginPath(); rr(ctx,4,3,16,18,1); ctx.stroke(); [8,13,18].forEach(y=>{ ctx.beginPath(); ctx.moveTo(4,y); ctx.lineTo(20,y); ctx.stroke(); }); },
    panel(ctx){ ctx.beginPath(); rr(ctx,5,3,14,18,2); ctx.stroke(); [[9,9],[15,9],[9,14],[15,14]].forEach(([x,y])=>{ ctx.beginPath(); ctx.arc(x,y,1,0,2*Math.PI); ctx.fill(); }); },
    eyewash(ctx){ ctx.beginPath(); ctx.arc(9,12,2.5,0,2*Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(15,12,2.5,0,2*Math.PI); ctx.stroke(); ctx.beginPath(); ctx.moveTo(12,16); ctx.lineTo(12,20); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6,3); ctx.lineTo(9,7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(18,3); ctx.lineTo(15,7); ctx.stroke(); },
    firstaid(ctx){ ctx.beginPath(); rr(ctx,3,8,18,12,2); ctx.stroke(); ctx.beginPath(); rr(ctx,8,4,8,4,2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(12,11); ctx.lineTo(12,17); ctx.stroke(); ctx.beginPath(); ctx.moveTo(9,14); ctx.lineTo(15,14); ctx.stroke(); },
    defib(ctx){ ctx.beginPath(); rr(ctx,4,4,16,16,2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6,12); ctx.lineTo(9,12); ctx.lineTo(11,7); ctx.lineTo(14,17); ctx.lineTo(16,12); ctx.lineTo(19,12); ctx.stroke(); }
  };
  function findMatchingIconRule(m){
    let best=null,bestScore=-1;
    iconRules.forEach(r=>{
      if(r.type && r.type!==m.type) return;
      if(!r.modelContains || !fieldMatches(m.model, r.modelContains)) return;
      if(1>bestScore){ bestScore=1; best=r; }
    });
    return best;
  }
  async function renderMapToCanvas(){
    const canvas = document.createElement('canvas');
    canvas.width = bgWidth; canvas.height = bgHeight;
    const ctx = canvas.getContext('2d');
    const bg = await loadImg(bgDataUrl);
    ctx.drawImage(bg, 0, 0, bgWidth, bgHeight);
    drawShapesOnCtx(ctx);
    const groupFilter = document.getElementById('groupFilter').value;
    if(showTopology){
      const seen = new Set();
      ctx.strokeStyle = '#ffb400'; ctx.lineWidth = Math.max(2, bgWidth/700);
      markers.forEach(m=>{
        if(!layerVisible[m.type] || !m.switch || !m.switch.trim()) return;
        const host = findSwitchHost(m.switch, m.id);
        if(!host || !layerVisible[host.type]) return;
        const key = [m.id, host.id].sort().join('|');
        if(seen.has(key)) return;
        seen.add(key);
        const bend = topologyBends[key];
        ctx.beginPath(); ctx.moveTo(m.x, m.y);
        if(bend) ctx.lineTo(bend.x, bend.y);
        ctx.lineTo(host.x, host.y);
        ctx.stroke();
      });
    }
    const imgCache = {};
    for(const m of markers){
      if(!layerVisible[m.type]) continue;
      if(groupFilter && m.group!==groupFilter) continue;
      const t = deviceTypes[m.type] || {color:'#888', icon:'panel'};
      const colors = getMarkerColors(m);
      const r = Math.max(5, (m.sizeOverride||markerSize)/2);
      if(isBulletCamera(m, t)){
        const px = m.sizeOverride||markerSize;
        ctx.save();
        ctx.translate(m.x, m.y); ctx.rotate((m.rotation||0)*Math.PI/180);
        ctx.beginPath();
        visionFieldPoints(px).forEach((p,i)=>{ if(i) ctx.lineTo(p[0],p[1]); else ctx.moveTo(p[0],p[1]); });
        ctx.closePath();
        ctx.globalAlpha = 0.2; ctx.fillStyle = colors.interior; ctx.fill();
        ctx.globalAlpha = 0.5; ctx.strokeStyle = colors.interior; ctx.lineWidth = Math.max(1, 1.5*px/VISION_REF_SIZE); ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, Math.PI*2);
      ctx.fillStyle = colors.interior; ctx.fill();
      ctx.lineWidth = Math.max(1.5, r*0.28); ctx.strokeStyle = colors.outline; ctx.stroke();

      const variant = findMatchingIconRule(m);
      const customSrc = variant ? variant.iconDataUrl : t.customIcon;
      ctx.save();
      ctx.beginPath(); ctx.arc(m.x, m.y, r-r*0.22, 0, Math.PI*2); ctx.clip();
      ctx.translate(m.x, m.y); ctx.rotate((m.rotation||0)*Math.PI/180);
      if(customSrc){
        try{
          if(!imgCache[customSrc]) imgCache[customSrc] = await loadImg(customSrc);
          const s = (r-r*0.22)*1.8;
          ctx.drawImage(imgCache[customSrc], -s/2, -s/2, s, s);
        }catch(err){ /* custom image failed — leave the colored circle */ }
      } else {
        const drawFn = canvasIcons[t.icon] || canvasIcons.panel;
        const s = (r-r*0.22)*2 / 24; // 24 = icon's local unit space
        ctx.scale(s, s); ctx.translate(-12, -12);
        ctx.strokeStyle = '#000'; ctx.fillStyle = '#000'; ctx.lineWidth = 2; ctx.lineJoin='round'; ctx.lineCap='round';
        drawFn(ctx);
      }
      ctx.restore();

      const text = labelText(m);
      if(text){
        const lines = text.split('\n');
        const fontSize = Math.max(6, labelFontSize);
        ctx.font = fontSize+'px monospace';
        const lh = fontSize*1.3;
        const widths = lines.map(l=>ctx.measureText(l).width);
        const maxW = Math.max(...widths, 0);
        const pad = fontSize*0.4;
        let boxX, boxY;
        if(m.pos==='left'){ boxX = m.x-r-8-maxW; boxY = m.y-(lines.length*lh)/2; }
        else if(m.pos==='top'){ boxX = m.x-maxW/2; boxY = m.y-r-8-(lines.length*lh); }
        else if(m.pos==='bottom'){ boxX = m.x-maxW/2; boxY = m.y+r+8; }
        else { boxX = m.x+r+8; boxY = m.y-(lines.length*lh)/2; }
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(boxX-pad, boxY-pad, maxW+pad*2, lines.length*lh+pad*2);
        ctx.fillStyle = '#000';
        lines.forEach((l,i)=>{ ctx.fillText(l, boxX, boxY+(i+1)*lh-lh*0.25); });
      }
    }
    if(showMapKey && mapKeyEntries.length){
      const rowH = Math.max(24, labelFontSize*2.4);
      const boxW = 300;
      const boxH = rowH*(mapKeyEntries.length+1) + 6;
      const kx = mapKeyPos ? mapKeyPos.x : (bgWidth - boxW - 30);
      const ky = mapKeyPos ? mapKeyPos.y : (bgHeight - boxH - 30);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
      ctx.fillRect(kx,ky,boxW,boxH); ctx.strokeRect(kx,ky,boxW,boxH);
      ctx.fillStyle = '#000'; ctx.font = 'bold '+Math.max(14,labelFontSize+4)+'px monospace'; ctx.textAlign = 'center';
      ctx.fillText('MAP KEY', kx+boxW/2, ky+rowH*0.65);
      ctx.beginPath(); ctx.moveTo(kx,ky+rowH); ctx.lineTo(kx+boxW,ky+rowH); ctx.strokeStyle='#000'; ctx.lineWidth=2; ctx.stroke();
      ctx.textAlign = 'left'; ctx.font = Math.max(12,labelFontSize)+'px monospace';
      for(let i=0; i<mapKeyEntries.length; i++){
        const entry = mapKeyEntries[i];
        const ry = ky+rowH*(i+1);
        const cx = kx+22, cy = ry+rowH/2, rad = 10;
        ctx.beginPath(); ctx.arc(cx,cy,rad,0,Math.PI*2); ctx.fillStyle = entry.interior; ctx.fill(); ctx.strokeStyle = entry.outline; ctx.lineWidth = 3; ctx.stroke();
        ctx.save();
        ctx.beginPath(); ctx.arc(cx,cy,rad-2,0,Math.PI*2); ctx.clip();
        if(entry.iconSrc){
          try{
            if(!imgCache[entry.iconSrc]) imgCache[entry.iconSrc] = await loadImg(entry.iconSrc);
            const s = (rad-2)*1.8;
            ctx.drawImage(imgCache[entry.iconSrc], cx-s/2, cy-s/2, s, s);
          }catch(err){ /* leave the plain color circle */ }
        } else if(entry.builtinIcon){
          const drawFn = canvasIcons[entry.builtinIcon] || canvasIcons.panel;
          ctx.translate(cx,cy);
          const s = (rad-2)*2/24;
          ctx.scale(s,s); ctx.translate(-12,-12);
          ctx.strokeStyle='#000'; ctx.fillStyle='#000'; ctx.lineWidth=2; ctx.lineJoin='round'; ctx.lineCap='round';
          drawFn(ctx);
        }
        ctx.restore();
        ctx.fillStyle = '#000'; ctx.textAlign='left'; ctx.font = Math.max(12,labelFontSize)+'px monospace';
        ctx.fillText(entry.label, kx+42, cy+5);
        if(i<mapKeyEntries.length-1){ ctx.strokeStyle='#ccc'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(kx,ry+rowH); ctx.lineTo(kx+boxW,ry+rowH); ctx.stroke(); }
      }
    }
    if(revisedDate || updatedDate){
      const fmt = d => d ? new Date(d).toLocaleDateString() : '—';
      const stamp = `Revised: ${fmt(revisedDate)}   Updated: ${fmt(updatedDate)}`;
      ctx.font = Math.max(12,labelFontSize)+'px monospace';
      ctx.textAlign = 'left';
      const tw = ctx.measureText(stamp).width;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(20, bgHeight-40, tw+16, 28);
      ctx.fillStyle = '#000';
      ctx.fillText(stamp, 28, bgHeight-20);
    }
    return canvas;
  }
  async function exportImage(format){
    if(!bgWidth){ alert('Upload a background image or PDF first.'); return; }
    document.getElementById('layoutMsg').textContent = 'Rendering export...';
    const canvas = await renderMapToCanvas();
    const mime = format==='jpeg' ? 'image/jpeg' : 'image/png';
    canvas.toBlob(blob=>{
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'network_map.' + (format==='jpeg'?'jpg':'png');
      a.click();
      document.getElementById('layoutMsg').textContent = 'Exported ' + a.download + '.';
    }, mime, format==='jpeg' ? 0.95 : undefined);
  }
  document.getElementById('exportBtn').onclick = ()=> exportImage(document.getElementById('exportFormatSel').value);

  // ---------- theme toggle ----------
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  // Three themes, cycled by the button: dark -> light -> camera ("Camera Plan" look) -> dark.
  const THEMES = ['dark','light','camera'];
  const THEME_LABEL = {dark:'🌙', light:'☀️', camera:'CAM'};
  // Shadow DOM can't register @font-face, so the Camera theme's font is loaded into the host page once, non-blocking.
  function ensureCameraFont(){
    const d = window.document;
    if(d.getElementById('nmt-jbmono-font')) return;
    const l = d.createElement('link');
    l.id = 'nmt-jbmono-font'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700&display=swap';
    l.media = 'print'; l.onload = ()=>{ l.media = 'all'; };
    d.head.appendChild(l);
  }
  function applyTheme(theme){
    if(!THEMES.includes(theme)) theme = 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    themeToggleBtn.textContent = THEME_LABEL[theme];
    themeToggleBtn.title = 'Theme: ' + theme + ' (click for ' + THEMES[(THEMES.indexOf(theme)+1) % THEMES.length] + ')';
    if(theme==='camera') ensureCameraFont();
    try{ localStorage.setItem('netmap_theme', theme); }catch(e){ /* storage unavailable — theme still applies for this session */ }
  }
  themeToggleBtn.onclick = ()=>{
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(THEMES[(THEMES.indexOf(cur)+1) % THEMES.length]);
  };
  (function(){
    let saved = 'dark';
    try{ saved = localStorage.getItem('netmap_theme') || 'dark'; }catch(e){}
    applyTheme(saved);
  })();

  // ---------- shape tools (Layout tool buttons bar) ----------
  // Shapes are a second object layer next to markers: kept in `shapes`, drawn in #shapeSvg (between the
  // topology lines and the markers), and carried through the same undo snapshots, Save/Load + JSON,
  // PNG/JPEG export, Ctrl+C/X/V and Delete handling the markers already use.
  const SHAPE_K = 0.5523; // cubic-bezier circle constant
  const SHAPE_FILL_OPACITY = 1;   // was 0.35, which washed red out to pink over the (white) floor plan; untick Fill to see the plan through
  function polyCmds(pts, normalize){
    let p = pts;
    if(normalize){
      const xs = pts.map(a=>a[0]), ys = pts.map(a=>a[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      p = pts.map(([x,y])=>[(x-x0)/((x1-x0)||1), (y-y0)/((y1-y0)||1)]);
    }
    return p.map((q,i)=>[i?'L':'M', q[0], q[1]]).concat([['Z']]);
  }
  function regularPts(n, startDeg){
    return Array.from({length:n}, (_,i)=>{ const a=(startDeg+360/n*i)*Math.PI/180; return [Math.cos(a), Math.sin(a)]; });
  }
  function starPts(n, inner){
    const out = [];
    for(let i=0; i<n*2; i++){ const r = i%2 ? inner : 1; const a = (-90+180/n*i)*Math.PI/180; out.push([r*Math.cos(a), r*Math.sin(a)]); }
    return out;
  }
  // Compact absolute-path string (M L Q C Z) in a `div`-sized coordinate space -> unit (0..1) command list.
  function svgUnit(str, div){
    const cmds = [];
    str.replace(/([MLQCZ])([^MLQCZ]*)/g, (m,op,rest)=>{ cmds.push([op, ...(rest.match(/-?\d*\.?\d+/g)||[]).map(v=>parseFloat(v)/div)]); return ''; });
    return cmds;
  }
  const SHAPE_UNIT = {
    rect:      [['M',0,0],['L',1,0],['L',1,1],['L',0,1],['Z']],
    text:      [['M',0,0],['L',1,0],['L',1,1],['L',0,1],['Z']],   // a text box is a rectangle carrying text
    oval:      [['M',1,.5],['C',1,.5+.5*SHAPE_K,.5+.5*SHAPE_K,1,.5,1],['C',.5-.5*SHAPE_K,1,0,.5+.5*SHAPE_K,0,.5],['C',0,.5-.5*SHAPE_K,.5-.5*SHAPE_K,0,.5,0],['C',.5+.5*SHAPE_K,0,1,.5-.5*SHAPE_K,1,.5],['Z']],
    triangle:  polyCmds([[.5,0],[1,1],[0,1]]),
    rtriangle: polyCmds([[0,0],[1,1],[0,1]]),
    diamond:   polyCmds([[.5,0],[1,.5],[.5,1],[0,.5]]),
    pentagon:  polyCmds(regularPts(5,-90), true),
    hexagon:   polyCmds(regularPts(6,0), true),
    arrowR:    polyCmds([[0,.3],[.55,.3],[.55,0],[1,.5],[.55,1],[.55,.7],[0,.7]]),
    arrowL:    polyCmds([[1,.3],[.45,.3],[.45,0],[0,.5],[.45,1],[.45,.7],[1,.7]]),
    arrowU:    polyCmds([[.3,1],[.3,.45],[0,.45],[.5,0],[1,.45],[.7,.45],[.7,1]]),
    arrowD:    polyCmds([[.3,0],[.3,.55],[0,.55],[.5,1],[1,.55],[.7,.55],[.7,0]]),
    star4:     polyCmds(starPts(4,.38), true),
    star5:     polyCmds(starPts(5,.4), true),
    star6:     polyCmds(starPts(6,.55), true),
    callout:   [['M',.1,0],['L',.9,0],['Q',1,0,1,.1],['L',1,.68],['Q',1,.8,.9,.8],['L',.42,.8],['L',.2,1],['L',.26,.8],['L',.1,.8],['Q',0,.8,0,.68],['L',0,.1],['Q',0,0,.1,0],['Z']],
    heart:     [['M',.5,1],['C',.2,.78,0,.55,0,.3],['C',0,.12,.14,0,.28,0],['C',.4,0,.47,.07,.5,.2],['C',.53,.07,.6,0,.72,0],['C',.86,0,1,.12,1,.3],['C',1,.55,.8,.78,.5,1],['Z']],
    lightning: polyCmds([[.62,0],[.12,.56],[.44,.56],[.3,1],[.88,.4],[.55,.4],[.8,0]]),
    // Salute: flat hand (fingers together, thumb tucked) raised to the brow, with a sleeve cuff on the forearm.
    salute:    svgUnit('M24.8 17.2L54.3 35.7Q60.2 39.4 61.7 45.8L85.3 60.5L86.2 59.0L100.0 67.6L87.1 88.3L73.3 79.7L74.2 78.2L50.6 63.5Q45.6 67.1 41.7 64.7Q35.8 71.9 28.5 66.0Q22.3 60.8 28.5 55.1L8.9 42.8Q0.0 37.3 8.0 24.5Q16.0 11.7 24.8 17.2ZM13.9 19.3L44.4 38.4M9.0 25.1L40.4 44.8M6.0 32.1L32.5 48.7', 100),
    // Finger heart: crossed thumb + index forming a small heart above a curled fist (scalloped fingers), wrist below.
    handHeart: svgUnit('M50 20 C51 15 55 10 61 10 C70 10 77 16 77 26 C77 33 72 39 66 43 L70 44 C82 44 88 48 88 54 C88 59 85 61 82 62 C88 62 92 66 92 72 C92 77 88 80 83 80 C88 81 90 84 89 88 C88 93 84 94 80 94 L70 94 L68 100 L36 100 L34 94 C22 92 14 84 14 72 C14 60 18 50 28 46 L34 43 C28 39 23 33 23 26 C23 16 30 10 39 10 C45 10 49 15 50 20 Z M50 36 C58 32 66 27 66 22 C66 17 62 14 58 14 C54 14 51 16 50 19 C49 16 46 14 42 14 C38 14 34 17 34 22 C34 27 42 32 50 36 Z', 100)
  };
  const SHAPE_TOOLS = [
    ['line','Line'],['curve','Curve'],['oval','Oval'],['rect','Rectangular'],['polygon','Polygon'],['triangle','Triangle'],
    ['rtriangle','Right Triangle'],['diamond','Diamond'],['pentagon','Pentagon'],['hexagon','Hexagon'],['arrowR','Right Arrow'],
    ['arrowL','Left Arrow'],['arrowU','Up Arrow'],['arrowD','Down Arrow'],['star4','4-Point Star'],['star5','5-Point Star'],
    ['star6','6-Point Star'],['callout','Callout'],['heart','Heart'],['lightning','Lightning'],['salute','Salute'],['handHeart','Hand Finger Heart'],['text','Insert Text']
  ];
  const SHAPE_ICON_PATH = {
    line: 'M.05 .95L.95 .05', curve: 'M.05 .85C.3 -.1 .6 1.1 .95 .15',
    polygon: 'M.08 .75L.25 .1L.7 .25L.95 .7L.45 .95Z', text: 'M.12 .16L.88 .16M.5 .16L.5 .9M.34 .9L.66 .9'
  };
  function unitToD(cmds, x, y, w, h){
    return cmds.map(c=>{
      if(c[0]==='Z') return 'Z';
      const n = [];
      for(let i=1; i<c.length; i+=2) n.push(+(x+c[i]*w).toFixed(2), +(y+c[i+1]*h).toFixed(2));
      return c[0] + n.join(' ');
    }).join('');
  }
  function shapeIconSvg(key, solid){
    const d = SHAPE_ICON_PATH[key] || unitToD(SHAPE_UNIT[key], 0, 0, 1, 1);
    return `<svg${solid ? ' class="solid"' : ''} viewBox="-.1 -.1 1.2 1.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path vector-effect="non-scaling-stroke" d="${d}"/></svg>`;
  }
  function curveD(pts){
    if(pts.length < 2) return '';
    let d = `M${pts[0].x} ${pts[0].y}`;
    if(pts.length === 2) return d + `L${pts[1].x} ${pts[1].y}`;
    for(let i=1; i<pts.length-1; i++){
      const a = pts[i], b = pts[i+1];
      d += `Q${a.x} ${a.y} ${(a.x+b.x)/2} ${(a.y+b.y)/2}`;
    }
    const l = pts[pts.length-1];
    return d + `L${l.x} ${l.y}`;
  }
  function shapeD(s){
    if(s.kind==='line') return `M${s.pts[0].x} ${s.pts[0].y}L${s.pts[1].x} ${s.pts[1].y}`;
    if(s.kind==='curve') return curveD(s.pts);
    if(s.kind==='polygon') return s.pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join('') + 'Z';
    const u = SHAPE_UNIT[s.kind];
    return u ? unitToD(u, s.x, s.y, s.w, s.h) : '';
  }
  const shapeFillable = s => s.kind!=='line' && s.kind!=='curve';
  function shapeBBox(s){
    if(s.pts){
      const xs = s.pts.map(p=>p.x), ys = s.pts.map(p=>p.y);
      const x = Math.min(...xs), y = Math.min(...ys);
      return {x, y, w:Math.max(...xs)-x, h:Math.max(...ys)-y};
    }
    return {x:s.x, y:s.y, w:s.w, h:s.h};
  }
  const cloneGeom = s => JSON.parse(JSON.stringify({x:s.x, y:s.y, w:s.w, h:s.h, pts:s.pts}));
  function nextShapeId(){
    let n = 0;
    shapes.forEach(s=>{ const m = /^shape-(\d+)$/.exec(s.id); if(m) n = Math.max(n, +m[1]); });
    return 'shape-' + (n+1);
  }
  const TEXT_FONT = '"Segoe UI", -apple-system, Helvetica, Arial, sans-serif';
  const textCtx = document.createElement('canvas').getContext('2d');
  function currentFontSize(){ return shapeStyle.font || Math.max(14, Math.round((bgWidth||1200)/90)); }
  // Word-wrap a text shape to its box width. Shared by the SVG render and the PNG export so they match.
  function textLayout(s){
    const fs = s.fs || 16, pad = fs*0.3, lh = fs*1.25, maxW = Math.max(s.w - pad*2, fs);
    textCtx.font = `${fs}px ${TEXT_FONT}`;
    const fits = str => textCtx.measureText(str).width <= maxW;
    const lines = [];
    String(s.text||'').split('\n').forEach(par=>{
      if(par === ''){ lines.push(''); return; }
      let cur = '';
      par.split(' ').forEach(word=>{
        const test = cur ? cur+' '+word : word;
        if(fits(test)){ cur = test; return; }
        if(cur) lines.push(cur);
        cur = word;
        while(!fits(cur) && cur.length>1){ let i = cur.length-1; while(i>1 && !fits(cur.slice(0,i))) i--; lines.push(cur.slice(0,i)); cur = cur.slice(i); }
      });
      lines.push(cur);
    });
    return {lines, fs, pad, lh, base:fs*1.02, height:pad*2 + lines.length*lh};
  }
  function autoShapeWidth(){ return Math.max(2, Math.round((bgWidth||1200)/600)); }
  function currentShapeWidth(){ return shapeStyle.sw || autoShapeWidth(); }
  function stagePt(e){ const r = stage.getBoundingClientRect(); return {x:(e.clientX-r.left)/scale, y:(e.clientY-r.top)/scale}; }

  function makeShape(kind, x0, y0, x1, y1, shift){
    const s = {id:nextShapeId(), kind, stroke:shapeStyle.stroke, sw:currentShapeWidth(), fill:(shapeStyle.fillOn && shapeFillable({kind})) ? shapeStyle.fill : ''};
    if(shapeToolSolid && shapeFillable({kind}) && kind!=='text'){ s.solid = true; s.fill = shapeStyle.fill; s.stroke = shapeStyle.fill; }
    let dx = x1-x0, dy = y1-y0;
    if(kind==='line'){
      if(shift){ // snap to the nearest 45 degrees
        const len = Math.hypot(dx,dy), ang = Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4);
        dx = len*Math.cos(ang); dy = len*Math.sin(ang);
      }
      s.pts = [{x:x0,y:y0},{x:x0+dx,y:y0+dy}];
      return s;
    }
    if(shift){ const m = Math.max(Math.abs(dx),Math.abs(dy)); dx = (dx<0?-1:1)*m; dy = (dy<0?-1:1)*m; }
    s.x = Math.min(x0,x0+dx); s.y = Math.min(y0,y0+dy); s.w = Math.max(Math.abs(dx),2); s.h = Math.max(Math.abs(dy),2);
    if(kind==='text'){
      s.fs = currentFontSize(); s.text = ''; s.sw = 0;
      s.w = Math.max(s.w, s.fs*4); s.h = Math.max(s.h, s.fs*1.25 + s.fs*0.6);
    }
    return s;
  }

  const shapeSvg = document.getElementById('shapeSvg');
  const SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs){ const el = document.createElementNS(SVGNS, tag); Object.entries(attrs||{}).forEach(([k,v])=>el.setAttribute(k,v)); return el; }
  // Shapes rotate about the centre of their (unrotated) bounding box; geometry stays stored unrotated.
  function shapeCenter(s){ const b = shapeBBox(s); return {x:b.x+b.w/2, y:b.y+b.h/2}; }
  function rotPt(p, c, deg){
    const t = deg*Math.PI/180, cs = Math.cos(t), sn = Math.sin(t), dx = p.x-c.x, dy = p.y-c.y;
    return {x:c.x+dx*cs-dy*sn, y:c.y+dx*sn+dy*cs};
  }
  function shiftGeom(s, t){ if(s.pts) s.pts.forEach(p=>{ p.x += t.x; p.y += t.y; }); else { s.x += t.x; s.y += t.y; } }
  function resizeCursor(name, rot){
    const base = {e:0, se:45, s:90, sw:135, w:180, nw:225, n:270, ne:315}[name];
    const a = (((base + (rot||0)) % 180) + 180) % 180;
    return ['ew-resize','nwse-resize','ns-resize','nesw-resize'][Math.round(a/45) % 4];
  }
  function drawShapeEl(s, opts){
    opts = opts || {};
    const d = shapeD(s);
    const g = svgEl('g', {'data-id':s.id});
    if(s.rot){ const c = shapeCenter(s); g.setAttribute('transform', `rotate(${s.rot} ${c.x} ${c.y})`); }
    if(s.kind==='text'){
      if(s.fill) g.appendChild(svgEl('path', {d, fill:s.fill, 'fill-opacity':SHAPE_FILL_OPACITY, stroke:'none', 'pointer-events':'none'}));
      if(opts.noHit) g.appendChild(svgEl('path', {d, fill:'none', stroke:'#4fd1c5', 'stroke-width':1.5, 'stroke-dasharray':'5 3', 'vector-effect':'non-scaling-stroke', 'pointer-events':'none'}));
      if(textEditId !== s.id){
        const L = textLayout(s);
        L.lines.forEach((line,i)=>{
          const t = svgEl('text', {x:s.x+L.pad, y:s.y+L.pad+i*L.lh+L.base, fill:s.stroke, 'font-size':L.fs, 'font-family':TEXT_FONT, 'pointer-events':'none'});
          t.style.whiteSpace = 'pre'; t.textContent = line; g.appendChild(t);
        });
      }
      if(!opts.noHit){
        const hit = svgEl('path', {d, fill:'none', stroke:'none', 'pointer-events':'all'});
        hit.style.cursor = 'move';
        hit.addEventListener('mousedown', ev=>onShapeMouseDown(ev, s));
        g.appendChild(hit);
      }
      return g;
    }
    const filled = shapeFillable(s) && s.fill;
    g.appendChild(svgEl('path', {d, fill:filled ? s.fill : 'none', 'fill-opacity':SHAPE_FILL_OPACITY, stroke:s.stroke, 'stroke-width':s.sw,
      'stroke-linejoin':'round', 'stroke-linecap':'round', 'stroke-dasharray':opts.dashed ? `${s.sw*3} ${s.sw*2}` : 'none', 'pointer-events':'none'}));
    if(!opts.noHit){
      const hit = svgEl('path', {d, fill:'none', stroke:'transparent', 'stroke-width':Math.max(s.sw, 12/scale), 'stroke-linejoin':'round', 'stroke-linecap':'round',
        'pointer-events':filled ? 'all' : 'stroke'});
      hit.style.cursor = 'move';
      hit.addEventListener('mousedown', ev=>onShapeMouseDown(ev, s));
      g.appendChild(hit);
    }
    return g;
  }
  const HANDLE_CURSOR = {nw:'nwse-resize', se:'nwse-resize', ne:'nesw-resize', sw:'nesw-resize', n:'ns-resize', s:'ns-resize', e:'ew-resize', w:'ew-resize', p0:'crosshair', p1:'crosshair'};
  function renderShapes(){
    shapeSvg.setAttribute('width', bgWidth||1); shapeSvg.setAttribute('height', bgHeight||1);
    shapeSvg.innerHTML = '';
    shapes.forEach(s=>shapeSvg.appendChild(drawShapeEl(s)));
    if(shapeDraft) shapeSvg.appendChild(drawShapeEl(shapeDraft, {noHit:true}));
    if(polyDraft){
      const pts = polyDraft.cursor ? [...polyDraft.pts, polyDraft.cursor] : polyDraft.pts;
      if(pts.length>=2) shapeSvg.appendChild(drawShapeEl({id:'draft', kind:'polygon', pts, stroke:shapeStyle.stroke, sw:currentShapeWidth(), fill:''}, {noHit:true, dashed:true}));
      const r = 5/scale;
      polyDraft.pts.forEach((p,i)=> shapeSvg.appendChild(svgEl('circle', {cx:p.x, cy:p.y, r:i===0?r*1.4:r, fill:i===0?'#4fd1c5':'#fff', stroke:'#0d9488', 'stroke-width':1.5/scale, 'pointer-events':'none'})));
    }
    // selection outline (follows the shape's rotation) + axis-aligned resize handles at the rotated positions
    const sel = shapes.filter(s=>selectedShapeIds.has(s.id));
    sel.forEach(s=>{
      const b = shapeBBox(s), pad = s.sw/2 + 2/scale, c = shapeCenter(s), rot = s.rot||0;
      const corners = [[b.x-pad,b.y-pad],[b.x+b.w+pad,b.y-pad],[b.x+b.w+pad,b.y+b.h+pad],[b.x-pad,b.y+b.h+pad]].map(([x,y])=>rotPt({x,y}, c, rot));
      shapeSvg.appendChild(svgEl('polygon', {points:corners.map(q=>q.x+','+q.y).join(' '), fill:'none', stroke:'#4fd1c5', 'stroke-width':1.5, 'stroke-dasharray':'5 3', 'vector-effect':'non-scaling-stroke', 'pointer-events':'none'}));
    });
    if(sel.length===1){
      const s = sel[0], b = shapeBBox(s), hs = 9/scale, c = shapeCenter(s), rot = s.rot||0;
      const hp = s.kind==='line'
        ? {p0:[s.pts[0].x, s.pts[0].y], p1:[s.pts[1].x, s.pts[1].y]}
        : {nw:[b.x,b.y], n:[b.x+b.w/2,b.y], ne:[b.x+b.w,b.y], e:[b.x+b.w,b.y+b.h/2], se:[b.x+b.w,b.y+b.h], s:[b.x+b.w/2,b.y+b.h], sw:[b.x,b.y+b.h], w:[b.x,b.y+b.h/2]};
      Object.entries(hp).forEach(([name,[lx,ly]])=>{
        const w = rotPt({x:lx,y:ly}, c, rot);
        const h = svgEl('rect', {x:w.x-hs/2, y:w.y-hs/2, width:hs, height:hs, fill:'#fff', stroke:'#0d9488', 'stroke-width':1.5, 'vector-effect':'non-scaling-stroke', 'pointer-events':'all'});
        h.style.cursor = (name==='p0'||name==='p1') ? 'crosshair' : resizeCursor(name, rot);
        h.addEventListener('mousedown', ev=>{
          if(ev.button!==0) return;
          ev.stopPropagation(); ev.preventDefault();
          shapeResize = {id:s.id, h:name, ob:shapeBBox(s), orig:cloneGeom(s), pushed:false};
        });
        shapeSvg.appendChild(h);
      });
      // rotate handle: a knob on a stalk above the top edge, turning with the shape
      const top = rotPt({x:c.x, y:b.y - (s.sw/2 + 2/scale)}, c, rot), knob = rotPt({x:c.x, y:b.y - (s.sw/2 + 2/scale) - 26/scale}, c, rot);
      shapeSvg.appendChild(svgEl('line', {x1:top.x, y1:top.y, x2:knob.x, y2:knob.y, stroke:'#4fd1c5', 'stroke-width':1.5, 'vector-effect':'non-scaling-stroke', 'pointer-events':'none'}));
      const rk = svgEl('circle', {cx:knob.x, cy:knob.y, r:6/scale, fill:'#4fd1c5', stroke:'#0d9488', 'stroke-width':1.5, 'vector-effect':'non-scaling-stroke', 'pointer-events':'all'});
      rk.style.cursor = 'grab';
      rk.addEventListener('mousedown', ev=>{
        if(ev.button!==0) return;
        ev.stopPropagation(); ev.preventDefault();
        const p0 = stagePt(ev);
        shapeRotate = {id:s.id, cx:c.x, cy:c.y, pushed:false, off:(s.rot||0) - Math.atan2(p0.x-c.x, -(p0.y-c.y))*180/Math.PI};  // grab offset: no jump when the drag starts
      });
      shapeSvg.appendChild(rk);
    }
    updateShapeStatus();
  }
  function updateShapeStatus(){
    const el = document.getElementById('stStatus'); if(!el) return;
    const n = selectedShapeIds.size;
    el.textContent = n ? (n===1 ? 'Shape selected: drag to move, handles to resize, Del deletes.' : n+' shapes selected: drag to move, Del deletes.') : '';
  }
  function clearShapeSelection(){
    if(!selectedShapeIds.size) return;
    selectedShapeIds.clear(); renderShapes(); syncStyleControls();
  }

  // -- selection / move --
  function onShapeMouseDown(ev, s){
    if(ev.button!==0) return;
    ev.stopPropagation(); ev.preventDefault();
    const ctrl = ev.ctrlKey || ev.metaKey;
    if(selectedMarkerIds.size){ selectedMarkerIds.clear(); renderMarkers(); renderDetail(); }
    if(ctrl && selectedShapeIds.has(s.id)){ selectedShapeIds.delete(s.id); renderShapes(); syncStyleControls(); return; }
    if(!selectedShapeIds.has(s.id)){ if(!ctrl) selectedShapeIds.clear(); selectedShapeIds.add(s.id); }
    const now = Date.now();   // manual double-click: the mousedown re-render swaps the element, so a native dblclick never fires
    if(s.kind==='text' && !ctrl && lastShapeClick.id===s.id && now-lastShapeClick.t<400){
      lastShapeClick = {id:null, t:0}; renderShapes(); syncStyleControls(); setTimeout(()=>beginTextEdit(s.id, false), 0); return;
    }
    lastShapeClick = {id:s.id, t:now};
    const ids = [...selectedShapeIds], orig = {};
    ids.forEach(id=>{ const sh = shapes.find(x=>x.id===id); if(sh) orig[id] = cloneGeom(sh); });
    shapeDrag = {ids, orig, startX:ev.clientX, startY:ev.clientY, moved:false};
    renderShapes(); syncStyleControls();
  }
  function startShapeDraw(e){
    const p = stagePt(e);
    shapeDraw = {kind:shapeTool, x0:p.x, y0:p.y, clientX:e.clientX, clientY:e.clientY, moved:false, pts:[p]};
    e.preventDefault();
  }
  function commitShape(s){
    pushHistory();
    shapes.push(s);
    selectedShapeIds = new Set([s.id]);
    if(selectedMarkerIds.size){ selectedMarkerIds.clear(); renderMarkers(); renderDetail(); }
    setShapeTool(null);          // back to select mode so the new shape's handles are usable straight away
    renderShapes(); syncStyleControls();
    if(s.kind==='text') setTimeout(()=>beginTextEdit(s.id, true), 0);
  }
  // -- in-place text editor: a textarea laid over the box inside the stage, so it zooms/rotates with the map --
  function cancelTextEdit(){
    textEditId = null; textEditNew = false;
    const ta = document.getElementById('shapeTextEditor'); if(ta) ta.remove();
  }
  function beginTextEdit(id, isNew){
    endTextEdit();
    const s = shapes.find(x=>x.id===id); if(!s || s.kind!=='text') return;
    textEditId = id; textEditNew = !!isNew;
    selectedShapeIds = new Set([id]);
    renderShapes(); syncStyleControls();
    const ta = document.createElement('textarea');
    ta.id = 'shapeTextEditor'; ta.value = s.text || ''; ta.spellcheck = false;
    Object.assign(ta.style, {left:s.x+'px', top:s.y+'px', width:s.w+'px', height:Math.max(s.h, textLayout(s).height)+'px', fontSize:s.fs+'px', lineHeight:(s.fs*1.25)+'px', padding:(s.fs*0.3)+'px', color:s.stroke, transform:s.rot ? `rotate(${s.rot}deg)` : ''});
    ta.addEventListener('mousedown', e=>e.stopPropagation());
    ta.addEventListener('input', ()=>{ ta.style.height = Math.max(s.h, textLayout({...s, text:ta.value}).height)+'px'; });
    ta.addEventListener('keydown', e=>{
      e.stopPropagation();
      if(e.key==='Escape' || (e.key==='Enter' && (e.ctrlKey || e.metaKey))){ e.preventDefault(); endTextEdit(); }
    });
    ta.addEventListener('blur', ()=>endTextEdit());
    stage.appendChild(ta); ta.focus();
    if(!isNew) ta.select();
  }
  function endTextEdit(){
    if(!textEditId) return;
    const id = textEditId, isNew = textEditNew; textEditId = null; textEditNew = false;
    const ta = document.getElementById('shapeTextEditor'), val = ta ? ta.value : '';
    if(ta) ta.remove();
    const s = shapes.find(x=>x.id===id); if(!s) return;
    if(!val.trim()){                                   // empty text box: drop it (and the history step made for a brand-new one)
      if(isNew) undoStack.pop(); else pushHistory();
      shapes = shapes.filter(x=>x.id!==id); selectedShapeIds.delete(id);
    } else {
      if(val !== (s.text||'') && !isNew) pushHistory();
      s.text = val; s.h = Math.max(s.h, textLayout(s).height);
    }
    renderShapes(); syncStyleControls();
  }
  window.addEventListener('mousemove', e=>{
    if(shapeDraw){
      const p = stagePt(e);
      if(!shapeDraw.moved && Math.hypot(e.clientX-shapeDraw.clientX, e.clientY-shapeDraw.clientY) > 4) shapeDraw.moved = true;
      if(shapeDraw.moved){
        if(shapeDraw.kind==='curve'){
          const last = shapeDraw.pts[shapeDraw.pts.length-1];
          if(Math.hypot(p.x-last.x, p.y-last.y) > 3/scale) shapeDraw.pts.push(p);
          shapeDraft = {id:'draft', kind:'curve', pts:shapeDraw.pts.map(q=>({...q})), stroke:shapeStyle.stroke, sw:currentShapeWidth(), fill:''};
        } else {
          shapeDraft = makeShape(shapeDraw.kind, shapeDraw.x0, shapeDraw.y0, p.x, p.y, e.shiftKey);
        }
        renderShapes();
      }
    }
    if(polyDraft){
      polyDraft.cursor = stagePt(e);
      if(!canvasDrag || !canvasDrag.moved) renderShapes();
    }
    if(shapeDrag){
      const dx = (e.clientX-shapeDrag.startX)/scale, dy = (e.clientY-shapeDrag.startY)/scale;
      if(!shapeDrag.moved && Math.hypot(e.clientX-shapeDrag.startX, e.clientY-shapeDrag.startY) > 3){ pushHistory(); shapeDrag.moved = true; }
      if(shapeDrag.moved){
        shapeDrag.ids.forEach(id=>{
          const sh = shapes.find(x=>x.id===id), o = shapeDrag.orig[id]; if(!sh||!o) return;
          if(o.pts) sh.pts = o.pts.map(p=>({x:p.x+dx, y:p.y+dy}));
          else { sh.x = o.x+dx; sh.y = o.y+dy; }
        });
        renderShapes();
      }
    }
    if(shapeRotate){
      const s = shapes.find(x=>x.id===shapeRotate.id);
      if(s){
        if(!shapeRotate.pushed){ pushHistory(); shapeRotate.pushed = true; }
        const p = stagePt(e);
        let deg = Math.atan2(p.x-shapeRotate.cx, -(p.y-shapeRotate.cy))*180/Math.PI + shapeRotate.off;
        if(e.shiftKey) deg = Math.round(deg/15)*15;   // Shift = snap to 15 degree steps; otherwise fully continuous
        s.rot = +((((deg%360)+360)%360).toFixed(2));
        renderShapes(); syncStyleControls();
      }
    }
    if(shapeResize){
      const s = shapes.find(x=>x.id===shapeResize.id); if(!s) return;
      if(!shapeResize.pushed){ pushHistory(); shapeResize.pushed = true; }
      const h = shapeResize.h, ob = shapeResize.ob, o = shapeResize.orig, rot = s.rot||0;
      const c0 = {x:ob.x+ob.w/2, y:ob.y+ob.h/2};
      const p = rotPt(stagePt(e), c0, -rot);     // pointer in the shape's own (unrotated) frame
      let anchor;                                 // the point that must not move on screen
      if(h==='p0' || h==='p1'){
        const idx = h==='p0' ? 0 : 1;
        let q = p;
        anchor = o.pts[1-idx];
        if(e.shiftKey){ const a = anchor, len = Math.hypot(p.x-a.x,p.y-a.y), ang = Math.round(Math.atan2(p.y-a.y,p.x-a.x)/(Math.PI/4))*(Math.PI/4); q = {x:a.x+len*Math.cos(ang), y:a.y+len*Math.sin(ang)}; }
        s.pts = o.pts.map((pt,i)=> i===idx ? {x:q.x,y:q.y} : {x:pt.x,y:pt.y});
      } else {
        let x0 = ob.x, y0 = ob.y, x1 = ob.x+ob.w, y1 = ob.y+ob.h;
        if(h.includes('w')) x0 = p.x;
        if(h.includes('e')) x1 = p.x;
        if(h.includes('n')) y0 = p.y;
        if(h.includes('s')) y1 = p.y;
        anchor = {x:h.includes('w') ? ob.x+ob.w : h.includes('e') ? ob.x : ob.x+ob.w/2, y:h.includes('n') ? ob.y+ob.h : h.includes('s') ? ob.y : ob.y+ob.h/2};
        const nb = {x:Math.min(x0,x1), y:Math.min(y0,y1), w:Math.max(Math.abs(x1-x0),2), h:Math.max(Math.abs(y1-y0),2)};
        if(o.pts) s.pts = o.pts.map(pt=>({x:nb.x+(pt.x-ob.x)/(ob.w||1)*nb.w, y:nb.y+(pt.y-ob.y)/(ob.h||1)*nb.h}));
        else { s.x = nb.x; s.y = nb.y; s.w = nb.w; s.h = nb.h; }
      }
      if(rot){   // the centre moved: shift the geometry so the opposite handle stays put on screen
        const wOld = rotPt(anchor, c0, rot), wNew = rotPt(anchor, shapeCenter(s), rot);
        shiftGeom(s, {x:wOld.x-wNew.x, y:wOld.y-wNew.y});
      }
      renderShapes();
    }
  });
  window.addEventListener('mouseup', ()=>{
    if(shapeDraw){
      const sd = shapeDraw, draft = shapeDraft; shapeDraw = null; shapeDraft = null;
      let s = null;
      if(sd.moved){
        if(sd.kind==='curve'){ if(sd.pts.length>=2) s = {id:nextShapeId(), kind:'curve', pts:sd.pts.map(q=>({...q})), stroke:shapeStyle.stroke, sw:currentShapeWidth(), fill:''}; }
        else if(draft) s = draft;
      } else if(sd.kind==='line'){
        const d = 100/scale; s = makeShape('line', sd.x0-d/2, sd.y0, sd.x0+d/2, sd.y0, false);   // plain click: default-size shape
      } else if(sd.kind==='text'){
        s = makeShape('text', sd.x0, sd.y0, sd.x0+240/scale, sd.y0, false);      // plain click: a one-line box at the click
      } else if(sd.kind!=='curve'){
        const d = 100/scale; s = makeShape(sd.kind, sd.x0-d/2, sd.y0-d/2, sd.x0+d/2, sd.y0+d/2, false);
      }
      renderShapes();
      if(s) commitShape(s);
    }
    if(shapeDrag){ shapeDrag = null; renderShapes(); }
    if(shapeResize){ shapeResize = null; renderShapes(); }
    if(shapeRotate){ shapeRotate = null; renderShapes(); }
  });
  // -- polygon tool --
  function addPolyPoint(x, y){
    const near = (a,b,px)=> Math.hypot(a.x-b.x, a.y-b.y)*scale < px;
    if(!polyDraft){ polyDraft = {pts:[{x,y}], cursor:null}; renderShapes(); return; }
    const first = polyDraft.pts[0], last = polyDraft.pts[polyDraft.pts.length-1];
    if(polyDraft.pts.length>=3 && near({x,y}, first, 10)){ finishPolygon(); return; }
    if(near({x,y}, last, 3)) return;   // second click of a double-click
    polyDraft.pts.push({x,y}); renderShapes();
  }
  function finishPolygon(){
    if(!polyDraft) return;
    const pts = polyDraft.pts; polyDraft = null;
    if(pts.length>=3){
      const ps = {id:nextShapeId(), kind:'polygon', pts:pts.map(p=>({x:p.x,y:p.y})), stroke:shapeStyle.stroke, sw:currentShapeWidth(), fill:shapeStyle.fillOn ? shapeStyle.fill : ''};
      if(shapeToolSolid){ ps.solid = true; ps.fill = shapeStyle.fill; ps.stroke = shapeStyle.fill; }
      commitShape(ps);
    } else { renderShapes(); }
  }
  function cancelPolygon(){ if(!polyDraft) return; polyDraft = null; renderShapes(); }
  canvasWrap.addEventListener('dblclick', ()=>{ if(polyDraft) finishPolygon(); });

  // -- tool selection --
  const stGrid = document.getElementById('stGrid'), stGrid2 = document.getElementById('stGrid2');
  // Shapes 1 = every tool, outline (optional fill). Shapes 2 = the closed shapes drawn solid
  // (no Line / Curve / Insert Text, which have no area to fill).
  function buildToolGrid(grid, solid){
    SHAPE_TOOLS.forEach(([key,label])=>{
      if(solid && (key==='line' || key==='curve' || key==='text')) return;
      const b = document.createElement('button');
      b.className = 'st-btn'; b.dataset.tool = key; b.dataset.solid = solid ? '1' : ''; b.title = label + (solid ? ' (solid)' : '');
      b.innerHTML = shapeIconSvg(key, solid) + `<span>${label}</span>`;
      b.onclick = ()=>{ setShapeTool((shapeTool===key && shapeToolSolid===solid) ? null : key, solid); b.blur(); };
      grid.appendChild(b);
    });
  }
  buildToolGrid(stGrid, false);
  buildToolGrid(stGrid2, true);
  function syncToolClasses(){
    const on = !!(shapeTool || activeType);
    canvasWrap.classList.toggle('placing', on);
    shapeSvg.classList.toggle('drawing', on);
  }
  function setShapeTool(key, solid){
    cancelPolygon();
    shapeTool = key || null;
    shapeToolSolid = !!(key && solid);
    if(shapeTool){
      if(activeType){ activeType = null; renderTypeButtons(); }
      ghostEl.style.display = 'none';
      if(!bgDataUrl) document.getElementById('layoutMsg').textContent = 'Upload a background image or PDF, then draw.';
    }
    root.querySelectorAll('#shapeToolbar .st-btn').forEach(b=>b.classList.toggle('active', b.dataset.tool===shapeTool && !!b.dataset.solid===shapeToolSolid));
    const ai = document.getElementById('stActiveIcon');
    ai.innerHTML = shapeTool ? shapeIconSvg(shapeTool, shapeToolSolid) : '';
    ai.classList.toggle('on', !!shapeTool);
    ai.title = shapeTool ? ((SHAPE_TOOLS.find(t=>t[0]===shapeTool)||[])[1] || '') : '';
    syncToolClasses();
  }

  // -- style controls (apply to selected shapes + remembered for the next one) --
  const stStroke = document.getElementById('stStroke'), stFill = document.getElementById('stFill'),
        stFillOn = document.getElementById('stFillOn'), stWidth = document.getElementById('stWidth'), stRot = document.getElementById('stRot'), stFont = document.getElementById('stFont');
  function syncStyleControls(){
    const first = shapes.find(s=>selectedShapeIds.has(s.id));
    if(first){
      stStroke.value = first.stroke || shapeStyle.stroke;
      stFillOn.checked = !!first.fill; if(first.fill) stFill.value = first.fill;
      stWidth.value = first.kind==='text' ? currentShapeWidth() : first.sw; stRot.value = Math.round((first.rot || 0)*10)/10;
      stFont.value = first.kind==='text' ? first.fs : currentFontSize();
    } else {
      stStroke.value = shapeStyle.stroke; stFill.value = shapeStyle.fill; stFillOn.checked = shapeStyle.fillOn; stWidth.value = currentShapeWidth(); stRot.value = 0; stFont.value = currentFontSize();
    }
  }
  let styleHistoryPushed = false;
  // Only the control that was just touched is applied to the selection (so tweaking the colour doesn't
  // overwrite every selected shape's width/font with whatever the controls happen to show).
  function applyShapeStyle(e){
    const t = e && e.target;
    // A solid shape is always filled: unticking Fill on a selection of solid shapes does nothing.
    if(t===stFillOn){ const sl = shapes.filter(x=>selectedShapeIds.has(x.id)); if(sl.length && sl.every(x=>x.solid)){ stFillOn.checked = true; return; } }
    shapeStyle.stroke = stStroke.value; shapeStyle.fill = stFill.value; shapeStyle.fillOn = stFillOn.checked;
    const w = parseInt(stWidth.value); if(w>0) shapeStyle.sw = Math.min(60, w);
    const f = parseInt(stFont.value); if(f>0) shapeStyle.font = Math.min(400, f);
    const sel = shapes.filter(x=>selectedShapeIds.has(x.id));
    if(!sel.length) return;
    if(!styleHistoryPushed){ pushHistory(); styleHistoryPushed = true; }
    sel.forEach(sh=>{
      if(t===stStroke) sh.stroke = shapeStyle.stroke;
      if(t===stWidth && sh.kind!=='text' && w>0) sh.sw = Math.min(60, w);
      if(sh.solid){ if(t===stFill){ sh.fill = shapeStyle.fill; sh.stroke = shapeStyle.fill; } }
      else if(t===stFill || t===stFillOn) sh.fill = (shapeFillable(sh) && shapeStyle.fillOn) ? shapeStyle.fill : '';
      if(t===stFont && sh.kind==='text' && f>0){ sh.fs = shapeStyle.font; sh.h = Math.max(sh.h, textLayout(sh).height); }
    });
    renderShapes();
  }
  [stStroke, stFill, stFillOn, stWidth, stFont].forEach(el=>{
    el.addEventListener('input', applyShapeStyle);
    el.addEventListener('change', ()=>{ styleHistoryPushed = false; });
  });
  function setSelectedRotation(fn){
    const sel = shapes.filter(s=>selectedShapeIds.has(s.id));
    if(!sel.length) return;
    if(!styleHistoryPushed){ pushHistory(); styleHistoryPushed = true; }
    sel.forEach(s=>{ s.rot = +((((fn(s.rot||0)%360)+360)%360).toFixed(2)); });
    renderShapes(); syncStyleControls();
  }
  stRot.addEventListener('input', ()=>{ const v = parseFloat(stRot.value); if(!isNaN(v)) setSelectedRotation(()=>v); });
  stRot.addEventListener('change', ()=>{ styleHistoryPushed = false; syncStyleControls(); });
  document.getElementById('stRotL').onclick = ()=>{ setSelectedRotation(r=>r-15); styleHistoryPushed = false; };
  document.getElementById('stRotR').onclick = ()=>{ setSelectedRotation(r=>r+15); styleHistoryPushed = false; };

  // -- copy / cut / paste / delete for shapes --
  function copyShapes(){
    const sel = shapes.filter(s=>selectedShapeIds.has(s.id));
    if(!sel.length) return false;
    shapeClipboard = JSON.parse(JSON.stringify(sel)); lastCopyWasShapes = true; return true;
  }
  function pasteShapes(){
    if(!shapeClipboard.length) return;
    pushHistory();
    const ids = [];
    shapeClipboard.forEach(orig=>{
      const c = JSON.parse(JSON.stringify(orig)); c.id = nextShapeId();
      if(c.pts) c.pts.forEach(p=>{ p.x += 25; p.y += 25; }); else { c.x += 25; c.y += 25; }
      shapes.push(c); ids.push(c.id);
    });
    shapeClipboard = JSON.parse(JSON.stringify(shapes.filter(s=>ids.includes(s.id)))); // the next paste steps further
    selectedShapeIds = new Set(ids);
    if(selectedMarkerIds.size){ selectedMarkerIds.clear(); renderMarkers(); renderDetail(); }
    renderShapes(); syncStyleControls();
  }
  function deleteSelectedShapes(){
    if(!selectedShapeIds.size) return false;
    shapes = shapes.filter(s=>!selectedShapeIds.has(s.id));
    selectedShapeIds.clear(); renderShapes(); syncStyleControls(); return true;
  }
  function drawShapesOnCtx(ctx){
    shapes.forEach(s=>{
      const p = new Path2D(shapeD(s));
      ctx.save();
      if(s.rot){ const c = shapeCenter(s); ctx.translate(c.x, c.y); ctx.rotate(s.rot*Math.PI/180); ctx.translate(-c.x, -c.y); }
      if(s.kind==='text'){
        if(s.fill){ ctx.globalAlpha = SHAPE_FILL_OPACITY; ctx.fillStyle = s.fill; ctx.fill(p); ctx.globalAlpha = 1; }
        const L = textLayout(s);
        ctx.font = `${L.fs}px ${TEXT_FONT}`; ctx.fillStyle = s.stroke; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        L.lines.forEach((line,i)=> ctx.fillText(line, s.x+L.pad, s.y+L.pad+i*L.lh+L.base));
        ctx.restore(); return;
      }
      ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.setLineDash([]);
      if(shapeFillable(s) && s.fill){ ctx.globalAlpha = SHAPE_FILL_OPACITY; ctx.fillStyle = s.fill; ctx.fill(p); ctx.globalAlpha = 1; }
      ctx.lineWidth = s.sw; ctx.strokeStyle = s.stroke; ctx.stroke(p);
      ctx.restore();
    });
  }

  // -- toolbar: collapse / expand + drag by its header --
  const stEl = document.getElementById('shapeToolbar'), stHead = document.getElementById('stHead'), stToggle = document.getElementById('stToggle');
  let stState = {left:292, top:56, collapsed:false, tab:1};
  try{ const sv = JSON.parse(sessionStorage.getItem('netmap_shape_toolbar')||'null'); if(sv && typeof sv.left==='number' && typeof sv.top==='number') stState = {left:sv.left, top:sv.top, collapsed:!!sv.collapsed, tab:sv.tab===2 ? 2 : 1}; }catch(e){}
  function saveToolbarState(){ try{ sessionStorage.setItem('netmap_shape_toolbar', JSON.stringify(stState)); }catch(e){} }
  function placeToolbar(){
    const sw = shell.clientWidth, sh = shell.clientHeight;
    if(sw>0 && sh>0){
      stEl.style.maxHeight = Math.max(120, sh - 12) + 'px';   // never taller than the workspace; the tool list scrolls if it must
      stState.top = Math.max(0, Math.min(stState.top, sh - stEl.offsetHeight));
      stState.left = Math.max(0, Math.min(stState.left, sw - stEl.offsetWidth));
    }
    stEl.style.left = stState.left + 'px'; stEl.style.top = stState.top + 'px';
  }
  function applyToolbarCollapsed(){
    stEl.classList.toggle('collapsed', stState.collapsed);
    stToggle.textContent = stState.collapsed ? '▶' : '◀';
    stToggle.title = stState.collapsed ? 'Expand shape tools' : 'Collapse shape tools';
    placeToolbar();
  }
  function applyShapeTab(){
    const two = stState.tab===2;
    stGrid.hidden = two; stGrid2.hidden = !two;
    document.getElementById('stSolidHint').hidden = !two;
    document.getElementById('stTab1').classList.toggle('active', !two);
    document.getElementById('stTab2').classList.toggle('active', two);
    document.getElementById('stTitle').textContent = two ? 'Shapes 2' : 'Shapes 1';
    placeToolbar();
  }
  [document.getElementById('stTab1'), document.getElementById('stTab2')].forEach(tb=>tb.addEventListener('click', ()=>{
    stState.tab = tb.dataset.tab==='2' ? 2 : 1; applyShapeTab(); saveToolbarState(); tb.blur();
  }));
  stToggle.addEventListener('click', ()=>{ stState.collapsed = !stState.collapsed; applyToolbarCollapsed(); saveToolbarState(); });
  let stDrag = null;
  stHead.addEventListener('pointerdown', e=>{
    if(e.button!==0 || e.target.closest('button')) return;
    try{ stHead.setPointerCapture(e.pointerId); }catch(err){ /* no active pointer: window-level fallback not needed, header still tracks moves */ }
    stDrag = {sx:e.clientX, sy:e.clientY, l:stState.left, t:stState.top};
    stEl.classList.add('dragging'); e.preventDefault(); e.stopPropagation();
  });
  stHead.addEventListener('pointermove', e=>{
    if(!stDrag) return;
    stState.left = stDrag.l + e.clientX - stDrag.sx; stState.top = stDrag.t + e.clientY - stDrag.sy;
    placeToolbar();
  });
  const endToolbarDrag = ()=>{ if(!stDrag) return; stDrag = null; stEl.classList.remove('dragging'); saveToolbarState(); };
  stHead.addEventListener('pointerup', endToolbarDrag);
  stHead.addEventListener('pointercancel', endToolbarDrag);
  stEl.addEventListener('wheel', e=>e.stopPropagation());
  window.addEventListener('resize', ()=>{ if(isViewVisible()) placeToolbar(); });
  document.getElementById('leftPanelToggle').addEventListener('click', e=>{ setPanel('left', !panelState.left); e.currentTarget.blur(); });
  document.getElementById('rightPanelToggle').addEventListener('click', e=>{ setPanel('right', !panelState.right); e.currentTarget.blur(); });
  document.getElementById('app').addEventListener('transitionend', e=>{ if(e.propertyName==='grid-template-columns') placeToolbar(); });
  applyPanels();
  applyToolbarCollapsed();
  applyShapeTab();
  setShapeTool(null);
  syncStyleControls();

  // ---------- init ----------
  renderTypeButtons();
  renderLayerToggles();
  renderLabelFieldEditor();
  renderRuleTypeOptions();
  renderStatusRules();
  renderIconRuleTypeOptions();
  renderIconRules();
  renderGroupFilter();
  renderMarkers();
  renderShapes();

  return { onShow, onHide };
}

let instance = null;
window.NetworkMapTool = {
  mount(container, services){
    if(instance) return instance;
    const hostEl = window.document.createElement('div');
    hostEl.className = 'nmt-host';
    container.appendChild(hostEl);
    const root = hostEl.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + NMT_CSS + '</style><div class="nmt-shell">' + NMT_HTML + '</div>';
    instance = init(root, hostEl, root.querySelector('.nmt-shell'), services);
    return instance;
  }
};
})();
