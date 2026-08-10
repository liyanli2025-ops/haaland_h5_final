// report.js - 灯塔曝光上报（基于 beacon-report skill 规范）
(function() {
  var ACTIVITY_ID = 'haaland_h5';
  var APPKEY = 'JS03W1ML3L0KIW';
  var SDK_URL = 'https://beaconcdn.qq.com/sdk/3.3.1/beacon_web.min.js';

  // 获取 Cookie
  function getCookie(name) {
    var match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : '';
  }

  // 获取 URL 参数
  function getUrlParam(name) {
    var reg = new RegExp('(^|&)' + name + '=([^&]*)(&|$)');
    var search = window.location.search.substr(1);
    var match = search.match(reg);
    return match ? decodeURIComponent(match[2]) : '';
  }

  // 获取打开环境
  function getOpenEnv() {
    var ua = navigator.userAgent;
    if (/qqnews/i.test(ua)) return 'news';
    if (/\sQQ\//i.test(ua)) return 'qq';
    if (/MicroMessenger/i.test(ua)) return 'wx';
    if (/MQQBrowser/i.test(ua)) return 'qqBrowser';
    return 'browser';
  }

  // 获取基础上报参数
  function getBaseParams() {
    var params = {
      activityId: ACTIVITY_ID,
      openEnv: getOpenEnv(),
      openFrom: getUrlParam('ADTAG') || 'unknown',
      pageUrl: window.location.href,
      referrer: document.referrer || '',
      timestamp: Date.now()
    };
    var openid = getCookie('openid') || getCookie('open_openid');
    if (openid) params.openid = openid;
    var uin = getCookie('uin');
    if (uin) params.qquin = uin;
    return params;
  }

  var beaconInstance = null;
  function getBeacon() {
    if (beaconInstance) return beaconInstance;
    if (!window.BeaconAction) return null;
    beaconInstance = new window.BeaconAction({
      appkey: APPKEY,
      versionCode: '1.0.0',
      channelID: 'h5',
      strictMode: false,
      delay: 1000
    });
    return beaconInstance;
  }

  // 页面曝光
  function reportView(extra) {
    var b = getBeacon();
    if (!b) return;
    var params = getBaseParams();
    if (extra) {
      for (var k in extra) if (extra.hasOwnProperty(k)) params[k] = extra[k];
    }
    try {
      b.onUserAction('news_h5_common_view', params);
    } catch (e) {
      console.error('[Beacon] view 上报失败:', e);
    }
  }

  // 点击/自定义事件上报
  function reportClick(eventCode, extra) {
    var b = getBeacon();
    if (!b) return;
    var params = getBaseParams();
    params.eventCode = eventCode;
    if (extra) {
      for (var k in extra) if (extra.hasOwnProperty(k)) params[k] = extra[k];
    }
    try {
      b.onUserAction('news_h5_common_click', params);
    } catch (e) {
      console.error('[Beacon] click 上报失败:', e);
    }
  }

  // 滚动深度上报（50% / 100%）
  var scrollFired = { p50: false, p100: false };
  function bindScrollTracking() {
    function onScroll() {
      var doc = document.documentElement;
      var scrollTop = window.pageYOffset || doc.scrollTop || 0;
      var viewport = window.innerHeight || doc.clientHeight || 0;
      var fullHeight = Math.max(doc.scrollHeight, document.body.scrollHeight) || 1;
      var scrollable = Math.max(fullHeight - viewport, 1);
      var ratio = (scrollTop + viewport) / fullHeight;
      var depth = scrollTop / scrollable;

      if (!scrollFired.p50 && (ratio >= 0.5 || depth >= 0.5)) {
        scrollFired.p50 = true;
        reportClick('scroll_50', { depth: '50' });
      }
      if (!scrollFired.p100 && (ratio >= 0.98 || depth >= 0.98)) {
        scrollFired.p100 = true;
        reportClick('scroll_100', { depth: '100' });
        window.removeEventListener('scroll', onScroll);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    // 短页面兜底：首屏即可见全部
    setTimeout(onScroll, 500);
  }

  // 初始化：加载 SDK -> 上报 PV -> 绑定滚动
  function init() {
    function ready() {
      reportView();
      bindScrollTracking();
    }
    if (window.BeaconAction) {
      ready();
      return;
    }
    var script = document.createElement('script');
    script.src = SDK_URL;
    script.onload = ready;
    script.onerror = function() {
      console.error('[Beacon] SDK 加载失败');
    };
    document.head.appendChild(script);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // 暴露给业务代码使用（按钮点击等）
  window.__report = reportClick;
})();
