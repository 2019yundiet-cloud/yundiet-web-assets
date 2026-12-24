
(function() {
  'use strict';

  if (window.__YD_FOOTER_V3_226__) {
    return;
  }
  window.__YD_FOOTER_V3_226__ = true;

  const CONFIG = {
    BEST_URL: 'https://www.yundiet.com/best',
    KAKAO_CHAT_URL: 'http://pf.kakao.com/_Lxexcxkj/friend',
    MODAL_ID: 'yd-custom-modal',
    CART_API: '/shop/cart/get_cart_content.cm?cart_type=normal',
    FREE_SHIP_THRESHOLD: 90000,
    FREE_SHIP_DONE_TEXT: '장바구니 포함, 무료배송 조건 충족!',
    MEMBERSHIP_UI_ENABLED: false,
    MEMBERSHIP_STATE_ENDPOINT: '',
    MEMBERSHIP_SCHEMA: 'yundiet-membership-ui/v1',
    MEMBERSHIP_REQUEST_TIMEOUT: 5000,
    BOOST_COUPON_URL: '/?coupon=7C18FC5909F58&utm_source=onsite_popup&utm_medium=popup&utm_campaign=first_buy_boost&utm_content=coupon2000',
    /* 배송비 쿠폰 A/B (2026-09-09 대표 승인): 무료배송 쿠폰 [60,000원 이상] · 단독사용 · 발급 후 2일 (imweb c202609098795bf53ac03f) */
    SHIP_COUPON_URL: '/?coupon=6E32DEC94E5F8&utm_source=onsite_popup&utm_medium=popup&utm_campaign=ship_saver&utm_content=freeship60k',
    DISCOUNT_MAP_URL: 'https://2019yundiet-cloud.github.io/yundiet-web-assets/discount-map.json',
    DAYS: ['일', '월', '화', '수', '목', '금', '토'],
    /* 연휴 배송 중단 기간 배송 일정 카드 일시 숨김 (2026-09-22 대표 지시: 추석 연휴 배송 불가 — 9/24~9/28 대체공휴일).
       until(KST) 이후 자동 복귀. 기간 연장·조기 해제는 이 값만 바꾼다(빈 문자열이면 즉시 해제).
       대상: 상세 배송 카드·홈 배송 카드·장바구니 배송 배너·결제완료 '발송 예정' 치환.
       확인용 쿼리: ?yd_ship_pause=1(강제 숨김) / =0(강제 노출) */
    /* 2026-09-27 대표 지시로 조기 복원(until 비움). 다음 연휴는 until에 KST 시각만 넣으면 된다. */
    SHIP_SCHEDULE_PAUSE: { until: '', reason: '추석 연휴 배송 중단(9/22~9/27 적용, 9/27 복원)' },
    /* 배송 휴무 (2026-12-23 대표 지시): 도착일 계산과 휴무 안내 창이 같이 쓴다. 손으로 고치지 않는다 —
       정본 Documents/codex/scripts/ezauto/no_ship_days.json(엔티 공지 원문 포함), `ezauto/holiday.py apply`가 아래 한 줄을 다시 쓴다.
       off~to = 출고 안 하는 날, back = 배송 재개일, show = 창이 뜨기 시작하는 날(마지막 back 0시에 스스로 내려감). */
    HOLIDAYS: [{"key": "yd_holiday_notice_20261223", "track": "holiday_202612", "show": "2026-12-21", "kick": "연말연시 배송 안내", "note": "통밀빵과 제주·도서산간은 하루 일찍 마감됩니다.", "periods": [{"off": "2026-12-24", "to": "2026-12-27", "back": "2026-12-28"}, {"off": "2026-12-31", "to": "2027-01-03", "back": "2027-01-04"}]}], /*YD-HOLIDAYS*/
    TOP_BANNER_AB: {
      experimentId: 'top_banner_coupon_20260817',
      storageKey: 'yd_exp_top_banner_coupon_20260817',
      previewParam: 'yd_top_banner_variant',
      selector: '#w202207150ee0a4036592b a._fade_link, #w20240730fec120873ad50 a._fade_link',
      variants: {
        A: {
          copy: '3초 회원가입 18,000원 쿠폰 받기',
          href: '/site_join_type_choice',
          destinationType: 'signup'
        },
        B: {
          copy: '카카오채널 추가하고 18,000원 쿠폰받기',
          href: '/site_join_type_choice',
          destinationType: 'signup'
        }
      }
    }
  };

  const IS_IFRAME = (function() {
    try {
      return window.self !== window.top;
    } catch (err) {
      return true;
    }
  })();

  /* 단백밥·밥도감 최소 주문 (2026-10-21 대표 결정, v3.193 — 10/20 '합산 6팩'을 대체)
     대표 원문: "순수단백 제육 7팩 + 단백밥 1팩 22,920원 → 이런 경우 주문이 가능해야 함. 단백밥에는 밥도감 이외의 상품을 담으면 무조건 주문 가능하게끔."
     - 선택된 줄에 단백밥·밥도감이 아닌 상품(순수단백·볶음밥·반찬·세트 등)이 하나라도 있으면 → 금액과 상관없이 주문 가능.
       통밀빵(650, 따로 배송)과 아이스팩은 '다른 상품'으로 안 센다.
     - 단백밥·밥도감만 있으면 → 할인 뒤 금액 합(통밀빵·아이스팩 제외) ≥ 기준 금액일 때만 주문 가능.
       기준 금액 = min(UNIT_PRICE, 그 자리 단백밥·밥도감 최저 1팩) × 6 — 지금 5,190 × 6 = 31,140원, 광고 랜딩 특가(1260 4,990원) 6팩은 29,940원.
       장바구니는 단백밥·밥도감 줄의 할인 뒤 1팩 값(total_unit_price), 옵션창은 그 상품 카드 최저가로 본다 → 단백밥·밥도감 6팩이면 늘 통과.
     - 단백밥·밥도감 줄 판별: 상품 번호(ids — 672·1262·광고 랜딩) 또는 필수 옵션 이름이 골라담기 메뉴 꼴('[13 단백밥] …'·'[01 밥도감] …'·'[L] …'·'[S] …').
       메뉴 낱말(제육·불고기…)로는 보지 않는다 — 순수단백 '단백 직화불고기 10팩' 같은 묶음이 단백밥으로 잘못 잡히면 '다른 상품'이 사라진다.
     - 아임웹 관리자 최소 구매 수량은 상품 하나 단위라 이 규칙을 못 지키고, 사이트 전체 최소 주문 금액 설정도 없어 코드로 지킨다.
       관리자 최소 구매 수량이 걸린 상품(지금 1260·1218·1263·1265·1266 = 6)은 아임웹이 담기를 거절하므로 옵션창도 그 수를 따로 요구한다(0으로 바꾸면 이 규칙만 본다).
     - 개편 화면(yundiet-mall-mockups-20261009/site-v2-live/static/mall2.js isGrpItem·otherAmt·grpShort·서랍 gMin·gShort·dwarn)과 같은 기준.
       mall2.js는 최저가를 카탈로그에서 자동으로 읽고, 푸터는 아래 UNIT_PRICE 하나로 둔다 — 672 최저가가 바뀌면 이 값을 같이 고친다
       (tools/verify/group-min-check.js가 672 옵션창 최저가와 대조).
     끄기: ?yd_groupmin=0 (검증·긴급 확인용) */
  const GROUP_MIN = {
    /* 단백밥 골라담기(672·광고 랜딩 1260·1218·1263·1264·1265·1266) + 밥도감(1262) — 그 밖의 단백밥 상품은 옵션 이름 꼴로 잡는다 */
    ids: { 672: 1, 1218: 1, 1260: 1, 1262: 1, 1263: 1, 1264: 1, 1265: 1, 1266: 1 },
    menuName: /^\s*\[\s*(?:\d+\s*(?:단백밥|밥도감)|[LS])\s*\]/,
    min: 6,
    UNIT_PRICE: 5190,
    sepShip: { 650: 1 },
    /* 2026-12-17 대표 「합산 20팩으로 정하자」: 단백밥(672)·밥도감(1262)·할인 시험 상품(1298, 할인 한식 포함)과 그 할인몰 복제(1282·1283)를 합쳐 한 주문 20팩까지.
       소스·아이스팩·다른 상품·광고 랜딩(1260 등)·세트·공동구매는 안 센다. 개편 화면 mall2.js capIt·capOp·CAP과 같은 기준 */
    cap: 20,
    capIds: { 672: 1, 1262: 1, 1298: 1, 1282: 1, 1283: 1 },
    capOffer: /^\s*\[(?:저당 )?한식 추가혜택\]/,
    name: '단백밥·밥도감'
  };
  function groupMinOff() { return /[?&]yd_groupmin=0(?:&|$)/.test(location.search); }
  /* 기준 금액: low = 그 자리 단백밥·밥도감 최저 1팩 값(모르면 0) */
  function groupMinAmount(low) {
    const unit = low > 0 ? Math.min(GROUP_MIN.UNIT_PRICE, low) : GROUP_MIN.UNIT_PRICE;
    return unit * GROUP_MIN.min;
  }
  function groupMinWon(n) { return (Number(n) || 0).toLocaleString('ko-KR') + '원'; }
  function groupMinIce(o) { return /아이스팩/.test(((o && o.value_name_list) || []).join(' ')); }
  function groupMinReqOpt(o) { return !!o && o.required !== false && o.type !== 'optional' && !groupMinIce(o); }
  function groupMinIsItem(it) {
    const pi = Number(it && it.product && it.product.prod_idx) || 0;
    if (GROUP_MIN.ids[pi]) return true;
    return ((it && it.options) || []).some(function(o) {
      return groupMinReqOpt(o) && GROUP_MIN.menuName.test(((o.value_name_list || [])[0]) || '');
    });
  }
  /* 장바구니 API(get_cart_content.cm) 항목으로 판정. 선택(selected) 해제된 줄은 뺀다.
     반환: hasGroup(단백밥·밥도감 줄 있음) · packs(합산 팩, 표시용) · all(통밀빵·아이스팩 뺀 할인 뒤 금액 합) ·
           other(그중 단백밥·밥도감이 아닌 상품) · low(단백밥·밥도감 최저 1팩 값) */
  function groupMinTally(items) {
    const t = { hasGroup: false, packs: 0, all: 0, other: 0, low: 0, capPacks: 0 };
    (items || []).forEach(function(it) {
      if (!it || it.selected === false) return;
      const pi = Number(it.product && it.product.prod_idx) || 0;
      const opts = Array.isArray(it.options) ? it.options : [];
      const grp = groupMinIsItem(it);
      if (GROUP_MIN.capIds[pi]) opts.forEach(function(o) {
        if (groupMinReqOpt(o) || GROUP_MIN.capOffer.test((o.value_name_list || []).join(' '))) t.capPacks += Number(o.count) || 0;
      });
      if (grp) {
        t.hasGroup = true;
        opts.forEach(function(o) {
          if (!groupMinReqOpt(o)) return;
          const n = Number(o.count) || 0;
          t.packs += n;
          const unit = Number(o.total_unit_price) || (n ? (Number(o.total_price) || 0) / n : 0);
          if (unit > 0 && (!t.low || unit < t.low)) t.low = unit;
        });
      }
      if (GROUP_MIN.sepShip[pi]) return;
      const ice = opts.reduce(function(sum, o) { return sum + (groupMinIce(o) ? Number(o.total_price) || 0 : 0); }, 0);
      const v = Math.max(0, (Number(it.price && it.price.total_price) || 0) - ice);
      t.all += v;
      if (!grp) t.other += v;
    });
    return t;
  }
  /* 판정: ok면 주문 가능. byOther = 다른 상품이 있어 금액과 상관없이 통과, need = 기준 금액, short = 모자란 금액 */
  function groupMinJudge(t) {
    const need = groupMinAmount(t.low);
    const byOther = t.hasGroup && t.other > 0;
    const short = t.hasGroup && !byOther ? Math.max(0, need - t.all) : 0;
    const over = Math.max(0, (t.capPacks || 0) - GROUP_MIN.cap);
    return { ok: !short && !over, over: over, capPacks: t.capPacks || 0, short: short, need: need, byOther: byOther, hasGroup: t.hasGroup, packs: t.packs, all: t.all, other: t.other };
  }

  /* ── 자체 검증 (콘솔에서 YD_CHECK() 실행) ── */
  const ydStatus = { version: '3.226', page: location.pathname, features: {} };
  function ydMark(key, ok, note) {
    ydStatus.features[key] = { ok: !!ok, note: note || '' };
  }
  window.YD_CHECK = function() {
    try {
      console.table(ydStatus.features);
    } catch (err) {
      console.log(ydStatus);
    }
    return ydStatus;
  };

  /* v3.170: 옵션 도크 '보이는 화면' 맞춤 — 자동 감지.
     일부 휴대폰 브라우저는 position:fixed의 바닥을 하단 도구막대 아래(보이지 않는 곳)로 잡는다.
     → #yd-bs-root(inset:0) 바닥에 붙은 '리뷰보기·옵션 보기' 도크가 통째로 가려짐(대표 제보 10/1, 675 상세).
     숨은 측정 상자(루트와 같은 inset:0 + 100dvh)의 바닥과 visualViewport(실제로 보이는 영역) 바닥을 비교해
     6px 넘게 어긋날 때만 루트를 보이는 영역에 맞춘다(.yd-vv-fit). 정상 기기는 기존 동작 그대로.
     제외: 입력칸 편집 중(키보드), 손가락 확대(scale>1). 끄기 ?yd_vvfit=0 / 강제 ?yd_vvfit=force / 상태 window.__ydVvFit */
  function fitRootToVisibleViewport(root) {
    var mode = (location.search.match(/[?&]yd_vvfit=([^&#]*)/) || [])[1] || '';
    if (mode === '0') { ydMark('vvFit', true, 'off(?yd_vvfit=0)'); return; }
    var vv = window.visualViewport;
    if (!vv || !root) { ydMark('vvFit', true, 'visualViewport 없음'); return; }
    var probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;inset:0;width:0;height:100dvh;visibility:hidden;pointer-events:none;z-index:-1;';
    document.documentElement.appendChild(probe);
    var state = { active: false, gap: 0, checks: 0, hits: 0, mode: mode || 'auto' };
    window.__ydVvFit = state;
    var raf = 0;
    var editing = function() {
      var a = document.activeElement;
      return !!(a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)));
    };
    var apply = function() {
      raf = 0;
      state.checks += 1;
      var vh = vv.height, vt = vv.offsetTop;
      var gap = Math.round(probe.getBoundingClientRect().bottom - (vt + vh));
      var usable = vv.scale <= 1.01 && vh > 200 && !editing();
      var want = mode === 'force' || (usable && (gap > 6 || (state.active && gap > 2)));
      state.gap = gap;
      if (want) {
        root.style.setProperty('--yd-vv-top', Math.max(0, Math.round(vt)) + 'px');
        root.style.setProperty('--yd-vv-h', Math.round(vh) + 'px');
        if (!state.active) { state.active = true; state.hits += 1; root.classList.add('yd-vv-fit'); }
      } else if (state.active) {
        state.active = false;
        root.classList.remove('yd-vv-fit');
      }
      ydMark('vvFit', true, (state.active ? 'ON' : 'off') + ' gap=' + gap);
    };
    var queue = function() { if (!raf) raf = window.requestAnimationFrame(apply); };
    vv.addEventListener('resize', queue);
    vv.addEventListener('scroll', queue);
    window.addEventListener('resize', queue);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('orientationchange', queue);
    window.addEventListener('pageshow', queue);
    document.addEventListener('visibilitychange', queue);
    document.addEventListener('focusout', queue);
    window.setInterval(function() { if (!document.hidden) queue(); }, 1000);
    queue();
  }

  function qs(sel, root) {
    return (root || document).querySelector(sel);
  }

  function qsa(sel, root) {
    return Array.from((root || document).querySelectorAll(sel));
  }

  function pageIs(pathPart) {
    return location.pathname.indexOf(pathPart) !== -1;
  }

  /* 아임웹 옵션 항목 찾기 (2026-11-16 수리).
     옛 구조: <a class="_requireOption" onclick="SITE_SHOP_DETAIL.selectRequireOption(…)">
     새 구조(11/16 휴대폰 화면·일부 상품에서 확인): <div class="tabled" onclick="…selectRequireOption(…)"><div class="table-cell"><a class="_requireOption">
     → 누르는 표식(onclick)이 a에 있든 바깥 div에 있든 옵션 이름·가격이 든 a를 돌려준다. a.click()은 바깥 div까지 올라가 그대로 선택된다.
     kind: 'Require' | 'Optional' | 없으면 둘 다. prefix: '#prod_options ' 처럼 앞에 붙일 범위(없으면 '') */
  function ydOptSel(prefix, kind) {
    var kinds = kind ? [kind] : ['Require', 'Optional'];
    var out = [];
    kinds.forEach(function(k) {
      var at = '[onclick*="select' + k + 'Option"]';
      out.push((prefix || '') + 'a' + at);
      out.push((prefix || '') + ':not(a)' + at + ' a');
    });
    return out.join(', ');
  }
  function ydOptOnclick(a) {
    if (!a) return '';
    var own = a.getAttribute('onclick');
    if (own) return own;
    var host = a.closest ? a.closest('[onclick*="Option"]') : null;
    return host ? (host.getAttribute('onclick') || '') : '';
  }

  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
      return;
    }
    fn();
  }

  function stopEvent(e) {
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === 'function') {
      e.stopImmediatePropagation();
    }
  }

  /* 가입 선택 화면 링크에 현재 페이지 back_url 부착 (2026-12-22, 고객 서정원 건: 상단 띠지 3초 회원가입 뒤 상품으로 못 돌아옴) */
  function ydJoinBackHref(href) {
    try {
      if (!href || href.indexOf('back_url=') !== -1) { return href; }
      var here = window.location.pathname + window.location.search;
      if (/^\/(login|site_join|oauth)/.test(window.location.pathname)) { return href; }
      return href + (href.indexOf('?') === -1 ? '?' : '&') + 'back_url=' + encodeURIComponent(window.btoa(here));
    } catch (err) { return href; }
  }

  /* ═══ 상단 띠지 회원가입 vs 카카오채널 A/B 실험 (2026-08-17) ═══
     - 비회원만 실험에 포함: 기존 회원에게 회원가입 안을 노출하지 않는다.
     - 브라우저별 A/B 50:50 최초 배정 후 localStorage로 고정한다.
     - 검증 쿼리 강제값은 계측하지 않아 운영 집계를 오염시키지 않는다. */
  function bindTopBannerExperiment() {
    const exp = CONFIG.TOP_BANNER_AB;
    let impressionFired = false;
    let assignment = null;

    function previewVariant() {
      try {
        const value = new URLSearchParams(location.search).get(exp.previewParam);
        return value && exp.variants[String(value).toUpperCase()] ? String(value).toUpperCase() : '';
      } catch (err) {
        return '';
      }
    }

    function storedVariant() {
      try {
        const value = window.localStorage.getItem(exp.storageKey);
        return value && exp.variants[value] ? value : '';
      } catch (err) {
        return '';
      }
    }

    function randomVariant() {
      try {
        if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
          const value = new Uint32Array(1);
          window.crypto.getRandomValues(value);
          return value[0] % 2 === 0 ? 'A' : 'B';
        }
      } catch (err) {}
      return Math.random() < 0.5 ? 'A' : 'B';
    }

    function resolveAssignment() {
      if (assignment) {
        return assignment;
      }
      const preview = previewVariant();
      if (preview) {
        assignment = { variant: preview, preview: true };
        return assignment;
      }
      /* 실험 종료(2026-08-31 소유자 확정): 관측 우세안 B의 문구를 운영안으로 고정한다.
         실제 혜택은 회원가입 뒤 자동발행되는 18,000원 가입쿠폰 5종이며,
         과거 친구추가 다운로드 쿠폰 5종은 계속 숨긴다. */
      assignment = { variant: 'B', preview: false };
      return assignment;
    }

    function analyticsEvent(name, variant, config) {
      const params = {
        experiment_id: exp.experimentId,
        variant_id: variant,
        exp_variant_string: 'yundiet-' + exp.experimentId + '-' + variant,
        experiment_surface: 'top_banner',
        destination_type: config.destinationType,
        transport_type: 'beacon'
      };
      try {
        if (typeof window.gtag === 'function') {
          window.gtag('event', name, params);
        } else {
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push(Object.assign({ event: name }, params));
        }
        return true;
      } catch (err) {
        return false;
      }
    }

    function render() {
      const preview = previewVariant();
      if (!preview && !isGuestUser()) {
        ydMark('topBannerExperiment', true, '회원 제외 · 기존 카카오채널 띠지 유지');
        return;
      }

      const links = qsa(exp.selector);
      if (!links.length) {
        ydMark('topBannerExperiment', false, '대상 띠지 위젯 미발견');
        return;
      }

      const resolved = resolveAssignment();
      const variant = resolved.variant;
      const config = exp.variants[variant];
      links.forEach(function(link) {
        if (link.textContent !== config.copy) {
          link.textContent = config.copy;
        }
        /* 2026-12-22 수리: 가입 뒤 보던 페이지로 돌아오게 back_url 부착(없으면 가입 후 마이페이지 등 기본 화면으로 떨어져 구매가 끊김) */
        var joinHref = ydJoinBackHref(config.href);
        if (link.getAttribute('href') !== joinHref) {
          link.setAttribute('href', joinHref);
        }
        link.setAttribute('data-yd-top-banner-experiment', exp.experimentId);
        link.setAttribute('data-yd-top-banner-variant', variant);
        link.setAttribute('aria-label', config.copy);

        if (link.getAttribute('data-yd-top-banner-ab-bound') !== 'true') {
          link.setAttribute('data-yd-top-banner-ab-bound', 'true');
          link.addEventListener('click', function() {
            if (!resolved.preview) {
              analyticsEvent('yd_tb_' + variant.toLowerCase() + '_click', variant, config);
            }
          });
        }
      });

      if (!impressionFired && !resolved.preview) {
        impressionFired = analyticsEvent('yd_tb_' + variant.toLowerCase() + '_view', variant, config);
      }

      window.YD_TOP_BANNER_AB = {
        experimentId: exp.experimentId,
        variant: variant,
        preview: resolved.preview,
        audience: preview ? 'preview' : 'guest',
        copy: config.copy,
        href: config.href,
        impressionFired: impressionFired
      };
      ydMark('topBannerExperiment', true,
        variant + '안 · ' + (resolved.preview ? '검증 미계측' : '비회원 계측'));
    }

    render();
    ensureObserver('topBannerExperiment', render);
  }

  /* ── 공유 MutationObserver 1개 + 100ms 디바운스 ── */
  const observerCallbacks = {};
  const observerState = { scheduled: false, pending: [], instance: null };

  function ensureObserver(key, fn) {
    if (observerCallbacks[key]) {
      return;
    }
    observerCallbacks[key] = fn;

    if (observerState.instance) {
      return;
    }

    observerState.instance = new MutationObserver(function(mutations) {
      observerState.pending = observerState.pending.concat(mutations);
      if (observerState.scheduled) {
        return;
      }
      observerState.scheduled = true;
      window.setTimeout(function() {
        observerState.scheduled = false;
        const batch = observerState.pending;
        observerState.pending = [];
        Object.keys(observerCallbacks).forEach(function(k) {
          try {
            observerCallbacks[k](batch);
          } catch (err) {
            /* 콜백 오류 격리 */
          }
        });
      }, 100);
    });
    observerState.instance.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /* 모바일 헤더의 60x30 썸네일을 동일 로고의 Retina 대응 원본으로 교체 */
  function bindHeaderLogoResolution() {
    const highResolutionLogo = 'https://cdn.imweb.me/thumbnail/20250523/87954525425e9.png';
    const selector = '#doz_header_wrap .inline_widget.logo img.normal_logo, #doz_header_wrap .inline_widget.logo img.scroll_logo';

    function upgrade() {
      const logos = qsa(selector);
      logos.forEach(function(img) {
        if (img.getAttribute('src') !== highResolutionLogo) {
          img.setAttribute('src', highResolutionLogo);
        }
        if (img.hasAttribute('data-src')) {
          img.setAttribute('data-src', highResolutionLogo);
        }
        if (img.hasAttribute('srcset')) {
          img.removeAttribute('srcset');
        }
        img.setAttribute('data-yd-logo-resolution', '363x180');
      });
      ydMark('headerLogoResolution', logos.length > 0,
        logos.length ? '고해상도 363x180 원본 적용 · 표시 크기 유지' : '헤더 로고 미발견');
    }

    upgrade();
    ensureObserver('headerLogoResolution', upgrade);
  }

  function isProductDetailPage() {
    return /\/shop_view/.test(location.pathname) || location.search.indexOf('idx=') !== -1;
  }

  const PURE_PROTEIN_NO_SHIP_GAUGE_IDS = new Set(['1125', '1214', '1233', '1235', '1242', '1246']);
  const DANBAEKBAP_HIDE_COUPON_IDS = new Set(['672', '675', '1264', '1265', '1266']);
  const PURE_PROTEIN_COUPON_LABELS = {
    '1125': '[순수단백 3세트] 한돈스테이크 무료배송',
    '1214': '[순수단백 3세트] 단백 직화 불고기 무료배송',
    '1233': '[순수단백 3세트] 단백 제육 고추장맛 무료배송',
    '1235': '[순수단백 3세트] 단백 제육 쌈장맛 무료배송',
    '1242': '[순수단백 3세트] 스팀 닭가슴살 무료배송',
    '1246': '[순수단백 3세트] 돈다리살 고추장맛 무료배송'
  };
  const PURE_PROTEIN_COUPON_CODES = {
    '1125': 'c20260817fc5bb105c440d',
    '1214': 'c202608175c5ddf30ea17e',
    '1233': 'c202608179025c3ef98627',
    '1235': 'c202608170df82d164cb07',
    '1242': 'c2026081701cf3e1a233be',
    '1246': 'c202608176c4d225051240'
  };

  function currentProductIdx() {
    return new URLSearchParams(location.search).get('idx') || '';
  }

  /* 공동구매 전용 상품: 배송 템플릿이 무료배송이라 9만원 진행바가 오해를 부른다 (알약빌더 공구 1261, 2026-09-27) */
  const GROUPBUY_FREE_SHIP_IDS = new Set(['1261', '1300']);
  function isPureProteinNoShipGaugeProduct() {
    return isProductDetailPage() && (PURE_PROTEIN_NO_SHIP_GAUGE_IDS.has(currentProductIdx()) || GROUPBUY_FREE_SHIP_IDS.has(currentProductIdx()));
  }

  function isDanbaekbapCouponHiddenProduct() {
    return isProductDetailPage() && DANBAEKBAP_HIDE_COUPON_IDS.has(currentProductIdx());
  }

  function isPaymentCompletePage() {
    return /\/shop_payment_complete/.test(location.pathname);
  }

  function isCheckoutPage() {
    return /\/shop_payment/.test(location.pathname) || /\/order/.test(location.pathname);
  }

  function isCartPage() {
    return /\/shop_cart/.test(location.pathname);
  }

  function isHomePage() {
    /* /main = 모바일 하단 탭 '홈' 버튼의 랜딩 경로(홈과 동일 구성) — v3.45에서 추가 */
    const p = location.pathname.replace(/\/+$/, '').toLowerCase();
    return p === '' || p === '/index' || p === '/home' || p === '/main';
  }

  function isWholesalePage() {
    return location.pathname.replace(/\/+$/, '').toLowerCase() === '/wholesale';
  }

  /* 상품 목록 진열 순서 보정 (2026-10-20 대표 지시) — 아임웹 새 관리자에는 진열 순서를 바꾸는 기능이 없고
     새로 진열한 상품이 목록 맨 앞에 붙는다(전체 상품 공통 순서). 단백밥(672·675)이 맨 앞, 밥도감(1262)은 그 바로 뒤(3번째).
     같은 목록 안에서 기준 상품(675, 없으면 672) 바로 뒤로만 옮긴다. 끄기 ?yd_order=0 */
  const LIST_ORDER_AFTER = { '1262': ['675', '672'] };
  function listCardIdx(card) {
    try { return String(JSON.parse(card.getAttribute('data-product-properties') || '{}').idx || ''); } catch (err) { return ''; }
  }
  function applyListOrder() {
    if (new URLSearchParams(location.search).get('yd_order') === '0') { ydMark('listOrder', true, 'off(?yd_order=0)'); return; }
    let moved = 0;
    Object.keys(LIST_ORDER_AFTER).forEach(function(idx) {
      qsa('.shop-item._shop_item').forEach(function(card) {
        if (listCardIdx(card) !== idx || !card.parentElement) return;
        const sibs = Array.prototype.slice.call(card.parentElement.children);
        let anchor = null;
        LIST_ORDER_AFTER[idx].some(function(a) {
          anchor = sibs.find(function(s) { return s !== card && listCardIdx(s) === a; }) || null;
          return !!anchor;
        });
        if (anchor && anchor.nextElementSibling !== card) { anchor.after(card); moved++; }
      });
    });
    ydMark('listOrder', true, 'moved=' + moved);
  }

  function applyWholesalePageFixes() {
    if (!isWholesalePage()) {
      return;
    }

    document.documentElement.classList.add('yd-wholesale-page');

    qsa('.option_badge').forEach(function(badge) {
      const match = badge.textContent.trim().match(/^(100g|1팩)(?:당)?\s*([0-9,]+)원$/);
      if (!match) {
        return;
      }
      const amount = String(Number(match[2].replace(/,/g, ''))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      const label = match[1] + '당 ' + amount + '원';
      if (badge.textContent !== label) {
        badge.textContent = label;
      }
      badge.setAttribute('data-yd-wholesale-unit-badge', '');
    });

    const formUrl = 'https://naver.me/5W9uV6OC';
    const heroSelector = '#s20251029368218a9f271d, #s202510297c0ef98f0e934';
    qsa(heroSelector + ' a.visual_link').forEach(function(link) {
      if (link.getAttribute('href') !== formUrl) {
        link.setAttribute('href', formUrl);
      }
      if (link.getAttribute('aria-label') !== '윤식단 공동구매 신청하기') {
        link.setAttribute('aria-label', '윤식단 공동구매 신청하기');
      }
    });

    qsa(heroSelector + ' .item.holder.section').forEach(function(item) {
      if (qs('a.visual_link', item)) {
        return;
      }
      const link = document.createElement('a');
      link.className = 'visual_link yd-wholesale-cta-fix';
      link.href = formUrl;
      link.setAttribute('aria-label', '윤식단 공동구매 신청하기');
      link.style.cssText = 'position:absolute;inset:0;display:block;z-index:3;';
      item.appendChild(link);
    });

    const savingCopy = {
      '1098': { text: '센터 회원 특별가 · 9% 혜택' },
      '1111': { text: '센터 회원 특별가 · 8% 혜택' },
      '1108': { text: '센터 회원 특별가 · 21% 혜택' },
      '1101': { text: '센터 회원 전용 대용량가' },
      '1106': { text: '센터 회원 특별가 · 10% 혜택' },
      '1221': { text: '센터 회원 특별가 · 3% 혜택' },
      '1252': { text: '센터 회원 특별가 · 3% 혜택' },
      '1220': { text: '센터 회원 전용 구성', neutral: true },
      '1222': { text: '센터 회원 전용 구성', neutral: true }
    };
    const unitPriceCopy = {
      '1108': '100g당 1,090원부터',
      '1101': '100g당 1,130원부터',
      '1106': '100g당 1,390원부터',
      '1221': '100g당 1,915원부터',
      '1252': '100g당 1,967원부터',
      '1222': '100g당 1,995원부터',
      '1253': '100g당 1,670원부터'
    };
    const wholesaleOrder = ['1098', '1111', '1108', '1101', '1106', '1221', '1220', '1253', '1252', '1222'];
    const wholesaleRank = new Map(wholesaleOrder.map(function(idx, rank) { return [idx, rank]; }));
    const cardsByParent = new Map();

    qsa('.shop-item').forEach(function(card) {
      let idx = '';
      try {
        const props = JSON.parse(card.getAttribute('data-product-properties') || '{}');
        idx = String(props.idx || '');
      } catch (err) {}

      if (wholesaleRank.has(idx) && card.parentElement) {
        const group = cardsByParent.get(card.parentElement) || [];
        group.push({ card: card, idx: idx });
        cardsByParent.set(card.parentElement, group);
      }

      const compare = savingCopy[idx];
      const detail = qs('.item-pay-detail', card);
      if (compare && detail) {
        let saving = qs('[data-yd-wholesale-saving]', detail);
        if (!saving) {
          saving = document.createElement('p');
          saving.className = 'yd-wholesale-saving';
          saving.setAttribute('data-yd-wholesale-saving', idx);
          detail.appendChild(saving);
        }
        saving.classList.toggle('is-neutral', !!compare.neutral);
        if (saving.textContent !== compare.text) {
          saving.textContent = compare.text;
        }
      }

      const unitPrice = unitPriceCopy[idx];
      if (unitPrice && detail) {
        qsa(':scope > .sale_price, :scope > .special-sale-wrap, :scope > .pay', detail).forEach(function(el) {
          if (el.style.display !== 'none') {
            el.style.display = 'none';
          }
          el.setAttribute('data-yd-wholesale-total-price-source', '');
        });
        qsa('[data-yd-discount-display="root"]', detail).forEach(function(el) {
          if (el.style.display !== 'none') {
            el.style.display = 'none';
          }
          el.setAttribute('data-yd-wholesale-total-price-source', '');
        });
        let row = qs('[data-yd-wholesale-unit-price]', detail);
        if (!row) {
          row = document.createElement('p');
          row.className = 'yd-wholesale-unit-price';
          row.setAttribute('data-yd-wholesale-unit-price', idx);
          detail.insertBefore(row, detail.firstChild);
        }
        if (row.textContent !== unitPrice) {
          row.textContent = unitPrice;
        }
      }

      if (idx !== '1220') {
        return;
      }

      if (!detail) {
        return;
      }
      qsa('[data-yd-discount-display="root"]', detail).forEach(function(el) { el.remove(); });
      const source = qs('p.pay', detail);
      if (source && source.textContent.replace(/[^0-9]/g, '') === '0') {
        source.style.display = 'none';
        source.setAttribute('data-yd-wholesale-price-source', '');
      }
      if (!qs('[data-yd-wholesale-price]', detail)) {
        const price = document.createElement('p');
        price.className = 'no-margin yd-wholesale-balancy-price';
        price.setAttribute('data-yd-wholesale-price', '');
        price.innerHTML = '<span style="font-size:12px;color:#666;margin-right:6px;">4팩 체험가</span><strong style="font-size:16px;color:#2a341e;">9,800원부터</strong>';
        detail.insertBefore(price, source || detail.firstChild);
      }
    });

    cardsByParent.forEach(function(group, parent) {
      const desired = group.slice().sort(function(a, b) {
        return wholesaleRank.get(a.idx) - wholesaleRank.get(b.idx);
      });
      const currentKey = group.map(function(item) { return item.idx; }).join(',');
      const desiredKey = desired.map(function(item) { return item.idx; }).join(',');
      if (currentKey !== desiredKey) {
        desired.forEach(function(item) { parent.appendChild(item.card); });
      }
    });

    if (isProductDetailPage() && new URLSearchParams(location.search).get('idx') === '1220') {
      const root = qs('.pay_detail');
      const current = root && qs('.real_price', root);
      const currentValue = current ? current.textContent.replace(/[^0-9]/g, '') : '';
      if (root && currentValue === '0') {
        qsa('[data-yd-discount-display="root"]', root).forEach(function(el) { el.remove(); });
        const holder = current.closest('.holder');
        if (holder) {
          holder.style.display = 'none';
          holder.setAttribute('data-yd-wholesale-price-source', '');
        }
        if (!qs('[data-yd-wholesale-price]', root)) {
          const row = document.createElement('div');
          row.className = 'holder table-row';
          row.setAttribute('data-yd-wholesale-price', '');
          row.innerHTML = '<span style="font-size:13px;color:#666;margin-right:8px;">4팩 체험가</span><strong class="real_price">9,800원부터</strong>';
          root.insertBefore(row, root.firstChild);
        }
      }
    }

    ydMark('wholesalePageFixes', true, 'PC 가로 스크롤·밸런시 0원·모바일 CTA 보정');
  }

  function isGuestUser() {
    return !!qs('.member-info.guest');
  }

  function getHeaderOffsetPx() {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--site-header-height').trim();
    const n = parseFloat(v);
    return isNaN(n) ? 0 : n;
  }

  /* ═══ 판매가 전환 후 네이티브 할인 표시 재현 ═══
     CDN 맵 + 네이티브 할인 부재 + 현재 판매가 일치의 3중 가드.
     네이티브 클래스는 DOM에만 재사용하며 공용 클래스 CSS는 추가하지 않는다. */
  function bindDiscountDisplay() {
    const warnedMismatches = new Set();
    let mapPromise = null;

    function fetchMapOnce() {
      if (mapPromise) {
        return mapPromise;
      }
      mapPromise = fetch(CONFIG.DISCOUNT_MAP_URL + '?v=' + encodeURIComponent(ydStatus.version), {
        cache: 'force-cache',
        credentials: 'omit'
      }).then(function(res) {
        if (!res.ok) {
          throw new Error('discount map HTTP ' + res.status);
        }
        return res.json();
      }).then(function(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
          throw new Error('discount map schema');
        }
        Object.keys(raw).forEach(function(idx) {
          const row = raw[idx];
          if (!/^\d+$/.test(idx) || !row ||
              !Number.isInteger(row.org) || !Number.isInteger(row.sale) || !Number.isInteger(row.pct) ||
              row.org < 0 || row.sale < 0 || row.pct < 0 || row.pct > 100) {
            throw new Error('discount map row ' + idx);
          }
        });
        return raw;
      }).catch(function() {
        return null;
      });
      return mapPromise;
    }

    function parseWon(text) {
      const digits = String(text || '').replace(/[^0-9]/g, '');
      return digits === '' ? null : Number(digits);
    }

    function money(value) {
      return Number(value).toLocaleString('ko-KR') + '원';
    }

    function hasNativeDiscount(root) {
      return qsa('.sale_price, .sale_percentage, .special-sale-wrap', root).some(function(el) {
        return !el.closest('[data-yd-discount-display]');
      });
    }

    function warnMismatchOnce(surface, idx, actual, expected) {
      const key = surface + ':' + idx;
      if (warnedMismatches.has(key)) {
        return;
      }
      warnedMismatches.add(key);
      console.warn('[YD price-display] 상품 ' + idx + ' ' + surface +
        ' 표시가 불일치 — 현재 ' + actual + '원 / 맵 ' + expected + '원 (렌더 생략)');
    }

    function hideSource(el) {
      el.setAttribute('data-yd-discount-source-hidden', '');
      el.setAttribute('data-yd-discount-source-display', el.style.display || '');
      el.style.display = 'none';
    }

    function restoreSources(root) {
      qsa('[data-yd-discount-source-hidden]', root).forEach(function(el) {
        const previous = el.getAttribute('data-yd-discount-source-display') || '';
        if (previous) {
          el.style.display = previous;
        } else {
          el.style.removeProperty('display');
        }
        el.removeAttribute('data-yd-discount-source-hidden');
        el.removeAttribute('data-yd-discount-source-display');
      });
    }

    function removeCustom(root) {
      qsa('[data-yd-discount-display="root"]', root).forEach(function(el) { el.remove(); });
      restoreSources(root);
    }

    function patchDetail(map) {
      if (!isProductDetailPage()) {
        return;
      }
      const idx = new URLSearchParams(location.search).get('idx');
      const row = idx && map[idx];
      const root = qs('.pay_detail');
      if (!row || !root) {
        return;
      }

      if (hasNativeDiscount(root)) {
        if (qs('[data-yd-discount-display="root"]', root)) {
          removeCustom(root);
        }
        return;
      }
      if (qs('[data-yd-discount-display="root"]', root)) {
        return;
      }

      const current = qs('.real_price', root);
      const currentHolder = current && current.closest('.holder');
      const actual = current ? parseWon(current.textContent) : null;
      if (actual === null || actual !== row.sale) {
        if (actual !== null) {
          warnMismatchOnce('detail', idx, actual, row.sale);
        }
        return;
      }
      if (!currentHolder || currentHolder.parentElement !== root) {
        return;
      }

      const orgHolder = document.createElement('div');
      orgHolder.className = 'holder table-row';
      orgHolder.setAttribute('data-yd-discount-display', 'root');
      const org = document.createElement('span');
      org.className = 'sale_price pay_number';
      org.textContent = money(row.org);
      orgHolder.appendChild(org);

      const saleHolder = document.createElement('div');
      saleHolder.className = 'holder table-row';
      saleHolder.setAttribute('data-yd-discount-display', 'root');
      const pct = document.createElement('span');
      pct.className = 'sale_percentage';
      pct.textContent = row.pct + '%';
      const sale = document.createElement('span');
      sale.className = 'real_price';
      sale.textContent = money(row.sale);
      saleHolder.appendChild(pct);
      saleHolder.appendChild(sale);

      hideSource(currentHolder);
      root.insertBefore(orgHolder, currentHolder);
      const share = qs('.comment_num_warp', root);
      if (share && share.parentElement === root) {
        share.insertAdjacentElement('afterend', saleHolder);
      } else {
        currentHolder.insertAdjacentElement('afterend', saleHolder);
      }
    }

    function cardIdx(card) {
      try {
        const props = JSON.parse(card.getAttribute('data-product-properties') || '{}');
        if (props.idx !== undefined && props.idx !== null) {
          return String(props.idx);
        }
      } catch (err) {}
      const link = qs('a[href*="idx="]', card);
      if (!link) {
        return '';
      }
      try {
        return new URL(link.href, location.href).searchParams.get('idx') || '';
      } catch (err) {
        return '';
      }
    }

    function patchCardPrice(current, idx, row) {
      const area = current && current.parentElement;
      if (!area || current.closest('[data-yd-discount-display]') ||
          current.closest('.special-sale-wrap')) {
        return;
      }
      if (hasNativeDiscount(area)) {
        if (qs('[data-yd-discount-display="root"]', area)) {
          removeCustom(area);
        }
        return;
      }
      if (qs('[data-yd-discount-display="root"]', area)) {
        return;
      }
      const actual = current ? parseWon(current.textContent) : null;
      if (actual === null || actual !== row.sale) {
        if (actual !== null) {
          warnMismatchOnce('card', idx, actual, row.sale);
        }
        return;
      }

      const org = document.createElement('p');
      org.className = 'sale_price no-margin body_font_color_50';
      org.style.opacity = '1';
      org.setAttribute('data-yd-discount-display', 'root');
      org.textContent = money(row.org);

      const saleWrap = document.createElement('p');
      saleWrap.className = 'no-margin special-sale-wrap';
      saleWrap.setAttribute('data-yd-discount-display', 'root');
      const pct = document.createElement('span');
      pct.className = 'sale_percentage';
      pct.textContent = row.pct + '%';
      const sale = document.createElement('span');
      sale.className = 'pay';
      sale.style.cssText = 'font-weight:bold; font-size:16px; color:#2a341e';
      sale.textContent = money(row.sale);
      saleWrap.appendChild(pct);
      saleWrap.appendChild(sale);

      hideSource(current);
      area.insertBefore(org, current);
      area.insertBefore(saleWrap, current);
    }

    function patchCards(map) {
      qsa('.shop-item._shop_item[data-product-properties]').forEach(function(card) {
        const idx = cardIdx(card);
        const row = idx && map[idx];
        if (!row) {
          return;
        }
        qsa('.pay', card).forEach(function(current) {
          patchCardPrice(current, idx, row);
        });
      });
    }

    fetchMapOnce().then(function(map) {
      if (!map) {
        return;
      }
      function run() {
        patchDetail(map);
        patchCards(map);
      }
      run();
      ensureObserver('discountDisplay', run);
      ydMark('discountDisplay', true, 'CDN 맵 ' + Object.keys(map).length + '개 + 네이티브/판매가 가드');
    });
  }

  /* ── 팝업 열림 중 뒷페이지 스크롤 잠금 ── */
  function lockBodyScroll() {
    if (document.body.dataset.ydScrollLock !== undefined) {
      return;
    }
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    document.body.dataset.ydScrollLock = String(y);
    document.body.style.position = 'fixed';
    document.body.style.top = -y + 'px';
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
  }

  function unlockBodyScroll() {
    const stored = document.body.dataset.ydScrollLock;
    if (stored === undefined) {
      return;
    }
    delete document.body.dataset.ydScrollLock;
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    document.body.style.overflow = '';
    window.scrollTo(0, parseInt(stored, 10) || 0);
  }

  /* ═══ 상품 옵션 목록 유지 ═══ */
  const optionKeepState = { idx: -1, until: 0 };

  function enforceOptionOpen() {
    if (optionKeepState.idx < 0 || Date.now() > optionKeepState.until) {
      return;
    }
    const wraps = qsa('._form_select_wrap');
    const target = wraps[optionKeepState.idx];
    if (target && !target.classList.contains('open')) {
      target.classList.add('open');
    }
  }

  function bindOptionKeepOpen() {
    document.addEventListener('click', function(e) {
      const optionLink = e.target.closest('._form_select_wrap .dropdown-menu a');
      if (!optionLink) {
        optionKeepState.until = 0;
        return;
      }
      const wrap = optionLink.closest('._form_select_wrap');
      if (!wrap) {
        return;
      }

      optionKeepState.idx = qsa('._form_select_wrap').indexOf(wrap);
      optionKeepState.until = Date.now() + 2000;

      if (!wrap.classList.contains('open')) {
        wrap.classList.add('open');
      }
    }, false);

    window.setInterval(enforceOptionOpen, 150);
    ensureObserver('optionKeepOpen', enforceOptionOpen);
    ydMark('optionKeepOpen', true, '2초 유지창 + 재생성 대응');
  }

  /* ═══ 무료배송 안내를 장바구니 기준으로 보정 ═══ */
  function bindCartAwareFreeShip() {
    if (!isProductDetailPage()) {
      return;
    }

    if (isPureProteinNoShipGaugeProduct()) {
      document.documentElement.classList.add('yd-pure-protein-no-ship-gauge');
      ydMark('cartAwareFreeShip', true, '순수단백 쿠폰 대상 상품은 배송비 게이지 비노출');
      return;
    }

    let cartBase = null;

    function refreshCartBase() {
      fetch(CONFIG.CART_API, { credentials: 'same-origin' })
        .then(function(r) { return r.json(); })
        .then(function(j) {
          const s = j && j.data && j.data.cart_price_summary;
          cartBase = s
            ? Math.max(0, (parseInt(s.product_price, 10) || 0) - (parseInt(s.total_discount_price, 10) || 0))
            : 0;
        })
        .catch(function() {});
    }

    function collectRoots() {
      const roots = [document];
      function walk(root) {
        root.querySelectorAll('*').forEach(function(el) {
          if (el.tagName.indexOf('-') !== -1 && el.shadowRoot) {
            roots.push(el.shadowRoot);
            walk(el.shadowRoot);
          }
        });
      }
      walk(document);
      return roots;
    }

    function syncBar(el, root, remain) {
      const pct = Math.max(0, Math.min(100,
        Math.round(((CONFIG.FREE_SHIP_THRESHOLD - remain) / CONFIG.FREE_SHIP_THRESHOLD) * 100)
      ));

      function setBar(b) {
        if (b.style.width !== pct + '%') {
          b.style.width = pct + '%';
        }
      }

      if (root !== document) {
        root.querySelectorAll('div, span').forEach(function(b) {
          const w = b.style && b.style.width;
          if (w && /%$/.test(w)) {
            setBar(b);
          }
        });
        return;
      }

      let scope = el.parentElement;
      for (let i = 0; i < 3 && scope; i += 1) {
        const bars = Array.from(scope.querySelectorAll('div, span')).filter(function(b) {
          const w = b.style && b.style.width;
          return w && /%$/.test(w) && !b.contains(el) && b.offsetHeight > 0 && b.offsetHeight <= 14;
        });
        if (bars.length) {
          bars.forEach(setBar);
          return;
        }
        scope = scope.parentElement;
      }
    }

    function applyAmount(el, sibling, shown, isWhole) {
      let orig;
      if (el.dataset.ydWritten !== undefined && parseInt(el.dataset.ydWritten, 10) === shown) {
        orig = parseInt(el.dataset.ydOrig, 10);
      } else {
        orig = shown;
        el.dataset.ydOrig = String(orig);
      }

      const remain = Math.max(0, orig - cartBase);

      if (remain > 0) {
        const want = isWhole
          ? remain.toLocaleString() + '원 더 주문하면 무료배송'
          : remain.toLocaleString() + '원';
        if ((el.textContent || '').replace(/\s+/g, ' ').trim() !== want) {
          el.textContent = want;
        }
        el.dataset.ydWritten = String(remain);
        if (sibling && sibling.style.display === 'none') {
          sibling.style.display = '';
        }
      } else {
        if ((el.textContent || '').trim() !== CONFIG.FREE_SHIP_DONE_TEXT) {
          el.textContent = CONFIG.FREE_SHIP_DONE_TEXT;
        }
        el.dataset.ydWritten = '0';
        if (sibling && sibling.style.display !== 'none') {
          sibling.style.display = 'none';
        }
      }
      return remain;
    }

    function patchFreeShip() {
      if (cartBase === null || cartBase <= 0) {
        return;
      }

      let patched = 0;
      collectRoots().forEach(function(root) {
        root.querySelectorAll('p, span, div, strong').forEach(function(el) {
          const t = (el.textContent || '').replace(/\s+/g, ' ').trim();

          if (el.children.length === 0) {
            const mAmt = t.match(/^([\d,]+)원$/);
            if (mAmt) {
              const next = el.nextElementSibling;
              if (next && /더 주문하면 무료\s?배송/.test(next.textContent || '')) {
                const remain = applyAmount(el, next, parseInt(mAmt[1].replace(/,/g, ''), 10), false);
                syncBar(el, root, remain);
                patched += 1;
              }
              return;
            }
            if (t === CONFIG.FREE_SHIP_DONE_TEXT && el.dataset.ydOrig) {
              const orig = parseInt(el.dataset.ydOrig, 10);
              const remain = Math.max(0, orig - cartBase);
              if (remain > 0) {
                const isWhole = el.dataset.ydWhole === '1';
                el.textContent = isWhole
                  ? remain.toLocaleString() + '원 더 주문하면 무료배송'
                  : remain.toLocaleString() + '원';
                el.dataset.ydWritten = String(remain);
                const sib = el.nextElementSibling;
                if (!isWhole && sib) {
                  sib.style.display = '';
                }
              }
              syncBar(el, root, remain);
              patched += 1;
              return;
            }
          }

          if (el.children.length <= 3) {
            const mWhole = t.match(/^([\d,]+)원 더 주문하면 무료\s?배송$/);
            if (mWhole) {
              const childSame = Array.from(el.children).some(function(c) {
                return /더 주문하면 무료\s?배송/.test(c.textContent || '');
              });
              if (childSame) {
                return;
              }
              el.dataset.ydWhole = '1';
              const remain = applyAmount(el, null, parseInt(mWhole[1].replace(/,/g, ''), 10), true);
              syncBar(el, root, remain);
              patched += 1;
            }
          }
        });
      });

      if (patched > 0) {
        ydMark('cartAwareFreeShip', true, '보정 ' + patched + '건 (장바구니 ' + cartBase.toLocaleString() + '원 반영)');
      }
    }

    refreshCartBase();
    window.setInterval(refreshCartBase, 10000);

    document.addEventListener('click', function(e) {
      if (e.target.closest('a._btn_cart, .btn.cart, .defualt-cart')) {
        window.setTimeout(refreshCartBase, 1200);
      }
    }, true);

    window.setInterval(patchFreeShip, 1000);
    ensureObserver('cartAwareFreeShip', patchFreeShip);
    ydMark('cartAwareFreeShip', true, '대기 중(게이지 노출 시 보정)');
  }

  /* ═══ 단백밥 상품상세 쿠폰 UI 비노출 ═══
   * 쿠폰 자체의 발급 조건·사용 가능 여부는 변경하지 않고, 요청한 두 단백밥 상품의
   * 가격 아래 쿠폰 카드와 쿠폰받기 버튼만 고객 화면에서 숨긴다. */
  function bindDanbaekbapCouponHide() {
    if (!isProductDetailPage()) {
      return;
    }

    if (!isDanbaekbapCouponHiddenProduct()) {
      document.documentElement.classList.remove('yd-danbaekbap-hide-coupon');
      return;
    }

    document.documentElement.classList.add('yd-danbaekbap-hide-coupon');

    function sync() {
      const hosts = qsa('.prod-detail-coupon-container-style-a');
      hosts.forEach(function(host) {
        host.setAttribute('aria-hidden', 'true');
      });

      if (hosts.length > 0) {
        ydMark('danbaekbapCouponHide', true, currentProductIdx() + ' 쿠폰 카드 비노출');
      } else {
        ydMark('danbaekbapCouponHide', false, currentProductIdx() + ' 쿠폰 카드 렌더 대기');
      }
    }

    sync();
    ensureObserver('danbaekbapCouponHide', sync);
  }

  /* ═══ 재구매 문자 쿠폰 한 번에 받기 (?yd_cp=키) ═══
     crm-repeat 엔진(codex apps/ops-portal/scripts/crm-repeat) 문자 링크용. 링크 하나로 묶음 쿠폰을
     아임웹 다운로드 경로(/shop/download_coupon_by_url.cm — ?coupon= 링크와 같은 경로)로 차례로 받고 안내창 1개를 띄운다.
     비로그인이면 아임웹 자체 로그인 이동(SITE_COUPON)으로 보냈다가, 돌아오면 같은 주소라 자동으로 다시 받는다.
     묶음 키·쿠폰 코드 정본은 crm-repeat config.mjs의 COUPON_PACKS와 같아야 한다. */
  const CRM_COUPON_PACKS = {
    r3: { title: '재구매 쿠폰', items: [['9D0501004491A', '3,000원 할인', '5만원 이상 주문 · 받은 날부터 7일']] },
    fs: { title: '무료배송 쿠폰', items: [['004E4AFF598FB', '무료배송', '5만원 이상 주문 · 받은 날부터 7일']] },
    vip: { title: 'VIP 쿠폰팩', items: [['2953238159E4C', '3,000원 할인 2회', '5만원 이상 주문 · 받은 날부터 30일'], ['CB8D9F3926D31', '무료배송 1회', '5만원 이상 주문 · 받은 날부터 30일']] },
    vipp: { title: 'VIP+ 쿠폰팩', items: [['9AB104EDD0320', '5,000원 할인 2회', '5만원 이상 주문 · 받은 날부터 30일'], ['A405384E75EE0', '무료배송 2회', '5만원 이상 주문 · 받은 날부터 30일']] }
  };

  /* ═══ 재구매 문자 쿠폰 발급 안내창 (?yd_cpi=키, 2026-10-18) ═══
     쿠폰함 선발급(crm-repeat COUPON_PREISSUE) 손님의 문자 링크용. 엔진이 문자 보내기 전에 아임웹 API로 쿠폰을
     이미 넣어 두었으므로 여기서는 받기 요청을 하지 않고 안내만 한다 → 로그인 없이 바로 뜬다.
     [쿠폰함 확인하기] 로그인돼 있으면 쿠폰함, 아니면 로그인 후 쿠폰함으로 / [바로 쇼핑하기] 창만 닫기. */
  function showCrmCouponInfo(key) {
    const pack = CRM_COUPON_PACKS[key];
    if (!pack) { ydMark('crmCouponPack', false, '알 수 없는 쿠폰 묶음(안내): ' + key); return; }
    if (window.__ydCrmCouponPackRunning) return;
    window.__ydCrmCouponPackRunning = true;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('yd_cpi');
      window.history.replaceState(window.history.state, '', url.pathname + (url.search ? url.search : '') + url.hash);
    } catch (err) {}
    const svgIcon = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#c7ca91" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/></svg>';
    const check = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#2a341e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    const rows = pack.items.map(function(item) {
      return '<li><div><span class="yd-cp-v">' + item[1] + '</span><span class="yd-cp-m">' + (item[2] || '') + '</span></div><span class="yd-cp-tag ok">' + check + '발급 완료</span></li>';
    }).join('');
    const dim = document.createElement('div');
    dim.className = 'yd-cp-dim';
    dim.setAttribute('data-yd-crm-coupon-info', key);
    dim.innerHTML = '<div class="yd-cp-sheet" role="dialog" aria-modal="true" aria-label="' + pack.title + '">' +
      '<span class="yd-cp-grab" aria-hidden="true"></span><div class="yd-cp-icon">' + svgIcon + '</div>' +
      '<span class="yd-cp-badge">' + pack.title + '</span><h3>쿠폰이 발급되었어요</h3>' +
      '<p>이미 쿠폰함에 들어 있어요. 결제할 때 고르면 바로 할인돼요.</p><ul>' + rows + '</ul>' +
      '<button type="button" data-yd-cp-box>쿠폰함 확인하기</button>' +
      '<button type="button" class="yd-cp-sub" data-yd-cp-close>바로 쇼핑하기</button></div>';
    dim.addEventListener('click', function(e) {
      const t = e.target;
      if (t.closest && t.closest('[data-yd-cp-box]')) {
        ydGaEvent('yd_crm_coupon_info', { pack: key, action: 'coupon_box' });
        const box = window.location.origin + '/shop_mypage/?m2=coupon';
        window.location.href = isGuestUser() ? '/login?back_url=' + encodeURIComponent(btoa(box)) : box;
        return;
      }
      if (t === dim || (t.closest && t.closest('[data-yd-cp-close]'))) {
        ydGaEvent('yd_crm_coupon_info', { pack: key, action: 'shop' });
        dim.remove();
      }
    });
    document.body.appendChild(dim);
    ydGaEvent('yd_crm_coupon_info', { pack: key, action: 'view' });
    ydMark('crmCouponPack', true, key + ': 안내창(선발급)');
  }

  function bindCrmCouponPack() {
    let key = '';
    let infoKey = '';
    try {
      const sp = new URLSearchParams(window.location.search);
      key = sp.get('yd_cp') || '';
      infoKey = sp.get('yd_cpi') || '';
    } catch (err) {}
    if (!key && infoKey) { showCrmCouponInfo(infoKey); return; }
    if (!key) { ydMark('crmCouponPack', true, '대상 아님(yd_cp 없음)'); return; }
    const pack = CRM_COUPON_PACKS[key];
    if (!pack) { ydMark('crmCouponPack', false, '알 수 없는 쿠폰 묶음: ' + key); return; }
    if (window.__ydCrmCouponPackRunning) return;
    window.__ydCrmCouponPackRunning = true;

    function stripParam() {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('yd_cp');
        window.history.replaceState(window.history.state, '', url.pathname + (url.search ? url.search : '') + url.hash);
      } catch (err) {}
    }

    function goLogin(firstCode) {
      ydMark('crmCouponPack', true, '비로그인 → 로그인 이동(돌아오면 자동 발급)');
      if (window.SITE_COUPON && typeof window.SITE_COUPON.downloadSingleCoupon === 'function') {
        window.SITE_COUPON.downloadSingleCoupon(firstCode);
        return;
      }
      window.location.href = '/login?back_url=' + encodeURIComponent(btoa(window.location.href));
    }

    function download(code) {
      return fetch('/shop/download_coupon_by_url.cm', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' },
        body: 'coupon_url=' + encodeURIComponent(code)
      }).then(function(res) { return res.json(); }).catch(function() { return { success: false, message: '잠시 후 다시 시도해 주세요' }; });
    }

    function render(results) {
      const okCount = results.filter(function(r) { return r.state === 'ok'; }).length;
      const dupCount = results.filter(function(r) { return r.state === 'dup'; }).length;
      const dim = document.createElement('div');
      dim.className = 'yd-cp-dim';
      dim.setAttribute('data-yd-crm-coupon-pack', key);
      const headline = okCount ? '쿠폰 ' + okCount + '장이 쿠폰함에 들어왔어요' : (dupCount ? '이미 받으신 쿠폰이에요' : '쿠폰을 받지 못했어요');
      const sub = okCount || dupCount ? '결제할 때 쿠폰을 고르면 바로 할인돼요' : '고객센터(카카오 채널 @윤식단)로 알려 주시면 바로 넣어 드릴게요';
      const svg = function(stroke, width, size, d) {
        return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
      };
      const CHECK = 'M5 12.5l4.5 4.5L19 7.5';
      const icon = okCount || dupCount
        ? svg('#c7ca91', 2, 30, 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z')
        : svg('#c7ca91', 2.2, 30, 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v5M12 16.5v.01');
      const rows = results.map(function(r) {
        const tag = r.state === 'ok' ? '<span class="yd-cp-tag ok">' + svg('#2a341e', 3.4, 12, CHECK) + '받기 완료</span>'
          : r.state === 'dup' ? '<span class="yd-cp-tag dup">이미 받음</span>' : '<span class="yd-cp-tag fail">실패</span>';
        return '<li><div><span class="yd-cp-v">' + r.label + '</span><span class="yd-cp-m">' + r.meta + '</span></div>' + tag + '</li>';
      }).join('');
      dim.innerHTML = '<div class="yd-cp-sheet" role="dialog" aria-modal="true" aria-label="' + pack.title + '">' +
        '<span class="yd-cp-grab" aria-hidden="true"></span><div class="yd-cp-icon">' + icon + '</div>' +
        '<span class="yd-cp-badge">' + pack.title + '</span><h3>' + headline + '</h3><p>' + sub + '</p><ul>' + rows + '</ul>' +
        '<button type="button" data-yd-cp-close>바로 쇼핑하기</button></div>';
      dim.addEventListener('click', function(e) {
        if (e.target === dim || (e.target.closest && e.target.closest('[data-yd-cp-close]'))) dim.remove();
      });
      document.body.appendChild(dim);
    }

    (async function run() {
      const results = [];
      for (const item of pack.items) {
        const res = await download(item[0]);
        if (res && res.need_login) { goLogin(item[0]); return; }
        const msg = String((res && res.message) || '');
        const state = res && res.success ? 'ok' : (/이미|발급받|다운로드 받/.test(msg) ? 'dup' : 'fail');
        results.push({ code: item[0], label: item[1], meta: item[2] || '', state: state, message: msg });
      }
      stripParam();
      render(results);
      ydMark('crmCouponPack', results.every(function(r) { return r.state !== 'fail'; }), key + ': ' + results.map(function(r) { return r.state; }).join(','));
    })();
  }

  /* ═══ 비회원 '내 예상 최저가' 계산기 숨김 ═══
     계산기는 페이지 로드 수 초 뒤 비동기로 그려지므로 html 클래스(CSS)로 미리 막아 둔다. */
  function bindGuestLowestPriceHide() {
    function sync() {
      const guest = isGuestUser();
      const root = document.documentElement;
      if (root.classList.contains('yd-guest-lpc-off') !== guest) {
        root.classList.toggle('yd-guest-lpc-off', guest);
      }
      if (guest) {
        ydMark('guestLowestPriceHide', true, '비회원 — 예상 최저가 계산기 비노출·쿠폰 카드 복원');
      }
    }

    sync();
    window.setTimeout(sync, 1500);
  }

  /* ═══ 단백밥 SET 무료배송 기준 태그 ═══
   * 675 상품의 제목과 상세정보 본문 시작점에 배송비 기준을 빨간 태그로 안내한다.
   * 기존 아임웹 배송정책/결제 로직은 변경하지 않는다. */
  function bindDanbaekbapSetFreeShippingTag() {
    const titleSelector = '[data-yd-set-free-shipping-tag]';
    const detailSelector = '[data-yd-set-free-shipping-detail-tag]';
    const copy = '9만원 이상 상품 무료배송';

    function sync() {
      const isTarget = isProductDetailPage() && currentProductIdx() === '675';

      if (!isTarget) {
        qsa(titleSelector).forEach(function(tag) { tag.remove(); });
        qsa(detailSelector).forEach(function(tag) { tag.remove(); });
        ydMark('danbaekbapSetFreeShippingTag', true, '비대상 상품');
        return;
      }

      const title = qsa('h1.view_tit').find(function(el) {
        return /단백밥\s*SET|단백질\s*도시락\s*세트상품/i.test(el.textContent || '');
      });
      if (!title) {
        ydMark('danbaekbapSetFreeShippingTag', false, '675 상품명 렌더 대기');
        return;
      }

      qsa(titleSelector).forEach(function(tag) {
        if (tag.parentElement !== title) { tag.remove(); }
      });

      let tag = qs(titleSelector, title);
      if (!tag) {
        tag = document.createElement('span');
        tag.className = 'yd-set-free-shipping-tag';
        tag.setAttribute('data-yd-set-free-shipping-tag', '675');
        tag.setAttribute('aria-label', copy);
        const nativeIcon = qs('.ns-icon', title);
        title.insertBefore(tag, nativeIcon || null);
      }

      if (tag.textContent !== copy) {
        tag.textContent = copy;
      }

      const detailBodies = qsa('#prod_detail_body');
      detailBodies.forEach(function(body) {
        let wrap = qs(detailSelector, body);
        if (wrap && wrap.parentElement !== body) {
          wrap.remove();
          wrap = null;
        }
        if (!wrap) {
          wrap = document.createElement('div');
          wrap.className = 'yd-set-free-shipping-detail-tag-wrap';
          wrap.setAttribute('data-yd-set-free-shipping-detail-tag', '675');
          const detailTag = document.createElement('span');
          detailTag.className = 'yd-set-free-shipping-detail-tag';
          detailTag.setAttribute('aria-label', copy);
          detailTag.textContent = copy;
          wrap.appendChild(detailTag);
          body.insertBefore(wrap, body.firstChild);
        }
      });

      ydMark(
        'danbaekbapSetFreeShippingTag',
        detailBodies.length > 0,
        detailBodies.length > 0 ? '675 제목·상세 태그 표시' : '675 상세 본문 렌더 대기'
      );
    }

    sync();
    ensureObserver('danbaekbapSetFreeShippingTag', sync);
  }

  /* ═══ 순수단백 무료배송 쿠폰 받기 버튼 ═══
   * 아임웹 네이티브 버튼은 고객 다운로드형 중 '금액 할인'만 자동 노출한다.
   * 배송비 무료 쿠폰은 네이티브 컨테이너가 비어 있으므로, 같은 카드 디자인 안에서
   * 아임웹의 기존 SITE_COUPON 다운로드 모달만 연다. 쿠폰 발급/조건은 변경하지 않는다. */
  function bindPureProteinCouponButton() {
    if (!isProductDetailPage()) {
      return;
    }

    const idx = currentProductIdx();
    const couponLabel = PURE_PROTEIN_COUPON_LABELS[idx];
    const couponCode = PURE_PROTEIN_COUPON_CODES[idx];
    if (!couponLabel) {
      return;
    }

    function filterCouponModal() {
      const modal = qs('#cocoaModal.modal_download_coupon');
      if (!modal || !couponCode) {
        return;
      }

      const rows = qsa('.coupon-item-row', modal);
      if (!rows.length) {
        return;
      }

      const candidates = rows.filter(function(row) {
        const card = qs('.coupon-wrap', row);
        const download = card && qs('[data-code]', card);
        const cardCode = download ? download.getAttribute('data-code') : '';
        const cardText = (card && card.textContent || '').replace(/\s+/g, ' ').trim();
        return cardCode === couponCode || cardText.indexOf(couponLabel) !== -1;
      });

      /* 코드/이름 대조 결과가 정확히 1개가 아니면 빈 모달을 만들지 않고 원본을 유지한다. */
      if (candidates.length !== 1) {
        ydMark('pureProteinCouponModalFilter', false, '상품 쿠폰 1개 식별 실패(' + candidates.length + '개)');
        return;
      }

      const targetRow = candidates[0];
      rows.forEach(function(row) {
        const isTarget = row === targetRow;
        row.style.setProperty('display', isTarget ? '' : 'none', isTarget ? '' : 'important');
        if (isTarget) {
          row.removeAttribute('aria-hidden');
        } else {
          row.setAttribute('aria-hidden', 'true');
        }
      });

      const totalWrap = qs('.total_coupon_wrap', modal);
      if (totalWrap) {
        totalWrap.style.setProperty('display', 'none', 'important');
        totalWrap.setAttribute('aria-hidden', 'true');

        const footer = totalWrap.parentElement;
        if (footer) {
          footer.style.height = '52px';
          footer.style.minHeight = '52px';
          footer.style.paddingTop = '16px';
          footer.style.paddingBottom = '16px';
          footer.style.justifyContent = 'center';
        }
      }

      modal.setAttribute('data-yd-product-coupon-filter', idx);
      modal.setAttribute('data-yd-product-coupon-code', couponCode);
      ydMark('pureProteinCouponModalFilter', true, couponLabel + ' 1개만 노출');
    }

    function findProductCode() {
      const dataNode = qs('[data-prod-code]');
      if (dataNode && dataNode.getAttribute('data-prod-code')) {
        return dataNode.getAttribute('data-prod-code');
      }

      const scripts = Array.from(document.scripts || []);
      for (let i = 0; i < scripts.length; i += 1) {
        const text = scripts[i].textContent || '';
        const match = text.match(/SITE_COUPON\.openCouponDownloadModal\(['\"]([^'\"]+)['\"]\)/);
        if (match) {
          return match[1];
        }
      }
      return '';
    }

    function render() {
      const host = qs('.prod-detail-coupon-container-style-a');
      if (!host) {
        return;
      }

      if (host.querySelector('.yd-pure-protein-coupon-card')) {
        return;
      }

      /* 향후 아임웹이 자체 쿠폰 카드를 다시 만들면 네이티브 UI를 우선한다. */
      if (host.children.length > 0 || (host.textContent || '').trim()) {
        ydMark('pureProteinCouponButton', true, '아임웹 네이티브 쿠폰 카드 우선');
        return;
      }

      const card = document.createElement('div');
      card.className = 'prod-detail-coupon-container yd-pure-protein-coupon-card';

      const copy = document.createElement('div');
      copy.className = 'prod-detail-coupon-container-price-text';

      const benefit = document.createElement('div');
      benefit.className = 'price-title';
      benefit.style.fontSize = '1.2em';
      const benefitText = document.createElement('span');
      benefitText.style.whiteSpace = 'nowrap';
      benefitText.textContent = '배송비 무료';
      benefit.appendChild(benefitText);

      const title = document.createElement('div');
      title.className = 'price-sub-title';
      title.style.fontSize = '11.2px';
      title.textContent = couponLabel;

      copy.appendChild(benefit);
      copy.appendChild(title);

      const action = document.createElement('div');
      action.className = 'prod-detail-coupon-container-btn _coupon_down_wrap_';

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn-coupon-square yd-pure-protein-coupon-btn';
      button.setAttribute('aria-label', couponLabel + ' 쿠폰 받기');
      button.innerHTML = '<span class="tw-text-[12px] tw-font-[400]" style="white-space:nowrap;">쿠폰받기</span><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M13 13H1M11 6.33333L7 10.3333M7 10.3333L3 6.33333M7 10.3333V1" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
      button.addEventListener('click', function() {
        if (isGuestUser()) {
          const loginLink = qs('a[href^="/login?back_url="], a[href*="/login?back_url="]');
          if (loginLink && loginLink.href) {
            ydMark('pureProteinCouponButton', true, '비회원 로그인 후 쿠폰 받기로 연결');
            location.href = loginLink.href;
            return;
          }
        }

        const productCode = findProductCode();
        if (window.SITE_COUPON && typeof window.SITE_COUPON.openCouponDownloadModal === 'function' && productCode) {
          window.SITE_COUPON.openCouponDownloadModal(productCode);
          window.setTimeout(filterCouponModal, 0);
          window.setTimeout(filterCouponModal, 150);
          window.setTimeout(filterCouponModal, 500);
          ydMark('pureProteinCouponButton', true, '쿠폰 다운로드 모달 열림');
          return;
        }
        ydMark('pureProteinCouponButton', false, '아임웹 쿠폰 모달 연결값 없음');
      });

      action.appendChild(button);
      card.appendChild(copy);
      card.appendChild(action);
      host.appendChild(card);
      ydMark('pureProteinCouponButton', true, couponLabel + ' 버튼 노출');
    }

    function sync() {
      render();
      filterCouponModal();
    }

    sync();
    ensureObserver('pureProteinCouponButton', sync);
  }

  /* ═══ 장바구니 담기 완료 팝업 ═══ */
  function hideAddCartPopup(popup) {
    if (window.SITE_SHOP_DETAIL && typeof window.SITE_SHOP_DETAIL.hideAddCartAlarm === 'function') {
      window.SITE_SHOP_DETAIL.hideAddCartAlarm();
      return;
    }
    const original = popup && qs('[onclick*="hideAddCartAlarm"], [onclick*="hideCartAlarm"]', popup);
    if (original) {
      original.click();
    }
  }

  function patchLayerPopupButtons() {
    qsa('.layer_pop').forEach(function(popup) {
      const btns = qsa('.btn-group-justified > *', popup);
      const cartBtn = btns.find(function(node) {
        return ((node.innerText || '').trim() === '장바구니');
      });
      const continueBtn = btns.find(function(node) {
        return ((node.innerText || '').trim() === '계속쇼핑');
      });

      if (cartBtn && continueBtn) {
        cartBtn.innerText = '결제하기';
        continueBtn.innerText = '특가상품 더보기';
        continueBtn.style.setProperty('background', '#2a341e', 'important');
        continueBtn.style.setProperty('color', '#ffffff', 'important');

        const group = cartBtn.parentElement;
        if (group) {
          group.style.setProperty('display', 'flex', 'important');
          group.style.setProperty('border', '1px solid #e0e0e0', 'important');
          group.style.setProperty('border-radius', '8px', 'important');
          group.style.setProperty('overflow', 'hidden', 'important');
        }

        [continueBtn, cartBtn].forEach(function(btn) {
          btn.style.setProperty('border', 'none', 'important');
          btn.style.setProperty('flex', '1 1 50%', 'important');
          btn.style.setProperty('height', '46px', 'important');
          btn.style.setProperty('display', 'flex', 'important');
          btn.style.setProperty('align-items', 'center', 'important');
          btn.style.setProperty('justify-content', 'center', 'important');
          btn.style.setProperty('padding', '0', 'important');
          btn.style.setProperty('box-sizing', 'border-box', 'important');
        });
        cartBtn.style.setProperty('border-left', '1px solid #e0e0e0', 'important');

        if (!continueBtn.dataset.ydCloseBound) {
          continueBtn.dataset.ydCloseBound = '1';
          continueBtn.addEventListener('click', function(e) {
            stopEvent(e);
            hideAddCartPopup(popup);
          }, true);
          if (continueBtn.tagName === 'A') {
            continueBtn.setAttribute('href', 'javascript:void(0)');
          }
        }
      }

      qsa('button, a', popup).forEach(function(el) {
        if ((el.textContent || '').trim() === '바로구매' && el.style.display !== 'none') {
          el.style.setProperty('display', 'none', 'important');
        }
      });

      if (!qs('.custom-modal-close-v5', popup)) {
        const dlg = popup.closest('.modal-dialog');
        if (dlg) {
          dlg.style.position = 'relative';
        }

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'custom-modal-close-v5';
        closeBtn.innerText = '×';
        Object.assign(closeBtn.style, {
          position: 'absolute',
          top: '8px',
          right: '8px',
          width: '28px',
          height: '28px',
          padding: '0',
          border: 'none',
          background: 'rgba(0,0,0,0.3)',
          color: '#fff',
          fontSize: '20px',
          lineHeight: '1',
          borderRadius: '50%',
          cursor: 'pointer',
          zIndex: '1001'
        });

        closeBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          hideAddCartPopup(popup);
        }, true);

        popup.appendChild(closeBtn);
      }
    });

  }

  /* ═══ 상세 이미지 스크롤 앞 받기 (v3.171, 2026-10-02 대표 "한 번에 다 받지 말고 스크롤하면서") ═══
     예전(~v3.170): 페이지 로드 0.8초 뒤 아래쪽 상세 이미지를 전부(40여 장) 미리 받았다 → 스크롤 안 하는 손님도
     3~4MB를 더 받고, 그동안 다른 손님 화면 작업(구매 시트·리뷰)과 회선을 나눠 썼다.
     지금: 화면 아래 AHEAD_PX 안으로 들어온 사진만 그때 받는다(IntersectionObserver). 읽는 속도로 스크롤하면
     화면에 닿기 전에 받아져 빈칸이 거의 없고, 안 내려가는 손님은 안 받는다.
     sizes는 실제 렌더 폭(2배 밀도 상한 — 선행 렌더 early-detail.js DPR_CAP=2와 같은 결과)으로 고정하고,
     받기는 그 이미지와 같은 sizes·srcset의 new Image()로 해서 브라우저가 같은 주소를 고르게 한다
     (2026-10-01 실측: sizes를 렌더 폭 그대로 두면 3배 밀도 폰이 1280을 골라 한 장을 두 번 받았다).
     끄기(예전처럼 전부 미리 받기): ?yd_warm=all */
  function bindDetailImageWarm() {
    try { if (navigator.connection && navigator.connection.saveData) { return; } } catch (err) {}
    var WARM_ALL = /[?&]yd_warm=all(?:&|$)/.test(location.search);
    var AHEAD_PX = 3000;
    var startedWarm = false;
    function startWarm() {
      if (startedWarm) { return; }
      startedWarm = true;
      var realDpr = window.devicePixelRatio || 1;
      var dpr = Math.min(2, realDpr);
      var imgs = Array.prototype.slice.call(document.querySelectorAll('#prod_detail img[loading="lazy"], .fr-view img[loading="lazy"]'))
        .filter(function(im) { return !(im.complete && im.naturalWidth > 0); });
      var queue = [], warmed = 0;
      var itemOf = function(im) {
        var cssW = Math.round(im.getBoundingClientRect().width) || Math.min(680, window.innerWidth);
        var srcset = im.getAttribute('srcset');
        if (srcset) {
          im.setAttribute('sizes', Math.round(cssW * dpr / realDpr) + 'px');
          return { sizes: im.getAttribute('sizes'), srcset: srcset };
        }
        return im.getAttribute('src') ? { src: im.getAttribute('src') } : null;
      };
      var active = 0, MAX = 3;
      var pump = function() {
        while (active < MAX && queue.length) {
          var item = queue.shift();
          active += 1;
          warmed += 1;
          var warm = new Image();
          warm.onload = warm.onerror = function() { active -= 1; pump(); };
          if (item.srcset) { warm.sizes = item.sizes; warm.srcset = item.srcset; }
          else { warm.src = item.src; }
        }
      };
      var push = function(im) {
        if (im.complete && im.naturalWidth > 0) { return; }
        var item = itemOf(im);
        if (item) { queue.push(item); pump(); }
      };
      if (WARM_ALL || !window.IntersectionObserver) {
        imgs.forEach(push);
        if (imgs.length) { ydMark('detailImageWarm', true, '아래쪽 이미지 ' + imgs.length + '장 전부 선행 캐시'); }
        return;
      }
      /* sizes는 지금 바로 고정(아임웹·브라우저 지연 로딩이 먼저 받아도 적정 폭), 받기는 화면 가까이 올 때만 */
      imgs.forEach(function(im) {
        if (im.getAttribute('srcset')) {
          var cssW = Math.round(im.getBoundingClientRect().width) || Math.min(680, window.innerWidth);
          im.setAttribute('sizes', Math.round(cssW * dpr / realDpr) + 'px');
        }
      });
      var io = new IntersectionObserver(function(ents) {
        ents.forEach(function(e) { if (e.isIntersecting) { io.unobserve(e.target); push(e.target); } });
      }, { rootMargin: '0px 0px ' + AHEAD_PX + 'px 0px' });
      imgs.forEach(function(im) { io.observe(im); });
      window.__ydDetailWarm = { mode: 'scroll', aheadPx: AHEAD_PX, total: imgs.length, warmed: function() { return warmed; } };
      if (imgs.length) { ydMark('detailImageWarm', true, '아래쪽 이미지 ' + imgs.length + '장 스크롤 앞 ' + AHEAD_PX + 'px 받기'); }
    }
    var kick = function() { window.setTimeout(startWarm, 800); };
    /* 안전망 포함 전부 load 이후에만 발화 — 콜드 로드(load 19s 실측)에서
       고정 12s 타이머가 임계 리소스와 대역폭 경쟁하던 문제 수정(v3.59) */
    var arm = function() {
      kick();
      window.setTimeout(startWarm, 15000); /* kick 경로 실패 대비 안전망 */
    };
    if (document.readyState === 'complete') { arm(); }
    else { window.addEventListener('load', arm); }
  }

  /* ═══ 안 보이는 사진 받지 않기 ═══
     ① 아임웹 '모바일 숨김'(.mobile_hide) PC 전용 섹션(예: 다른 상품 추천 슬라이드)은 휴대폰에서 안 보이는데
        owl 슬라이드가 사진(800px)을 받는다.
     ② 구매평을 펼쳐야 보이는 사진(.thumb_detail_img_wrap, display:none)을 아임웹이 1280px로 즉시 받는다.
     → 숨겨진 칸 안 사진은 주소를 data-yd-src로 비켜 두고(받던 중이면 중단), 칸이 보이게 되거나(IntersectionObserver)
        그 구매평을 누르면(캡처 단계 클릭) 즉시 되돌린다. 실측(1265, 휴대폰 4G): 방문마다 약 2~3.5MB 절약,
        로딩 완료(진행 막대 끝) 크게 단축. 보이는 사진·PC에서 보이는 섹션은 건드리지 않는다. */
  function bindHiddenImageSaver() {
    if (window.__ydHiddenImgSaver) { return; }
    window.__ydHiddenImgSaver = true;
    var BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
    var HOLD_SEL = '.mobile_hide, .thumb_detail_img_wrap';
    var held = 0;
    var hidden = function(el) { return !el.getClientRects().length; };
    var restore = function(img) {
      var u = img.getAttribute('data-yd-src');
      if (!u) { return; }
      img.removeAttribute('data-yd-src');
      img.setAttribute('data-yd-free', '1'); /* 한 번 되돌린 사진은 다시 보류하지 않는다 */
      var ss = img.getAttribute('data-yd-srcset');
      if (ss) { img.removeAttribute('data-yd-srcset'); img.setAttribute('srcset', ss); }
      img.setAttribute('src', u);
    };
    var io = window.IntersectionObserver ? new IntersectionObserver(function(ents) {
      ents.forEach(function(e) { if (e.isIntersecting) { restore(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '600px 0px' }) : null;
    var hold = function(img) {
      if (img.tagName !== 'IMG' || img.hasAttribute('data-yd-src') || img.hasAttribute('data-yd-free')) { return; }
      var box = img.closest(HOLD_SEL);
      if (!box || !hidden(box)) { return; }
      /* 지연 로딩용 진짜 주소(data-src·data-original)는 아임웹·owl이 읽기 전에 치워 둔다(실측: 추천 사진은 이 경로로 받음) */
      var lazy = img.getAttribute('data-src') || img.getAttribute('data-original');
      if (lazy && /^https?:|^\/\//.test(lazy)) {
        img.setAttribute('data-yd-src', lazy);
        img.removeAttribute('data-src');
        img.removeAttribute('data-original');
        held += 1; img.setAttribute('data-yd-io', '1');
        if (io) { io.observe(img); }
        return;
      }
      var src = img.getAttribute('src') || '';
      if (!/^https?:|^\/\//.test(src) || /placeholder_image/.test(src)) { return; }
      if (img.complete && img.naturalWidth > 1) { return; } /* 이미 받은 것은 그대로 */
      if (img.hasAttribute('srcset')) { img.setAttribute('data-yd-srcset', img.getAttribute('srcset')); img.removeAttribute('srcset'); }
      img.setAttribute('data-yd-src', src);
      img.setAttribute('src', BLANK);
      held += 1; img.setAttribute('data-yd-io', '1');
      if (io) { io.observe(img); }
    };
    var watchPre = function(img) {  /* 응답에서 미리 바꿔 둔 사진: 보이게 되면 되돌리도록 IO에만 등록 */
      if (img.hasAttribute('data-yd-io') || !img.hasAttribute('data-yd-src')) { return; }
      img.setAttribute('data-yd-io', '1'); held += 1;
      if (io) { io.observe(img); }
    };
    var scan = function(root) {
      if (!root || root.nodeType !== 1) { return; }
      if (root.tagName === 'IMG') { if (root.hasAttribute('data-yd-src')) { watchPre(root); } else { hold(root); } return; }
      if (!root.querySelector || !root.querySelector('img')) { return; }
      root.querySelectorAll('img[data-yd-src]:not([data-yd-io])').forEach(watchPre);
      root.querySelectorAll('.mobile_hide img, .thumb_detail_img_wrap img').forEach(hold);
      if (root.closest && root.closest(HOLD_SEL)) { root.querySelectorAll('img').forEach(hold); }
    };
    /* ① owl 슬라이드는 사진 주소를 넣는 순간 이미 요청이 나가 뒤늦은 보류로는 못 막는다(실측) →
       휴대폰에서 숨겨진 .mobile_hide 칸의 슬라이드는 만들 때 lazyLoad만 끄고, 사진은 보이게 될 때(IO) 넣는다 */
    var guardOwl = function() {
      var $ = window.jQuery;
      if (!$ || !$.fn || typeof $.fn.owlCarousel !== 'function' || $.fn.owlCarousel.__ydHiddenGuard) { return !!($ && $.fn && $.fn.owlCarousel && $.fn.owlCarousel.__ydHiddenGuard); }
      var orig = $.fn.owlCarousel;
      var wrapped = function(opts) {
        var args = Array.prototype.slice.call(arguments);
        try {
          if (opts && typeof opts === 'object' && opts.lazyLoad && this.length && this.toArray().every(function(el) {
            var sec = el.closest && el.closest('.mobile_hide'); return !!sec && hidden(sec);
          })) {
            args[0] = $.extend({}, opts, { lazyLoad: false });
            this.find('img[data-src]').each(function() {
              if (this.hasAttribute('data-yd-src')) { return; }
              this.setAttribute('data-yd-src', this.getAttribute('data-src'));
              held += 1;
              if (io) { io.observe(this); }
            });
          }
        } catch (err) {}
        return orig.apply(this, args);
      };
      for (var k in orig) { if (Object.prototype.hasOwnProperty.call(orig, k)) { wrapped[k] = orig[k]; } }
      wrapped.__ydHiddenGuard = true;
      $.fn.owlCarousel = wrapped;
      return true;
    };
    if (!guardOwl()) { var tries = 0, t = window.setInterval(function() { if (guardOwl() || ++tries > 40) { window.clearInterval(t); } }, 100); }
    /* ② 구매평 목록은 XHR(prod_review*_html.cm)로 받은 HTML을 끼워 넣는 순간 사진 요청이 나가 뒤늦은 보류로는 못 멈춘다(실측) →
       응답 HTML에서 펼침 칸(thumb_detail_img_wrap) 사진의 src만 data-yd-src로 바꿔 두고, 아임웹이 그 HTML을 쓰게 한다 */
    try {
      var XO = XMLHttpRequest.prototype.open;
      if (!XO.__ydReviewHold) {
        var rewrite = function(html) {  /* 펼침 칸 안 <img>의 src·srcset을 보류 속성으로(srcset이 있으면 브라우저는 그것으로 받는다) */
          return html.replace(/(<div[^>]*class="[^"]*thumb_detail_img_wrap[^"]*"[^>]*>)([\s\S]*?)(<\/div>)/g, function(m, open, body, close) {
            return open + body.replace(/<img\b[^>]*>/g, function(tag) {
              if (/data-yd-src=/.test(tag) || !/\ssrc="https?:/.test(tag)) { return tag; }
              return tag.replace(/\ssrcset="([^"]*)"/, ' data-yd-srcset="$1"').replace(/\ssrc="([^"]*)"/, ' src="' + BLANK + '" data-yd-src="$1"');
            }) + close;
          });
        };
        var hooked = function(method, url) {
          var xhr = this;
          if (/\/shop\/prod_review[a-z_]*html\.cm/.test(String(url || ''))) {
            xhr.addEventListener('readystatechange', function() {
              if (xhr.readyState !== 4) { return; }
              try {
                var txt = xhr.responseText;
                if (typeof txt === 'string' && txt.indexOf('thumb_detail_img_wrap') !== -1) {
                  var out = rewrite(txt);
                  if (out !== txt) { Object.defineProperty(xhr, 'responseText', { configurable: true, value: out }); Object.defineProperty(xhr, 'response', { configurable: true, value: out }); }
                }
              } catch (err) {}
            });
          }
          return XO.apply(this, arguments);
        };
        hooked.__ydReviewHold = true;
        XMLHttpRequest.prototype.open = hooked;
      }
    } catch (err) {}
    scan(document.body);
    new MutationObserver(function(recs) {
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i];
        if (r.type === 'attributes') { if (r.target.tagName === 'IMG' && !/^data:/.test(r.target.getAttribute('src') || '')) { hold(r.target); } continue; }
        for (var j = 0; j < r.addedNodes.length; j++) { scan(r.addedNodes[j]); }
      }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    /* 구매평을 누르면 그 구매평의 보류 사진을 클릭 처리 전에 되돌린다(아임웹이 주소를 읽어 팝업을 만들 수 있으므로) */
    document.addEventListener('click', function(e) {
      var item = e.target && e.target.closest && e.target.closest('[class*=review], ._review_wrap');
      if (item) { item.querySelectorAll('img[data-yd-src]').forEach(restore); }
    }, true);
    window.setTimeout(function() { if (held) { ydMark('hiddenImageSaver', true, '안 보이는 사진 ' + held + '장 보류'); } }, 15000);
  }

  /* ═══ 상세 비디오 로드 픽스 ═══
     아임웹 상세 지연삽입(_prod_detail_detail_lazy_load_*)이 넣은 <video>는 초기 로드가
     'URL safety check'로 거부되는 경우가 있다(실측). load() 재시도 한 번이면 정상 로드된다. */
  function bindDetailVideoFix() {
    function run() {
      document.querySelectorAll('.fr-view video[src], #prod_detail video[src]').forEach(function(v) {
        /* 헤드 코드 선행 렌더(early-detail)가 화면 가까이 올 때까지 미뤄 둔 영상은 건드리지 않는다 — load()가 지연 로딩을 깨뜨림 */
        if (v.hasAttribute('data-yd-preload') && !v.hasAttribute('data-yd-woken')) { return; }
        var tries = Number(v.dataset.ydVfix || 0);
        if ((v.error || v.readyState === 0) && tries < 2) {
          v.dataset.ydVfix = String(tries + 1);
          try { v.load(); } catch (err) {}
        }
        if (v.autoplay && v.muted && v.paused && v.readyState >= 2) {
          var pr = v.play(); if (pr && pr.catch) pr.catch(function() {});
        }
      });
    }
    run();
    window.setInterval(run, 1500);
  }

  /* ═══ 상품 페이지 프리페치 ═══
     터치/호버 시작 시 상세 HTML을 미리 받아 팝업 iframe 로드를 앞당긴다. */
  function bindProductPrefetch() {
    var done = {};
    function prefetch(url) {
      if (!url || done[url]) { return; }
      done[url] = 1;
      try {
        var l = document.createElement('link');
        l.rel = 'prefetch';
        l.as = 'document';
        l.href = url;
        document.head.appendChild(l);
      } catch (err) {}
    }
    function urlFor(trigger) {
      var id = extractProductId(trigger);
      if (id) { return window.location.origin + '/shop_view/?idx=' + id; }
      var href = trigger.getAttribute && trigger.getAttribute('href');
      return href && href.indexOf('shop_view') !== -1 ? href : null;
    }
    ['touchstart', 'mouseover'].forEach(function(evt) {
      document.body.addEventListener(evt, function(e) {
        if (!e.target || !e.target.closest) { return; }
        var t = e.target.closest('[onclick*="openProdDetailFromShoppingList"], .shop-item._shop_item a, a[href*="shop_view"]');
        if (t) { prefetch(urlFor(t)); }
      }, { passive: true, capture: true });
    });
    /* 유휴 시점에 첫 화면 상품 4개 선제 프리페치 — load 이후로 게이트(v3.59):
       콜드 로드 중 3.5s 고정 발화가 임계 리소스와 대역폭 경쟁하던 문제 수정 */
    var warmTop = function() {
      window.setTimeout(function() {
        Array.from(document.querySelectorAll('a[href*="shop_view"]')).slice(0, 4).forEach(function(a) {
          prefetch(a.href);
        });
      }, 2000);
    };
    if (document.readyState === 'complete') { warmTop(); }
    else { window.addEventListener('load', warmTop); }
  }

  /* ═══ 요약설명 원문 노출 방어 ═══
     일부 상품(예: idx=1117)은 요약설명 필드에 상세 HTML 소스가 텍스트로 저장돼
     PC 상세에서 <img ...> 원문이 그대로 노출된다 — 감지 시 요약 블록을 숨긴다. */
  function bindBrokenSummaryGuard() {
    function run() {
      qsa('.goods_summary').forEach(function(box) {
        if (box.dataset.ydSummaryChecked === '1') { return; }
        var text = box.textContent || '';
        if (/<\s*(img|p|br|div|span)[\s>/]/i.test(text)) {
          box.style.display = 'none';
          ydMark('brokenSummaryHidden', true, '요약설명 원문 노출 상품 숨김 처리');
        }
        box.dataset.ydSummaryChecked = '1';
      });
    }
    run();
    ensureObserver('brokenSummary', run);
  }

  /* ═══ 상품 클릭 → 상세페이지 팝업 ═══ */
  function removeModal() {
    const modal = qs('#' + CONFIG.MODAL_ID);
    if (modal) {
      modal.remove();
    }
    unlockBodyScroll();
  }
  window.__ydRemoveModal = removeModal;
  /* 옵션 시트가 열려 있는 동안 팝업 닫기 버튼 숨김 (iframe에서 호출) */
  window.__ydSetModalClose = function(visible) {
    var c = qs('#' + CONFIG.MODAL_ID + ' .yd-modal-close');
    if (c) c.style.visibility = visible ? '' : 'hidden';
  };

  function openModal(url) {
    removeModal();
    lockBodyScroll();

    const overlay = document.createElement('div');
    overlay.id = CONFIG.MODAL_ID;

    const box = document.createElement('div');
    box.className = 'yd-modal-box';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'yd-modal-close';
    closeBtn.innerHTML = '닫기';
    closeBtn.addEventListener('click', removeModal);

    const iframe = document.createElement('iframe');
    iframe.src = url;

    box.appendChild(closeBtn);
    box.appendChild(iframe);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) {
        removeModal();
      }
    });

    bindModalIframeEvents(iframe);
  }

  function bindModalIframeEvents(iframe) {
    iframe.addEventListener('load', function() {
      try {
        const iwin = iframe.contentWindow;
        const idoc = iframe.contentDocument || iwin.document;
        const href = iwin.location.href || '';

        if (href.indexOf('/login') !== -1) {
          removeModal();
          window.location.href = href;
          return;
        }

        idoc.addEventListener('click', function(e) {
          const btn = e.target.closest('button, a');
          if (!btn) {
            return;
          }

          const text = (btn.textContent || '').trim();
          const onclickAttr = btn.getAttribute('onclick') || '';
          const isCheckoutBtn =
            btn.matches('.btn-group-justified .btn.right') &&
            (text.indexOf('결제하기') !== -1 || onclickAttr.indexOf('moveCart') !== -1);

          if (isCheckoutBtn) {
            stopEvent(e);
            removeModal();
            window.setTimeout(function() {
              window.location.href = '/shop_cart';
            }, 80);
            return;
          }

          if (text.indexOf('특가상품 더보기') !== -1) {
            stopEvent(e);
            removeModal();
          }
        }, true);
      } catch (err) {
        return;
      }
    });
  }

  function extractProductId(trigger) {
    const onclickText = trigger.getAttribute('onclick') || '';
    const onclickMatch = onclickText.match(/openProdDetailFromShoppingList\(\s*['"](\d+)['"]/);
    if (onclickMatch) {
      return onclickMatch[1];
    }

    const href = trigger.getAttribute('href') || '';
    const hrefMatch = href.match(/idx=(\d+)/);
    if (hrefMatch) {
      return hrefMatch[1];
    }
    return null;
  }

  function bindCustomProductModal() {
    if (window.SITE_SHOP_DETAIL && typeof window.SITE_SHOP_DETAIL.openProdDetailFromShoppingList === 'function') {
      window.SITE_SHOP_DETAIL.openProdDetailFromShoppingList = function() {};
    }

    document.body.addEventListener('click', function(e) {
      const trigger = e.target.closest(
        '[onclick*="openProdDetailFromShoppingList"], .shop-item._shop_item .item-thumbs a._fade_link, .shop-item._shop_item a.blocked'
      );
      if (!trigger) {
        return;
      }

      const prodId = extractProductId(trigger) || (function() {
        const item = trigger.closest('.shop-item._shop_item');
        const cartAnchor = item && qs('span.im-icon-wrap a[onclick*="openProdDetailFromShoppingList"]', item);
        return cartAnchor ? extractProductId(cartAnchor) : null;
      })();

      if (!prodId) {
        return;
      }

      stopEvent(e);
      openModal(window.location.origin + '/shop_view/?idx=' + prodId);
    }, true);
  }

  /* ═══ 배송일정 계산 ═══ */
  function isShipSchedulePaused() {
    const q = location.search.match(/[?&]yd_ship_pause=([01])(?:&|$)/);
    if (q) {
      return q[1] === '1';
    }
    const cfg = CONFIG.SHIP_SCHEDULE_PAUSE;
    if (!cfg || !cfg.until) {
      return false;
    }
    const end = Date.parse(cfg.until);
    return isFinite(end) && Date.now() < end;
  }

  function formatDate(date) {
    return (date.getMonth() + 1) + '/' + date.getDate() + '(' + CONFIG.DAYS[date.getDay()] + ')';
  }

  function isFreshProduct() {
    const title = (qs('h1, .goods_summary, .product-title') || {}).textContent || '';
    return /샐러드|그릭요거트|Fresh/i.test(title.trim());
  }

  function ydDay(key) { const p = key.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function inHoliday(key) {
    return (CONFIG.HOLIDAYS || []).some(function(g) { return g.periods.some(function(p) { return key >= p.off && key < p.back; }); });
  }

  /* 출고하는 날 = 평일 중 휴무(CONFIG.HOLIDAYS)가 아닌 날 */
  function isShipDay(date) {
    const day = date.getDay();
    if (day === 0 || day === 6) return false;
    const key = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
    return !inHoliday(key);
  }

  function getTodayCutoff(now) {
    const cutoff = new Date(now);
    if (isShipDay(now)) {
      cutoff.setHours(15, 0, 0, 0);
      return cutoff;
    }
    cutoff.setHours(0, 0, 0, 0);
    return cutoff;
  }

  function getNextShipDate(now) {
    const ship = new Date(now);
    const cutoff = getTodayCutoff(now);

    if (isShipDay(now) && now <= cutoff) {
      return ship;
    }

    ship.setDate(ship.getDate() + 1);
    while (!isShipDay(ship)) {
      ship.setDate(ship.getDate() + 1);
    }
    return ship;
  }

  function getNextCutoff(now) {
    const todayCutoff = getTodayCutoff(now);
    if (isShipDay(now) && now <= todayCutoff) {
      return todayCutoff;
    }

    const next = new Date(now);
    next.setDate(next.getDate() + 1);
    next.setHours(15, 0, 0, 0);

    while (!isShipDay(next)) {
      next.setDate(next.getDate() + 1);
      next.setHours(15, 0, 0, 0);
    }

    return next;
  }

  function dayDiff(from, to) {
    const a = new Date(from);
    a.setHours(0, 0, 0, 0);
    const b = new Date(to);
    b.setHours(0, 0, 0, 0);
    return Math.round((b - a) / 86400000);
  }

  function computeShippingTexts() {
    const now = new Date();
    const cutoff = getTodayCutoff(now);
    const beforeCutoff = isShipDay(now) && now <= cutoff;

    const ship = getNextShipDate(now);
    const arrival = new Date(ship);
    arrival.setDate(arrival.getDate() + 1);

    let shipLabel;
    if (beforeCutoff) {
      shipLabel = '오늘';
    } else if (dayDiff(now, ship) === 1) {
      shipLabel = '내일';
    } else {
      shipLabel = CONFIG.DAYS[ship.getDay()] + '요일';
    }

    const arrivalTomorrow = dayDiff(now, arrival) === 1;

    const nextCut = getNextCutoff(now);
    const cutDiff = dayDiff(now, nextCut);
    const cutDayLabel = cutDiff === 0 ? '오늘' : (cutDiff === 1 ? '내일' : CONFIG.DAYS[nextCut.getDay()] + '요일');

    const diff = nextCut - now;
    const hours = String(Math.floor(diff / 3600000)).padStart(2, '0');
    const minutes = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
    const seconds = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
    const hms = hours + ':' + minutes + ':' + seconds;

    return {
      title: shipLabel + ' 출발 · ' + formatDate(arrival) + ' 도착',
      pill: shipLabel + ' 출발',
      leftLabel: cutDayLabel + ' 오후 3시 마감',
      rightLabel: (arrivalTomorrow ? '내일' : formatDate(arrival)) + ' 도착',
      timerValue: hms,
      badge: beforeCutoff ? '오늘 출발' : '발송 안내',
      main: beforeCutoff ? '지금 주문시 내일 도착' : '지금 주문시 ' + shipLabel + ' 출발',
      timer: '마감까지 ' + hms
    };
  }

  /* ═══ 광고 랜딩 전용 3일 할인 타이머 ═══
     노출 조건: 메타 광고 랜딩 상품(PROMO.PRODUCTS) + 광고 유입(UTM/fbclid)으로 최초 진입.
     최초 진입 시각 기준 72시간이며 기기(localStorage)에 저장돼 재방문에도 이어진다.
     만료되면 표시하지 않는다(없는 할인을 표시하지 않기 위함).
     옵션 선택 중(바텀시트 열림)에는 숨긴다. */
  const PROMO = {
    PRODUCTS: ['672', '1117', '1138', '1218', '1240', '1241', '1260', '1263', '1264', '1265', '1266'],
    HOURS: 72,
    KEY: 'ydPromoEnd_'
  };

  function promoIdx() {
    const m = location.search.match(/[?&]idx=(\d+)/);
    return m ? m[1] : '';
  }

  function isAdEntry() {
    const p = new URLSearchParams(location.search);
    if (p.get('fbclid') || p.get('gclid')) {
      return true;
    }
    const src = (p.get('utm_source') || '').toLowerCase();
    const med = (p.get('utm_medium') || '').toLowerCase();
    if (/^(fb|ig|meta|facebook|instagram|an|msg)$/.test(src)) {
      return true;
    }
    return med === 'cpc' || med === 'paid' || med === 'paid_social';
  }

  /* 만료 시각(ms). 광고로 처음 들어왔을 때만 생성하고, 이후에는 저장된 값을 그대로 쓴다. */
  function promoDeadline(idx) {
    const key = PROMO.KEY + idx;
    let end = 0;
    try {
      end = parseInt(window.localStorage.getItem(key), 10) || 0;
    } catch (err) {}
    /* 만료된 뒤 광고로 다시 들어오면 3일을 새로 부여한다(진행 중이면 그대로 유지) */
    if ((!end || end <= Date.now()) && isAdEntry()) {
      end = Date.now() + PROMO.HOURS * 3600000;
      try {
        window.localStorage.setItem(key, String(end));
      } catch (err) {}
    }
    return end;
  }

  function promoTexts(end) {
    const left = end - Date.now();
    const d = Math.floor(left / 86400000);
    const h = String(Math.floor((left % 86400000) / 3600000)).padStart(2, '0');
    const m = String(Math.floor((left % 3600000) / 60000)).padStart(2, '0');
    const s = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
    return { value: (d > 0 ? d + '일 ' : '') + h + ':' + m + ':' + s };
  }

  function buildPromoCard() {
    const card = document.createElement('div');
    card.id = 'yd-promo-card';
    card.className = 'yd-promo-card';
    card.innerHTML =
      '<div class="yd-promo-top">' +
      '<div class="yd-promo-title">특가 할인 마감까지</div>' +
      '<div class="yd-promo-clock"><span class="yd-promo-label">남은 시간</span><span class="yd-promo-value"></span></div>' +
      '</div>';
    return card;
  }

  function setTextIfChanged(el, text) {
    if (el && el.textContent !== text) {
      el.textContent = text;
    }
  }

  function findHomeHeadingRows() {
    const rows = [];
    qsa('h1, h2, h3, h4, p, div, span, strong').forEach(function(el) {
      if ((el.textContent || '').replace(/\s+/g, '') === '윤식단전상품') {
        const row = el.closest('.doz_row');
        if (row && rows.indexOf(row) === -1) {
          rows.push(row);
        }
      }
    });
    return rows;
  }

  function cartBannerScrollSync() {
    const banner = qs('#yd-ship-banner-cart');
    const spacer = qs('#yd-ship-banner-spacer');
    if (!banner || !spacer) {
      return;
    }

    const headerH = getHeaderOffsetPx();
    const naturalTop = parseFloat(banner.dataset.naturalTop || '0');
    const shouldFix = naturalTop > 0 && (window.scrollY + headerH) > naturalTop;

    if (shouldFix && banner.dataset.ydFixed !== '1') {
      banner.dataset.ydFixed = '1';
      spacer.style.height = banner.offsetHeight + 'px';
      spacer.style.display = 'block';
      banner.style.position = 'fixed';
      banner.style.top = 'var(--site-header-height, 0px)';
      banner.style.left = '12px';
      banner.style.right = '12px';
      banner.style.margin = '8px 0';
      banner.style.zIndex = '9998';
      banner.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)';
    } else if (!shouldFix && banner.dataset.ydFixed === '1') {
      banner.dataset.ydFixed = '';
      spacer.style.display = 'none';
      banner.style.position = '';
      banner.style.top = '';
      banner.style.left = '';
      banner.style.right = '';
      banner.style.margin = '';
      banner.style.zIndex = '';
      banner.style.boxShadow = '';
    }
  }

  function bindShippingSchedule() {
    const onDetail = isProductDetailPage() && !isFreshProduct();
    const onHome = !IS_IFRAME && isHomePage();
    const onCart = !IS_IFRAME && isCartPage();

    if (!onDetail && !onHome && !onCart) {
      return;
    }

    /* 장바구니 상품 개수: DOM 구조와 무관하게 API로 판단 */
    let cartItemCount = null;

    function refreshCartCount() {
      fetch(CONFIG.CART_API, { credentials: 'same-origin' })
        .then(function(r) { return r.json(); })
        .then(function(j) {
          const m = j && j.data && j.data.meta;
          cartItemCount = m ? (parseInt(m.total_normal_cart_item_count, 10) || 0) : 0;
        })
        .catch(function() {});
    }

    const PILL_ICON =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
      '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/></svg>';

    function buildShipCard(idOrNull, extraClass) {
      const card = document.createElement('div');
      if (idOrNull) {
        card.id = idOrNull;
      }
      card.className = 'yd-ship-card' + (extraClass ? ' ' + extraClass : '');
      card.innerHTML =
        '<div class="yd-card-top">' +
        '<div class="yd-card-title"></div>' +
        '<div class="yd-card-timer"><span class="yd-timer-label">마감까지</span><span class="yd-timer-value"></span></div>' +
        '</div>' +
        '<div class="yd-card-track">' +
        '<div class="yd-track-line"></div>' +
        '<span class="yd-dot yd-dot-start"></span>' +
        '<span class="yd-dot yd-dot-end"></span>' +
        '<div class="yd-track-pill">' + PILL_ICON + '<span class="yd-pill-text"></span></div>' +
        '</div>' +
        '<div class="yd-card-labels"><span class="yd-label-left"></span><span class="yd-label-right"></span></div>';
      return card;
    }

    function updateShipCard(card, texts) {
      setTextIfChanged(qs('.yd-card-title', card), texts.title);
      setTextIfChanged(qs('.yd-timer-value', card), texts.timerValue);
      setTextIfChanged(qs('.yd-pill-text', card), texts.pill);
      setTextIfChanged(qs('.yd-label-left', card), texts.leftLabel);
      setTextIfChanged(qs('.yd-label-right', card), texts.rightLabel);
    }

    function syncHomeCardEdges(card) {
      /*
       * 홈에는 PC/모바일 상품 목록이 따로 있다. 보이는 첫 .shop-item의 폭을
       * 기준으로 삼으면 목록 가시성이 바뀔 때 배송 카드 폭도 함께 변한다.
       * 배송 카드는 제목 행의 컨테이너를 기준으로 고정해 두 화면에서 같은
       * 4px 좌우 여백을 유지한다.
       */
      if (card.dataset.ydW !== 'container') {
        card.dataset.ydW = 'container';
        card.style.width = 'calc(100% - 8px)';
        card.style.maxWidth = 'none';
        card.style.marginLeft = 'auto';
        card.style.marginRight = 'auto';
        card.style.boxSizing = 'border-box';
      }
    }

    function buildBanner(idOrNull) {
      const banner = document.createElement('div');
      if (idOrNull) {
        banner.id = idOrNull;
      }
      banner.className = 'yd-ship-banner';
      banner.innerHTML =
        '<span class="yd-badge"></span>' +
        '<span class="yd-main"></span>' +
        '<span class="yd-timer"></span>';
      return banner;
    }

    function updateBanner(banner, texts) {
      setTextIfChanged(qs('.yd-badge', banner), texts.badge);
      setTextIfChanged(qs('.yd-main', banner), texts.main);
      setTextIfChanged(qs('.yd-timer', banner), texts.timer);
    }

    function cardAfterRow(row) {
      let node = row.nextElementSibling;
      for (let i = 0; i < 3 && node; i += 1) {
        if (node.classList && node.classList.contains('yd-ship-card-home')) {
          return node;
        }
        node = node.nextElementSibling;
      }
      return null;
    }

    function tick() {
      /* 연휴 일시 숨김: 카드/배너 DOM은 유지·미삽입하고 노출만 막는다(광고 타이머 앵커 보존) */
      const paused = isShipSchedulePaused();
      const texts = paused ? null : computeShippingTexts();

      if (onDetail) {
        let card = qs('#yd-ship-card-detail');
        if (!card) {
          const anchor = ['.categorize-mobile.buy_btns', '.today_arrival_wrap', '.prod-detail-section']
            .map(function(sel) { return qs(sel); })
            .find(function(el) { return el && !el.closest('.yd-bs-native-source'); });
          if (anchor) {
            card = buildShipCard('yd-ship-card-detail', '');
            card.style.margin = '12px 0';
            if (anchor.classList.contains('prod-detail-section')) {
              anchor.insertAdjacentElement('beforebegin', card);
            } else {
              anchor.insertAdjacentElement('afterend', card);
            }
          }
        }
        if (card) {
          const cardWant = paused ? 'none' : '';
          if (card.style.display !== cardWant) {
            card.style.display = cardWant;
          }
          if (!paused) {
            updateShipCard(card, texts);
          }
        }
        ydMark('detailShipCard', !!card, card ? (paused ? '연휴 일시 숨김' : '표시됨') : '앵커 탐색 중');

        /* 광고 랜딩 전용 할인 타이머 — 배송 카드 바로 아래 */
        const pIdx = promoIdx();
        if (card && PROMO.PRODUCTS.indexOf(pIdx) >= 0) {
          const end = promoDeadline(pIdx);
          const live = end > Date.now();
          let promo = qs('#yd-promo-card');
          if (live && !promo) {
            promo = buildPromoCard();
            promo.style.margin = '12px 0';
            card.insertAdjacentElement('afterend', promo);
          }
          if (promo) {
            /* 옵션 선택 중에는 노출하지 않는다 */
            const hidden = !live || document.body.classList.contains('yd-bs-lock');
            const want = hidden ? 'none' : '';
            if (promo.style.display !== want) {
              promo.style.display = want;
            }
            if (!hidden) {
              setTextIfChanged(qs('.yd-promo-value', promo), promoTexts(end).value);
            }
          }
          ydMark('promoTimer', live, live ? '노출 중' : (end ? '기간 만료' : '광고 유입 아님'));
        }
      }

      if (onHome) {
        const rows = findHomeHeadingRows();
        let visibleCount = 0;
        rows.forEach(function(row) {
          let card = cardAfterRow(row);
          if (!card) {
            card = buildShipCard(null, 'yd-ship-card-home');
            row.insertAdjacentElement('afterend', card);
          }
          const rowHidden = row.offsetParent === null;
          const want = (rowHidden || paused) ? 'none' : '';
          if (card.style.display !== want) {
            card.style.display = want;
          }
          if (!rowHidden) {
            visibleCount += 1;
            syncHomeCardEdges(card);
          }
          if (!paused) {
            updateShipCard(card, texts);
          }
        });
        ydMark('homeShipCard', visibleCount > 0, (paused ? '연휴 일시 숨김 · ' : '') + '행 ' + rows.length + '개 / 노출 카드 ' + visibleCount + '개');
      }

      if (onCart) {
        let banner = qs('#yd-ship-banner-cart');

        /* 빈 장바구니 또는 연휴 일시 숨김이면 배너 제거 */
        if (banner && (cartItemCount === 0 || paused)) {
          const sp = qs('#yd-ship-banner-spacer');
          if (sp) {
            sp.remove();
          }
          banner.remove();
          banner = null;
        }

        /* React 영역 밖(장바구니 컴포넌트 바로 앞)에 삽입 → 재렌더에도 안 밀림 */
        if (!banner && !paused && cartItemCount !== null && cartItemCount > 0) {
          const host = qs('fo-shopping-cart') || qs('.shop-table._shop_table');
          if (host && host.parentNode) {
            banner = buildBanner('yd-ship-banner-cart');
            host.insertAdjacentElement('beforebegin', banner);
            const spacer = document.createElement('div');
            spacer.id = 'yd-ship-banner-spacer';
            banner.insertAdjacentElement('afterend', spacer);
          }
        }

        if (banner) {
          updateBanner(banner, texts);
          if (banner.dataset.ydFixed !== '1') {
            banner.dataset.naturalTop = String(banner.getBoundingClientRect().top + window.scrollY);
          }
          cartBannerScrollSync();
        }
        ydMark('cartBanner', !!banner || paused, paused ? '연휴 일시 숨김' : (banner
          ? '표시됨 (상품 ' + cartItemCount + '개)'
          : (cartItemCount === 0 ? '빈 장바구니: 미표시(정상)' : '장바구니 확인 중')));
      }
    }

    if (onCart) {
      refreshCartCount();
      window.setInterval(refreshCartCount, 10000);
      window.addEventListener('scroll', cartBannerScrollSync, { passive: true });
    }

    tick();
    window.setInterval(tick, 1000);
  }

  /* 무료배송 옵션은 쿠폰 적용 조건을 가격 바로 옆에서 확인할 수 있게 표시한다.
     커스텀 옵션 플로우가 아직 뜨지 않은 초기/복구 상태에서도 네이티브 옵션에 동일하게 적용한다. */
  function bindFreeShipOptionCouponNote() {
    if (!isProductDetailPage()) return;
    /* 1271 식단 세트는 쿠폰 없이 상품 배송비(8만 원 이상 무료)로 무료배송 — 쿠폰 안내를 붙이지 않는다 (2026-10-21) */
    if (/[?&]idx=1271(?:&|$)/.test(location.search)) return;
    function patch() {
      qsa(ydOptSel('#prod_options ')).forEach(function(anchor) {
        var name = ((anchor.querySelector('.margin-bottom-lg') || anchor).textContent || '').replace(/\s+/g, ' ').trim();
        var note = anchor.querySelector('.yd-option-coupon-note');
        if (!/무료배송/.test(name)) {
          if (note) note.remove();
          return;
        }
        if (note) return;
        var price = anchor.querySelector('.no-margin strong');
        if (!price || !price.parentElement) return;
        note = document.createElement('span');
        note.className = 'yd-option-coupon-note';
        note.textContent = '[쿠폰 받기 후 적용]';
        price.insertAdjacentElement('afterend', note);
      });
    }
    patch();
    ensureObserver('freeShipOptionCouponNote', patch);
  }

  /* ═══ 신규. 옵션 선택 플로우 (바텀시트 UI — 레갈로 시안 이식) ═══
     대상 상품에서 네이티브 옵션 UI를 숨기고 3단계 바텀시트로 대체한다.
     옵션·가격은 네이티브 DOM에서 동적으로 읽고, 선택은 네이티브 클릭으로 위임한다. */
  function bindOptionFlow() {
    if (!isProductDetailPage()) return;
    document.documentElement.classList.add('yd-product-detail-page');
    var flowIdx = new URLSearchParams(location.search).get('idx') || '';
    /* 도시락 종류 탭(2026-10-01 대표 지시) 미리보기 스위치: 주소에 ?yd_tab4=1 이 있을 때만 새 옵션창(이름 탭·실제 가격·소스 추가).
       대표 승인 전이라 손님 화면은 그대로 둔다 — 승인되면 TAB4_ENABLED를 true로 바꿔 전체 적용 */
    var TAB4_ENABLED = true; /* 2026-10-01 대표 지시 '전체 적용' (v3.169) */
    /* ?yd_tab4=0 이면 예전 옵션창(비교·긴급 확인용), ?yd_tab4=1 이면 강제 켬 */
    var tab4On = /[?&]yd_tab4=1(?:&|$)/.test(location.search) || (TAB4_ENABLED && !/[?&]yd_tab4=0(?:&|$)/.test(location.search));
    /* 밥도감+단백밥 상품(672·1264·1265)의 새 옵션창 문구 — 합계 단위도 '도시락' */
    var TAB4_WHOLESALE_COPY = {
      '1098': { title: '윤식단 단백밥', headline: '도시락 메뉴를 6개 이상 골라주세요.', lead: '원하는 도시락을 자유롭게 섞어 총 6개 이상 선택할 수 있습니다.' },
      '1111': { title: '윤식단 단백밥', headline: '도시락 메뉴를 6개 이상 골라주세요.', lead: '원하는 도시락을 자유롭게 섞어 총 6개 이상 선택할 수 있습니다.' }
    };
    var SET_COPY_BASE = { scheme: 'set', min: 1, unit: '세트', title: '윤식단 단백밥 세트', headline: '원하는 세트를 골라 주세요.', lead: '세트마다 담긴 메뉴와 팩 수가 달라요. 18·20팩 세트는 무료배송입니다.' };
    var SET_COPY = { '675': SET_COPY_BASE, '1227': SET_COPY_BASE };
    var TAB4_COPY = { headline: '도시락 메뉴를 6개 이상 골라주세요.', lead: '원하는 도시락을 자유롭게 섞어 총 6개 이상 선택할 수 있습니다.', unit: '도시락' };
    /* 상품별 세부 오버라이드 (자동 감지 값 덮어쓰기) */
    var FLOW_OVERRIDES = {
      '88': { min: 6,
              headline: '단백밥 메뉴를 6개 이상 골라주세요.',
              lead: '총 6개 이상 선택해 주세요. 이 할인 상품은 1인당 구매수량 확인을 위해 로그인 후 구매할 수 있습니다.' },
      '672': { min: 6,
               headline: '단백밥 메뉴를 6개 이상 골라주세요.',
               lead: 'S, L, 프리미엄을 자유롭게 섞어 총 6개 이상 선택할 수 있습니다.' },
      /* 1264 = 672 복제 광고 랜딩(밥도감+단백밥, 2026-09-30) — 672와 같은 설정 */
      '1264': { min: 6,
               headline: '단백밥 메뉴를 6개 이상 골라주세요.',
               lead: 'S, L, 프리미엄을 자유롭게 섞어 총 6개 이상 선택할 수 있습니다.' },
      /* 1265 = 1264 복제 회사 점심(S1) 광고 랜딩(밥도감+단백밥, 2026-10-01) — 1264와 같은 설정 */
      '1265': { min: 6,
               headline: '단백밥 메뉴를 6개 이상 골라주세요.',
               lead: 'S, L, 프리미엄을 자유롭게 섞어 총 6개 이상 선택할 수 있습니다.' },
      /* 1266 = 1265 복제 애덤 밥도감 광고 랜딩(가성비 미친 도시락, 밥도감+단백밥, 2026-10-01) — 1265와 같은 설정 */
      '1266': { min: 6,
               headline: '단백밥 메뉴를 6개 이상 골라주세요.',
               lead: 'S, L, 프리미엄을 자유롭게 섞어 총 6개 이상 선택할 수 있습니다.' },
      '1098': { min: 6, scheme: 'size', categories: ['L', 'P'],
                title: '윤식단 단백밥 L · 프리미엄',
                headline: '단백밥 L·프리미엄 메뉴를 6개 이상 골라주세요.',
                lead: '원하는 L·프리미엄 메뉴를 자유롭게 섞어 총 6개 이상 선택할 수 있습니다.' },
      '1261': { min: 1,
                title: '알약빌더 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '오리지널 L 12팩·20팩 세트 · 전 구성 무료배송 · 쿠폰·적립금은 적용되지 않습니다.' },
      /* 1269 = 1261 복제 승준님(@txthy.os) 공동구매 베스트 5종 12팩·20팩(2026-10-26~30). 12팩은 유료배송 3,900원이라 GROUPBUY_FREE_SHIP_IDS에는 넣지 않는다(9만원 게이지 유지) */
      '1269': { min: 1,
                title: '승준님 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '베스트 5종 12팩·20팩 세트 · 20팩 무료배송 · 쿠폰·적립금은 적용되지 않습니다.' },
      /* 1274 = 1261 복제 굿머슬(@good_muscle) 공동구매 오리지널 L 12팩·20팩(2026-11-09~13). 12팩은 유료배송 3,900원이라 GROUPBUY_FREE_SHIP_IDS에는 넣지 않는다(9만원 게이지 유지) */
      '1274': { min: 1,
                title: '굿머슬 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '오리지널 L 12팩·20팩 세트 · 20팩 무료배송 · 쿠폰·적립금은 적용되지 않습니다.' },
      /* 1275 = 1274 복제 채미(YT 채미) 공동구매 단백밥 5가지 맛 12팩·20팩 + 단백밥10·순수단백10 세트 2종(2026-12-03~07). 배송은 10/28 약속대로 12팩만 3,900원·나머지 무료 = 1275 전용 배송 템플릿(3,900원·7만원 이상 무료)이라 GROUPBUY_FREE_SHIP_IDS에는 넣지 않는다(아임웹 기본 무료배송 안내가 7만원 기준으로 보임, v3.198 전 세트 무료는 대표 정정으로 되돌림). 상품명에 '순수단백·돈다리살'이 있어 순수단백 계열로 잡히므로 단위 글자는 '세트'로 */
      '1275': { min: 1, unit: '세트',
                title: '채미 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '단백밥 5가지 맛 12팩·20팩 · 단백밥+순수단백 20팩 · 12팩만 배송비 3,900원 · 쿠폰·적립금은 적용되지 않습니다.' },
      /* 1276 = 1274 복제 투원제로(@two_onezero) 공동구매 단백밥 골고루 세트 12팩·20팩(2026-11-16~20). 12팩은 유료배송 3,900원(1260과 같은 9만원 템플릿)이라 GROUPBUY_FREE_SHIP_IDS에는 넣지 않는다(9만원 게이지 유지). 상품명에 '돈다리살'이 있어 단위 글자는 '세트'로 */
      '1276': { min: 1, unit: '세트',
                title: '투원제로 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '단백밥 골고루 12팩·20팩 세트 · 20팩 무료배송 · 쿠폰·적립금은 적용되지 않습니다.' },
      /* 1277 = 1276 복제 배고픈 빵떡이(@hungrybd) 공동구매 단백밥 5가지 맛 12팩 1구성(2026-12-14~18, 12/7 돈다리살 단종으로 함박 4팩). 배송비 3,900원(1276과 같은 9만원 템플릿)이라 GROUPBUY_FREE_SHIP_IDS에는 넣지 않는다. 상품명에 '돈다리살'이 있어 단위 글자는 '세트'로 */
      '1277': { min: 1, unit: '세트',
                title: '배고픈 빵떡이 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '단백밥 5가지 맛 12팩 세트(그릴드 함박 4팩) · 배송비 3,900원 · 쿠폰·적립금은 적용되지 않습니다.' },
      /* 1278 = 1277 복제 헬찌(@hell_zzie) 공동구매 순수단백 저당 세트 4구성(맛보기 A·B 38,000·39,600 / 실속 C·D 56,600·72,100, 2026-11-19 17:00~11-25). 전 세트 배송비 3,900원(9만원 템플릿)이라 GROUPBUY_FREE_SHIP_IDS에는 넣지 않는다. 상품명에 '순수단백'이 있어 순수단백 계열로 잡히므로 단위 글자는 '세트'로 */
      '1278': { min: 1, unit: '세트',
                title: '헬찌 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '순수단백 저당 세트 맛보기 2종·실속 2종 · 배송비 3,900원 · 쿠폰·적립금은 적용되지 않습니다.' },
      /* 1279 = 1277 복제 혼술 502호(@honsul502) 공동구매 단백밥 6가지 맛 12팩 62,400 + 밸런시 2종 16팩 47,500(옵션 차액 -14,900), 2026-11-27~12-01. 두 세트 배송비 3,900원(9만원 템플릿). 상품명에 '밸런시'가 있어 밸런시 계열로 잡히므로 단위 글자는 '세트'로 */
      '1279': { min: 1, unit: '세트',
                title: '혼술 502호 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '단백밥 6가지 맛 12팩·밸런시 2종 16팩 · 배송비 3,900원 · 쿠폰·적립금은 적용되지 않습니다.' },
      /* 1280 = 1276 복제 남태런(YT @남태런·IG @namtae90) 공동구매 단백밥 5가지 맛 12팩 60,720(+배송비 3,900)·20팩 103,400 무료(2026-11-22~26). 12팩은 유료배송이라 GROUPBUY_FREE_SHIP_IDS에는 넣지 않는다(1276과 같은 9만원 템플릿·게이지 유지). 단위 글자는 1276과 같게 '세트'로 */
      '1280': { min: 1, unit: '세트',
                title: '남태런 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '단백밥 5가지 맛 12팩·20팩 세트 · 20팩 무료배송 · 쿠폰·적립금은 적용되지 않습니다.' },
      /* 1293 = 1278 복제 알콜솜(YT @alcoholsom) 공동구매 순수단백 저당 제육 100g 20팩 40,500·30팩 58,000(2026-11-26 18:00~11-30). 두 세트 배송비 3,900원(9만원 템플릿)이라 GROUPBUY_FREE_SHIP_IDS에는 넣지 않는다. 상품명에 '순수단백'이 있어 순수단백 계열로 잡히므로 단위 글자는 '세트'로 */
      '1293': { min: 1, unit: '세트',
                title: '알콜솜 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '순수단백 저당 제육 100g 20팩·30팩 · 배송비 3,900원 · 쿠폰·적립금은 적용되지 않습니다.' },
      /* 1295 = 1274 복제 또또런(YT @또또런) 챌린지 회원 전용 비공개 판매(2026-12-14~12-31) 오리지널 12팩 58,800·20팩 97,800 / 믹스 12팩 60,720·20팩 103,400. 12팩은 유료배송 3,900원(9만원 템플릿)이라 GROUPBUY_FREE_SHIP_IDS에는 넣지 않는다 */
      /* 1297 = 1274 복제 나언칠(YT @나언칠) 공구(2026-12-26 18:00~12-30) 제육·불고기·함박 12팩 66,700(+3,900) / 20팩 103,890 무료. 12팩은 유료배송(9만원 템플릿)이라 GROUPBUY_FREE_SHIP_IDS에는 넣지 않는다 */
      /* 1300·1301 = 댕핏(YT @댕핏 fit) 공구(2027-01-04~01-08). 1300 = 1277 복제 순수단백 제육15+불고기15 30팩 64,500 무료배송 템플릿 / 1301 = 1274 복제 12팩 54,800·20팩 70,100 각 +3,900(9만원 템플릿이라 GROUPBUY_FREE_SHIP_IDS에는 1300만) */
      '1300': { min: 1, unit: '세트',
                title: '댕핏 × 윤식단 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '저당 제육 15팩 + 저당 불고기 15팩 · 무료배송 · 쿠폰·적립금은 적용되지 않습니다.' },
      '1301': { min: 1, unit: '세트',
                title: '댕핏 × 윤식단 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '12팩 / 20팩 세트 · 배송비 3,900원 · 쿠폰·적립금은 적용되지 않습니다.' },
      '1297': { min: 1, unit: '세트',
                title: '나언칠 × 윤식단 공동구매',
                headline: '세트를 선택해 주세요.',
                lead: '단백밥 제육·불고기·함박 12팩/20팩 세트 · 20팩 무료배송 · 쿠폰·적립금은 적용되지 않습니다.' },
      '1295': { min: 1, unit: '세트',
                title: '또또런 챌린지 회원 전용',
                headline: '세트를 선택해 주세요.',
                lead: '단백밥 오리지널·믹스 12팩·20팩 세트 · 20팩 무료배송 · 쿠폰·적립금은 적용되지 않습니다.' },
      '1111': { min: 6, scheme: 'size', categories: ['S'],
                title: '윤식단 단백밥 S',
                headline: '단백밥 S 메뉴를 6개 이상 골라주세요.',
                lead: '원하는 S 메뉴를 자유롭게 섞어 총 6개 이상 선택할 수 있습니다.' }
    };
    var cfg = null; /* 옵션 로드 후 buildFlowCfg()가 확정 */
    if (document.getElementById('yd-bs-root')) return;
    window.__YD_FLOW_ACTIVE__ = true;

    var money = function(n){ return (Number(n)||0).toLocaleString('ko-KR') + '원'; };
    var escT = function(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
    var copyFitClass = function(v){ var len = Array.from(String(v).replace(/\s+/g,'')).length; return len > 30 ? ' is-copy-long' : len > 22 ? ' is-copy-medium' : ''; };
    var normalizeT = function(s){ return String(s||'').replace(/ /g,' ').replace(/\s+/g,' ').trim(); };
    var numberFrom = function(s){ return Number(String(s||'').replace(/[^0-9-]/g,'')) || 0; };

    var step = 1, activeTab = null, cartPopup = false, rafId = 0, followupTimer = 0, prevLv1Sel = '';
    var wrapLabels = [], prevMainsLen = 0;
    var flowBooted = false, bootWatcher = null, bootLoadedAt = 0;
    var cartSubtotal = 0, cartSubtotalReady = false, cartSubtotalLoading = false;
    var pendingNames = new Set();
    var pendingQty = new Map(); /* 낙관 표시용 목표 수량 — 네이티브가 목표에 도달할 때까지 유지 */

    var root = document.createElement('section');
    root.id = 'yd-bs-root';
    root.dataset.mode = 'flow';
    root.setAttribute('aria-label', '상품 옵션 선택');
    root.innerHTML = '';
    document.documentElement.appendChild(root);
    fitRootToVisibleViewport(root);

    var optionNameOf = function(a){ return normalizeT(a && (a.querySelector('.margin-bottom-lg') || {}).textContent || a && a.textContent); };
    var isNoticeOption = function(name){ return /주말\s*수령|배송메모/.test(name); };
    var priceFromAnchor = function(a){
      var el = a && a.querySelector('.no-margin strong');
      var text = normalizeT(el ? el.textContent : '');
      return text ? numberFrom(text) : null;
    };
    var unitLabelFromAnchor = function(a){
      var el = a && (a.querySelector('.option_badge') || ((a.closest && a.closest('.dropdown-item')) ? a.closest('.dropdown-item').querySelector('.option_badge') : null));
      var match = normalizeT(el ? el.textContent : '').match(/^(100g|1팩)(?:당)?\s*([0-9,]+)원$/);
      if (!match) return '';
      return match[1] + '당 ' + String(Number(match[2].replace(/,/g, ''))).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원';
    };

    /* 계열(단백밥/밸런시/순수단백)·스킴·최소수량 자동 감지 — 새 상품에도 즉시 적용 */
    function buildFlowCfg() {
      var rawTitle = normalizeT(((document.querySelector('#prod_detail h1') || document.querySelector('h1') || {}).textContent) || document.title.split(':')[0] || '');
      var fam;
      if (/밸런시|곡물볶음밥/.test(rawTitle)) fam = { k: 'balancy', unit: '밸런시', label: '밸런시', theme: 'yd-bs-family-balancy' };
      else if (/순수\s*단백|그릴드\s*포크|돈다리살/.test(rawTitle)) fam = { k: 'soonsu', unit: '순수단백', label: '순수단백', theme: 'yd-bs-family-soonsu' };
      else if (/단백밥|단백질\s*도시락|제육|불고기|함박|훈제오리|닭가슴살|단백질/.test(rawTitle)) fam = { k: 'danbaekbap', unit: '단백밥', label: '단백밥', theme: '' };
      else fam = { k: 'generic', unit: '상품', label: '', theme: '' };
      var reqNames = Array.from(document.querySelectorAll(ydOptSel('#prod_options ', 'Require'))).map(optionNameOf);
      var ov = FLOW_OVERRIDES[flowIdx] || {};
      var hasReq = function(re) { return reqNames.some(function(n) { return re.test(n); }); };
      /* 밥도감+단백밥 혼합 상품(672·1264, 옵션명 '[01 밥도감] …'·'[13 단백밥] …')도 도시락 종류 탭으로 그린다 (2026-10-01 대표 지시) */
      /* 단품 골라담기 옵션명은 '[01 밥도감] …'·'[13 단백밥] …'처럼 번호가 붙는다 — 세트 상품(675 '7. [신제품/12팩] 밥도감 전메뉴')이 걸리지 않게 번호 꼴로만 본다 */
      /* 2026-10-20 밥도감 분리: 672는 밥도감 옵션을 빼고 '[13 단백밥] …' 번호 옵션만 남았다 → 번호 붙은 단백밥 옵션만 있어도 같은 탭 화면으로 그린다
         (안 그러면 예전 줄 목록·'+700원' 추가금 표시로 돌아간다) */
      var mixedLines = tab4On && hasReq(/^\[\s*\d+\s*단백밥\s*\]/);
      /* 밥도감만 있는 상품(1262): 탭 1개라 탭 줄은 숨기고 메뉴 설명·실제 가격만 새 방식으로 */
      var bapdogamOnly = tab4On && !mixedLines && reqNames.length > 0 && hasReq(/^\[\s*\d+\s*밥도감\s*\]/) &&
        reqNames.every(function(n) { return /밥도감/.test(n) || isNoticeOption(n); });
      var detectedScheme = ((hasReq(/^\[S\]/i) && hasReq(/^\[L\]/i)) || mixedLines || bapdogamOnly) ? 'size' : 'groups';
      if (mixedLines) ov = Object.assign({}, ov, TAB4_COPY);
      if (bapdogamOnly) ov = Object.assign({ min: 1, headline: '도시락 메뉴를 골라주세요.', lead: '원하는 도시락을 자유롭게 섞어 담을 수 있습니다.', unit: '도시락' }, ov);
      /* 50g([L])+저당 한식만 있고 [S]가 없는 단백밥 상품(1260·1251)도 2탭으로 (2026-10-01 대표 지시). 최소 수량은 지금 그대로(재정의 없으면 1) */
      var lineAndPremium = tab4On && !mixedLines && fam.k === 'danbaekbap' && !ov.scheme && !hasReq(/^\[S\]/i) &&
        hasReq(/^\[L\]/i) && hasReq(premiumPattern);
      if (lineAndPremium) {
        detectedScheme = 'size';
        ov = Object.assign({ min: 1, headline: '도시락 메뉴를 골라주세요.', lead: '원하는 도시락을 자유롭게 섞어 담을 수 있습니다.', unit: '도시락' }, ov);
      }
      /* 도매 1098·1111: 제목·안내문의 L·프리미엄/S 글자를 새 탭 이름에 맞춘다(긴 제목 잘림도 해결) */
      if (tab4On && TAB4_WHOLESALE_COPY[flowIdx]) ov = Object.assign({}, ov, TAB4_WHOLESALE_COPY[flowIdx]);
      /* 단백밥 세트(675·1227): 세트 고르기 화면 (2026-10-02). ?yd_set=0 이면 예전 줄 목록 */
      if (tab4On && SET_COPY[flowIdx] && !/[?&]yd_set=0(?:&|$)/.test(location.search)) ov = Object.assign({}, ov, SET_COPY[flowIdx]);
      var scheme = ov.scheme || detectedScheme;
      var min = ov.min != null ? ov.min : (scheme === 'size' ? 6 : 1);
      cfg = {
        family: fam.k,
        unit: ov.unit || fam.unit,
        scheme: scheme,
        categories: ov.categories || null,
        min: min,
        title: ov.title || (fam.label ? '윤식단 ' + fam.label : rawTitle.slice(0, 22)),
        headline: ov.headline || (scheme === 'size'
          ? fam.unit + ' 메뉴를 ' + min + '개 이상 골라주세요.'
          : '원하는 구성을 선택해 주세요.'),
        lead: ov.lead || (scheme === 'size'
          ? '자유롭게 섞어 총 ' + min + '개 이상 선택할 수 있습니다.'
          : '메뉴·수량·세트 구성을 자유롭게 선택할 수 있습니다.')
      };
      /* v3.193 단백밥·밥도감 최소 주문 = 금액(2026-10-21 대표 결정): GROUP_MIN.ids 상품은 장바구니 금액 + 지금 고른 금액이 기준 금액 이상이면 담을 수 있다.
         담을 수 있는지는 groupNeed(s)가 정한다 — cfg.min은 화면 배치(담은 상품 카드 등)에만 쓴다.
         위 설명 줄은 두지 않는다(10/21 대표: 버튼 글자 'N원 더 골라주세요'와 아래 합계 줄로만 안내) */
      if (GROUP_MIN.ids[flowIdx] && !groupMinOff()) {
        cfg.group = true;
        /* 제목은 휴대폰 폭에서 잘리지 않게 짧게 */
        cfg.headline = '도시락 메뉴를 골라주세요.';
        cfg.lead = '';
        loadGroupNativeMin();
      }
      if (fam.theme) root.classList.add(fam.theme);
      root.setAttribute('aria-label', cfg.title + ' 옵션 선택');
    }

    var ADDON_LABEL = /소스|아이스팩|알룰로스|추가/;
    var MAIN_LABEL = /골라담기|단품|세트|SET|구성|선택하기/i;

    /* v3.191 옵션 이름의 '무료배송' 꼬리표 — 구성 금액(판매가 + 옵션가)이 9만 원 미만이면 옵션창에서 숨긴다(2026-10-20 대표 결정:
       반찬 '[3세트 무료배송]'도 9만 원 미만이면 배송비가 붙는다). '[3세트 무료배송]'→'[3세트]', '[10%할인+무료배송]'→'[10%할인]'.
       표시용만 — data 속성·네이티브 클릭은 원본 이름. 개편 화면 mall2.js 구성 고르기(o.price < FREE_SHIP)와 같은 기준 */
    var optionPriceByName = new Map();
    function freeShipTagShown(name) {
      var str = String(name);
      if (!/무료배송/.test(str)) return str;
      var diff = optionPriceByName.get(str);
      if (productBasePrice() + (Number(diff) || 0) >= CONFIG.FREE_SHIP_THRESHOLD) return str;
      return normalizeT(str.replace(/\s*([\[(])([^\])]*?)\s*\+?\s*무료\s*배송\s*([\])])/g, function(a, open, x, close) {
        x = x.replace(/[+\s]+$/, '');
        return x ? ' ' + open + x + close : '';
      }));
    }

    /* 네이티브 옵션 카탈로그: 그룹(필수/선택, 주상품/추가상품)과 항목·가격 */
    function buildCatalog() {
      var groups = [], itemInfo = new Map();
      document.querySelectorAll('#prod_options .form-select-wrap').forEach(function(wrap, wrapIndex) {
        var anchors = Array.from(wrap.querySelectorAll(ydOptSel('')));
        if (!anchors.length) return;
        var kind = ydOptOnclick(anchors[0]).indexOf('selectRequireOption') !== -1 ? 'Require' : 'Optional';
        /* 조합형: 선택 후 토글 텍스트가 선택값으로 바뀌므로 부팅 시 캐시한 라벨을 우선 사용 */
        var rawLabel = wrapLabels[wrapIndex] ||
                       normalizeT(wrap.previousElementSibling ? wrap.previousElementSibling.textContent : '') ||
                       normalizeT((wrap.querySelector('.dropdown-toggle') || {}).textContent || '');
        var label = rawLabel.replace(/\(선택\)\s*$/, '').replace(/[▪️⭐🍀]/g, '').trim() || '옵션';
        var items = [], seen = new Set();
        anchors.forEach(function(a) {
          var n = optionNameOf(a);
          if (!n || isNoticeOption(n) || seen.has(n)) return;
          seen.add(n);
          items.push([n, priceFromAnchor(a), unitLabelFromAnchor(a)]);
          optionPriceByName.set(n, priceFromAnchor(a));
        });
        if (!items.length) return;
        var isAddon = ADDON_LABEL.test(label);
        var main = kind === 'Require' ? true : (!isAddon && MAIN_LABEL.test(label));
        groups.push({ label: label, kind: kind, main: main, items: items });
        items.forEach(function(it) { itemInfo.set(it[0], { kind: kind, main: main }); });
      });
      return { groups: groups, itemInfo: itemInfo };
    }

    var nativeLink = function(kind, name) {
      return Array.from(document.querySelectorAll(ydOptSel('#prod_options ', kind))).find(function(a) { return optionNameOf(a) === name; });
    };
    var labelOfRow = function(row) {
      var el = row.querySelector('.area_tit span');
      var full = normalizeT(el ? el.textContent : '');
      return full.indexOf(': ') !== -1 ? normalizeT(full.slice(full.indexOf(': ') + 2)) : full;
    };
    var rowsOf = function() {
      return Array.from(document.querySelectorAll('#prod_selected_options > .opt_block:not(.total)')).map(function(row) {
        var cnt = row.querySelector('input._count');
        var priceEl = row.querySelector('.area_price');
        return { row: row, label: labelOfRow(row), qty: parseInt(cnt ? cnt.value : '1', 10) || 1,
                 nativeRequired: row.classList.contains('_selected_require_option'),
                 priceText: normalizeT(priceEl ? priceEl.textContent : '') };
      });
    };
    function flowState() {
      var cat = buildCatalog();
      var all = rowsOf();
      all.forEach(function(x) {
        var t = pendingQty.get(x.label);
        if (t === undefined) { pendingNames.delete(x.label); return; }
        if (x.qty === t) { pendingQty.delete(x.label); pendingNames.delete(x.label); }
        else { x.qty = t; }
      });
      var isMain = function(x) { var info = cat.itemInfo.get(x.label); return info ? info.main : x.nativeRequired; };
      var req = all.filter(isMain), opt = all.filter(function(x) { return !isMain(x); });
      var totalEl = document.querySelector('#prod_selected_options .total_price');
      var total = normalizeT(totalEl ? totalEl.textContent : '0원');
      return { cat: cat, all: all, req: req, opt: opt,
               reqQty: req.reduce(function(s, x) { return s + x.qty; }, 0),
               optQty: opt.reduce(function(s, x) { return s + x.qty; }, 0),
               total: total, totalValue: numberFrom(total) };
    }

    /* 조합형 1단 선택 감지: 필수 셀렉트 토글에 표시된 선택값 */
    function selectedToggleNames() {
      var names = new Set();
      document.querySelectorAll('#prod_options .form-select-wrap').forEach(function(wrap) {
        var t = normalizeT((wrap.querySelector('.dropdown-toggle') || {}).textContent || '');
        if (t) names.add(t);
      });
      return names;
    }

    /* 사이즈 스킴(단백밥): S / L / 프리미엄 / 밥도감 분류 — 밥도감에도 함박이 있으므로 밥도감을 먼저 본다 */
    /* 돈다리살 고추장맛(단백밥 신메뉴)도 저당 한식 탭 (2026-10-08 대표 지시) */
    var premiumPattern = /함박|쌈장|불고기|제육|훈제오리|돈다리살/;
    var categoryOf = function(name) {
      if (tab4On && /밥도감/.test(name)) return 'B';
      if (premiumPattern.test(name)) return 'P';
      return /^\[S\]/i.test(name) || (tab4On && /S\s*사이즈/i.test(name)) ? 'S' : 'L';
    };
    /* S 전용 도매 상품처럼 옵션명에 [S] 접두사가 없는 단일 라인은 전부 지정 탭으로 묶는다. */
    var flowCategoryOf = function(name) {
      return cfg && cfg.categories && cfg.categories.length === 1 ? cfg.categories[0] : categoryOf(name);
    };
    /* 탭·확인 행 이름: S/L 글자 대신 도시락 이름 (2026-10-01 대표 지시, S 단백질은 라벨 38g) — 탭에서는 줄 단위로 끊어 쓴다 */
    /* 예전 탭 모양(큰 글씨 · 작은 글씨 · 맨 아래 줄)에 이름을 넣는다 (2026-10-01 대표 지시: S=단백질 38g 닭가슴살 도시락, L=단백질 50g 닭가슴살 도시락, 프리미엄=저당 한식 도시락, 밥도감=맛있는 도시락 [밥도감]) */
    var CATEGORY_LINES = { S: ['단백질 38g', '닭가슴살 도시락', '325g'], L: ['단백질 50g', '닭가슴살 도시락', '420g'], P: ['저당 한식', '도시락', ''], B: ['맛있는', '도시락', '[밥도감]'] };
    /* 1260(광고 랜딩, 2026-12-16 대표 지시): 첫 옵션 = [S]오리지널 4,990원. S 한 가지뿐이라 탭을 따로 두지 않고 닭가슴살 탭 맨 위에 같이 보인다(카드 설명은 '단백질 38g' 그대로) */
    var sWithL = flowIdx === '1260';
    var categoryLines = function(v) { return sWithL && v === 'L' ? ['단백질 38·50g', '닭가슴살 도시락', '325·420g'] : CATEGORY_LINES[v] || CATEGORY_LINES.L; };
    var categoryLabel = function(v) {
      if (!tab4On) return v === 'S' ? '단백밥 S' : v === 'P' ? '프리미엄' : '단백밥 L';
      var l = CATEGORY_LINES[v] || CATEGORY_LINES.L;
      return l[0] + ' ' + l[1] + (v === 'B' ? ' ' + l[2] : '');
    };

    function scheduleRender(withFollowup) {
      if (!rafId) rafId = requestAnimationFrame(function() { rafId = 0; render(); });
      if (withFollowup) { clearTimeout(followupTimer); followupTimer = setTimeout(function() { scheduleRender(false); }, 24); }
    }
    function showPendingSelection(name, nextQty) {
      /* 같은 상품의 모든 노출 지점(카드·미니수량·검토행)에 즉시 반영 */
      var controls = Array.from(root.querySelectorAll('[data-pick],[data-addon],[data-plus],[data-minus]')).filter(function(el) {
        return el.dataset.pick === name || el.dataset.addon === name || el.dataset.plus === name || el.dataset.minus === name;
      });
      var seenCards = new Set();
      controls.forEach(function(control) {
        var card = control.closest('.yd-bs-set-card,.yd-bs-sauce-chip,.yd-bs-menu-card,.yd-bs-addon-choice,.yd-bs-review-row');
        if (!card || seenCards.has(card)) return;
        seenCards.add(card);
        card.classList.add('is-selected', 'is-pending');
        card.setAttribute('aria-busy', 'true');
        var main = card.querySelector('[aria-pressed]');
        if (main) main.setAttribute('aria-pressed', 'true');
        var qty = card.querySelector('.yd-bs-qty-mini strong, .yd-bs-qty strong');
        if (qty && Number.isFinite(nextQty)) qty.textContent = String(Math.max(0, nextQty));
        var add = card.querySelector('.yd-bs-menu-plus,.yd-bs-addon-plus');
        if (add && Number(nextQty) > 0) {
          /* 0→1 첫 담기: 네이티브 응답을 기다리지 않고 즉시 수량 컨트롤로 교체 (체감 속도) */
          var mini = document.createElement('span');
          mini.className = 'yd-bs-qty-mini';
          mini.innerHTML = '<button aria-label="수량 줄이기">−</button><strong aria-live="polite">' + Math.max(1, Number(nextQty)) + '</strong><button aria-label="수량 늘리기">＋</button>';
          mini.querySelectorAll('button')[0].dataset.minus = name;
          mini.querySelectorAll('button')[1].dataset.plus = name;
          add.replaceWith(mini);
        }
      });
    }
    function markPending(name, trigger, nextQty) {
      pendingNames.add(name);
      if (Number.isFinite(nextQty)) pendingQty.set(name, Math.max(0, nextQty));
      showPendingSelection(name, nextQty);
      trigger();
      scheduleRender(true);
      /* 안전망: 네이티브가 4초 내 목표에 못 오면 낙관 표시 해제(실상태로 복귀)
         — 아임웹 개편 후 행 생성이 비동기화되어 1.5초로는 정상 응답도 오탈락 */
      setTimeout(function() { if (pendingNames.delete(name)) { pendingQty.delete(name); scheduleRender(false); } }, 4000);
    }
    function changeQty(item, dir) {
      var links = item.row.querySelectorAll('.option_btn_tools a');
      markPending(item.label, function() {
        if (dir > 0) { if (links[1]) links[1].click(); }
        else if (item.qty > 1) { if (links[0]) links[0].click(); }
        else { var rm = item.row.querySelector('.area_tit a'); if (rm) rm.click(); }
      }, Math.max(0, item.qty + dir));
    }
    function removeFlowItem(item) {
      markPending(item.label, function() { var rm = item.row.querySelector('.area_tit a'); if (rm) rm.click(); }, 0);
    }
    function selectByName(name) {
      if (pendingNames.has(name)) return;
      var s = flowState();
      var found = s.all.find(function(x) { return x.label === name; });
      if (found) { changeQty(found, 1); return; }
      var info = s.cat.itemInfo.get(name);
      var kind = info ? info.kind : 'Require';
      markPending(name, function() { var a = nativeLink(kind, name); if (a) a.click(); }, 1);
    }

    function loadCartSubtotal() {
      if (cartSubtotalLoading) return;
      cartSubtotalLoading = true;
      fetch(CONFIG.CART_API, { credentials: 'same-origin', cache: 'no-store' })
        .then(function(r) { if (!r.ok) throw new Error('cart'); return r.json(); })
        .then(function(j) {
          var sum = (j && j.data && j.data.cart_price_summary) || {};
          cartSubtotal = Math.max(0, (Number(sum.product_price) || 0) - (Number(sum.total_discount_price) || 0));
          cartSubtotalReady = true;
          var cartItems = j && j.data && j.data.cart && j.data.cart.items;
          groupCart = Array.isArray(cartItems) ? groupMinTally(cartItems) : null;
        })
        .catch(function() { cartSubtotalReady = false; groupCart = null; })
        .then(function() { cartSubtotalLoading = false; scheduleRender(false); });
    }
    /* v3.193 금액 기준 최소 주문: 지금 옵션창에서 담을 수 있는지.
       기준 금액 = min(UNIT_PRICE, 이 상품 카드 최저가, 장바구니 단백밥·밥도감 최저 1팩) × 6
       금액 = 장바구니(선택된 줄, 통밀빵·아이스팩 제외) + 지금 고른 금액(아이스팩 제외).
       장바구니를 아직 못 읽었거나 실패하면 장바구니는 0원으로 본다(보수적) — 장바구니 페이지가 한 번 더 막는다.
       관리자 최소 구매 수량(groupNativeMin, 1260·1218·1263 = 6)이 걸려 있으면 이 상품만으로 그 수도 채워야 한다(아임웹이 담기를 거절하므로) */
    var groupCart = null, groupNativeMin = null, groupNativeMinAsked = false;
    function loadGroupNativeMin() {
      if (groupNativeMinAsked || !/^\d+$/.test(flowIdx)) return;
      groupNativeMinAsked = true;
      fetch('/ajax/oms/OMS_get_product.cm?prod_idx=' + flowIdx, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })
        .then(function(r) { if (!r.ok) throw new Error('prod'); return r.json(); })
        .then(function(j) { groupNativeMin = Number(j && j.data && j.data.minimum_purchase_quantity) || 0; })
        .catch(function() { groupNativeMin = 0; })
        .then(function() { scheduleRender(false); });
    }
    function groupPageLow(s) {
      var base = productBasePrice(), low = 0;
      if (!(base > 0)) return 0;
      s.cat.groups.forEach(function(g) {
        if (!g.main || g.kind !== 'Require') return;
        g.items.forEach(function(it) { var v = base + (Number(it[1]) || 0); if (v > 0 && (!low || v < low)) low = v; });
      });
      return low;
    }
    function groupNeed(s) {
      var low = groupPageLow(s), cartLow = groupCart ? groupCart.low : 0;
      if (cartLow > 0 && (!low || cartLow < low)) low = cartLow;
      var need = groupMinAmount(low);
      var ice = s.opt.reduce(function(sum, x) { return sum + (/아이스팩/.test(x.label) ? numberFrom(x.priceText) : 0); }, 0);
      var inCart = groupCart ? groupCart.all : 0;
      var amt = inCart + Math.max(0, s.totalValue - ice);
      var minL = groupNativeMin > 1 ? groupNativeMin : 0;
      var shortL = minL ? Math.max(0, minL - s.reqQty) : 0;
      /* 장바구니에 단백밥·밥도감이 아닌 상품이 있으면 금액과 상관없이 담을 수 있다(10/21 대표 2차) */
      var byOther = !!(groupCart && groupCart.other > 0);
      var shortWon = byOther ? 0 : Math.max(0, need - amt);
      var capIn = groupCart ? groupCart.capPacks || 0 : 0;
      var capSel = GROUP_MIN.capIds[flowIdx] ? s.reqQty + s.opt.reduce(function(sum, x) { return sum + (GROUP_MIN.capOffer.test(x.label) ? x.qty || 0 : 0); }, 0) : 0;
      var over = capSel && !groupMinOff() ? Math.max(0, capIn + capSel - GROUP_MIN.cap) : 0;
      return { ready: !!groupCart, need: need, amt: amt, inCart: inCart, byOther: byOther, shortWon: shortWon, minL: minL, shortL: shortL, over: over, capIn: capIn,
               ok: s.reqQty > 0 && !shortWon && !shortL && !over };
    }
    /* 1·3단계에서 다음으로/담기가 되는지 */
    function stepQtyOk(s) { return cfg.group ? groupNeed(s).ok : s.reqQty >= cfg.min; }

    /* 순수단백은 '선택 후 금액 반영' 문구 미표기 (소유자 지시 2026-07-21) */
    /* 공동구매 상품은 차액 대신 실제 결제가를 표기 (본품가 + 옵션 차액) */
    var ABS_PRICE_BASE = { '1261': 62590, '1269': 65520, '1274': 59400, '1275': 65370, '1276': 60480, '1277': 65880, '1278': 38000, '1279': 62400, '1280': 60720, '1293': 40500, '1295': 58800, '1297': 66700, '1300': 64500, '1301': 54800 };
    var priceLabel = function(p) { if (ABS_PRICE_BASE[flowIdx]) return money(ABS_PRICE_BASE[flowIdx] + (p || 0)); return p === null ? (cfg.family === 'soonsu' ? '' : '선택 후 금액 반영') : p ? (p > 0 ? '+ ' : '- ') + money(Math.abs(p)) : '추가금 없음'; };
    var saucePattern = /볼케이노|양념치킨|블랙\s*알리오|블랙알리오|데리야끼|바베큐/;
    /* 2026-12-23 대표 「볼케이노 이대로」: 이름에 「(소스 포함)」이 붙은 새 도시락은 소스를 입혀 나와 소스가 따로 가지 않는다 */
    var hasSeparateSauce = function(name) { return !/\(소스X\)|소스\s*포함/.test(name) && saucePattern.test(name); };

    /* 밥도감 12종 메뉴 설명 1차 초안(2026-10-01 대표 지시, 미리보기 전용) — 단백질은 672 상세 라벨, 재료는 밥도감 정본 v2.16 레시피
       (출처 정리본: vs:code/yundiet-menu-share/build.py). 옵션 번호가 바뀌어도 맞도록 메뉴 이름으로 찾는다 */
    var BAPDOGAM_DESCRIPTIONS = [
      [/양념치킨/, '추억의 치킨집 양념 맛을 국내산 닭가슴살에 입히고 단호박을 곁들인 단백질 39g 도시락'],
      [/카레/, '푹 끓인 듯 진한 카레에 국내산 닭가슴살과 구운 채소를 듬뿍 담은 단백질 39g 도시락'],
      [/찜닭/, '짭조름한 찜닭 간장 양념에 은은한 매콤함을 더하고 단호박을 곁들인 단백질 39g 도시락'],
      [/짜장\s*덮밥/, '고소하고 깊은 짜장 소스를 국내산 닭가슴살과 잡곡밥에 듬뿍 올린 단백질 39g 도시락'],
      [/불갈비/, '갈비 양념에 매콤함을 더한 국내산 돼지고기 함박에 연근튀김을 곁들인 단백질 26g 도시락'],
      [/데리야끼/, '은은한 숯불향의 달콤짭짤한 데리야끼 소스를 국내산 돼지고기 함박에 올린 단백질 25g 도시락'],
      [/떡볶이/, '후추향이 은은한 매콤 떡볶이 양념을 국내산 돼지고기 함박에 입힌 단백질 26g 도시락'],
      [/로제/, '토마토에 생크림을 더한 부드러운 로제 소스를 국내산 돼지고기 함박에 올린 단백질 25g 도시락'],
      [/짜장\s*면/, '진하고 짭조름한 짜장 소스에 스파게티면과 국내산 닭가슴살을 담은 단백질 36g 도시락'],
      [/토마토\s*파스타/, '새콤한 토마토 소스에 모짜렐라 치즈와 국내산 닭가슴살을 올린 단백질 36g 도시락'],
      [/알리오/, '편마늘 향을 듬뿍 담은 담백한 오일 파스타에 국내산 닭가슴살을 올린 단백질 35g 도시락'],
      [/까르보/, '구운 양송이와 꾸덕한 크림소스에 국내산 닭가슴살을 더한 단백질 35g 도시락']
    ];
    function bapdogamMenuDescription(name) {
      var hit = BAPDOGAM_DESCRIPTIONS.find(function(row) { return row[0].test(name); });
      return hit ? hit[1] : '';
    }

    function danbaekbapMenuDescription(name, category) {
      if (cfg && cfg.scheme === 'size' && category === 'B') return bapdogamMenuDescription(name);
      if (!cfg || cfg.family !== 'danbaekbap' || cfg.scheme !== 'size') return '';
      var clean = normalizeT(String(name).replace(/\[[^\]]*\]/g, ' ').replace(/[🌶️]/g, ' '));
      if (/소스\s*포함/.test(clean)) return /볼케이노/.test(clean) ? '매콤한 볼케이노 소스를 입힌 단백질 50g · 당류 4.5g 도시락'
        : /매콤카레/.test(clean) ? '매콤한 카레 소스를 입힌 단백질 50g · 당류 4.6g 도시락' : /바베큐/.test(clean) ? '매콤석갈비 소스를 입힌 단백질 50g · 당류 4.5g 도시락'
        : /양념치킨/.test(clean) ? '달콤 매콤한 양념치킨 소스를 입힌 단백질 50g · 당류 4.9g 도시락' : /마늘간장/.test(clean) ? '짭조름한 마늘간장 소스를 입힌 단백질 50g · 당류 3.1g 도시락'
        : '소스를 입혀 나오는 닭가슴살 도시락';
      if (category === 'S' && hasSeparateSauce(name)) return '오리지널S+저당소스가 별도 제공됩니다.';
      if (category === 'S') return '단백질 38g의 식단 정석 닭가슴살 도시락';
      if (/쌈장\s*제육/.test(clean)) return '구수한 저당 쌈장에 부드러운 목전지를 볶아 깊은 감칠맛을 살린 단백질 32g 도시락';
      if (/직화\s*제육|제육\s*볶음/.test(clean)) return '매콤한 저당 제육 양념을 부드러운 목전지에 입히고 은은한 직화 풍미를 더한 단백질 25g 도시락';
      if (/불고기/.test(clean)) return '달콤짭짤한 저당 불고기 양념을 부드러운 목전지에 입혀 촉촉한 단짠 풍미를 살린 단백질 25g 도시락';
      if (/훈제\s*오리/.test(clean)) return '은은한 훈연 향의 오리고기를 한 번 삶아 담백하고 부드럽게 완성한 단백질 29g 도시락';
      if (/돈다리살/.test(clean)) return '매콤한 고추장 양념에 담백한 돼지 다리살을 구워 담은 신메뉴 도시락';
      if (/함박/.test(clean) && hasSeparateSauce(name)) return '그릴드함박+저당소스가 별도 제공됩니다.';
      if (/함박/.test(clean)) return '지방이 적은 돼지 뒷다리살로 빚어 담백한 고기 맛과 부드러운 식감을 살린 단백질 32g 도시락';
      if (/오리지널/.test(clean)) return '단백질50g 당1g의 식단 정석 닭가슴살 도시락';
      if (category === 'L' && hasSeparateSauce(name)) return '오리지널L+저당소스가 별도 제공됩니다.';
      return category === 'L' ? '단백질50g 당1g의 식단 정석 닭가슴살 도시락' : '';
    }

    function premiumNotice() {
      return '<aside class="yd-bs-premium-notice">' + (tab4On ? '저당 한식 도시락은' : '프리미엄 도시락은') + ' 윤식단이 오랜 시간 연구한 저당 양념/소스를 사용해 맛과 성분까지 모두 잡아낸 단백질 도시락입니다. 맛있는 음식 더 건강하게 즐겨주세요.</aside>';
    }

    /* 예전 라인 탭(S/L/PREMIUM 글자 + 중량 줄) — 미리보기 스위치가 꺼져 있을 때 */
    function sizeTabsLegacy(s, available) {
      var counts = { S: 0, L: 0, P: 0 };
      s.req.forEach(function(x) { counts[flowCategoryOf(x.label)] += x.qty; });
      var guide = { S: '325g', L: '420g', P: '' };
      var tabPrice = flowIdx === '1251' ? { S: '4,800원', L: '4,990원', P: '' } : {};
      var btn = function(v, strong, span) {
        var sizeGuide = guide[v] ? '<b class="yd-bs-size-guide">' + guide[v] + '</b>' : '';
        var price = tabPrice[v] ? '<em class="yd-bs-cat-price">' + tabPrice[v] + '</em>' : '';
        var aria = span + (guide[v] ? ', ' + guide[v] : '') + ', ' + counts[v] + '개 선택';
        return '<button class="yd-bs-category ' + (activeTab === v ? 'is-selected' : '') + '" data-category="' + v + '" aria-label="' + aria + '" aria-pressed="' + (activeTab === v) + '"><strong' + (strong.length > 3 ? ' class="is-wide"' : '') + '>' + strong + '</strong><span>' + span + '</span>' + price + sizeGuide + '</button>';
      };
      var defs = {
        S: ['S', '닭가슴살 도시락'],
        L: ['L', '닭가슴살 도시락'],
        P: ['PREMIUM', '프리미엄 도시락']
      };
      available = available && available.length ? available : ['S', 'L', 'P'];
      return '<div class="yd-bs-category-grid' + (available.length === 3 ? '' : ' is-fit') + '" role="group" aria-label="라인 선택">' + available.map(function(v) {
        return btn(v, defs[v][0], defs[v][1]);
      }).join('') + '</div>';
    }
    /* 도시락 종류 탭 (2026-10-01 대표 지시): 예전 탭 모양 그대로, S/L/PREMIUM 글자 대신 이름 — 4개면 2×2 */
    function sizeTabs(s, available) {
      if (!tab4On) return sizeTabsLegacy(s, available);
      var counts = { S: 0, L: 0, P: 0, B: 0 };
      s.req.forEach(function(x) { counts[flowCategoryOf(x.label)] += x.qty; });
      if (sWithL) counts.L += counts.S;
      var tabPrice = flowIdx === '1251' ? { S: '4,800원', L: '4,990원' } : {};
      available = available && available.length ? available : ['S', 'L', 'P'];
      /* 탭이 1개뿐이면(도매 1111) 고를 것이 없으니 탭 줄을 숨긴다 */
      if (available.length === 1) return '';
      return '<div class="yd-bs-category-grid is-named is-count-' + available.length + '" role="group" aria-label="도시락 종류 선택">' + available.map(function(v) {
        var l = categoryLines(v), name = sWithL && v === 'L' ? l[0] + ' ' + l[1] : categoryLabel(v);
        var price = tabPrice[v] ? '<em class="yd-bs-cat-price">' + tabPrice[v] + '</em>' : '';
        var foot = l[2] ? '<b class="yd-bs-size-guide">' + l[2] + '</b>' : '';
        return '<button class="yd-bs-category ' + (activeTab === v ? 'is-selected' : '') + '" data-category="' + v + '" aria-label="' + name + ', ' + counts[v] + '개 선택" aria-pressed="' + (activeTab === v) + '"><strong class="is-wide">' + l[0] + '</strong><span>' + l[1] + '</span>' + price + foot + '</button>';
      }).join('') + '</div>';
    }
    /* 네이티브 그룹 라벨 → 고객용 표기 (소유자 지시 2026-07-21) */
    function displayGroupLabel(label) {
      var t = normalizeT(label);
      if (/옵션\s*선택/.test(t)) return '메뉴선택';
      if (/세트\s*구성/.test(t)) return '수량선택';
      return t;
    }
    function groupTabs(s, mains, pendingLabels) {
      pendingLabels = pendingLabels || [];
      var tabCount = mains.length + pendingLabels.length;
      if (tabCount < 2) return '';
      var counts = mains.map(function(g) {
        return g.items.reduce(function(sum, it) {
          var found = s.req.find(function(x) { return x.label === it[0]; });
          return sum + (found ? found.qty : 0);
        }, 0);
      });
      var html = mains.map(function(g, i) {
        return '<button class="yd-bs-category ' + (activeTab === i ? 'is-selected' : '') + '" data-category="' + i + '" aria-pressed="' + (activeTab === i) + '"><strong>' + (i + 1) + '</strong><span>' + escT(displayGroupLabel(g.label)) + '</span><b>' + g.items.length + '종 · 선택 ' + counts[i] + '개</b></button>';
      }).join('');
      /* 조합형 2단: 아직 열리지 않은 다음 그룹을 대기 탭으로 미리 보여준다 (소유자 지시 2026-07-21) */
      html += pendingLabels.map(function(label, j) {
        return '<button class="yd-bs-category is-pending-tab" disabled aria-disabled="true"><strong>' + (mains.length + j + 1) + '</strong><span>' + escT(displayGroupLabel(label)) + '</span><b>이전 탭 선택 후</b></button>';
      }).join('');
      /* 탭이 3개가 아니면(2개 등) 개수에 맞춰 균등 분할 — 2개면 5:5 */
      return '<div class="yd-bs-category-grid' + (tabCount === 3 ? '' : ' is-fit') + '" role="group" aria-label="구성 선택">' + html + '</div>';
    }
    /* 단일 그룹 조합상품(1117류): 제품명 기준 가상 탭 파생 — 제품 먼저 고르고 용량을 고르는 2단 선택.
       이름에서 [태그]·중량·개입수를 걷어낸 키가 2~4종이고 한 종이라도 용량 변형이 2개 이상일 때만 적용 */
    function deriveProductGroups(items) {
      var keyOf = function(name) {
        return normalizeT(String(name)
          .replace(/[\uD800-\uDFFF]/g, ' ')
          .replace(/\[[^\]]*\]/g, ' ')
          .replace(/\b(?:BEST|NEW|HOT|MD)\b/gi, ' ')
          .replace(/\d+(?:\.\d+)?\s*(?:g|kg|팩|개입|개|입)/gi, ' ')
          .replace(/[\-·]/g, ' '));
      };
      /* 탭 표시용 짧은 라벨: 괄호 제거, 혼합 세트(+)는 '세트' */
      var labelOf = function(key) {
        var t = normalizeT(key.replace(/\([^)]*\)/g, ' '));
        return /\+/.test(t) ? '세트' : t;
      };
      var order = [], map = {};
      for (var i = 0; i < items.length; i++) {
        var k = keyOf(items[i][0]);
        if (!k) { return null; }
        if (!map[k]) { map[k] = []; order.push(k); }
        map[k].push(items[i]);
      }
      if (order.length < 2 || order.length > 4 || order.length === items.length) { return null; }
      var hasVariant = order.some(function(k) { return map[k].length >= 2; });
      if (!hasVariant) { return null; }
      return order.map(function(k) { return { label: labelOf(k), items: map[k] }; });
    }
    function derivedTabs(s, groups) {
      var counts = groups.map(function(g) {
        return g.items.reduce(function(sum, it) {
          var found = s.req.find(function(x) { return x.label === it[0]; });
          return sum + (found ? found.qty : 0);
        }, 0);
      });
      var anyWide = groups.some(function(g) { return g.label.length > 3; });
      return '<div class="yd-bs-category-grid is-derived" role="group" aria-label="제품 선택">' + groups.map(function(g, i) {
        return '<button class="yd-bs-category ' + (activeTab === i ? 'is-selected' : '') + '" data-category="' + i + '" aria-pressed="' + (activeTab === i) + '"><strong' + (anyWide ? ' class="is-wide"' : '') + '>' + escT(g.label) + '</strong><span>용량 선택</span><b>' + g.items.length + '종 · 선택 ' + counts[i] + '개</b></button>';
      }).join('') + '</div>';
    }
    /* 상품 판매가(아임웹이 그린 값) — 도시락 종류 탭에서 '+700원' 대신 실제 가격(판매가+옵션가)을 보여 줄 때 쓴다 */
    var basePriceCache = 0;
    function productBasePrice() {
      if (basePriceCache) return basePriceCache;
      var el = document.querySelector('.pay_detail [data-yd-discount-source-hidden] .real_price') ||
               document.querySelector('.pay_detail .real_price');
      var v = el ? numberFrom(el.textContent) : 0;
      if (v > 0) basePriceCache = v;
      return v;
    }
    /* 닭가슴살(오리지널) 카드 바로 아래 '소스 옵션 추가' 칸 — 상품의 '저당소스 추가' 선택옵션을 여기서 바로 담는다 (2026-10-01 대표 지시) */
    var sauceShortName = function(name) { return normalizeT(String(name).replace(/^\s*\d+\.\s*/, '').replace(/\[[^\]]*\]/g, ' ').replace(/저당\s*/g, '')); };
    function saucePanel(s) {
      var group = s.cat.groups.find(function(g) { return !g.main && /소스/.test(g.label); });
      if (!group) return '';
      return '<div class="yd-bs-sauce-add" role="group" aria-label="소스 옵션 추가"><span class="yd-bs-sauce-title">소스 옵션 추가</span><div class="yd-bs-sauce-chips">' + group.items.map(function(pair) {
        var name = pair[0], short = sauceShortName(name);
        var found = s.opt.find(function(x) { return x.label === name; });
        var q = found ? found.qty : 0, pending = pendingNames.has(name);
        if (!found && pendingQty.has(name)) q = pendingQty.get(name);
        if (q) {
          return '<span class="yd-bs-sauce-chip is-on' + (pending ? ' is-pending' : '') + '"><span class="yd-bs-sauce-name">' + escT(short) + '</span><span class="yd-bs-sauce-qty"><button data-minus="' + escT(name) + '" aria-label="' + escT(short) + ' 하나 빼기">−</button><strong aria-live="polite">' + q + '</strong><button data-plus="' + escT(name) + '" aria-label="' + escT(short) + ' 하나 더">＋</button></span></span>';
        }
        return '<button class="yd-bs-sauce-chip' + (pending ? ' is-pending' : '') + '" data-addon="' + escT(name) + '" aria-label="' + escT(short) + ' 추가"><span class="yd-bs-sauce-name"><b aria-hidden="true">＋</b>' + escT(short) + '</span>' + (pair[1] ? '<em>' + money(pair[1]) + '</em>' : '') + '</button>';
      }).join('') + '</div></div>';
    }
    function menuCards(items, s, tag) {
      var toggled = selectedToggleNames();
      var base = tab4On && cfg.scheme === 'size' ? productBasePrice() : 0;
      return '<div class="yd-bs-menu-grid">' + items.map(function(pair) {
        var name = pair[0], price = pair[1], unit = cfg.family === 'soonsu' ? pair[2] : '';
        var category = cfg.scheme === 'size' ? flowCategoryOf(name) : '';
        var description = danbaekbapMenuDescription(name, category);
        var shownPrice = base > 0 ? money(base + (price || 0)) : priceLabel(price);
        var sauceAdd = tab4On && (category === 'S' || category === 'L') && /오리지널/.test(name) && !hasSeparateSauce(name) ? saucePanel(s) : '';
        var shownName = freeShipTagShown(name);
        var couponNote = /무료배송/.test(shownName) && !/[?&]idx=1271(?:&|$)/.test(location.search) ? '<span class="yd-bs-free-ship-coupon">[쿠폰 받기 후 적용]</span>' : '';
        var found = s.req.find(function(x) { return x.label === name; });
        var q = found ? found.qty : 0, pending = pendingNames.has(name) || (!q && toggled.has(name));
        if (!found && pendingQty.has(name)) q = pendingQty.get(name);
        return '<div class="yd-bs-menu-card ' + ((q || pending) ? 'is-selected ' : '') + (pending ? 'is-pending' : '') + '" aria-busy="' + pending + '">' +
          (tag ? '<span class="yd-bs-line-tag" aria-hidden="true">' + tag + '</span>' : '') +
          '<button class="yd-bs-menu-main" data-pick="' + escT(name) + '" aria-pressed="' + Boolean(q || pending) + '"><span class="yd-bs-menu-name' + copyFitClass(shownName) + '">' + escT(shownName) + '</span>' + (description ? '<span class="yd-bs-menu-description">' + escT(description) + '</span>' : '') + '<span class="yd-bs-menu-meta"><span class="yd-bs-menu-price">' + shownPrice + '</span>' + couponNote + (unit ? '<span class="yd-bs-unit-badge">' + escT(unit) + '</span>' : '') + (!description && hasSeparateSauce(name) ? '<span class="yd-bs-menu-note">· 소스는 별도 제공됩니다</span>' : '') + '</span></button>' +
          (q ? '<span class="yd-bs-qty-mini"><button data-minus="' + escT(name) + '" aria-label="' + escT(name) + ' 수량 줄이기">−</button><strong aria-live="polite">' + q + '</strong><button data-plus="' + escT(name) + '" aria-label="' + escT(name) + ' 수량 늘리기">＋</button></span>' : '<button class="yd-bs-menu-plus" data-pick="' + escT(name) + '" aria-label="' + escT(name) + ' 추가">＋</button>') + '</div>' + sauceAdd;
      }).join('') + '</div>';
    }
    /* 단백밥 세트(675·회원전용 1227) 세트 고르기 화면 (2026-10-02 대표 지시: 밥도감 세트 추가 + 세트 옵션 UX 신중하게)
       옵션명 그대로의 줄 목록(번호 순서 뒤섞임·'+49,000원' 차액·가짜 '포장 추가 옵션' 대기 탭) 대신
       팩 수(12팩 / 18·20팩)로 나눠 세트마다 종류·구성·실제 가격·배송을 한 카드에 보여 준다.
       구성 문구는 675 상세 '단백밥 세트구성 안내'·'신제품 밥도감 세트' 이미지 기준. 옵션명 번호가 바뀌어도 맞게 이름으로 찾는다 */
    var SET_KIND = { mix: '닭가슴살 + 저당 한식', L: '닭가슴살 도시락', P: '저당 한식 도시락', B: '맛있는 도시락 [밥도감]' };
    var SET_DEFS = [
      /* 2026-10-20 대표 지시: 남는 세트마다 '무엇이 몇 팩' 구성 줄(lines)을 넣어 설명. 닭가슴살은 오리지널 도시락 + 저당소스를 따로 넣어 주는 구성
         (네이버 세트 안내 10/19와 같은 기준). 밥도감 12종·제육+불고기 20팩 옵션은 10/20 숨김 — 정의는 다시 판매할 때를 위해 남김
         2026-10-21 대표 지시: 옵션 이름을 '[팩 수] 무엇이 · 몇 개씩'(네이버와 같은 틀)으로 바꿈 → 옛 이름·새 이름 둘 다 찾고, 카드 제목도 새 이름에 맞춤 */
      { re: /올인원.*랜덤|전메뉴\s*10\s*가지.*랜덤/, kind: 'mix', packs: 12, title: '전메뉴 10가지 + 랜덤 2팩', badge: '처음이라면 추천',
        desc: '닭가슴살 6가지·저당 한식 4가지를 1팩씩 + 랜덤 2팩',
        lines: [['닭가슴살 6팩', '오리지널 6팩 + 저당소스 5종 1개씩(데리야끼·블랙알리오·양념치킨·볼케이노·바베큐)'],
                ['저당 한식 4팩', '훈제오리·그릴드 함박·직화 제육·단짠 불고기 1팩씩'],
                ['랜덤 2팩', '단백밥 2팩 (메뉴는 랜덤)']] },
      { re: /밥도감/, kind: 'B', packs: 12, title: '밥도감 12종 세트', badge: '신제품', isNew: true,
        desc: '양념치킨·카레·찜닭·짜장덮밥, 함박 4종, 짜장면·파스타 4종을 1팩씩', sub: '전 메뉴 12가지를 한 번씩' },
      { re: /올인원.*2\s*세트|전메뉴\s*10\s*가지\s*2\s*팩씩/, kind: 'mix', packs: 20, title: '전메뉴 10가지 2팩씩',
        desc: '전메뉴 10가지를 2팩씩 (랜덤 없이 정확히 20팩)',
        lines: [['닭가슴살 12팩', '오리지널 12팩 + 저당소스 5종 2개씩(10개)'],
                ['저당 한식 8팩', '훈제오리·그릴드 함박·직화 제육·단짠 불고기 2팩씩']] },
      { re: /닭가슴살\s*6\s*(?:종|가지)/, kind: 'L', packs: 18, title: '닭가슴살 6가지 3팩씩',
        desc: '단백질 50g 닭가슴살 도시락 18팩',
        lines: [['닭가슴살 18팩', '오리지널 18팩 + 저당소스 5종 3개씩(15개)'],
                ['이런 분께', '소스 맛을 바꿔 가며 닭가슴살만 드시고 싶은 분']] },
      { re: /오리지널\s*단백밥|오리지널\s*만/, kind: 'L', packs: 20, title: '기본맛 오리지널만',
        desc: '단백질 50g 닭가슴살 도시락 20팩',
        lines: [['닭가슴살 20팩', '오리지널(L) 20팩 · 소스 없음'],
                ['이런 분께', '소스 없이 담백하게 드시고 싶은 분']] },
      /* 2026-12-07 돈다리살 고추장맛 단종 — 대표 「함박으로 진행」: 돈다리살 4팩 자리를 그릴드 함박으로(아임웹 옵션 글자는 그대로라 정규식 유지) */
      { re: /프리미엄\s*5\s*종|한식\s*5\s*가지/, kind: 'P', packs: 20, title: '저당 한식 4가지 · 함박 8팩',
        desc: '저당 한식 4가지 20팩',
        lines: [['저당 한식 20팩', '훈제오리·직화 제육·단짠 불고기 4팩씩 + 그릴드 함박 8팩'],
                ['소스', '양념된 메뉴라 따로 넣지 않아요']] },
      { re: /프리미엄\s*4\s*종|한식\s*4\s*가지/, kind: 'P', packs: 20, title: '저당 한식 4가지 5팩씩',
        desc: '훈제오리·그릴드함박·직화 제육·단짠 불고기 5팩씩', sub: '소스 미제공' },
      { re: /제육.*불고기/, kind: 'P', packs: 20, title: '제육·불고기 20팩',
        desc: '직화 제육볶음 10팩 + 단짠 불고기 10팩', sub: '소스 미제공' }
    ];
    function setPacksOf(name) {
      var m = String(name).match(/\[(?:[^\]]*\/)?\s*(\d+)\s*팩\s*\]/);
      if (m) return Number(m[1]);
      var sum = 0; String(name).replace(/(\d+)\s*팩/g, function(_, n) { sum += Number(n); return _; });
      return sum;
    }
    function setInfo(name) {
      var i = SET_DEFS.findIndex(function(d) { return d.re.test(name); });
      if (i > -1) return Object.assign({ order: i }, SET_DEFS[i]);
      /* 새로 생긴 세트 옵션: 이름에서 번호·[꼬리표]만 걷어 그대로 보여 준다 */
      var title = normalizeT(String(name).replace(/^\s*\d+\.\s*/, '').replace(/\[[^\]]*\]/g, ' ')) || name;
      var kind = /밥도감/.test(name) ? 'B' : /올인원/.test(name) ? 'mix' : premiumPattern.test(name) ? 'P' : 'L';
      return { order: 99, kind: kind, packs: setPacksOf(name), title: title, desc: '', sub: '' };
    }
    /* 2026-12-23 대표 「볼케이노 이대로」: 소스가 떨어져 소스 포함 도시락으로 바뀐 세트는 상세에 「○○ 단백밥 소스 포함 안내」 그림이 올라간다(soldout-ops/switch).
       그 그림이 있을 때만 구성 줄의 그 소스 자리를 새 도시락으로 적는다 — 그림을 빼면(되돌리기) 글도 저절로 예전으로 */
    var SAUCE_IN = [['데리야끼', '매콤카레'], ['블랙알리오', '마늘간장'], ['양념치킨', '양념치킨'], ['볼케이노', '볼케이노'], ['바베큐', '바베큐']];
    function sauceInLine(text) {
      var on = function(x) { return !!document.querySelector('img[alt="' + x[1] + ' 단백밥 소스 포함 안내"]'); };
      var gone = SAUCE_IN.filter(on), left = SAUCE_IN.filter(function(x) { return !on(x); });
      if (!gone.length) return text;
      return String(text).replace(/오리지널 (\d+)팩 \+ 저당소스 5종 (\d+)개씩\([^)]*\)/, function(_, n, each) {
        n = Number(n); each = Number(each);
        return '오리지널 ' + (n - each * gone.length) + '팩 + ' + gone.map(function(x) { return x[1] + ' 단백밥(소스 포함) ' + each + '팩'; }).join(' + ') +
          (left.length ? ' + 저당소스 ' + left.length + '종 ' + each + '개씩(' + (each === 1 ? left.map(function(x) { return x[0]; }).join('·') : left.length * each + '개') + ')' : '');
      });
    }
    function setCards(s) {
      var base = productBasePrice();
      var mains = [];
      s.cat.groups.forEach(function(g) { if (g.main) g.items.forEach(function(it) { mains.push(it); }); });
      var rows = mains.map(function(it, k) { var info = setInfo(it[0]); return { name: it[0], info: info, price: base + (it[1] || 0), k: k }; })
        .sort(function(a, b) { return a.info.order - b.info.order || a.k - b.k; });
      var card = function(r) {
        var name = r.name, info = r.info;
        var found = s.req.find(function(x) { return x.label === name; });
        var q = found ? found.qty : 0, pending = pendingNames.has(name);
        if (!found && pendingQty.has(name)) q = pendingQty.get(name);
        var free = base > 0 && r.price >= CONFIG.FREE_SHIP_THRESHOLD;
        var ship = base > 0 ? (free ? '<em class="is-free">무료배송</em>' : '<em>배송비 별도 · 9만원 이상 무료</em>') : '';
        var badge = info.badge ? '<span class="yd-bs-set-badge' + (info.isNew ? ' is-new' : '') + '">' + escT(info.badge) + '</span>' : '';
        return '<div class="yd-bs-set-card ' + ((q || pending) ? 'is-selected ' : '') + (pending ? 'is-pending' : '') + '" aria-busy="' + pending + '">' +
          '<button class="yd-bs-set-main" data-pick="' + escT(name) + '" aria-pressed="' + Boolean(q || pending) + '" aria-label="' + escT(info.title + ', ' + (base > 0 ? money(r.price) : '')) + '">' +
            '<span class="yd-bs-set-top"><span class="yd-bs-set-kind is-' + info.kind + '">' + escT(SET_KIND[info.kind] || '') + '</span>' + badge + '</span>' +
            '<strong class="yd-bs-set-title">' + escT(info.title) + '</strong>' +
            (info.desc ? '<span class="yd-bs-set-desc">' + escT(info.desc) + '</span>' : '') +
            (info.sub ? '<span class="yd-bs-set-sub">' + escT(info.sub) + '</span>' : '') +
            (info.lines ? '<span class="yd-bs-set-lines">' + info.lines.map(function(l) { return '<span class="yd-bs-set-line"><b>' + escT(l[0]) + '</b>' + escT(sauceInLine(l[1])) + '</span>'; }).join('') + '</span>' : '') +
            '<span class="yd-bs-set-price"><b>' + (base > 0 ? money(r.price) : priceLabel(r.price)) + '</b>' + ship + '</span>' +
          '</button>' +
          '<span class="yd-bs-set-side">' + (info.packs ? '<span class="yd-bs-set-packs" aria-hidden="true">' + info.packs + '<small>팩</small></span>' : '<span></span>') +
            (q ? '<span class="yd-bs-qty-mini"><button data-minus="' + escT(name) + '" aria-label="' + escT(info.title) + ' 수량 줄이기">−</button><strong aria-live="polite">' + q + '</strong><button data-plus="' + escT(name) + '" aria-label="' + escT(info.title) + ' 수량 늘리기">＋</button></span>'
               : '<button class="yd-bs-menu-plus" data-pick="' + escT(name) + '" aria-label="' + escT(info.title) + ' 담기">＋</button>') +
          '</span></div>';
      };
      /* 12팩(처음 드셔 보는 분) / 18·20팩(무료배송) — 상품 옵션명의 '12팩 입문 / 18팩 이상 무료배송' 기준을 그대로 화면 구조로 */
      var small = rows.filter(function(r) { return !r.info.packs || r.info.packs <= 12; });
      var big = rows.filter(function(r) { return r.info.packs > 12; });
      var packsText = function(list) {
        var u = []; list.forEach(function(r) { if (r.info.packs && u.indexOf(r.info.packs) === -1) u.push(r.info.packs); });
        return u.sort(function(a, b) { return a - b; }).join('·') + '팩 세트';
      };
      var section = function(list, note) {
        if (!list.length) return '';
        return '<section class="yd-bs-set-section"><div class="yd-bs-set-head"><h4>' + escT(packsText(list)) + '</h4><span>' + escT(note) + '</span></div><div class="yd-bs-set-list">' + list.map(card).join('') + '</div></section>';
      };
      return section(small, '처음 드셔 보신다면') + section(big, '넉넉하게 · 무료배송');
    }
    /* v3.193 담을 때 보이는 금액 안내(2026-10-21 대표): 항상 보이는 아래 합계 줄('31,140원까지 N원 더')과 막힌 버튼 글자('N원 더 골라주세요')로만.
       위 안내 상자·장바구니 상시 안내는 대표 판단으로 뺐다(버튼이 자동으로 알려 주니 불필요) */
    function minNotice(s) {
      if (cfg.scheme === 'set') {
        return '<div class="yd-bs-min ' + (s.reqQty >= 1 ? 'is-ok' : '') + '" aria-live="polite">' + (s.reqQty >= 1 ? '세트 선택 완료 · 총 ' + s.reqQty + '세트' : '세트를 1개 이상 골라 주세요.') + '</div>';
      }
      if (cfg.group) {
        var g = groupNeed(s);
        var cartNote = g.inCart ? '(장바구니 ' + groupMinWon(g.inCart) + ' 포함)' : '';
        return '<div class="yd-bs-min ' + (g.ok ? 'is-ok' : '') + '" aria-live="polite">' + (g.ok
          ? (g.byOther ? '장바구니의 다른 상품과 함께라 금액과 상관없이 주문할 수 있어요.' : '주문할 수 있어요. 총 ' + groupMinWon(g.amt) + cartNote)
          : g.over ? GROUP_MIN.name + '은 합쳐서 ' + GROUP_MIN.cap + '팩까지 담을 수 있어요 · ' + g.over + '팩 빼 주세요' + (g.capIn ? '(장바구니 ' + g.capIn + '팩 포함)' : '')
          : g.shortL ? '이 상품은 ' + g.minL + '개부터 담을 수 있어요 · 현재 ' + s.reqQty + '개, ' + g.shortL + '개 더'
          : !s.reqQty ? (g.byOther ? '메뉴를 1개 이상 골라 주세요.' : GROUP_MIN.name + '만 담으면 ' + groupMinWon(g.need) + ' 이상부터 주문돼요. 순수단백·볶음밥·반찬·세트 같은 다른 상품과 함께면 금액과 상관없어요.')
          : '현재 ' + groupMinWon(g.amt) + cartNote + ' · ' + groupMinWon(g.shortWon) + ' 더 골라 주세요(' + GROUP_MIN.name + '만 담으면 ' + groupMinWon(g.need) + '부터, 다른 상품과 함께면 금액 상관없음).') + '</div>';
      }
      if (cfg.min > 1) {
        return '<div class="yd-bs-min ' + (s.reqQty >= cfg.min ? 'is-ok' : '') + '" aria-live="polite">' + (s.reqQty >= cfg.min ? '최소 수량을 충족했습니다. 총 ' + s.reqQty + '개' : '현재 ' + s.reqQty + '개 · ' + (cfg.min - s.reqQty) + '개 더 선택해 주세요.') + '</div>';
      }
      return '<div class="yd-bs-min ' + (s.reqQty >= 1 ? 'is-ok' : '') + '" aria-live="polite">' + (s.reqQty >= 1 ? '상품 선택 완료 · 총 ' + s.reqQty + '개' : cfg.unit + ' 상품을 1개 이상 선택해 주세요.') + '</div>';
    }
    /* 단백밥 외 상품: 1·2단계에서 담은 상품을 3단계와 같은 UX(수량 조절·삭제)로 확인 (소유자 지시 2026-07-21) */
    function pickedCard(s) {
      if (cfg.min > 1) { return ''; }
      var rows = s.req.filter(function(x) { return x.qty > 0; }).map(function(x) { return reviewRowHtml(x, reviewCategoryOf(x.label), reqShownLabel(x.label)); })
        .concat(s.opt.filter(function(x) { return x.qty > 0; }).map(function(x) { return reviewRowHtml(x, '선택 상품', cleanShownLabel(x.label)); }))
        .join('');
      if (!rows) { return ''; }
      return '<div class="yd-bs-picked-card" aria-label="담은 상품"><h4>담은 상품</h4><div class="yd-bs-review-list">' + rows + '</div></div>';
    }
    function reviewCategoryOf(label) {
      if (cfg.scheme === 'size') return categoryLabel(flowCategoryOf(label));
      if (cfg.scheme === 'set') return SET_KIND[setInfo(label).kind] || cfg.unit;
      return cfg.unit;
    }
    /* 필수 선택(세트) 행 표시 이름 — 세트 화면은 카드와 같은 짧은 이름(예: '밥도감 12종 세트') */
    function reqShownLabel(label) { return cfg.scheme === 'set' ? setInfo(label).title : cleanShownLabel(label); }
    /* 표시용 라벨 정리(장식문자 제거) — data 속성은 반드시 원본 유지 */
    function cleanShownLabel(label) { return normalizeT(freeShipTagShown(label).replace(/[\u25A0-\u25FF\u2600-\u27BF\uFE0F\uD800-\uDFFF]/g, ' ')); }
    /* 3단계 확인 행 — 수량 조절·삭제 포함 (1·2단계 담은상품 카드에서도 재사용).
       shownLabel: 표시용 라벨(장식 정리본) — data 속성은 반드시 원본 x.label 유지 */
    function reviewRowHtml(x, catText, shownLabel) {
      return '<div class="yd-bs-review-row"><div><span class="yd-bs-review-category">' + escT(catText) + '</span><div class="yd-bs-review-name">' + escT(shownLabel || x.label) + '</div><div class="yd-bs-review-price">' + escT(x.priceText) + '</div></div><div class="yd-bs-qty"><button data-minus="' + escT(x.label) + '" aria-label="' + escT(x.label) + ' 수량 줄이기">−</button><strong aria-live="polite">' + x.qty + '</strong><button data-plus="' + escT(x.label) + '" aria-label="' + escT(x.label) + ' 수량 늘리기">＋</button></div><button class="yd-bs-remove" data-remove="' + escT(x.label) + '" aria-label="' + escT(x.label) + ' 삭제">삭제</button></div>';
    }
    function reviewHtml(s) {
      return '<section class="yd-bs-review-section"><h4>' + escT(cfg.unit) + ' ' + s.reqQty + '개</h4><div class="yd-bs-review-list">' + (s.req.length ? s.req.map(function(x) { return reviewRowHtml(x, reviewCategoryOf(x.label), reqShownLabel(x.label)); }).join('') : '<div class="yd-bs-empty">아직 선택한 메뉴가 없습니다.</div>') + '</div></section>' +
        '<section class="yd-bs-review-section"><h4>추가상품 ' + s.optQty + '개</h4><div class="yd-bs-review-list">' + (s.opt.length ? s.opt.map(function(x) { return reviewRowHtml(x, '선택 상품', cleanShownLabel(x.label)); }).join('') : '<div class="yd-bs-empty">선택한 추가상품이 없습니다.</div>') + '</div></section>';
    }
    function unitPricePer100g(name, price) {
      var match = String(name).match(/(\d+)\s*g\s*[*×xX]\s*(\d+)\s*개/i);
      if (!match || !Number(price)) return null;
      var grams = Number(match[1]) * Number(match[2]);
      return grams > 0 ? Math.round(Number(price) * 100 / grams) : null;
    }
    function addonsHtml(s) {
      var addonGroups = s.cat.groups.filter(function(g) { return !g.main; });
      if (!addonGroups.length) return '<div class="yd-bs-empty">추가 상품이 없습니다. 다음 단계로 이동해 주세요.</div>';
      return '<div class="yd-bs-addon-groups">' + addonGroups.map(function(g) {
        var groupQty = g.items.reduce(function(sum, pair) {
          var found = s.opt.find(function(x) { return x.label === pair[0]; });
          return sum + (found ? found.qty : 0);
        }, 0);
        var proteinGroup = /단백질\s*추가구성/.test(g.label);
        var discountMatch = flowIdx === '1220' ? g.label.match(/(\d+)%\s*할인/) : null;
        var discountBadge = discountMatch ? '<span class="yd-bs-discount-badge">' + escT(discountMatch[1]) + '% 할인</span>' : '';
        var welcomeOffer = proteinGroup && (promoIdx() === '1241' || promoIdx() === '1260');
        return '<section class="yd-bs-addon-group' + (welcomeOffer ? ' yd-bs-welcome-offer' : '') + '"><div class="yd-bs-addon-head"><h4>' + escT(g.label) + '</h4><span>' + groupQty + '개 선택</span></div><div class="yd-bs-addon-list">' + g.items.map(function(pair) {
          var name = pair[0], price = pair[1];
          var found = s.opt.find(function(x) { return x.label === name; });
          var q = found ? found.qty : 0, pending = pendingNames.has(name), unit = proteinGroup ? unitPricePer100g(name, price) : null;
          if (!found && pendingQty.has(name)) q = pendingQty.get(name);
          var limitSeal = welcomeOffer ? '<span class="yd-bs-limit-seal"><span>30개</span><span>한정</span></span>' : '';
          var limitStock = welcomeOffer ? '<span class="yd-bs-limit-stock"><span class="yd-bs-limit-stock-dot" aria-hidden="true"></span><span>30개 한정 · 이제 <b>8개</b> 남았어요</span></span>' : '';
          return '<div class="yd-bs-addon-choice ' + ((q || pending) ? 'is-selected ' : '') + (pending ? 'is-pending' : '') + '" aria-busy="' + pending + '"><button class="yd-bs-addon-main" data-addon="' + escT(name) + '" aria-pressed="' + Boolean(q || pending) + '"><span class="yd-bs-check" aria-hidden="true"></span>' + limitSeal + '<span class="yd-bs-addon-copy"><strong class="' + copyFitClass(name).trim() + '">' + escT(name) + '</strong><span class="yd-bs-addon-meta"><em>' + priceLabel(price) + '</em>' + discountBadge + (unit ? '<span class="yd-bs-unit-badge">100g당 ' + money(unit) + '</span>' : '') + '</span>' + limitStock + '</span></button>' +
            (q ? '<span class="yd-bs-qty-mini"><button data-minus="' + escT(name) + '" aria-label="' + escT(name) + ' 수량 줄이기">−</button><strong aria-live="polite">' + q + '</strong><button data-plus="' + escT(name) + '" aria-label="' + escT(name) + ' 수량 늘리기">＋</button></span>' : '<button class="yd-bs-addon-plus" data-addon="' + escT(name) + '" aria-label="' + escT(name) + ' 추가">＋</button>') + '</div>';
        }).join('') + '</div></section>';
      }).join('') + '</div>';
    }
    function stepContent(s) {
      var stepNames = ['옵션 선택', '추가상품', '최종확인'];
      var progress = '<div class="yd-bs-progress" role="tablist" aria-label="옵션 선택 진행 단계">' + [1, 2, 3].map(function(n) {
        var reachable = n <= step || stepQtyOk(s);
        return '<button type="button" data-step="' + n + '" role="tab" aria-selected="' + (n === step) + '" ' + (reachable ? '' : 'disabled') + ' class="' + (n <= step ? 'is-active ' : '') + (n === step ? 'is-current' : '') + '"><i></i><em>' + n + ' ' + stepNames[n - 1] + '</em></button>';
      }).join('') + '</div>';
      var html = '';
      if (step === 1) {
        var body = '';
        if (cfg.scheme === 'set') {
          body = setCards(s);
        } else if (cfg.scheme === 'size') {
          var availableSizes = cfg.categories || ['S', 'L', 'P', 'B'].filter(function(v) {
            return s.cat.groups.some(function(g) {
              return g.main && g.items.some(function(it) { return flowCategoryOf(it[0]) === v; });
            });
          });
          if (!availableSizes.length) availableSizes = ['L'];
          if (sWithL && availableSizes.indexOf('L') > -1) availableSizes = availableSizes.filter(function(v) { return v !== 'S'; });
          /* 1263(급찐급빠 광고 전용 랜딩): 페이지·광고가 '420g 10종'이라 첫 탭을 L로 연다(S 1종 탭으로 열리면 메뉴가 안 보이는 문제) */
          if (activeTab === null && flowIdx === '1263' && availableSizes.indexOf('L') > -1) activeTab = 'L';
          /* 밥도감+단백밥 상품(672·1264·1265·1266)은 단백질 50g 탭으로 연다 (2026-10-19 대표 지시: 단백밥 상품인데 밥도감이 먼저 보이면 안 됨 → 50g 기본) */
          if (activeTab === null && availableSizes.indexOf('L') > -1 && availableSizes.indexOf('B') > -1) activeTab = 'L';
          /* 밥도감만 있는 상품(1262)은 밥도감 탭 */
          if (activeTab === null && availableSizes.indexOf('B') > -1) activeTab = 'B';
          /* 새 옵션창: 밥도감이 없으면 메뉴가 많은 50g 탭을 먼저 연다(1218은 38g 탭이 메뉴 1개라 첫 화면이 비어 보였다) */
          if (activeTab === null && tab4On && availableSizes.indexOf('L') > -1) activeTab = 'L';
          if (activeTab === null || availableSizes.indexOf(activeTab) === -1) activeTab = availableSizes[0];
          var items = [];
          s.cat.groups.forEach(function(g) { if (g.main) g.items.forEach(function(it) { if (flowCategoryOf(it[0]) === activeTab || (sWithL && activeTab === 'L' && flowCategoryOf(it[0]) === 'S')) items.push(it); }); });
          /* 새 옵션창은 카드 왼쪽 S/L/P 글자 꼬리표를 뺀다(탭 이름이 종류를 알려 준다) */
          body = sizeTabs(s, availableSizes) + (activeTab === 'P' ? premiumNotice() : '') + menuCards(items, s, tab4On ? '' : (activeTab === 'P' ? 'P' : activeTab));
        } else {
          var mains = s.cat.groups.filter(function(g) { return g.main; });
          if (mains.length > prevMainsLen && prevMainsLen > 0) activeTab = mains.length - 1;
          prevMainsLen = mains.length;
          /* 조합형: 1그룹 선택을 바꾸면(다른 옵션 재선택) 마지막 그룹으로 자동 이동 (소유자 버그 리포트 2026-07-21) */
          if (mains.length >= 2) {
            var lv1Now = mains[0].items.map(function(it) { return it[0]; }).filter(function(n) {
              return selectedToggleNames().has(normalizeT(n));
            }).join('|');
            if (lv1Now && prevLv1Sel && lv1Now !== prevLv1Sel) { activeTab = mains.length - 1; }
            prevLv1Sel = lv1Now || prevLv1Sel;
          }
          var derived = mains.length === 1 ? deriveProductGroups(mains[0].items) : null;
          if (derived) {
            if (activeTab === null || activeTab >= derived.length) activeTab = 0;
            body = derivedTabs(s, derived) + menuCards(derived[activeTab].items, s, '');
          } else {
            if (activeTab === null || activeTab >= mains.length) activeTab = 0;
            var group = mains[activeTab];
            /* 조합형: 부팅 때 캐시한 셀렉트 라벨 중 아직 그룹으로 안 열린 것을 전부 대기 탭으로 (3단 이상 지원) */
            var pendingLabels = [];
            var known = s.cat.groups.map(function(g) { return normalizeT(g.label); });
            var cleanLabel = function(t) { return normalizeT(String(t || '').replace(/[\u25A0-\u25FF\u2600-\u27BF\uFE0F\uD800-\uDFFF]/g, ' ')); };
            for (var wi = mains.length; wi < wrapLabels.length && pendingLabels.length < 3; wi++) {
              var lbl = cleanLabel(wrapLabels[wi]);
              if (lbl && known.indexOf(lbl) === -1 && pendingLabels.indexOf(lbl) === -1) pendingLabels.push(lbl);
            }
            body = groupTabs(s, mains, pendingLabels) + (group ? menuCards(group.items, s, '') : '<div class="yd-bs-empty">옵션을 불러오는 중입니다…</div>');
          }
        }
        html = '<div class="yd-bs-step yd-bs-step-1"><div class="yd-bs-step-meta"><span class="yd-bs-badge">필수 선택</span><span class="yd-bs-step-count">STEP 1 / 3</span></div><h3>' + escT(cfg.headline) + '</h3>' + (cfg.group ? '' : '<p class="yd-bs-lead">' + escT(cfg.lead) + '</p>') + body + minNotice(s) + pickedCard(s) + '</div>';
      }
      if (step === 2) html = '<div class="yd-bs-step yd-bs-step-2"><div class="yd-bs-step-meta"><span class="yd-bs-badge">선택 사항</span><span class="yd-bs-step-count">STEP 2 / 3</span></div><h3>이 상품도 추천해요</h3><p class="yd-bs-lead">필요한 상품은 + 버튼으로 수량을 늘릴 수 있으며 선택하지 않아도 다음으로 넘어갈 수 있습니다.</p>' + addonsHtml(s) + pickedCard(s) + '</div>';
      if (step === 3) html = '<div class="yd-bs-step yd-bs-step-3"><div class="yd-bs-step-meta"><span class="yd-bs-badge">최종 확인</span><span class="yd-bs-step-count">STEP 3 / 3</span></div><h3>선택한 상품을 확인해 주세요.</h3><p class="yd-bs-lead">장바구니에 담기기 전 메뉴와 수량, 추가상품을 마지막으로 확인하고 수정할 수 있습니다.</p>' + reviewHtml(s) + '</div>';
      return progress + html;
    }
    function shippingGauge(s) {
      if (isPureProteinNoShipGaugeProduct()) return '';
      var estimated = (cartSubtotalReady ? cartSubtotal : 0) + s.totalValue;
      var remaining = Math.max(0, CONFIG.FREE_SHIP_THRESHOLD - estimated);
      var percent = Math.max(0, Math.min(100, Math.round(estimated / CONFIG.FREE_SHIP_THRESHOLD * 100)));
      var marker = Math.max(7, Math.min(93, percent));
      var status = !cartSubtotalReady ? '장바구니 금액 확인 중…' : remaining ? money(remaining) + ' 더 담으면 무료배송' : '무료배송 조건을 충족했어요';
      var detail = cartSubtotalReady ? '장바구니 ' + money(cartSubtotal) + ' + 현재 선택 ' + money(s.totalValue) : '현재 선택 ' + money(s.totalValue);
      return '<aside class="yd-bs-shipping ' + (remaining === 0 && cartSubtotalReady ? 'is-complete' : '') + '" aria-label="무료배송 진행 상황"><div class="yd-bs-shipping-head"><span>9만원 이상 무료배송</span><strong aria-live="polite">' + status + '</strong></div><div class="yd-bs-shipping-track" role="progressbar" aria-valuemin="0" aria-valuemax="' + CONFIG.FREE_SHIP_THRESHOLD + '" aria-valuenow="' + Math.min(CONFIG.FREE_SHIP_THRESHOLD, estimated) + '"><div class="yd-bs-shipping-fill" style="width:' + percent + '%"></div><span class="yd-bs-shipping-percent" style="left:' + marker + '%">' + percent + '%</span></div><div class="yd-bs-shipping-meta"><span>장바구니 상품 기준</span><span>' + detail + '</span></div></aside>';
    }
    /* 아래 합계 줄 앞머리: '31,140원까지 N원 더' 또는 '6개부터 · N개 더' */
    function groupFootNeed(s) {
      var g = groupNeed(s);
      if (g.over) return '<b class="yd-bs-gm-need">최대 ' + GROUP_MIN.cap + '팩 · ' + g.over + '팩 빼 주세요</b> · ';
      if (g.shortL) return '<b class="yd-bs-gm-need">' + g.minL + '개부터 · ' + g.shortL + '개 더</b> · ';
      if (g.shortWon) return '<b class="yd-bs-gm-need">' + groupMinWon(g.need) + '까지 ' + groupMinWon(g.shortWon) + ' 더</b> · ';
      return '';
    }
    var canNext = function(s) { return (step === 1 || step === 3) ? stepQtyOk(s) : true; };
    /* 비회원 판별: 시트가 iframe에서 떠도 부모 문서의 헤더 마커(.member-info.guest)로 확인.
       판별 실패 시 false(=기존 회원용 라벨/동작 유지)로 안전하게 떨어진다 */
    var payIsGuest = function() {
      try { if (document.querySelector('.member-info.guest')) return true; } catch (err) {}
      try {
        if (window.parent && window.parent !== window && window.parent.document.querySelector('.member-info.guest')) return true;
      } catch (err) {}
      return false;
    };
    /* 비회원 라벨(2026-08-26 소유자 지시 2차): 가입 시 쿠폰팩 자동발행과 연결된 카피 + 카카오 옐로 버튼 */
    var payButtonLabel = function(busy) {
      if (payIsGuest()) return busy ? '카카오 로그인으로 이동 중…' : '3초 회원가입쿠폰';
      return busy ? '결제로 이동 중…' : '바로 결제하기';
    };
    var primaryLabel = function(s) {
      if (step === 3) return payButtonLabel(false);
      /* 금액 미달이면 막힌 버튼에 '얼마 더'를 바로 적는다(관리자 최소 수량이 남았으면 '몇 개 더') */
      if (cfg.group && step === 1 && s && !canNext(s)) {
        var g = groupNeed(s);
        return !s.reqQty ? '메뉴를 골라주세요' : g.over ? g.over + '팩 빼 주세요' : g.shortL ? g.shortL + '개 더 골라주세요' : groupMinWon(g.shortWon) + ' 더 골라주세요';
      }
      return '다음으로';
    };
    var cartChoice = function() {
      return cartPopup ? '<div class="yd-bs-cart-result" role="dialog" aria-modal="true" aria-label="장바구니 담기 완료"><div class="yd-bs-cart-result-card"><span class="yd-bs-cart-result-badge">장바구니 담기 완료</span><h3>선택한 상품을 장바구니에 담았습니다.</h3><p>장바구니에서 주문을 확인하거나 다른 상품을 계속 둘러보세요.</p><div class="yd-bs-cart-result-actions"><a class="yd-bs-cart-pay" href="/shop_cart">결제하기</a><a class="yd-bs-cart-continue" href="/best">계속 쇼핑하기</a></div></div></div>' : '';
    };

    function render() {
      var scrollEl = root.querySelector('.yd-bs-scroll');
      var previousScroll = scrollEl ? scrollEl.scrollTop : 0;
      var s = flowState();
      var sheetOpen = root.classList.contains('is-open');
      root.classList.toggle('is-top', cartPopup);
      var dockHtml = '<div class="yd-bs-dock"><button class="yd-bs-review-btn" type="button">리뷰보기</button><button class="yd-bs-open"><span>옵션 보기</span></button></div>';
      root.innerHTML = dockHtml + '<button class="yd-bs-backdrop" aria-label="옵션 창 닫기"></button><section class="yd-bs-sheet" role="dialog" aria-modal="true" aria-hidden="' + (sheetOpen ? 'false' : 'true') + '" aria-label="상품 옵션 선택"><div class="yd-bs-grab"></div><header class="yd-bs-head"><div class="yd-bs-head-text"><span class="yd-bs-mode">' + escT(cfg.title) + '</span><h2>상품 옵션 선택</h2></div><button class="yd-bs-close" aria-label="옵션 창 닫기">닫기</button></header><div class="yd-bs-scroll">' + (sheetOpen ? shippingGauge(s) : '') + stepContent(s) + '</div><footer class="yd-bs-foot">' + '<div class="yd-bs-total" aria-live="polite"><span>' + (cfg.group && !canNext(s) && step !== 2 ? groupFootNeed(s) : '') + escT(cfg.unit) + ' ' + s.reqQty + '개 · 추가상품 ' + s.optQty + '개</span><strong>' + escT(s.total) + '</strong></div>' + (step === 3 ? '<div class="yd-bs-step3-backrow"><button class="yd-bs-back yd-bs-back-mini" ' + (addingCart ? 'disabled' : '') + '>뒤로가기</button></div>' + (payIsGuest() ? '<div class="yd-bs-actions"><button class="yd-bs-primary yd-bs-cart-add yd-bs-solo" ' + (canNext(s) && !addingCart ? '' : 'disabled') + '>' + (addingCart ? '담는 중…' : '장바구니 담기') + '</button></div>' : '<div class="yd-bs-actions"><button class="yd-bs-primary" ' + (canNext(s) && !addingCart ? '' : 'disabled') + '>' + payButtonLabel(addingCart && afterAddMode === 'pay') + '</button><button class="yd-bs-back yd-bs-cart-add" ' + (canNext(s) && !addingCart ? '' : 'disabled') + '>' + (addingCart && afterAddMode !== 'pay' ? '담는 중…' : '장바구니 담기') + '</button></div>') : '<div class="yd-bs-actions"><button class="yd-bs-back">이전으로 돌아가기</button><button class="yd-bs-primary" ' + (canNext(s) ? '' : 'disabled') + '>' + primaryLabel(s) + '</button></div>') + '</footer></section>' + cartChoice();
      root.classList.toggle('is-cart-result', cartPopup);
      var scroll = root.querySelector('.yd-bs-scroll');
      if (scroll) scroll.scrollTop = previousScroll;
    }
    var openSheet = function() {
      root.classList.add('is-open'); document.body.classList.remove('yd-bs-cart-choice-active'); document.body.classList.add('yd-bs-lock'); render();
      try { if (IS_IFRAME && window.parent.__ydSetModalClose) window.parent.__ydSetModalClose(false); } catch (err) {}
    };
    var closeSheet = function() {
      root.classList.remove('is-open'); document.body.classList.remove('yd-bs-lock'); render();
      try { if (IS_IFRAME && window.parent.__ydSetModalClose) window.parent.__ydSetModalClose(true); } catch (err) {}
    };
    var dismissNativeCartModal = function() {
      var modal = document.getElementById('shop_detail_add_cart_alarm');
      try { if (modal && window.jQuery) window.jQuery(modal).modal('hide'); } catch (err) {}
      if (modal) { modal.classList.remove('in'); modal.style.display = 'none'; modal.setAttribute('aria-hidden', 'true'); }
      document.querySelectorAll('.modal-backdrop').forEach(function(x) { x.remove(); });
      document.body.classList.remove('modal-open');
      document.body.style.paddingRight = '';
    };
    var showCartChoice = function() {
      dismissNativeCartModal();
      /* 네이티브 담기완료 팝업이 지연 재표시되는 경우 대비 반복 정리 */
      [250, 600, 1200, 2000].forEach(function(ms) { setTimeout(dismissNativeCartModal, ms); });
      cartPopup = true; root.classList.remove('is-open'); render();
      document.body.classList.add('yd-bs-lock', 'yd-bs-cart-choice-active');
      try { if (IS_IFRAME && window.parent.__ydSetModalClose) window.parent.__ydSetModalClose(false); } catch (err) {}
    };
    /* 담기 완료 후 동작: 'close' = 팝업까지 닫기, 'cart' = 장바구니로 이동,
       'pay' = 결제 위치(장바구니 자동 주문)로 이동.
       ⚠️ iframe에서는 닫는 순간 진행 중 요청이 끊기므로, 반드시 담김이 확인된 뒤에만 닫는다 */
    var afterAddMode = 'close';
    /* 광고 대상 상품(PROMO.PRODUCTS)의 광고 유입 상세 페이지 전용 (2026-08-29 소유자 지시):
       [장바구니 담기] 클릭 시 선택 옵션의 담김을 API로 확증한 뒤 /shop_cart로 이동한다.
       일반 유입·광고 비대상 상품·상품 팝업(iframe)은 기존 동작을 유지한다. */
    var adProductDirectCart = !IS_IFRAME && PROMO.PRODUCTS.indexOf(promoIdx()) !== -1 && isAdEntry();
    var cartStateBefore = null;
    /* 항목 수 + 총액을 함께 본다 — 같은 상품 재담기는 수량 합산이라 항목 수가 안 늘어난다(실측) */
    var fetchCartState = function() {
      return fetch(CONFIG.CART_API, { credentials: 'same-origin', cache: 'no-store' })
        .then(function(r) { return r.json(); })
        .then(function(j) {
          if (!j || !j.data) return null;
          var meta = j.data.meta || {};
          var sum = j.data.cart_price_summary || {};
          return { count: Number(meta.total_normal_cart_item_count) || 0, price: Number(sum.product_price) || 0 };
        })
        .catch(function() { return null; });
    };
    var finishCartAdd = function() {
      dismissNativeCartModal();
      [250, 600, 1200, 2000].forEach(function(ms) { setTimeout(dismissNativeCartModal, ms); });
      if (afterAddMode === 'cart') {
        ydMark('adCartDirect', true, '광고 상품 — 선택 옵션 담김 확증 후 장바구니 이동');
        try { (window.top || window).location.href = '/shop_cart'; }
        catch (err) { window.location.href = '/shop_cart'; }
        return;
      }
      if (afterAddMode === 'pay') {
        /* 비회원(2026-08-26 소유자 지시 3차): [3초 회원가입쿠폰]은 게스트 결제로 새지 않고
           카카오 가입을 경유해 쿠폰팩(가입 자동발행)을 받게 한다.
           로그인 페이지로 직행 → yd_kakao_direct가 카카오 버튼 자동 클릭 →
           가입/로그인 복귀 후 yd_pay_resume이 장바구니 자동결제(yd_autopay)로 재개.
           비회원 그대로 사고 싶은 고객은 [장바구니 담기] → 장바구니 주문하기(로그인 전 바로 주문 허용 ON)로 구매 가능. */
        if (payIsGuest()) {
          try { window.localStorage.setItem('yd_kakao_direct', String(Date.now())); } catch (err) {}
          /* 복귀 주소를 카카오 OAuth까지 관통시킨다(2026-08-28 소유자 지시):
             도매몰이면 가입 후 도매몰 원위치, 그 외엔 장바구니 랜딩(8/26 승인 동작). */
          var payDest = '/login';
          if (isWholesalePage()) {
            try {
              window.localStorage.setItem('yd_wholesale_return', JSON.stringify({ t: Date.now(), to: window.location.pathname + window.location.search }));
            } catch (err) {}
            try { payDest = '/login?back_url=' + encodeURIComponent(window.btoa(window.location.pathname + window.location.search)); } catch (err) {}
            ydTrace('옵션탭 3초가입(도매몰) — 마커+back_url 부착');
          } else {
            try { window.localStorage.setItem('yd_pay_resume', String(Date.now())); } catch (err) {}
            try { payDest = '/login?back_url=' + encodeURIComponent(window.btoa('/shop_cart')); } catch (err) {}
            ydTrace('옵션탭 3초가입 — 장바구니 back_url 부착');
          }
          try { (window.top || window).location.href = payDest; }
          catch (err) { window.location.href = payDest; }
          return;
        }
        /* yd_autopay=1: 장바구니 도착 즉시 네이티브 주문하기를 자동 클릭해 결제 단계로 직행 */
        try { (window.top || window).location.href = '/shop_cart?yd_autopay=1'; }
        catch (err) { window.location.href = '/shop_cart?yd_autopay=1'; }
        return;
      }
      cartPopup = false; step = 1; render();
      document.body.classList.remove('yd-bs-lock', 'yd-bs-cart-choice-active');
      try { if (IS_IFRAME && window.parent.__ydRemoveModal) { window.parent.__ydRemoveModal(); return; } } catch (err) {}
      try { if (IS_IFRAME && window.parent.__ydSetModalClose) window.parent.__ydSetModalClose(true); } catch (err) {}
    };
    /* 담김 확증 폴링: API 수량 증가(확실) 또는 1초 경과 후 .in 성공모달(같은 상품 합산 케이스).
       확증 전에는 절대 iframe/페이지를 닫거나 이동하지 않는다 — 진행 중 담기 요청이 끊긴다 */
    /* 확증은 장바구니 API 수량 증가만 신뢰한다 — 네이티브 성공팝업(.in)은 서버 확정 전에 뜨는 오탐이 실측됨.
       대기 중에는 시트를 유지하고 버튼을 '담는 중…'으로 바꿔 사용자에게 진행을 보여준다 */
    var addingCart = false;
    var pollCartAdded = function(round) {
      round = round || 0;
      dismissNativeCartModal();
      fetchCartState().then(function(now) {
        var confirmed = now && cartStateBefore && (now.count > cartStateBefore.count || now.price > cartStateBefore.price);
        if (confirmed) {
          addingCart = false;
          closeSheet(); finishCartAdd(); return;
        }
        if (round < 40) { setTimeout(function() { pollCartAdded(round + 1); }, 300); return; }
        /* 담김 미확인: 닫지 않고 버튼을 복구해 재시도 유도 */
        addingCart = false; render();
      });
    };
    var performCartAdd = function(mode) {
      if (addingCart) return;
      var s = flowState();
      if (!canNext(s)) return;
      var native = document.querySelector('#prod_detail a._btn_cart[onclick*="addCart"]') ||
                   document.querySelector('a.btn.cart.opt._btn_cart') ||
                   document.querySelector('#prod_detail a._btn_cart');
      if (!native) return;
      afterAddMode = mode; cartPopup = false; addingCart = true; render();
      /* 기준 상태(항목 수+총액)를 먼저 확보한 뒤 담기 실행 (레이스 방지) */
      fetchCartState().then(function(n) {
        cartStateBefore = n || { count: 0, price: 0 };
        native.click(); pollCartAdded(0);
      });
    };

    root.addEventListener('click', function(event) {
      var target = event.target.closest('button,a');
      if (!target || !root.contains(target)) return;
      var stepBtn = target.closest('.yd-bs-progress button');
      if (stepBtn && !stepBtn.disabled) {
        var toStep = parseInt(stepBtn.dataset.step, 10);
        if (toStep >= 1 && toStep <= 3 && toStep !== step) {
          step = toStep; cartPopup = false; render();
          var psc = root.querySelector('.yd-bs-scroll'); if (psc) psc.scrollTop = 0;
        }
        return;
      }
      if (target.matches('.yd-bs-review-btn')) {
        var revTab = Array.from(document.querySelectorAll('a')).find(function(a) {
          var s = (a.textContent || '') + (a.getAttribute('href') || '') + (a.getAttribute('onclick') || '') + (a.className || '');
          return /구매평|리뷰|_review|prod_detail_review/.test(s) &&
                 (a.closest('.detail_tab, ._prod_detail_tab_fixed, #fixed_tab, #fixed_tab_mobile') || /_review/.test(a.className || ''));
        });
        if (revTab) revTab.click();
        else {
          var revSec = document.querySelector('.detail_review_wrap, ._detail_review_wrap, #first_review, .detail_review_wrap_mobile');
          if (revSec) revSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (root.classList.contains('is-open')) closeSheet();
        return;
      }
      if (target.matches('.yd-bs-open')) {
        openSheet(); return;
      }
      if (target.matches('.yd-bs-close,.yd-bs-backdrop')) { closeSheet(); return; }
      if (target.matches('.yd-bs-cart-pay')) {
        dismissNativeCartModal();
        if (IS_IFRAME) { event.preventDefault(); try { window.top.location.href = '/shop_cart'; } catch (err) { location.href = '/shop_cart'; } }
        return;
      }
      if (target.matches('.yd-bs-cart-continue')) {
        dismissNativeCartModal();
        if (IS_IFRAME) {
          event.preventDefault();
          cartPopup = false;
          document.body.classList.remove('yd-bs-lock', 'yd-bs-cart-choice-active');
          render();
          /* 상품 팝업(부모 모달)까지 함께 닫고 목록으로 복귀 */
          try { if (window.parent.__ydRemoveModal) window.parent.__ydRemoveModal(); } catch (err) {}
        }
        return;
      }
      if (target.dataset.category !== undefined && target.dataset.category !== '') {
        activeTab = cfg.scheme === 'size' ? target.dataset.category : parseInt(target.dataset.category, 10) || 0;
        render(); return;
      }
      if (target.dataset.pick) { event.stopPropagation(); selectByName(target.dataset.pick); return; }
      if (target.dataset.addon) { event.stopPropagation(); selectByName(target.dataset.addon); return; }
      if (target.dataset.plus) { event.stopPropagation(); var itP = flowState().all.find(function(x) { return x.label === target.dataset.plus; }); if (itP) changeQty(itP, 1); return; }
      if (target.dataset.minus) { event.stopPropagation(); var itM = flowState().all.find(function(x) { return x.label === target.dataset.minus; }); if (itM) changeQty(itM, -1); return; }
      if (target.dataset.remove) { var itR = flowState().all.find(function(x) { return x.label === target.dataset.remove; }); if (itR) removeFlowItem(itR); return; }
      if (target.matches('.yd-bs-cart-add')) { performCartAdd(adProductDirectCart ? 'cart' : 'close'); return; }
      if (target.matches('.yd-bs-back')) { if (step === 1) { closeSheet(); return; } step = Math.max(1, step - 1); cartPopup = false; render(); var sc = root.querySelector('.yd-bs-scroll'); if (sc) sc.scrollTop = 0; return; }
      if (target.matches('.yd-bs-primary')) {
        var s = flowState();
        if (!canNext(s)) return;
        if (step < 3) { step += 1; cartPopup = false; render(); var sc2 = root.querySelector('.yd-bs-scroll'); if (sc2) sc2.scrollTop = 0; return; }
        performCartAdd('pay');
      }
    });
    document.addEventListener('keydown', function(event) { if (event.key === 'Escape' && root.classList.contains('is-open') && !cartPopup) closeSheet(); });
    /* 안전망: 10초가 지나도 플로우가 없으면(스크립트 오류 등) 네이티브 UI 복원 */
    window.setTimeout(function() {
      if (!document.getElementById('yd-bs-root')) {
        document.documentElement.classList.add('yd-bs-native-visible');
      }
    }, 10000);

    /* 옵션을 기다리는 규칙 (2026-12-23 수리: 단추가 가끔 안 뜨던 문제)
       예전에는 '횟수 240번'으로 셌는데, 화면이 바뀔 때마다 감시자가 initialiseFlow를 또 부르고 그때마다 30ms 되풀이가 하나씩 늘어
       7초 분량이 0.7~2초 만에 바닥났다 → load_option.cm 답이 1초만 늦어도 '옵션 없는 상품'으로 잘못 보고 옵션창을 지웠다.
       이제 ① 시간으로 센다 ② 되풀이는 언제나 하나 ③ 아임웹이 화면에 적어 둔 필수 옵션 개수로 옵션이 올 상품인지 먼저 안다
       ④ 포기한 뒤에도 60초까지 지켜보다 옵션이 오면 되살린다(손님이 기본 옵션 창을 이미 만졌으면 그대로 둔다). */
    var bootStartedAt = Date.now(), bootTimer = 0, bootGaveUp = false, nativeTouched = false, requireCount = null;
    var BOOT_WAIT_MS = { yes: 10000, unknown: 7200, no: 600 }, BOOT_REVIVE_MS = 60000;
    /* SITE_SHOP_DETAIL.initDetail({… "require_option_count":1 …}) — 숫자를 못 찾으면 null(모름) */
    function readRequireCount() {
      if (requireCount !== null) return requireCount;
      var list = document.scripts;
      for (var i = list.length - 1; i >= 0; i--) {
        if (list[i].src) continue;
        var txt = list[i].textContent || '';
        if (txt.indexOf('SITE_SHOP_DETAIL.initDetail(') === -1) continue;
        var m = txt.match(/"require_option_count"\s*:\s*"?(\d+)/);
        if (m) { requireCount = parseInt(m[1], 10); return requireCount; }
      }
      return null;
    }
    function flowReady() {
      return document.querySelector('#prod_detail .goods_wrapper') && document.getElementById('prod_selected_options') &&
             document.querySelector(ydOptSel('#prod_options '));
    }
    function stopBootWait() {
      if (bootWatcher) { bootWatcher.disconnect(); bootWatcher = null; }
      window.clearTimeout(bootTimer); bootTimer = 0;
      document.removeEventListener('click', markNativeTouched, true);
    }
    function markNativeTouched(event) {
      var t = event.target;
      if (t && t.closest && t.closest('#prod_options, #prod_selected_options, #prod_detail .buy_btns, #prod_detail .defualt-cart, #prod_detail ._btn_cart')) nativeTouched = true;
    }
    function giveUpBoot() {
      bootGaveUp = true;
      /* 옵션 없는 상품(단일 구매형 등) — 플로우 미적용, 흔적 없이 제거 + 네이티브 복원 */
      root.remove();
      document.documentElement.classList.add('yd-bs-native-visible');
      document.addEventListener('click', markNativeTouched, true);
      if (requireCount > 0) ydMark('optionFlow', false, '옵션 도착 지연 — 네이티브로 임시 전환');
      else ydMark('optionFlow', true, '옵션 없는 상품 — 네이티브 유지');
    }
    /* 30ms마다 한 번(포기한 뒤에는 500ms) 확인 — 되풀이는 이 함수 하나만 건다 */
    function bootTick() {
      bootTimer = 0;
      if (flowBooted) return;
      if (flowReady()) { initialiseFlow(); if (flowBooted) return; }
      var waited = Date.now() - bootStartedAt;
      if (!bootGaveUp) {
        if (document.readyState === 'complete' && !bootLoadedAt) bootLoadedAt = Date.now();
        /* 옵션 칸 자체가 없는 화면(품절 등)은 옵션 개수가 적혀 있어도 기다리지 않는다 */
        var hasSlot = document.getElementById('prod_options') && document.getElementById('prod_selected_options');
        var kind = requireCount === null ? 'unknown' : requireCount > 0 && hasSlot ? 'yes' : 'no';
        /* 로드 완료 후 1.5초 내 옵션이 없으면 옵션 없는 상품으로 조기 판정 — 옵션이 올 상품에는 쓰지 않는다 */
        var noOptionProduct = kind !== 'yes' && bootLoadedAt && (Date.now() - bootLoadedAt > 1500) && !document.querySelector('#prod_options a');
        if (waited > BOOT_WAIT_MS[kind] || noOptionProduct) giveUpBoot();
      }
      if (bootGaveUp && (nativeTouched || waited > BOOT_REVIVE_MS)) { stopBootWait(); return; }
      bootTimer = window.setTimeout(bootTick, bootGaveUp ? 500 : 30);
    }

    function initialiseFlow() {
      if (flowBooted) return;
      if (!flowReady()) {
        if (bootWatcher || bootTimer) return;
        readRequireCount();
        /* DOM 변화 감시로 옵션이 뜨는 즉시 부팅 (폴링 대기 없음) — 확인만 하고 되풀이는 늘리지 않는다 */
        bootWatcher = new MutationObserver(function() { if (!bootGaveUp && flowReady()) initialiseFlow(); });
        bootWatcher.observe(document.documentElement, { childList: true, subtree: true });
        bootTimer = window.setTimeout(bootTick, 30);
        return;
      }
      if (bootGaveUp) {
        /* 늦게 온 옵션 — 다른 플로우가 이미 섰거나 손님이 기본 옵션 창을 쓰는 중이면 건드리지 않는다 */
        if (nativeTouched || document.getElementById('yd-bs-root')) { nativeTouched = true; return; }
        document.documentElement.appendChild(root);
        document.documentElement.classList.remove('yd-bs-native-visible');
      }
      flowBooted = true;
      stopBootWait();
      buildFlowCfg();
      /* 윤식단은 goods_wrapper가 상품 전체를 감싸므로 옵션 UI 요소만 개별 숨김 */
      var HIDE_SELECTORS = '#prod_options, #prod_selected_options, #prod_detail .categorize-mobile.buy_btns, #prod_detail .buy_btns, #prod_detail a.btn.defualt-cart, #prod_detail .defualt-cart, #prod_detail .today_arrival_wrap';
      document.querySelectorAll(HIDE_SELECTORS).forEach(function(el) { el.classList.add('yd-bs-native-source'); });
      /* 부팅 시점(선택 전) 그룹 라벨 캐시 — 조합형 토글 오염 방지 */
      document.querySelectorAll('#prod_options .form-select-wrap').forEach(function(wrap, i) {
        wrapLabels[i] = normalizeT(wrap.previousElementSibling ? wrap.previousElementSibling.textContent : '') ||
                        normalizeT((wrap.querySelector('.dropdown-toggle') || {}).textContent || '');
      });
      /* 아임웹 2026-08-28 플랫폼 개편 대응: 옵션 컨테이너 노드가 통째로 교체되고
         행 생성이 비동기(지연)화됨 — 부팅 시점 노드에 건 관찰자는 교체와 함께 실명해
         시트 합계가 0개에 멈추고 [다음으로]가 영구 잠김(주문 전멸 사고의 원인).
         body 레벨 관찰(교체 생존) + 열림 중 하트비트 폴링으로 이중화한다. */
      var isOptionDomNode = function(t) {
        var el = t && (t.nodeType === 1 ? t : t.parentElement);
        return !!(el && el.closest && (el.closest('#prod_selected_options') || el.closest('#prod_options')));
      };
      var observer = new MutationObserver(function(muts) {
        for (var mi = 0; mi < muts.length; mi++) {
          if (isOptionDomNode(muts[mi].target)) { rehideNativeSource(); scheduleRender(false); return; }
        }
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value'] });
      /* 컨테이너 교체 시 숨김 클래스도 함께 증발하므로 재적용 */
      var rehideNativeSource = function() {
        document.querySelectorAll(HIDE_SELECTORS).forEach(function(el) {
          if (!el.classList.contains('yd-bs-native-source')) el.classList.add('yd-bs-native-source');
        });
      };
      var lastNativeSig = '';
      window.setInterval(function() {
        if (!root.isConnected || !root.classList.contains('is-open')) return;
        var sel = document.getElementById('prod_selected_options');
        var sig = sel ? (sel.textContent || '').replace(/\s+/g, '') : '';
        if (sig !== lastNativeSig) { lastNativeSig = sig; rehideNativeSource(); scheduleRender(false); }
      }, 600);
      render();
      loadCartSubtotal();
      ydMark('optionFlow', true, cfg.title + ' 활성 (' + cfg.scheme + ')');
    }
    initialiseFlow();
  }

  /* ═══ 장바구니 UX 통합 ═══ */
  function bindCartUx() {
    if (!isCartPage()) {
      return;
    }

    const HIDE_LABELS = ['상품금액', '상품 할인금액', '즉시/기간 할인', '배송비', '배송 방식'];

    function hideItemDetailRows() {
      let hidden = 0;
      qsa('p, span, div, dt, th').forEach(function(el) {
        const t = (el.textContent || '').trim();
        if (HIDE_LABELS.indexOf(t) === -1) {
          return;
        }
        if (el.closest('aside')) {
          return;
        }
        if (el.children.length > 1) {
          return;
        }
        let row = el.parentElement;
        if (t === '즉시/기간 할인') {
          const block = row && row.parentElement;
          if (block && /border-l-2/.test(block.className || '')) {
            row = block;
          }
        }
        if (row && row.style.display !== 'none') {
          row.style.display = 'none';
        }
        hidden += 1;
      });
      ydMark('cartDetailRowsHidden', hidden > 0, '숨김 행 ' + hidden + '개');
    }

    /* 단백밥·밥도감 최소 주문 = 금액 (2026-10-21 대표 결정, v3.193 — v3.191 합산 6팩 대체) — 장바구니 API의 선택된 줄로 판정해 주문 버튼을 막는다.
       판정을 모르면(API 실패·아직 못 읽음) 막지 않는다. 장바구니 화면이 바뀌면(체크·수량·삭제) 다시 읽고, 8초마다도 다시 읽는다.
       주문 버튼을 누르는 순간 화면이 마지막 판정 뒤에 바뀌었으면 한 번 다시 읽은 뒤 통과/차단한다. */
    let groupGate = null;
    let groupGateSig = '';
    let groupGateAt = 0;
    let groupGateLoading = null;
    function groupCartSignature() {
      const cart = qs('fo-shopping-cart');
      if (!cart) return '';
      const text = cart.textContent || '';
      const checks = qsa('input[type="checkbox"]', cart).map(function(c) { return c.checked ? '1' : '0'; }).join('');
      return text.length + ':' + checks + ':' + (text.match(/[0-9][0-9,]*원/g) || []).join('|').slice(0, 600);
    }
    function loadGroupGate() {
      if (groupMinOff()) { groupGate = null; return Promise.resolve(null); }
      if (groupGateLoading) return groupGateLoading;
      const sig = groupCartSignature();
      groupGateLoading = fetch(CONFIG.CART_API, { credentials: 'same-origin', cache: 'no-store' })
        .then(function(r) { if (!r.ok) throw new Error('cart'); return r.json(); })
        .then(function(j) {
          const items = j && j.data && j.data.cart && j.data.cart.items;
          if (!Array.isArray(items)) throw new Error('cart-shape');
          groupGate = groupMinJudge(groupMinTally(items));
          groupGateSig = sig;
          groupGateAt = Date.now();
          return groupGate;
        })
        .catch(function() { groupGate = null; groupGateSig = ''; groupGateAt = Date.now(); return null; })
        .then(function(v) { groupGateLoading = null; applyGroupGate(); return v; });
      return groupGateLoading;
    }
    function refreshGroupGate() {
      if (groupGateLoading) return;
      const sig = groupCartSignature();
      if (sig !== groupGateSig || Date.now() - groupGateAt > 8000) loadGroupGate();
    }
    function groupGateBlocked() { return !!(groupGate && !groupGate.ok); }
    function groupGateMessageHtml() {
      const g = groupGate || { need: groupMinAmount(0), short: 0, all: 0 };
      /* 2026-10-21 대표 3차: 개편 화면이 골라 담으면 바로 장바구니에 넣으므로(금액이 모자라도 담김), 장바구니 페이지가 마지막 관문 —
         모자라면 주문 버튼 위에 안내 줄을 계속 띄운다(개편 서랍 mall2.js dwarn과 같은 문구). 주문 버튼은 흐리게·누르면 막힘 */
      if (g.over) return '<b>' + GROUP_MIN.name + '은 합쳐서 ' + GROUP_MIN.cap + '팩까지 주문돼요</b> · 지금 ' + g.capPacks + '팩, ' + g.over + '팩 빼 주세요' +
        '<br><small>더 필요하시면 나눠서 주문해 주세요</small>';
      return '<b>' + GROUP_MIN.name + '만 담으면 ' + groupMinWon(g.need) + ' 이상부터 주문돼요</b> · 지금 ' + groupMinWon(g.all) + ', ' + groupMinWon(g.short) + ' 더 <a href="/shop_view/?idx=672">더 고르기</a>' +
        '<br><small>순수단백·볶음밥·반찬·세트 같은 다른 상품을 함께 담으면 금액과 상관없이 주문돼요(통밀빵 제외)</small>';
    }
    let groupNotePulse = 0;
    /* 안내 줄 띄우기·자리 맞추기 — 값이 바뀔 때만 쓴다(공유 감시자 무한 반복 방지). pulse = 주문 버튼을 눌렀을 때 잠깐 강조 */
    function showGroupNote(pulse) {
      let note = qs('#yd-group-min-note');
      if (!note) {
        note = document.createElement('div');
        note.id = 'yd-group-min-note';
        note.setAttribute('role', 'status');
        note.hidden = true;
        document.body.appendChild(note);
      }
      const html = groupGateMessageHtml();
      if (note.getAttribute('data-msg') !== html) { note.innerHTML = html; note.setAttribute('data-msg', html); }
      /* 하단 고정 주문 영역(비회원 이중 바 / 회원 고정 버튼) 바로 위에 */
      let h = 0;
      const bar = qs('#yd-guest-orderbar');
      /* 고정(fixed) 요소는 offsetParent가 늘 null이라 실제 높이로 판단한다 */
      if (bar) h = bar.getBoundingClientRect().height;
      qsa('[data-yd-fixed-btn="1"]').forEach(function(w) { if (w.style.display !== 'none') h = Math.max(h, w.getBoundingClientRect().height); });
      const bottom = Math.round(h) + 'px';
      if (note.style.bottom !== bottom) note.style.bottom = bottom;
      if (note.hidden) note.hidden = false;
      if (pulse) {
        note.classList.add('is-pulse');
        window.clearTimeout(groupNotePulse);
        groupNotePulse = window.setTimeout(function() { note.classList.remove('is-pulse'); }, 1200);
      }
    }
    function showGroupToast() { showGroupNote(true); }
    function isCartOrderTrigger(el) {
      const btn = el && el.closest ? el.closest('button, a') : null;
      if (!btn || btn.closest('#yd-guest-orderbar') || btn.closest('#yd-group-min-note')) return null;
      /* 회원 화면엔 '선물하기'(주문서로 가는 또 하나의 길)도 있다 */
      return /^(주문하기|선물하기)/.test((btn.textContent || '').trim()) ? btn : null;
    }
    let groupGateRetry = false;
    document.addEventListener('click', function(e) {
      const barBtn = e.target && e.target.closest ? e.target.closest('#yd-guest-orderbar button') : null;
      const btn = barBtn || isCartOrderTrigger(e.target);
      if (!btn || groupMinOff()) return;
      if (groupGateRetry) { groupGateRetry = false; return; }
      const unsynced = !!groupGate && groupCartSignature() !== groupGateSig;
      if (!groupGateBlocked() && !unsynced) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (unsynced) {
        loadGroupGate().then(function() {
          if (!groupGateBlocked()) { groupGateRetry = true; btn.click(); }
          else { ydTrace('단백밥·밥도감 금액 미달 — 주문 버튼 차단(' + (groupGate ? groupGate.all + '/' + groupGate.need : '?') + '원)'); showGroupToast(); }
        });
        return;
      }
      ydTrace('단백밥·밥도감 금액 미달 — 주문 버튼 차단(' + groupGate.all + '/' + groupGate.need + '원)');
      showGroupToast();
    }, true);
    function applyGroupGate() {
      const blocked = groupGateBlocked() && !groupMinOff();
      qsa('button, a').forEach(function(btn) {
        if (!isCartOrderTrigger(btn)) return;
        const want = blocked ? '0.45' : '';
        if (btn.style.opacity !== want) btn.style.opacity = want;
        /* 값이 바뀔 때만 쓴다(공유 감시자 무한 반복 방지) */
        if (blocked && btn.getAttribute('aria-disabled') !== 'true') btn.setAttribute('aria-disabled', 'true');
        else if (!blocked && btn.hasAttribute('aria-disabled')) btn.removeAttribute('aria-disabled');
      });
      /* 비회원 이중 바: 두 버튼을 흐리게(누르면 위 클릭 차단이 짧은 알림을 띄운다). 상시 안내 줄은 두지 않는다(10/21 대표) */
      const bar = qs('#yd-guest-orderbar');
      if (bar) {
        if (bar.classList.contains('is-group-blocked') !== blocked) bar.classList.toggle('is-group-blocked', blocked);
        qsa('button', bar).forEach(function(b) {
          if (blocked && b.getAttribute('aria-disabled') !== 'true') b.setAttribute('aria-disabled', 'true');
          else if (!blocked && b.hasAttribute('aria-disabled')) b.removeAttribute('aria-disabled');
        });
      }
      const toast = qs('#yd-group-min-note');
      if (blocked) showGroupNote(false);
      else if (toast && !toast.hidden) toast.hidden = true;
      ydMark('cartGroupMin', true, groupMinOff() ? '꺼짐(?yd_groupmin=0)' : !groupGate ? '판정 대기·모름(막지 않음)' :
        !groupGate.hasGroup ? '해당 없음(단백밥·밥도감 없음)' :
        groupGate.byOther ? '통과(다른 상품 ' + groupGate.other + '원 함께): 금액 ' + groupGate.all + '·' + groupGate.packs + '팩' :
        (blocked ? '차단: ' : '통과: ') + '금액 ' + groupGate.all + '/' + groupGate.need + '·' + groupGate.packs + '팩');
    }

    /* 88번은 아임웹의 1인당 구매수량 제한으로 비회원 주문이 거절된다.
       선택된 상품만 검사하며, 가격·구매제한·네이티브 주문 검증은 변경하지 않는다. */
    function selectedDiscountNeedsLogin() {
      const cart = qs('fo-shopping-cart');
      if (!cart) return false;
      return qsa('a[href]', cart).some(function(link) {
        let url;
        try { url = new URL(link.getAttribute('href'), location.href); } catch (err) { return false; }
        if (url.origin !== location.origin || url.searchParams.get('idx') !== '88') return false;
        let row = link.parentElement;
        while (row && row !== cart) {
          const check = qs('input[type="checkbox"]', row);
          if (check) return check.checked;
          row = row.parentElement;
        }
        return true; /* 선택 UI를 찾지 못하면 로그인 안내를 유지한다. */
      });
    }

    function applyOrderButton() {
      const guest = isGuestUser();

      const legacy = qs('.clearfix.bottom-btn.btn-wrap');
      if (legacy) {
        const want = guest ? 'none' : '';
        if (legacy.style.display !== want) {
          legacy.style.display = want;
        }
      }

      let found = false;
      /* 주문하기 표면이 button 외에 a 태그로도 존재(2026-08-27 대표 실화면 실증) — 둘 다 잡는다 */
      qsa('button, a').forEach(function(btn) {
        if (!/^주문하기/.test((btn.textContent || '').trim())) {
          return;
        }
        if (btn.closest('#yd-guest-orderbar')) return;
        const isAnchor = btn.tagName === 'A';
        found = true;
        /* a 태그는 부모가 콘텐츠 컨테이너일 수 있어 자신만 숨긴다 */
        const wrap = isAnchor ? btn : (btn.parentElement || btn);

        if (!guest && isAnchor) return; /* 회원 화면의 a 주문하기는 원형 유지 */

        if (guest) {
          if (wrap.style.display !== 'none') {
            wrap.style.display = 'none';
          }
          /* 2026-08-27 복구: 게스트 주문 진입이 사라졌던 결함 — 숨기는 대신
             [3초 회원가입 후 구매하기 / 비회원 구매] 듀얼 바를 띄운다 (대표 지시) */
          if (!qs('#yd-guest-orderbar')) {
            const bar = document.createElement('div');
            bar.id = 'yd-guest-orderbar';
            bar.innerHTML =
              '<p class="yd-gob-notice" role="status" hidden></p>' +
              '<button type="button" class="yd-gob-guest">비회원 구매</button>' +
              '<button type="button" class="yd-gob-join">3초 회원가입 후 구매하기</button>';
            document.body.appendChild(bar);
            qs('.yd-gob-join', bar).addEventListener('click', function() {
              try {
                window.localStorage.setItem('yd_kakao_direct', String(Date.now()));
                window.localStorage.setItem('yd_pay_resume', String(Date.now()));
                /* 장바구니 여정이 우선 — 이전 도매몰 마커가 가입 후 장바구니 복귀를 가로채지 않게 정리 */
                window.localStorage.removeItem('yd_wholesale_return');
              } catch (err) {}
              ydTrace('장바구니 3초가입 — 장바구니 back_url 부착');
              var gobDest = '/login';
              try { gobDest = '/login?back_url=' + encodeURIComponent(window.btoa('/shop_cart')); } catch (err) {}
              /* 장바구니 페이지에서 게스트 세션이 확실할 때 먼저 스냅샷을 완료한다.
                 로그인 페이지에는 .member-info.guest가 없어 게스트 판별을 신뢰할 수 없다. */
              var leaveForLogin = function() {
                try { (window.top || window).location.href = gobDest; }
                catch (err) { window.location.href = gobDest; }
              };
              var carryReady = captureGuestCartCarry(true);
              window.__ydCarryReady = carryReady;
              var carrySettled = false;
              var carryFuse = window.setTimeout(function() {
                if (!carrySettled) { carrySettled = true; leaveForLogin(); }
              }, 2000);
              carryReady.then(function() {
                if (!carrySettled) { carrySettled = true; window.clearTimeout(carryFuse); leaveForLogin(); }
              }, function() {
                if (!carrySettled) { carrySettled = true; window.clearTimeout(carryFuse); leaveForLogin(); }
              });
            });
            qs('.yd-gob-guest', bar).addEventListener('click', function() {
              if (selectedDiscountNeedsLogin()) {
                qs('.yd-gob-join', bar).click();
                return;
              }
              /* 네이티브 주문하기 트리거 — '로그인 전 바로 주문 허용' ON이라 비회원 주문서로 진행 */
              btn.click();
            });
            const aside = wrap.closest('aside');
            if (aside) aside.style.paddingBottom = '110px';
          }
          return;
        }
        const gob = qs('#yd-guest-orderbar');
        if (gob) gob.remove();

        if (wrap.style.display === 'none') {
          wrap.style.display = '';
        }

        if (wrap.dataset.ydFixedBtn !== '1') {
          wrap.dataset.ydFixedBtn = '1';
          wrap.style.position = 'fixed';
          wrap.style.left = '0';
          wrap.style.right = '0';
          wrap.style.bottom = '0';
          wrap.style.zIndex = '10000';
          wrap.style.background = '#fff';
          wrap.style.margin = '0';
          wrap.style.padding = '10px 16px calc(10px + env(safe-area-inset-bottom))';
          wrap.style.boxShadow = '0 -2px 10px rgba(0,0,0,0.08)';
          const aside = wrap.closest('aside');
          if (aside) {
            aside.style.paddingBottom = '110px';
          }
        }
      });
      const guestBar = qs('#yd-guest-orderbar');
      if (guest && guestBar) {
        const needsLogin = selectedDiscountNeedsLogin();
        const notice = qs('.yd-gob-notice', guestBar);
        const guestBtn = qs('.yd-gob-guest', guestBar);
        const label = needsLogin ? '로그인 후 구매' : '비회원 구매';
        if (guestBtn.textContent !== label) guestBtn.textContent = label;
        if (notice) {
          const message = needsLogin ? '골라담기 할인 상품은 1인당 구매수량 확인을 위해 로그인 후 구매할 수 있습니다.' : '';
          if (notice.textContent !== message) notice.textContent = message;
          if (notice.hidden !== !needsLogin) notice.hidden = !needsLogin;
        }
      }
      ydMark('cartOrderButton', found, guest ? '비로그인: 듀얼 주문바' : '로그인: 하단 고정');
    }

    function polishCartControls() {
      /* 바로구매 버튼 숨김 (소유자 지시 2026-07-21) */
      qsa('fo-shopping-cart button').forEach(function(btn) {
        if ((btn.textContent || '').trim() === '바로구매' && btn.style.display !== 'none') {
          btn.style.display = 'none';
        }
      });
      /* 수량 스텝퍼 박스를 타원형으로 */
      qsa('fo-shopping-cart button[class*="disabled:bg-transparent"]').forEach(function(b) {
        var box = b.parentElement;
        if (box && box.dataset.ydPill !== '1') {
          box.dataset.ydPill = '1';
          box.style.border = '1px solid #dce1da';
          box.style.borderRadius = '999px';
          box.style.background = '#fff';
          box.style.overflow = 'hidden';
        }
      });
    }

    /* 마이페이지 재주문 직행: 새로 담긴 항목만 선택된 것을 API로 재확인한 뒤 주문서로 이동 */
    var reorderCheckoutStarted = false;
    var reorderCheckoutDone = false;
    var REORDER_CHECKOUT_KEY = 'yd_reorder_checkout_v1';

    function showReorderCartError(message) {
      var notice = qs('#yd-reorder-cart-error');
      if (!notice) {
        notice = document.createElement('div');
        notice.id = 'yd-reorder-cart-error';
        notice.setAttribute('role', 'alert');
        document.body.appendChild(notice);
      }
      notice.textContent = message;
    }

    function clearReorderCheckoutQuery() {
      try {
        var url = new URL(window.location.href);
        url.searchParams.delete('yd_reorder_checkout');
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      } catch (err) {}
    }

    function clearReorderCheckoutMarker() {
      try { window.sessionStorage.removeItem(REORDER_CHECKOUT_KEY); } catch (err) {}
    }

    function cartPayload() {
      return fetch(CONFIG.CART_API, {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      }).then(function(response) {
        if (!response.ok) throw new Error('cart_http_' + response.status);
        return response.json();
      });
    }

    function cartPayloadItems(payload) {
      var cart = payload && payload.data && payload.data.cart;
      return cart && Array.isArray(cart.items) ? cart.items : [];
    }

    function cartItemSelected(item) {
      var value = item && item.selected;
      return value === true || value === 1 || value === '1' || value === 'Y' || value === 'true';
    }

    function cartItemCheckboxes() {
      return qsa('input[type="checkbox"][data-clay-blind]').filter(function(input) {
        return !/^전체\s*선택/.test((input.getAttribute('aria-label') || '').trim());
      });
    }

    function verifyCartCheckboxMap(items, boxes) {
      if (!items.length || items.length !== boxes.length) return false;
      return items.every(function(item, index) {
        var name = String(item && item.product && item.product.name || '').replace(/\s+/g, ' ').trim();
        var label = String(boxes[index].getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
        return !!name && label.indexOf(name) !== -1;
      });
    }

    function waitForExactReorderSelection(targetCodes, round) {
      round = round || 0;
      return cartPayload().then(function(payload) {
        var items = cartPayloadItems(payload);
        var exact = items.length > 0 && items.every(function(item) {
          return cartItemSelected(item) === targetCodes.has(String(item.item_code));
        });
        if (exact) return payload;
        if (round >= 20) throw new Error('선택 상태를 확인하지 못했습니다.');
        return new Promise(function(resolve) { window.setTimeout(resolve, 250); })
          .then(function() { return waitForExactReorderSelection(targetCodes, round + 1); });
      });
    }

    function tryReorderCheckout() {
      if (reorderCheckoutStarted || reorderCheckoutDone || !/[?&]yd_reorder_checkout=1/.test(window.location.search)) return;
      reorderCheckoutStarted = true;

      var marker = null;
      try { marker = JSON.parse(window.sessionStorage.getItem(REORDER_CHECKOUT_KEY) || 'null'); }
      catch (err) {}
      if (!marker || !Array.isArray(marker.itemCodes) || !marker.itemCodes.length ||
          !marker.createdAt || Date.now() - Number(marker.createdAt) > 10 * 60 * 1000) {
        reorderCheckoutDone = true;
        clearReorderCheckoutMarker();
        clearReorderCheckoutQuery();
        showReorderCartError('재주문 항목을 확인하지 못했습니다. 결제로 이동하지 않았으니 장바구니를 확인해 주세요.');
        return;
      }

      var targetCodes = new Set(marker.itemCodes.map(String));
      cartPayload().then(function(payload) {
        var items = cartPayloadItems(payload);
        var boxes = cartItemCheckboxes();
        var allTargetsExist = Array.from(targetCodes).every(function(code) {
          return items.some(function(item) { return String(item.item_code) === code; });
        });
        if (!allTargetsExist || !verifyCartCheckboxMap(items, boxes)) {
          throw new Error('새로 담긴 상품과 장바구니 화면을 정확히 연결하지 못했습니다.');
        }

        items.forEach(function(item, index) {
          var shouldSelect = targetCodes.has(String(item.item_code));
          if (boxes[index].checked !== shouldSelect) boxes[index].click();
        });
        return waitForExactReorderSelection(targetCodes, 0);
      }).then(function() {
        var orderButton = qsa('button').find(function(button) {
          return /^주문하기/.test((button.textContent || '').trim());
        });
        if (!orderButton) throw new Error('주문하기 버튼을 찾지 못했습니다.');
        reorderCheckoutDone = true;
        clearReorderCheckoutMarker();
        clearReorderCheckoutQuery();
        orderButton.click();
      }).catch(function() {
        reorderCheckoutDone = true;
        clearReorderCheckoutMarker();
        clearReorderCheckoutQuery();
        showReorderCartError('새로 담긴 상품만 안전하게 선택하지 못해 결제로 이동하지 않았습니다. 장바구니에서 직접 확인해 주세요.');
      });
    }

    /* 바로 결제하기 직행: ?yd_autopay=1로 도착하면 주문하기를 1회 자동 클릭 (게스트는 로그인→결제 복귀) */
    var autoPayDone = false;
    function tryAutoPay() {
      if (autoPayDone || !/[?&]yd_autopay=1/.test(window.location.search)) return;
      var btn = null;
      qsa('button').forEach(function(b) {
        if (!btn && /^주문하기/.test((b.textContent || '').trim())) btn = b;
      });
      if (!btn) return;
      autoPayDone = true;
      try { window.history.replaceState(null, '', window.location.pathname); } catch (err) {}
      btn.click();
    }

    function run() {
      hideItemDetailRows();
      refreshGroupGate();
      applyOrderButton();
      applyGroupGate();
      polishCartControls();
      tryReorderCheckout();
      tryAutoPay();
    }

    run();
    window.setInterval(run, 1000);
    ensureObserver('cartUx', run);
  }

  /* ═══ 결제 완료 페이지 ═══ */
  function bindPaymentCompletePatches() {
    if (!isPaymentCompletePage()) {
      return;
    }

    function patch() {
      const scope = qs('.order-complete, .payment_complete, .shop_payment_complete, .doz_sys') || document;
      const allEls = qsa('li *, tr *, td, th, div, span, a', scope);
      const labelEl = allEls.find(function(el) {
        return ((el.textContent || '').trim().replace(/\s+/g, '') === '배송방법');
      });

      /* 연휴 일시 숨김 중에는 '배송방법: 직접 배송'(네이티브)을 그대로 둔다 */
      if (labelEl && !isShipSchedulePaused()) {
        labelEl.textContent = '배송일정';

        const valueEl =
          labelEl.nextElementSibling ||
          (labelEl.parentElement && labelEl.parentElement.nextElementSibling) ||
          null;

        if (valueEl && /직접\s*배송/.test(valueEl.textContent || '') && !valueEl.dataset.ydPatched) {
          valueEl.dataset.ydPatched = '1';
          valueEl.textContent = formatDate(getNextShipDate(new Date())) + ' 발송 예정';
          valueEl.style.fontWeight = '700';
          valueEl.style.color = '#2a341e';
        }
      }

      const anchors = qsa('a', scope).filter(function(a) {
        return a.offsetParent !== null;
      });

      const orderBtn = anchors.find(function(a) {
        return /주문서로|주문내역|주문상세/.test((a.textContent || '').trim());
      });
      const myBtn = anchors.find(function(a) {
        return /마이페이지|마이 페이지/.test((a.textContent || '').trim());
      });

      if (orderBtn && myBtn && !orderBtn.dataset.ydPatched) {
        orderBtn.dataset.ydPatched = '1';

        const wrap = orderBtn.parentElement;
        if (wrap) {
          Object.assign(wrap.style, {
            display: 'flex',
            width: '100%',
            justifyContent: 'center',
            alignItems: 'stretch'
          });

          [orderBtn, myBtn].forEach(function(btn) {
            Object.assign(btn.style, {
              flex: '0 0 50%',
              width: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0',
              height: '46px',
              fontSize: '15px',
              lineHeight: '1.4',
              textAlign: 'center',
              whiteSpace: 'nowrap'
            });
          });

          orderBtn.style.borderRight = '1px solid #ffffff80';
          myBtn.style.fontWeight = '700';
        }
      }
    }

    patch();
    ensureObserver('paymentCompletePatch', patch);
  }

  /* ═══ 주문 완료 화면: 카카오 채널 추가 안내창 (2026-11-16 대표 지시 — 컬리 주문 완료 안내창처럼, 디자인은 C안 '배송 길 안내' — 같은 날 B안에서 교체) ═══
     · /shop_payment_complete 에서만, 화면이 뜨고 1.5초 뒤 1회. 같은 주문 화면을 새로고침하면 다시 띄우지 않는다.
     · [카카오 채널 추가하고 받기] = 채널 추가 화면(CONFIG.KAKAO_CHAT_URL) 새 창 → 90일 쉼(사이트에서는 채널 친구 여부를 알 수 없다).
     · '7일간 보지 않기'(기본 체크)를 둔 채 닫으면 7일 쉼. 체크를 풀고 닫으면 다음 주문 때 다시 뜬다.
     · 기록: yd_pop_view / yd_pop_click / yd_pop_close (popup_id: order_kakao)
     · 확인용: ?yd_okakao=1 (아무 화면에서나 강제 표시·기록 없음·쉼 무시) / ?yd_okakao=0 (끄기) */
  function bindOrderKakaoPopup() {
    if (IS_IFRAME) return;
    let flag = null;
    try { flag = new URLSearchParams(location.search).get('yd_okakao'); } catch (err) {}
    const preview = flag === '1';
    if (flag === '0') { ydMark('orderKakaoPopup', true, '끄기 스위치(?yd_okakao=0)'); return; }
    if (!preview && !isPaymentCompletePage()) return;

    const UNTIL_KEY = 'yd_okakao_until';
    const SEEN_KEY = 'yd_okakao_seen';
    const orderKey = location.pathname + location.search;
    if (!preview) {
      try {
        if (Number(window.localStorage.getItem(UNTIL_KEY) || 0) > Date.now()) { ydMark('orderKakaoPopup', true, '쉬는 기간 — 표시 안 함'); return; }
        if (window.sessionStorage.getItem(SEEN_KEY) === orderKey) { ydMark('orderKakaoPopup', true, '이 주문 화면에서 이미 표시함'); return; }
      } catch (err) {}
    }

    /* 초록 띠 안내 한 줄.
       2026-11-16 아임웹 관리자(홍보·마케팅 > 메시지 > 문자·알림톡 설정) 확인: 고객 '발송 안내'·'배송준비' 자동 알림이 꺼져 있다(결제 완료 안내만 켜짐).
       → 시안 문구 '다음 소식부터는 카카오톡으로 알려드릴게요'는 지금은 사실이 아니라 쓰지 않는다. '발송 안내'를 켜면 SAY_TEXT·설명 문구를 시안대로 되돌려도 된다. */
    const SAY_TEXT = '채널을 추가하면 카카오톡으로 소식을 받아볼 수 있어요';
    const CHECK_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2 8.8-9.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const TALK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3.6c-5.2 0-9.4 3.3-9.4 7.4 0 2.6 1.7 4.9 4.3 6.2l-.9 3.4c-.1.4.3.7.7.5l4.1-2.7c.4 0 .8.1 1.2.1 5.2 0 9.4-3.3 9.4-7.4S17.2 3.6 12 3.6z"/></svg>';
    const X_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

    function setRest(days) {
      if (preview) return;
      try { window.localStorage.setItem(UNTIL_KEY, String(Date.now() + days * 864e5)); } catch (err) {}
    }

    function show() {
      if (qs('.yd-ok-wrap')) return;
      const dim = document.createElement('div');
      dim.className = 'yd-ok-dim';
      const wrap = document.createElement('div');
      wrap.className = 'yd-ok-wrap';
      const card = document.createElement('div');
      card.className = 'yd-ok-card';
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-label', '카카오 채널 추가 안내');
      card.innerHTML =
        '<button type="button" class="yd-ok-x" aria-label="닫기">' + X_SVG + '</button>' +
        '<div class="yd-ok-band">' +
          '<div class="yd-ok-lb">내 주문 배송 안내</div>' +
          '<div class="yd-ok-steps">' +
            '<div class="yd-ok-st yd-ok-st-on"><i>' + CHECK_SVG.replace(/"13"/g, '"15"') + '</i><span>주문 완료</span></div>' +
            '<div class="yd-ok-st"><i></i><span>출고</span></div>' +
            '<div class="yd-ok-st"><i></i><span>배송 중</span></div>' +
            '<div class="yd-ok-st"><i></i><span>도착</span></div>' +
          '</div>' +
          '<div class="yd-ok-say">' + TALK_SVG.replace(/"16"/g, '"17"') + '<span>' + SAY_TEXT + '</span></div>' +
        '</div>' +
        '<div class="yd-ok-body">' +
          '<div class="yd-ok-ttl">배송 진행 상황과 혜택 소식,<br>카카오톡으로 받으시겠어요?</div>' +
          '<div class="yd-ok-desc">윤식단 채널을 추가하면 할인·신제품 소식을 카톡으로 받고, 배송 문의도 1:1 채팅으로 바로 할 수 있어요.</div>' +
          '<a class="yd-ok-cta" href="' + CONFIG.KAKAO_CHAT_URL.replace(/^http:/, 'https:') + '" target="_blank" rel="noopener">' + TALK_SVG.replace(/"16"/g, '"22"') + '카카오 채널 추가하고 받기</a>' +
          '<button type="button" class="yd-ok-later">나중에</button>' +
          '<button type="button" class="yd-ok-chk yd-ok-checked" role="checkbox" aria-checked="true"><i>' + CHECK_SVG + '</i>7일간 보지 않기</button>' +
        '</div>';
      wrap.appendChild(card);
      document.body.appendChild(dim);
      document.body.appendChild(wrap);
      requestAnimationFrame(function() {
        dim.classList.add('yd-ok-on');
        card.classList.add('yd-ok-on');
      });
      if (!preview) {
        try { window.sessionStorage.setItem(SEEN_KEY, orderKey); } catch (err) {}
        popTrack('yd_pop_view', 'order_kakao');
      }
      ydMark('orderKakaoPopup', true, preview ? '확인용 강제 표시' : '표시함');

      const chk = qs('.yd-ok-chk', card);
      chk.addEventListener('click', function() {
        const on = !chk.classList.contains('yd-ok-checked');
        chk.classList.toggle('yd-ok-checked', on);
        chk.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      let closed = false;
      function close(reason) {
        if (closed) return;
        closed = true;
        const skip7 = chk.classList.contains('yd-ok-checked');
        if (reason === 'cta') {
          setRest(90);
          if (!preview) popTrack('yd_pop_click', 'order_kakao');
        } else {
          if (skip7) setRest(7);
          if (!preview) popTrack('yd_pop_close', 'order_kakao', { close_reason: reason, skip_7days: skip7 ? 1 : 0 });
        }
        dim.classList.remove('yd-ok-on');
        card.classList.remove('yd-ok-on');
        window.setTimeout(function() {
          try { dim.remove(); wrap.remove(); } catch (err) {}
        }, 320);
      }
      qs('.yd-ok-x', card).addEventListener('click', function() { close('x'); });
      qs('.yd-ok-later', card).addEventListener('click', function() { close('later'); });
      dim.addEventListener('click', function() { close('dim'); });
      /* 링크 이동(새 창)은 막지 않는다 — 기록과 닫기만 한다 */
      qs('.yd-ok-cta', card).addEventListener('click', function() { close('cta'); });
    }

    /* 다른 안내창이 떠 있으면 겹치지 않게 기다린다(3초 간격, 최대 5번) */
    let tries = 0;
    (function tryShow() {
      if (qs('.yd-pop-wrap') || qs('.yd-cp-dim')) {
        if (++tries <= 5) window.setTimeout(tryShow, 3000);
        else ydMark('orderKakaoPopup', true, '다른 안내창과 겹쳐 표시 안 함');
        return;
      }
      show();
    })();
  }

  /* ═══ 멤버십 UI 기반 (기본 비활성) ═══
     경계 계약:
     - footer는 동일 출처 GET 응답을 표시만 하며 회원 자격·가격·상품 접근을 판정하지 않는다.
     - 서버는 HttpOnly 세션으로 사용자를 식별하고 구독/추천 장부를 합쳐 이 스키마를 반환한다.
     - 직접 URL·회원가·결제·해지·추천 보상은 아임웹 권한 또는 별도 서버가 반드시 재검증한다.
     - localStorage, 쿼리, DOM 클래스, 클라이언트가 보낸 회원 ID는 권한 근거로 쓰지 않는다.
     응답 스키마: yundiet-membership-ui/v1
     { schema, serverVerified, viewer:{authenticated}, membership, referral, actions } */
  function removeMembershipRoot() {
    const root = qs('#yd-membership-root');
    if (root) {
      root.remove();
    }
  }

  function membershipSafeSameOriginPath(value) {
    if (typeof value !== 'string' || !value.trim()) {
      return null;
    }
    try {
      const url = new URL(value, window.location.origin);
      if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol)) {
        return null;
      }
      return url.pathname + url.search + url.hash;
    } catch (err) {
      return null;
    }
  }

  function membershipDateLabel(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return null;
    }
    const parts = value.split('-').map(Number);
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    if (
      date.getUTCFullYear() !== parts[0] ||
      date.getUTCMonth() !== parts[1] - 1 ||
      date.getUTCDate() !== parts[2]
    ) {
      return null;
    }
    return parts[0] + '년 ' + parts[1] + '월 ' + parts[2] + '일';
  }

  function membershipBoundedInteger(value) {
    return Number.isInteger(value) && value >= 0 && value <= 3660 ? value : null;
  }

  function membershipViewFromPayload(payload) {
    if (
      !payload ||
      payload.schema !== CONFIG.MEMBERSHIP_SCHEMA ||
      payload.serverVerified !== true ||
      !payload.viewer ||
      typeof payload.viewer.authenticated !== 'boolean'
    ) {
      return null;
    }

    if (!payload.viewer.authenticated) {
      return { authenticated: false };
    }

    const membership = payload.membership;
    const states = ['active', 'trial', 'benefit', 'cancel_scheduled', 'inactive'];
    const billingModes = ['subscription', 'none'];
    if (
      !membership ||
      states.indexOf(membership.state) === -1 ||
      billingModes.indexOf(membership.billingMode) === -1
    ) {
      return null;
    }

    const nextBillingLabel = membershipDateLabel(membership.nextBillingDate);
    if (membership.billingMode === 'subscription' && !nextBillingLabel) {
      return null;
    }

    const benefitDays = membershipBoundedInteger(membership.benefitDaysRemaining);
    if (benefitDays === null) {
      return null;
    }

    const stateLabels = {
      active: '이용 중',
      trial: '무료 이용 중',
      benefit: '추천 혜택 이용 중',
      cancel_scheduled: '해지 예정',
      inactive: '미이용'
    };
    const view = {
      authenticated: true,
      state: membership.state,
      stateLabel: stateLabels[membership.state],
      billingLabel: membership.billingMode === 'subscription' ? nextBillingLabel : '자동결제 없음',
      benefitLabel: benefitDays > 0 ? benefitDays + '일 남음' : '없음',
      referralLabel: null,
      manageUrl: null,
      referralUrl: null
    };

    const referral = payload.referral;
    if (referral) {
      const referralStates = ['ready', 'pending', 'rewarded', 'unavailable'];
      const pendingCount = membershipBoundedInteger(referral.pendingCount);
      const earnedDays = membershipBoundedInteger(referral.earnedDays);
      if (
        referralStates.indexOf(referral.state) === -1 ||
        pendingCount === null ||
        earnedDays === null
      ) {
        return null;
      }
      const referralLabels = {
        ready: '추천 가능',
        pending: pendingCount + '명 확인 중',
        rewarded: earnedDays + '일 지급 완료',
        unavailable: '준비 중'
      };
      view.referralLabel = referralLabels[referral.state];
      view.referralUrl = membershipSafeSameOriginPath(referral.shareUrl);
    }

    if (payload.actions) {
      view.manageUrl = membershipSafeSameOriginPath(payload.actions.manageUrl);
    }
    return view;
  }

  function membershipFact(label, value) {
    const wrap = document.createElement('div');
    wrap.className = 'yd-membership-fact';
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    wrap.appendChild(term);
    wrap.appendChild(detail);
    return wrap;
  }

  function membershipLink(label, href) {
    const link = document.createElement('a');
    link.className = 'yd-membership-link';
    link.href = href;
    link.textContent = label;
    return link;
  }

  function renderMembershipUi(view) {
    const footer = qs('#doz_footer_wrap');
    if (!footer || !footer.parentNode) {
      return false;
    }

    let root = qs('#yd-membership-root');
    if (!root) {
      root = document.createElement('section');
      root.id = 'yd-membership-root';
      root.setAttribute('aria-labelledby', 'yd-membership-title');
      footer.parentNode.insertBefore(root, footer);
    }
    root.dataset.membershipState = view.state;
    root.textContent = '';

    const card = document.createElement('div');
    card.className = 'yd-membership-card';
    const head = document.createElement('div');
    head.className = 'yd-membership-head';
    const title = document.createElement('h2');
    title.id = 'yd-membership-title';
    title.className = 'yd-membership-title';
    title.textContent = '윤식단 멤버십';
    const badge = document.createElement('span');
    badge.className = 'yd-membership-badge';
    badge.textContent = view.stateLabel;
    head.appendChild(title);
    head.appendChild(badge);

    const facts = document.createElement('dl');
    facts.className = 'yd-membership-facts';
    facts.appendChild(membershipFact('멤버십 상태', view.stateLabel));
    facts.appendChild(membershipFact('다음 결제', view.billingLabel));
    facts.appendChild(membershipFact('무료 이용', view.benefitLabel));
    if (view.referralLabel) {
      facts.appendChild(membershipFact('친구추천', view.referralLabel));
    }

    card.appendChild(head);
    card.appendChild(facts);
    if (view.manageUrl || view.referralUrl) {
      const actions = document.createElement('div');
      actions.className = 'yd-membership-actions';
      if (view.manageUrl) {
        actions.appendChild(membershipLink('멤버십 관리·해지', view.manageUrl));
      }
      if (view.referralUrl) {
        actions.appendChild(membershipLink('친구추천 링크', view.referralUrl));
      }
      card.appendChild(actions);
    }
    root.appendChild(card);
    return true;
  }

  function bindMembershipFoundation() {
    if (!CONFIG.MEMBERSHIP_UI_ENABLED) {
      removeMembershipRoot();
      ydMark('membershipFoundation', true, '비공개 기반 — 서버 연결 전');
      return;
    }
    if (IS_IFRAME) {
      removeMembershipRoot();
      ydMark('membershipFoundation', true, 'iframe에서는 표시하지 않음');
      return;
    }

    const endpoint = membershipSafeSameOriginPath(CONFIG.MEMBERSHIP_STATE_ENDPOINT);
    if (!endpoint) {
      removeMembershipRoot();
      ydMark('membershipFoundation', false, '동일 출처 상태 API 없음 — 표시 차단');
      return;
    }

    const requestOptions = {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    };
    let timer = 0;
    if (typeof AbortController === 'function') {
      const controller = new AbortController();
      requestOptions.signal = controller.signal;
      timer = window.setTimeout(function() {
        controller.abort();
      }, CONFIG.MEMBERSHIP_REQUEST_TIMEOUT);
    }

    fetch(endpoint, requestOptions)
      .then(function(response) {
        if (!response.ok) {
          throw new Error('membership state ' + response.status);
        }
        return response.json();
      })
      .then(function(payload) {
        if (timer) {
          window.clearTimeout(timer);
        }
        const view = membershipViewFromPayload(payload);
        if (!view) {
          throw new Error('membership schema mismatch');
        }
        if (!view.authenticated) {
          removeMembershipRoot();
          ydMark('membershipFoundation', true, '비로그인 — 표시하지 않음');
          return;
        }
        const rendered = renderMembershipUi(view);
        ydMark(
          'membershipFoundation',
          rendered,
          rendered ? '서버 검증 상태 표시' : '안전한 마운트 지점 없음'
        );
      })
      .catch(function() {
        if (timer) {
          window.clearTimeout(timer);
        }
        removeMembershipRoot();
        ydMark('membershipFoundation', false, '서버 상태 확인 실패 — 표시 차단');
      });
  }

  /* ═══ 마이페이지 이전 주문 그대로 담기 / 재주문 ═══ */
  function bindMyPageReorder() {
    if (!pageIs('/shop_mypage') || IS_IFRAME) {
      return;
    }

    const CHECKOUT_STORAGE_KEY = 'yd_reorder_checkout_v1';
    let busy = false;

    function normalized(value) {
      return String(value || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function normalizedOptionLabel(value) {
      return normalized(String(value || '')
        .replace(/[\u25A0-\u27BF\uFE0F\u2B50]/g, ' ')
        .replace(/[:：]+$/g, ' '));
    }

    function asArray(value) {
      if (Array.isArray(value)) return value.map(String);
      if (value === undefined || value === null || value === '') return [];
      return String(value).split(',').map(function(v) { return v.trim(); }).filter(Boolean);
    }

    function boolSelected(value) {
      return value === true || value === 1 || value === '1' || value === 'Y' || value === 'true';
    }

    function productIdxFromLink(link) {
      if (!link) return '';
      try {
        return new URL(link.href, window.location.origin).searchParams.get('idx') || '';
      } catch (err) {
        const match = String(link.getAttribute('href') || '').match(/[?&]idx=(\d+)/);
        return match ? match[1] : '';
      }
    }

    function optionPairsFromRow(row) {
      const wrap = qsa('div', row).find(function(el) {
        return String(el.className || '').indexOf('tw-gap-[4px]') !== -1;
      });
      if (!wrap) return [];

      return Array.from(wrap.children).map(function(block) {
        const labelEl = qs('.tw-inline', block);
        if (!labelEl) return null;
        const clone = block.cloneNode(true);
        const clonedLabel = qs('.tw-inline', clone);
        if (clonedLabel) clonedLabel.remove();
        const label = normalizedOptionLabel(labelEl.textContent);
        const value = normalized(clone.textContent);
        return label && value ? { label: label, value: value } : null;
      }).filter(Boolean);
    }

    function quantityFromRow(row) {
      const quantityText = qsa('span', row).map(function(el) {
        return normalized(el.textContent);
      }).find(function(text) {
        return /^\d+\s*개$/.test(text);
      });
      const match = quantityText && quantityText.match(/^(\d+)/);
      return match ? Number(match[1]) : 0;
    }

    function extractOrder(table) {
      const contentRows = qsa('tbody tr.content', table);
      const groups = {};
      const errors = [];

      contentRows.forEach(function(row) {
        const productLink = qs('a[href*="shop_view"]', row);
        const prodIdx = productIdxFromLink(productLink);
        const quantity = quantityFromRow(row);
        if (!prodIdx || !quantity) {
          errors.push('이전 주문의 상품 또는 수량 정보를 읽을 수 없습니다.');
          return;
        }
        if (!groups[prodIdx]) {
          groups[prodIdx] = {
            prodIdx: prodIdx,
            name: normalized(productLink.textContent),
            rows: []
          };
        }
        groups[prodIdx].rows.push({
          quantity: quantity,
          pairs: optionPairsFromRow(row)
        });
      });

      if (!contentRows.length) errors.push('이전 주문 상품을 찾을 수 없습니다.');
      return { groups: Object.keys(groups).map(function(key) { return groups[key]; }), errors: errors };
    }

    function isEligibleOrder(table) {
      return qsa('tbody tr.content', table).some(function(row) {
        return !!productIdxFromLink(qs('a[href*="shop_view"]', row)) && quantityFromRow(row) > 0;
      });
    }

    function fetchProduct(prodIdx) {
      return fetch('/ajax/oms/OMS_get_product.cm?prod_idx=' + encodeURIComponent(prodIdx), {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      }).then(function(response) {
        if (!response.ok) throw new Error('product_http_' + response.status);
        return response.json();
      }).then(function(payload) {
        if (!payload || !payload.data) throw new Error('product_schema');
        return payload.data;
      });
    }

    function optionDefinitions(product) {
      return Array.isArray(product.options) ? product.options : [];
    }

    function findCurrentOption(product, pair) {
      const definition = optionDefinitions(product).find(function(option) {
        return normalizedOptionLabel(option.name) === normalizedOptionLabel(pair.label);
      });
      if (!definition || String(definition.type || '').toLowerCase() === 'input') return null;

      const values = Object.entries(definition.value_list || {});
      const value = values.find(function(entry) {
        return normalized(entry[1]) === normalized(pair.value);
      });
      if (!value) return null;

      return {
        value_type: 'SELECT',
        option_code: String(definition.code),
        value_code: String(value[0]),
        value_name: String(value[1]),
        require: definition.is_require === true || definition.is_require === 'Y' || definition.is_require === 1
      };
    }

    function findOptionDetail(product, selections, require) {
      const codes = selections.map(function(item) { return item.option_code; });
      const values = selections.map(function(item) { return item.value_code; });
      return (Array.isArray(product.options_detail) ? product.options_detail : []).find(function(detail) {
        const detailCodes = asArray(detail.option_code_list);
        const detailValues = asArray(detail.value_code_list);
        const detailRequire = detail.is_require === true || detail.is_require === 'Y' || detail.is_require === 1;
        return detailRequire === require &&
          detailCodes.length === codes.length &&
          detailCodes.every(function(code, index) {
            return code === codes[index] && detailValues[index] === values[index];
          });
      }) || null;
    }

    function productIsOrderable(product) {
      const soldoutStatus = String(product && product.prod_soldout_status || '').toLowerCase();
      return product && product.deleted !== true &&
        String(product.prod_status || '').toLowerCase() === 'sale' &&
        soldoutStatus !== 'soldout' && soldoutStatus !== 'true' && soldoutStatus !== 'y';
    }

    function buildProductPlan(group, product) {
      if (!productIsOrderable(product)) {
        throw new Error('현재 판매하지 않는 상품이 포함되어 있습니다.');
      }

      const requiredDefinitions = optionDefinitions(product).filter(function(option) {
        return option.is_require === true || option.is_require === 'Y' || option.is_require === 1;
      });
      const rows = [];
      let orderCount = 0;

      group.rows.forEach(function(oldRow) {
        if (!oldRow.pairs.length) {
          if (requiredDefinitions.length) {
            throw new Error('현재 옵션과 이전 주문 옵션이 달라진 상품이 있습니다.');
          }
          orderCount += oldRow.quantity;
          return;
        }

        const selections = oldRow.pairs.map(function(pair) {
          return findCurrentOption(product, pair);
        });
        if (selections.some(function(selection) { return !selection; })) {
          throw new Error('현재 옵션과 이전 주문 옵션이 달라진 상품이 있습니다.');
        }

        const require = selections.some(function(selection) { return selection.require; });
        const detail = findOptionDetail(product, selections, require);
        const hasStockValue = detail && detail.stock !== undefined && detail.stock !== null && detail.stock !== '';
        const stock = hasStockValue ? Number(detail.stock) : NaN;
        const stockManaged = product.stock_use === true || product.stock_use === 'Y' || product.stock_use === 1;
        if (!detail || String(detail.status || '').toUpperCase() !== 'SALE' ||
            (stockManaged && hasStockValue && Number.isFinite(stock) && stock <= 0)) {
          throw new Error('현재 품절되었거나 선택할 수 없는 옵션이 포함되어 있습니다.');
        }

        rows.push({
          options: selections.map(function(selection) {
            return {
              value_type: selection.value_type,
              option_code: selection.option_code,
              value_code: selection.value_code,
              value_name: selection.value_name
            };
          }),
          require: require,
          count: oldRow.quantity,
          price: Number(detail.price) || 0
        });
      });

      return {
        prodIdx: String(group.prodIdx),
        options: rows,
        orderCount: orderCount || 1,
        shippingTemplateCode: String(product.shipping_template_code || '')
      };
    }

    function preflight(table) {
      const extracted = extractOrder(table);
      if (extracted.errors.length || !extracted.groups.length) {
        return Promise.resolve({ ok: false, reason: extracted.errors[0] || '이전 주문을 읽을 수 없습니다.' });
      }

      return Promise.all(extracted.groups.map(function(group) {
        return fetchProduct(group.prodIdx).then(function(product) {
          return buildProductPlan(group, product);
        });
      })).then(function(plans) {
        return { ok: true, plans: plans, rowCount: extracted.groups.reduce(function(sum, group) { return sum + group.rows.length; }, 0) };
      }).catch(function(error) {
        const safeReason = /현재|이전 주문/.test(error.message || '')
          ? error.message
          : '상품 정보를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.';
        return { ok: false, reason: safeReason };
      });
    }

    function cartItemsFromPayload(payload) {
      const cart = payload && payload.data && payload.data.cart;
      return cart && Array.isArray(cart.items) ? cart.items : [];
    }

    function fetchCart() {
      return fetch(CONFIG.CART_API, {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      }).then(function(response) {
        if (!response.ok) throw new Error('cart_http_' + response.status);
        return response.json();
      });
    }

    function canonicalRows(rows) {
      return rows.map(function(row) {
        const codes = asArray(row.option_code_list);
        const values = asArray(row.value_code_list);
        if (Array.isArray(row.options)) {
          codes.splice(0, codes.length);
          values.splice(0, values.length);
          row.options.forEach(function(option) {
            codes.push(String(option.option_code));
            values.push(String(option.value_code));
          });
        }
        return codes.map(function(code, index) { return code + '=' + values[index]; }).sort().join('&');
      }).sort().join('|');
    }

    function planIdentity(plan) {
      return plan.prodIdx + '::' + canonicalRows(plan.options);
    }

    function itemIdentity(item) {
      const product = item && item.product || {};
      return String(product.prod_idx || item.prod_idx || '') + '::' + canonicalRows(item.options || []);
    }

    function cartSignature(payload) {
      return cartItemsFromPayload(payload).map(function(item) {
        return [item.item_code, item.count, (item.options || []).map(function(option) { return option.count; }).join(','), itemIdentity(item)].join(':');
      }).sort().join('|');
    }

    function addPlanToCart(plan) {
      return new Promise(function(resolve, reject) {
        const cart = window.SITE_SHOP_CART;
        if (!cart || typeof cart.addCart !== 'function') {
          reject(new Error('장바구니 기능을 불러오지 못했습니다.'));
          return;
        }
        let finished = false;
        const timer = window.setTimeout(function() {
          if (!finished) reject(new Error('장바구니 확인 시간이 초과되었습니다.'));
        }, 15000);
        cart.addCart(Number(plan.prodIdx), plan.options, plan.orderCount, function(ok, message) {
          if (finished) return;
          finished = true;
          window.clearTimeout(timer);
          if (ok) resolve();
          else reject(new Error(message || '상품을 장바구니에 담지 못했습니다.'));
        }, {
          cart_type: 'normal',
          shipping_template_code: plan.shippingTemplateCode
        });
      });
    }

    function waitForCartChange(beforeSignature, round) {
      round = round || 0;
      return fetchCart().then(function(payload) {
        if (cartSignature(payload) !== beforeSignature) return payload;
        if (round >= 20) throw new Error('장바구니 반영을 확인하지 못했습니다.');
        return new Promise(function(resolve) {
          window.setTimeout(resolve, 250);
        }).then(function() { return waitForCartChange(beforeSignature, round + 1); });
      });
    }

    function setBusy(actions, value, mode) {
      busy = value;
      qsa('button', actions).forEach(function(button) { button.disabled = value; });
      const primary = qs('.yd-reorder-primary', actions);
      if (primary) primary.textContent = value ? '담는 중…' : '재주문하기';
    }

    function setNotice(actions, kind, text, withCartLink) {
      const notice = qs('.yd-reorder-notice', actions);
      if (!notice) return;
      notice.className = 'yd-reorder-notice' + (kind ? ' is-' + kind : '');
      notice.textContent = text;
      if (withCartLink) {
        notice.appendChild(document.createTextNode(' '));
        const link = document.createElement('a');
        link.href = '/shop_cart';
        link.textContent = '장바구니 보기';
        notice.appendChild(link);
      }
    }

    function writeCheckoutMarker(itemCodes) {
      try {
        window.sessionStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify({
          itemCodes: itemCodes,
          createdAt: Date.now()
        }));
        return true;
      } catch (err) {
        return false;
      }
    }

    function runReorder(actions, mode) {
      if (busy) return;
      const table = actions.__ydOrderTable;
      setBusy(actions, true, mode);
      setNotice(actions, '', '현재 판매 상태와 옵션을 확인하고 있습니다.', false);

      let beforePayload = null;
      let addedPlanCount = 0;
      preflight(table).then(function(result) {
        if (!result.ok) throw new Error(result.reason);
        return fetchCart().then(function(payload) {
          beforePayload = payload;
          if (mode === 'checkout') {
            const currentIdentities = cartItemsFromPayload(payload).map(itemIdentity);
            const duplicate = result.plans.some(function(plan) {
              return currentIdentities.indexOf(planIdentity(plan)) !== -1;
            });
            if (duplicate) {
              throw new Error('동일한 상품이 이미 장바구니에 있어 정확한 결제 구성을 만들 수 없습니다. 기존 장바구니를 먼저 확인해 주세요.');
            }
          }
          return result.plans.reduce(function(chain, plan) {
            return chain.then(function() {
              return addPlanToCart(plan).then(function() { addedPlanCount += 1; });
            });
          }, Promise.resolve()).then(function() {
            return { result: result, before: payload };
          });
        });
      }).then(function(context) {
        return waitForCartChange(cartSignature(context.before)).then(function(afterPayload) {
          return { result: context.result, before: context.before, after: afterPayload };
        });
      }).then(function(context) {
        if (mode === 'cart') {
          window.location.href = '/shop_cart';
          return;
        }

        const oldCodes = new Set(cartItemsFromPayload(context.before).map(function(item) { return String(item.item_code); }));
        const newItems = cartItemsFromPayload(context.after).filter(function(item) {
          return !oldCodes.has(String(item.item_code));
        });
        const newIdentities = newItems.map(itemIdentity);
        const expected = context.result.plans.map(planIdentity);
        const exact = expected.length === newItems.length && expected.every(function(identity) {
          return newIdentities.indexOf(identity) !== -1;
        });
        if (!exact) {
          throw new Error('새로 담긴 상품만 정확히 구분하지 못했습니다. 결제로 이동하지 않았으니 장바구니에서 확인해 주세요.');
        }
        const itemCodes = newItems.map(function(item) { return String(item.item_code); });
        if (!writeCheckoutMarker(itemCodes)) {
          throw new Error('안전한 결제 이동 정보를 저장하지 못했습니다. 장바구니에서 확인해 주세요.');
        }
        window.location.href = '/shop_cart?yd_reorder_checkout=1';
      }).catch(function(error) {
        const message = addedPlanCount > 0
          ? '일부 상품만 장바구니에 담겼습니다. 결제로 이동하지 않았으니 장바구니에서 구성을 확인해 주세요.'
          : (error.message || '재주문 준비 중 오류가 발생했습니다.');
        setNotice(actions, 'error', message, !!beforePayload);
      }).finally(function() {
        setBusy(actions, false, mode);
      });
    }

    function createActions(table) {
      const actions = document.createElement('div');
      actions.className = 'yd-reorder-actions';
      actions.__ydOrderTable = table;

      const primary = document.createElement('button');
      primary.type = 'button';
      primary.className = 'yd-reorder-primary';
      primary.textContent = '재주문하기';
      primary.addEventListener('click', function() { runReorder(actions, 'cart'); });

      const notice = document.createElement('p');
      notice.className = 'yd-reorder-notice';
      notice.setAttribute('role', 'status');
      notice.setAttribute('aria-live', 'polite');

      actions.appendChild(primary);
      actions.appendChild(notice);
      return actions;
    }

    function refresh() {
      const tables = qsa('#shop_mypage_orderlist table.shop-table');
      tables.forEach(function(table) {
        if (table.dataset.ydReorderChecked === '1') return;
        if (!isEligibleOrder(table)) return;
        table.dataset.ydReorderChecked = '1';
        const actions = createActions(table);
        if (table.parentNode) table.parentNode.insertBefore(actions, table.nextSibling);
      });
      const actionCount = qsa('.yd-reorder-actions').length;
      ydMark('myPageReorder', true, '대상 주문 ' + actionCount + '개');
    }

    window.YD_REORDER_CHECK = function() {
      return {
        eligibleOrders: qsa('#shop_mypage_orderlist table.shop-table').filter(isEligibleOrder).length,
        actionGroups: qsa('.yd-reorder-actions').length,
        busy: busy
      };
    };
    window.YD_REORDER_PREFLIGHT = function(table) {
      const target = table || qsa('#shop_mypage_orderlist table.shop-table').filter(isEligibleOrder)[0];
      if (!target) return Promise.resolve({ ok: false, reason: '검사할 완료 주문이 없습니다.' });
      return preflight(target).then(function(result) {
        return result.ok
          ? { ok: true, productCount: result.plans.length, rowCount: result.rowCount }
          : { ok: false, reason: result.reason };
      });
    };

    refresh();
    ensureObserver('myPageReorder', refresh);
  }

  /* ═══ 결제 페이지 ═══ */
  function findNearestSelectFromBlock(block) {
    if (!block) {
      return null;
    }

    return (
      qs('select', block) ||
      qs('select', block.parentElement || block) ||
      qs('select', block.closest('form') || block.closest('div') || block)
    );
  }

  function findDeliveryMemoSelect() {
    let select = qs('.css-8stab4');
    if (select) {
      return select;
    }

    const candidates = qsa('label, div, span').filter(function(el) {
      return ((el.textContent || '').replace(/\s+/g, '').indexOf('배송메모') !== -1);
    });

    for (let i = 0; i < candidates.length; i += 1) {
      const el = candidates[i];
      const block =
        el.closest('label') ||
        el.closest('.form-group') ||
        el.closest('.input_block') ||
        el.parentElement;

      select = findNearestSelectFromBlock(block);
      if (select) {
        return select;
      }
    }

    return null;
  }

  function bindCheckoutPatches() {
    if (!isCheckoutPage()) {
      return;
    }

    function addDeliveryMemoOption() {
      const select = findDeliveryMemoSelect();
      if (!select) {
        return;
      }

      if (!qs('option[value="주말/공휴일 수령 불가합니다."]', select)) {
        const option = document.createElement('option');
        option.value = '주말/공휴일 수령 불가합니다.';
        option.textContent = '주말/공휴일 수령 불가';

        const firstOption = qs('option[value="배송메모를 선택해 주세요."]', select);
        if (firstOption && firstOption.nextElementSibling) {
          select.insertBefore(option, firstOption.nextElementSibling);
        } else if (select.children[1]) {
          select.insertBefore(option, select.children[1]);
        } else {
          select.appendChild(option);
        }
      }

      if (!qs('#yd-delivery-memo-notice')) {
        const parent = select.closest('label') || select.parentElement;
        if (parent && parent.parentNode) {
          const notice = document.createElement('div');
          notice.id = 'yd-delivery-memo-notice';
          notice.className = 'yd-notice-box';
          notice.innerHTML = '<strong>주말 또는 공휴일 수령이 불가하면 꼭 배송메모를 선택해주세요.</strong>';
          parent.parentNode.insertBefore(notice, parent.nextSibling);
        }
      }
    }

    function patchPaymentText() {
      qsa('span.css-149340u, span.css-epvm6').forEach(function(span) {
        const text = (span.textContent || '').trim();
        if (text === '신용카드' || text === '카드 / 간편결제') {
          span.textContent = '간편결제 / 신용카드';
          span.style.fontSize = '15px';
          span.style.fontWeight = '700';
        }
      });
    }

    function run() {
      addDeliveryMemoOption();
      patchPaymentText();
    }

    run();
    ensureObserver('checkoutPatches', run);
  }

  /* ═══ 회원정보 팝업 높이 ═══ */
  function bindProfileModalHeight() {
    const TARGET = 'article.modal_article.login.p_lr_space.pb24';

    function setVhVar() {
      document.documentElement.style.setProperty('--vh', (window.innerHeight * 0.01) + 'px');
    }

    function forceSize(el) {
      const h = 'calc(var(--vh, 1vh) * 98)';
      el.style.setProperty('height', h, 'important');
      el.style.setProperty('max-height', h, 'important');
      el.style.setProperty('min-height', h, 'important');
      el.style.setProperty('overflow-y', 'auto', 'important');
      el.style.setProperty('-webkit-overflow-scrolling', 'touch', 'important');
      el.style.setProperty('box-sizing', 'border-box', 'important');
      el.style.setProperty('padding-bottom', 'calc(24px + env(safe-area-inset-bottom))', 'important');
    }

    function applyAll() {
      qsa(TARGET).forEach(forceSize);
    }

    setVhVar();
    applyAll();
    window.addEventListener('resize', function() {
      setVhVar();
      applyAll();
    }, { passive: true });
    ensureObserver('profileModalHeight', applyAll);
  }

  /* ═══ 구매평 작성 팝업 높이 ═══ */
  function bindReviewModalHeight() {
    const TARGET_SEL = 'div.modal-body._add_review_wrap, .modal-body._add_review_wrap, ._add_review_wrap';

    function setVhVar() {
      document.documentElement.style.setProperty('--vh', (window.innerHeight * 0.01) + 'px');
    }

    function applyStyles(body) {
      const h = 'calc(var(--vh, 1vh) * 98)';
      /* 모달 껍데기(.modal)에는 스타일을 주지 않는다. display를 인라인 !important로 고정하면
         아임웹이 팝업을 닫아도 화면에 남아 페이지 조작을 막는다(2026-07-26 고객 문의로 확인). */
      const shell =
        body.closest('.modal-content') ||
        body.closest('.modal-dialog') ||
        body.closest('.modal_wrap') ||
        body.closest('.modal_container') ||
        body.closest('.modal_article');

      if (shell) {
        shell.style.setProperty('height', h, 'important');
        shell.style.setProperty('max-height', h, 'important');
        shell.style.setProperty('min-height', h, 'important');
        shell.style.setProperty('box-sizing', 'border-box', 'important');
        shell.style.setProperty('display', 'flex', 'important');
        shell.style.setProperty('flex-direction', 'column', 'important');
        shell.style.setProperty('overflow', 'hidden', 'important');
      }

      body.style.setProperty('flex', '1 1 auto', 'important');
      body.style.setProperty('min-height', '0', 'important');
      body.style.setProperty('overflow-y', 'auto', 'important');
      body.style.setProperty('-webkit-overflow-scrolling', 'touch', 'important');
      body.style.setProperty('box-sizing', 'border-box', 'important');
      body.style.setProperty('padding-bottom', 'calc(28px + env(safe-area-inset-bottom))', 'important');
    }

    function applyAll() {
      qsa(TARGET_SEL).forEach(applyStyles);
    }

    setVhVar();
    applyAll();
    window.addEventListener('resize', function() {
      setVhVar();
      applyAll();
    }, { passive: true });
    ensureObserver('reviewModalHeight', applyAll);
  }

  /* ═══ 브랜드 스토리 피드 (/Brand_story 전용) ═══
     기존 아임웹 빌더 콘텐츠(div[doz_type="section"])를 "윤식단 이야기" 피드로 대체한다.
     - 콘텐츠는 CDN JSON(brand-story-posts.json)에서 로드 — 글 추가 = JSON 수정 + release.sh
     - JSON 로드 실패 시 아무것도 하지 않음(기존 페이지 유지)
     - draft:true 글은 ?story_preview=1 쿼리에서만 노출
     - #글id 해시 직링크 + 뒤로가기 지원 */
  function bindBrandStoryFeed() {
    if (IS_IFRAME) {
      return;
    }
    var path = location.pathname.replace(/\/+$/, '').toLowerCase();
    if (path !== '/brand_story') {
      return;
    }

    var FEED_URL = 'https://2019yundiet-cloud.github.io/yundiet-web-assets/brand-story-posts.json?v=' +
      encodeURIComponent(ydStatus.version);
    var PREVIEW = /[?&]story_preview=1/.test(location.search);
    var PAGE_SIZE = 6;

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    fetch(FEED_URL)
      .then(function(r) {
        if (!r.ok) { throw new Error('HTTP ' + r.status); }
        return r.json();
      })
      .then(boot)
      .catch(function(err) {
        ydMark('brandStoryFeed', false, '콘텐츠 로드 실패 — 기존 페이지 유지 (' + (err && err.message) + ')');
      });

    function boot(data) {
      var posts = (data && data.posts || []).filter(function(p) {
        return p && p.id && p.title && (PREVIEW || !p.draft);
      });
      if (!posts.length) {
        ydMark('brandStoryFeed', false, '공개 글 0건 — 기존 페이지 유지');
        return;
      }
      var firstSec = qs('div[doz_type="section"]');
      if (!firstSec || !firstSec.parentNode) {
        ydMark('brandStoryFeed', false, '콘텐츠 섹션 미발견 — 기존 페이지 유지');
        return;
      }
      if (qs('#ys-story-root')) {
        return;
      }

      var cats = ['전체'].concat((data.categories || []).filter(function(c) {
        return c && c !== '전체' && posts.some(function(p) { return p.cat === c; });
      }));
      var postById = {};
      posts.forEach(function(p) { postById[p.id] = p; });

      var state = { cat: '전체', shown: PAGE_SIZE, fromList: false };
      var baseTitle = document.title;

      var root = document.createElement('div');
      root.id = 'ys-story-root';
      root.innerHTML =
        '<div class="ys-story-list">' +
          '<div class="ys-story-wrap">' +
            '<div class="ys-story-head">' +
              '<h1>윤식단 이야기</h1>' +
              '<p>매일 먹는 한 끼를 조금 더 낫게 만드는 일.<br>제품을 개발하고, 만들고, 배송하는 우리의 이야기를 기록합니다.</p>' +
            '</div>' +
            '<div class="ys-story-filters"></div>' +
            '<div class="ys-story-grid"></div>' +
            '<div class="ys-story-empty" style="display:none">이 카테고리의 글이 아직 없습니다.</div>' +
            '<button type="button" class="ys-story-more">더 보기</button>' +
          '</div>' +
        '</div>' +
        '<div class="ys-story-article" style="display:none">' +
          '<div class="ys-story-article-inner">' +
            '<button type="button" class="ys-story-back">← 목록으로</button>' +
            '<div class="ys-story-article-content"></div>' +
          '</div>' +
        '</div>';

      /* 헤더가 fixed/absolute면 본문이 밑으로 파고들지 않게 패딩 확보 */
      var headerWrap = qs('#doz_header_wrap');
      if (headerWrap) {
        var hPos = getComputedStyle(headerWrap).position;
        if (hPos === 'fixed' || hPos === 'absolute') {
          root.style.paddingTop = headerWrap.offsetHeight + 'px';
        }
      }

      firstSec.parentNode.insertBefore(root, firstSec);

      /* 모바일 하단 탭(홈/쇼핑/브랜드/커뮤니티/마이페이지)은 섹션 숨김에서 제외 —
         ys-story-mode 부여 전에 data-yd-keep-section 표식을 단다.
         ⚠ 페이지마다 섹션 id가 다르고(홈 s2024..., 이 페이지 s2025...),
         position:fixed는 아임웹 JS가 로드 후/스크롤 시 인라인으로 부여해 부팅 시점엔
         relative일 수 있다(실측) → 내용 기반 판별: 탭 내비 링크(/main + /shop_all|/cardio-calc) 보유 섹션.
         ⚠ /shop_all은 bindDataTabSwap이 /cardio-calc로 교체하므로 두 href 모두 인정(실행 순서 무관). */
      var keptTabHeight = 0;
      qsa('div[doz_type="section"]').forEach(function(sec) {
        var hrefs = qsa('a[href]', sec).map(function(a) { return a.getAttribute('href'); });
        var isTabNav = hrefs.indexOf('/main') !== -1 &&
          (hrefs.indexOf('/shop_all') !== -1 || hrefs.indexOf('/cardio-calc') !== -1);
        if (!isTabNav && getComputedStyle(sec).position !== 'fixed') { return; }
        if (/곡물볶음밥은 그런 부담|TASTING NOTE/.test(sec.textContent || '')) { return; }
        sec.setAttribute('data-yd-keep-section', '');
        keptTabHeight = Math.max(keptTabHeight, Math.ceil(sec.getBoundingClientRect().height) || 70);
      });
      if (keptTabHeight) {
        /* 고정 탭이 피드 하단을 가리지 않게 여백 확보 */
        root.style.paddingBottom = (keptTabHeight + 24) + 'px';
      }

      document.documentElement.classList.add('ys-story-mode');

      /* 과거 별도 경로로 심긴 codex-brand-* 커스텀 블록 숨김.
         블록 자체 CSS의 #id{display:block!important}(ID 특이도)를 확실히 이기도록
         인라인 style !important로 강제한다. 늦게 주입될 수 있어 재적용 2회. */
      function hideLegacyBlocks() {
        var legacy = document.querySelectorAll(
          '[id^="codex-brand"], body > [class^="codex-brand"], body > [class*=" codex-brand"]');
        for (var li = 0; li < legacy.length; li++) {
          if (!root.contains(legacy[li])) {
            legacy[li].style.setProperty('display', 'none', 'important');
          }
        }
      }
      hideLegacyBlocks();
      setTimeout(hideLegacyBlocks, 1000);
      setTimeout(hideLegacyBlocks, 3000);

      var listView = qs('.ys-story-list', root);
      var articleView = qs('.ys-story-article', root);
      var filtersEl = qs('.ys-story-filters', root);
      var gridEl = qs('.ys-story-grid', root);
      var emptyEl = qs('.ys-story-empty', root);
      var moreBtn = qs('.ys-story-more', root);
      var articleContent = qs('.ys-story-article-content', root);

      function filtered() {
        return state.cat === '전체' ? posts : posts.filter(function(p) { return p.cat === state.cat; });
      }

      function renderFilters() {
        filtersEl.innerHTML = cats.map(function(c) {
          return '<button type="button" class="ys-story-chip' + (c === state.cat ? ' is-on' : '') +
            '" data-ys-cat="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('');
      }

      function renderGrid() {
        var list = filtered();
        var slice = list.slice(0, state.shown);
        gridEl.innerHTML = slice.map(function(p) {
          return '<a class="ys-story-card" href="#' + esc(p.id) + '" data-ys-post="' + esc(p.id) + '">' +
            '<div class="ys-story-thumb">' +
              '<span class="ys-story-badge' + (p.draft ? ' is-draft' : '') + '">' +
                esc(p.draft ? '초안 · ' + p.cat : p.cat) + '</span>' +
              '<img src="' + esc(p.img) + '" alt="" loading="lazy">' +
            '</div>' +
            '<div class="ys-story-card-body">' +
              '<h3>' + esc(p.title) + '</h3>' +
              '<div class="ys-story-card-meta">' + esc(p.date || '') + '</div>' +
            '</div>' +
          '</a>';
        }).join('');
        emptyEl.style.display = list.length ? 'none' : 'block';
        moreBtn.style.display = list.length > state.shown ? 'block' : 'none';
      }

      function showList() {
        articleView.style.display = 'none';
        listView.style.display = 'block';
        document.title = baseTitle;
        window.scrollTo(0, 0);
      }

      function renderArticle(id) {
        var p = postById[id];
        if (!p) {
          showList();
          return;
        }
        var body = p.body ||
          '<div class="ys-story-draft-note">✏️ 아직 본문이 등록되지 않은 초안입니다 — 발행 전 미리보기 화면입니다.</div>';
        articleContent.innerHTML =
          '<div class="ys-story-ahead">' +
            '<div class="ys-story-acat">' + esc(p.cat) + '</div>' +
            '<h1>' + esc(p.title) + '</h1>' +
            '<div class="ys-story-ameta">' + esc(p.date || '') + ' · ' + esc(p.author || '윤식단 팀') + '</div>' +
          '</div>' +
          '<div class="ys-story-hero"><img src="' + esc(p.img) + '" alt=""></div>' +
          '<div class="ys-story-abody">' + body + '</div>' +
          '<div class="ys-story-afoot">' +
            '<button type="button" class="ys-story-back" style="margin:0">← 목록으로</button>' +
            '<button type="button" class="ys-story-copy">🔗 링크 복사</button>' +
          '</div>';
        enhanceZoomables();
        listView.style.display = 'none';
        articleView.style.display = 'block';
        document.title = p.title + ' — 윤식단 이야기';
        window.scrollTo(0, 0);
      }

      function currentHashId() {
        var h = location.hash.replace(/^#/, '');
        return h && postById[h] ? h : '';
      }

      function route() {
        if (lbState.open) {
          closeLightbox(true);
        }
        var id = currentHashId();
        if (id) {
          renderArticle(id);
        } else {
          showList();
        }
      }

      /* ── 본문 이미지 라이트박스 ──
         탭/클릭 → 전체 화면 오버레이. 핀치줌·팬·더블탭(모바일), 휠줌·드래그·더블클릭(PC).
         닫기 3경로: X 버튼 · 배경 탭 · 브라우저 뒤로가기.
         히스토리: 열 때 같은 URL로 pushState({ysLb:1}) 1건 추가 → 뒤로가기 popstate가
         라이트박스만 닫고 해시(#글id)는 유지 = 글 상세가 목록으로 튕기지 않는다.
         X/배경 닫기는 history.back()으로 그 엔트리를 소비해 히스토리 오염 방지. */
      var ZOOM_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20.5 20.5l-4.2-4.2M11 8.2v5.6M8.2 11h5.6"></path></svg>';
      var lb = null;
      var lbImg = null;
      var lbStage = null;
      var lbState = { open: false, armed: false, s: 1, tx: 0, ty: 0 };

      function enhanceZoomables() {
        qsa('img', articleContent).forEach(function(img) {
          if (img.closest && img.closest('.ys-story-zoomwrap')) { return; }
          var wrap = document.createElement('span');
          wrap.className = 'ys-story-zoomwrap';
          img.parentNode.insertBefore(wrap, img);
          wrap.appendChild(img);
          var hint = document.createElement('span');
          hint.className = 'ys-story-zoom-hint';
          hint.innerHTML = ZOOM_ICON;
          wrap.appendChild(hint);
        });
      }

      function lbApply() {
        lbImg.style.transform = 'translate(' + lbState.tx + 'px,' + lbState.ty + 'px) scale(' + lbState.s + ')';
      }

      function lbClampPan() {
        var stage = lbStage.getBoundingClientRect();
        var w = lbImg.offsetWidth * lbState.s;
        var h = lbImg.offsetHeight * lbState.s;
        var maxX = Math.max(0, (w - stage.width) / 2);
        var maxY = Math.max(0, (h - stage.height) / 2);
        lbState.tx = Math.min(maxX, Math.max(-maxX, lbState.tx));
        lbState.ty = Math.min(maxY, Math.max(-maxY, lbState.ty));
      }

      function lbReset() {
        lbState.s = 1;
        lbState.tx = 0;
        lbState.ty = 0;
        lbApply();
      }

      function stageCenterXY(clientX, clientY) {
        var r = lbStage.getBoundingClientRect();
        return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 };
      }

      function lbZoomAt(x, y, targetScale) {
        /* stage 중심 기준 좌표(x,y)를 고정점으로 스케일 변경 (translate→scale 순서 전제) */
        var ratio = targetScale / lbState.s;
        lbState.tx = x - (x - lbState.tx) * ratio;
        lbState.ty = y - (y - lbState.ty) * ratio;
        lbState.s = targetScale;
        lbClampPan();
        lbApply();
      }

      function ensureLightbox() {
        if (lb) { return; }
        lb = document.createElement('div');
        lb.className = 'ys-story-lb';
        lb.setAttribute('role', 'dialog');
        lb.setAttribute('aria-modal', 'true');
        lb.innerHTML =
          '<div class="ys-story-lb-stage"><img alt=""></div>' +
          '<button type="button" class="ys-story-lb-close" aria-label="닫기">✕</button>' +
          '<div class="ys-story-lb-tip">핀치 · 더블탭으로 확대할 수 있어요</div>';
        document.body.appendChild(lb);
        lbStage = qs('.ys-story-lb-stage', lb);
        lbImg = qs('img', lbStage);
        qs('.ys-story-lb-close', lb).addEventListener('click', function() { closeLightbox(false); });
        lbStage.addEventListener('click', function(e) {
          if (e.target === lbStage) { closeLightbox(false); }
        });
        bindLbGestures();
      }

      function openLightbox(src, alt) {
        ensureLightbox();
        lbImg.src = src;
        lbImg.alt = alt || '';
        lb.classList.remove('is-used');
        lbReset();
        lb.classList.add('is-open');
        lbState.open = true;
        lockBodyScroll();
        try {
          history.pushState({ ysLb: 1 }, '', location.href);
          lbState.armed = true;
        } catch (err) {
          lbState.armed = false;
        }
      }

      function closeLightbox(viaHistory) {
        if (!lbState.open) { return; }
        lbState.open = false;
        lb.classList.remove('is-open');
        unlockBodyScroll();
        if (!viaHistory && lbState.armed) {
          lbState.armed = false;
          try { history.back(); } catch (err) {}
          return;
        }
        lbState.armed = false;
      }

      window.addEventListener('popstate', function() {
        if (lbState.open) { closeLightbox(true); }
      });

      document.addEventListener('keydown', function(e) {
        if (lbState.open && (e.key === 'Escape' || e.key === 'Esc')) { closeLightbox(false); }
      });

      function bindLbGestures() {
        var MAX_S = 5;
        var g = { mode: '', dist: 1, s0: 1, tx0: 0, ty0: 0, mx0: 0, my0: 0, moved: false, lastTap: 0, tapX: 0, tapY: 0 };

        function touchMid(t) {
          if (t.length >= 2) {
            return stageCenterXY((t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2);
          }
          return stageCenterXY(t[0].clientX, t[0].clientY);
        }
        function touchDist(t) {
          var dx = t[0].clientX - t[1].clientX;
          var dy = t[0].clientY - t[1].clientY;
          return Math.sqrt(dx * dx + dy * dy) || 1;
        }
        function markUsed() {
          if (lb) { lb.classList.add('is-used'); }
        }
        function rebase(m) {
          g.s0 = lbState.s; g.tx0 = lbState.tx; g.ty0 = lbState.ty;
          g.mx0 = m.x; g.my0 = m.y;
        }

        lbStage.addEventListener('touchstart', function(e) {
          if (!lbState.open) { return; }
          var t = e.touches;
          g.moved = false;
          rebase(touchMid(t));
          if (t.length === 2) {
            g.mode = 'pinch';
            g.dist = touchDist(t);
            e.preventDefault();
          } else {
            g.mode = lbState.s > 1 ? 'pan' : 'tap';
          }
        }, { passive: false });

        lbStage.addEventListener('touchmove', function(e) {
          if (!lbState.open) { return; }
          var t = e.touches;
          var m = touchMid(t);
          if (Math.abs(m.x - g.mx0) > 6 || Math.abs(m.y - g.my0) > 6) { g.moved = true; }
          if (t.length >= 2 && g.mode !== 'pinch') {
            g.mode = 'pinch';
            g.dist = touchDist(t);
            rebase(m);
          }
          if (g.mode === 'pinch' && t.length >= 2) {
            e.preventDefault();
            markUsed();
            var s = Math.min(MAX_S, Math.max(1, g.s0 * touchDist(t) / g.dist));
            var ratio = s / g.s0;
            lbState.s = s;
            lbState.tx = m.x - (g.mx0 - g.tx0) * ratio;
            lbState.ty = m.y - (g.my0 - g.ty0) * ratio;
            lbClampPan();
            lbApply();
          } else if (g.mode === 'pan' && t.length === 1) {
            e.preventDefault();
            lbState.tx = g.tx0 + (m.x - g.mx0);
            lbState.ty = g.ty0 + (m.y - g.my0);
            lbClampPan();
            lbApply();
          }
        }, { passive: false });

        lbStage.addEventListener('touchend', function(e) {
          if (!lbState.open) { return; }
          if (e.touches.length) {
            /* 핀치 → 한 손가락만 남음: 팬으로 전환, 기준점 재설정 */
            g.mode = lbState.s > 1 ? 'pan' : 'tap';
            rebase(touchMid(e.touches));
            return;
          }
          if (lbState.s < 1.04) { lbReset(); }
          if (g.mode === 'pinch' || g.moved) { g.mode = ''; return; }
          var ct = e.changedTouches && e.changedTouches[0];
          if (!ct) { g.mode = ''; return; }
          var p = stageCenterXY(ct.clientX, ct.clientY);
          var now = Date.now();
          if (now - g.lastTap < 320 && Math.abs(p.x - g.tapX) < 44 && Math.abs(p.y - g.tapY) < 44) {
            /* 더블탭: 1배 ↔ 2.5배 토글 */
            e.preventDefault();
            markUsed();
            g.lastTap = 0;
            if (lbState.s > 1.04) { lbReset(); } else { lbZoomAt(p.x, p.y, 2.5); }
          } else {
            g.lastTap = now; g.tapX = p.x; g.tapY = p.y;
          }
          g.mode = '';
        }, { passive: false });

        /* 데스크톱: 더블클릭 줌 토글 + 휠 줌 + 드래그 팬 */
        lbStage.addEventListener('dblclick', function(e) {
          e.preventDefault();
          markUsed();
          var p = stageCenterXY(e.clientX, e.clientY);
          if (lbState.s > 1.04) { lbReset(); } else { lbZoomAt(p.x, p.y, 2.5); }
        });
        lbStage.addEventListener('wheel', function(e) {
          e.preventDefault();
          markUsed();
          var p = stageCenterXY(e.clientX, e.clientY);
          var s = Math.min(MAX_S, Math.max(1, lbState.s * (e.deltaY < 0 ? 1.18 : 1 / 1.18)));
          lbZoomAt(p.x, p.y, s);
        }, { passive: false });
        var drag = null;
        lbStage.addEventListener('mousedown', function(e) {
          if (lbState.s <= 1) { return; }
          e.preventDefault();
          drag = { x: e.clientX, y: e.clientY, tx: lbState.tx, ty: lbState.ty };
        });
        window.addEventListener('mousemove', function(e) {
          if (!drag || !lbState.open) { return; }
          lbState.tx = drag.tx + (e.clientX - drag.x);
          lbState.ty = drag.ty + (e.clientY - drag.y);
          lbClampPan();
          lbApply();
        });
        window.addEventListener('mouseup', function() { drag = null; });
      }

      function goBackToList() {
        if (state.fromList) {
          state.fromList = false;
          history.back();
          return;
        }
        try {
          history.replaceState(null, '', location.pathname + location.search);
        } catch (err) {}
        showList();
      }

      root.addEventListener('click', function(e) {
        var zoomwrap = e.target.closest ? e.target.closest('.ys-story-zoomwrap') : null;
        if (zoomwrap && root.contains(zoomwrap)) {
          e.preventDefault();
          var zi = qs('img', zoomwrap);
          if (zi && (zi.currentSrc || zi.src)) {
            openLightbox(zi.currentSrc || zi.src, zi.alt);
          }
          return;
        }
        var chip = e.target.closest ? e.target.closest('.ys-story-chip') : null;
        if (chip && root.contains(chip)) {
          state.cat = chip.getAttribute('data-ys-cat') || '전체';
          state.shown = PAGE_SIZE;
          renderFilters();
          renderGrid();
          return;
        }
        var card = e.target.closest ? e.target.closest('.ys-story-card') : null;
        if (card && root.contains(card)) {
          e.preventDefault();
          state.fromList = true;
          location.hash = card.getAttribute('data-ys-post');
          return;
        }
        if (e.target.closest && e.target.closest('.ys-story-back')) {
          goBackToList();
          return;
        }
        var copyBtn = e.target.closest ? e.target.closest('.ys-story-copy') : null;
        if (copyBtn) {
          var url = location.href;
          var done = function() {
            copyBtn.textContent = '✅ 복사됨!';
            window.setTimeout(function() { copyBtn.textContent = '🔗 링크 복사'; }, 1800);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(done, function() { window.prompt('링크를 복사하세요', url); });
          } else {
            window.prompt('링크를 복사하세요', url);
          }
        }
      });

      moreBtn.addEventListener('click', function() {
        state.shown += PAGE_SIZE;
        renderGrid();
      });

      window.addEventListener('hashchange', route);

      renderFilters();
      renderGrid();
      route();

      ydMark('brandStoryFeed', true,
        '글 ' + posts.length + '건 렌더 + 이미지 라이트박스' + (PREVIEW ? ' (미리보기 모드: 초안 포함)' : ' (공개 글만)'));
    }
  }

  /* ═══ 비회원 장바구니 주문하기 버튼 (구 카카오 배너 자리) ═══ */
  function bindCartKakaoBanner() {
    const CONFIG_BANNER = {
      bannerLink: CONFIG.KAKAO_CHAT_URL,
      cartKeywords: ['cart', 'basket', 'order/basket']
    };

    function isCartKeywordPage() {
      const currentUrl = window.location.href.toLowerCase();
      return CONFIG_BANNER.cartKeywords.some(function(keyword) {
        return currentUrl.indexOf(keyword) !== -1;
      });
    }

    function renderBanner() {
      /* 2026-08-27 폐기: 비회원 카트 주문 진입은 듀얼 주문바(#yd-guest-orderbar)가 전담.
         이 배너(7/21 제작)는 중복 표면이라 생성 중단 — 잔존분만 제거한다. */
      const existing = qs('#agp-persistent-banner');
      if (existing) existing.remove();
      ydMark('cartKakaoBanner', true, '듀얼 주문바로 대체 — 배너 비활성');
      if (true) return;

      if (existing) {
        return;
      }

      /* 소유자 지시(2026-07-21): 카카오 배너 → 주문하기 버튼.
         클릭 시 네이티브 주문 흐름을 태워 imweb이 회원가입/로그인 → 결제로 안내한다 */
      const banner = document.createElement('div');
      banner.id = 'agp-persistent-banner';
      banner.style.cssText = [
        'position:fixed',
        'bottom:95px',
        'left:5%',
        'width:90%',
        'height:47px',
        'z-index:10001',
        'background-color:#3b4024',
        'border-radius:15px',
        'box-shadow:0 2px 10px rgba(0,0,0,0.22)',
        'overflow:hidden',
        'display:flex',
        'align-items:center',
        'justify-content:center'
      ].join(';');

      const anchor = document.createElement('a');
      anchor.href = '/shop_payment';
      anchor.style.cssText = [
        'display:flex',
        'align-items:center',
        'justify-content:center',
        'width:100%',
        'height:100%',
        'text-decoration:none',
        'color:#fff',
        'font-weight:800',
        'font-size:16px',
        'letter-spacing:-0.02em'
      ].join(';');
      anchor.textContent = '주문하기';
      anchor.addEventListener('click', function(e) {
        e.preventDefault();
        var native = Array.prototype.slice.call(document.querySelectorAll('button')).filter(function(b) {
          return /^주문하기/.test((b.textContent || '').trim());
        })[0];
        if (native) { native.click(); return; }
        window.location.href = '/shop_payment';
      });

      banner.appendChild(anchor);
      document.body.appendChild(banner);
    }

    renderBanner();
    ensureObserver('cartKakaoBanner', renderBanner);
  }

  /* ═══ 비회원 바로결제 → 카카오 간편로그인 직행 (2026-08-26 소유자 지시) ═══
     옵션시트에서 비회원이 [카카오 3초 로그인 후 바로 결제]를 누르면 sessionStorage에
     yd_kakao_direct 마커(10분 유효)가 남는다. imweb이 로그인/가입선택 페이지로 보내면
     여기서 마커를 소비해 네이티브 카카오 로그인 버튼(#custom-login-btn)을 1회 자동 클릭한다.
     - 버튼 href의 OAuth 파라미터(state·redirect_uri)는 서버 생성 원본을 그대로 사용(직접 조립 금지)
     - 마커 없으면 아무것도 하지 않음: 일반 로그인 UX 불변. 버튼을 못 찾으면 조용히 포기(기존 벽 유지) */
  function bindGuestKakaoDirectLogin() {
    var path = window.location.pathname || '';
    if (!/^\/login\/?$/.test(path) && !/^\/site_join_type_choice\/?$/.test(path)) return;
    var raw = null;
    try { raw = window.localStorage.getItem('yd_kakao_direct'); } catch (err) {}
    if (!raw) { ydMark('guestKakaoDirect', true, '마커 없음(일반 로그인 화면 유지)'); return; }
    var age = Date.now() - Number(raw);
    if (!(age >= 0 && age < 10 * 60 * 1000)) {
      try { window.localStorage.removeItem('yd_kakao_direct'); } catch (err) {}
      ydMark('guestKakaoDirect', true, '마커 만료 폐기');
      return;
    }
    var clicked = false;
    var started = Date.now();
    var tryClick = function() {
      if (clicked) return;
      var btn = qs('#custom-login-btn') || qs('a.btn-kakao');
      if (btn && btn.offsetParent !== null && /kauth\.kakao\.com/.test(btn.href || '')) {
        clicked = true;
        try { window.localStorage.removeItem('yd_kakao_direct'); } catch (err) {}
        ydMark('guestKakaoDirect', true, '카카오 간편로그인 자동 진입');
        /* 게스트 장바구니 스냅샷(이관용)이 진행 중이면 완료를 기다렸다 출발 (최대 1.5초) */
        var go = function() { btn.click(); };
        var ready = window.__ydCarryReady;
        if (ready && typeof ready.then === 'function') {
          var gone = false;
          var fuse = window.setTimeout(function() { if (!gone) { gone = true; go(); } }, 1500);
          ready.then(function() { if (!gone) { gone = true; window.clearTimeout(fuse); go(); } },
                     function() { if (!gone) { gone = true; window.clearTimeout(fuse); go(); } });
        } else { go(); }
        return;
      }
      if (Date.now() - started < 6000) { window.setTimeout(tryClick, 250); return; }
      try { window.localStorage.removeItem('yd_kakao_direct'); } catch (err) {}
      ydMark('guestKakaoDirect', false, '카카오 버튼 미발견 — 일반 로그인 화면 유지');
    };
    tryClick();
  }

  /* ═══ 친구추가-첫구매 다운로드 쿠폰 노출 숨김 ═══
     B안 문구의 실제 혜택은 회원가입 후 자동발행되는 가입쿠폰 5종이다.
     중복 혜택인 과거 친구추가 다운로드 쿠폰 5종은 쿠폰함·다운로드 모달에서 숨긴다.
     기발급 쿠폰 사용은 영향 없음(장바구니 적용 UI는 보유 쿠폰 기준). */
  /* 가입 선택 링크 전체 back_url 보정 (2026-12-22): 띠지 외에 아임웹 위젯으로 직접 걸린 [카카오 채널 추가] 버튼도 같은 문제 */
  function bindJoinLinkBack() {
    function sweep() {
      if (/^\/(login|site_join|oauth)/.test(window.location.pathname || '')) { return; }
      var n = 0;
      qsa('a[href*="site_join_type_choice"]').forEach(function(a) {
        var h = a.getAttribute('href') || '';
        if (h.indexOf('back_url=') !== -1) { return; }
        var nh = ydJoinBackHref(h);
        if (nh !== h) { a.setAttribute('href', nh); n++; }
      });
      if (n) { ydMark('joinLinkBack', true, 'back_url 부착 ' + n + '건'); }
    }
    sweep();
    ensureObserver('joinLinkBack', sweep);
  }

  function bindFriendPackCouponHide() {
    var HIDE_TEXT = '친구추가-첫구매';
    function sweep() {
      var hidden = 0;
      qsa('.mypage-coupon-wrap').forEach(function(card) {
        if ((card.textContent || '').indexOf(HIDE_TEXT) === -1) return;
        if (card.style.display !== 'none') { card.style.display = 'none'; }
        hidden++;
      });
      qsa('button._down_coupon_btn').forEach(function(btn) {
        var card = btn.closest('.mypage-coupon-wrap, li, [class*="coupon"]') || btn.parentElement;
        if (!card) return;
        if ((card.textContent || '').indexOf(HIDE_TEXT) === -1) return;
        if (card.style.display !== 'none') { card.style.display = 'none'; }
        hidden++;
      });
      ydMark('friendPackCouponHide', true, hidden ? ('숨김 ' + hidden + '개') : '노출 없음');
    }
    sweep();
    ensureObserver('friendPackCouponHide', sweep);
  }

  /* ═══ 가입쿠폰 결제 재개 (2026-08-26) ═══
     [3초 회원가입쿠폰] → 카카오 가입/로그인 → 복귀(홈 등) 시, 회원 상태가 확인되면
     yd_pay_resume 마커(10분 유효)를 소비하고 장바구니 자동결제(yd_autopay)로 이어간다.
     비회원 상태(로그인 미완)에서는 절대 발화하지 않고, 로그인/가입/OAuth 페이지에서는 대기한다. */
  function bindSignupPayResume() {
    var path = window.location.pathname || '';
    if (/^\/login|^\/site_join|^\/oauth/.test(path)) return;
    if (/yd_autopay=1/.test(window.location.search)) return;
    if (/^\/shop_cart/.test(path)) {
      /* back_url 관통으로 홈 경유 없이 장바구니에 직행하는 경로(2026-08-28) —
         마커가 살아있고 회원이면 가입 보상 토스트 마커를 여기서 심는다(기존 홈 경유 UX 보존) */
      try {
        var cartRaw = window.localStorage.getItem('yd_pay_resume');
        var cartAge = cartRaw ? Date.now() - Number(cartRaw) : -1;
        if (cartRaw && cartAge >= 0 && cartAge < 10 * 60 * 1000 && !isGuestUser()) {
          window.localStorage.setItem('yd_pop_signup_welcome', String(Date.now()));
          window.localStorage.setItem('yd_new_member_session', String(Date.now()));
          ydTrace('장바구니 직행 도착 — 가입 보상 토스트 마커 심기');
        }
        window.localStorage.removeItem('yd_pay_resume');
      } catch (err) {}
      return;
    }
    var raw = null;
    try { raw = window.localStorage.getItem('yd_pay_resume'); } catch (err) {}
    if (!raw) return;
    var age = Date.now() - Number(raw);
    if (!(age >= 0 && age < 10 * 60 * 1000)) {
      try { window.localStorage.removeItem('yd_pay_resume'); } catch (err) {}
      return;
    }
    /* 소유자 지시(2026-08-26 2차): 가입/로그인 완료 후에는 결제 자동 진행이 아니라
       장바구니에 랜딩시켜 담은 상품·지급된 쿠폰을 확인하고 직접 주문하게 한다 */
    var resumeToCart = function() {
      try { window.localStorage.removeItem('yd_pay_resume'); } catch (err) {}
      ydMark('signupPayResume', true, '가입/로그인 확인 — 장바구니 랜딩');
      ydTrace('가입쿠폰 재개 — 장바구니로 이동');
      /* 장바구니 도착 시 가입 보상 토스트(#7)를 띄우도록 마커를 남긴다 */
      try {
        window.localStorage.setItem('yd_pop_signup_welcome', String(Date.now()));
        window.localStorage.setItem('yd_new_member_session', String(Date.now()));
      } catch (err) {}
      try { (window.top || window).location.href = '/shop_cart'; }
      catch (err) { window.location.href = '/shop_cart'; }
    };
    if (!isGuestUser()) { resumeToCart(); return; }
    /* OAuth 직후 세션/헤더가 늦게 회원으로 바뀌는 경우 — 20초간 관찰 후 전환 시 재개 (2026-08-28) */
    ydMark('signupPayResume', true, '비회원 상태 — 재개 대기(20초 관찰)');
    ydTrace('가입쿠폰 재개 대기(비회원 판정) — 회원 전환 관찰 시작');
    var payBegan = Date.now();
    var payWatch = window.setInterval(function() {
      if (!isGuestUser()) { window.clearInterval(payWatch); resumeToCart(); return; }
      if (Date.now() - payBegan > 20000) { window.clearInterval(payWatch); ydTrace('가입쿠폰 재개 — 회원 전환 미발생, 관찰 종료'); }
    }, 500);
  }

  /* ═══ 도매몰 가입/로그인 후 원위치 복귀 (2026-08-28 소유자 지시) ═══
     증상: 도매몰에서 회원가입하면 홈으로 떨어져 도매몰로 못 돌아감(back_url 유실 경로).
     1차: 도매몰 페이지의 로그인/가입 링크 중 back_url이 없는 것에 imweb 표준
          back_url=<b64 현재주소>를 주입해 네이티브 자동 복귀를 살린다.
     2차 안전망: 도매몰 비회원이 로그인/가입 링크를 누르는 순간 복귀 마커(10분)를 남기고,
          카카오싱크 등으로 back_url이 유실돼 홈에 떨어지면 회원 확인 후 도매몰 원위치로 1회 복귀.
          (yd_pay_resume과 동일 패턴 — 로그인/가입/OAuth 페이지에서는 대기, 소비는 홈에서만) */
  /* 여정 추적: 도매몰 복귀 진단용 브레드크럼(최근 60건 유지).
     폰에서 아무 페이지나 주소 뒤에 ?yd_trace 를 붙이면 여정 오버레이가 뜬다. */
  function ydTrace(step) {
    try {
      var buf = [];
      try { buf = JSON.parse(window.localStorage.getItem('yd_trace') || '[]'); } catch (e2) { buf = []; }
      buf.push({
        t: Date.now(),
        p: (window.location.pathname + window.location.search).slice(0, 80),
        g: isGuestUser() ? 1 : 0,
        s: String(step).slice(0, 90)
      });
      if (buf.length > 60) { buf = buf.slice(buf.length - 60); }
      window.localStorage.setItem('yd_trace', JSON.stringify(buf));
    } catch (err) {}
  }
  function bindTraceOverlay() {
    if (!/[?&#]yd_trace/.test(window.location.search + window.location.hash)) { return; }
    var buf = [];
    try { buf = JSON.parse(window.localStorage.getItem('yd_trace') || '[]'); } catch (err) {}
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;max-height:70vh;overflow:auto;z-index:2147483000;background:rgba(12,16,12,.96);color:#d7f36e;font:11px/1.5 ui-monospace,monospace;padding:12px;border-radius:12px;white-space:pre-wrap;word-break:break-all;';
    var lines = buf.map(function(b) {
      var d = new Date(b.t);
      var hh = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2);
      return hh + (b.g ? ' [게스트] ' : ' [회원] ') + b.p + '\n  → ' + b.s;
    });
    box.textContent = 'YD 여정 추적 (v' + ydStatus.version + ') — 최근 ' + buf.length + '건\n\n' + (lines.join('\n') || '기록 없음');
    var x = document.createElement('button');
    x.textContent = '닫기';
    x.style.cssText = 'position:sticky;top:0;float:right;background:#d7f36e;color:#111;border:0;border-radius:8px;padding:4px 10px;font-weight:800;';
    x.onclick = function() { box.remove(); };
    box.insertBefore(x, box.firstChild);
    document.body.appendChild(box);
  }

  function bindWholesaleReturn() {
    var KEY = 'yd_wholesale_return';
    var TTL = 10 * 60 * 1000;
    var path = window.location.pathname || '';
    if (isWholesalePage()) {
      /* 도매몰 도착 = 복귀 여정 종료. 마커 정리 */
      try { window.localStorage.removeItem(KEY); } catch (err) {}
      /* 1차: back_url 없는 로그인/가입 링크에 현재 주소 주입 (지연 렌더 대비 스윕) */
      var here = window.location.pathname + window.location.search;
      var b64 = null;
      try { b64 = encodeURIComponent(window.btoa(here)); } catch (err) {}
      function sweepLinks() {
        if (!b64) { return; }
        var patched = 0;
        qsa('a[href^="/login"], a[href^="/site_join"]').forEach(function(a) {
          var href = a.getAttribute('href') || '';
          if (href.indexOf('back_url=') !== -1) { return; }
          a.setAttribute('href', href + (href.indexOf('?') === -1 ? '?' : '&') + 'back_url=' + b64);
          patched++;
        });
        if (patched) { ydMark('wholesaleReturn', true, 'back_url 주입 ' + patched + '건'); }
      }
      sweepLinks();
      ensureObserver('wholesaleReturnLinks', sweepLinks);
      /* 2차: 비회원이 로그인/가입 링크 클릭 시 복귀 마커 저장 (캡처 단계 — 이탈 전 기록) */
      document.addEventListener('click', function(e) {
        var a = e.target && e.target.closest ? e.target.closest('a[href*="/login"], a[href*="/site_join"]') : null;
        if (!a || !isGuestUser()) { return; }
        try {
          window.localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), to: window.location.pathname + window.location.search }));
        } catch (err) {}
        ydTrace('도매몰에서 로그인/가입 클릭 — 마커 저장: ' + (a.getAttribute('href') || '').slice(0, 60));
      }, true);
      ydMark('wholesaleReturn', true, isGuestUser() ? '도매몰 비회원 — 복귀 마커 대기' : '도매몰 회원 도착');
      ydTrace(isGuestUser() ? '도매몰 도착(비회원)' : '도매몰 도착(회원) — 복귀 여정 종료');
      return;
    }
    /* 가입/로그인/OAuth 진행 중: back_url이 도매몰이면 이 자리에서 마커를 심는다.
       카카오 간편로그인 등 OAuth 왕복에서 back_url이 유실돼도, 로그인 페이지가 뜬
       바로 이 origin의 localStorage에 복귀 지점이 남아 홈 낙하 시 복귀된다.
       (도매몰→로그인 진입이 도메인을 넘어도 back_url은 서버 링크로 전달되므로 여기서 회수됨) */
    if (/^\/login|^\/site_join|^\/oauth/.test(path)) {
      try {
        var m = /[?&]back_url=([^&]+)/.exec(window.location.search || '');
        if (m) {
          var decoded = window.atob(decodeURIComponent(m[1]));
          if (decoded.indexOf('/wholesale') === 0) {
            window.localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), to: decoded }));
            ydMark('wholesaleReturn', true, '로그인/가입 페이지 — back_url 회수·마커 갱신');
            ydTrace('로그인/가입 페이지 — back_url 회수: ' + decoded.slice(0, 50));
          }
        } else {
          ydTrace('로그인/가입 페이지 — back_url 없음');
        }
      } catch (err) {}
      return;
    }
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (err) {}
    if (!raw) { return; }
    var data = null;
    try { data = JSON.parse(raw); } catch (err) {}
    var t = data && Number(data.t);
    if (!(t > 0 && Date.now() - t >= 0 && Date.now() - t < TTL)) {
      try { window.localStorage.removeItem(KEY); } catch (err) {}
      ydMark('wholesaleReturn', true, '마커 만료 폐기');
      ydTrace('복귀 마커 만료 폐기');
      return;
    }
    /* 소비는 홈에서만: 가입/로그인 완료 후 홈으로 떨어진 바로 그 증상만 교정.
       다른 페이지는 사용자가 의도한 이동일 수 있어 대기만 한다(TTL로 자연 소멸). */
    if (!isHomePage()) { ydMark('wholesaleReturn', true, '홈 아님 — 복귀 대기'); ydTrace('마커 있음·홈 아님 — 대기'); return; }
    var goWholesale = function() {
      /* 다른 복귀 장치(가입쿠폰 결제 재개·부스터 쿠폰 랜딩)가 뒤에서 행선지를 덮어쓰지 않도록 선제 정리 */
      try { window.localStorage.removeItem(KEY); } catch (err) {}
      try { window.localStorage.removeItem('yd_pay_resume'); } catch (err) {}
      try { window.localStorage.removeItem('yd_boost_pending'); } catch (err) {}
      var to = (data && typeof data.to === 'string' && data.to.indexOf('/wholesale') === 0) ? data.to : '/wholesale';
      ydMark('wholesaleReturn', true, '가입/로그인 확인 — 도매몰 복귀: ' + to);
      ydTrace('홈 낙하 — 도매몰 복귀 실행: ' + to);
      try { (window.top || window).location.href = to; }
      catch (err) { window.location.href = to; }
    };
    if (!isGuestUser()) { goWholesale(); return; }
    /* OAuth 직후 세션/헤더가 늦게 회원으로 바뀌는 경우 — 20초간 관찰 후 전환 시 복귀 */
    ydMark('wholesaleReturn', true, '비회원 — 로그인 완료 대기(20초 관찰)');
    ydTrace('홈 낙하(비회원 판정) — 회원 전환 관찰 시작');
    var began = Date.now();
    var watch = window.setInterval(function() {
      if (!isGuestUser()) { window.clearInterval(watch); goWholesale(); return; }
      if (Date.now() - began > 20000) { window.clearInterval(watch); ydTrace('회원 전환 미발생 — 관찰 종료'); }
    }, 500);
  }

  /* ═══ 게스트 장바구니 이관 (2026-08-28 소유자 지시) ═══
     증상: 비회원으로 담은 장바구니가 로그인/가입 후 회원 장바구니로 합쳐지지 않음(아임웹 세션 교체).
     장치: 장바구니의 3초가입 클릭 순간(게스트 세션이 확실함)에 먼저 스냅샷,
     로그인/가입/OAuth 페이지에서는 게스트 DOM 마커 없이 스냅샷 유무를 보강한다.
     장바구니를 스냅샷(yd_cart_carry, 15분) → 로그인 완료(명시적 회원 DOM 확인) 후 회원 장바구니와 대조해
     최초 회원 수량 + 게스트 수량을 고정 목표로 저장하고 부족 수량만 add_cart.cm으로 재담기한다.
     POST 후 장바구니 API 재조회에서 모든 상품·옵션의 목표 수량을 확증한 때만 스냅샷을 삭제한다. */
  var CART_CARRY_KEY = 'yd_cart_carry';
  var CART_CARRY_TTL = 15 * 60 * 1000;

  function cartCarryReadFresh() {
    var raw = null;
    try { raw = window.localStorage.getItem(CART_CARRY_KEY); } catch (err) {}
    if (!raw) { return null; }
    var data = null;
    try { data = JSON.parse(raw); } catch (err) {}
    var t = data && Number(data.t);
    if (!(t > 0 && Date.now() - t >= 0 && Date.now() - t < CART_CARRY_TTL && Array.isArray(data.items))) {
      try { window.localStorage.removeItem(CART_CARRY_KEY); } catch (err) {}
      return null;
    }
    return data;
  }

  function cartCarryItems(payload) {
    return (payload && payload.data && payload.data.cart && payload.data.cart.items) || [];
  }

  function cartCarryOptionKey(prodIdx, option) {
    return String(prodIdx || '') + ':' + String(option && option.option_detail_code || option && option.dc || '__base__');
  }

  function cartCarryCount(value) {
    var count = Math.floor(Number(value) || 0);
    return count > 0 ? count : 0;
  }

  function cartCarryBaseCount(item) {
    var direct = cartCarryCount(item && (item.count || item.order_count || item.orderCount || item.quantity || item.product_count));
    if (direct) { return direct; }
    var optionTotal = (item && item.options || []).reduce(function(sum, option) {
      return sum + cartCarryCount(option && (option.count || option.cnt));
    }, 0);
    return optionTotal || 1;
  }

  function cartCarrySnapshotCounts(data) {
    var counts = {};
    (data && data.items || []).forEach(function(item) {
      var options = (item.options || []).filter(function(option) { return !!option.dc; });
      if (options.length) {
        options.forEach(function(option) {
          var key = cartCarryOptionKey(item.prodIdx, option);
          counts[key] = (counts[key] || 0) + (cartCarryCount(option.cnt) || 1);
        });
        return;
      }
      var baseKey = cartCarryOptionKey(item.prodIdx, null);
      counts[baseKey] = (counts[baseKey] || 0) + (cartCarryCount(item.baseCnt) || 1);
    });
    return counts;
  }

  function cartCarryPayloadCounts(payload) {
    var counts = {};
    cartCarryItems(payload).forEach(function(item) {
      var prodIdx = item.product && item.product.prod_idx;
      var options = (item.options || []).filter(function(option) { return !!option.option_detail_code; });
      if (options.length) {
        options.forEach(function(option) {
          var key = cartCarryOptionKey(prodIdx, option);
          counts[key] = (counts[key] || 0) + (cartCarryCount(option.count) || 1);
        });
        return;
      }
      var baseKey = cartCarryOptionKey(prodIdx, null);
      counts[baseKey] = (counts[baseKey] || 0) + cartCarryBaseCount(item);
    });
    return counts;
  }

  function cartCarrySave(data) {
    try { window.localStorage.setItem(CART_CARRY_KEY, JSON.stringify(data)); }
    catch (err) { throw new Error('cart_snapshot_storage_failed'); }
  }

  function cartCarryTargets(data, currentCounts) {
    if (data.targets && typeof data.targets === 'object' && !Array.isArray(data.targets)) {
      return data.targets;
    }
    var guestCounts = cartCarrySnapshotCounts(data);
    var targets = {};
    Object.keys(guestCounts).forEach(function(key) {
      targets[key] = (cartCarryCount(currentCounts[key]) || 0) + guestCounts[key];
    });
    data.targets = targets;
    data.planT = Date.now();
    cartCarrySave(data); /* 목표를 쓰기 전에 고정해야 재시도·새로고침에서 중복 추가되지 않는다. */
    return targets;
  }

  function cartCarryMemberReady() {
    var memberInfo = document.querySelector('.member-info');
    return !!(memberInfo && !memberInfo.classList.contains('guest'));
  }

  function captureGuestCartCarry(forceRefresh) {
    var existing = cartCarryReadFresh();
    if (!forceRefresh && existing && existing.items.length) {
      ydMark('guestCartCarryCapture', true, '이미 저장된 게스트 장바구니 재사용');
      return Promise.resolve(true);
    }
    return fetch('/shop/cart/get_cart_content.cm?cart_type=normal', {
      credentials: 'include', cache: 'no-store'
    }).then(function(r) {
      if (!r.ok) { throw new Error('cart_snapshot_http_' + r.status); }
      return r.json();
    }).then(function(j) {
      var items = cartCarryItems(j);
      if (!items.length) {
        ydTrace('게스트 장바구니 스냅샷 — 담긴 상품 없음');
        ydMark('guestCartCarryCapture', true, '담긴 상품 없음');
        return false;
      }
      var slim = items.map(function(it) {
        var validOptions = (it.options || []).map(function(o) {
          return { dc: o.option_detail_code, req: !!o.required, cnt: cartCarryCount(o.count) || 1,
                   up: o.total_unit_price || o.original_unit_price || 0,
                   oc: o.option_code_list || [], vc: o.value_code_list || [],
                   on: o.option_name_list || [], vn: o.value_name_list || [] };
        }).filter(function(option) { return !!option.dc; });
        return {
          prodIdx: it.product && it.product.prod_idx,
          tpl: (it.shipping_service && it.shipping_service.template_code) || '',
          baseCnt: validOptions.length ? 0 : cartCarryBaseCount(it),
          options: validOptions
        };
      }).filter(function(x) { return x.prodIdx && (x.options.length || x.baseCnt > 0); });
      if (!slim.length) { throw new Error('cart_snapshot_schema_empty'); }
      cartCarrySave({ v: 2, t: Date.now(), items: slim });
      ydTrace('게스트 장바구니 스냅샷 ' + slim.length + '개 상품 — 이관 대기');
      ydMark('guestCartCarryCapture', true, '게스트 장바구니 ' + slim.length + '개 저장');
      return true;
    }).catch(function(err) {
      ydTrace('게스트 장바구니 스냅샷 실패: ' + String(err && err.message || err).slice(0, 60));
      ydMark('guestCartCarryCapture', false, '스냅샷 실패 — 로그인은 진행');
      return false;
    });
  }

  function cartCarryFetch() {
    return fetch('/shop/cart/get_cart_content.cm?cart_type=normal', {
      credentials: 'include', cache: 'no-store'
    }).then(function(r) {
      if (!r.ok) { throw new Error('cart_readback_http_' + r.status); }
      return r.json();
    });
  }

  function cartCarryAddItem(item, missing, baseCount) {
    var body = new URLSearchParams();
    body.set('prodIdx', String(item.prodIdx));
    missing.forEach(function(o, i) {
      var p = 'options[' + i + ']';
      body.set(p + '[idx]', String(i));
      body.set(p + '[option_detail_code]', o.dc);
      (o.oc || []).forEach(function(code, k) {
        var q = p + '[options][' + k + ']';
        body.set(q + '[value_type]', 'SELECT');
        body.set(q + '[option_code]', code);
        body.set(q + '[value_code]', (o.vc || [])[k] || '');
        body.set(q + '[value_name]', (o.vn || [])[k] || '');
        body.set(q + '[option_name]', (o.on || [])[k] || '');
      });
      body.set(p + '[price]', String(o.up || 0));
      body.set(p + '[count]', String(o.cnt || 1));
      body.set(p + '[require]', o.req ? 'true' : 'false');
      body.append(p + '[sku_no][]', '');
      body.set(p + '[use_stock]', 'false');
      body.set(p + '[stock]', '0');
      body.set(p + '[stock_un_limit]', 'false');
      body.set(p + '[option_mix_type]', 'SINGLE');
    });
    body.set('orderCount', String(cartCarryCount(baseCount) || 0));
    body.set('deliv_type', 'parcel');
    body.set('deliv_pay_type', 'price');
    body.set('deliv_country', 'KR');
    body.set('shipping_template_code', item.tpl || '');
    return fetch('/shop/add_cart.cm', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' },
      body: body.toString()
    }).then(function(r) {
      if (!r.ok) { throw new Error('cart_restore_http_' + r.status); }
      return true;
    });
  }

  function restoreGuestCartCarry(data, attempt) {
    attempt = attempt || 1;
    var guestCounts = cartCarrySnapshotCounts(data);
    if (!Object.keys(guestCounts).length) {
      ydMark('guestCartCarry', false, '이관 스냅샷 형식 오류 — 스냅샷 보존');
      return Promise.resolve(false);
    }
    return cartCarryFetch().then(function(current) {
      var have = cartCarryPayloadCounts(current);
      var targets = cartCarryTargets(data, have);
      var jobs = [];
      (data.items || []).forEach(function(item) {
        var missing = (item.options || []).filter(function(o) { return !!o.dc; }).map(function(o) {
          var key = cartCarryOptionKey(item.prodIdx, o);
          var deficit = Math.max(0, cartCarryCount(targets[key]) - (cartCarryCount(have[key]) || 0));
          if (!deficit) { return null; }
          var copy = Object.assign({}, o);
          copy.cnt = deficit;
          have[key] = (cartCarryCount(have[key]) || 0) + deficit; /* 중복 행이 있어도 한 번만 목표까지 배정 */
          return copy;
        }).filter(function(o) { return !!o; });
        var baseKey = cartCarryOptionKey(item.prodIdx, null);
        var baseMissing = (item.options || []).some(function(o) { return !!o.dc; }) ? 0 :
          Math.max(0, cartCarryCount(targets[baseKey]) - (cartCarryCount(have[baseKey]) || 0));
        if (baseMissing) { have[baseKey] = (cartCarryCount(have[baseKey]) || 0) + baseMissing; }
        if (missing.length || baseMissing) {
          jobs.push(cartCarryAddItem(item, missing, baseMissing));
        }
      });
      return Promise.all(jobs).then(cartCarryFetch).then(function(readback) {
        return { readback: readback, targets: targets };
      });
    }).then(function(result) {
      var verified = cartCarryPayloadCounts(result.readback);
      var missingAfterWrite = Object.keys(result.targets).filter(function(key) {
        return (cartCarryCount(verified[key]) || 0) < cartCarryCount(result.targets[key]);
      });
      if (missingAfterWrite.length) { throw new Error('cart_restore_readback_missing_' + missingAfterWrite.length); }
      try { window.localStorage.removeItem(CART_CARRY_KEY); } catch (err) {}
      ydMark('guestCartCarry', true, '게스트 장바구니 상품·옵션·수량 이관 후 재조회 확인');
      ydTrace('게스트 장바구니 이관 확증 완료 ' + Object.keys(result.targets).length + '개 항목');
      if (/^\/shop_cart/.test(window.location.pathname)) { window.location.reload(); }
      return true;
    }).catch(function(err) {
      if (attempt < 2) {
        return new Promise(function(resolve) { window.setTimeout(resolve, 500); })
          .then(function() { return restoreGuestCartCarry(data, attempt + 1); });
      }
      ydMark('guestCartCarry', false, '이관 재조회 실패 — 스냅샷 보존');
      ydTrace('게스트 장바구니 이관 실패: ' + String(err && err.message || err).slice(0, 60));
      return false;
    });
  }

  function bindGuestCartCarry() {
    if (IS_IFRAME) { return; }
    var path = window.location.pathname || '';
    var restoreStarted = false;
    var restoreWatch = null;
    var beginRestoreWatch = function() {
      var began = Date.now();
      var tryRestore = function() {
        var fresh = cartCarryReadFresh();
        if (!fresh) {
          if (restoreWatch) { window.clearInterval(restoreWatch); }
          return true;
        }
        if (!cartCarryMemberReady()) { return false; }
        if (restoreStarted) { return true; }
        restoreStarted = true;
        if (restoreWatch) { window.clearInterval(restoreWatch); }
        window.__ydCartCarryRestoreReady = restoreGuestCartCarry(fresh, 1);
        return true;
      };
      if (tryRestore()) { return; }
      restoreWatch = window.setInterval(function() {
        if (tryRestore()) { return; }
        if (Date.now() - began >= 60000) {
          window.clearInterval(restoreWatch);
          ydMark('guestCartCarry', false, '회원 전환 미확인 — 스냅샷 보존');
        }
      }, 500);
      window.__ydCartCarryRestoreWatch = restoreWatch;
    };
    if (/^\/login|^\/site_join|^\/oauth/.test(path)) {
      /* 로그인 페이지에는 .member-info.guest가 없을 수 있으므로 DOM 게스트 판정으로 조기 종료하지 않는다. */
      window.__ydCarryReady = captureGuestCartCarry();
      window.__ydCarryReady.then(beginRestoreWatch);
      return;
    }
    var data = cartCarryReadFresh();
    if (!data) { return; }
    beginRestoreWatch();
  }

  /* ═══ 온사이트 팝업 엔진 v1 (2026-08-26 · 검토용 시안 — 대표 승인 전 미배포) ═══
     발화 규칙: 카드 팝업은 세션당 1개 + 팝업별 24시간 재노출 금지(토스트는 캡 제외).
     계측: GA4 dataLayer 이벤트 yd_pop_view / yd_pop_click / yd_pop_close (popup_id 포함).
     검토 훅: 콘솔에서 YD_POPUP_TEST('signup_dwell'|'exit_cart'|'checkout_stall'|'signup_welcome') — 캡 무시 강제 렌더. */
  const POPUP_RULES = {
    sessionKey: 'yd_pop_session_shown',
    lastPrefix: 'yd_pop_last_',
    cooldownMs: 24 * 60 * 60 * 1000
  };
  /* 부스터 발화 대기: 상품 목록·상세 진입 후 30초 (2026-08-31 대표 지시) → 2분 30초 (2026-10-02 대표 지시: "너무 빨리 나와 2분 정도 늦춰").
     매거진·가이드 등 콘텐츠 문맥에서는 발화하지 않고 구매 탐색 문맥에서만 센다.
     시작 시각은 이번 방문(탭 세션)에서 처음 상품을 본 때 — 페이지를 옮겨도 0초로 돌아가지 않는다(yd_boost_t0). */
  const BOOST_FIRE_AFTER_MS = 150 * 1000;
  const BOOST_PENDING_TTL_MS = 10 * 60 * 1000;
  /* 가입 팝업 체류 조건: 20초→40초 (2026-08-28 대표 지시) */
  const SIGNUP_DWELL_MS = 40 * 1000;
  /* 단일 팝업 체제(8/28 대표 승인): 가입 팝업 OFF — 부스터(합계 프레임)가 가입 유도까지 겸한다 */
  const SIGNUP_POPUP_ENABLED = false;

  function isMagazinePage() {
    return /^\/magazine(?:\/|$)/i.test(location.pathname || '');
  }

  function isProductListPage() {
    if (isMagazinePage() || isProductDetailPage()) return false;
    return !!qs('.shop-item._shop_item[data-product-properties], .shop-item[data-product-properties], a[href*="/shop_view"]');
  }

  function boostSurface() {
    if (isMagazinePage()) return '';
    if (isProductDetailPage()) return 'product_detail';
    if (isProductListPage()) return 'product_list';
    return '';
  }

  function popTrack(name, popupId, extra) {
    try {
      const params = Object.assign({ popup_id: popupId, page_path: location.pathname }, extra || {});
      if (typeof window.gtag === 'function') {
        window.gtag('event', name, params);
      } else {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push(Object.assign({ event: name }, params));
      }
    } catch (err) {}
  }

  function popCapOk(id) {
    try {
      if (window.sessionStorage.getItem(POPUP_RULES.sessionKey)) return false;
      const last = Number(window.localStorage.getItem(POPUP_RULES.lastPrefix + id) || 0);
      if (last && Date.now() - last < POPUP_RULES.cooldownMs) return false;
    } catch (err) {}
    return true;
  }

  function popMarkShown(id) {
    try {
      window.sessionStorage.setItem(POPUP_RULES.sessionKey, id);
      window.localStorage.setItem(POPUP_RULES.lastPrefix + id, String(Date.now()));
    } catch (err) {}
  }

  function popEscapeHtml(text) {
    return String(text).replace(/[&<>"]/g, function(ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
    });
  }

  function popShowCard(def, opts) {
    opts = opts || {};
    if (qs('.yd-pop-wrap')) return null;
    if (!opts.force) {
      if (def.capExempt) {
        /* 세션당 1개 캡 예외(부스터·결제정체) — 수령 이력(claimedKey)·24h 캡·총 노출 캡(seenCapKey) */
        try {
          if (def.claimedKey && window.localStorage.getItem(def.claimedKey)) return null;
          if (def.seenCapKey && Number(window.localStorage.getItem(def.seenCapKey) || 0) >= (def.seenCapMax || 3)) return null;
          const last = Number(window.localStorage.getItem(POPUP_RULES.lastPrefix + def.id) || 0);
          if (last && Date.now() - last < POPUP_RULES.cooldownMs) return null;
          window.localStorage.setItem(POPUP_RULES.lastPrefix + def.id, String(Date.now()));
          if (def.seenCapKey) window.localStorage.setItem(def.seenCapKey, String(Number(window.localStorage.getItem(def.seenCapKey) || 0) + 1));
        } catch (err) {}
      } else {
        if (!popCapOk(def.id)) return null;
        popMarkShown(def.id);
      }
    }
    const dim = document.createElement('div');
    dim.className = 'yd-pop-dim';
    const wrap = document.createElement('div');
    wrap.className = 'yd-pop-wrap';
    const card = document.createElement('div');
    card.className = 'yd-pop-card';
    let html = '<button type="button" class="yd-pop-x" aria-label="닫기">✕</button>';
    if (def.mediaHtml) html += '<div class="yd-pop-media">' + def.mediaHtml + '</div>';
    html += def.bodyHtml ||
      ('<div class="yd-pop-body"><p class="yd-pop-title">' + def.titleHtml + '</p>' +
      '<p class="yd-pop-desc">' + def.descHtml + '</p></div>');
    html +=
      '<button type="button" class="yd-pop-cta' + (def.ctaKakao ? ' yd-pop-kakao' : '') + (def.ctaRed ? ' yd-pop-red' : '') + '">' + popEscapeHtml(def.ctaLabel) + '</button>' +
      '<button type="button" class="yd-pop-later">' + popEscapeHtml(def.laterLabel || '다음에 볼게요') + '</button>';
    card.innerHTML = html;
    wrap.appendChild(card);
    document.body.appendChild(dim);
    document.body.appendChild(wrap);
    requestAnimationFrame(function() {
      dim.classList.add('yd-pop-on');
      card.classList.add('yd-pop-on');
    });
    if (!opts.silent) {
      popTrack('yd_pop_view', def.id, def.trackParams);
      /* 팝업 간격 리셋 기준: 어떤 카드든 뜨면 부스터 카운트는 그 시점부터 다시 센다. */
      try { window.sessionStorage.setItem('yd_last_card_at', String(Date.now())); } catch (err) {}
    }

    function close(reason) {
      if (!opts.silent) popTrack(reason === 'cta' ? 'yd_pop_click' : 'yd_pop_close', def.id, def.trackParams);
      dim.classList.remove('yd-pop-on');
      card.classList.remove('yd-pop-on');
      window.setTimeout(function() {
        try { dim.remove(); wrap.remove(); } catch (err) {}
      }, 320);
    }
    qs('.yd-pop-x', card).addEventListener('click', function() { close('x'); });
    qs('.yd-pop-later', card).addEventListener('click', function() { close('later'); });
    dim.addEventListener('click', function() { close('dim'); });
    qs('.yd-pop-cta', card).addEventListener('click', function() {
      /* 전환 귀속: 클릭한 팝업 id를 30분 기록 — 가입/쿠폰발급/구매 완료 시 yd_pop_convert로 연결 */
      if (!opts.silent) {
        try { window.localStorage.setItem('yd_pop_attrib', JSON.stringify({ id: def.id, at: Date.now() })); } catch (err) {}
      }
      close('cta');
      if (typeof def.onCta === 'function') def.onCta();
    });
    return card;
  }

  function popShowToast(def) {
    if (qs('.yd-pop-toast')) return null;
    const toast = document.createElement('div');
    toast.className = 'yd-pop-toast';
    toast.innerHTML = def.bodyHtml;
    document.body.appendChild(toast);
    requestAnimationFrame(function() { toast.classList.add('yd-pop-on'); });
    popTrack('yd_pop_view', def.id);
    window.setTimeout(function() {
      toast.classList.remove('yd-pop-on');
      window.setTimeout(function() { try { toast.remove(); } catch (err) {} }, 350);
    }, def.durationMs || 6000);
    return toast;
  }

  /* 팝업 정의 4종 — id는 계측 popup_id와 동일 */
  const POPUP_DEFS = {
    /* #1 비회원 상세페이지 40초 체류 → 가입 쿠폰팩 */
    signup_dwell: function() {
      return {
        id: 'signup_dwell',
        bodyHtml:
          '<div class="yd-pop-body">' +
          '<p class="yd-pop-kicker">신규회원 웰컴 혜택</p>' +
          '<p class="yd-pop-amount">가입하면 <strong>18,000원</strong><br>쿠폰팩을 바로 드려요</p>' +
          '<div class="yd-pop-chips"><span>1,000원</span><span>2,000원</span><span>3,000원</span><span>4,000원</span><span>8,000원</span></div>' +
          '<p class="yd-pop-desc">카카오로 3초 가입, 쿠폰은 즉시 지급돼요<br>첫 주문부터 바로 쓸 수 있어요</p>' +
          '</div>',
        ctaLabel: '3초 회원가입하고 쿠폰 받기',
        ctaKakao: true,
        laterLabel: '괜찮아요, 더 둘러볼게요',
        onCta: function() {
          /* 가입 복귀 시 장바구니 랜딩 + 웰컴 토스트까지 잇는다 (2026-08-26 결함 수리:
             yd_pay_resume 없이는 가입 후 랜딩·토스트 체인이 끊겼음) */
          try {
            window.localStorage.setItem('yd_kakao_direct', String(Date.now()));
            window.localStorage.setItem('yd_pay_resume', String(Date.now()));
          } catch (err) {}
          try { (window.top || window).location.href = '/login'; }
          catch (err) { window.location.href = '/login'; }
        }
      };
    },
    /* #2 첫구매 응원 부스터 (2026-08-26 대표 확정)
       대상: 미회원 + 신규가입 세션 회원(구매이력 없는 층 근사 — 클라이언트에서 구매이력 조회 불가).
       발동: 상품 목록·상세 첫 진입 후 2분 30초 미구매(10/2 30초→2분 30초, 매거진·콘텐츠 문맥 제외).
       쿠폰: [첫구매 응원] 2,000원 시크릿 다운로드(1인 1회·1일 만료·도매 9종 제외·중복사용 가능). */
    first_buy_boost: function(triggerSurface) {
      /* 노출 3회 캡(8/28 대표 확정): 1·2회차 = E안, 3회차(마지막) = D안 합계 프레임, 이후 미노출 */
      let seen = 0;
      try { seen = Number(window.localStorage.getItem('yd_boost_seen_count') || 0); } catch (err) {}
      const finalRound = seen >= 2;
      /* 본체 = U1 긴급성 디자인(8/28 대표 선택): "오늘 지나면 사라져요" 헤드 — 3회차는 마지막 안내 킥커 */
      const bodyU1 = function(kicker) {
        return '<div class="yd-pop-body" style="padding-top:30px;">' +
          '<p class="yd-sc-line" style="font-size:15px;color:#8A8378;">' + kicker + '</p>' +
          '<p class="yd-sc-num" style="font-size:44px;">2,000원</p>' +
          '<p class="yd-pop-title" style="font-size:21px;margin:2px 0 4px;"><span style="color:#E60000;">오늘 지나면 사라져요</span></p>' +
          '<p class="yd-sc-sub">지금 받으면 첫 주문에 바로 사용</p></div>';
      };
      const bodyE = bodyU1('첫 주문 응원 쿠폰');
      const bodyFinal = bodyU1('오늘이 마지막 안내예요');
      return {
        id: 'first_buy_boost',
        capExempt: true,
        seenCapKey: 'yd_boost_seen_count',
        seenCapMax: 3,
        trackParams: {
          trigger_surface: triggerSurface || 'preview',
          trigger_delay_seconds: Math.round(BOOST_FIRE_AFTER_MS / 1000)
        },
        bodyHtml: finalRound ? bodyFinal : bodyE,
        ctaLabel: '2,000원 바로 받기',
        ctaRed: true,
        laterLabel: '괜찮아요',
        onCta: function() {
          /* 클릭은 수령 완료가 아니다. 발급 대기만 남기고 쿠폰함 확인 성공 뒤에만 완료 처리한다. */
          try {
            window.localStorage.setItem('yd_boost_pending', JSON.stringify({
              at: Date.now(), popup_id: 'first_buy_boost'
            }));
            window.localStorage.removeItem('yd_boost_claimed');
          } catch (err) {}
          if (isGuestUser()) {
            /* 비회원: 쿠폰 링크 직행 — imweb이 /login?back_url=쿠폰링크로 보내고(실측),
               yd_kakao_direct가 카카오 버튼 자동 클릭 → 가입 후 back_url 복귀로 자동 발급.
               yd_boost_pending은 back_url이 유실되는 경로의 백업 체인. */
            try {
              window.localStorage.setItem('yd_kakao_direct', String(Date.now()));
              window.localStorage.removeItem('yd_pay_resume');
            } catch (err) {}
            try { (window.top || window).location.href = CONFIG.BOOST_COUPON_URL; }
            catch (err) { window.location.href = CONFIG.BOOST_COUPON_URL; }
            return;
          }
          try { (window.top || window).location.href = CONFIG.BOOST_COUPON_URL; }
          catch (err) { window.location.href = CONFIG.BOOST_COUPON_URL; }
        }
      };
    },
    /* ── 부스터 디자인 시안 4종(검토용 임시) ── */
    boost_a: function() { /* A. 쿠폰 티켓 실물감 */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body"><p class="yd-pop-kicker">잠깐! 첫 주문 응원 쿠폰이 나왔어요</p>' +
          '<div class="yd-bt-wrap"><div class="yd-bt-amt"><b>2,000원</b><span>COUPON</span></div>' +
          '<div class="yd-bt-body"><div class="t">지금 받으면<br>바로 쓸 수 있어요</div>' +
          '<div class="d">웰컴 쿠폰팩과 중복 사용 · 오늘 하루만</div></div></div></div>',
        ctaLabel: '2,000원 바로 받기', laterLabel: '괜찮아요', onCta: function() {} };
    },
    boost_b: function() { /* B. 브랜드 올리브 헤더 */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body"><div class="yd-ol-head">윤식단이 첫 끼니를 응원해요 <em>+2,000원</em></div>' +
          '<p class="yd-pop-amount">고민되는 지금,<br><strong>2,000원</strong> 더 아껴드릴게요</p>' +
          '<p class="yd-pop-desc">웰컴 쿠폰팩과 함께 쓸 수 있어요<br>이 쿠폰은 <strong>오늘 하루만</strong> 살아있어요</p></div>',
        ctaLabel: '2,000원 바로 받기', laterLabel: '괜찮아요', onCta: function() {} };
    },
    boost_c: function() { /* C. 미니멀 금액 초강조 */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body" style="padding-top:30px;">' +
          '<p style="font-size:44px;font-weight:900;color:#E60000;line-height:1;margin:0 0 10px;">2,000원</p>' +
          '<p class="yd-pop-title" style="font-size:16px;">첫 주문 응원 쿠폰, 지금 발급 되었습니다</p>' +
          '<p class="yd-pop-desc">오늘 하루만 · 웰컴 쿠폰팩과 중복 사용</p></div>',
        ctaLabel: '2,000원 바로 받기', laterLabel: '괜찮아요', onCta: function() {} };
    },
    boost_d: function() { /* D. 웰컴팩 스택(합계 강조) */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body"><p class="yd-pop-kicker">첫 주문 혜택 합계</p>' +
          '<div class="yd-stack"><span class="chip">웰컴팩 18,000원</span><span class="plus">+</span><span class="chip red">2,000원</span></div>' +
          '<p class="yd-pop-amount">오늘은 총 <strong>20,000원</strong><br>아끼고 시작할 수 있어요</p>' +
          '<p class="yd-pop-desc">추가 2,000원은 <strong>오늘 하루만</strong> 받을 수 있어요</p></div>',
        ctaLabel: '2,000원 바로 받기', laterLabel: '괜찮아요', onCta: function() {} };
    },

    /* ── 긴급성 시안 3종(8/28 "오늘만 1도 안 느껴짐" 피드백) — 미리보기 전용 ── */
    pop_u1: function() { /* U1. 사라져요 헤드라인 */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body" style="padding-top:30px;">' +
          '<p class="yd-sc-line" style="font-size:15px;color:#8A8378;">첫 주문 응원 쿠폰</p>' +
          '<p class="yd-sc-num" style="font-size:44px;">2,000원</p>' +
          '<p class="yd-pop-title" style="font-size:21px;margin:2px 0 4px;"><span style="color:#E60000;">오늘 지나면 사라져요</span></p>' +
          '<p class="yd-sc-sub">지금 받으면 첫 주문에 바로 사용</p></div>',
        ctaLabel: '2,000원 바로 받기', laterLabel: '괜찮아요', onCta: function() {} };
    },
    pop_u2: function() { /* U2. 마감 스트립 + 합계 */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body">' +
          '<div style="margin:-20px -20px 16px;background:#E60000;color:#fff;font-weight:900;font-size:16px;padding:12px;border-radius:20px 20px 0 0;letter-spacing:.02em;">⏰ 오늘 밤 12시 마감</div>' +
          '<p class="yd-sc-num" style="font-size:46px;">2,000원</p>' +
          '<p class="yd-sc-line">가입하면 웰컴팩 18,000원까지 함께</p>' +
          '<p class="yd-sc-sub">내일이면 받을 수 없어요</p></div>',
        ctaLabel: '2,000원 바로 받기', laterLabel: '괜찮아요', onCta: function() {} };
    },
    pop_u3: function() { /* U3. TODAY ONLY 스탬프 + 티켓 */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body" style="padding-top:34px;position:relative;">' +
          '<div style="position:absolute;top:8px;right:6px;transform:rotate(8deg);border:3px solid #E60000;color:#E60000;font-weight:900;font-size:14px;border-radius:9px;padding:4px 10px;letter-spacing:.05em;background:rgba(255,255,255,.75);">TODAY ONLY</div>' +
          '<div class="yd-sc-ticket"><div class="n">2,000원</div><div class="l">오늘 밤 12시에 사라져요</div></div>' +
          '<p class="yd-sc-sub" style="margin-top:12px;">첫 주문 응원 쿠폰 · 웰컴팩과 중복 사용</p></div>',
        ctaLabel: '2,000원 바로 받기', laterLabel: '괜찮아요', onCta: function() {} };
    },

    /* ── 스캔형 시안 4종(8/28 "읽지 않고 본다") — 미리보기 전용 ── */
    pop_a: function() { /* A. 초미니멀 — 숫자 하나 */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body" style="padding-top:34px;">' +
          '<p class="yd-sc-num">20,000<small>원</small></p>' +
          '<p class="yd-sc-line">가입하면 바로 드려요</p>' +
          '<p class="yd-sc-sub">첫 주문 쿠폰팩 · 오늘 하루</p></div>',
        ctaLabel: '2,000원 바로 받기', laterLabel: '괜찮아요', onCta: function() {} };
    },
    pop_b: function() { /* B. 쿠폰 티켓 원샷 — 그림이 전부 */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body" style="padding-top:30px;">' +
          '<div class="yd-sc-ticket"><div class="n">20,000원</div><div class="l">첫 주문 쿠폰팩 · 오늘 가입 시</div></div>' +
          '<p class="yd-sc-sub" style="margin-top:12px;">3초 카카오 가입으로 즉시 지급</p></div>',
        ctaLabel: '쿠폰 받고 시작하기', laterLabel: '괜찮아요', onCta: function() {} };
    },
    pop_c: function() { /* C. 옐로 임팩트 — 카카오 톤 */
      return { id: 'first_buy_boost', capExempt: true,
        bodyHtml: '<div class="yd-pop-body">' +
          '<div class="yd-sc-yellow"><div class="n">20,000원</div><div class="l">3초 가입하면 끝</div></div>' +
          '<p class="yd-sc-sub" style="margin-top:14px;">첫 주문 쿠폰팩 · 오늘 하루만</p></div>',
        ctaLabel: '2,000원 바로 받기', ctaKakao: true, laterLabel: '괜찮아요', onCta: function() {} };
    },
    pop_d: function() { /* D. 수식 한 줄 — 스택 미니 */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body" style="padding-top:30px;">' +
          '<p class="yd-sc-eq">18,000 + 2,000 =</p>' +
          '<p class="yd-sc-num">20,000<small>원</small></p>' +
          '<p class="yd-sc-line">오늘 가입하면 전부 드려요</p></div>',
        ctaLabel: '쿠폰 받고 시작하기', laterLabel: '괜찮아요', onCta: function() {} };
    },

    boost_e: function() { /* E. 현재본 카피 + A안 쿠폰 티켓 결합 (8/28 대표 지시) */
      return { id: 'first_buy_boost', capExempt: true, ctaRed: true,
        bodyHtml: '<div class="yd-pop-body"><p class="yd-pop-kicker">첫 구매 응원 쿠폰</p>' +
          '<p class="yd-pop-amount">첫 주문 응원 <strong>2,000원</strong><br>발급 되었습니다!</p>' +
          '<div class="yd-bt-wrap"><div class="yd-bt-amt"><b>2,000원</b><span>COUPON</span></div>' +
          '<div class="yd-bt-body"><div class="t">지금 받으면<br>바로 쓸 수 있어요</div>' +
          '<div class="d">웰컴 쿠폰팩과 중복 사용 · 오늘 하루만</div></div></div></div>',
        ctaLabel: '2,000원 바로 받기', laterLabel: '괜찮아요', onCta: function() {} };
    },

    /* #3 이탈 직전(exit intent) + 장바구니에 상품 있음 */
    exit_cart: function(cartInfo) {
      const count = cartInfo && cartInfo.count ? cartInfo.count : 0;
      const price = cartInfo && cartInfo.price ? Number(cartInfo.price).toLocaleString('ko-KR') + '원' : '';
      const ship = formatDate(getNextShipDate(new Date()));
      return {
        id: 'exit_cart',
        titleHtml: '장바구니에 담아둔 상품,<br>그냥 두고 가시게요?',
        descHtml: (count ? '담아둔 상품 <strong>' + count + '개</strong>' + (price ? ' · ' + price : '') + '<br>' : '') +
          '지금 주문하면 <strong>' + popEscapeHtml(ship) + '</strong> 바로 출발해요',
        ctaLabel: '장바구니 확인하기',
        laterLabel: '다음에 주문할게요',
        onCta: function() {
          try { (window.top || window).location.href = '/shop_cart'; }
          catch (err) { window.location.href = '/shop_cart'; }
        }
      };
    },
    /* #4 결제 페이지 60초 정체 → 배송 마감 안내 */
    checkout_stall: function() {
      const ship = formatDate(getNextShipDate(new Date()));
      return {
        id: 'checkout_stall',
        capExempt: true,
        titleHtml: '결제하다 막히는 부분이 있으세요?',
        descHtml: '지금 결제를 완료하면<br><strong>' + popEscapeHtml(ship) + ' 출발</strong>로 가장 빨리 받아보세요<br>궁금한 건 카카오톡으로 바로 물어보셔도 돼요',
        ctaLabel: '이어서 결제하기',
        laterLabel: '카카오톡으로 문의하기',
        onCta: function() {}
      };
    },
    /* #5 배송비 쿠폰 A/B (2026-09-09 대표 승인): 장바구니 합계 6만~9만 구간 A그룹에만 노출.
       9만 무료배송 문턱은 그대로 두고 쿠폰(6만 이상·단독사용·발급 후 2일)으로만 배송비를 보전한다.
       부스터 2,000원과의 중복은 쿠폰 자체의 단독사용 설정이 결제 단계에서 차단한다. */
    ship_saver: function(info) {
      const total = info && info.total ? Number(info.total).toLocaleString('ko-KR') + '원' : '';
      return {
        id: 'ship_saver',
        capExempt: true,
        claimedKey: 'yd_ship_claimed',
        seenCapKey: 'yd_ship_seen_count',
        seenCapMax: 3,
        trackParams: { ab_group: 'A', cart_total: info && info.total ? Number(info.total) : 0 },
        bodyHtml: '<div class="yd-pop-body"><p class="yd-pop-kicker">지금 담긴 주문' + (total ? ' ' + popEscapeHtml(total) : '') + '</p>' +
          '<div class="yd-bt-wrap"><div class="yd-bt-amt"><b style="font-size:19px;line-height:1.2;">배송비<br>0원</b><span>COUPON</span></div>' +
          '<div class="yd-bt-body"><div class="t">이 주문 배송비,<br>저희가 낼게요</div>' +
          '<div class="d">6만원 이상 주문 전용 · 발급 후 2일<br>다른 쿠폰과 중복 사용은 안 돼요</div></div></div></div>',
        ctaLabel: '배송비 무료 쿠폰 받기',
        ctaRed: true,
        laterLabel: '괜찮아요',
        onCta: function() {
          /* 클릭은 수령 완료가 아니다(부스터와 동일 계약). 발급 대기만 남기고
             쿠폰함 확인 성공 뒤에만 yd_ship_claimed를 기록한다. */
          try {
            window.localStorage.setItem('yd_ship_pending', JSON.stringify({ at: Date.now(), popup_id: 'ship_saver' }));
            window.localStorage.removeItem('yd_ship_claimed');
          } catch (err) {}
          if (isGuestUser()) {
            try {
              window.localStorage.setItem('yd_kakao_direct', String(Date.now()));
              window.localStorage.removeItem('yd_pay_resume');
            } catch (err) {}
          }
          try { (window.top || window).location.href = CONFIG.SHIP_COUPON_URL; }
          catch (err) { window.location.href = CONFIG.SHIP_COUPON_URL; }
        }
      };
    }
  };

  const EXIT_CART_POPUP_ENABLED = false; /* ③ 이탈 리마인드 — 대표 결정 대기(코드는 유지) */
  /* 배송비 쿠폰 A/B(ship_saver) 종료 (2026-09-30 대표 지시): BigQuery 판정 — 7일 구매 A 75.7% vs B 76.0% 무차이,
     9만↑ 주문 비중 A 10.7% vs B 22.0%, 사용자당 공헌이익 약 −750원. 장바구니 무장·A/B 배정·hit 기록을 끈다.
     이미 받은 쿠폰의 결제 사용은 아임웹 네이티브라 영향 없음. 재개하려면 true로 바꾸고 아임웹 쿠폰 발급도 재개. */
  const SHIP_COUPON_POPUP_ENABLED = false;

  /* CTA 클릭 뒤의 목표 행동은 실제 확인된 지점에서만 전환으로 기록한다. */
  function popConvert(action) {
    try {
      const raw = window.localStorage.getItem('yd_pop_attrib');
      if (!raw) return;
      const a = JSON.parse(raw);
      if (!a || !a.id || Date.now() - Number(a.at) > 30 * 60 * 1000) {
        window.localStorage.removeItem('yd_pop_attrib');
        return;
      }
      const doneKey = 'done_' + action;
      if (a[doneKey]) return;
      a[doneKey] = 1;
      window.localStorage.setItem('yd_pop_attrib', JSON.stringify(a));
      ydGaEvent('yd_pop_convert', { popup_id: a.id, convert_action: action, page_path: location.pathname });
      if (action === 'purchase') window.localStorage.removeItem('yd_pop_attrib');
    } catch (err) {}
  }

  /* 매거진 방문 뒤 상품 탐색으로 이어진 첫 이동을 세션 단위로 집계한다.
     개인 식별값은 저장하지 않고 경로·이동 유형·경과 초만 GA4로 전송한다. */
  function bindMagazineJourney() {
    if (IS_IFRAME) return;
    const markerKey = 'yd_magazine_journey';
    const ttlMs = 30 * 60 * 1000;
    const readMarker = function() {
      try {
        const marker = JSON.parse(window.sessionStorage.getItem(markerKey) || 'null');
        if (!marker || !marker.at || Date.now() - Number(marker.at) >= ttlMs) {
          window.sessionStorage.removeItem(markerKey);
          return null;
        }
        return marker;
      } catch (err) { return null; }
    };
    const recordTransition = function(surface, destinationPath) {
      const marker = readMarker();
      if (!marker) return false;
      ydGaEvent(surface === 'product_detail' ? 'yd_magazine_to_product_detail' : 'yd_magazine_to_product_list', {
        source_path: marker.path || '/Magazine/',
        destination_path: destinationPath || location.pathname,
        destination_surface: surface,
        elapsed_seconds: Math.max(0, Math.round((Date.now() - Number(marker.at)) / 1000))
      });
      try { window.sessionStorage.removeItem(markerKey); } catch (err) {}
      return true;
    };

    if (isMagazinePage()) {
      try {
        window.sessionStorage.setItem(markerKey, JSON.stringify({
          at: Date.now(), path: location.pathname
        }));
      } catch (err) {}
      document.addEventListener('click', function(e) {
        const target = e.target && e.target.closest && e.target.closest(
          '[onclick*="openProdDetailFromShoppingList"], .shop-item._shop_item a, a[href*="/shop_view"]'
        );
        if (target) recordTransition('product_detail', '/shop_view/');
      }, true);
      ydMark('magazineJourney', true, '매거진 방문 — 상품 이동 대기');
      return;
    }

    let tries = 0;
    const detectDestination = function() {
      tries += 1;
      const surface = boostSurface();
      if (surface && recordTransition(surface, location.pathname)) {
        ydMark('magazineJourney', true, '매거진 → ' + surface + ' 이동 기록');
        return true;
      }
      return !readMarker() || tries >= 15;
    };
    if (detectDestination()) return;
    const timer = window.setInterval(function() {
      if (detectDestination()) window.clearInterval(timer);
    }, 1000);
  }

  /* ═══ 배송 휴무 안내 창 (2026-12-23 대표 지시 · 디자인 고정, 날짜 글만 CONFIG.HOLIDAYS대로 바뀜) ═══
     하루 한 번. 결제·로그인·가입·도매·자료 페이지와 상세 레이어(iframe) 안에서는 뜨지 않는다. 묶음의 마지막 재개일 0시가 지나면 스스로 멈춘다.
     확인용: ?yd_holiday=1 (하루 한 번 제한 무시·계측 제외) · &yd_now=2026-12-23T16:00 (그 시각 문구) */
  function holidayBack(g) { return ydDay(g.periods[g.periods.length - 1].back); }
  function holidayGroup(now, ahead) {
    return (CONFIG.HOLIDAYS || []).filter(function(g) { return now < holidayBack(g) && (ahead || now >= ydDay(g.show)); })[0];
  }

  function showHolidayNotice(g, now, silent) {
    if (qs('.yd-pop-wrap')) return false;
    const ship = getNextShipDate(now);
    const arrival = new Date(ship);
    arrival.setDate(arrival.getDate() + 1);
    const shipsToday = dayDiff(now, ship) === 0;
    const headline = dayDiff(now, arrival) === 1 ? '내일 도착 예정이에요' : formatDate(arrival) + ' 도착 예정이에요';
    /* 지난 휴무는 줄을 빼서 남은 일정만 보인다 */
    const rows = g.periods.filter(function(p) { return now < ydDay(p.back); }).map(function(p) {
      const off = formatDate(ydDay(p.off)) + (p.to === p.off ? '' : ' ~ ' + formatDate(ydDay(p.to)));
      return '<li><span>' + off + ' 휴무</span><b>' + formatDate(ydDay(p.back)) + ' 배송 재개</b></li>';
    }).join('');
    const dim = document.createElement('div');
    dim.className = 'yd-pop-dim';
    const wrap = document.createElement('div');
    wrap.className = 'yd-pop-wrap yd-hd-wrap';
    wrap.innerHTML = '<div class="yd-pop-card yd-hd-card" role="dialog" aria-modal="true" aria-label="배송 휴무 안내">' +
      '<button type="button" class="yd-pop-x" aria-label="닫기">✕</button>' +
      '<p class="yd-hd-kick">' + g.kick + '</p>' +
      '<p class="yd-hd-title">지금 주문하면<br>' + headline + '</p>' +
      '<p class="yd-hd-sub">' + (shipsToday ? '오늘 오후 3시까지 결제하신 주문 기준' : formatDate(ship) + '에 출발합니다') + '</p>' +
      '<ul class="yd-hd-rows">' + rows + '</ul>' +
      (g.note ? '<p class="yd-hd-note">' + g.note + '</p>' : '') +
      '<button type="button" class="yd-hd-ok">확인</button></div>';
    document.body.appendChild(dim);
    document.body.appendChild(wrap);
    const card = qs('.yd-hd-card', wrap);
    requestAnimationFrame(function() { dim.classList.add('yd-pop-on'); card.classList.add('yd-pop-on'); });
    if (!silent) popTrack('yd_pop_view', g.track);
    function close() {
      if (!silent) popTrack('yd_pop_close', g.track);
      dim.classList.remove('yd-pop-on');
      card.classList.remove('yd-pop-on');
      window.setTimeout(function() { dim.remove(); wrap.remove(); }, 320);
    }
    dim.addEventListener('click', close);
    qs('.yd-pop-x', card).addEventListener('click', close);
    qs('.yd-hd-ok', card).addEventListener('click', close);
    return true;
  }

  function bindHolidayNotice() {
    if (IS_IFRAME) return;
    const preview = /[?&]yd_holiday=1(?:&|$)/.test(location.search);
    const q = preview && location.search.match(/[?&]yd_now=([0-9T:-]+)/);
    const g = holidayGroup(q ? new Date(q[1]) : new Date(), preview);
    if (!g) return;
    if (!preview) {
      if (isWholesalePage() || isLeadMagnetPage()) return;
      if (/payment|login|join|find_|mypage/i.test(location.pathname)) return;
      const stamp = new Date().toDateString();
      try { if (window.localStorage.getItem(g.key) === stamp) return; } catch (err) {}
    }
    window.setTimeout(function() {
      if (!showHolidayNotice(g, q ? new Date(q[1]) : new Date(), preview)) return;
      if (!preview) { try { window.localStorage.setItem(g.key, new Date().toDateString()); } catch (err) {} }
    }, 1200);
    ydMark('holidayNotice', true, preview ? '미리보기' : '무장');
  }

  function bindOnsitePopups() {
    if (IS_IFRAME) {
      /* 레이어(iframe) 상세: 팝업은 부모창이 그린다(z-index가 모달 위) — 여기선 조건 감지·릴레이만.
         2026-08-26 수리: 상세 대부분이 레이어로 열려 iframe 전체 제외 시 ①이 실사용에서 발화 안 하던 결함. */
      if (SIGNUP_POPUP_ENABLED && isProductDetailPage() && isGuestUser() && !isWholesalePage()) {
        let dwellMs = 0;
        let lastTick = Date.now();
        const relayTimer = window.setInterval(function() {
          const now = Date.now();
          if (document.visibilityState === 'visible') dwellMs += now - lastTick;
          lastTick = now;
          if (dwellMs >= SIGNUP_DWELL_MS) {
            window.clearInterval(relayTimer);
            try { window.parent.postMessage({ __yd_pop: true, id: 'signup_dwell' }, location.origin); } catch (err) {}
          }
        }, 1000);
        ydMark('onsitePopups', true, 'iframe: signup_dwell 릴레이 무장');
        return;
      }
      ydMark('onsitePopups', true, 'iframe 제외');
      return;
    }
    if (isWholesalePage()) { ydMark('onsitePopups', true, '도매몰 — 팝업 전체 제외'); return; }
    if (isLeadMagnetPage()) { ydMark('onsitePopups', true, '자료 페이지(/dm_guide) — 팝업 전체 제외(2026-10-21 대표 결정)'); return; }
    /* 구버전은 클릭만으로 영구 수령 표시를 남겼다. 신뢰할 수 없는 레거시 값을 폐기한다. */
    try {
      window.localStorage.removeItem('yd_boost_claimed');
      if (/\/shop_payment_complete/.test(location.pathname)) window.sessionStorage.setItem('yd_purchased', '1');
    } catch (err) {}

    /* 검토/QA 훅: 캡·조건 무시하고 강제 렌더 */
    window.YD_POPUP_TEST = function(id) {
      if (id === 'signup_welcome') {
        return popShowToast({
          id: 'signup_welcome',
          bodyHtml: '🎉 회원가입 완료!<br><span style="white-space:nowrap">쿠폰함에 <strong>18,000원 쿠폰팩</strong>이 들어왔어요</span>'
        });
      }
      if (id === 'exit_cart') return popShowCard(POPUP_DEFS.exit_cart({ count: 2, price: 41800 }), { force: true, silent: true });
      if (id === 'ship_saver') return popShowCard(POPUP_DEFS.ship_saver({ total: 74800 }), { force: true, silent: true });
      if (POPUP_DEFS[id]) return popShowCard(POPUP_DEFS[id](), { force: true, silent: true });
      console.warn('[YD] 알 수 없는 팝업 id: ' + id + ' (signup_dwell|exit_cart|checkout_stall|ship_saver|signup_welcome)');
      return null;
    };

    const armed = [];

    /* 지점 1: 구매 완료 */
    if (/\/shop_payment_complete/.test(location.pathname)) popConvert('purchase');

    /* 레이어(iframe) 상세에서 온 팝업 릴레이 수신 — 같은 오리진 + 화이트리스트만 */
    window.addEventListener('message', function(e) {
      try {
        if (e.origin !== location.origin) return;
        const d = e.data;
        if (!d || d.__yd_pop !== true) return;
        if (d.id !== 'signup_dwell') return;
        if (!SIGNUP_POPUP_ENABLED) return;
        if (!isGuestUser()) return;
        popShowCard(POPUP_DEFS.signup_dwell());
      } catch (err) {}
    });

    /* #7 가입 직후 장바구니 도착 토스트 — 세션 캡 제외(가입 보상 확인은 항상 보여준다) */
    if (pageIs('/shop_cart') && !isGuestUser()) {
      let welcomeRaw = null;
      try { welcomeRaw = window.localStorage.getItem('yd_pop_signup_welcome'); } catch (err) {}
      const welcomeAge = Date.now() - Number(welcomeRaw);
      if (welcomeRaw && welcomeAge >= 0 && welcomeAge < 10 * 60 * 1000) {
        try { window.localStorage.removeItem('yd_pop_signup_welcome'); } catch (err) {}
        /* 신규가입 확인: 쿠폰함에 [회원가입-첫구매](만료 3일)가 있으면 신규 — 기존 회원이
           팝업 경유 '로그인'만 한 경우의 "회원가입 완료" 오표기를 막는다. 조회 불능(error) 시엔 표시(fail-open). */
        ydReadCouponBox(function(text) {
          return text.indexOf('회원가입-첫구매') !== -1;
        }, function(matched, how) {
          const isNew = matched || how === 'error';
          if (!isNew) { ydMark('signupWelcomeToast', true, '기존 회원 로그인(' + how + ') — 토스트 생략'); return; }
          popConvert('signup');
          window.setTimeout(function() {
            popShowToast({
              id: 'signup_welcome',
              bodyHtml: '🎉 회원가입 완료!<br><span style="white-space:nowrap">쿠폰함에 <strong>18,000원 쿠폰팩</strong>이 들어왔어요</span>'
            });
          }, 400);
          /* 부스터는 상품 목록·상세에서만 발화한다. 장바구니에서는 웰컴 토스트만 표시한다. */
        });
        armed.push('signup_welcome');
      }
    }

    /* #4 결제 페이지 60초 정체 (키 입력 시 타이머 리셋 — 입력 중엔 정체가 아니다) */
    if (pageIs('/shop_payment')) {
      let stallTimer = null;
      const armStall = function() {
        if (stallTimer) window.clearTimeout(stallTimer);
        stallTimer = window.setTimeout(function() {
          const card = popShowCard(POPUP_DEFS.checkout_stall());
          if (card) {
            qs('.yd-pop-later', card).addEventListener('click', function() {
              try { window.open(CONFIG.KAKAO_CHAT_URL, '_blank'); } catch (err) {}
            });
          }
        }, 60000);
      };
      document.addEventListener('keydown', armStall, true);
      armStall();
      armed.push('checkout_stall');
    } else if (SIGNUP_POPUP_ENABLED && isProductDetailPage() && isGuestUser()) {
      /* #1 비회원 상세 40초 체류 (탭이 보이는 시간만 카운트) */
      let dwellMs = 0;
      let lastTick = Date.now();
      const dwellTimer = window.setInterval(function() {
        const now = Date.now();
        if (document.visibilityState === 'visible') dwellMs += now - lastTick;
        lastTick = now;
        if (dwellMs >= SIGNUP_DWELL_MS) {
          window.clearInterval(dwellTimer);
          popShowCard(POPUP_DEFS.signup_dwell());
        }
      }, 1000);
      armed.push('signup_dwell');
    }

    /* #5 배송비 쿠폰 A/B (2026-09-09): 장바구니 페이지 진입 5초 후, 합계(할인 반영)가
       6만 이상 ~ 9만 미만이면 A그룹에 무료배송 쿠폰 팝업. B그룹은 노출 없이 조건 충족만 기록. */
    if (SHIP_COUPON_POPUP_ENABLED && pageIs('/shop_cart')) {
      window.setTimeout(function() {
        fetch(CONFIG.CART_API, { credentials: 'same-origin' })
          .then(function(res) { return res.json(); })
          .then(function(data) {
            const sum = ((((data || {}).data) || {}).cart_price_summary) || {};
            const total = Math.max(0, (Number(sum.product_price) || 0) - (Number(sum.total_discount_price) || 0));
            if (!(total >= 60000 && total < CONFIG.FREE_SHIP_THRESHOLD)) return;
            const group = ydShipAbGroup();
            ydGaEvent('yd_ship_ab_hit', { ab_group: group, cart_total: total, page_path: location.pathname });
            if (group !== 'A') return;
            popShowCard(POPUP_DEFS.ship_saver({ total: total }));
          })
          .catch(function() {});
      }, 5000);
      armed.push('ship_saver');
    }

    /* #3 exit intent + 장바구니 있음 — 결제/장바구니 페이지 제외 전 페이지 */
    if (EXIT_CART_POPUP_ENABLED && !pageIs('/shop_payment') && !pageIs('/shop_cart')) {
      window.setTimeout(function() {
        fetch(CONFIG.CART_API, { credentials: 'same-origin' })
          .then(function(res) { return res.json(); })
          .then(function(data) {
            const count = Number((((data || {}).meta) || {}).total_normal_cart_item_count || 0);
            if (!count) return;
            const price = Number(((((data || {}).data) || {}).cart_price_summary || {}).product_price || 0);
            const fire = function() { popShowCard(POPUP_DEFS.exit_cart({ count: count, price: price })); };
            /* PC: 마우스가 화면 상단 밖으로 나갈 때(탭 닫기/주소창 이동 동작) */
            document.addEventListener('mouseout', function(e) {
              if (!e.relatedTarget && e.clientY <= 0) fire();
            });
            /* 모바일: 페이지 최상단 부근까지 빠르게 스크롤 업(뒤로가기 직전 패턴) */
            let lastY = window.scrollY;
            let lastT = Date.now();
            window.addEventListener('scroll', function() {
              const y = window.scrollY;
              const t = Date.now();
              if (lastY - y > 550 && t - lastT < 600 && y < 80) fire();
              lastY = y;
              lastT = t;
            }, { passive: true });
          })
          .catch(function() {});
      }, 5000);
      armed.push('exit_cart(armed-if-cart)');
    }

    /* #2 첫구매 응원 부스터 — 상품 목록·상세 첫 진입 후 2분 30초(방문 누적) + 미구매 + (비회원 || 신규가입 세션) */
    (function armBoost() {
      const surface = boostSurface();
      if (!surface) return;
      let verified = null, purchased = null, newMember = null;
      try {
        verified = window.sessionStorage.getItem('yd_boost_coupon_verified');
        purchased = window.sessionStorage.getItem('yd_purchased');
        newMember = window.localStorage.getItem('yd_new_member_session');
      } catch (err) {}
      if (newMember && Date.now() - Number(newMember) > 30 * 60 * 1000) newMember = null; /* 30분 TTL */
      if (verified || purchased) return;
      if (!isGuestUser() && !newMember) return; /* 기존 회원(구매이력 미상)에겐 노출 안 함 */
      let eligibleT0 = Date.now();
      try {
        const savedT0 = Number(window.sessionStorage.getItem('yd_boost_t0') || 0);
        if (savedT0 > 0 && savedT0 <= eligibleT0) eligibleT0 = savedT0;
        else window.sessionStorage.setItem('yd_boost_t0', String(eligibleT0));
      } catch (err) {}
      const boostCheck = function() {
        let bought = null, couponVerified = null, lastCard = 0;
        try {
          bought = window.sessionStorage.getItem('yd_purchased');
          couponVerified = window.sessionStorage.getItem('yd_boost_coupon_verified');
          lastCard = Number(window.sessionStorage.getItem('yd_last_card_at') || 0);
        } catch (err) {}
        if (bought || couponVerified || !boostSurface()) { window.clearInterval(boostTimer); return; }
        /* 다른 팝업이 떴다면 그 시점부터 다시 2분 30초를 센다. */
        const baseT = Math.max(eligibleT0, lastCard);
        if (Date.now() - baseT >= BOOST_FIRE_AFTER_MS) {
          if (qs('.yd-pop-wrap')) return; /* 다른 카드 표시 중 — 닫힌 뒤 다음 틱에 재시도 */
          const card = popShowCard(POPUP_DEFS.first_buy_boost(surface));
          if (card) window.clearInterval(boostTimer);
          else {
            /* 캡·이번 세션 수령 확인으로 거절된 경우만 종료(재시도 무의미) */
            let denied = false;
            try {
              denied = !!window.sessionStorage.getItem('yd_boost_coupon_verified') ||
                (Date.now() - Number(window.localStorage.getItem(POPUP_RULES.lastPrefix + 'first_buy_boost') || 0)) < POPUP_RULES.cooldownMs;
            } catch (err) {}
            if (denied) window.clearInterval(boostTimer);
          }
        }
      };
      const boostTimer = window.setInterval(boostCheck, 1000);
      window.setTimeout(boostCheck, 1000);
      armed.push('first_buy_boost(' + Math.round(BOOST_FIRE_AFTER_MS / 1000) + 's:' + surface + ')');
    })();

    /* 미리보기: ?yd_pop=<팝업id> — 캡·대상조건 무시 강제 렌더(계측 제외, 소유자 검수용) */
    const previewId = (location.search.match(/[?&]yd_pop=([a-z_]+)/) || [])[1];
    if (previewId) {
      window.setTimeout(function() { window.YD_POPUP_TEST(previewId); }, 1500);
      armed.push('preview:' + previewId);
    }

    ydMark('onsitePopups', true, '무장: ' + (armed.join(', ') || '없음'));
  }

  /* 쿠폰함 텍스트 확인: 이 사이트의 쿠폰함은 /shop_mypage/?m2=coupon — /mypage/coupon은 존재하지 않는
     경로라 홈으로 떨어져 어떤 문자열도 매칭되지 않았다(2026-09-02 실측, verified 0건의 원인).
     1차 fetch(서버 렌더 대응) 후 미매칭이면 숨김 iframe으로 렌더 완료까지 폴링(클라이언트 렌더 대응).
     done(matched, how): matched=match(text) 결과, how='fetch'|'iframe'|'error'. 정확히 1회 호출. */
  function ydReadCouponBox(match, done) {
    const COUPON_BOX_URL = '/shop_mypage/?m2=coupon';
    let finished = false;
    const finish = function(matched, how) {
      if (finished) return;
      finished = true;
      done(matched, how);
    };
    const readViaIframe = function() {
      if (finished) return;
      try {
        const frame = document.createElement('iframe');
        frame.src = COUPON_BOX_URL;
        frame.setAttribute('aria-hidden', 'true');
        frame.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:2px;height:2px;border:0;visibility:hidden;';
        const began = Date.now();
        const timer = window.setInterval(function() {
          let text = '';
          try { text = String((frame.contentDocument && frame.contentDocument.body && frame.contentDocument.body.textContent) || ''); } catch (err) {}
          const matched = match(text.replace(/\s+/g, ' '));
          if (matched || Date.now() - began > 9000) {
            window.clearInterval(timer);
            try { frame.remove(); } catch (err) {}
            finish(matched, 'iframe');
          }
        }, 400);
        document.body.appendChild(frame);
      } catch (err) { finish(false, 'error'); }
    };
    fetch(COUPON_BOX_URL, { credentials: 'same-origin', cache: 'no-store' })
      .then(function(res) {
        /* 홈(/)이나 로그인 스텁으로 떨어진 응답은 쿠폰함이 아니다 — iframe 경로로 넘긴다. */
        if (!res.ok || String(res.url || '').indexOf('shop_mypage') === -1) return null;
        return res.text();
      })
      .then(function(html) {
        const text = String(html || '').replace(/\s+/g, ' ');
        if (text && text.indexOf('mode=login') === -1 && match(text)) { finish(true, 'fetch'); return; }
        readViaIframe();
      })
      .catch(readViaIframe);
  }

  /* 배송비 쿠폰 A/B 그룹 배정: 브라우저당 1회 무작위 50% 고정. 저장 불가 환경은 A로 폴백. */
  function ydShipAbGroup() {
    try {
      let group = window.localStorage.getItem('yd_ship_ab');
      if (group !== 'A' && group !== 'B') {
        group = Math.random() < 0.5 ? 'A' : 'B';
        window.localStorage.setItem('yd_ship_ab', group);
        ydGaEvent('yd_ship_ab_assign', { ab_group: group, page_path: location.pathname });
      }
      return group;
    } catch (err) { return 'A'; }
  }

  /* 배송비 쿠폰 수령 확인: 쿠폰 링크 랜딩 복귀 시 쿠폰함 실재 확인 뒤에만 완료 처리(부스터와 동일 계약) */
  function bindShipCouponResume() {
    if (IS_IFRAME) return;
    let rawShip = null;
    try { rawShip = window.localStorage.getItem('yd_ship_pending'); } catch (err) {}
    if (!rawShip) return;
    /* A/B 종료 후: 남은 수령 대기 표식만 정리(쿠폰함 확인·전환 기록 없음) */
    if (!SHIP_COUPON_POPUP_ENABLED) {
      try { window.localStorage.removeItem('yd_ship_pending'); } catch (err) {}
      return;
    }
    let pendingShip = null;
    try { pendingShip = JSON.parse(rawShip); } catch (err) { pendingShip = { at: Number(rawShip) }; }
    const ageShip = Date.now() - Number((pendingShip || {}).at);
    if (!(ageShip >= 0 && ageShip < BOOST_PENDING_TTL_MS)) {
      try { window.localStorage.removeItem('yd_ship_pending'); } catch (err) {}
      return;
    }
    if (isGuestUser()) { ydMark('shipCouponResume', true, '비회원 — 가입 복귀 대기'); return; }
    if (!/[?&]coupon=/.test(location.search)) return;
    ydReadCouponBox(function(text) {
      return text.indexOf('무료배송 쿠폰 [60,000원 이상]') !== -1;
    }, function(matched, how) {
      if (matched) {
        try {
          window.localStorage.setItem('yd_ship_claimed', String(Date.now()));
          window.localStorage.removeItem('yd_ship_pending');
        } catch (err) {}
        popConvert('coupon_issued');
        ydGaEvent('yd_pop_coupon_verified', {
          popup_id: 'ship_saver', page_path: location.pathname, verify_channel: how
        });
        ydMark('shipCouponResume', true, '쿠폰함 확인 성공(' + how + ') — 수령 완료');
        return;
      }
      try { window.localStorage.removeItem('yd_ship_pending'); } catch (err) {}
      ydGaEvent('yd_pop_coupon_unverified', {
        popup_id: 'ship_saver', page_path: location.pathname, verify_channel: how
      });
      ydMark('shipCouponResume', false, '쿠폰함 미확인(' + how + ') — 수령 완료로 저장하지 않음');
    });
  }

  /* 부스터 경유 가입 복귀: 회원 확인 → 쿠폰 링크 → 쿠폰함 실재 확인 뒤에만 완료 처리 */
  function bindBoostCouponResume() {
    if (IS_IFRAME) return;
    let raw = null;
    try { raw = window.localStorage.getItem('yd_boost_pending'); } catch (err) {}
    if (!raw) return;
    let pending = null;
    try { pending = JSON.parse(raw); } catch (err) { pending = { at: Number(raw) }; }
    const age = Date.now() - Number((pending || {}).at);
    if (!(age >= 0 && age < BOOST_PENDING_TTL_MS)) {
      try { window.localStorage.removeItem('yd_boost_pending'); } catch (err) {}
      return;
    }
    if (isGuestUser()) { ydMark('boostCouponResume', true, '비회원 — 가입 복귀 대기'); return; }
    if (/[?&]coupon=/.test(location.search)) {
      ydReadCouponBox(function(text) {
        return text.indexOf('첫구매 응원') !== -1 && /2,?000\s*원/.test(text);
      }, function(matched, how) {
        if (matched) {
          try {
            window.sessionStorage.setItem('yd_boost_coupon_verified', String(Date.now()));
            window.localStorage.removeItem('yd_boost_pending');
            window.localStorage.removeItem('yd_boost_claimed');
          } catch (err) {}
          popConvert('coupon_issued');
          ydGaEvent('yd_pop_coupon_verified', {
            popup_id: 'first_buy_boost', page_path: location.pathname, verify_channel: how
          });
          ydMark('boostCouponResume', true, '쿠폰함 확인 성공(' + how + ') — 수령 완료');
          return;
        }
        try { window.localStorage.removeItem('yd_boost_pending'); } catch (err) {}
        ydGaEvent('yd_pop_coupon_unverified', {
          popup_id: 'first_buy_boost', page_path: location.pathname, verify_channel: how
        });
        ydMark('boostCouponResume', false, '쿠폰함 미확인(' + how + ') — 수령 완료로 저장하지 않음');
      });
      return;
    }
    ydMark('boostCouponResume', true, '가입 복귀 — 쿠폰 발급 랜딩 이동');
    ydTrace('부스터 재개 — 쿠폰 랜딩으로 이동');
    try { (window.top || window).location.href = CONFIG.BOOST_COUPON_URL; }
    catch (err) { window.location.href = CONFIG.BOOST_COUPON_URL; }
  }

  /* ═══ 상세페이지(레이어 포함) 행동 계측 → GA4 (2026-08-26 대표 지시) ═══
     GA4 기본 계측은 레이어(iframe) 상세 내부의 스크롤·클릭을 잡지 못한다 — 여기서 직접 심는다.
     - yd_detail_scroll : 스크롤 깊이 25/50/75/90% 최초 도달 시 1회씩 (depth)
     - yd_detail_dwell  : 탭이 실제로 보인 시간 10/30/60초 도달 시 1회씩 (seconds)
     - yd_detail_click  : 주요 버튼 클릭 — 옵션 보기/리뷰/장바구니/결제·주문/쿠폰 (element_label)
     공통 파라미터: product_idx, surface('layer'=팝업형 상세 | 'page'=직접 진입) */
  function ydGaEvent(name, params) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', name, params);
        return;
      }
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(Object.assign({ event: name }, params));
    } catch (err) {}
  }

  /* 레이어(iframe)에 GA 태그가 없을 때 부모 창이 대신 발사해 주는 릴레이.
     같은 오리진 + yd_ 접두 이벤트만 통과시킨다. */
  function bindGaRelay() {
    if (IS_IFRAME) return;
    window.addEventListener('message', function(e) {
      try {
        if (e.origin !== location.origin) return;
        const d = e.data;
        if (!d || d.__yd_ga !== true) return;
        if (!/^yd_[a-z0-9_]{1,40}$/.test(String(d.name || ''))) return;
        ydGaEvent(d.name, (d.params && typeof d.params === 'object') ? d.params : {});
      } catch (err) {}
    });
  }

  function bindDetailEngagement() {
    if (!isProductDetailPage()) return;
    const surface = IS_IFRAME ? 'layer' : 'page';
    const idx = (location.search.match(/[?&]idx=(\d+)/) || [])[1] || '';
    const base = { product_idx: idx, surface: surface };

    const send = function(name, extra) {
      const params = Object.assign({}, base, extra || {});
      const hasGa = (typeof window.gtag === 'function') || !!window.google_tag_manager;
      if (!hasGa && IS_IFRAME) {
        try { window.parent.postMessage({ __yd_ga: true, name: name, params: params }, location.origin); return; } catch (err) {}
      }
      ydGaEvent(name, params);
    };

    /* 스크롤 깊이 — 문서 기준, 임계값별 최초 1회 */
    const depthFired = {};
    let scrollQueued = false;
    const checkDepth = function() {
      scrollQueued = false;
      const doc = document.scrollingElement || document.documentElement;
      const total = doc.scrollHeight;
      if (!total || total <= doc.clientHeight) return;
      const depth = Math.round(((doc.scrollTop + doc.clientHeight) / total) * 100);
      [25, 50, 75, 90].forEach(function(th) {
        if (depth >= th && !depthFired[th]) {
          depthFired[th] = true;
          send('yd_detail_scroll', { depth: th });
        }
      });
    };
    window.addEventListener('scroll', function() {
      if (scrollQueued) return;
      scrollQueued = true;
      window.requestAnimationFrame(checkDepth);
    }, { passive: true });

    /* 체류 시간 — 탭이 보이는 시간만 누적 */
    const dwellFired = {};
    let dwellMs = 0;
    let lastTick = Date.now();
    const dwellTimer = window.setInterval(function() {
      const now = Date.now();
      if (document.visibilityState === 'visible') dwellMs += now - lastTick;
      lastTick = now;
      [10, 30, 60].forEach(function(sec) {
        if (dwellMs >= sec * 1000 && !dwellFired[sec]) {
          dwellFired[sec] = true;
          send('yd_detail_dwell', { seconds: sec });
        }
      });
      if (dwellFired[60]) window.clearInterval(dwellTimer);
    }, 1000);

    /* 주요 버튼 클릭 — 의미 있는 라벨만 골라 보낸다 (노이즈 방지) */
    const CLICK_LABEL_RE = /옵션\s*보기|리뷰|장바구니|바로\s*결제|주문하기|쿠폰|구매|건강담기|회원가입/;
    document.addEventListener('click', function(e) {
      try {
        const el = e.target && e.target.closest ? e.target.closest('button, a') : null;
        if (!el) return;
        const label = String(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24);
        if (!label || !CLICK_LABEL_RE.test(label)) return;
        send('yd_detail_click', { element_label: label });
      } catch (err) {}
    }, true);

    ydMark('detailEngagement', true, surface + (idx ? ' idx=' + idx : ''));
  }

  /* 게스트 카트 조기 스위퍼(2026-08-27): 주문 표면이 렌더 직후 0.1~0.2초 보였다
     사라지던 잔상 제거 — 디바운스 없이 MutationObserver 동기 콜백(페인트 전)으로 즉시 숨긴다.
     숨김만 담당하고 듀얼 주문바 생성은 bindCartUx의 정식 로직이 맡는다. */
  try {
    if (/^\/shop_cart/.test(location.pathname) && !IS_IFRAME && isGuestUser()) {
      const ydEarlySweep = function() {
        try {
          const nodes = document.querySelectorAll('button, a');
          for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            if (!/^주문하기/.test((n.textContent || '').trim())) continue;
            if (n.closest('#yd-guest-orderbar')) continue;
            const tgt = n.tagName === 'A' ? n : (n.parentElement || n);
            if (tgt.style.display !== 'none') { tgt.style.display = 'none'; tgt.classList.add('yd-sweep-hidden'); }
          }
          const legacyBanner = document.getElementById('agp-persistent-banner');
          if (legacyBanner) legacyBanner.remove();
        } catch (err) {}
      };
      ydEarlySweep();
      const ydSweepObs = new MutationObserver(ydEarlySweep);
      ydSweepObs.observe(document.documentElement, { childList: true, subtree: true });
      /* 복원 안전망(2026-08-29 주문 전멸 사고 후속): 듀얼 주문바가 10초 내 서지 못하면
         숨긴 네이티브 주문 버튼을 복원한다 — 주문 경로가 0개가 되는 상황만은 막는다. */
      window.setTimeout(function() {
        try {
          if (document.getElementById('yd-guest-orderbar')) return;
          ydSweepObs.disconnect();
          document.querySelectorAll('.yd-sweep-hidden').forEach(function(el) {
            el.style.display = '';
            el.classList.remove('yd-sweep-hidden');
          });
        } catch (err) {}
      }, 10000);
    }
  } catch (err) {}

  /* ═══ 데이터로 관리하기 허브 + 도구 전용 페이지 (/cardio-calc 전용) ═══
     「데이터로 관리하기」 페이지. 페이지의 코드 위젯(#yd-cardio-calc)에 렌더링한다.
     - 허브(/cardio-calc): 섹션 헤더 + 도구 링크 카드 목록. 카드 클릭 = 도구 전용 페이지로 이동.
       (아코디언 폐지 — 펼침 영역이 작아 이용 불편, 2026-09-02 소유자 지시)
     - 도구 페이지(/cardio-calc?tool=<id>): 도구 하나를 전체 폭으로 렌더 + 하단에
       [홈으로 돌아가기]·[다른 데이터 도구 보러 가기] 플로우 버튼.
     - 도구 추가 = CARDS 배열에 { id, title, sub, render(container) } 한 항목 추가만으로 완결.
     - 계산기 로직: MET × 체중(kg) × 시간(h), 5kcal 반올림 (릴스 정본과 동일 — 60kg·60분 천국의 계단 = 540)
     - 순수 소모: Mifflin-St Jeor 기초대사 차감
     - CTA: 임시로 전체상품(/main) 연결 (랜딩 상품 확정 시 교체) */
  function bindCardioCalc() {
    var root = document.getElementById('yd-cardio-calc');
    if (!root) {
      if (/^\/cardio-calc\/?$/.test(location.pathname)) {
        ydMark('cardioCalc', false, '플레이스홀더(#yd-cardio-calc) 미발견');
      }
      return;
    }
    if (root.getAttribute('data-yd-booted') === '1') { return; }
    root.setAttribute('data-yd-booted', '1');

    var CARDS = [
      { id: 'curation', title: '1분 맞춤 식단 큐레이션', sub: '13문항으로 하루 목표 · 추천 메뉴 · 1·2주 시작 플랜까지', render: renderCurationBody },
      { id: 'dday', title: 'D-day 체중 시뮬레이터', sub: '결혼식·휴가까지, 하루 한 끼 바꾸면 몇 kg 가능한지', render: renderDdayBody },
      { id: 'recovery', title: '치팅데이 복구 플래너', sub: '과식 다음 날, 식단×운동으로 며칠 만에 되돌리는 회복 설계', render: renderRecoveryBody },
      { id: 'yoyo', title: '요요 시뮬레이터', sub: '예전 식습관으로 돌아가면 몇 주 만에 원상복구될까', render: renderYoyoBody },
      { id: 'cardio', title: '유산소 1시간, 기구별로 몇 kcal 태울까?', sub: '내 키·몸무게 기준으로 헬스장 유산소 기구 8종 비교', render: renderCardioBody }
    ];

    var toolId = '';
    try { toolId = new URLSearchParams(location.search).get('tool') || ''; } catch (err) {}
    var tool = CARDS.filter(function(c) { return c.id === toolId; })[0];

    if (tool) {
      root.innerHTML =
        '<div class="yd-cc-wrap is-tool">' +
          '<a class="yd-cc-crumb" href="/cardio-calc">‹ 데이터로 관리하기</a>' +
          '<div class="yd-cc-head">' +
            '<div class="yd-cc-k">YUNDIET · DATA</div>' +
            '<h2></h2>' +
            '<p></p>' +
          '</div>' +
          '<div class="yd-cc-toolcard"></div>' +
          '<div class="yd-cc-flow">' +
            '<a class="more" href="/cardio-calc">다른 도구</a>' +
            '<a class="home" href="/main">홈으로 돌아가기</a>' +
          '</div>' +
        '</div>';
      root.querySelector('.yd-cc-head h2').textContent = tool.title;
      root.querySelector('.yd-cc-head p').textContent = tool.sub;
      tool.render(root.querySelector('.yd-cc-toolcard'));
      ydMark('cardioCalc', true, '도구 전용 페이지 렌더(' + tool.id + ')');
      return;
    }

    root.innerHTML =
      '<div class="yd-cc-wrap">' +
        '<div class="yd-cc-head">' +
          '<div class="yd-cc-k">YUNDIET · DATA</div>' +
          '<h2>데이터로 관리하기</h2>' +
          '<p>감이 아니라 숫자로 — 몸을 데이터로 관리하는 도구를 하나씩 모아둡니다.</p>' +
        '</div>' +
        '<div class="yd-cc-cards"></div>' +
      '</div>';

    var cardsEl = root.querySelector('.yd-cc-cards');
    CARDS.forEach(function(card) {
      var a = document.createElement('a');
      a.className = 'yd-cc-card';
      a.setAttribute('data-card', card.id);
      a.href = '/cardio-calc?tool=' + card.id;
      a.innerHTML =
        '<span class="yd-cc-card-head">' +
          '<span class="yd-cc-card-tt"><b></b><span></span></span>' +
          '<span class="yd-cc-card-chev go" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '</span>';
      a.querySelector('.yd-cc-card-tt b').textContent = card.title;
      a.querySelector('.yd-cc-card-tt span').textContent = card.sub;
      cardsEl.appendChild(a);
    });

    ydMark('cardioCalc', true, '허브 카드 렌더(' + CARDS.length + '장 → 도구 전용 페이지 링크)');
  }

  function ydSimGraph(opts) {
    function esc(v) {
      return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    var html = '<svg class="yd-gr-svg" viewBox="0 0 340 190" role="img" aria-label="체중 변화 시뮬레이션 그래프">';
    [35, 95, 155].forEach(function(y) {
      html += '<line class="yd-gr-grid" x1="42" y1="' + y + '" x2="328" y2="' + y + '"></line>';
    });
    (opts.series || []).forEach(function(s) {
      if (s.cls !== 'yd-gr-main' || !s.pts || !s.pts.length) { return; }
      var fillPoints = s.pts[0][0].toFixed(1) + ',155 ' + s.pts.map(function(p) {
        return p[0].toFixed(1) + ',' + p[1].toFixed(1);
      }).join(' ') + ' ' + s.pts[s.pts.length - 1][0].toFixed(1) + ',155';
      html += '<polygon class="yd-gr-fill" points="' + fillPoints + '"></polygon>';
    });
    (opts.series || []).forEach(function(s) {
      var points = (s.pts || []).map(function(p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      html += '<polyline class="' + esc(s.cls) + '" points="' + points + '"></polyline>';
    });
    (opts.xLabels || []).forEach(function(x) {
      html += '<text class="yd-gr-axis" x="' + x.x.toFixed(1) + '" y="180" text-anchor="middle">' + esc(x.text) + '</text>';
    });
    (opts.yLabels || []).forEach(function(y) {
      html += '<text class="yd-gr-axis" x="36" y="' + (y.y + 4).toFixed(1) + '" text-anchor="end">' + esc(y.text) + '</text>';
    });
    if (opts.marker) {
      var label = String(opts.marker.label);
      var pillW = Math.min(138, Math.max(72, label.length * 6.2 + 18));
      var pillX = Math.max(42, Math.min(328 - pillW, opts.marker.x - pillW / 2));
      var pillY = Math.max(3, opts.marker.y - 29);
      html += '<circle class="yd-gr-dot" cx="' + opts.marker.x.toFixed(1) + '" cy="' + opts.marker.y.toFixed(1) + '" r="5"></circle>' +
        '<rect class="yd-gr-pill" x="' + pillX.toFixed(1) + '" y="' + pillY.toFixed(1) + '" width="' + pillW.toFixed(1) + '" height="20" rx="10"></rect>' +
        '<text class="yd-gr-pill-text" x="' + (pillX + pillW / 2).toFixed(1) + '" y="' + (pillY + 13.5).toFixed(1) + '" text-anchor="middle">' + esc(label) + '</text>';
    }
    return html + '</svg>';
  }

  function ydAnimateGraph(container) {
    var svg = container && container.querySelector('.yd-gr-svg');
    var line = svg && svg.querySelector('.yd-gr-main');
    if (!svg || !line) { return; }
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (err) {}
    svg.classList.remove('yd-gr-in');
    line.style.transition = 'none';
    line.style.strokeDasharray = '';
    line.style.strokeDashoffset = '';
    if (reduce) {
      svg.classList.add('yd-gr-in');
      return;
    }
    var len = line.getTotalLength();
    line.style.strokeDasharray = String(len);
    line.style.strokeDashoffset = String(len);
    line.getBoundingClientRect();
    line.style.transition = 'stroke-dashoffset 1.2s ease-out';
    line.style.strokeDashoffset = '0';
    svg.classList.add('yd-gr-in');
  }

  function ydCountUp(container) {
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (err) {}
    qsa('[data-count-to]', container).forEach(function(el) {
      var target = +el.getAttribute('data-count-to');
      var decimals = +(el.getAttribute('data-count-decimals') || 0);
      function format(value) {
        return value.toLocaleString('ko-KR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
      }
      if (reduce || !window.requestAnimationFrame) {
        el.textContent = format(target);
        return;
      }
      var started = null;
      el.textContent = format(0);
      function frame(now) {
        if (started === null) { started = now; }
        var progress = Math.min(1, (now - started) / 800);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = format(target * eased);
        if (progress < 1) { window.requestAnimationFrame(frame); }
      }
      window.requestAnimationFrame(frame);
    });
  }

  function ydAnalyzeGate(host, msgs, done) {
    host.innerHTML = '<div class="yd-an"><div class="yd-cu-spin" aria-hidden="true"></div><div class="yd-an-msg">' + msgs[0] + '</div></div>';
    var msg = host.querySelector('.yd-an-msg');
    window.setTimeout(function() {
      if (msg && msg.parentNode) { msg.textContent = msgs[1]; }
    }, 900);
    window.setTimeout(done, 1700);
  }

  function renderDdayBody(root) {
    var state = { sex: 'M', age: 30, ht: 170, wt: 70, activity: 'sit', meals: 7, shown: false };
    var today = new Date();
    today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    function addDays(date, days) { var d = new Date(date.getTime()); d.setDate(d.getDate() + days); return d; }
    function pad2(v) { return v < 10 ? '0' + v : String(v); }
    function dateValue(date) {
      return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
    }
    function dayDiff(date) {
      return Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000);
    }
    function one(v) { return (Math.round(v * 10) / 10).toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
    state.dday = addDays(today, 56);
    var fields = [
      ['age', '나이', '세', 15, 80, 1, 30],
      ['ht', '키', 'cm', 140, 200, 1, 170],
      ['wt', '몸무게', 'kg', 35, 150, 1, 70]
    ];

    root.innerHTML =
      '<div class="yd-cc-calc">' +
        '<div class="yd-cc-seg" role="group" aria-label="성별">' +
          '<button type="button" data-dd-sex="M" aria-pressed="true">남성</button>' +
          '<button type="button" data-dd-sex="F" aria-pressed="false">여성</button>' +
        '</div>' +
        '<div class="yd-cc-fields">' + fields.map(function(f) {
          return '<div class="yd-cc-field"><div class="yd-cc-row"><label for="yd-dd-' + f[0] + '">' + f[1] + '</label>' +
            '<div class="yd-cc-readout"><span data-dd-v="' + f[0] + '">' + f[6].toLocaleString() + '</span><span class="yd-cc-u">' + f[2] + '</span></div></div>' +
            '<input type="range" class="yd-cc-range" id="yd-dd-' + f[0] + '" data-dd-k="' + f[0] + '" min="' + f[3] + '" max="' + f[4] + '" step="' + f[5] + '" value="' + f[6] + '"></div>';
        }).join('') + '</div>' +
        '<div class="yd-cc-field"><div class="yd-cc-row"><label>활동량</label></div>' +
          '<div class="yd-cc-seg" role="group" aria-label="활동량">' +
            '<button type="button" data-dd-activity="sit" aria-pressed="true">주로 앉아서</button>' +
            '<button type="button" data-dd-activity="stand" aria-pressed="false">서 있는 편</button>' +
            '<button type="button" data-dd-activity="hard" aria-pressed="false">몸 쓰는 일</button>' +
          '</div></div>' +
        '<div class="yd-dd-datebox"><div class="yd-dd-badge" data-dd-v="badge">D-56</div>' +
          '<input type="date" class="yd-dd-date" aria-label="D-day 날짜" min="' + dateValue(addDays(today, 14)) + '" max="' + dateValue(addDays(today, 168)) + '" value="' + dateValue(state.dday) + '"></div>' +
        '<div class="yd-cc-field yd-dd-main"><div class="yd-cc-row"><label for="yd-dd-meals">일주일에 몇 끼를 윤식단으로 바꿀까요?</label>' +
          '<div class="yd-cc-readout"><span data-dd-v="meals">주 ' + state.meals.toLocaleString() + '끼</span></div></div>' +
          '<input type="range" class="yd-cc-range" id="yd-dd-meals" data-dd-k="meals" min="0" max="14" step="1" value="7"></div>' +
        '<button type="button" class="yd-cu-btn red" data-dd-v="action">내 그래프 그리기</button>' +
        '<div class="yd-dd-output yd-hidden" data-dd-v="output">' +
          '<div class="yd-gr-wrap" data-dd-v="graph"></div>' +
          '<div class="yd-cu-pm yd-dd-stats"><div class="yd-cu-pm-grid c3" data-dd-v="stats"></div></div>' +
          '<div class="yd-dd-result" data-dd-v="result" aria-live="polite"></div>' +
        '</div>' +
        '<div><a class="yd-cu-btn red" href="/cardio-calc?tool=curation">그 한 끼, 내 몸에 맞게 고르기 — 1분 큐레이션</a>' +
          '<a class="yd-cu-btn ghost" href="/main">전체 메뉴 보기</a></div>' +
        '<div class="yd-cu-basenote">일반적 영양 기준의 참고용 시뮬레이션이며 실제 변화는 개인차가 있어요 · 섭취 칼로리 기준</div>' +
      '</div>';

    function v(key) { return root.querySelector('[data-dd-v="' + key + '"]'); }
    function syncInputs() {
      var days = Math.max(14, dayDiff(state.dday));
      v('age').textContent = state.age.toLocaleString();
      v('ht').textContent = state.ht.toLocaleString();
      v('wt').textContent = state.wt.toLocaleString();
      v('meals').textContent = '주 ' + state.meals.toLocaleString() + '끼';
      v('badge').textContent = 'D-' + days.toLocaleString() + ' · ' + (state.dday.getMonth() + 1).toLocaleString() + '월 ' + state.dday.getDate().toLocaleString() + '일';
    }
    function markStale() {
      if (!state.shown) { return; }
      v('output').classList.add('is-stale');
      v('action').textContent = '다시 계산하기';
    }
    function render() {
      var days = Math.max(14, dayDiff(state.dday));
      var bmr = 10 * state.wt + 6.25 * state.ht - 5 * state.age + (state.sex === 'M' ? 5 : -161);
      var tdee = bmr * { sit: 1.25, stand: 1.45, hard: 1.6 }[state.activity];
      var rawDaily = state.meals * 350 / 7;
      var capDaily = state.wt * 0.01 * 7700 / 7;
      var capped = rawDaily > capDaily;
      var daily = Math.min(rawDaily, capDaily);
      var loss = daily * days / 7700;
      var high = state.wt + 0.3;
      var low = state.wt - loss - 0.3;
      if (high - low < 1) { low = high - 1; }
      function sy(weight) { return 35 + (high - weight) / (high - low) * 120; }
      var basePts = [[42, sy(state.wt)], [328, sy(state.wt)]];
      var mainPts = [];
      var d;
      for (d = 0; d <= days; d += 7) {
        mainPts.push([42 + 286 * d / days, sy(state.wt - daily * d / 7700)]);
      }
      if (d - 7 !== days) { mainPts.push([328, sy(state.wt - loss)]); }
      var totalWeeks = days / 7;
      var xLabels = [{ x: 42, text: '오늘' }];
      if (totalWeeks >= 4) {
        xLabels.push({ x: 42 + 286 / 3, text: Math.round(totalWeeks / 3).toLocaleString() + '주' });
        xLabels.push({ x: 42 + 286 * 2 / 3, text: Math.round(totalWeeks * 2 / 3).toLocaleString() + '주' });
      } else {
        xLabels.push({ x: 42 + 286 / 2, text: Math.max(1, Math.round(totalWeeks / 2)).toLocaleString() + '주' });
      }
      xLabels.push({ x: 328, text: 'D-day' });
      v('graph').innerHTML = ydSimGraph({
        series: [{ pts: basePts, cls: 'yd-gr-base' }, { pts: mainPts, cls: 'yd-gr-main' }],
        xLabels: xLabels,
        yLabels: [{ y: 35, text: one(high) + 'kg' }, { y: 95, text: one((high + low) / 2) + 'kg' }, { y: 155, text: one(low) + 'kg' }],
        marker: loss < 0.05 ? null : { x: 328, y: sy(state.wt - loss), label: 'D-day −' + one(loss) + 'kg' }
      });
      v('stats').innerHTML = '<div><b>' + Math.round(tdee).toLocaleString() + 'kcal</b><span>하루 소비(TDEE)</span></div>' +
        '<div><b>' + Math.round(tdee - daily).toLocaleString() + 'kcal</b><span>권장 섭취</span></div>' +
        '<div><b>−' + one(daily * 7 / 7700) + 'kg</b><span>주당 페이스</span></div>';
      v('result').setAttribute('data-tdee', String(Math.round(tdee)));
      if (state.meals === 0) {
        v('result').innerHTML = '한 끼도 바꾸지 않으면 D-day 체중은 그대로예요<small>섭취 칼로리 기준 · 한 끼 교체당 −350kcal(외식·배달 한 끼 평균 대비) · 주당 감량은 체중의 1% 이내로 제한 · 기초대사 Mifflin-St Jeor · 활동계수 반영 · 1kg ≈ 7,700kcal</small>';
      } else {
        v('result').innerHTML = 'D-' + days.toLocaleString() + ', 주 ' + state.meals.toLocaleString() + '끼면 <b>약 <span data-count-to="' + loss + '" data-count-decimals="1">' + one(loss) + '</span>kg 감량</b>이 가능해요' +
          '<small>섭취 칼로리 기준 · 한 끼 교체당 −350kcal(외식·배달 한 끼 평균 대비) · 주당 감량은 체중의 1% 이내로 제한' +
          (capped ? ' · 안전 상한(주 −' + one(state.wt * 0.01) + 'kg) 적용' : '') + ' · 기초대사 Mifflin-St Jeor · 활동계수 반영 · 1kg ≈ 7,700kcal</small>';
      }
      state.shown = true;
      v('output').classList.remove('yd-hidden', 'is-stale');
      var reduce = false;
      try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (err) {}
      v('graph').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      ydAnimateGraph(v('graph'));
      ydCountUp(v('result'));
    }
    qsa('input.yd-cc-range[data-dd-k]', root).forEach(function(input) {
      input.addEventListener('input', function(e) {
        state[e.target.getAttribute('data-dd-k')] = +e.target.value;
        syncInputs();
        markStale();
      });
    });
    qsa('[data-dd-sex]', root).forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.sex = btn.getAttribute('data-dd-sex');
        qsa('[data-dd-sex]', root).forEach(function(b) { b.setAttribute('aria-pressed', String(b === btn)); });
        markStale();
      });
    });
    qsa('[data-dd-activity]', root).forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.activity = btn.getAttribute('data-dd-activity');
        qsa('[data-dd-activity]', root).forEach(function(b) { b.setAttribute('aria-pressed', String(b === btn)); });
        markStale();
      });
    });
    root.querySelector('.yd-dd-date').addEventListener('input', function(e) {
      var bits = e.target.value.split('-');
      if (bits.length === 3) {
        var parsed = new Date(+bits[0], +bits[1] - 1, +bits[2]);
        var minDate = addDays(today, 14);
        var maxDate = addDays(today, 168);
        if (parsed < minDate) { parsed = minDate; }
        if (parsed > maxDate) { parsed = maxDate; }
        state.dday = parsed;
        e.target.value = dateValue(parsed);
        syncInputs();
        markStale();
      }
    });
    v('action').addEventListener('click', function() {
      var button = v('action');
      if (button.disabled) { return; }
      button.disabled = true;
      v('output').classList.remove('yd-hidden', 'is-stale');
      ydAnalyzeGate(v('graph'), ['입력하신 신체 정보로 대사량을 계산하고 있어요…', 'D-day까지의 체중 곡선을 그리는 중…'], function() {
        try { render(); } finally { button.disabled = false; }
      });
    });
    syncInputs();
  }

  function renderRecoveryBody(root) {
    var FOODS = [
      ['치킨 한 마리', 1800], ['삼겹살+소주', 1600], ['마라탕+꿔바로우', 1400], ['떡볶이 세트', 1300],
      ['피자 반 판', 1200], ['맥주 4캔+안주', 1200], ['야식 라면+밥', 800], ['케이크·디저트', 600]
    ];
    var BF = [
      ['삶은 계란 2개+바나나 1개', 230, 14], ['오트밀 40g+그릭요거트', 280, 15],
      ['고구마 150g+삶은 계란 1개', 200, 9], ['무가당 두유+견과 한 줌', 250, 11],
      ['그릭요거트+블루베리', 180, 12]
    ];
    var LU = [
      ['잡곡밥 ⅔공기+닭가슴살 100g+채소', 450, 30], ['닭가슴살 도시락 S', 408, 38, true],
      ['고구마 200g+닭가슴살 100g', 300, 27], ['현미밥 반 공기+저당 제육 반찬', 480, 22, true],
      ['통밀빵 2쪽+계란 2개+샐러드', 400, 22]
    ];
    var DN = [
      ['슬라이스 닭가슴살 150g', 200, 36, true, '+오이'], ['두부 반 모+채소찜', 200, 15],
      ['닭가슴살 도시락 S', 408, 38, true], ['연어 샐러드', 350, 25],
      ['닭가슴살 100g+방울토마토', 150, 26]
    ];
    var selected = {};
    var weight = 65;
    root.innerHTML =
      '<div class="yd-cc-calc">' +
        '<div class="yd-cu-copy">하루 과식으로 찌는 진짜 지방은 생각보다 적어요. 대부분은 글리코겐과 수분 — 며칠만 계획적으로 돌아오면 없던 일이 됩니다.</div>' +
        '<div class="yd-cc-field yd-rc-weight"><div class="yd-cc-row"><label for="yd-rc-weight">몸무게</label>' +
          '<div class="yd-cc-readout"><span data-rc="weight">65</span><span class="yd-cc-u">kg</span></div></div>' +
          '<input type="range" class="yd-cc-range" id="yd-rc-weight" min="35" max="150" step="1" value="65"></div>' +
        '<div><div class="yd-cu-sec"><h4>어제 뭘 드셨나요?</h4><span>여러 개 선택</span></div>' +
          '<div class="yd-rc-grid">' + FOODS.map(function(f, i) {
            return '<button type="button" class="yd-cu-chip" data-rc-idx="' + i + '" aria-pressed="false">' + f[0] + '<small>' + f[1].toLocaleString() + 'kcal</small></button>';
          }).join('') + '</div></div>' +
        '<div class="yd-rc-sum" data-rc="sum">어제 추가로 약 0kcal</div>' +
        '<button type="button" class="yd-cu-btn red" data-rc="make">복구 플랜 만들기</button>' +
        '<div class="yd-rc-output" data-rc="output" aria-live="polite"></div>' +
        '<div class="yd-cu-basenote">일반적 영양 기준의 참고용 시뮬레이션이며 실제 변화는 개인차가 있어요 · 섭취 칼로리 기준<br>운동 소모 = MET × 체중 × 시간(운동강도 국제표준 Compendium) · 회복 배분은 식단 70 : 운동 30</div>' +
      '</div>';
    function total() {
      return FOODS.reduce(function(sum, f, i) { return sum + (selected[i] ? f[1] : 0); }, 0);
    }
    function minutes(exBurn, met) {
      return Math.max(10, Math.round(exBurn / (met * weight) * 60 / 5) * 5);
    }
    function menusForDay(day) {
      var meals = [BF[day % 5], LU[(day + 1) % 5], DN[(day + 2) % 5]];
      if (meals.reduce(function(sum, meal) { return sum + (meal[3] ? 1 : 0); }, 0) > 1) {
        meals[2] = DN[(day + 3) % 5];
      }
      return meals;
    }
    function mealRow(label, emoji, meal) {
      return '<div class="yd-cu-row"><span class="e">' + emoji + '</span><div class="t"><div class="nm">' + label + ' · ' + meal[0] +
        (meal[3] ? '<span class="yd-cu-tag">윤식단</span>' : '') + (meal[4] || '') + '</div>' +
        '<div class="nu">' + meal[1].toLocaleString() + 'kcal · 단백질 ' + meal[2].toLocaleString() + 'g</div></div></div>';
    }
    root.querySelector('#yd-rc-weight').addEventListener('input', function(e) {
      weight = +e.target.value;
      root.querySelector('[data-rc="weight"]').textContent = weight.toLocaleString();
      root.querySelector('[data-rc="output"]').innerHTML = '';
    });
    qsa('[data-rc-idx]', root).forEach(function(btn) {
      btn.addEventListener('click', function() {
        var i = +btn.getAttribute('data-rc-idx');
        selected[i] = !selected[i];
        btn.classList.toggle('sel', selected[i]);
        btn.setAttribute('aria-pressed', String(!!selected[i]));
        root.querySelector('[data-rc="sum"]').textContent = '어제 추가로 약 ' + total().toLocaleString() + 'kcal';
        root.querySelector('[data-rc="output"]').innerHTML = '';
      });
    });
    function renderPlan(sum, output) {
      var excess = Math.max(0, sum - 600);
      if (excess === 0) {
        output.innerHTML = '<div class="yd-rc-result">이 정도면 평소 저녁 한 끼 범위예요 — 복구 플랜 없이, 오늘 평소 식사로 돌아가기만 하면 됩니다.</div>' +
          '<a class="yd-cu-btn red" href="/cardio-calc?tool=curation">복구 식단 메뉴 담으러 가기 — 1분 큐레이션</a>';
        return;
      }
      var days = Math.min(5, Math.max(2, Math.ceil(excess / 600)));
      var dailyTotal = excess / days;
      var dietCut = Math.round(dailyTotal * 0.7 / 10) * 10;
      var exBurn = dailyTotal * 0.3;
      var walkMinutes = minutes(exBurn, 4.3);
      var runMinutes = minutes(exBurn, 9.8);
      var stairMinutes = minutes(exBurn, 9.0);
      var fat = (Math.round(excess / 7700 * 100) / 100).toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      var dayHtml = '';
      for (var d = 0; d < days; d += 1) {
        var meals = menusForDay(d);
        dayHtml += '<div class="yd-cu-day"><div class="yd-cu-day-h"><b>Day ' + (d + 1).toLocaleString() + '</b><span>식단 −' + dietCut.toLocaleString() + 'kcal · 운동 ' + Math.round(exBurn).toLocaleString() + 'kcal</span></div>' +
          mealRow('아침', '🍳', meals[0]) + mealRow('점심', '🍚', meals[1]) + mealRow('저녁', '🥗', meals[2]) +
          '<div class="yd-cu-row exercise"><span class="e">🏃</span><div class="t"><div class="nm">운동(택1) · 빠른 걷기 ' + walkMinutes.toLocaleString() + '분 / 계단 ' + stairMinutes.toLocaleString() + '분 / 러닝 ' + runMinutes.toLocaleString() + '분</div></div></div></div>';
      }
      output.innerHTML = '<div class="yd-rc-result">과식 다음 날 늘어난 1~2kg은 대부분 글리코겐(1g이 물 3g을 붙잡음)과 나트륨이 잡은 수분이에요. 실제 지방은 +<b>' + fat + 'kg</b>뿐 — ' + days.toLocaleString() + '일 회복 설계로 충분합니다.' +
          '<small>초과분 = 선택 합계 − 평소 저녁 한 끼(600kcal) · 1kg ≈ 7,700kcal</small></div>' +
        '<div class="yd-cu-sec"><h4>일차별 복구 플랜</h4><span>' + days.toLocaleString() + '일</span></div>' + dayHtml +
        '<a class="yd-cu-btn red" href="/cardio-calc?tool=curation">복구 식단 메뉴 담으러 가기 — 1분 큐레이션</a>';
    }
    root.querySelector('[data-rc="make"]').addEventListener('click', function() {
      var button = root.querySelector('[data-rc="make"]');
      if (button.disabled) { return; }
      var sum = total();
      var output = root.querySelector('[data-rc="output"]');
      if (!sum) {
        output.innerHTML = '<div class="yd-cu-cart-msg err">어제 드신 걸 1개 이상 선택해 주세요</div>';
        return;
      }
      button.disabled = true;
      ydAnalyzeGate(output, ['어제 초과 칼로리를 계산하고 있어요…', '식단 70 : 운동 30으로 회복을 배분하는 중…'], function() {
        try { renderPlan(sum, output); } finally { button.disabled = false; }
      });
    });
  }

  function renderYoyoBody(root) {
    var state = { sex: 'M', age: 30, ht: 170, wt: 65, loss: 5, shown: false };
    var fields = [
      ['age', '나이', '세', 15, 80, 1, 30], ['ht', '키', 'cm', 140, 200, 1, 170],
      ['wt', '지금 체중', 'kg', 35, 150, 1, 65], ['loss', '몇 kg을 감량했나요(또는 할 예정인가요)', 'kg', 1, 20, 1, 5]
    ];
    function one(v) { return (Math.round(v * 10) / 10).toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
    root.innerHTML =
      '<div class="yd-cc-calc">' +
        '<div class="yd-cc-seg" role="group" aria-label="성별">' +
          '<button type="button" data-yy-sex="M" aria-pressed="true">남성</button>' +
          '<button type="button" data-yy-sex="F" aria-pressed="false">여성</button>' +
        '</div>' +
        '<div class="yd-cc-fields">' + fields.map(function(f) {
          return '<div class="yd-cc-field"><div class="yd-cc-row"><label for="yd-yy-' + f[0] + '">' + f[1] + '</label>' +
            '<div class="yd-cc-readout"><span data-yy-v="' + f[0] + '">' + f[6].toLocaleString() + '</span><span class="yd-cc-u">' + f[2] + '</span></div></div>' +
            '<input type="range" class="yd-cc-range" id="yd-yy-' + f[0] + '" data-yy-k="' + f[0] + '" min="' + f[3] + '" max="' + f[4] + '" step="' + f[5] + '" value="' + f[6] + '"></div>';
        }).join('') + '</div>' +
        '<button type="button" class="yd-cu-btn red" data-yy-v="action">요요 시뮬레이션 돌리기</button>' +
        '<div class="yd-yy-output yd-hidden" data-yy-v="output">' +
          '<div class="yd-gr-wrap" data-yy-v="graph"></div>' +
          '<div class="yd-yy-result" data-yy-v="result" aria-live="polite"></div>' +
          '<div class="yd-cu-pm yd-yy-stats"><div class="yd-cu-pm-grid c3" data-yy-v="stats"></div></div>' +
          '<div class="yd-cu-copy">감량 직후엔 몸이 에너지를 아끼는 적응 상태(대사 약 −10%)라, 같은 식사도 전보다 쉽게 잉여가 됩니다. 12주에 걸쳐 서서히 풀려요.</div>' +
          '<div class="yd-yy-prescription" data-yy-v="prescription"></div>' +
        '</div>' +
        '<a class="yd-cu-btn red" href="/cardio-calc?tool=curation">유지 식단 큐레이션 받기</a>' +
        '<div class="yd-cu-basenote">일반적 영양 기준의 참고용 시뮬레이션이며 실제 변화는 개인차가 있어요 · 섭취 칼로리 기준</div>' +
      '</div>';
    function v(key) { return root.querySelector('[data-yy-v="' + key + '"]'); }
    function syncInputs() {
      fields.forEach(function(f) { v(f[0]).textContent = state[f[0]].toLocaleString(); });
    }
    function markStale() {
      if (!state.shown) { return; }
      v('output').classList.add('is-stale');
      v('action').textContent = '다시 계산하기';
    }
    function render() {
      function tdee(weight) { return (10 * weight + 6.25 * state.ht - 5 * state.age + (state.sex === 'M' ? 5 : -161)) * 1.25; }
      var oldWeight = state.wt + state.loss;
      var intake = tdee(oldWeight) + 150;
      var weight = state.wt;
      var pts = [[42, weight]];
      var halfWeek = null;
      var fullWeek = null;
      var week;
      for (week = 0; week < 26; week += 1) {
        var adapt = 0.90 + 0.10 * Math.min(1, week / 12);
        var surplus = Math.max(0, intake - tdee(weight) * adapt);
        weight = weight + surplus * 7 / 7700;
        pts.push([42 + 286 * (week + 1) / 26, weight]);
        if (halfWeek === null && weight >= state.wt + state.loss / 2) { halfWeek = week + 1; }
        if (fullWeek === null && weight >= oldWeight - 0.2) { fullWeek = week + 1; }
      }
      var high = Math.max(oldWeight + 0.5, weight + 0.2);
      var low = state.wt - 0.5;
      function sy(w) { return 35 + (high - w) / (high - low) * 120; }
      var scaled = pts.map(function(p) { return [p[0], sy(p[1])]; });
      var basePts = [[42, sy(state.wt)], [328, sy(state.wt)]];
      var marker = null;
      if (fullWeek !== null) {
        marker = { x: 42 + 286 * fullWeek / 26, y: sy(pts[fullWeek][1]), label: '+' + state.loss.toLocaleString() + 'kg 원복 · ' + fullWeek.toLocaleString() + '주' };
      }
      v('graph').innerHTML = ydSimGraph({
        series: [{ pts: basePts, cls: 'yd-gr-base' }, { pts: scaled, cls: 'yd-gr-main' }],
        xLabels: [{ x: 42, text: '0주' }, { x: 42 + 286 * 8 / 26, text: '8주' }, { x: 42 + 286 * 17 / 26, text: '17주' }, { x: 328, text: '26주' }],
        yLabels: [{ y: 35, text: one(high) + 'kg' }, { y: 95, text: one((high + low) / 2) + 'kg' }, { y: 155, text: one(low) + 'kg' }],
        marker: marker
      });
      if (halfWeek === null) {
        v('result').innerHTML = '예전대로 먹어도 <b>절반이 돌아오는 데 <span data-count-to="26">26</span>주 이상</b> 걸리고, <b>원상복구도 <span data-count-to="26">26</span>주 이상</b> 걸려요';
      } else if (fullWeek === null) {
        v('result').innerHTML = '예전대로 먹으면 <b>약 <span data-count-to="' + halfWeek + '">' + halfWeek.toLocaleString() + '</span>주 만에 절반</b>이 돌아오고, <b>원상복구는 <span data-count-to="26">26</span>주 이상</b> 걸려요';
      } else {
        v('result').innerHTML = '예전대로 먹으면 <b>약 <span data-count-to="' + halfWeek + '">' + halfWeek.toLocaleString() + '</span>주 만에 절반</b>이 돌아오고, <b><span data-count-to="' + fullWeek + '">' + fullWeek.toLocaleString() + '</span>주면 원상복구</b>돼요';
      }
      var maintain = Math.round(tdee(state.wt) * 0.9 / 10) * 10;
      var gap = intake - maintain;
      v('stats').innerHTML = '<div><b>' + maintain.toLocaleString() + 'kcal</b><span>유지 칼로리</span></div>' +
        '<div><b>' + Math.round(intake).toLocaleString() + 'kcal</b><span>예전 습관</span></div>' +
        '<div><b>+' + Math.round(gap).toLocaleString() + 'kcal</b><span>하루 잉여</span></div>';
      v('prescription').innerHTML = '지금 체중의 유지 칼로리 = <b>' + maintain.toLocaleString() + 'kcal</b>. 감량 전 습관과의 차이는 하루 ' + Math.round(gap).toLocaleString() + 'kcal — 하루 한 끼만 윤식단으로 바꾸면(−350kcal) 이 갭이 메워집니다.';
      state.shown = true;
      v('output').classList.remove('yd-hidden', 'is-stale');
      var reduce = false;
      try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (err) {}
      v('graph').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      ydAnimateGraph(v('graph'));
      ydCountUp(v('result'));
    }
    qsa('input.yd-cc-range[data-yy-k]', root).forEach(function(input) {
      input.addEventListener('input', function(e) {
        state[e.target.getAttribute('data-yy-k')] = +e.target.value;
        syncInputs();
        markStale();
      });
    });
    qsa('[data-yy-sex]', root).forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.sex = btn.getAttribute('data-yy-sex');
        qsa('[data-yy-sex]', root).forEach(function(b) { b.setAttribute('aria-pressed', String(b === btn)); });
        markStale();
      });
    });
    v('action').addEventListener('click', function() {
      var button = v('action');
      if (button.disabled) { return; }
      button.disabled = true;
      v('output').classList.remove('yd-hidden', 'is-stale');
      ydAnalyzeGate(v('graph'), ['감량 후 대사 적응(−10%)을 반영하는 중…', '26주 체중 곡선을 시뮬레이션하고 있어요…'], function() {
        try { render(); } finally { button.disabled = false; }
      });
    });
    syncInputs();
  }

  function renderCardioBody(root) {
    var MACHINES = [
      { id: 'run',     name: '러닝머신 달리기',        sub: '9.7km/h',       met: 9.8 },
      { id: 'stair',   name: '천국의 계단',            sub: '스텝밀',         met: 9.0 },
      { id: 'jog',     name: '러닝머신 조깅',          sub: '8km/h',         met: 8.3 },
      { id: 'incline', name: '마이마운틴 (경사 걷기)', sub: '경사 6~15%',    met: 8.0 },
      { id: 'bike',    name: '실내 자전거',            sub: '보통 강도',      met: 7.0 },
      { id: 'row',     name: '로잉머신',               sub: '보통 강도',      met: 7.0 },
      { id: 'elli',    name: '일립티컬',               sub: '보통 강도',      met: 5.0 },
      { id: 'walk',    name: '러닝머신 걷기',          sub: '5.6km/h',       met: 4.3 }
    ];
    var state = { sex: 'M', age: 30, ht: 170, wt: 60, mn: 60, pick: 'stair' };
    var maxMet = MACHINES.reduce(function(m, x) { return Math.max(m, x.met); }, 0);
    function round5(v) { return Math.round(v / 5) * 5; }
    function kcal(met) { return met * state.wt * (state.mn / 60); }
    function bmr() {
      var base = 10 * state.wt + 6.25 * state.ht - 5 * state.age;
      return base + (state.sex === 'M' ? 5 : -161);
    }

    root.innerHTML =
      '<div class="yd-cc-calc">' +
          '<div class="yd-cc-seg" role="group" aria-label="성별">' +
            '<button type="button" data-sex="M" aria-pressed="true">남성</button>' +
            '<button type="button" data-sex="F" aria-pressed="false">여성</button>' +
          '</div>' +
          '<div class="yd-cc-fields">' +
            [['age', '나이', '세', 15, 80, 1, 30], ['ht', '키', 'cm', 140, 200, 1, 170], ['wt', '몸무게', 'kg', 35, 150, 1, 60], ['mn', '운동 시간', '분', 5, 120, 5, 60]].map(function(f) {
              return '<div class="yd-cc-field">' +
                '<div class="yd-cc-row"><label for="yd-cc-' + f[0] + '">' + f[1] + '</label>' +
                '<div class="yd-cc-readout"><span data-v="' + f[0] + '">' + f[6] + '</span><span class="yd-cc-u">' + f[2] + '</span></div></div>' +
                '<input type="range" class="yd-cc-range" id="yd-cc-' + f[0] + '" data-k="' + f[0] + '" min="' + f[3] + '" max="' + f[4] + '" step="' + f[5] + '" value="' + f[6] + '">' +
                '</div>';
            }).join('') +
          '</div>' +
          '<div class="yd-cc-rank">' +
            '<div class="yd-cc-rank-h"><span>기구별 소모 칼로리</span><span data-v="hint">60kg · 60분 기준</span></div>' +
            '<div class="yd-cc-list"></div>' +
          '</div>' +
          '<div class="yd-cc-console" aria-live="polite">' +
            '<div class="yd-cc-who">선택: <b data-v="pickName">천국의 계단</b> · <span data-v="pickTime">60분</span></div>' +
            '<div class="yd-cc-big"><span class="yd-cc-n" data-v="bigN">540</span><span class="yd-cc-unit">KCAL</span></div>' +
            '<div class="yd-cc-facts">' +
              '<div class="yd-cc-fact"><div class="yd-cc-fk">가만히 있어도 쓰는 양 빼면</div><div class="yd-cc-fv"><span data-v="netN">470</span><i>kcal</i></div></div>' +
              '<div class="yd-cc-fact"><div class="yd-cc-fk">밥 한 공기(310kcal) 환산</div><div class="yd-cc-fv"><span data-v="riceN">1.7</span><i>공기</i></div></div>' +
              '<div class="yd-cc-fact"><div class="yd-cc-fk">체지방 환산</div><div class="yd-cc-fv"><span data-v="fatN">70</span><i>g</i></div></div>' +
              '<div class="yd-cc-fact"><div class="yd-cc-fk">분당 소모</div><div class="yd-cc-fv"><span data-v="perMin">9.0</span><i>kcal</i></div></div>' +
            '</div>' +
          '</div>' +
          '<a class="yd-cc-cta" href="/main">태운 만큼, 먹는 걸 지키는 게 절반입니다<small>윤식단 맞춤 식단 보러 가기</small></a>' +
          '<div class="yd-cc-foot">소모 칼로리 = MET × 체중(kg) × 시간(h), 운동강도 국제표준표(Compendium) 보통 강도 기준, 5kcal 반올림 · 순수 소모는 기초대사량(Mifflin-St Jeor) 차감 · 실제 소모량은 경사·속도·심박에 따라 20% 이상 차이 날 수 있어요.</div>' +
      '</div>';

    function v(key) { return root.querySelector('[data-v="' + key + '"]'); }
    var list = root.querySelector('.yd-cc-list');
    MACHINES.forEach(function(m) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'yd-cc-machine';
      b.setAttribute('data-id', m.id);
      b.setAttribute('aria-pressed', String(m.id === state.pick));
      b.innerHTML = '<span class="yd-cc-bar"></span>' +
        '<span class="yd-cc-name"><b></b><span></span></span>' +
        '<span class="yd-cc-val"><em style="font-style:normal"></em><i>kcal</i></span>';
      b.querySelector('.yd-cc-name b').textContent = m.name;
      b.querySelector('.yd-cc-name span').textContent = m.sub + ' · MET ' + m.met.toFixed(1);
      b.addEventListener('click', function() { state.pick = m.id; render(); });
      list.appendChild(b);
    });

    function render() {
      v('age').textContent = state.age;
      v('ht').textContent = state.ht;
      v('wt').textContent = state.wt;
      v('mn').textContent = state.mn;
      v('hint').textContent = state.wt + 'kg · ' + state.mn + '분 기준';
      qsa('.yd-cc-machine', root).forEach(function(el) {
        var m = MACHINES.filter(function(x) { return x.id === el.getAttribute('data-id'); })[0];
        el.setAttribute('aria-pressed', String(m.id === state.pick));
        el.querySelector('.yd-cc-bar').style.width = (m.met / maxMet * 100) + '%';
        el.querySelector('.yd-cc-val em').textContent = round5(kcal(m.met)).toLocaleString();
      });
      var m = MACHINES.filter(function(x) { return x.id === state.pick; })[0];
      var total = kcal(m.met);
      var net = Math.max(0, total - bmr() / 1440 * state.mn);
      v('pickName').textContent = m.name;
      v('pickTime').textContent = state.mn + '분';
      v('bigN').textContent = round5(total).toLocaleString();
      v('netN').textContent = round5(net).toLocaleString();
      v('riceN').textContent = (total / 310).toFixed(1);
      v('fatN').textContent = Math.round(total / 7.7).toLocaleString();
      v('perMin').textContent = (total / state.mn).toFixed(1);
    }
    qsa('input.yd-cc-range', root).forEach(function(input) {
      input.addEventListener('input', function(e) {
        state[e.target.getAttribute('data-k')] = +e.target.value;
        render();
      });
    });
    qsa('.yd-cc-seg button', root).forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.sex = btn.getAttribute('data-sex');
        qsa('.yd-cc-seg button', root).forEach(function(b2) {
          b2.setAttribute('aria-pressed', String(b2 === btn));
        });
        render();
      });
    });
    render();
  }

  /* ═══ 맞춤 식단 큐레이션 카드 (/cardio-calc 데이터로 관리하기) ═══
     13문항 문답 → 하루/한 끼 목표(탄단지) → 1~3일차 구색 추천(추천 이유 키워드 칩) → 1·2주 시작 플랜.
     - 영양 데이터: 자사몰 상세페이지 표시사항 실측본(2026-07 검증, vs:code/yundiet-products-nutrition.json)
     - 계산: Mifflin-St Jeor 기초대사 × 활동계수, 목표체중·기간에서 하루 적자 역산(1kg≈7,700kcal, 300~750 클램프)
     - 추천: 단백질 밀도·한끼 적합도·당류·나트륨·선호단백질·식사유형·관리강도 점수화 (리뷰순 아님)
     - 입력·결과는 localStorage(yd_curation_data, 최근 20건)에 적재 — 추후 회원 연동용
     - CTA: 추천 구성을 실판매 옵션(672 단품 골라담기·1198 곡물볶음밥)에 매핑해 장바구니에 실제로 담는다
       (담기 확증은 장바구니 API 재조회 — 하단 실담기 블록 주석 참고) · 보조 CTA는 순수단백 카테고리 */
  function renderCurationBody(root) {
    var P = [
      { id: 'orig-l', cat: '도시락', meat: 'chicken', name: '닭가슴살 도시락 L', kcal: 507, p: 50.1, sugar: 0.8, sodium: 497, emoji: '🍱' },
      { id: 'orig-s', cat: '도시락', meat: 'chicken', name: '닭가슴살 도시락 S', kcal: 408, p: 38, sugar: 0.7, sodium: 400, emoji: '🍱' },
      { id: 'bulgogi', cat: '도시락', meat: 'pork', name: '단짠 불고기 도시락', kcal: 630, p: 31, sugar: 6, sodium: 650, emoji: '🥘' },
      { id: 'jeyuk', cat: '도시락', meat: 'pork', name: '직화 제육볶음 도시락', kcal: 565, p: 30, sugar: 6, sodium: 700, spicy: 1, emoji: '🥘' },
      { id: 'duck', cat: '도시락', meat: 'beefduck', name: '그릴드 훈제오리 도시락', kcal: 585, p: 29, sugar: 0.5, sodium: 578, emoji: '🦆' },
      { id: 'chick100', cat: '단백질 간편식', meat: 'chicken', name: '슬라이스 닭가슴살 100g', kcal: 105, p: 24, sugar: 0, sodium: 300, emoji: '🍗' },
      { id: 'chick150', cat: '단백질 간편식', meat: 'chicken', name: '슬라이스 닭가슴살 150g', kcal: 158, p: 36, sugar: 0, sodium: 450, emoji: '🍗' },
      { id: 'lsjeyuk', cat: '단백질 간편식', meat: 'pork', name: '저당 제육 (반찬)', kcal: 214, p: 16.2, sugar: 2.9, sodium: 526, spicy: 1, emoji: '🥩' },
      { id: 'lsbulg', cat: '단백질 간편식', meat: 'pork', name: '저당 불고기 (반찬)', kcal: 283, p: 16.3, sugar: 2.6, sodium: 484, emoji: '🥩' },
      { id: 'hambak', cat: '단백질 간편식', meat: 'pork', name: '저당 함박 150g', kcal: 380, p: 23, sugar: 0, sodium: 560, emoji: '🍖' },
      { id: 'bal-cur', cat: '곡물 볶음밥', meat: 'none', name: '밸런시 마살라 핫커리', kcal: 510, p: 26, sugar: 2, sodium: 940, spicy: 1, emoji: '🍛' },
      { id: 'bal-tom', cat: '곡물 볶음밥', meat: 'none', name: '밸런시 리얼 토마토', kcal: 480, p: 18, sugar: 12, sodium: 1530, emoji: '🍅' }
    ];
    function pById(id) { return P.filter(function(x) { return x.id === id; })[0]; }

    /* 메뉴별 고유 스토리 — 추천 이유 카드의 첫 문장. 템플릿 티가 나지 않게 메뉴마다 손으로 쓴
       고유 문장을 두고, 뒤에 개인화(목표 숫자) 문장이 붙는다. 메뉴 추가 시 여기에 한 줄 추가. */
    var STORY = {
      'orig-l': '한 팩에 단백질 50g — 닭가슴살 200g을 손질 없이 먹는 양이에요. 단백질 채우기가 가장 어려운 날의 기준이 되는 메뉴라 1순위로 넣었어요.',
      'orig-s': '오리지널에서 밥과 닭가슴살 양을 줄인 소식 버전이에요. 한 끼 목표가 타이트할수록 L보다 S가 계산이 편해요.',
      'bulgogi': '단짠 불고기인데 당류 6g — 설탕 대신 저당 소스로 단맛을 낸 메뉴예요. "오늘은 식단 그만두고 싶다" 싶은 날을 버티게 하는 맛 담당이에요.',
      'jeyuk': '직화로 구운 저당 제육볶음이에요. 매콤한 게 당기는 날 배달 제육 대신 이걸로 — 같은 메뉴 같아도 한 끼 수백 kcal이 갈려요.',
      'duck': '훈제오리인데 당류 0.5g — 기름지고 맛있는 것 중에 이만큼 깨끗한 메뉴가 드물어요. 느끼한 게 당기는 날의 안전장치예요.',
      'bal-cur': '귀리·곡물밥에 닭가슴살을 볶아낸 커리 한 그릇이에요. 도시락 구성이 지겨워질 때 식감을 바꿔주는 변화구로 넣었어요.',
      'bal-tom': '토마토 베이스 곡물 볶음밥이에요. 도시락이 지겨워질 때 식감을 바꿔주는 변화구로 넣었어요.',
      'chick100': '3.8mm 슬라이스라 뜯어서 바로 먹는 닭가슴살 100g이에요. 손질·해동이 귀찮으면 결국 거르게 되는데, 그 허들을 없앤 형태예요.',
      'chick150': '3.8mm 슬라이스 닭가슴살 150g — 뜯어서 바로 먹는 형태라, 귀찮음 때문에 단백질을 거르는 날이 없어져요.',
      'lsjeyuk': '반찬형 저당 제육이에요. 집밥에서 반찬 하나만 이걸로 바꿔도 그 끼니 단백질이 16g 늘어요.',
      'lsbulg': '반찬형 저당 불고기예요. 밥은 그대로 두고 반찬만 바꾸는 게 가장 오래가는 식단 관리라서 넣었어요.',
      'hambak': '빵·소스 없이 고기 위주로 만든 저당 함박 150g이에요. 든든한 게 필요한 날을 380kcal 안에서 해결해줘요.'
    };

    var Q = [
      { k: 'sex', t: '성별을 알려주세요', type: 'chips', o: [['m', '남성'], ['f', '여성']], d: 'm' },
      { k: 'age', t: '나이가 어떻게 되세요?', type: 'num', f: [['age', '나이', '세', 15, 90, 30]] },
      { k: 'body', t: '키와 체중을 알려주세요', type: 'num', f: [['height', '키', 'cm', 130, 210, 170], ['weight', '체중', 'kg', 35, 160, 65]] },
      { k: 'goal', t: '어떤 목표로 관리하세요?', type: 'chips', c3: 1, o: [['cut', '감량'], ['keep', '유지'], ['bulk', '증량']], d: 'cut' },
      { k: 'targetw', t: '목표 체중이 있나요?', h: '없으면 그대로 다음을 눌러주세요', type: 'num', f: [['targetw', '목표 체중', 'kg', 0, 160, 0]] },
      { k: 'period', t: '목표 기간은 어느 정도로 생각하세요?', h: '기간이 짧을수록 높은 강도로 설계돼요', type: 'range', min: 1, max: 12, d: 3 },
      { k: 'intensity', t: '식단 관리, 얼마나 빡세게 하실래요?', type: 'chips', c3: 1, o: [['hard', '강', '확실하게'], ['mid', '중', '무리 없이'], ['soft', '약', '맛있게 오래']], d: 'mid' },
      { k: 'glp1', t: '위고비·마운자로 등 비만치료제를 사용 중이신가요?', h: '감량분의 25~40%가 근육으로 빠질 수 있어, 소량·고단백 전용 설계로 바꿔드려요', type: 'chips', o: [['n', '아니요'], ['y', '사용 중이에요']], d: 'n' },
      { k: 'job', t: '하루 대부분은 어떻게 보내세요?', type: 'chips', c3: 1, o: [['sit', '주로 앉아서', '사무·재택'], ['move', '서 있는 편', '서비스·현장'], ['hard', '몸 쓰는 일', '배송·현장직']], d: 'sit' },
      { k: 'ex', t: '운동은 얼마나 자주 하세요?', h: '30분 이상 운동 기준', type: 'chips', o: [['0', '안 해요'], ['1', '주 1~2회'], ['3', '주 3~4회'], ['5', '주 5회 이상']], d: '1' },
      { k: 'mealn', t: '하루 몇 끼 드세요?', type: 'chips', c3: 1, o: [['2', '2끼', '아침 안 먹음'], ['3', '3끼', '규칙적'], ['3s', '3끼+간식', '보충 포함']], d: '3s' },
      { k: 'meat', t: '어떤 단백질을 좋아하세요?', type: 'chips', o: [['chicken', '닭고기'], ['pork', '돼지고기'], ['beefduck', '소·오리'], ['any', '다 좋아요']], d: 'any' },
      { k: 'mealtype', t: '희망하는 식사 유형이 있나요?', type: 'chips', o: [['lowsalt', '저염식'], ['highprot', '고단백식'], ['spicy', '매콤한 맛'], ['any', '상관없어요']], d: 'any' }
    ];
    var ans = {}, qi = 0, ctx = null;
    /* 초기 화면(인트로)도 결과가 아니므로 홈 바 숨김으로 시작 */
    (function() {
      var wrap = root.closest ? root.closest('.yd-cc-wrap') : null;
      if (wrap && wrap.classList) { wrap.classList.add('hide-flow'); }
    })();

    root.innerHTML =
      '<div class="yd-cu">' +
        '<div data-cu="intro">' +
          '<div class="yd-cu-h1">질문 13개에 답하면,<br>나에게 진짜 맞는 식단이 나옵니다</div>' +
          '<div class="yd-cu-sub">리뷰나 판매순이 아니라 <b>내 몸의 숫자</b>로 — 하루·한 끼 목표 칼로리와 탄단지를 계산하고, 윤식단 전 메뉴에서 나에게 맞는 메뉴와 1·2주 시작 플랜까지 만들어 드려요. 약 1분.</div>' +
          '<button type="button" class="yd-cu-btn" data-cu="start">내 식단 검사 시작하기</button>' +
        '</div>' +
        '<div class="yd-cu-hidden" data-cu="quiz">' +
          '<div class="yd-cu-top"><button type="button" class="yd-cu-back" data-cu="back">‹ 이전</button><div class="yd-cu-count" data-cu="count"></div></div>' +
          '<div class="yd-cu-steps" data-cu="steps"></div>' +
          '<div data-cu="qbody"></div>' +
          '<button type="button" class="yd-cu-btn" data-cu="next">다음</button>' +
        '</div>' +
        '<div class="yd-cu-hidden" data-cu="loading" style="text-align:center;padding:10px 0 26px">' +
          '<div class="yd-cu-spin" aria-hidden="true"></div>' +
          '<div class="yd-cu-h1 sm" style="margin-top:16px">분석하고 있어요</div>' +
          '<div class="yd-cu-sub" data-cu="loadmsg">입력하신 신체 정보를 계산하고 있어요…</div>' +
        '</div>' +
        '<div class="yd-cu-hidden" data-cu="result"></div>' +
      '</div>';

    function el(key) { return root.querySelector('[data-cu="' + key + '"]'); }
    function showPane(key) {
      ['intro', 'quiz', 'loading', 'result'].forEach(function(k) {
        el(k).className = (k === key) ? '' : 'yd-cu-hidden';
      });
      /* 하단 고정 홈 바는 결과 화면에서만 — 문답(선택) 단계에서는 숨긴다 (2026-09-02 소유자 지시) */
      var wrap = root.closest ? root.closest('.yd-cc-wrap') : null;
      if (wrap && wrap.classList) { wrap.classList.toggle('hide-flow', key !== 'result'); }
    }

    function renderQ() {
      var q = Q[qi], remain = Q.length - qi - 1;
      el('count').innerHTML = '질문 <b>' + (qi + 1) + '</b>/' + Q.length + ' · ' + (remain > 0 ? remain + '개 남았어요' : '마지막!');
      el('steps').innerHTML = Q.map(function(_, i) { return '<i class="' + (i <= qi ? 'on' : '') + '"></i>'; }).join('');
      el('back').style.visibility = qi === 0 ? 'hidden' : 'visible';
      el('next').textContent = qi === Q.length - 1 ? '내 맞춤 식단 받기' : '다음';
      var html = '<div class="yd-cu-h1 sm">' + q.t + '</div>';
      if (q.h) { html += '<div class="yd-cu-sub" style="margin-bottom:10px">' + q.h + '</div>'; } else { html += '<div style="height:8px"></div>'; }
      if (q.type === 'chips') {
        var cur = ans[q.k] != null ? ans[q.k] : q.d;
        ans[q.k] = cur;
        html += '<div class="yd-cu-chips' + (q.c3 ? ' c3' : '') + '">' + q.o.map(function(o) {
          return '<button type="button" class="yd-cu-chip' + (cur === o[0] ? ' sel' : '') + '" data-val="' + o[0] + '">' + o[1] + (o[2] ? '<small>' + o[2] + '</small>' : '') + '</button>';
        }).join('') + '</div>';
      } else if (q.type === 'range') {
        var rv = ans[q.k] != null ? ans[q.k] : q.d;
        ans[q.k] = rv;
        html += '<div style="text-align:center;background:#fff;border:1px solid var(--yd-cc-line);border-radius:14px;padding:16px 14px">' +
          '<div style="font-size:32px;font-weight:900;color:var(--yd-cc-olive-deep);font-variant-numeric:tabular-nums"><span data-cu="rv">' + rv + '</span><small style="font-size:13px;color:var(--yd-cc-grey);font-weight:600"> 개월</small></div>' +
          '<input type="range" class="yd-cc-range" data-cu="range" min="' + q.min + '" max="' + q.max + '" step="1" value="' + rv + '" style="width:100%;margin-top:10px">' +
          '</div>';
      } else {
        html += '<div class="yd-cu-nums">' + q.f.map(function(f) {
          var cv = ans[f[0]] != null ? ans[f[0]] : f[5];
          return '<div class="yd-cu-num"><label>' + f[1] + '</label><input type="number" inputmode="numeric" data-num="' + f[0] + '" value="' + (cv || '') + '" min="' + f[3] + '" max="' + f[4] + '"><b>' + f[2] + '</b></div>';
        }).join('') + '</div>';
      }
      el('qbody').innerHTML = html;
      qsa('.yd-cu-chip', el('qbody')).forEach(function(btn) {
        btn.addEventListener('click', function() {
          ans[q.k] = btn.getAttribute('data-val');
          qsa('.yd-cu-chip', el('qbody')).forEach(function(b2) { b2.className = 'yd-cu-chip' + (b2 === btn ? ' sel' : ''); });
        });
      });
      var rg = el('qbody').querySelector('[data-cu="range"]');
      if (rg) { rg.addEventListener('input', function() { ans[q.k] = +rg.value; el('qbody').querySelector('[data-cu="rv"]').textContent = rg.value; }); }
    }
    function saveNums() {
      var q = Q[qi];
      if (q.type !== 'num') { return; }
      q.f.forEach(function(f) {
        var input = el('qbody').querySelector('[data-num="' + f[0] + '"]');
        var v = input ? +input.value : 0;
        ans[f[0]] = (v && v >= f[3] && v <= f[4]) ? v : (f[5] || 0);
      });
    }

    el('start').addEventListener('click', function() { qi = 0; showPane('quiz'); renderQ(); });
    el('back').addEventListener('click', function() { saveNums(); if (qi > 0) { qi--; renderQ(); } });
    el('next').addEventListener('click', function() {
      saveNums();
      if (qi < Q.length - 1) { qi++; renderQ(); return; }
      showPane('loading');
      var msgs = ['입력하신 신체 정보를 계산하고 있어요…', '전 메뉴의 영양 데이터와 대조하는 중…', '나만의 식단표를 구성하고 있어요…'];
      el('loadmsg').textContent = msgs[0];
      setTimeout(function() { el('loadmsg').textContent = msgs[1]; }, 1100);
      setTimeout(function() { el('loadmsg').textContent = msgs[2]; }, 2200);
      setTimeout(calcResult, 3000);
    });

    function calcResult() {
      var sex = ans.sex, goal = ans.goal, glp1 = ans.glp1 === 'y';
      var age = ans.age || 30, h = ans.height || 170, w = ans.weight || 65;
      var targetW = ans.targetw || 0, period = ans.period || 3, intensity = ans.intensity || 'mid';
      var mealn = ans.mealn || '3s', pref = ans.meat || 'any', mt = ans.mealtype || 'any';

      var bmr = 10 * w + 6.25 * h - 5 * age + (sex === 'm' ? 5 : -161);
      var jobF = { sit: 1.25, move: 1.45, hard: 1.6 }[ans.job || 'sit'];
      var af = jobF + { '0': 0, '1': 0.07, '3': 0.15, '5': 0.25 }[ans.ex || '1'];
      var tdee = bmr * af;
      var deficit = { hard: 650, mid: 500, soft: 380 }[intensity];
      var paceWarn = false;
      if (goal === 'cut' && targetW && targetW < w) {
        var need = (w - targetW) / (period * 4.33) * 7700 / 7;
        deficit = Math.round(Math.min(Math.max(need, 300), 750));
        if (need > 750) { paceWarn = true; }
      }
      var effInt = (goal === 'cut' && deficit >= 620) ? 'hard' : intensity;
      var kcal = tdee + (goal === 'cut' ? -deficit : goal === 'bulk' ? 300 : 0);
      var floor = sex === 'm' ? 1500 : 1200;
      kcal = Math.max(kcal, glp1 ? 1100 : floor);
      var pRate = glp1 ? 2.0 : (goal === 'cut' ? 1.8 : goal === 'bulk' ? 1.7 : 1.4);
      var prot = w * pRate;
      var fat = kcal * (glp1 ? 0.20 : 0.25) / 9;
      var carb = (kcal - prot * 4 - fat * 9) / 4;
      if (carb < 80) { carb = 80; prot = (kcal - carb * 4 - fat * 9) / 4; }
      kcal = Math.round(kcal / 10) * 10; prot = Math.round(prot); carb = Math.round(carb); fat = Math.round(fat);

      var perMealK = kcal / 3.3;
      var scored = P.map(function(pr) {
        var sc = 50;
        sc += Math.min(pr.p / pr.kcal * 100 * 3.2, 32);
        sc -= Math.min(Math.abs(pr.kcal - perMealK) / perMealK * 30, 25);
        sc -= pr.sugar * 1.5;
        if (goal === 'bulk' && pr.kcal > 550) { sc += 10; }
        if (goal === 'cut' && pr.kcal < 450) { sc += 6; }
        if (glp1 && pr.cat === '단백질 간편식') { sc += 12; }
        if (glp1 && pr.kcal > 500) { sc -= 10; }
        if (sex === 'f' && pr.id === 'orig-l') { sc -= 6; }
        if (sex === 'm' && goal !== 'keep' && pr.id === 'orig-l') { sc += 6; }
        if (pref !== 'any' && pr.meat === pref) { sc += 8; }
        var tasty = ['jeyuk', 'bulgogi', 'hambak', 'duck', 'lsjeyuk', 'lsbulg'].indexOf(pr.id) !== -1;
        if (effInt === 'hard') { if (pr.kcal < 450 || pr.p / pr.kcal > 0.09) { sc += 8; } if (tasty && pr.kcal > 550) { sc -= 8; } }
        if (effInt === 'mid' && tasty) { sc += 4; }
        if (effInt === 'soft' && tasty) { sc += 9; }
        if (mt === 'lowsalt') { if (pr.sodium <= 450) { sc += 7; } if (pr.sodium > 900) { sc -= 10; } else if (pr.sodium > 650) { sc -= 5; } }
        if (mt === 'highprot') { sc += Math.min(pr.p / pr.kcal * 100, 10); }
        if (mt === 'spicy' && pr.spicy) { sc += 9; }
        var out = {}; for (var key in pr) { out[key] = pr[key]; } out.score = sc;
        return out;
      }).sort(function(a, b) { return b.score - a.score; });

      var mains;
      if (glp1) { mains = [pById('orig-s'), pById('hambak'), pById('chick150'), pById('lsjeyuk')]; }
      else {
        mains = scored.filter(function(x) { return x.cat === '도시락' || (x.cat === '곡물 볶음밥' && goal !== 'bulk'); }).slice(0, 4);
        if (mains.length < 3) { mains = scored.filter(function(x) { return x.cat === '도시락'; }).slice(0, 3); }
      }
      var hasBf = mealn !== '2', hasSnack = mealn === '3s' || glp1 || goal !== 'keep';
      var chB = pById(glp1 || sex === 'f' ? 'chick100' : 'chick150');
      var coreP = (hasBf ? chB.p : 0) + mains[0].p + mains[1 % mains.length].p;
      var chickSnack = hasSnack && !glp1 && (prot - coreP) > 12;

      var mainMealN = hasBf ? 3 : 2;
      var divisor = mainMealN + (hasSnack ? 0.5 : 0);
      var pm = { k: Math.round(kcal / divisor / 10) * 10, c: Math.round(carb / divisor), p: Math.round(prot / divisor), f: Math.round(fat / divisor) };

      var goalTxt = { cut: '감량', keep: '유지', bulk: '증량' }[goal];
      var mtTxt = { lowsalt: '저염식', highprot: '고단백식', spicy: '매콤한 맛' }[mt] || '';
      var intTxt = { hard: '고강도', mid: '중강도', soft: '맛있게 오래' }[effInt];
      var paceTxt = '';
      if (targetW && goal === 'cut' && targetW < w) {
        paceTxt = ' · 목표 ' + targetW + 'kg, ' + period + '개월 플랜 (주 ' + (deficit * 7 / 7700).toFixed(1) + 'kg 페이스)' + (paceWarn ? ' — 기간 대비 목표가 커서 최대 안전 강도로 설계했어요' : '');
      }

      ctx = { mains: mains, hasBf: hasBf, hasSnack: hasSnack, chB: chB, chickSnack: chickSnack, glp1: glp1,
              pmK: pm.k, pmP: pm.p,
              /* 시작 플랜용 도시락 풀 — 점수순 전체(2주 플랜은 상위 3~4개가 아니라 더 다양한 메뉴로 구성).
                 비만치료제 병행은 소량 설계 유지 — 450kcal 이하 도시락만 */
              dishPool: scored.filter(function(x) { return x.cat === '도시락' && (!glp1 || x.kcal <= 450); }) };

      /* 메뉴별 추천 이유 설명 — 세일즈가 아니라 "이 고객의 목표를 어떻게 돕는지"를
         내 숫자(한 끼 목표·하루 단백질·목표 유형·답변)와 연결해 2~3문장으로 설명한다. */
      function whyCopy(pr, vi) {
        var pct = Math.min(99, Math.round(pr.p / prot * 100));
        var s = [];
        /* 첫 문장 = 메뉴 고유 스토리(STORY) — 카드마다 다른 글이어야 "진짜 사람이 골랐다"고 읽힌다 */
        if (STORY[pr.id]) { s.push(STORY[pr.id]); }
        if (pr.cat === '단백질 간편식') {
          s.push('뭘 먹을지 애매한 ' + (hasBf ? '아침·간식' : '간식') + '에 이걸 끼우면, 부족해지기 쉬운 하루 단백질 목표 ' + prot + 'g의 ' + pct + '%가 조용히 채워져요.');
          if (glp1) { s.push('비만치료제 감량분의 25~40%는 근육으로 빠질 수 있어요 — 적게 먹는 지금일수록 단백질 밀도가 높은 메뉴가 근육을 지켜줘요.'); }
          else if (pr.sugar <= 0.5) { s.push('당류 ' + pr.sugar + 'g — 혈당을 흔들지 않아서, 먹고 나서 단 게 더 당기는 악순환이 없어요.'); }
        } else {
          var dk = Math.round(pm.k - pr.kcal);
          /* 칼로리 문장도 변형 로테이션 — 같은 문장이 카드마다 반복되면 템플릿 티가 난다 */
          if (dk >= 0) {
            s.push([
              '내 한 끼 목표 ' + pm.k.toLocaleString() + 'kcal보다 ' + dk + 'kcal 가벼워서, 이 끼니는 계산하지 않고 다 드셔도 목표 안이에요.',
              pr.kcal + 'kcal — 한 끼 목표에 ' + dk + 'kcal 여유를 남겨서, 과일 하나쯤 곁들여도 목표 안이에요.'
            ][vi % 2]);
          } else {
            s.push([
              '한 끼 목표보다 ' + Math.abs(dk) + 'kcal 높지만 단백질 ' + pr.p + 'g이 포만감을 오래 끌어 간식·야식이 줄어요 — 다음 끼니만 가볍게 가면 하루 총량은 지켜져요.',
              pr.kcal + 'kcal로 목표보다 ' + Math.abs(dk) + 'kcal 위지만, 하루에 이 끼니 하나만 든든히 가고 나머지를 가볍게 가는 배치가 오히려 오래가요.',
              '목표보다 조금 무거운 ' + pr.kcal + 'kcal — 그래도 어중간하게 먹고 야식으로 이어지는 것보다, 한 끼를 제대로 먹는 쪽이 하루 합계로는 남는 장사예요.'
            ][vi % 3]);
          }
          if (glp1) {
            s.push('약으로 식사량이 줄어든 지금, 한 팩에 단백질 ' + pr.p + 'g — 감량분이 근육으로 빠지지 않게 소량·고단백으로 설계된 선택이에요.');
          } else if (goal === 'cut') {
            /* 같은 근거 문장이 카드마다 반복되지 않게 메뉴 순번으로 로테이션 */
            s.push([
              '단백질은 ' + pr.p + 'g, 하루 목표의 ' + pct + '% — 감량 때 지방보다 근육이 먼저 빠지는 걸 막아주는 양이에요.',
              '단백질 ' + pr.p + 'g을 챙기면 같은 감량이어도 근육이 남아요 — 요요를 막는 건 결국 근육량이에요.',
              '한 끼 단백질 ' + pr.p + 'g — 배고픔을 가장 오래 막아주는 영양소라, 저녁 폭식을 줄이는 실전 장치예요.',
              '단백질 ' + pr.p + 'g(하루 목표의 ' + pct + '%) — 단백질이 많은 끼니는 소화에 열량을 더 써서 같은 칼로리여도 유리해요.'
            ][vi % 4]);
          } else if (goal === 'bulk') {
            s.push([
              '단백질 ' + pr.p + 'g — 하루 목표의 ' + pct + '%. 늘린 칼로리가 지방이 아니라 근육으로 가게 하는 재료예요.',
              '한 끼 단백질 ' + pr.p + 'g — 증량기에는 매 끼니 단백질을 고르게 나눠 먹는 게 합성에 가장 유리해요.'
            ][vi % 2]);
          } else {
            s.push([
              '단백질 ' + pr.p + 'g(하루 목표의 ' + pct + '%) — 유지 기간에도 근육량과 기초대사량을 지켜줘요.',
              '한 끼 단백질 ' + pr.p + 'g — 체중이 그대로여도 근육을 지키면 몸의 라인과 컨디션이 달라져요.'
            ][vi % 2]);
          }
          if (mt === 'lowsalt' && pr.sodium <= 600) { s.push('나트륨 ' + pr.sodium + 'mg — 저염식으로 답해주셔서, 짠 메뉴는 순위에서 뺐어요.'); }
          else if (mt === 'spicy' && pr.spicy) { s.push('매콤한 맛 — 매운 게 당기는 날, 배달앱으로 새지 않게 식단 안에서 해결하라고 넣었어요.'); }
          else if (effInt === 'soft' && ['jeyuk', 'bulgogi', 'duck', 'hambak'].indexOf(pr.id) !== -1) { s.push('"맛있게 오래"를 고르셨죠 — 식단은 맛있어야 계속돼요. 맛 때문에 무너지지 말라고 넣은 메뉴예요.'); }
        }
        return s.slice(0, 3).join(' ');
      }
      /* 추천 이유 키워드 칩 — 숫자 박힌 카피로 "왜 이 메뉴인지"를 직관적으로 */
      function reasonTags(pr) {
        var t = [];
        if (pr.p >= 30 || pr.p / pr.kcal >= 0.09) { t.push('단백질 ' + pr.p + 'g'); }
        if (pr.sugar <= 1) { t.push('당류 ' + pr.sugar + 'g뿐'); }
        if (pr.kcal < 450) { t.push('가벼운 ' + pr.kcal + 'kcal'); }
        if (pr.sodium <= 500) { t.push('저염'); }
        if (pr.spicy) { t.push('매콤'); }
        return t.slice(0, 2);
      }
      var dayRowsHtml = [0, 1, 2].map(function(d) {
        var n = mains.length, lunch = mains[d % n], dinner = mains[(d + 2) % n];
        if (dinner.id === lunch.id) { dinner = mains[(d + 1) % n]; }
        var rows = [];
        if (hasBf) { rows.push(['아침', chB]); }
        rows.push(['점심', lunch]); rows.push(['저녁', dinner]);
        if (chickSnack) { rows.push(['간식', pById('chick100')]); }
        return '<div class="yd-cu-day"><div class="yd-cu-day-h"><b>' + (d + 1) + '일차 구성</b><span>' + (d === 0 ? '오늘 시작 구성' : '메뉴 로테이션') + '</span></div>' +
          rows.map(function(r) {
            return '<div class="yd-cu-row"><span class="e">' + r[1].emoji + '</span><div class="t">' +
              '<div class="nm2">' + r[1].name + '</div>' +
              '<div class="tg"><i class="c">' + r[1].cat + '</i>' + reasonTags(r[1]).map(function(x) { return '<i>' + x + '</i>'; }).join('') + '</div>' +
              '<div class="nu">' + r[0] + ' · ' + r[1].kcal + 'kcal · 단백질 ' + r[1].p + 'g · 당류 ' + r[1].sugar + 'g</div>' +
              '</div></div>';
          }).join('') + '</div>';
      }).join('');

      var whyUniq = {}, whyMenus = [];
      mains.concat(hasBf ? [chB] : []).concat(chickSnack ? [pById('chick100')] : []).forEach(function(p2) {
        if (p2 && !whyUniq[p2.id]) { whyUniq[p2.id] = 1; whyMenus.push(p2); }
      });
      var whyHtml = whyMenus.map(function(p2, wi) {
        return '<div class="yd-cu-why"><div class="w-h"><span class="e">' + p2.emoji + '</span><div class="w-t">' +
          '<div class="nm2">' + p2.name + '</div>' +
          '<div class="tg"><i class="c">' + p2.cat + '</i>' + reasonTags(p2).map(function(x) { return '<i>' + x + '</i>'; }).join('') + '</div>' +
          '</div></div><p>' + whyCopy(p2, wi) + '</p></div>';
      }).join('');

      /* 감량/증량 예상 — 하루 적자(섭취 기준)를 선택 기간으로 환산(1kg≈7,700kcal, 1개월≈30.4일).
         다크 히어로에 몰아넣지 않고 독립 카드로 분리(빼곡함 지적, 2026-09-02) */
      var projTxt = '';
      if (goal === 'cut' && deficit > 0) {
        var lossKg = Math.round(deficit * 30.4 * period / 7700 * 10) / 10;
        projTxt = '<div class="yd-cu-proj">📉 이대로 <b>' + period + '개월</b> 진행하면<br>약 <b>' + lossKg + 'kg 감량</b>이 예상돼요' + (targetW && targetW < w ? '<em>목표 ' + targetW + 'kg 페이스</em>' : '') + '<small>섭취 칼로리 기준 · 1kg ≈ 7,700kcal 환산</small></div>';
      } else if (goal === 'bulk') {
        var gainKg = Math.round(300 * 30.4 * period / 7700 * 10) / 10;
        projTxt = '<div class="yd-cu-proj">📈 이대로 <b>' + period + '개월</b> 진행하면<br>약 <b>' + gainKg + 'kg 증량</b> 페이스예요<small>섭취 칼로리 기준 · 1kg ≈ 7,700kcal 환산</small></div>';
      }

      el('result').innerHTML =
        '<div class="yd-cu-top"><button type="button" class="yd-cu-back" data-cu="edit">‹ 답변 수정</button><div class="yd-cu-count">검사 완료 ✓</div></div>' +
        '<div class="yd-cu-head">' +
          '<div class="who">' + (sex === 'm' ? '남성' : '여성') + ' · ' + age + '세 · ' + h + 'cm · ' + w + 'kg · ' + goalTxt + (glp1 ? ' · 비만치료제 병행' : '') + '</div>' +
          '<div class="lb">목표 달성을 위한 1일 권장 섭취량</div>' +
          '<div class="k">' + kcal.toLocaleString() + '<small> kcal</small></div>' +
        '</div>' +
        projTxt +
        '<div class="yd-cu-pm"><h4>1일 권장 탄·단·지</h4>' +
          '<div class="yd-cu-pm-grid c3"><div><b>' + carb + 'g</b><span>탄수화물</span></div><div><b>' + prot + 'g</b><span>단백질</span></div><div><b>' + fat + 'g</b><span>지방</span></div></div></div>' +
        '<div class="yd-cu-pm"><h4>목표 달성을 위한 한 끼 권장 섭취량 <span>하루 ' + mainMealN + '끼' + (hasSnack ? ' + 간식' : '') + ' 기준</span></h4>' +
          '<div class="yd-cu-pm-grid"><div><b>' + pm.k.toLocaleString() + '</b><span>kcal</span></div><div><b>' + pm.c + 'g</b><span>탄수화물</span></div><div><b>' + pm.p + 'g</b><span>단백질</span></div><div><b>' + pm.f + 'g</b><span>지방</span></div></div></div>' +
        '<div class="yd-cu-basenote">기초대사량 ' + Math.round(bmr).toLocaleString() + 'kcal · 하루 소비 ' + Math.round(tdee).toLocaleString() + 'kcal — 권장량과 감량 예상은 섭취 칼로리 기준이에요' + paceTxt + (glp1 ? '<br>💊 근손실 방지 고단백 · 소량 설계' : '') + '</div>' +
        '<div class="yd-cu-sec"><h4>왜 이 메뉴냐면요</h4><span>' + [goalTxt, intTxt, mtTxt].filter(Boolean).join(' · ') + ' 기준</span></div>' +
        '<div class="yd-cu-copy">판매순·리뷰순이 아니에요. 방금 답해주신 13가지로 계산한 <b>내 한 끼 목표 ' + pm.k.toLocaleString() + 'kcal · 하루 단백질 ' + prot + 'g</b>을 기준으로, 메뉴마다 넣은 이유를 적어뒀어요.</div>' +
        whyHtml +
        '<div class="yd-cu-sec"><h4>이렇게 드셔보세요</h4><span>이틀 연속 같은 메뉴 없음</span></div>' +
        '<div class="yd-cu-copy">점심·저녁은 위 메뉴를 번갈아 — 질리지 않아야 식단이 계속되니까요.</div>' +
        dayRowsHtml +
        '<details class="yd-cu-logic"><summary>이 추천, 어떻게 계산했나요?</summary><div class="b">' +
          '<p><b>① 목표 칼로리</b> — 기초대사량(Mifflin-St Jeor)×활동계수로 하루 소비량을 구하고, 목표 체중·기간에서 필요한 하루 적자량을 역산합니다(1kg≈7,700kcal, 안전 범위 내).</p>' +
          '<p><b>② 탄단지</b> — 단백질은 체중 1kg당 ' + pRate + 'g, 지방은 총열량의 ' + (glp1 ? 20 : 25) + '%, 나머지가 탄수화물.</p>' +
          '<p><b>③ 제품 매칭</b> — 전 메뉴의 실제 영양성분표로 단백질 밀도·한 끼 적합도·당류·나트륨·선호·강도를 점수화합니다. 리뷰순이 아니라 내 목표와의 거리.</p>' +
          '<p style="color:var(--yd-cc-olive)">※ 일반적 영양 기준의 참고용 안내이며, 질환이 있는 경우 전문의와 상담하세요.</p>' +
        '</div></details>' +
        '<div class="yd-cu-sec"><h4>하루 1팩만 바꿔보세요</h4><span>1·2주 시작 플랜</span></div>' +
        '<div class="yd-cu-copy">하루 <b>한 끼만 윤식단으로</b> 바꿔도 그날 식사가 목표 안으로 들어옵니다 — 위 추천 메뉴로 바로 담아드려요</div>' +
        '<div data-cu="cartbox"><div class="yd-cu-cart"><div class="yd-cu-cart-msg">추천 구성을 불러오고 있어요…</div></div></div>' +
        '<a class="yd-cu-btn ghost" href="/soonsoodanback">단백질 간편식 보러 가기</a>' +
        '<button type="button" class="yd-cu-btn ghost" data-cu="redo" style="margin-top:8px">처음부터 다시 검사하기</button>';

      el('edit').addEventListener('click', function() { qi = Q.length - 1; showPane('quiz'); renderQ(); });
      el('redo').addEventListener('click', function() { ans = {}; qi = 0; showPane('quiz'); renderQ(); });
      loadPlans();
      showPane('result');

      try {
        var log = JSON.parse(localStorage.getItem('yd_curation_data') || '[]');
        log.push({ t: Date.now(), ans: ans, kcal: kcal, prot: prot });
        localStorage.setItem('yd_curation_data', JSON.stringify(log.slice(-20)));
      } catch (e) {}
      ydMark('curation', true, '큐레이션 결과 렌더(' + kcal + 'kcal)');
    }

    /* 주간 식단표(1·2주 탭)는 v3.145에서 삭제 — 모바일에서 표가 너무 작아 전달력이 없다는 소유자 판단.
       "일차별 구성" 카드(큰 타이포+추천 이유 칩)가 그 역할을 대신한다. */

    /* ═══ 추천 구성 장바구니 실담기 ═══
       추천 메뉴를 실판매 상품 옵션에 매핑해 add_cart 계약(cartCarryAddItem)으로 실제로 담는다.
       - 매핑 키는 옵션 "이름" 정규식 — 옵션 코드는 관리자 수정 시 바뀌므로 클릭 시점에
         OMS_get_product로 실옵션을 대조해 코드·가격·판매상태를 확정한다.
       - 도시락·간편식 팩은 672(단품 골라담기)의 필수/추가구성 옵션, 커리는 1198.
       - 672는 필수옵션(도시락) 없이 추가구성만은 담기지 않는다 — 담기 전 검증.
       - 담기 확증은 네이티브 팝업이 아니라 장바구니 API 재조회의 옵션별 수량 증가로만 판정. */
    var CART_MAP = { /*YD-CURATION-MAP:START*/
      'orig-l': { prod: 672, req: 1, m: /오리지널/, not: /\[S\]|S\s*사이즈|소스\s*포함/ },
      'orig-s': { prod: 672, req: 1, m: /\[S\]\s*오리지널|오리지널\s*S\s*사이즈/, not: /소스\s*포함/ },
      'bulgogi': { prod: 672, req: 1, m: /단짠\s*불고기/ },
      'jeyuk': { prod: 672, req: 1, m: /직화\s*제육볶음/ },
      'duck': { prod: 672, req: 1, m: /훈제오리/ },
      'chick100': { prod: 672, m: /닭가슴살\s*100g/ },
      'chick150': { prod: 672, m: /닭가슴살\s*150g/ },
      'lsjeyuk': { prod: 672, m: /저당\s*직화제육/ },
      'lsbulg': { prod: 672, m: /저당\s*석쇠불고기/ },
      'hambak': { prod: 672, m: /저당함박\s*150g/ },
      'bal-cur': { prod: 1198, m: /마살라\s*핫\s*커리/ },
      'bal-tom': null
    }; /*YD-CURATION-MAP:END*/

    function recommendedItems() {
      var list = ctx.mains.slice();
      if (ctx.hasBf) { list.push(ctx.chB); }
      if (ctx.chickSnack) { list.push(pById('chick100')); }
      var seen = {}, out = [];
      list.forEach(function(p) { if (p && !seen[p.id]) { seen[p.id] = 1; out.push(p); } });
      return out;
    }
    function fetchProd(idx) {
      return fetch('/ajax/oms/OMS_get_product.cm?prod_idx=' + encodeURIComponent(idx), {
        credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
      }).then(function(r) {
        if (!r.ok) { throw new Error('prod_http_' + r.status); }
        return r.json();
      }).then(function(j) {
        if (!j || !j.data) { throw new Error('prod_schema'); }
        return j.data;
      });
    }
    function arrz(x) { return Array.isArray(x) ? x : (x == null ? [] : [x]); }
    /* 판매 중(SALE)인 옵션 가운데 딱 하나만 맞을 때만 쓴다 — 숨긴 옵션은 건너뛰고, 둘 이상 맞으면
       엉뚱한 메뉴를 담지 않게 비운다. req가 있으면 필수 묶음(도시락)에서만 찾는다(추가구성에도 같은 메뉴 이름이 있음). */
    function matchOption(product, mp) { /*YD-CURATION-MATCH:START*/
      var groups = Array.isArray(product.options) ? product.options : [], hits = [];
      groups.forEach(function(grp) {
        var vals = grp.value_list || {};
        var req = grp.is_require === true || grp.is_require === 'Y' || grp.is_require === 1;
        if (mp.req && !req) { return; }
        Object.keys(vals).forEach(function(code) {
          var name = String(vals[code]);
          if (!mp.m.test(name) || (mp.not && mp.not.test(name))) { return; }
          var detail = (Array.isArray(product.options_detail) ? product.options_detail : []).filter(function(d) {
            var oc = arrz(d.option_code_list), vc = arrz(d.value_code_list);
            return oc.length === 1 && String(oc[0]) === String(grp.code) && String(vc[0]) === String(code);
          })[0];
          if (!detail || String(detail.status || '').toUpperCase() !== 'SALE') { return; }
          /* OMS 응답의 옵션상세 코드 필드는 code — 장바구니 API의 option_detail_code와 같은 값(실측) */
          hits.push({ req: req, dc: detail.option_detail_code || detail.code, price: Number(detail.price) || 0,
                      oc: [String(grp.code)], vc: [String(code)], on: [String(grp.name)], vn: [name] });
        });
      });
      return hits.length === 1 ? hits[0] : null;
    } /*YD-CURATION-MATCH:END*/
    function buildCandidates(list) {
      var items = list || recommendedItems();
      var prodSet = {};
      items.forEach(function(p) { var mp = CART_MAP[p.id]; if (mp) { prodSet[mp.prod] = 1; } });
      var idxs = Object.keys(prodSet);
      return Promise.all(idxs.map(fetchProd)).then(function(datas) {
        var byIdx = {};
        idxs.forEach(function(idx, i) { byIdx[idx] = datas[i]; });
        return items.map(function(p) {
          var mp = CART_MAP[p.id];
          var product = mp && byIdx[mp.prod];
          var orderable = product && product.deleted !== true && String(product.prod_status || '').toLowerCase() === 'sale';
          return {
            p: p,
            prod: mp && mp.prod,
            tpl: (product && product.shipping_template_code) || '',
            opt: (mp && orderable) ? matchOption(product, mp) : null
          };
        });
      });
    }
    function cartSnapshot() {
      return fetch(CONFIG.CART_API, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })
        .then(function(r) {
          if (!r.ok) { throw new Error('cart_http_' + r.status); }
          return r.json();
        });
    }
    function verifyAdded(before, expect, round) {
      return cartSnapshot().then(function(payload) {
        var now = cartCarryPayloadCounts(payload);
        var missing = Object.keys(expect).filter(function(key) {
          return (cartCarryCount(now[key]) || 0) < (cartCarryCount(before[key]) || 0) + expect[key];
        });
        if (!missing.length) { return true; }
        if (round >= 8) { throw new Error('cart_verify_missing_' + missing.length); }
        return new Promise(function(res) { window.setTimeout(res, 400); }).then(function() {
          return verifyAdded(before, expect, round + 1);
        });
      });
    }
    /* 시작 플랜 2종 — 1주는 7팩 고정(집중 상위 3메뉴), 2주는 도시락 풀 전체 로테이션으로
       메뉴 다양성을 넓혀 14팩을 지향하되, 실판가 기준 소유자 지정 상한 59,900원을 넘기 직전에
       멈춘다(현 단가로는 약 10팩·5만원대 안착 — 14팩 실판가는 7만원대라 상한 우선, 2026-09-02 지시).
       담기 성공은 장바구니 API 재조회로 확증한 뒤 /shop_cart로 바로 이동한다. */
    function allocPacks(dishes, maxPacks, priceCap) {
      var rows = dishes.map(function(c) { return { c: c, qty: 0 }; });
      var total = 0, n = 0;
      while (n < maxPacks) {
        var row = rows[n % rows.length];
        if (priceCap && total + row.c.opt.price > priceCap) { break; }
        row.qty += 1; total += row.c.opt.price; n++;
      }
      return { rows: rows.filter(function(r) { return r.qty > 0; }), total: total, packs: n };
    }
    function loadPlans() {
      var box = el('cartbox');
      if (!box) { return; }
      var fallbackHtml = '<div class="yd-cu-cart"><div class="yd-cu-cart-msg err">추천 구성을 불러오지 못했어요. ' +
        '<a href="/shop_view/?idx=672" style="color:inherit;text-decoration:underline">상품 페이지에서 직접 담기 ›</a></div></div>';
      buildCandidates((ctx && ctx.dishPool && ctx.dishPool.length) ? ctx.dishPool : null).then(function(cands) {
        var dishes = cands.filter(function(c) { return c.opt && c.prod === 672 && c.opt.req; });
        if (!dishes.length) { box.innerHTML = fallbackHtml; return; }
        var w1 = allocPacks(dishes.slice(0, 3), 7, 0);
        var w2 = allocPacks(dishes, 14, 59900);
        var plans = [
          { id: 'w1', name: '1주 관리', a: w1, desc: '매일 1팩 × 1주' },
          { id: 'w2', name: '2주 관리', a: w2, desc: w2.packs === 14 ? '매일 1팩 × 2주' : (w2.packs === 10 ? '평일 1팩 × 2주' : '하루 1팩 · 약 2주') }
        ].map(function(p) {
          p.rows = p.a.rows; p.total = p.a.total; p.packs = p.a.packs;
          p.band = Math.floor(p.total / 10000) + '만원대';
          return p;
        });
        var picked = 'w1';
        function draw() {
          var plan = plans.filter(function(p) { return p.id === picked; })[0];
          box.innerHTML =
            '<div class="yd-cu-cart">' +
            '<div class="yd-cu-plans">' +
            plans.map(function(p) {
              return '<button type="button" class="yd-cu-plan' + (p.id === picked ? ' sel' : '') + '" data-plan="' + p.id + '">' +
                '<span class="bd">' + p.band + '</span><b>' + p.name + '</b>' +
                '<span class="pr">' + p.total.toLocaleString() + '원</span>' +
                '<small>' + p.desc + ' · ' + p.packs + '팩</small></button>';
            }).join('') +
            '</div>' +
            '<div class="yd-cu-cart-msg" style="margin:10px 0 2px"><b>' + plan.name + '</b> — 추천 메뉴 ' + plan.rows.length + '가지를 섞어 총 ' + plan.packs + '팩. 하루 한 끼만 윤식단으로 바꾸는 구성이에요. 메뉴·수량은 장바구니에서 조절할 수 있어요.</div>' +
            plan.rows.map(function(r) {
              return '<div class="yd-cu-cart-row"><span class="nm">' + r.c.opt.vn[0] + '<small>' + r.c.p.name + '</small></span>' +
                '<span class="pr">' + r.qty + '팩 · ' + (r.c.opt.price * r.qty).toLocaleString() + '원</span></div>';
            }).join('') +
            '<div class="yd-cu-cart-total"><span>합계 ' + plan.packs + '팩</span><b>' + plan.total.toLocaleString() + '원</b></div>' +
            '<button type="button" class="yd-cu-btn red" data-cu="cartgo" style="margin-top:10px">이 플랜 장바구니에 담기</button>' +
            '<div class="yd-cu-cart-msg" data-cu="cartmsg"></div>' +
            '</div>';
          qsa('.yd-cu-plan', box).forEach(function(btn) {
            btn.addEventListener('click', function() {
              picked = btn.getAttribute('data-plan');
              draw();
            });
          });
          box.querySelector('[data-cu="cartgo"]').addEventListener('click', function() { addPlan(plan, this); });
        }
        draw();
      }).catch(function(err) {
        box.innerHTML = fallbackHtml;
        ydTrace('큐레이션 플랜 구성 조회 실패: ' + String(err && err.message || err).slice(0, 60));
      });

      function addPlan(plan, goBtn) {
        if (goBtn.disabled) { return; }
        var msg = box.querySelector('[data-cu="cartmsg"]');
        goBtn.disabled = true; goBtn.textContent = '담는 중…';
        msg.className = 'yd-cu-cart-msg'; msg.textContent = '';
        var item = { prodIdx: 672, tpl: plan.rows[0].c.tpl };
        var missing = plan.rows.map(function(r) {
          return { dc: r.c.opt.dc, req: r.c.opt.req, cnt: r.qty, up: r.c.opt.price,
                   oc: r.c.opt.oc, vc: r.c.opt.vc, on: r.c.opt.on, vn: r.c.opt.vn };
        });
        var expect = {};
        plan.rows.forEach(function(r) {
          var key = cartCarryOptionKey(672, { option_detail_code: r.c.opt.dc });
          expect[key] = (expect[key] || 0) + r.qty;
        });
        var before = null;
        cartSnapshot().then(function(payload) {
          before = cartCarryPayloadCounts(payload);
          return cartCarryAddItem(item, missing, 0);
        }).then(function() {
          return verifyAdded(before, expect, 0);
        }).then(function() {
          goBtn.textContent = '담기 완료 — 장바구니로 이동합니다';
          msg.className = 'yd-cu-cart-msg';
          msg.textContent = plan.name + ' ' + plan.packs + '팩을 장바구니에 담았어요.';
          ydTrace('큐레이션 플랜 실담기(' + plan.id + ', ' + plan.packs + '팩) — 재조회 확증 후 장바구니 이동');
          window.setTimeout(function() { window.location.href = '/shop_cart'; }, 600);
        }).catch(function(err) {
          goBtn.disabled = false; goBtn.textContent = '이 플랜 장바구니에 담기';
          msg.className = 'yd-cu-cart-msg err';
          msg.innerHTML = '장바구니 반영을 확인하지 못했어요. <a href="/shop_view/?idx=672" style="color:inherit;text-decoration:underline">상품 페이지에서 직접 담기 ›</a>';
          ydTrace('큐레이션 플랜 실담기 실패: ' + String(err && err.message || err).slice(0, 60));
        });
      }
    }
  }

  /* ═══ 모바일 하단 탭바 「쇼핑」→「데이터로 관리하기」 교체 ═══
     하단 탭바 = 아임웹 이미지맵 위젯(5탭 스트립 이미지 1장 + 투명 앵커 5개, 페이지마다 섹션 id 다름).
     내용 기반 탐지(/main 앵커와 같은 _img_box의 /shop_all 앵커) 후:
     - href를 /cardio-calc(유산소 칼로리 계산기)로 교체
     - 이미지에 구워진 쇼핑 아이콘·라벨을 흰 패치(차트 아이콘+「데이터 관리」)로 덮음
       (풀네임 「데이터로 관리하기」는 58px 슬롯에 안 들어가 축약 — GNB에는 풀네임 유지)
     - /cardio-calc·/459(데이터로 관리하기 대카테고리)에서는 활성색(#3D4224)
     섹션은 정적 아임웹 DOM(React 아님) — 1회 적용+지연 재시도 2회, data-yd-datatab 멱등 가드. */
  function bindDataTabSwap() {
    var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">' +
      '<line x1="5.5" y1="21.5" x2="5.5" y2="14"></line>' +
      '<line x1="12" y1="21.5" x2="12" y2="2.5"></line>' +
      '<line x1="18.5" y1="21.5" x2="18.5" y2="8.5"></line></svg>';
    function apply() {
      var applied = 0;
      qsa('.widget.image_map ._img_box').forEach(function(box) {
        var target = box.querySelector('a[href="/shop_all"], a[data-yd-datatab]');
        if (!target || !box.querySelector('a[href="/main"]')) return; /* 하단 탭바 확증 */
        applied++;
        if (target.getAttribute('data-yd-datatab')) return; /* 멱등 */
        target.setAttribute('data-yd-datatab', '1');
        target.setAttribute('href', '/cardio-calc');
        target.setAttribute('aria-label', '데이터로 관리하기 — 유산소 칼로리 계산기');
        var sr = target.querySelector('.sr-only');
        if (sr) sr.textContent = '데이터로 관리하기'; else target.title = '데이터로 관리하기';
        var on = /^\/(cardio-calc|459)\/?$/.test(location.pathname);
        var patch = document.createElement('span');
        patch.className = 'yd-datatab-patch' + (on ? ' yd-datatab-on' : '');
        patch.innerHTML = ICON + '<span>데이터 관리</span>';
        target.appendChild(patch);
      });
      return applied;
    }
    var n = apply();
    if (n) { ydMark('dataTabSwap', true, '하단 탭 교체 ' + n + '건'); }
    /* 섹션 지연 렌더 대비 재시도(멱등) — 최종 결과만 마킹 */
    window.setTimeout(function() { apply(); }, 1500);
    window.setTimeout(function() {
      var total = apply();
      if (total) { ydMark('dataTabSwap', true, '하단 탭 교체 ' + total + '건'); }
    }, 4000);
  }

  /* ═══ GNB 「데이터로 관리하기」 드롭다운 → 허브 직행 ═══
     GNB의 데이터로 관리하기 탭은 아임웹 대카테고리(/459, has_child)라 클릭하면 작은
     드롭다운 서브메뉴가 열리는 구조 — 클릭 즉시 /cardio-calc(데이터 허브)로 이동하게 바꾼다.
     - /459 앵커 전부 href 교체(데스크톱 GNB·모바일 헤더·서브메뉴 공통, 멱등 가드)
     - 캡처 단계 클릭 가로채기로 dropdown-toggle의 preventDefault(토글만 하고 이동 안 함) 무력화
     - /459 카테고리 페이지로 직접 진입한 경우도 허브로 즉시 이동
     - 데스크톱 hover 드롭다운(CSS)은 그대로 두되, 서브메뉴 항목도 각자 링크로 동작 */
  var gnbDataDirectBooted = false;
  function bindGnbDataDirect() {
    if (gnbDataDirectBooted) { return; }
    gnbDataDirectBooted = true;
    if (/^\/459\/?$/.test(location.pathname)) {
      ydMark('gnbDataDirect', true, '/459 진입 → /cardio-calc 이동');
      window.location.replace('/cardio-calc');
      return;
    }
    function apply() {
      var n = 0;
      qsa('a[href="/459"]').forEach(function(a) {
        if (a.getAttribute('data-yd-gnb-direct')) { return; }
        a.setAttribute('data-yd-gnb-direct', '1');
        a.setAttribute('href', '/cardio-calc');
        n++;
      });
      return n;
    }
    document.addEventListener('click', function(e) {
      var t = e.target;
      var a = t && t.closest ? t.closest('a[data-yd-gnb-direct]') : null;
      if (!a) { return; }
      e.preventDefault();
      e.stopPropagation();
      window.location.href = '/cardio-calc';
    }, true);
    var n = apply();
    ydMark('gnbDataDirect', true, 'GNB 데이터 탭 직행 교체 ' + n + '건');
    /* 지연 렌더(모바일 메뉴 등) 대비 재시도 — 멱등 */
    window.setTimeout(apply, 1500);
    window.setTimeout(function() {
      var total = apply();
      if (total) { ydMark('gnbDataDirect', true, 'GNB 데이터 탭 직행 교체 +' + total + '건(지연분)'); }
    }, 4000);
  }

  /* 안 보이는 사진 받지 않기는 즉시 부팅 — 아임웹이 DOMContentLoaded에서 추천 슬라이드(owl)를 먼저 만들기 때문에
     onReady에 두면 늦는다(실측: 가드 설치 전에 w=800 사진 요청이 나감) */
  try { bindHiddenImageSaver(); } catch (err) {}

  /* 옵션 플로우는 본문 파싱 직후 즉시 부팅 (yd-bs-root 가드로 중복 방지) */
  try { bindOptionFlow(); } catch (err) {}

  /* 하단 탭바 쇼핑→데이터 관리 교체도 즉시 부팅 — onReady 대기 중 쇼핑 탭 노출(FOUC)·
     조기 탭 시 /shop_all 이동을 줄인다. 탭바 섹션은 본문 정적 DOM이라 이 시점에 이미 존재.
     data-yd-datatab 멱등 가드로 onReady 재호출과 충돌 없음. */
  try { bindDataTabSwap(); } catch (err) {}

  /* GNB 데이터 탭 직행도 즉시 부팅 — 헤더는 정적 DOM이라 이 시점에 존재. 부팅 1회 가드. */
  try { bindGnbDataDirect(); } catch (err) {}


  /* ═══ LM:START 댓글→DM 자료 페이지 (/dm_guide, 2026-10-21 대표 결정 · 10/21 설득 구조 재구축 r2) — 정본 vs:code/leadmagnet/footer/lm.js ═══
     정보릴스 댓글 '단백질' → 자동DM 링크 → 이 페이지. 자료 내용은 CDN JSON(leadmagnets.json, 원장 vs:code/leadmagnet)에서 읽어 그린다.
     흐름(기승전결): 영상 약속 이행(편별 훅) → 1단계 내 숫자 계산 → 결과 카드 + "평균만큼 먹으면 하루 {gap}g이 비어요" → 점심 한 팩이 답(결과 아래 상품)
       → 2단계 7일 식단표(오늘 요일부터, ★칸=상품 카드 + 직접 하면 한 줄) → 구매평 원문 → 반론 처리(접이식) → 3단계 ★칸 7팩 담기(+계산 뒤 고정 하단 버튼) → 확인·출처
     - ?lm=<id>(기본 lm01) · ?ep=<편>(편별 훅 문장) · draft 자료는 ?lm_preview=1에서만 보임
     - 들어온 utm_* 값을 상품 링크에 그대로 복사(값 변경 없음 — GA4 귀속 유지), 누른 자리는 이벤트 slot으로 잰다(result|table|end|fallback, 고정 버튼은 end+via:sticky)
     - 이벤트: yd_lm_view · yd_lm_calc · yd_lm_scroll(90%) · yd_lm_click{slot} · yd_lm_faq{q} · yd_lm_cart · yd_lm_cart_fail · yd_lm_convert(30일 귀속 구매)
     - 입력한 몸무게는 저장·전송하지 않는다(이벤트에도 넣지 않음)
     - 이 페이지는 온사이트 팝업(첫구매 2,000원 등) 제외 — bindOnsitePopups 맨 앞에서 isLeadMagnetPage() 확인
     - 실패하면 빈 화면 대신 "불러오지 못했어요 + 단백밥 골라담기 링크"
     - ★칸 담기는 /cardio-calc 큐레이션과 같은 계약: OMS_get_product로 클릭 시점 옵션·가격·판매상태 확인 → cartCarryAddItem → 장바구니 API 재조회로 확증 */
  var LM_BASE = 'https://2019yundiet-cloud.github.io/yundiet-web-assets/';
  var LM_ATTR_KEY = 'yd_lm_attrib';
  function isLeadMagnetPage() {
    return location.pathname.replace(/\/+$/, '').toLowerCase() === '/dm_guide';
  }
  function lmEsc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function lmFill(t, v) {
    return String(t || '').replace(/\{(\w+)\}/g, function(m, k) { return v[k] == null ? m : v[k]; });
  }
  /* 구매 완료 페이지: 30일 안에 자료 페이지를 본 사람이면 yd_lm_convert 1회(주문 주소 단위) */
  function lmConvertOnPurchase() {
    if (!/\/shop_payment_complete/.test(location.pathname)) return;
    try {
      var a = JSON.parse(window.localStorage.getItem(LM_ATTR_KEY) || 'null');
      if (!a || !a.id) return;
      var age = Date.now() - Number(a.at);
      if (!(age >= 0 && age < 30 * 864e5)) { window.localStorage.removeItem(LM_ATTR_KEY); return; }
      var key = location.pathname + location.search;
      if (a.done && a.done.indexOf(key) >= 0) return;
      a.done = (a.done || []).concat([key]).slice(-10);
      window.localStorage.setItem(LM_ATTR_KEY, JSON.stringify(a));
      ydGaEvent('yd_lm_convert', { lm_id: a.id, lm_rev: a.rev || 0, ep: a.ep || '', convert_action: 'purchase', days_since: Math.floor(age / 864e5) });
    } catch (err) {}
  }

  function bindLeadMagnetPage() {
    lmConvertOnPurchase();
    if (IS_IFRAME || !isLeadMagnetPage()) return;
    if (window.__ydLmBooted) return;
    window.__ydLmBooted = true;

    var qsp = new URLSearchParams(location.search);
    var LM_ID = String(qsp.get('lm') || 'lm01').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    var EP = String(qsp.get('ep') || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12);
    var PREVIEW = qsp.get('lm_preview') === '1';
    var UTM = [];
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function(k) {
      var v = qsp.get(k);
      if (v) UTM.push(k + '=' + encodeURIComponent(v));
    });
    function prodUrl(idx) {
      return '/shop_view/?idx=' + idx + (UTM.length ? '&' + UTM.join('&') : '');
    }

    /* 검색 노출 막기(DM 전용 자료) */
    try {
      var robots = document.querySelector('meta[name="robots"]');
      if (!robots) { robots = document.createElement('meta'); robots.setAttribute('name', 'robots'); document.head.appendChild(robots); }
      robots.setAttribute('content', 'noindex,nofollow');
    } catch (err) {}

    var tries = 0;
    function mountPoint() {
      var el = document.getElementById('yd-dm-guide');
      if (el) return el;
      return null;
    }
    function start() {
      var root = mountPoint();
      if (!root) {
        if (++tries < 12) { window.setTimeout(start, 250); return; }
        /* 코드 위젯이 없으면 본문 첫 섹션 앞에 직접 만든다 */
        var sec = document.querySelector('div[doz_type="section"]');
        root = document.createElement('div');
        root.id = 'yd-dm-guide';
        if (sec && sec.parentNode) sec.parentNode.insertBefore(root, sec); else document.body.appendChild(root);
      }
      load(root);
    }

    function fallback(root, why) {
      root.innerHTML = '<div class="lm-wrap"><div class="lm-fb">자료를 불러오지 못했어요.<br><br>' +
        '<a href="' + lmEsc(prodUrl(672)) + '" data-lm-slot="fallback">단백밥 골라담기에서 보기 ›</a></div></div>';
      var a = root.querySelector('[data-lm-slot]');
      if (a) a.addEventListener('click', function() { ydGaEvent('yd_lm_click', { lm_id: LM_ID, ep: EP, slot: 'fallback', prod_idx: 672 }); });
      ydMark('leadMagnetPage', false, '자료 로드 실패 — 대체 링크 표시 (' + why + ')');
    }

    function load(root) {
      var url = LM_BASE + 'leadmagnets.json?v=' + encodeURIComponent(ydStatus.version) + (PREVIEW ? '&t=' + Date.now() : '');
      var done = false;
      var timer = window.setTimeout(function() { if (!done) { done = true; fallback(root, 'timeout'); } }, 9000);
      fetch(url, { cache: PREVIEW ? 'no-store' : 'default' })
        .then(function(r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function(data) {
          if (done) return;
          done = true; window.clearTimeout(timer);
          var lm = data && data.items && data.items[LM_ID];
          if (!lm || !lm.page || (lm.draft && !PREVIEW)) { fallback(root, lm ? 'draft' : 'no_item'); return; }
          render(root, lm);
        })
        .catch(function(err) {
          if (done) return;
          done = true; window.clearTimeout(timer);
          fallback(root, String(err && err.message || err).slice(0, 40));
        });
    }

    /* 오늘 요일(한국 시간) → 식단표 배열(월=0 … 일=6) 자리 */
    function todayIdx() {
      try {
        var now = new Date(Date.now() + (9 * 60 + new Date().getTimezoneOffset()) * 60000);
        return (now.getDay() + 6) % 7;
      } catch (e) { return 0; }
    }

    function render(root, lm) {
      var P = lm.page, C = P.calc, R = P.result, PL = P.plan, IT = P.items, E = P.end, RV = P.reviews, FQ = P.faq, ST = P.steps || {};
      var MEDIA = LM_BASE + 'media/leadmagnet/' + LM_ID + '/';
      var REV = Number(lm.rev) || 0;
      var AVG = parseFloat(String(R.avg_value || '70.7')) || 70.7;
      function ev(name, extra) {
        ydGaEvent(name, Object.assign({ lm_id: LM_ID, lm_rev: REV, ep: EP }, extra || {}));
      }
      var state = { act: C.activity_default, meals: C.meals_default, day: 0, meal: 0, size: 'S', calced: false, dayIdx: todayIdx(), total: 0, packs: 0 };
      try { document.title = P.title + ' | 윤식단'; } catch (err) {}

      var epl = (EP && P.ep_lines && P.ep_lines[EP]) || (P.ep_lines && P.ep_lines['default']) || {};
      if (typeof epl === 'string') epl = { tag: epl, hook: P.headline || '', sub: '' };
      function stepTag(k) { return ST[k] ? '<span class="lm-step">' + lmEsc(ST[k]) + '</span>' : ''; }

      var h = '<div class="lm-wrap">' +
        /* 0. 약속 이행 + 편별 훅 */
        (epl.tag ? '<p class="lm-ep">' + lmEsc(epl.tag) + '</p>' : '') +
        '<div class="lm-k">' + lmEsc(P.kicker) + '</div><h1>' + lmEsc(P.title) + '</h1>' +
        (epl.hook ? '<p class="lm-hl">' + lmEsc(epl.hook) + '</p>' : '') +
        (epl.sub ? '<p class="lm-hsub">' + lmEsc(epl.sub) + '</p>' : '') +
        /* 1. 계산기 */
        '<div class="lm-card lm-calc">' +
          '<div class="lm-ct">' + stepTag('calc') + '<h2>' + lmEsc(C.title || C.button) + '</h2>' + (C.sub ? '<p class="lm-sub">' + lmEsc(C.sub) + '</p>' : '') + '</div>' +
          '<div class="lm-f"><label for="lm-w">' + lmEsc(C.weight_label) + '</label>' +
            '<div class="lm-w"><input id="lm-w" type="number" inputmode="decimal" min="' + C.weight_min + '" max="' + C.weight_max + '" step="0.1" placeholder="' + lmEsc(C.weight_placeholder) + '" autocomplete="off"><span>kg</span></div></div>' +
          '<div class="lm-f"><span class="lm-fl">' + lmEsc(C.activity_label) + '</span><div class="lm-seg" data-lm="act">' +
            C.activity.map(function(a) {
              return '<button type="button" data-v="' + lmEsc(a.id) + '" aria-pressed="' + (a.id === state.act) + '">' + lmEsc(a.label) + (a.sub ? '<small>' + lmEsc(a.sub) + '</small>' : '') + '</button>';
            }).join('') + '</div></div>' +
          '<div class="lm-f"><span class="lm-fl">' + lmEsc(C.meals_label) + '</span><div class="lm-seg" data-lm="meals">' +
            C.meals.map(function(m) { return '<button type="button" data-v="' + m + '" aria-pressed="' + (m === state.meals) + '">' + m + '끼</button>'; }).join('') + '</div></div>' +
          '<button type="button" class="lm-btn" data-lm="calc">' + lmEsc(C.button) + '</button>' +
          '<p class="lm-err" data-lm="err" hidden></p>' +
          '<p class="lm-priv">' + lmEsc(C.privacy) + '</p>' +
        '</div>' +
        /* 2. 결과 카드 → 빈 자리 → 점심 한 팩이 답 */
        '<div class="lm-res" data-lm="res" hidden>' +
          '<div class="lm-day" data-lm="day"></div><div class="lm-meal" data-lm="meal"></div>' +
          '<div class="lm-cap">' + lmEsc(R.capture) + '</div>' +
          '<div class="lm-gap"><div class="lm-gapl">' + lmEsc(R.avg_label) + ' <b>' + lmEsc(R.avg_value) + '</b> <small>(' + lmEsc(R.avg_src) + ')</small></div>' +
            '<div class="lm-gapv" data-lm="gap"></div></div>' +
          '<p class="lm-pain" data-lm="pain">' + lmEsc(R.pain) + '</p>' +
          '<p class="lm-turn">' + lmEsc(R.turn) + '</p>' +
          '<div class="lm-ad"><span class="lm-adl">' + lmEsc(R.product_label) + '</span>' +
            '<a class="lm-hero" data-lm-slot="result" data-prod="672" href="' + lmEsc(prodUrl(672)) + '">' +
              '<img data-lm="resimg" src="' + lmEsc(MEDIA + IT.db.img) + '" alt="단백밥 오리지널 실제 사진" width="420" height="315" loading="lazy" decoding="async">' +
              '<span class="lm-hero-t"><b data-lm="prodline"></b><small data-lm="fixline"></small><em>' + lmEsc(R.product_button) + ' ›</em></span></a>' +
          '</div>' +
        '</div>' +
        /* 3. 7일 식단표 */
        '<section class="lm-sec"><div class="lm-ct">' + stepTag('plan') + '<h2>' + lmEsc(PL.title) + '</h2><p class="lm-sub">' + lmEsc(PL.sub) + '</p></div>' +
          '<p class="lm-hint" data-lm="hint">' + lmEsc(PL.before_calc) + '</p>' +
          '<div class="lm-tabs" role="tablist">' + PL.days.map(function(d, i) {
            return '<button type="button" role="tab" data-i="' + i + '" aria-selected="' + (i === state.dayIdx) + '">' + lmEsc(d.day) +
              (i === state.dayIdx && PL.today ? '<small>' + lmEsc(PL.today) + '</small>' : '') + '</button>';
          }).join('') + '</div>' +
          '<div class="lm-card" data-lm="daybox"></div>' +
          '<div class="lm-week" data-lm="week"></div>' +
        '</section>' +
        /* 4. 구매평 원문 */
        (RV && RV.list && RV.list.length ? '<section class="lm-sec lm-rv"><h2>' + lmEsc(RV.title) + '</h2><p class="lm-sub">' + lmEsc(RV.sub) + '</p><div class="lm-rvl">' +
          RV.list.map(function(r) { return '<blockquote><p>' + lmEsc(r.text) + '</p><cite>' + lmEsc(r.meta) + '</cite></blockquote>'; }).join('') + '</div></section>' : '') +
        /* 5. 반론 처리(접이식) */
        (FQ && FQ.list && FQ.list.length ? '<section class="lm-sec lm-faq"><h2>' + lmEsc(FQ.title) + '</h2>' +
          FQ.list.map(function(f, i) { return '<details data-q="' + i + '"><summary>' + lmEsc(f.q) + '</summary><p data-lm-faq="' + i + '">' + lmEsc(f.a) + '</p></details>'; }).join('') + '</section>' : '') +
        /* 6. 끝 버튼 */
        '<section class="lm-sec lm-end" data-lm="endsec"><div class="lm-ct">' + stepTag('end') + '<h2>' + lmEsc(E.title) + '</h2>' + (E.sub ? '<p class="lm-sub">' + lmEsc(E.sub) + '</p>' : '') + '</div>' +
          '<span class="lm-adl">' + lmEsc(R.product_label) + '</span>' +
          '<div class="lm-strip" data-lm="strip"></div>' +
          '<button type="button" class="lm-btn" data-lm="cart" disabled>' + lmEsc(E.button) + '<small data-lm="total">' + lmEsc(E.loading) + '</small></button>' +
          '<p class="lm-unit" data-lm="unit"></p>' +
          '<p class="lm-compose" data-lm="compose"></p>' +
          '<div class="lm-msg" data-lm="cartmsg"></div>' +
          (E.next ? '<p class="lm-next">' + lmEsc(E.next) + '</p>' : '') +
          '<p>' + lmEsc(E.note) + '</p>' +
          '<p class="lm-diyline">' + lmEsc(E.diy_line) + '</p>' +
        '</section>' +
        /* 7. 주의·출처 */
        '<section class="lm-sec lm-foot"><h2>' + lmEsc(P.caution.title) + '</h2><ul class="lm-list">' +
          P.caution.lines.map(function(x) { return '<li>' + lmEsc(x) + '</li>'; }).join('') + '</ul>' +
          '<p class="lm-disc">' + lmEsc(P.caution.disclosure) + '</p>' +
          '<div style="margin-top:12px"><b>출처</b><ol>' + P.sources.map(function(s) {
            return '<li>' + lmEsc(s.text) + (s.url ? ' <a href="' + lmEsc(s.url) + '" target="_blank" rel="noopener nofollow">링크</a>' : '') + '</li>';
          }).join('') + '</ol></div>' +
        '</section>' +
      '</div>' +
      /* 고정 하단 버튼(계산 뒤·끝 버튼이 안 보일 때만) */
      '<div class="lm-sticky" data-lm="sticky" hidden><span class="lm-stl" data-lm="stl"></span><button type="button" data-lm="stbtn">' + lmEsc(E.sticky_button || '담기') + '</button></div>';
      root.innerHTML = h;
      function $(sel) { return root.querySelector(sel); }

      /* ── 상품 칸 정의(크기는 계산 결과로) ── */
      function starList() {
        return PL.days.map(function(d) {
          var s = d.star || {};
          if (s.item === 'bd') {
            return { day: d.day, meal: s.meal, prod: IT.bd.prod, name: IT.bd.name, protein: IT.bd.protein, img: IT.bd.img, rx: IT.bd.match, sauce: null };
          }
          var big = state.size === 'L';
          var sc = s.sauce && IT.sauces[s.sauce];
          return { day: d.day, meal: s.meal, prod: IT.db.prod, name: big ? IT.db.name_l : IT.db.name_s, protein: big ? IT.db.protein_l : IT.db.protein_s,
                   img: sc ? sc.img : IT.db.img, rx: big ? IT.db.match_l : IT.db.match_s, sauce: sc || null };
        });
      }

      function drawWeek() {
        var list = starList();
        var MN = PL.meal_names;
        $('[data-lm="week"]').innerHTML = list.map(function(s, i) {
          return '<button type="button" data-i="' + i + '" aria-pressed="' + (i === state.dayIdx) + '">' +
            '<img src="' + lmEsc(MEDIA + s.img) + '" alt="" loading="lazy" decoding="async"><b>' + lmEsc(s.day) + '</b><small>' + lmEsc(MN[s.meal] || '') + ' ★</small></button>';
        }).join('');
        Array.prototype.forEach.call(root.querySelectorAll('[data-lm="week"] button'), function(b) {
          b.addEventListener('click', function() { selectDay(Number(b.getAttribute('data-i'))); });
        });
      }

      function drawDay() {
        var d = PL.days[state.dayIdx];
        var star = starList()[state.dayIdx];
        var MN = PL.meal_names;
        var rows = ['breakfast', 'lunch', 'dinner', 'snack'].map(function(k) {
          var v = d[k];
          if (!v) return '';
          if (v !== '★') return '<div class="lm-row"><b>' + lmEsc(MN[k]) + '</b><div>' + lmEsc(v) + '</div></div>';
          return '<div class="lm-row star"><b>' + lmEsc(MN[k]) + ' ★</b><div>' +
            '<a class="lm-opt buy" data-lm-slot="table" data-prod="' + star.prod + '" href="' + lmEsc(prodUrl(star.prod)) + '">' +
              '<img src="' + lmEsc(MEDIA + star.img) + '" alt="' + lmEsc(star.name) + ' 실제 사진" width="420" height="315" loading="lazy" decoding="async">' +
              '<span class="lm-ot"><span class="lm-ol">' + lmEsc(PL.buy_label) + '</span>' +
              '<span class="lm-on">' + lmEsc(star.name) + (star.sauce ? ' + ' + lmEsc(star.sauce.label) : '') + '</span>' +
              '<span class="lm-op">단백질 ' + star.protein + 'g</span>' +
              '<span class="lm-os">' + lmEsc(IT.db.note) + (star.sauce ? ' · ' + lmEsc(IT.sauce_note) : '') + '</span>' +
              '<span class="lm-go">' + lmEsc(PL.go || '상품 보기 ›') + '</span></span></a>' +
            '<p class="lm-diy"><b>' + lmEsc(PL.diy_label) + '</b> <span class="lm-dt">' + lmEsc(d.diy) + '</span></p>' +
          '</div></div>';
        }).join('');
        $('[data-lm="daybox"]').innerHTML = '<p class="lm-theme">' + lmEsc(d.day) + '요일 · ' + lmEsc(d.theme) + '</p>' + rows +
          (d.why ? '<p class="lm-why">' + lmEsc(d.why) + '</p>' : '');
        Array.prototype.forEach.call(root.querySelectorAll('[data-lm="week"] button'), function(b) {
          b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-i')) === state.dayIdx));
        });
      }
      function selectDay(i) {
        state.dayIdx = i;
        Array.prototype.forEach.call(root.querySelectorAll('.lm-tabs button'), function(x) { x.setAttribute('aria-selected', String(Number(x.getAttribute('data-i')) === i)); });
        drawDay();
      }

      /* 끝 구성 띠(7칸 사진) */
      function drawStrip() {
        $('[data-lm="strip"]').innerHTML = starList().map(function(s) {
          return '<span><img src="' + lmEsc(MEDIA + s.img) + '" alt="" loading="lazy" decoding="async"><b>' + lmEsc(s.day) + '</b></span>';
        }).join('');
      }

      /* ── 계산기 ── */
      function pressSeg(name, val) {
        Array.prototype.forEach.call(root.querySelectorAll('[data-lm="' + name + '"] button'), function(b) {
          b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === String(val)));
        });
      }
      Array.prototype.forEach.call(root.querySelectorAll('[data-lm="act"] button'), function(b) {
        b.addEventListener('click', function() { state.act = b.getAttribute('data-v'); pressSeg('act', state.act); if (state.calced) calc(true); });
      });
      Array.prototype.forEach.call(root.querySelectorAll('[data-lm="meals"] button'), function(b) {
        b.addEventListener('click', function() { state.meals = Number(b.getAttribute('data-v')); pressSeg('meals', state.meals); if (state.calced) calc(true); });
      });
      function calc(silent) {
        var w = parseFloat(String($('#lm-w').value || '').replace(',', '.'));
        var err = $('[data-lm="err"]');
        if (!(w >= C.weight_min && w <= C.weight_max)) {
          err.textContent = C.error_weight; err.hidden = false;
          return;
        }
        err.hidden = true;
        var act = C.activity.filter(function(a) { return a.id === state.act; })[0] || C.activity[0];
        state.day = Math.round(w * act.factor);
        state.meal = Math.round(state.day / state.meals);
        var rule = R.size_rule || { s_max: 40, l_max: 52 };
        state.size = state.meal <= rule.s_max ? 'S' : 'L';
        var line = state.meal <= rule.s_max ? R.product_s : (state.meal <= rule.l_max ? R.product_l : R.product_l_plus);
        var prot = state.size === 'L' ? IT.db.protein_l : IT.db.protein_s;
        var gap = Math.round(state.day - AVG);
        var v = { day: state.day, meal: state.meal, meals: state.meals, gap: gap, p: prot };
        $('[data-lm="day"]').textContent = lmFill(R.day, v);
        $('[data-lm="meal"]').textContent = lmFill(R.meal, v);
        $('[data-lm="gap"]').textContent = lmFill(gap > 0 ? R.gap_pos : R.gap_neg, v);
        $('[data-lm="pain"]').hidden = !(gap > 0);
        $('[data-lm="prodline"]').textContent = lmFill(line, v);
        $('[data-lm="fixline"]').textContent = lmFill(R.fix_line || '', v);
        var ri = $('[data-lm="resimg"]');
        if (ri) ri.src = MEDIA + IT.db.img;
        var res = $('[data-lm="res"]');
        var first = res.hidden;
        res.hidden = false;
        $('[data-lm="hint"]').hidden = true;
        state.calced = true;
        drawDay();
        drawWeek();
        drawStrip();
        refreshTotal();
        updateSticky();
        /* 몸무게·g 값은 보내지 않는다 — 운동·끼니 선택과 크기 결과만 */
        if (!silent) ev('yd_lm_calc', { activity: act.id, meals: state.meals, size: state.size, first: first ? 1 : 0 });
        if (!silent && first) {
          try { res.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e2) {}
        }
      }
      $('[data-lm="calc"]').addEventListener('click', function() { calc(false); });
      $('#lm-w').addEventListener('keydown', function(e) { if (e.key === 'Enter') { e.preventDefault(); calc(false); } });

      /* ── 요일 탭 ── */
      Array.prototype.forEach.call(root.querySelectorAll('.lm-tabs button'), function(b) {
        b.addEventListener('click', function() { selectDay(Number(b.getAttribute('data-i'))); });
      });
      drawDay();
      drawWeek();
      drawStrip();

      /* ── 상품 링크 클릭 = 이벤트(위치) ── */
      root.addEventListener('click', function(e) {
        var a = e.target && e.target.closest && e.target.closest('a[data-lm-slot]');
        if (!a) return;
        ev('yd_lm_click', { slot: a.getAttribute('data-lm-slot'), prod_idx: Number(a.getAttribute('data-prod')) || 0, day: a.getAttribute('data-lm-slot') === 'table' ? PL.days[state.dayIdx].day : '' });
      });
      /* 반론 접이식 열기 = 이벤트(어떤 질문이 막히는지) */
      Array.prototype.forEach.call(root.querySelectorAll('.lm-faq details'), function(dt) {
        dt.addEventListener('toggle', function() { if (dt.open) ev('yd_lm_faq', { q: Number(dt.getAttribute('data-q')) }); });
      });

      /* ── ★칸 담기(정가) ── */
      var prodCache = {};
      function fetchProd(idx) {
        return fetch('/ajax/oms/OMS_get_product.cm?prod_idx=' + encodeURIComponent(idx), {
          credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
        }).then(function(r) {
          if (!r.ok) throw new Error('prod_http_' + r.status);
          return r.json();
        }).then(function(j) {
          if (!j || !j.data) throw new Error('prod_schema');
          var d = j.data;
          if (d.deleted === true || String(d.prod_status || '').toLowerCase() !== 'sale') throw new Error('prod_not_sale_' + idx);
          prodCache[idx] = d;
          return d;
        });
      }
      function arrz(x) { return Array.isArray(x) ? x : (x == null ? [] : [x]); }
      function matchOpt(product, rxSrc) {
        var rx = new RegExp(rxSrc);
        var groups = Array.isArray(product.options) ? product.options : [];
        for (var g = 0; g < groups.length; g++) {
          var grp = groups[g], vals = grp.value_list || {};
          for (var code in vals) {
            if (!rx.test(String(vals[code]))) continue;
            var req = grp.is_require === true || grp.is_require === 'Y' || grp.is_require === 1;
            var det = (Array.isArray(product.options_detail) ? product.options_detail : []).filter(function(dd) {
              var oc = arrz(dd.option_code_list), vc = arrz(dd.value_code_list);
              return oc.length === 1 && String(oc[0]) === String(grp.code) && String(vc[0]) === String(code);
            })[0];
            if (!det || String(det.status || '').toUpperCase() !== 'SALE') return null;
            return { req: req, dc: det.option_detail_code || det.code, price: Number(det.price) || 0,
                     oc: [String(grp.code)], vc: [String(code)], on: [String(grp.name)], vn: [String(vals[code])] };
          }
        }
        return null;
      }
      /* 아임웹 기간할인(예: 1262 밥도감 5,790 → 회원+비회원 500원 = 실판매 5,290) — 합계 표시는 장바구니와 같게.
         담을 때 보내는 단가는 원래 옵션가(할인은 장바구니가 계산) */
      function periodDc(d, unit) {
        try {
          if (!d.use_period_discount || !d.period_discount_data) return 0;
          var pd = d.period_discount_data;
          if (pd.use_period) {
            var now = Date.now(), st = pd.start_time ? Date.parse(String(pd.start_time).replace(' ', 'T') + '+09:00') : 0,
                en = pd.end_time ? Date.parse(String(pd.end_time).replace(' ', 'T') + '+09:00') : 0;
            if ((st && now < st) || (en && now > en)) return 0;
          }
          var tg = pd.target || {};
          var all = Object.keys(tg).map(function(k) { return tg[k]; }).filter(function(t) { return t && t.group_type === 'guest'; })[0];
          if (!all) return 0;
          var amt = Number(all.dc_amount) || 0;
          return all.dc_type === 'price' ? Math.min(unit, amt) : Math.floor(unit * amt / 100);
        } catch (e) { return 0; }
      }
      /* 담을 줄: 상품별로 같은 옵션은 수량 합산 */
      function buildPlan() {
        var list = starList();
        var idxs = {};
        list.forEach(function(s) { idxs[s.prod] = 1; });
        return Promise.all(Object.keys(idxs).map(fetchProd)).then(function() {
          var byProd = {}, total = 0, packs = 0;
          function push(prod, opt) {
            var p = byProd[prod] || (byProd[prod] = { prod: Number(prod), tpl: prodCache[prod].shipping_template_code || '', rows: {} });
            var r = p.rows[opt.dc] || (p.rows[opt.dc] = { opt: opt, cnt: 0 });
            r.cnt += 1;
            total += opt.req ? opt.price - periodDc(prodCache[prod], opt.price) : opt.price;
          }
          for (var i = 0; i < list.length; i++) {
            var s = list[i];
            var base = matchOpt(prodCache[s.prod], s.rx);
            if (!base || !base.req) throw new Error('opt_missing_' + s.day);
            push(s.prod, base); packs += 1;
            if (s.sauce) {
              var so = matchOpt(prodCache[s.prod], s.sauce.match);
              if (!so) throw new Error('sauce_missing_' + s.day);
              push(s.prod, so);
            }
          }
          return { byProd: byProd, total: total, packs: packs };
        });
      }
      var cartBtn = $('[data-lm="cart"]'), totalEl = $('[data-lm="total"]'), cartMsg = $('[data-lm="cartmsg"]');
      var sticky = $('[data-lm="sticky"]'), stickyLabel = $('[data-lm="stl"]'), stickyBtn = $('[data-lm="stbtn"]');
      var fbHtml = ' <a href="' + lmEsc(prodUrl(672)) + '" data-lm-slot="fallback" data-prod="672">' + lmEsc(E.fallback_link) + ' ›</a>';
      var totalSeq = 0;
      function money(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
      function fillPriceTexts() {
        var unit = state.packs ? Math.round(state.total / state.packs) : 0;
        var v = { total: money(state.total), unit: money(unit), meal: state.meal, packs: state.packs };
        totalEl.textContent = lmFill(E.total, v);
        var ue = $('[data-lm="unit"]');
        if (ue) ue.textContent = unit ? lmFill(E.unit || '', v) : '';
        Array.prototype.forEach.call(root.querySelectorAll('[data-lm-faq]'), function(p) {
          var f = FQ.list[Number(p.getAttribute('data-lm-faq'))];
          if (f && /\{unit\}/.test(f.a)) p.textContent = unit ? lmFill(f.a, v) : f.a.replace(/한 팩 \{unit\}원 꼴이에요\.?\s*/, '');
        });
        updateSticky();
      }
      function refreshTotal() {
        var my = ++totalSeq;
        cartBtn.disabled = true; totalEl.textContent = E.loading;
        buildPlan().then(function(pl) {
          if (my !== totalSeq) return;
          state.total = pl.total; state.packs = pl.packs;
          cartBtn.firstChild.nodeValue = lmFill(E.button.replace(/\d+팩/, pl.packs + '팩'), {});
          fillPriceTexts();
          var compose = $('[data-lm="compose"]');
          if (compose && E.compose) {
            var dbn = starList().filter(function(x) { return x.prod === IT.db.prod; });
            compose.textContent = lmFill(E.compose, { db: state.size === 'L' ? IT.db.name_l : IT.db.name_s, dbn: dbn.length,
              sn: dbn.filter(function(x) { return x.sauce; }).length, bd: IT.bd.name });
          }
          cartBtn.disabled = false;
          if (stickyBtn) stickyBtn.disabled = false;
        }).catch(function(err) {
          if (my !== totalSeq) return;
          totalEl.textContent = '';
          state.total = 0;
          cartMsg.className = 'lm-msg err';
          cartMsg.innerHTML = lmEsc(E.fail) + fbHtml;
          updateSticky();
          ydMark('leadMagnetCart', false, '★칸 구성 조회 실패: ' + String(err && err.message || err).slice(0, 50));
        });
      }
      function cartSnap() {
        return fetch(CONFIG.CART_API, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })
          .then(function(r) { if (!r.ok) throw new Error('cart_http_' + r.status); return r.json(); });
      }
      function verify(before, expect, round) {
        return cartSnap().then(function(payload) {
          var now = cartCarryPayloadCounts(payload);
          var miss = Object.keys(expect).filter(function(k) { return (cartCarryCount(now[k]) || 0) < (cartCarryCount(before[k]) || 0) + expect[k]; });
          if (!miss.length) return true;
          if (round >= 8) throw new Error('cart_verify_missing_' + miss.length);
          return new Promise(function(res) { window.setTimeout(res, 400); }).then(function() { return verify(before, expect, round + 1); });
        });
      }
      var adding = false;
      function addStars(via) {
        if (cartBtn.disabled || adding) return;
        adding = true;
        cartBtn.disabled = true;
        if (stickyBtn) stickyBtn.disabled = true;
        var label = cartBtn.firstChild.nodeValue;
        cartBtn.firstChild.nodeValue = E.adding;
        cartMsg.className = 'lm-msg'; cartMsg.textContent = '';
        ev('yd_lm_click', { slot: 'end', prod_idx: 672, day: '', via: via || 'end' });
        var plan = null, before = null, expect = {};
        buildPlan().then(function(pl) {
          plan = pl;
          Object.keys(pl.byProd).forEach(function(prod) {
            Object.keys(pl.byProd[prod].rows).forEach(function(dc) {
              var key = cartCarryOptionKey(prod, { option_detail_code: dc });
              expect[key] = (expect[key] || 0) + pl.byProd[prod].rows[dc].cnt;
            });
          });
          return cartSnap();
        }).then(function(payload) {
          before = cartCarryPayloadCounts(payload);
          /* 상품 하나씩 차례로(동시 요청 시 장바구니 경합 방지) — 필수 옵션 줄을 먼저 */
          return Object.keys(plan.byProd).reduce(function(chain, prod) {
            return chain.then(function() {
              var p = plan.byProd[prod];
              var rows = Object.keys(p.rows).map(function(dc) { return p.rows[dc]; })
                .sort(function(a, b) { return (b.opt.req ? 1 : 0) - (a.opt.req ? 1 : 0); });
              var missing = rows.map(function(r) {
                return { dc: r.opt.dc, req: r.opt.req, cnt: r.cnt, up: r.opt.price, oc: r.opt.oc, vc: r.opt.vc, on: r.opt.on, vn: r.opt.vn };
              });
              return cartCarryAddItem({ prodIdx: p.prod, tpl: p.tpl }, missing, 0);
            });
          }, Promise.resolve());
        }).then(function() {
          return verify(before, expect, 0);
        }).then(function() {
          cartBtn.firstChild.nodeValue = E.done;
          if (stickyLabel) stickyLabel.textContent = E.done;
          ev('yd_lm_cart', { packs: plan.packs, value: plan.total, currency: 'KRW', size: state.size, via: via || 'end' });
          ydTrace('자료 ★칸 실담기(' + plan.packs + '팩 · ' + plan.total + '원) — 재조회 확증 후 장바구니 이동');
          window.setTimeout(function() { window.location.href = '/shop_cart'; }, 600);
        }).catch(function(err) {
          adding = false;
          cartBtn.disabled = false;
          if (stickyBtn) stickyBtn.disabled = false;
          cartBtn.firstChild.nodeValue = label;
          cartMsg.className = 'lm-msg err';
          cartMsg.innerHTML = lmEsc(E.fail) + fbHtml;
          try { $('[data-lm="endsec"]').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e3) {}
          ev('yd_lm_cart_fail', { reason: String(err && err.message || err).slice(0, 40), via: via || 'end' });
          ydTrace('자료 ★칸 담기 실패: ' + String(err && err.message || err).slice(0, 60));
        });
      }
      cartBtn.addEventListener('click', function() { addStars('end'); });
      if (stickyBtn) stickyBtn.addEventListener('click', function() { addStars('sticky'); });
      refreshTotal();

      /* ── 고정 하단 버튼: 계산 뒤 + 가격 확인됨 + 끝 버튼이 화면 밖일 때 ── */
      /* endPos: below(끝 버튼이 아직 아래) | visible | above(이미 지나감) — 아래에 있을 때만 띄운다(사이트 푸터까지 내려가면 숨김) */
      var endPos = 'below';
      function updateSticky() {
        if (!sticky) return;
        var on = state.calced && state.total > 0 && endPos === 'below' && !adding;
        if (on && stickyLabel) {
          stickyLabel.textContent = lmFill(E.sticky_label || '{total}원', { meal: state.meal, total: money(state.total), packs: state.packs });
        }
        sticky.hidden = !on;
        try { document.body.classList.toggle('yd-lm-sticky-on', on); } catch (e4) {}
      }
      /* 스크롤·창 크기마다 끝 버튼 위치를 직접 잰다(IntersectionObserver는 한 번에 끝까지 내리면 호출이 없음) */
      var endSec = $('[data-lm="endsec"]'), endTick = false;
      function measureEnd() {
        endTick = false;
        try {
          var r = endSec.getBoundingClientRect();
          var vh = window.innerHeight || document.documentElement.clientHeight;
          endPos = r.top >= vh - 40 ? 'below' : (r.bottom <= 40 ? 'above' : 'visible');
        } catch (e5) { endPos = 'below'; }
        updateSticky();
      }
      function onEndScroll() { if (endTick) return; endTick = true; window.requestAnimationFrame(measureEnd); }
      window.addEventListener('scroll', onEndScroll, { passive: true });
      window.addEventListener('resize', onEndScroll, { passive: true });
      measureEnd();

      /* ── 열람·스크롤·귀속 ── */
      ev('yd_lm_view', { has_utm: UTM.length ? 1 : 0, preview: PREVIEW ? 1 : 0 });
      try {
        var prev = JSON.parse(window.localStorage.getItem(LM_ATTR_KEY) || 'null');
        window.localStorage.setItem(LM_ATTR_KEY, JSON.stringify({ id: LM_ID, rev: REV, ep: EP, at: Date.now(), done: (prev && prev.done) || [] }));
      } catch (err) {}
      var scrolled = false;
      function onScroll() {
        if (scrolled) return;
        var doc = document.documentElement;
        var h2 = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0);
        if (h2 > 0 && (window.scrollY + window.innerHeight) / h2 >= 0.9) {
          scrolled = true;
          window.removeEventListener('scroll', onScroll);
          ev('yd_lm_scroll', { depth: 90 });
        }
      }
      window.addEventListener('scroll', onScroll, { passive: true });
      ydMark('leadMagnetPage', true, '자료 ' + LM_ID + ' r' + REV + (EP ? ' · ' + EP : '') + (PREVIEW ? ' · 미리보기' : '') + ' 렌더');
    }

    start();
  }
  /* ═══ LM:END ═══ */

  onReady(function() {
    bindHeaderLogoResolution();
    bindTopBannerExperiment();
    bindBrokenSummaryGuard();
    bindDetailVideoFix();
    bindDetailImageWarm();
    if (!IS_IFRAME) {
      bindProductPrefetch();
      bindCustomProductModal();
      bindCartKakaoBanner();
      bindBrandStoryFeed();
      bindLeadMagnetPage();
      bindCardioCalc();
      bindCrmCouponPack();
    }
    bindDataTabSwap();
    bindGnbDataDirect();

    bindOptionKeepOpen();
    bindCartAwareFreeShip();
    bindDanbaekbapCouponHide();
    bindGuestLowestPriceHide();
    bindDanbaekbapSetFreeShippingTag();
    bindPureProteinCouponButton();
    bindFreeShipOptionCouponNote();
    bindOptionFlow();
    patchLayerPopupButtons();
    ensureObserver('patchLayerPopupButtons', patchLayerPopupButtons);
    bindShippingSchedule();
    bindWholesaleReturn();
    bindGuestCartCarry();
    bindGuestKakaoDirectLogin();
    bindTraceOverlay();
    bindSignupPayResume();
    bindFriendPackCouponHide();
    bindJoinLinkBack();
    bindMagazineJourney();
    bindHolidayNotice();
    bindOnsitePopups();
    bindBoostCouponResume();
    bindShipCouponResume();
    bindGaRelay();
    bindDetailEngagement();
    bindCartUx();
    bindPaymentCompletePatches();
    window.setTimeout(bindOrderKakaoPopup, 1500);
    bindMembershipFoundation();
    bindMyPageReorder();
    bindCheckoutPatches();
    bindProfileModalHeight();
    bindReviewModalHeight();
    bindDiscountDisplay();
    applyListOrder();
    ensureObserver('listOrder', applyListOrder);
    if (isWholesalePage()) {
      applyWholesalePageFixes();
      ensureObserver('wholesalePageFixes', applyWholesalePageFixes);
    }

    window.setTimeout(function() {
      Object.keys(ydStatus.features).forEach(function(key) {
        if (!ydStatus.features[key].ok) {
          console.warn('[YD v3.226] 미적용 감지: ' + key + ' — ' + ydStatus.features[key].note + ' (YD_CHECK()로 상세 확인)');
        }
      });
    }, 6000);
  });

  /* ═══ 파트너 수수료 링크(?ref=) 파일럿 — 2026-10-14 대표 결정: 할인 없음·링크 전용·수수료 10% ═══
     1) 어느 페이지든 ?ref=<파트너ID> 로 들어오면 7일간 기억(마지막 클릭 기준)
     2) 결제완료 페이지에서 주문번호 + 파트너ID 를 Supabase aff_attributions 에 1회 기록(공개 키는 쓰기 전용)
     정산 계산은 vs:code/partner-links/pl.py report */
  (function() {
    var KEY = 'yd_aff_ref', DAYS = 7;
    var API = 'https://isusogwxthvmdpowerrr.supabase.co/rest/v1/aff_attributions';
    var PK = 'sb_publishable_DQqqpLkR1ukvix09KIwpNA_3qajlEe-';
    function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
    try {
      var r = (new URLSearchParams(location.search).get('ref') || '').toLowerCase();
      if (/^[a-z0-9_-]{2,32}$/.test(r)) {
        localStorage.setItem(KEY, JSON.stringify({ ref: r, ts: Date.now(), path: (location.pathname + location.search).slice(0, 300) }));
      }
    } catch (e) {}
    if (!/\/shop_payment_complete/.test(location.pathname)) return;
    var a = load();
    if (!a || !a.ref || Date.now() - a.ts > DAYS * 864e5) return;
    function findOrderNo() {
      var q = new URLSearchParams(location.search), keys = ['order_no', 'order_code', 'orderNo'];
      for (var i = 0; i < keys.length; i++) { var v = (q.get(keys[i]) || '').match(/^\d{10,20}$/); if (v) return v[0]; }
      var t = (document.body && document.body.innerText) || '';
      var m = t.match(/주문\s*번호[^0-9]{0,20}(\d{10,20})/);
      return m ? m[1] : null;
    }
    var tries = 0;
    (function tick() {
      var no = findOrderNo();
      if (!no) { if (++tries < 20) setTimeout(tick, 500); return; }
      var sent = 'yd_aff_sent_' + no;
      try { if (localStorage.getItem(sent)) return; } catch (e) {}
      fetch(API, { method: 'POST', keepalive: true,
        headers: { apikey: PK, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ order_no: no, ref: a.ref, landed_at: new Date(a.ts).toISOString(), landing_path: a.path })
      }).then(function(res) {
        if (res.ok || res.status === 409) { try { localStorage.setItem(sent, '1'); } catch (e) {} }
      }).catch(function() {});
    })();
  })();

  /* ═══ 판매 파트너 프로그램 화면 (2026-10-14) ═══
     ?yd_partner=1  → 라인업 + 참여 신청서 (aff_apply RPC: 계좌·주민번호는 DB에서 암호화)
     ?yd_pc=<토큰>   → 파트너 센터(내 링크·실적). 토큰은 이 기기에 저장 → 마이페이지에 '파트너 센터' 버튼
     정본·운영: vs:code/partner-links (pl.py) */
  (function() {
    var RPC = 'https://isusogwxthvmdpowerrr.supabase.co/rest/v1/rpc/';
    var PK = 'sb_publishable_DQqqpLkR1ukvix09KIwpNA_3qajlEe-';
    var SITE = 'https://yundiet.imweb.me';
    var LINEUP = [
      [672, '단백밥 10종 골라담기', '단백질 50g 저당 도시락', 'https://cdn.imweb.me/thumbnail/20260930/7030a7a9b8176.png'],
      [1262, '밥도감 12종 골라담기', '한식 도시락', 'https://cdn.imweb.me/thumbnail/20260927/d859322a0b20d.jpg'],
      [675, '단백밥 SET', '단백밥 세트 구성', 'https://cdn.imweb.me/thumbnail/20260930/75cb800e9e7e1.png'],
      [1198, '닭가슴살 곡물볶음밥 골라담기', '밸런시 · 단백질 26g', 'https://cdn.imweb.me/thumbnail/20260930/cdd9780ab486b.png'],
      [1232, '닭가슴살 곡물볶음밥 SET', '밸런시 세트', 'https://cdn.imweb.me/thumbnail/20260930/f7648428140a9.png'],
      [1125, '한돈스테이크 150g', '순수단백 · 단백질 23g', 'https://cdn.imweb.me/thumbnail/20260930/9d6b23a86d8c9.png'],
      [1242, '스팀 슬라이스 닭가슴살', '순수단백 · 단백질 34g', 'https://cdn.imweb.me/thumbnail/20260930/1fc104dedacc5.png'],
      [1243, '국내산 닭가슴살 150g', '순수단백 · 단백질 36g', 'https://cdn.imweb.me/thumbnail/20260804/acc32dd9da8cd.jpg'],
      [1214, '단백 직화 불고기 10팩', '순수단백 · 단백질 16g', 'https://cdn.imweb.me/thumbnail/20260930/a0221f37aea04.png'],
      [1233, '단백 제육 고추장맛 10팩', '순수단백 · 당류 3g', 'https://cdn.imweb.me/thumbnail/20260930/14d5d4bd1c5c1.png'],
      [1246, '돈다리살 고추장맛', '단백질 19g', 'https://cdn.imweb.me/thumbnail/20260930/377cf15609739.png'],
      [650, '발아통밀 통밀빵 3종', '당류 1g', 'https://cdn.imweb.me/thumbnail/20260930/270741ed1909c.png']
    ];
    var TERMS = [
      '수수료: 내 전용 링크로 들어온 고객이 7일 안에 결제하면, (결제금액 − 배송비)의 10%를 드립니다. 여러 링크를 거친 경우 마지막 링크 기준입니다.',
      '할인 없음: 고객은 자사몰 정상 판매가로 구매합니다.',
      '정산: 매월 1일~말일 실적을 다음 달 15일에 계좌이체로 지급합니다. 사업소득 3.3%(소득세 3%·지방소득세 0.3%)를 원천징수합니다. 취소·환불된 주문은 제외됩니다.',
      '다른 기기에서 구매하거나 링크 없이 들어온 주문은 실적으로 잡히지 않을 수 있습니다.',
      '제품 제공(제품 지원): 윤식단이 제품을 제공하는 경우, 제품을 받은 날부터 20일 안에 내 전용 링크를 넣은 제품 소개 콘텐츠(릴스 또는 피드) 1건을 올려야 합니다.',
      '미업로드 비용: 20일 안에 콘텐츠를 올리지 않으면 제공받은 제품의 정상 판매가가 청구됩니다.'
    ];
    var PRIVACY = '수집 항목: 이름·인스타그램 아이디·연락처·이메일·은행·예금주·계좌번호·주민등록번호. 목적: 파트너 등록, 수수료 지급, 사업소득 원천징수 신고(소득세법 제145조·제164조). 보관: 계좌·주민등록번호는 암호화 저장하며, 세법상 보관 기간(5년) 경과 후 파기합니다. 동의하지 않으면 참여할 수 없습니다.';
    function q(name) { try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; } }
    function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function won(n) { return (Number(n) || 0).toLocaleString('ko-KR') + '원'; }
    function rpc(fn, body) {
      return fetch(RPC + fn, { method: 'POST', headers: { apikey: PK, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function(r) { return r.json().then(function(j) { if (!r.ok) throw new Error(j && j.message || 'error'); return j; }); });
    }
    function css() {
      if (document.getElementById('yd-pp-css')) return;
      var s = document.createElement('style'); s.id = 'yd-pp-css';
      s.textContent = '.yd-pp{position:fixed;inset:0;z-index:2147483000;background:#f6f4ee;overflow-y:auto;font-family:Pretendard,-apple-system,sans-serif;color:#1d2416;-webkit-overflow-scrolling:touch}' +
        '.yd-pp-in{max-width:720px;margin:0 auto;padding:28px 16px 80px}.yd-pp h1{font-size:24px;line-height:1.35;margin:6px 0 10px}.yd-pp h2{font-size:18px;margin:32px 0 12px}' +
        '.yd-pp-x{position:fixed;top:12px;right:12px;z-index:2;background:#fff;border:1px solid #d8d4c8;border-radius:20px;padding:6px 14px;font-size:14px;cursor:pointer}' +
        '.yd-pp-tag{display:inline-block;background:#2a341e;color:#e6f07a;font-size:12px;font-weight:700;padding:4px 10px;border-radius:12px}' +
        '.yd-pp-hero{background:#2a341e;color:#fff;border-radius:18px;padding:20px;margin-top:14px}.yd-pp-hero b{color:#e6f07a}.yd-pp-hero li{margin:6px 0;font-size:15px;line-height:1.5}' +
        '.yd-pp-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}@media(min-width:600px){.yd-pp-grid{grid-template-columns:repeat(3,1fr)}}' +
        '.yd-pp-card{background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e6e2d6;display:flex;flex-direction:column}.yd-pp-card img{width:100%;aspect-ratio:1/1;object-fit:cover;display:block;background:#eee}' +
        '.yd-pp-card div{padding:10px}.yd-pp-card strong{display:block;font-size:14px;line-height:1.35}.yd-pp-card small{color:#6b6f60;font-size:12px}.yd-pp-card a{color:#2a341e;font-size:12px;font-weight:700;margin-top:6px;display:inline-block}' +
        '.yd-pp-f{background:#fff;border:1px solid #e6e2d6;border-radius:16px;padding:6px 18px 20px}.yd-pp-sec{font-size:15px;font-weight:800;color:#2a341e;margin:22px 0 2px;padding-top:16px;border-top:1px solid #eee}.yd-pp-f>.yd-pp-sec:first-child{border-top:0;padding-top:4px}.yd-pp-f label{display:block!important;float:none!important;width:auto!important;text-align:left!important;font-size:13px;font-weight:700;margin:14px 0 6px!important;padding:0!important}.yd-pp-f input,.yd-pp-f select,.yd-pp-f textarea{display:block!important;float:none!important;margin:0!important;height:auto!important;width:100%!important;box-sizing:border-box;border:1px solid #d8d4c8;border-radius:10px;padding:12px;font-size:16px;background:#fff}' +
        '.yd-pp-f .row{display:grid;grid-template-columns:1fr 1fr;gap:10px}.yd-pp-f label.yd-pp-ck{display:flex!important;gap:10px;align-items:flex-start;background:#fff;border:1px solid #e6e2d6;border-radius:10px;padding:12px;margin-top:10px;font-size:13px;line-height:1.5}.yd-pp-f .yd-pp-ck input{width:20px!important;height:20px!important;flex:none;margin:1px 0 0!important;display:inline-block!important}' +
        '.yd-pp-btn{display:block;width:100%;background:#2a341e;color:#fff;border:0;border-radius:12px;padding:16px;font-size:16px;font-weight:700;margin-top:18px;cursor:pointer}.yd-pp-btn[disabled]{opacity:.5}' +
        '.yd-pp-terms{background:#fff;border-radius:12px;padding:14px 16px;font-size:13px;line-height:1.6;border:1px solid #e6e2d6}.yd-pp-terms li{margin:6px 0}' +
        '.yd-pp-msg{margin-top:12px;font-size:14px;font-weight:700}.yd-pp-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.yd-pp-kpi div{background:#fff;border-radius:12px;padding:12px;border:1px solid #e6e2d6}.yd-pp-kpi b{display:block;font-size:18px;margin-top:4px}.yd-pp-kpi small{font-size:12px;color:#6b6f60}' +
        '.yd-pp-link{display:flex;gap:8px;align-items:center;background:#fff;border:1px solid #e6e2d6;border-radius:12px;padding:8px;margin-bottom:8px}.yd-pp-link img{width:44px;height:44px;border-radius:8px;object-fit:cover}.yd-pp-link span{flex:1;font-size:13px;font-weight:700;min-width:0}.yd-pp-link button{background:#2a341e;color:#fff;border:0;border-radius:8px;padding:9px 12px;font-size:13px;cursor:pointer;flex:none}' +
        '.yd-pp-tip{background:#f4f7ee;border:1px solid #d9e3c8;border-radius:12px;padding:12px 14px;margin:4px 0 10px;font-size:13px;line-height:1.6;color:#2a341e}.yd-pp-tip b.t{display:block;font-size:14px;margin-bottom:4px}.yd-pp-tip ol{margin:4px 0 6px;padding-left:20px}.yd-pp-tip p{margin:4px 0 0;font-size:12px;color:#6b6f60}' +
        '.yd-pp table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;font-size:13px}.yd-pp td,.yd-pp th{padding:10px 8px;border-bottom:1px solid #eee;text-align:left}' +
        '.yd-pp-day{background:#fff;border:1px solid #e6e2d6;border-radius:12px;margin-bottom:8px;overflow:hidden}.yd-pp-day summary{display:grid;grid-template-columns:1.1fr 1.2fr 1fr 1fr;gap:6px;align-items:center;padding:13px 14px;cursor:pointer;font-size:13px;list-style:none}.yd-pp-day summary::-webkit-details-marker{display:none}.yd-pp-day summary .fee{font-weight:800;color:#2a341e;text-align:right}.yd-pp-day[open] summary{background:#f1efe6}.yd-pp-od{display:flex;justify-content:space-between;gap:10px;padding:11px 14px;border-top:1px solid #eee;font-size:13px}.yd-pp-od p{margin:3px 0 0;line-height:1.4}.yd-pp-od small{color:#6b6f60;font-size:11px}.yd-pp-od .r{text-align:right;flex:none;display:flex;flex-direction:column;gap:2px;align-items:flex-end}.yd-pp .st{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:10px;background:#eee;color:#555}.yd-pp .st.ok{background:#e6f07a;color:#2a341e}.yd-pp-mt td small{display:block;font-size:11px;color:#6b6f60;margin-top:2px}.yd-pp-mt{min-width:520px}' +
        '.yd-pp .st.no{background:#fde2dd;color:#b3261e}.yd-pp .st.big{font-size:13px;padding:5px 12px}.yd-pp-mtab{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.yd-pp-mtab button{border:1px solid #d8d4c8;background:#fff;border-radius:18px;padding:7px 14px;font-size:13px;cursor:pointer}.yd-pp-mtab button.on{background:#2a341e;color:#e6f07a;border-color:#2a341e;font-weight:700}.yd-pp-mc{background:#fff;border:1px solid #e6e2d6;border-radius:14px;padding:14px;margin-bottom:10px}.yd-pp-mc .hd{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}.yd-pp-mc .g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.yd-pp-mc .g small{display:block;font-size:11px;color:#6b6f60}.yd-pp-mc .g b{font-size:15px}@media(max-width:520px){.yd-pp-mc .g{grid-template-columns:repeat(2,1fr)}}' +
        '.yd-pp-note{font-size:13px;line-height:1.5;color:#2a341e;background:#f1efe6;border-radius:10px;padding:10px 12px;margin:10px 0 0}.yd-pp-tm{margin:0}' +
        '.yd-pp-tmone{display:flex;justify-content:space-between;gap:10px;align-items:center;background:#f6f4ee;border:1px solid #e6e2d6;border-radius:10px;padding:12px;margin-top:10px;font-size:14px}.yd-pp-tmone span{font-size:13px;color:#6b6f60;flex:none}' +
        '.yd-pp-f label.yd-pp-tmr{align-items:center}.yd-pp-f .yd-pp-tmr small{color:#6b6f60;font-size:12px}' +
        '.yd-pp-tmrow{display:flex;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid #eee;font-size:14px}.yd-pp-tmrow .nm{flex:1;min-width:0;line-height:1.35}.yd-pp-tmrow .nm small{display:block;color:#6b6f60;font-size:12px}' +
        '.yd-pp-tmrow button{width:40px;height:40px;border-radius:20px;border:1px solid #d8d4c8;background:#fff;font-size:20px;line-height:1;cursor:pointer;flex:none;padding:0}.yd-pp-tmrow button[disabled]{opacity:.35;cursor:default}.yd-pp-tmrow .q{width:26px;text-align:center;font-weight:700;flex:none}' +
        '.yd-pp-tmsum{position:sticky;bottom:10px;z-index:1;box-shadow:0 2px 10px rgba(0,0,0,.25);margin-top:12px;background:#2a341e;color:#fff;border-radius:10px;padding:12px;font-size:14px;line-height:1.5}.yd-pp-tmsum b{color:#e6f07a}.yd-pp-tmsum small{display:block;color:#cfd6bd;font-size:12px}' +
        '.yd-pp-mp{position:fixed;right:16px;bottom:88px;z-index:9999;background:#2a341e;color:#e6f07a;border-radius:22px;padding:11px 16px;font-size:14px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.2);text-decoration:none}';
      document.head.appendChild(s);
    }
    function shell(html) {
      css();
      var el = document.createElement('div'); el.className = 'yd-pp';
      el.innerHTML = '<button class="yd-pp-x" type="button">닫기 ✕</button><div class="yd-pp-in">' + html + '</div>';
      el.querySelector('.yd-pp-x').onclick = function() { el.remove(); document.documentElement.style.overflow = ''; };
      document.documentElement.style.overflow = 'hidden';
      document.body.appendChild(el);
      return el;
    }
    function lineupHtml(withLink) {
      return '<div class="yd-pp-grid">' + LINEUP.map(function(p) {
        return '<div class="yd-pp-card"><img loading="lazy" src="' + p[3] + '" alt=""><div><strong>' + esc(p[1]) + '</strong><small>' + esc(p[2]) + '</small><br>' +
          '<a href="' + SITE + '/shop_view/?idx=' + p[0] + '" target="_blank" rel="noopener">상품 보기 ›</a></div></div>';
      }).join('') + '</div>';
    }
    function openApply() {
      var el = shell(
        '<span class="yd-pp-tag">윤식단 판매 파트너</span>' +
        '<h1>내 링크로 팔리면,<br>결제금액의 10%를 드려요</h1>' +
        '<div class="yd-pp-hero"><ul>' +
        '<li>전용 링크로 판매되면 <b>(결제금액 − 배송비)의 10%</b> 수수료</li>' +
        '<li>매월 정산 · 계좌이체 · 실적은 파트너 센터에서 언제든 확인</li></ul></div>' +
        '<h2>판매할 수 있는 제품 (자사몰 정상 판매가)</h2>' + lineupHtml() +
        '<h2>참여 조건</h2><div class="yd-pp-terms"><ol>' + TERMS.map(function(t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></div>' +
        '<h2>참여 신청</h2><form class="yd-pp-f" novalidate>' +
        '<div class="yd-pp-sec">신청자 정보</div><label>이름</label><input name="name" autocomplete="name" required>' +
        '<label>인스타그램 아이디</label><input name="instagram" placeholder="@아이디" required>' +
        '<label>연락처</label><input name="phone" inputmode="tel" placeholder="010-0000-0000" required>' +
        '<label>이메일 (선택)</label><input name="email" type="email">' +
        '<div class="yd-pp-sec">수수료 받을 계좌</div><label>은행</label><input name="bank" placeholder="예: 국민은행" required>' +
        '<label>예금주 (본인 명의)</label><input name="account_holder" placeholder="비워두면 신청자 이름">' +
        '<label>계좌번호</label><input name="account_no" inputmode="numeric" placeholder="숫자만 입력" required>' +
        '<label>주민등록번호 (사업소득 원천징수 신고용)</label><input name="rrn" inputmode="numeric" placeholder="000000-0000000" autocomplete="off" required>' +
        '<div class="yd-pp-sec">동의</div><label class="yd-pp-ck"><input type="checkbox" name="agree_terms"><span>위 <b>참여 조건</b>을 읽고 동의합니다.</span></label>' +
        '<label class="yd-pp-ck"><input type="checkbox" name="agree_upload_deadline"><span><b>업로드 기한 약속(필수)</b> — 제품을 제공받으면 받은 날부터 20일 안에 전용 링크를 넣은 릴스 또는 피드 1건을 올리겠습니다.</span></label>' +
        '<label class="yd-pp-ck"><input type="checkbox" name="agree_miss_charge"><span><b>미업로드 비용 약속(필수)</b> — 20일 안에 올리지 않으면 제공받은 제품의 정상 판매가가 청구되는 것에 동의합니다.</span></label>' +
        '<label class="yd-pp-ck"><input type="checkbox" name="agree_privacy"><span><b>개인정보 수집·이용 동의(필수)</b> — ' + esc(PRIVACY) + '</span></label>' +
        '<button class="yd-pp-btn" type="submit">신청하기</button><div class="yd-pp-msg" role="status"></div></form>');
      var f = el.querySelector('form'), msg = el.querySelector('.yd-pp-msg');
      f.onsubmit = function(ev) {
        ev.preventDefault();
        var d = {}; Array.prototype.forEach.call(f.elements, function(x) { if (x.name && x.name.indexOf('tm_') !== 0) d[x.name] = x.type === 'checkbox' ? x.checked : x.value.trim(); });
        d.sample_product = '받지 않음'; d.sample_option = ''; d.agree_sample_charge = false;  /* 2026-11-16 체험 제품 발송 중단 — 서버의 '받지 않음' 경로 */
        var need = ['name', 'instagram', 'phone', 'bank', 'account_no', 'rrn'];
        for (var i = 0; i < need.length; i++) if (!d[need[i]]) { msg.textContent = '빈 칸을 채워주세요.'; f.elements[need[i]].focus(); return; }
        if (!/^\d{6}-?\d{7}$/.test(d.rrn)) { msg.textContent = '주민등록번호 형식을 확인해 주세요.'; return; }
        if (!(d.agree_terms && d.agree_upload_deadline && d.agree_miss_charge && d.agree_privacy)) { msg.textContent = '필수 동의 4개에 모두 체크해 주세요.'; return; }
        var b = f.querySelector('button'); b.disabled = true; msg.textContent = '보내는 중…';
        rpc('aff_apply', { p: d }).then(function() {
          f.innerHTML = '<div class="yd-pp-hero"><b>신청이 접수됐어요!</b><p style="margin:8px 0 0;line-height:1.6">확인 후 인스타그램 DM으로 전용 판매 링크와 파트너 센터 주소를 보내드릴게요.</p></div>';
        }).catch(function(e) { b.disabled = false; msg.textContent = '접수에 실패했어요. 잠시 후 다시 시도하거나 DM으로 알려주세요.'; });
      };
    }
    function wh(fee) { var inc = Math.floor(fee * 3 / 100 / 10) * 10; return [inc, Math.floor(inc / 10 / 10) * 10]; }
    function ordersHtml(orders) {
      if (!orders.length) return '<p>아직 주문이 없어요. 링크를 공유해 보세요!</p>';
      var by = {}, keys = [];
      orders.forEach(function(o) { var k = o.date || '-'; if (!by[k]) { by[k] = []; keys.push(k); } by[k].push(o); });
      return keys.map(function(k) {
        var L = by[k], ok = L.filter(function(o) { return o.status === '인정'; });
        var amt = ok.reduce(function(s, o) { return s + Number(o.amount); }, 0), fee = ok.reduce(function(s, o) { return s + Number(o.fee); }, 0);
        return '<details class="yd-pp-day"><summary><b>' + esc(k) + '</b><span>' + L.length + '건 · 인정 ' + ok.length + '건</span><span>' + won(amt) + '</span><span class="fee">' + won(fee) + '</span></summary>' +
          L.map(function(o) {
            return '<div class="yd-pp-od"><div><small>주문 …' + esc(o.no) + '</small><p>' + esc(o.items || '상품 정보 확인 중') + '</p></div>' +
              '<div class="r"><span class="st' + (o.status === '인정' ? ' ok' : '') + '">' + esc(o.status) + '</span><small>' + won(o.amount) + '</small><b>' + won(o.fee) + '</b></div></div>';
          }).join('') + '</details>';
      }).join('') + '<p style="font-size:12px;color:#6b6f60">날짜를 누르면 주문별 상세가 열려요. 금액은 결제금액에서 배송비를 뺀 기준이며, 고객 개인정보는 표시하지 않아요.</p>';
    }
    function monthsHtml(orders, payouts) {
      var m = {}, paid = {};
      payouts.forEach(function(p) { paid[p.month] = p; });
      orders.forEach(function(o) { if (o.status !== '인정' || !o.date) return; var k = String(o.date).slice(0, 7); m[k] = m[k] || { n: 0, fee: 0 }; m[k].n++; m[k].fee += Number(o.fee); });
      payouts.forEach(function(p) { if (!m[p.month]) m[p.month] = { n: 0, fee: p.fee }; });
      var keys = Object.keys(m).sort().reverse();
      if (!keys.length) return '<p>아직 정산할 수수료가 없어요.</p>';
      var tp = 0, tu = 0;
      var rows = keys.map(function(k) {
        var p = paid[k], fee = p ? p.fee : m[k].fee, t = p ? [p.income_tax, p.local_tax] : wh(fee), net = p ? p.net : fee - t[0] - t[1];
        var nx = new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)), 15);
        if (p) tp += net; else tu += net;
        return '<tr><td>' + esc(k.replace('-', '.')) + '</td><td>' + m[k].n + '건</td><td>' + won(fee) + '</td><td>−' + won(t[0] + t[1]) + '</td><td><b>' + won(net) + '</b></td><td>' +
          (p ? '<span class="st ok">지급 완료</span><small>' + esc(p.paid_at) + ' 지급</small>' : '<span class="st no">미지급</span><small>' + (nx.getMonth() + 1) + '/15 지급 예정</small>') + '</td></tr>';
      }).join('');
      return '<div class="yd-pp-kpi" style="margin-bottom:10px"><div><small>지급 완료</small><b>' + won(tp) + '</b></div><div><small>미지급 (지급 예정)</small><b>' + won(tu) + '</b></div><div><small>총 수수료 (실지급 기준)</small><b>' + won(tp + tu) + '</b></div></div>' +
        '<div style="overflow-x:auto"><table class="yd-pp-mt"><tr><th>월</th><th>인정</th><th>수수료</th><th>원천징수</th><th>실지급</th><th>지급 상태</th></tr>' + rows + '</table></div>' +
        '<p style="font-size:12px;color:#6b6f60">원천징수 3.3% = 소득세 3% + 지방소득세 0.3% (각 10원 미만 절사). 미지급 금액은 취소·반품이 생기면 바뀔 수 있어요.</p>';
    }
    function openCenter(token) {
      var el = shell('<span class="yd-pp-tag">파트너 센터</span><h1>불러오는 중…</h1>');
      var box = el.querySelector('.yd-pp-in');
      rpc('aff_center', { p_token: token }).then(function(d) {
        var ok = d.orders.filter(function(o) { return o.status === '인정'; });
        var fee = ok.reduce(function(s, o) { return s + Number(o.fee); }, 0);
        var month = new Date().toISOString().slice(0, 7);
        var feeM = ok.filter(function(o) { return String(o.date || '').slice(0, 7) === month; }).reduce(function(s, o) { return s + Number(o.fee); }, 0);
        box.innerHTML = '<span class="yd-pp-tag">파트너 센터</span><h1>' + esc(d.name) + '님, 반가워요</h1>' +
          '<div class="yd-pp-kpi"><div><small>인정 주문</small><b>' + ok.length + '건</b></div><div><small>이번 달 수수료</small><b>' + won(feeM) + '</b></div><div><small>누적 수수료</small><b>' + won(fee) + '</b></div></div>' +
          '<p style="font-size:12px;color:#6b6f60;margin:8px 0 0">하루 1회 갱신 · 마지막 갱신 ' + esc((d.synced_at || '-').slice(0, 16).replace('T', ' ')) + (d.pending ? ' · 확인 대기 ' + d.pending + '건' : '') + ' · 원천징수 3.3% 전 금액 · 매월 15일 지급</p>' +
          '<h2>내 판매 링크</h2>' + LINEUP.map(function(p) {
            var u = 'https://www.yundiet.com/shop_view/' + p[0] + '?idx=' + p[0] + '&ref=' + d.ref;  // 10/20: 메타가 읽는 도메인 + 상품별 경로(인스타 '제품 추가' 오표시 수리)
            return '<div class="yd-pp-link"><img src="' + p[3] + '" alt=""><span>' + esc(p[1]) + '</span><button type="button" data-u="' + esc(u) + '">링크 복사</button></div>';
          }).join('') +
          '<div class="yd-pp-tip"><b class="t">💡 제품 태그로 올리는 방법</b><ol>' +
            '<li>위에서 올릴 제품의 <b>링크 복사</b>를 눌러요.</li>' +
            '<li>릴스(또는 피드)를 올릴 때 마지막 <b>공유</b> 화면에서 <b>제품 추가</b>(또는 제품 링크 추가)를 눌러요.</li>' +
            '<li>복사한 링크를 붙여넣고, 제품 이름이 뜨면 선택해서 <b>완료</b>를 눌러요.</li>' +
            '<li>공유하면 영상 아래에 제품 카드가 붙고, 이걸로 생긴 구매는 내 실적으로 잡혀요.</li></ol>' +
            '<p>제품 하나당 링크 하나예요. 영상에 나온 제품의 링크를 골라 주세요.<br>\'제품 추가\'가 안 보이면 DM으로 말씀 주세요. 프로필 링크에 붙이는 방법을 안내해 드려요.</p></div>' +
          '<p style="font-size:12px;color:#6b6f60">다른 상품도 주소 끝에 <b>&amp;ref=' + esc(d.ref) + '</b>를 붙이면 내 실적으로 잡혀요.</p>' +
          '<h2>월별 정산 내역</h2>' + monthsHtml(d.orders, d.payouts || []) +
          '<h2>월별 상세 보기</h2><div class="yd-pp-mtab"></div><div class="yd-pp-mcard"></div><div class="yd-pp-olist"></div>' +
          '<h2>참여 조건</h2><div class="yd-pp-terms"><ol>' + TERMS.map(function(t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></div>';
        (function() {
            var pays = {}; (d.payouts || []).forEach(function(p) { pays[p.month] = p; });
            var months = {}; d.orders.forEach(function(o) { if (o.date) months[String(o.date).slice(0, 7)] = 1; }); Object.keys(pays).forEach(function(k) { months[k] = 1; });
            var keys = Object.keys(months).sort().reverse(), tab = box.querySelector('.yd-pp-mtab'), card = box.querySelector('.yd-pp-mcard'), list = box.querySelector('.yd-pp-olist');
            function show(k) {
              Array.prototype.forEach.call(tab.children, function(b) { b.classList.toggle('on', b.getAttribute('data-m') === k); });
              var L = d.orders.filter(function(o) { return k === 'all' || String(o.date || '').slice(0, 7) === k; });
              if (k === 'all') { card.innerHTML = ''; } else {
                var ok = L.filter(function(o) { return o.status === '인정'; }), p = pays[k];
                var fee = p ? p.fee : ok.reduce(function(s, o) { return s + Number(o.fee); }, 0), t = p ? [p.income_tax, p.local_tax] : wh(fee), net = p ? p.net : fee - t[0] - t[1];
                var nx = new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)), 15);
                card.innerHTML = '<div class="yd-pp-mc"><div class="hd"><b>' + k.replace('-', '년 ') + '월 정산</b>' +
                  (p ? '<span class="st ok big">지급 완료 · ' + esc(p.paid_at) + '</span>' : '<span class="st no big">미지급 · ' + (nx.getMonth() + 1) + '월 15일 지급 예정</span>') + '</div>' +
                  '<div class="g"><div><small>인정 주문</small><b>' + ok.length + '건</b></div><div><small>수수료</small><b>' + won(fee) + '</b></div><div><small>원천징수 3.3%</small><b>−' + won(t[0] + t[1]) + '</b></div><div><small>' + (p ? '지급액' : '지급 예정액') + '</small><b>' + won(net) + '</b></div></div></div>';
              }
              list.innerHTML = ordersHtml(L);
            }
            tab.innerHTML = '<button type="button" data-m="all">전체</button>' + keys.map(function(k) {
              return '<button type="button" data-m="' + k + '">' + Number(k.slice(5, 7)) + '월' + (pays[k] ? ' ✓' : '') + '</button>';
            }).join('');
            Array.prototype.forEach.call(tab.children, function(b) { b.onclick = function() { show(b.getAttribute('data-m')); }; });
            show(keys[0] || 'all');
          })();
          Array.prototype.forEach.call(box.querySelectorAll('button[data-u]'), function(b) {
          b.onclick = function() {
            var u = b.getAttribute('data-u');
            (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function() { b.textContent = '복사됨 ✓'; }, function() { prompt('링크를 복사하세요', u); });
          };
        });
      }).catch(function() {
        box.innerHTML = '<span class="yd-pp-tag">파트너 센터</span><h1>주소를 확인할 수 없어요</h1><p>DM으로 받은 파트너 센터 주소로 다시 들어와 주세요.</p>';
        try { localStorage.removeItem('yd_pc'); } catch (e) {}
      });
    }
    function boot() {
      var pc = q('yd_pc');
      if (pc && /^[0-9a-f]{20,64}$/.test(pc)) { try { localStorage.setItem('yd_pc', pc); } catch (e) {} openCenter(pc); return; }
      if (q('yd_partner')) { openApply(); return; }
      var saved = null; try { saved = localStorage.getItem('yd_pc'); } catch (e) {}
      if (saved && /\/shop_mypage/.test(location.pathname)) {
        css(); var a = document.createElement('a'); a.href = '#'; a.className = 'yd-pp-mp'; a.textContent = '파트너 센터 ›';
        a.onclick = function(ev) { ev.preventDefault(); openCenter(saved); };
        document.body.appendChild(a);
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  })();
})();
