import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const companyHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>BiuBiu Team</title>
  <style>
    :root {
      --ink:#0f172a; --ink-2:#1e293b; --muted:#64748b; --mute2:#94a3b8;
      --line:rgba(15,23,42,.08); --line2:rgba(15,23,42,.12);
      --bg:#eef3f9; --paper:#ffffff; --navy:#0b1f3a; --cobalt:#2563eb;
      --sky:#38bdf8; --mist:#e8eef7; --sand:#eef3f9;
      --r:22px; --shadow:0 30px 80px rgba(15,23,42,.10);
    }
    *{box-sizing:border-box}
    html{scroll-behavior:smooth}
    body{
      margin:0;color:var(--ink);
      font-family:"SF Pro Display","PingFang SC","Segoe UI","Noto Sans SC",system-ui,sans-serif;
      background:var(--bg);
      overflow-x:hidden;
    }
    body::before{
      content:"";position:fixed;inset:0;pointer-events:none;z-index:0;opacity:.5;
      background:
        radial-gradient(1000px 520px at 12% -8%, rgba(37,99,235,.14), transparent 55%),
        radial-gradient(800px 480px at 92% 4%, rgba(14,165,233,.12), transparent 48%),
        radial-gradient(700px 420px at 70% 100%, rgba(15,23,42,.06), transparent 50%);
    }
    a{color:inherit;text-decoration:none}
    button{font:inherit}
    .shell{position:relative;z-index:1}
    .wrap{width:min(1180px,calc(100% - 48px));margin:0 auto}

    /* nav */
    .nav{
      position:sticky;top:0;z-index:40;
      backdrop-filter:saturate(1.2) blur(16px);
      background:rgba(243,241,236,.78);
      border-bottom:1px solid transparent;
      transition:border-color .2s, background .2s;
    }
    .nav.scrolled{border-color:var(--line);background:rgba(255,252,247,.86)}
    .nav-inner{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:16px 0}
    .brand{display:flex;align-items:center;gap:12px}
    .mark{
      width:38px;height:38px;border-radius:13px;display:grid;place-items:center;
      background:linear-gradient(145deg,#3b82f6,#1d4ed8 55%,#0b1f3a);
      box-shadow:0 12px 28px rgba(37,99,235,.3);color:#fff;
    }
    .brand b{display:block;font-size:.95rem;letter-spacing:.02em}
    .brand small{display:block;color:var(--mute2);font-size:.7rem;margin-top:1px}
    .links{display:flex;gap:22px;align-items:center;color:var(--muted);font-size:.9rem;font-weight:600}
    .links a{position:relative;padding:4px 0}
    .links a::after{content:"";position:absolute;left:0;right:100%;bottom:0;height:2px;border-radius:2px;background:var(--cobalt);transition:right .25s}
    .links a:hover{color:var(--ink)}
    .links a:hover::after{right:0}
    .nav-cta,.btn{
      border:0;border-radius:999px;cursor:pointer;font-weight:700;
      transition:transform .18s ease, box-shadow .18s ease, filter .18s;
    }
    .nav-cta{padding:10px 16px;font-size:.82rem;background:var(--ink);color:#fff}
    .nav-cta:hover{transform:translateY(-1px);background:#1e293b}
    .btn{padding:13px 20px;font-size:.92rem}
    .btn:hover{transform:translateY(-2px)}
    .btn-primary{background:linear-gradient(135deg,#2563eb,#0b1f3a);color:#fff;box-shadow:0 16px 36px rgba(37,99,235,.28)}
    .btn-primary:hover{filter:brightness(1.05)}
    .btn-ghost{background:rgba(255,255,255,.72);border:1px solid var(--line2);color:var(--ink);backdrop-filter:blur(8px)}
    .btn-ghost:hover{border-color:rgba(37,99,235,.35)}

    /* hero */
    .hero{padding:56px 0 28px;display:grid;grid-template-columns:1.05fr .95fr;gap:42px;align-items:center}
    .pill{
      display:inline-flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;
      background:rgba(255,255,255,.75);border:1px solid var(--line);font-size:.75rem;font-weight:700;color:#1d4ed8;
      box-shadow:0 8px 24px rgba(15,23,42,.04)
    }
    .pill i{width:8px;height:8px;border-radius:50%;background:#38bdf8;box-shadow:0 0 0 4px rgba(56,189,248,.15);animation:pulse 2s infinite}
    @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(56,189,248,.35)}70%{box-shadow:0 0 0 8px rgba(56,189,248,0)}}
    h1{margin:18px 0 16px;font-size:clamp(2.6rem,5.4vw,4.3rem);line-height:.98;letter-spacing:-.04em;font-weight:800}
    h1 .grad{background:linear-gradient(105deg,#2563eb 10%,#3b82f6 45%,#2563eb 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
    .lead{margin:0;max-width:36ch;color:var(--muted);font-size:1.08rem;line-height:1.75}
    .actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
    .trust{display:flex;flex-wrap:wrap;gap:18px 28px;margin-top:34px;padding-top:24px;border-top:1px solid var(--line)}
    .trust div strong{display:block;font-size:1.55rem;letter-spacing:-.03em}
    .trust div span{color:var(--mute2);font-size:.78rem}

    .stage{position:relative;min-height:460px}
    .stage-glow{position:absolute;inset:8% 4% auto;height:70%;border-radius:40%;background:radial-gradient(circle,rgba(37,99,235,.22),transparent 70%);filter:blur(30px)}
    .stage-card{
      position:relative;border-radius:32px;overflow:hidden;min-height:460px;
      background:
        linear-gradient(155deg,rgba(15,23,42,.05),transparent 30%),
        linear-gradient(160deg,#0b1f3a 0%,#12284d 45%,#0f172a 100%);
      color:#fff;box-shadow:var(--shadow);padding:28px 26px 24px;
      isolation:isolate;
    }
    .stage-card::before{
      content:"";position:absolute;inset:0;z-index:0;opacity:.45;pointer-events:none;
      background:
        radial-gradient(500px 280px at 85% 10%, rgba(56,189,248,.35), transparent 50%),
        radial-gradient(420px 260px at 10% 90%, rgba(56,189,248,.25), transparent 55%);
    }
    .stage-top{position:relative;z-index:1;display:flex;justify-content:space-between;gap:12px;align-items:center}
    .stage-top .tag{font-size:.7rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:rgba(204,251,241,.85)}
    .live{display:inline-flex;align-items:center;gap:6px;font-size:.72rem;font-weight:700;color:#bae6fd;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);padding:5px 10px;border-radius:999px}
    .live b{width:6px;height:6px;border-radius:50%;background:#7dd3fc;display:block;animation:pulse 1.8s infinite}
    .stage-title{position:relative;z-index:1;margin:26px 0 10px;font-size:1.55rem;letter-spacing:-.03em;line-height:1.2}
    .stage-desc{position:relative;z-index:1;margin:0;color:rgba(255,255,255,.72);line-height:1.65;max-width:34ch;font-size:.95rem}
    .mosaic{position:relative;z-index:1;display:grid;grid-template-columns:1.2fr .8fr;gap:12px;margin-top:26px}
    .tile{
      border-radius:18px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.08);
      backdrop-filter:blur(8px);padding:16px;min-height:112px;
    }
    .tile h4{margin:0 0 6px;font-size:.92rem}
    .tile p{margin:0;color:rgba(255,255,255,.65);font-size:.78rem;line-height:1.5}
    .bars{display:flex;align-items:flex-end;gap:6px;height:54px;margin-top:14px}
    .bars i{flex:1;border-radius:6px 6px 3px 3px;background:linear-gradient(180deg,#7dd3fc,#1d4ed8);opacity:.9}
    .bars i:nth-child(1){height:42%}.bars i:nth-child(2){height:68%}.bars i:nth-child(3){height:55%}.bars i:nth-child(4){height:88%}.bars i:nth-child(5){height:72%}
    .row{display:flex;justify-content:space-between;gap:8px;margin-top:14px;font-size:.75rem;color:rgba(255,255,255,.7)}
    .floaters{position:absolute;inset:0;pointer-events:none;z-index:2}
    .floater{
      position:absolute;display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;
      background:rgba(255,252,247,.95);color:var(--ink);font-size:.72rem;font-weight:800;
      border:1px solid var(--line);box-shadow:0 14px 30px rgba(15,23,42,.12);
      animation:floatY 4.5s ease-in-out infinite;
    }
    .floater.a{left:-12px;top:18%;transform:rotate(-6deg)}
    .floater.b{right:-8px;top:46%;animation-delay:-1.4s;transform:rotate(5deg)}
    .floater.c{left:12%;bottom:6%;animation-delay:-2.4s;transform:rotate(-2deg)}
    @keyframes floatY{0%,100%{translate:0 0}50%{translate:0 -8px}}

    /* logos */
    .logos{padding:18px 0 8px}
    .logos-track{
      display:flex;gap:28px;align-items:center;justify-content:space-between;flex-wrap:wrap;
      padding:18px 22px;border-radius:18px;background:rgba(255,252,247,.65);border:1px solid var(--line);
    }
    .logos-track span{color:var(--mute2);font-size:.78rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.75}

    /* sections */
    .section{padding:78px 0}
    .section.band{background:linear-gradient(180deg,rgba(255,252,247,.55),rgba(243,241,236,0));}
    .head{display:flex;justify-content:space-between;gap:20px;align-items:end;margin-bottom:28px;flex-wrap:wrap}
    .kicker{margin:0 0 8px;font-size:.72rem;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--cobalt)}
    .head h2{margin:0;font-size:clamp(1.7rem,3.2vw,2.45rem);letter-spacing:-.035em;line-height:1.1}
    .head p{margin:8px 0 0;color:var(--muted);max-width:40ch;line-height:1.65;font-size:.95rem}

    .bento{display:grid;grid-template-columns:1.15fr .85fr;grid-template-rows:auto auto;gap:16px}
    .card{
      background:var(--paper);border:1px solid var(--line);border-radius:28px;overflow:hidden;
      box-shadow:0 16px 40px rgba(15,23,42,.04);transition:transform .22s ease, border-color .22s;
    }
    .card:hover{transform:translateY(-3px);border-color:rgba(37,99,235,.28)}
    .card.pad{padding:26px}
    .card.tall{grid-row:span 2;min-height:420px;padding:0;display:flex;flex-direction:column}
    .card-visual{
      flex:1;min-height:220px;padding:24px;color:#fff;position:relative;
      background:
        linear-gradient(160deg,rgba(37,99,235,.95),rgba(15,23,42,.9)),
        radial-gradient(circle at 90% 10%, rgba(56,189,248,.35), transparent 40%);
    }
    .card-visual .badge{display:inline-block;padding:6px 10px;border-radius:999px;background:rgba(255,255,255,.12);font-size:.7rem;font-weight:700}
    .card-visual h3{margin:18px 0 8px;font-size:1.55rem;letter-spacing:-.03em}
    .card-visual p{margin:0;color:rgba(255,255,255,.72);line-height:1.6;max-width:32ch}
    .card-foot{padding:20px 24px 22px;display:flex;gap:22px;flex-wrap:wrap}
    .card-foot strong{display:block;font-size:1.25rem}
    .card-foot span{color:var(--mute2);font-size:.75rem}
    .icon{
      width:46px;height:46px;border-radius:16px;display:grid;place-items:center;margin-bottom:16px;
      background:linear-gradient(145deg,#dbeafe,#bfdbfe);color:#1d4ed8;font-weight:800;
    }
    .card h3{margin:0 0 8px;font-size:1.15rem;letter-spacing:-.02em}
    .card p{margin:0;color:var(--muted);line-height:1.65;font-size:.92rem}
    .list{margin:18px 0 0;padding:0;list-style:none;display:grid;gap:10px}
    .list li{display:flex;gap:10px;align-items:flex-start;font-size:.86rem;color:var(--ink-2)}
    .list li::before{content:"";width:8px;height:8px;margin-top:6px;border-radius:50%;background:var(--cobalt);flex:none;box-shadow:0 0 0 4px rgba(37,99,235,.12)}

    .services{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
    .service{padding:26px;cursor:pointer}
    .service.active{outline:2px solid rgba(37,99,235,.35);outline-offset:0}
    .service .meta{margin-top:18px;display:flex;justify-content:space-between;align-items:center;color:var(--mute2);font-size:.75rem;font-weight:700}
    .service .meta em{font-style:normal;color:var(--cobalt)}

    .marquee{
      margin-top:18px;overflow:hidden;border-radius:18px;border:1px dashed var(--line2);background:rgba(255,252,247,.5);padding:14px 0;
      mask-image:linear-gradient(90deg,transparent,black 8%,black 92%,transparent);
    }
    .marquee-track{display:flex;gap:28px;width:max-content;animation:marquee 28s linear infinite;color:var(--mute2);font-weight:800;font-size:.8rem;letter-spacing:.06em;text-transform:uppercase}
    @keyframes marquee{to{transform:translateX(-50%)}}

    .process{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
    .step{padding:22px;position:relative}
    .step .n{font-size:.72rem;font-weight:800;color:var(--cobalt);letter-spacing:.12em}
    .step h3{margin:10px 0 8px;font-size:1.05rem}
    .step p{margin:0;color:var(--muted);font-size:.88rem;line-height:1.6}

    .about{display:grid;grid-template-columns:1fr 1.1fr;gap:18px}
    .portrait{
      min-height:360px;border-radius:28px;padding:28px;color:#fff;position:relative;overflow:hidden;
      background:
        linear-gradient(160deg,#0b1f3a,#1e3a5f 48%,#0f172a);
      box-shadow:var(--shadow);
    }
    .portrait::after{content:"";position:absolute;right:-40px;bottom:-60px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(56,189,248,.3),transparent 70%)}
    .portrait h3{margin:0 0 10px;font-size:1.7rem;letter-spacing:-.03em;position:relative;z-index:1}
    .portrait p{margin:0;color:rgba(255,255,255,.78);line-height:1.7;max-width:34ch;position:relative;z-index:1}
    .portrait .quote{margin-top:28px;padding-top:18px;border-top:1px solid rgba(255,255,255,.15);font-size:.9rem;color:rgba(255,255,255,.7);position:relative;z-index:1}
    .facts{display:grid;grid-template-columns:1fr 1fr;gap:14px}
    .fact{padding:22px}
    .fact strong{display:block;font-size:1.1rem;margin-bottom:6px}
    .fact span{color:var(--muted);font-size:.88rem;line-height:1.55}

    .cta{
      border-radius:32px;padding:42px;display:flex;justify-content:space-between;gap:24px;align-items:center;flex-wrap:wrap;
      background:
        radial-gradient(600px 240px at 100% 0%, rgba(56,189,248,.20), transparent 50%),
        linear-gradient(135deg,#ffffff,#eef3f9 50%,#dbeafe);
      border:1px solid var(--line);box-shadow:var(--shadow);
    }
    .cta h2{margin:0 0 8px;font-size:clamp(1.6rem,3vw,2.2rem);letter-spacing:-.03em}
    .cta p{margin:0;color:var(--muted);max-width:42ch;line-height:1.65}

    footer{padding:34px 0 48px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:var(--mute2);font-size:.8rem;border-top:1px solid var(--line);margin-top:20px}
    #toast{
      position:fixed;left:50%;bottom:26px;transform:translate(-50%,16px);
      background:#0f172a;color:#fff;padding:12px 16px;border-radius:999px;font-size:.86rem;font-weight:600;
      opacity:0;pointer-events:none;transition:.25s;z-index:60;box-shadow:0 16px 40px rgba(0,0,0,.25)
    }
    #toast.show{opacity:1;transform:translate(-50%,0)}

    @media (max-width:960px){
      .hero,.bento,.services,.process,.about{grid-template-columns:1fr}
      .card.tall{grid-row:auto;min-height:auto}
      .links{display:none}
      .mosaic{grid-template-columns:1fr}
      .stage{min-height:auto}
      .floaters{display:none}
      .facts{grid-template-columns:1fr}
    }
  </style>
</head>
<body>
  <div class="shell">
    <header class="nav" id="nav">
      <div class="wrap nav-inner">
        <div class="brand">
          <div class="mark">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 17V7l7 6 7-6v10" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="5.5" r="1.6" fill="#38bdf8"/></svg>
          </div>
          <div><b>BiuBiu Team</b><small>Build with AI</small></div>
        </div>
        <nav class="links">
          <a href="#services">服务</a>
          <a href="#work">案例</a>
          <a href="#method">方法</a>
          <a href="#about">关于</a>
        </nav>
        <button class="nav-cta" id="navTalk" type="button">预约沟通</button>
      </div>
    </header>

    <section class="wrap hero">
      <div>
        <div class="pill"><i></i> 面向成长型团队的数字体验伙伴</div>
        <h1>把复杂业务<br/>做成<span class="grad">好用的官网与产品</span></h1>
        <p class="lead">从品牌叙事、转化漏斗到运营后台，BiuBiu Team 帮你把「能讲清楚」和「能上线」一次做完——可点、可改、可迭代。</p>
        <div class="actions">
          <button class="btn btn-primary" id="ctaPrimary" type="button">获取合作方案</button>
          <a class="btn btn-ghost" href="#work">看看最近作品</a>
        </div>
        <div class="trust">
          <div><strong>120+</strong><span>上线交付</span></div>
          <div><strong>38</strong><span>长期客户</span></div>
          <div><strong>4.9</strong><span>满意度</span></div>
          <div><strong>3–6 周</strong><span>典型周期</span></div>
        </div>
      </div>

      <div class="stage">
        <div class="stage-glow"></div>
        <div class="floaters">
          <div class="floater a">✦ 品牌叙事</div>
          <div class="floater b">↗ 转化提升</div>
          <div class="floater c">◌ 可迭代交付</div>
        </div>
        <div class="stage-card">
          <div class="stage-top">
            <div class="tag">Product Studio</div>
            <div class="live"><b></b> 本季档期开放</div>
          </div>
          <h3 class="stage-title">官网 · 中台 · 客户门户<br/>一体化体验设计</h3>
          <p class="stage-desc">不是只做一张好看的首屏，而是把线索、信任与后续产品体验串成一条路径。</p>
          <div class="mosaic">
            <div class="tile">
              <h4>增长信号</h4>
              <p>咨询提交率与关键路径完成度</p>
              <div class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
            </div>
            <div class="tile">
              <h4>交付节奏</h4>
              <p>双周迭代，可观测进度</p>
              <div class="row"><span>Discovery</span><span>Build</span></div>
              <div class="row"><span>Launch</span><span>Iterate</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="wrap logos">
      <div class="logos-track">
        <span>Trusted by</span>
        <span>Northwind</span>
        <span>青禾零售</span>
        <span>Orbit Pay</span>
        <span>深空制造</span>
        <span>Folio Cloud</span>
      </div>
    </section>

    <section class="section band" id="services">
      <div class="wrap">
        <div class="head">
          <div>
            <p class="kicker">Services</p>
            <h2>我们一起做成的事</h2>
            <p>点选服务卡可切换重点。这套结构很适合作为公司官网的起点继续对话修改。</p>
          </div>
        </div>
        <div class="services" id="servicesGrid">
          <article class="card pad service active" data-tip="官网负责讲清楚你是谁、凭什么选你，并稳定收集线索。">
            <div class="icon">01</div>
            <h3>品牌官网</h3>
            <p>英雄叙事、服务矩阵、案例背书与转化路径，让访客 5 秒内建立信任。</p>
            <div class="meta"><span>官网 / 品牌站</span><em>查看要点</em></div>
          </article>
          <article class="card pad service" data-tip="中台把表格和微信群里的流程收进可协作的界面。">
            <div class="icon">02</div>
            <h3>业务中台</h3>
            <p>权限、工单、数据看板一体化，减少来回对表，让团队按同一事实协作。</p>
            <div class="meta"><span>后台 / 工作流</span><em>查看要点</em></div>
          </article>
          <article class="card pad service" data-tip="客户门户让用户自助完成状态查询与资料获取。">
            <div class="icon">03</div>
            <h3>客户体验</h3>
            <p>登录后触点、帮助中心与进度追踪，降低支持成本，提高续约感知。</p>
            <div class="meta"><span>门户 / 自助</span><em>查看要点</em></div>
          </article>
        </div>
        <div class="marquee" aria-hidden="true">
          <div class="marquee-track">
            <span>Brand Site</span><span>Conversion</span><span>Design System</span><span>Dashboard</span><span>Portal</span><span>Launch</span>
            <span>Brand Site</span><span>Conversion</span><span>Design System</span><span>Dashboard</span><span>Portal</span><span>Launch</span>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="work">
      <div class="wrap">
        <div class="head">
          <div>
            <p class="kicker">Selected work</p>
            <h2>最近被验证过的结果</h2>
            <p>用可公开的片段展示：我们如何把策略落到界面，并让指标动起来。</p>
          </div>
        </div>
        <div class="bento">
          <article class="card tall">
            <div class="card-visual">
              <span class="badge">制造业 · 官网焕新</span>
              <h3>把「能做」讲成「为什么是我们」</h3>
              <p>重构产品叙事与案例结构，让技术能力变成可感知的选择理由。</p>
            </div>
            <div class="card-foot">
              <div><strong>+46%</strong><span>咨询提交</span></div>
              <div><strong>-28%</strong><span>跳出率</span></div>
              <div><strong>5 周</strong><span>交付周期</span></div>
            </div>
          </article>
          <article class="card pad">
            <div class="icon">Rs</div>
            <h3>零售会员站</h3>
            <p>活动页 + 权益中心，支撑大促节点投放与会员召回。</p>
            <ul class="list">
              <li>活动落地与库存状态联动展示</li>
              <li>权益说明结构化，减少客服重复答疑</li>
            </ul>
          </article>
          <article class="card pad">
            <div class="icon">Sa</div>
            <h3>SaaS 控制台</h3>
            <p>信息架构重排，新用户完成首个核心任务时间缩短 35%。</p>
            <ul class="list">
              <li>空状态引导与任务清单</li>
              <li>关键操作路径减少 2 步</li>
            </ul>
          </article>
        </div>
      </div>
    </section>

    <section class="section band" id="method">
      <div class="wrap">
        <div class="head">
          <div>
            <p class="kicker">Method</p>
            <h2>四步把官网做成业务资产</h2>
            <p>少开会、多对齐目标。每个阶段都有可验收的产出。</p>
          </div>
        </div>
        <div class="process">
          <article class="card pad step"><div class="n">01</div><h3>对齐目标</h3><p>明确受众、转化动作与品牌语气，不先画界面。</p></article>
          <article class="card pad step"><div class="n">02</div><h3>结构草案</h3><p>信息架构与关键路径，先跑通「看懂 → 信任 → 行动」。</p></article>
          <article class="card pad step"><div class="n">03</div><h3>视觉落地</h3><p>组件化页面，保证多页一致且便于后续改版。</p></article>
          <article class="card pad step"><div class="n">04</div><h3>上线迭代</h3><p>按数据回调文案与模块，而不是一次性做完就停。</p></article>
        </div>
      </div>
    </section>

    <section class="section" id="about">
      <div class="wrap about">
        <div class="portrait">
          <h3>小而精的同场团队</h3>
          <p>策略、设计、前端坐在一起做。我们交付能上线的页面与可维护组件，而不是一堆无法落地的幻灯片。</p>
          <div class="quote">“先让访客愿意多留 10 秒，再谈复杂功能。”</div>
        </div>
        <div class="facts">
          <article class="card pad fact"><strong>上海 / 远程</strong><span>可按项目节奏线上协作或短期驻场</span></article>
          <article class="card pad fact"><strong>设计系统</strong><span>从色板与字阶到组件，保证多页统一</span></article>
          <article class="card pad fact"><strong>可量化目标</strong><span>围绕转化、完成率与停留质量验收</span></article>
          <article class="card pad fact"><strong>长期伙伴</strong><span>支持活动页、版本迭代与体验打磨</span></article>
        </div>
      </div>
    </section>

    <section class="section" id="contact">
      <div class="wrap">
        <div class="cta">
          <div>
            <p class="kicker">Next</p>
            <h2>下一版官网，从一句话需求开始</h2>
            <p>告诉我们你的行业与目标用户。演示站可直接作为起点，在 BiuBiu 里继续改到满意。</p>
          </div>
          <button class="btn btn-primary" id="contactBtn" type="button">发送合作意向</button>
        </div>
      </div>
    </section>

    <footer class="wrap">
      <span>© BiuBiu Team</span>
      <span>hello@biubiuteam.example · 上海 · 远程协作</span>
    </footer>
  </div>
  <div id="toast"></div>
  <script>
    const nav=document.getElementById('nav');
    const onScroll=()=>nav.classList.toggle('scrolled', window.scrollY>8);
    onScroll(); window.addEventListener('scroll', onScroll, {passive:true});

    function toast(msg){
      const t=document.getElementById('toast');
      t.textContent=msg; t.classList.add('show');
      clearTimeout(window.__tt);
      window.__tt=setTimeout(()=>t.classList.remove('show'),1800);
    }
    document.getElementById('navTalk').onclick=()=>toast('已记下预约意向（演示）');
    document.getElementById('ctaPrimary').onclick=()=>toast('合作方案已加入待发送（演示）');
    document.getElementById('contactBtn').onclick=()=>toast('合作意向已记录，我们会尽快回复');
    const cards=[...document.querySelectorAll('.service')];
    cards.forEach(card=>{
      card.onclick=()=>{
        cards.forEach(c=>c.classList.remove('active'));
        card.classList.add('active');
        toast(card.dataset.tip||'已选择服务方向');
      };
    });
  </script>
</body>
</html>`;
const landingHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Nova Notes</title>
  <style>
    :root { --ink:#111827; --muted:#6b7280; --bg:#fafaf9; --accent:#c2410c; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:Georgia, "Times New Roman", serif; color:var(--ink); background:var(--bg); }
    header { padding:28px 8vw; display:flex; justify-content:space-between; align-items:center; }
    .logo { font-weight:700; letter-spacing:.04em; }
    nav a { margin-left:18px; color:var(--muted); text-decoration:none; font-family:system-ui,sans-serif; font-size:.9rem; }
    .hero { padding:8vh 8vw 12vh; background:radial-gradient(circle at 20% 20%,#ffedd5,transparent 45%), linear-gradient(180deg,#fff7ed,var(--bg)); }
    h1 { font-size:clamp(2.4rem,6vw,4.2rem); line-height:1.05; max-width:12ch; margin:0 0 18px; }
    .lead { font-family:system-ui,sans-serif; color:var(--muted); max-width:36ch; font-size:1.05rem; }
    .cta { margin-top:28px; display:inline-flex; gap:12px; font-family:system-ui,sans-serif; }
    .cta button { border:0; border-radius:999px; padding:12px 20px; cursor:pointer; font-weight:600; }
    .cta .primary { background:var(--accent); color:#fff; }
    .cta .secondary { background:#fff; border:1px solid #e7e5e4; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:18px; padding:0 8vw 10vh; }
    .card { background:#fff; border:1px solid #e7e5e4; border-radius:14px; padding:20px; font-family:system-ui,sans-serif; }
    .card h3 { margin:0 0 8px; font-size:1.05rem; }
    .card p { margin:0; color:var(--muted); font-size:.92rem; line-height:1.5; }
    #toast { position:fixed; bottom:24px; left:50%; transform:translateX(-50%); background:#111827; color:#fff; padding:10px 16px; border-radius:999px; font-family:system-ui,sans-serif; font-size:.9rem; opacity:0; transition:.25s; }
    #toast.show { opacity:1; }
  </style>
</head>
<body>
  <header>
    <div class="logo">NOVA NOTES</div>
    <nav>
      <a href="#features">功能</a>
      <a href="#start">开始</a>
    </nav>
  </header>
  <section class="hero" id="start">
    <h1>把想法写成可运行的产品</h1>
    <p class="lead">为独立创作者准备的笔记与发布工作台。描述需求，立即看到结果。</p>
    <div class="cta">
      <button class="primary" id="startBtn">免费开始</button>
      <button class="secondary" id="demoBtn">查看示例</button>
    </div>
  </section>
  <section class="grid" id="features">
    <article class="card"><h3>快速草稿</h3><p>一句话生成结构清晰的页面骨架，减少空白页焦虑。</p></article>
    <article class="card"><h3>即时预览</h3><p>边写边看，修改会立刻反映在右侧画面。</p></article>
    <article class="card"><h3>一键分享</h3><p>生成只读链接，把作品发给同事或朋友。</p></article>
  </section>
  <div id="toast"></div>
  <script>
    function toast(msg){ const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),1800); }
    document.getElementById('startBtn').onclick=()=>toast('已记录兴趣，演示版无需注册');
    document.getElementById('demoBtn').onclick=()=>toast('示例：三栏卡片 + CTA 已就绪');
  </script>
</body>
</html>`;

const dashboardHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Orbit · 运营仪表盘</title>
  <style>
    :root {
      --bg0:#0b1220;
      --bg1:#111a2e;
      --panel:rgba(255,255,255,.04);
      --panel-strong:rgba(255,255,255,.06);
      --line:rgba(148,163,184,.14);
      --text:#e8eef8;
      --muted:#93a0b8;
      --teal:#2dd4bf;
      --teal-deep:#0f766e;
      --amber:#f59e0b;
      --rose:#fb7185;
      --sky:#38bdf8;
      --shadow:0 24px 60px rgba(0,0,0,.35);
      --radius:18px;
    }
    * { box-sizing:border-box; }
    html,body { height:100%; }
    body {
      margin:0;
      color:var(--text);
      font-family:"Segoe UI", "PingFang SC", "Noto Sans SC", system-ui, sans-serif;
      background:
        radial-gradient(900px 420px at 12% -10%, rgba(45,212,191,.18), transparent 55%),
        radial-gradient(700px 380px at 92% 8%, rgba(56,189,248,.12), transparent 50%),
        radial-gradient(600px 400px at 70% 100%, rgba(245,158,11,.08), transparent 45%),
        linear-gradient(165deg, var(--bg0), var(--bg1) 55%, #0a101c);
      min-height:100vh;
    }
    body::before {
      content:"";
      position:fixed; inset:0; pointer-events:none; opacity:.35;
      background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.45'/%3E%3C/svg%3E");
      mix-blend-mode:overlay;
    }
    .shell { position:relative; z-index:1; max-width:1120px; margin:0 auto; padding:22px 20px 36px; }
    .top {
      display:flex; flex-wrap:wrap; gap:14px; align-items:center; justify-content:space-between;
      margin-bottom:22px;
    }
    .brand { display:flex; align-items:center; gap:12px; min-width:0; }
    .mark {
      width:40px; height:40px; border-radius:14px;
      background:linear-gradient(145deg, var(--teal), var(--teal-deep));
      box-shadow:0 10px 28px rgba(15,118,110,.35);
      display:grid; place-items:center; font-weight:800; letter-spacing:.04em; font-size:.85rem;
    }
    .brand h1 { margin:0; font-size:1.15rem; font-weight:700; letter-spacing:-.02em; }
    .brand p { margin:2px 0 0; color:var(--muted); font-size:.78rem; }
    .actions { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
    .seg {
      display:inline-flex; padding:4px; border-radius:999px;
      background:rgba(15,23,42,.55); border:1px solid var(--line); backdrop-filter:blur(10px);
    }
    .seg button {
      border:0; background:transparent; color:var(--muted); font-size:.78rem; font-weight:600;
      padding:7px 12px; border-radius:999px; cursor:pointer; transition:.18s ease;
    }
    .seg button.active { background:rgba(45,212,191,.16); color:#ecfeff; box-shadow:inset 0 0 0 1px rgba(45,212,191,.28); }
    .btn {
      border:1px solid var(--line); background:rgba(255,255,255,.04); color:var(--text);
      border-radius:999px; padding:8px 14px; font-size:.8rem; font-weight:600; cursor:pointer;
      display:inline-flex; align-items:center; gap:7px; transition:.18s ease;
    }
    .btn:hover { background:rgba(255,255,255,.08); transform:translateY(-1px); }
    .btn.primary {
      border-color:transparent;
      background:linear-gradient(135deg, #14b8a6, #0f766e);
      box-shadow:0 10px 24px rgba(15,118,110,.28);
    }
    .btn.primary:hover { filter:brightness(1.05); }
    .btn.spinning svg { animation:spin .8s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .kpis { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin-bottom:14px; }
    .kpi {
      position:relative; overflow:hidden;
      border:1px solid var(--line); border-radius:var(--radius); background:var(--panel);
      box-shadow:var(--shadow); padding:16px 16px 14px; backdrop-filter:blur(12px);
      transition:transform .2s ease, border-color .2s ease;
    }
    .kpi:hover { transform:translateY(-2px); border-color:rgba(45,212,191,.28); }
    .kpi::after {
      content:""; position:absolute; inset:auto -20% -40% auto; width:120px; height:120px; border-radius:50%;
      background:radial-gradient(circle, var(--glow, rgba(45,212,191,.18)), transparent 70%);
      pointer-events:none;
    }
    .kpi:nth-child(2) { --glow:rgba(56,189,248,.18); }
    .kpi:nth-child(3) { --glow:rgba(245,158,11,.16); }
    .kpi:nth-child(4) { --glow:rgba(251,113,133,.16); }
    .kpi-top { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; }
    .kpi-label { color:var(--muted); font-size:.75rem; font-weight:600; letter-spacing:.04em; }
    .delta {
      font-size:.7rem; font-weight:700; padding:3px 8px; border-radius:999px;
      background:rgba(45,212,191,.12); color:#5eead4;
    }
    .delta.down { background:rgba(251,113,133,.12); color:#fda4af; }
    .kpi-value {
      margin-top:10px; font-size:1.7rem; font-weight:750; letter-spacing:-.03em;
      font-variant-numeric:tabular-nums;
    }
    .spark { margin-top:12px; height:34px; display:block; width:100%; }
    .grid-2 { display:grid; grid-template-columns:1.45fr .9fr; gap:14px; }
    .card {
      border:1px solid var(--line); border-radius:var(--radius); background:var(--panel);
      box-shadow:var(--shadow); backdrop-filter:blur(12px); padding:18px;
      min-height:320px;
    }
    .card-h { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:14px; }
    .card-h h2 { margin:0; font-size:.95rem; font-weight:700; letter-spacing:-.01em; }
    .card-h p { margin:4px 0 0; color:var(--muted); font-size:.75rem; }
    .chart-wrap { position:relative; height:220px; margin-top:6px; }
    .chart-grid {
      position:absolute; inset:8px 8px 28px 36px; display:flex; flex-direction:column; justify-content:space-between; pointer-events:none;
    }
    .chart-grid i { display:block; height:1px; background:rgba(148,163,184,.12); }
    .chart {
      position:absolute; inset:8px 8px 28px 36px;
      display:flex; align-items:flex-end; gap:10px;
    }
    .col { flex:1; display:flex; flex-direction:column; align-items:center; gap:8px; height:100%; justify-content:flex-end; }
    .bar {
      width:100%; max-width:42px; border-radius:10px 10px 6px 6px;
      background:linear-gradient(180deg, #5eead4 0%, #0f766e 78%, #115e59 100%);
      box-shadow:0 10px 22px rgba(15,118,110,.28);
      position:relative; transition:height .45s cubic-bezier(.2,.8,.2,1), filter .2s;
      min-height:8px;
    }
    .bar:hover { filter:brightness(1.12); }
    .bar .tip {
      position:absolute; left:50%; bottom:calc(100% + 8px); transform:translateX(-50%) translateY(4px);
      background:#0b1220; border:1px solid var(--line); color:#ecfeff; font-size:.68rem; font-weight:700;
      padding:4px 7px; border-radius:8px; opacity:0; pointer-events:none; white-space:nowrap; transition:.15s;
    }
    .bar:hover .tip { opacity:1; transform:translateX(-50%) translateY(0); }
    .day { color:var(--muted); font-size:.68rem; font-weight:600; }
    .y-axis {
      position:absolute; left:0; top:8px; bottom:28px; width:34px;
      display:flex; flex-direction:column; justify-content:space-between; align-items:flex-end;
      color:var(--muted); font-size:.62rem; padding-right:6px;
    }
    .channels { display:grid; gap:12px; margin-top:4px; }
    .ch {
      display:grid; grid-template-columns:88px 1fr 48px; gap:10px; align-items:center;
    }
    .ch-name { font-size:.8rem; font-weight:600; color:#dbe4f3; }
    .track { height:9px; border-radius:999px; background:rgba(148,163,184,.12); overflow:hidden; }
    .fill { height:100%; border-radius:inherit; width:0; transition:width .55s cubic-bezier(.2,.8,.2,1); }
    .fill.a { background:linear-gradient(90deg,#2dd4bf,#0f766e); }
    .fill.b { background:linear-gradient(90deg,#38bdf8,#0369a1); }
    .fill.c { background:linear-gradient(90deg,#f59e0b,#b45309); }
    .fill.d { background:linear-gradient(90deg,#fb7185,#be123c); }
    .ch-val { text-align:right; font-size:.75rem; font-variant-numeric:tabular-nums; color:var(--muted); }
    .bottom { display:grid; grid-template-columns:1.2fr .8fr; gap:14px; margin-top:14px; }
    table { width:100%; border-collapse:collapse; font-size:.8rem; }
    th { text-align:left; color:var(--muted); font-weight:600; font-size:.7rem; letter-spacing:.04em; padding:0 0 10px; border-bottom:1px solid var(--line); }
    td { padding:11px 0; border-bottom:1px solid rgba(148,163,184,.08); vertical-align:middle; }
    tr:last-child td { border-bottom:0; }
    .pill {
      display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:999px;
      font-size:.68rem; font-weight:700;
    }
    .pill.ok { background:rgba(45,212,191,.12); color:#5eead4; }
    .pill.warn { background:rgba(245,158,11,.12); color:#fbbf24; }
    .pill.bad { background:rgba(251,113,133,.12); color:#fda4af; }
    .dot { width:6px; height:6px; border-radius:50%; background:currentColor; }
    .feed { display:grid; gap:12px; }
    .feed-item {
      display:grid; grid-template-columns:36px 1fr auto; gap:10px; align-items:center;
      padding:10px; border-radius:14px; background:rgba(255,255,255,.03); border:1px solid transparent;
      transition:border-color .15s, background .15s;
    }
    .feed-item:hover { border-color:var(--line); background:rgba(255,255,255,.05); }
    .avatar {
      width:36px; height:36px; border-radius:12px; display:grid; place-items:center;
      font-size:.75rem; font-weight:800; color:#042f2e;
      background:linear-gradient(145deg,#5eead4,#99f6e4);
    }
    .feed-item:nth-child(2) .avatar { background:linear-gradient(145deg,#7dd3fc,#bae6fd); color:#0c4a6e; }
    .feed-item:nth-child(3) .avatar { background:linear-gradient(145deg,#fcd34d,#fde68a); color:#78350f; }
    .feed-item:nth-child(4) .avatar { background:linear-gradient(145deg,#fda4af,#fecdd3); color:#881337; }
    .feed-title { font-size:.8rem; font-weight:650; }
    .feed-sub { margin-top:2px; color:var(--muted); font-size:.7rem; }
    .feed-time { color:var(--muted); font-size:.68rem; white-space:nowrap; }
    .foot {
      margin-top:16px; display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap;
      color:var(--muted); font-size:.72rem;
    }
    .live { display:inline-flex; align-items:center; gap:6px; }
    .live i {
      width:7px; height:7px; border-radius:50%; background:#34d399;
      box-shadow:0 0 0 0 rgba(52,211,153,.55); animation:pulse 1.6s infinite;
    }
    @keyframes pulse {
      0% { box-shadow:0 0 0 0 rgba(52,211,153,.55); }
      70% { box-shadow:0 0 0 8px rgba(52,211,153,0); }
      100% { box-shadow:0 0 0 0 rgba(52,211,153,0); }
    }
    @media (max-width:900px) {
      .kpis { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .grid-2, .bottom { grid-template-columns:1fr; }
    }
    @media (max-width:560px) {
      .kpis { grid-template-columns:1fr; }
      .shell { padding:16px 14px 28px; }
    }
  </style>
</head>
<body>
  <div class="shell">
    <div class="top">
      <div class="brand">
        <div class="mark">OR</div>
        <div>
          <h1>Orbit 运营仪表盘</h1>
          <p>实时监测转化、渠道与付费健康度</p>
        </div>
      </div>
      <div class="actions">
        <div class="seg" id="range">
          <button type="button" data-range="7" class="active">近 7 日</button>
          <button type="button" data-range="14">近 14 日</button>
          <button type="button" data-range="30">近 30 日</button>
        </div>
        <button class="btn primary" id="refresh" type="button">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M20 12a8 8 0 1 1-2.3-5.7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M20 5v5h-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          刷新数据
        </button>
      </div>
    </div>

    <section class="kpis" id="kpis"></section>

    <section class="grid-2">
      <article class="card">
        <div class="card-h">
          <div>
            <h2>访问趋势</h2>
            <p id="chartSub">近 7 日每日 UV · 悬停查看数值</p>
          </div>
          <span class="pill ok"><span class="dot"></span>平稳增长</span>
        </div>
        <div class="chart-wrap">
          <div class="y-axis" id="yAxis"></div>
          <div class="chart-grid" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <div class="chart" id="chart"></div>
        </div>
      </article>

      <article class="card">
        <div class="card-h">
          <div>
            <h2>渠道贡献</h2>
            <p>按转化贡献占比</p>
          </div>
        </div>
        <div class="channels" id="channels"></div>
      </article>
    </section>

    <section class="bottom">
      <article class="card" style="min-height:auto">
        <div class="card-h">
          <div>
            <h2>今日活动</h2>
            <p>关键运营事件与告警</p>
          </div>
        </div>
        <table>
          <thead>
            <tr><th>事件</th><th>渠道</th><th>状态</th><th>影响</th></tr>
          </thead>
          <tbody id="events"></tbody>
        </table>
      </article>

      <article class="card" style="min-height:auto">
        <div class="card-h">
          <div>
            <h2>团队动态</h2>
            <p>最近协作记录</p>
          </div>
        </div>
        <div class="feed" id="feed"></div>
      </article>
    </section>

    <div class="foot">
      <span class="live"><i></i> 本地演示数据 · 点击刷新可随机更新</span>
      <span id="updatedAt">刚刚更新</span>
    </div>
  </div>

  <script>
    const DAYS_CN = ['日','一','二','三','四','五','六'];
    let range = 7;
    let series = [];

    function rand(n, m) { return Math.floor(Math.random() * (m - n + 1)) + n; }
    function randf(n, m) { return Math.random() * (m - n) + n; }

    function sparkPath(values, w, h) {
      if (!values.length) return '';
      const max = Math.max(...values);
      const min = Math.min(...values);
      const span = Math.max(max - min, 1);
      return values.map((v, i) => {
        const x = (i / (values.length - 1)) * w;
        const y = h - ((v - min) / span) * (h - 4) - 2;
        return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      }).join(' ');
    }

    function makeSpark(values, color) {
      const w = 120, h = 34;
      const d = sparkPath(values, w, h);
      return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
        '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>' +
        '<path d="' + d + ' L ' + w + ' ' + h + ' L 0 ' + h + ' Z" fill="' + color + '" opacity=".12"/>' +
        '</svg>';
    }

    function genSeries(n) {
      const out = [];
      let base = rand(900, 1300);
      for (let i = 0; i < n; i++) {
        base = Math.max(500, base + rand(-180, 220));
        out.push(base);
      }
      return out;
    }

    function kpiSpark() {
      return Array.from({ length: 12 }, () => rand(40, 100));
    }

    function renderKpis() {
      const visits = series[series.length - 1] || 0;
      const prev = series[series.length - 2] || visits;
      const conv = randf(2.8, 4.8);
      const paid = rand(190, 320);
      const arpu = randf(28, 56);
      const dVisit = ((visits - prev) / Math.max(prev, 1)) * 100;
      const cards = [
        { label: '今日访问', value: visits.toLocaleString(), delta: dVisit, spark: kpiSpark(), color: '#2dd4bf' },
        { label: '转化率', value: conv.toFixed(1) + '%', delta: randf(-0.4, 1.2), spark: kpiSpark(), color: '#38bdf8' },
        { label: '付费用户', value: String(paid), delta: randf(-1.5, 3.5), spark: kpiSpark(), color: '#f59e0b' },
        { label: 'ARPU', value: '¥' + arpu.toFixed(1), delta: randf(-2, 2.8), spark: kpiSpark(), color: '#fb7185' },
      ];
      document.getElementById('kpis').innerHTML = cards.map(c => {
        const up = c.delta >= 0;
        return '<article class="kpi"><div class="kpi-top"><span class="kpi-label">' + c.label +
          '</span><span class="delta' + (up ? '' : ' down') + '">' + (up ? '▲' : '▼') + ' ' +
          Math.abs(c.delta).toFixed(1) + '%</span></div><div class="kpi-value">' + c.value +
          '</div>' + makeSpark(c.spark, c.color) + '</article>';
      }).join('');
    }

    function renderChart() {
      const max = Math.max(...series, 1);
      const yMax = Math.ceil(max / 100) * 100;
      document.getElementById('yAxis').innerHTML = [yMax, Math.round(yMax * .66), Math.round(yMax * .33), 0]
        .map(v => '<span>' + v + '</span>').join('');
      document.getElementById('chartSub').textContent = '近 ' + range + ' 日每日 UV · 悬停查看数值';
      const now = new Date();
      document.getElementById('chart').innerHTML = series.map((v, i) => {
        const d = new Date(now); d.setDate(now.getDate() - (series.length - 1 - i));
        const label = '周' + DAYS_CN[d.getDay()];
        const h = Math.max(8, (v / yMax) * 100);
        return '<div class="col"><div class="bar" style="height:' + h + '%"><span class="tip">' +
          v.toLocaleString() + '</span></div><span class="day">' + label + '</span></div>';
      }).join('');
    }

    function renderChannels() {
      const items = [
        { name: '自然搜索', cls: 'a', val: rand(28, 42) },
        { name: '付费投放', cls: 'b', val: rand(18, 30) },
        { name: '内容种草', cls: 'c', val: rand(12, 22) },
        { name: '私域复购', cls: 'd', val: rand(8, 18) },
      ];
      const sum = items.reduce((s, x) => s + x.val, 0);
      const box = document.getElementById('channels');
      box.innerHTML = items.map(x => {
        const pct = Math.round(x.val / sum * 100);
        return '<div class="ch"><div class="ch-name">' + x.name + '</div><div class="track"><div class="fill ' +
          x.cls + '" data-w="' + pct + '%"></div></div><div class="ch-val">' + pct + '%</div></div>';
      }).join('');
      requestAnimationFrame(() => {
        box.querySelectorAll('.fill').forEach(el => { el.style.width = el.getAttribute('data-w'); });
      });
    }

    function renderEvents() {
      const rows = [
        { name: '首页 Banner A/B', ch: '投放', status: 'ok', label: '进行中', impact: '+' + rand(3, 9) + '% CTR' },
        { name: '召回邮件批次', ch: '私域', status: 'ok', label: '已发送', impact: rand(1.2, 3.4).toFixed(1) + 'k 触达' },
        { name: '结算页加载变慢', ch: '产品', status: 'warn', label: '观察中', impact: 'P95 +' + rand(80, 220) + 'ms' },
        { name: '支付失败率升高', ch: '支付', status: 'bad', label: '待处理', impact: randf(1.1, 2.4).toFixed(1) + '%' },
      ];
      document.getElementById('events').innerHTML = rows.map(r =>
        '<tr><td>' + r.name + '</td><td>' + r.ch + '</td><td><span class="pill ' + r.status +
        '"><span class="dot"></span>' + r.label + '</span></td><td>' + r.impact + '</td></tr>'
      ).join('');
    }

    function renderFeed() {
      const items = [
        { who: '林', title: '更新了转化漏斗目标', sub: '将注册→付费目标调整为 4.2%' },
        { who: '周', title: '发布了活动落地页', sub: '春季会员日 · 已同步到投放' },
        { who: '陈', title: '关闭了一条告警', sub: 'API 错误率恢复正常' },
        { who: '赵', title: '导出了周报', sub: '运营周报已保存到本地' },
      ];
      document.getElementById('feed').innerHTML = items.map((x, i) =>
        '<div class="feed-item"><div class="avatar">' + x.who + '</div><div><div class="feed-title">' +
        x.title + '</div><div class="feed-sub">' + x.sub + '</div></div><div class="feed-time">' +
        (i + 1) * 12 + ' 分钟前</div></div>'
      ).join('');
    }

    function stamp() {
      const d = new Date();
      document.getElementById('updatedAt').textContent =
        '更新于 ' + d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    }

    function paint() {
      series = genSeries(range === 7 ? 7 : range === 14 ? 14 : 12);
      renderKpis();
      renderChart();
      renderChannels();
      renderEvents();
      renderFeed();
      stamp();
    }

    document.getElementById('refresh').onclick = function () {
      const btn = this;
      btn.classList.add('spinning');
      paint();
      setTimeout(() => btn.classList.remove('spinning'), 700);
    };
    document.querySelectorAll('#range button').forEach(b => {
      b.onclick = () => {
        range = Number(b.dataset.range);
        document.querySelectorAll('#range button').forEach(x => x.classList.toggle('active', x === b));
        paint();
      };
    });
    paint();
  </script>
</body>
</html>`;

const templates = [
  {
    slug: "company",
    title: "公司官网",
    description: "品牌首屏、服务、案例、方法与转化",
    prompt: "做一个精致的科技公司官网（BiuBiu Team）：粘性导航、大气英雄区与立体产品卡片、信任数据、服务三卡片可切换、精选案例 bento、四步方法、关于与合作 CTA；有轻动效与按钮反馈。配色用海军蓝 / 钴蓝 / 冰蓝冷色系（#0b1f3a、#2563eb、#eef3f9），不要青绿橙、不要紫色霓虹风。",
    html: companyHtml,
    sortOrder: 1,
  },
  {
    slug: "landing",
    title: "产品落地页",
    description: "品牌首屏 + 功能卡片 + CTA",
    prompt: "做一个产品落地页：有品牌名、主标题、简短介绍、两个 CTA 按钮和三张功能卡片，点击按钮有反馈。",
    html: landingHtml,
    sortOrder: 2,
  },
  {
    slug: "dashboard",
    title: "运营仪表盘",
    description: "KPI、趋势图、渠道占比与活动流",
    prompt: "做一个精致的深色运营仪表盘 Orbit：顶部品牌与时间范围切换，四个带迷你趋势的 KPI 卡，近 N 日访问柱状图（可悬停），渠道贡献进度条，今日活动表与团队动态，刷新按钮可随机更新本地演示数据。视觉克制、有层次，不要紫色霓虹风。",
    html: dashboardHtml,
    sortOrder: 3,
  },
];

async function main() {
  await prisma.template.deleteMany({ where: { slug: "todo" } });
  for (const t of templates) {
    await prisma.template.upsert({
      where: { slug: t.slug },
      create: t,
      update: {
        title: t.title,
        description: t.description,
        prompt: t.prompt,
        html: t.html,
        sortOrder: t.sortOrder,
      },
    });
  }
  console.log(`Seeded ${templates.length} templates`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
