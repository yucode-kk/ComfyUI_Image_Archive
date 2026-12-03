import { app as $0 } from "../../scripts/app.js";
import { api as W0 } from "../../scripts/api.js";
const Ue = $0, Ht = W0;
function Zh(r, d) {
  return Ht?.fetchApi ? Ht.fetchApi(r, d) : fetch(r, d);
}
function Nl(r) {
  const d = Ue?.extensionManager?.toast;
  if (d?.add)
    try {
      d.add({ life: 4e3, ...r });
      return;
    } catch {
    }
  const b = [r.summary, r.detail].filter(Boolean).join(" — ");
  r.severity === "error" ? console.error("[图片档案馆]", b) : console.info("[图片档案馆]", b);
}
async function F0(r) {
  if (!r || typeof r != "object") throw new Error("工作流 JSON 为空");
  const d = r;
  if (d._status === "not_available") throw new Error("该归档没有可用的 UI Workflow");
  if (!Array.isArray(d.nodes) || !Array.isArray(d.links))
    throw new Error("JSON 结构不是 UI Workflow（缺少 nodes/links）");
  if (!Vh())
    throw new Error("当前 ComfyUI 版本不支持在独立标签页加载历史工作流，已禁用以避免覆盖当前画布");
  await I0(r);
}
function Vh() {
  const r = Ue, d = Ue?.extensionManager?.workflow;
  return typeof r?.openWorkflowInNewTab == "function" || typeof d?.createNewTemporary == "function" && typeof r?.loadGraphData == "function";
}
async function I0(r) {
  const d = Ue;
  if (typeof d?.openWorkflowInNewTab == "function") {
    await d.openWorkflowInNewTab(r);
    return;
  }
  const b = Ue?.extensionManager?.workflow;
  if (typeof b?.createNewTemporary == "function" && typeof d?.loadGraphData == "function") {
    const o = r, w = typeof o.name == "string" && o.name.trim() ? o.name.trim() : "Archive Workflow", Y = w.toLowerCase().endsWith(".json") ? w : `${w}.json`, X = b.createNewTemporary(Y, r);
    if (await d.loadGraphData(r, !0, !0, X) === !1) throw new Error("ComfyUI 未能加载工作流，请查看缺失节点或模型提示");
    return;
  }
  throw new Error("当前 ComfyUI 版本不支持独立标签页加载，已保留当前画布");
}
function P0() {
  const d = Ue?.extensionManager?.workflow?.activeWorkflow;
  if (!d) return { name: null, nameSource: "unknown", identityKey: null };
  const b = typeof d.filename == "string" && d.filename ? d.filename : null, o = typeof d.path == "string" && d.path ? d.path : null;
  return b && !/^Unsaved Workflow/i.test(b) ? { name: b, nameSource: "saved", identityKey: o || b } : { name: null, nameSource: "unsaved", identityKey: null };
}
async function lp(r) {
  try {
    if (typeof Ht?.addEventListener != "function" || typeof Ht?.fetchApi != "function")
      return;
    const d = P0();
    await Ht.fetchApi("/image-archive/api/v1/queue/capture", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt_id: r,
        name: d.name,
        name_source: d.nameSource,
        captured_at: (/* @__PURE__ */ new Date()).toISOString(),
        identity_key: d.identityKey
      })
    });
  } catch {
  }
}
async function ap(r) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(r);
    return;
  }
  const d = document.createElement("textarea");
  d.value = r, d.style.position = "fixed", d.style.opacity = "0", document.body.appendChild(d), d.select(), document.execCommand("copy"), d.remove();
}
var Vr = { exports: {} }, zi = {};
var Oh;
function ep() {
  if (Oh) return zi;
  Oh = 1;
  var r = /* @__PURE__ */ Symbol.for("react.transitional.element"), d = /* @__PURE__ */ Symbol.for("react.fragment");
  function b(o, w, Y) {
    var X = null;
    if (Y !== void 0 && (X = "" + Y), w.key !== void 0 && (X = "" + w.key), "key" in w) {
      Y = {};
      for (var M in w)
        M !== "key" && (Y[M] = w[M]);
    } else Y = w;
    return w = Y.ref, {
      $$typeof: r,
      type: o,
      key: X,
      ref: w !== void 0 ? w : null,
      props: Y
    };
  }
  return zi.Fragment = d, zi.jsx = b, zi.jsxs = b, zi;
}
var Ch;
function tp() {
  return Ch || (Ch = 1, Vr.exports = ep()), Vr.exports;
}
var u = tp(), Kr = { exports: {} }, Oi = {}, Jr = { exports: {} }, kr = {};
var Ah;
function np() {
  return Ah || (Ah = 1, (function(r) {
    function d(q, P) {
      var V = q.length;
      q.push(P);
      l: for (; 0 < V; ) {
        var Cl = V - 1 >>> 1, dl = q[Cl];
        if (0 < w(dl, P))
          q[Cl] = P, q[V] = dl, V = Cl;
        else break l;
      }
    }
    function b(q) {
      return q.length === 0 ? null : q[0];
    }
    function o(q) {
      if (q.length === 0) return null;
      var P = q[0], V = q.pop();
      if (V !== P) {
        q[0] = V;
        l: for (var Cl = 0, dl = q.length, ca = dl >>> 1; Cl < ca; ) {
          var Wa = 2 * (Cl + 1) - 1, ne = q[Wa], h = Wa + 1, D = q[h];
          if (0 > w(ne, V))
            h < dl && 0 > w(D, ne) ? (q[Cl] = D, q[h] = V, Cl = h) : (q[Cl] = ne, q[Wa] = V, Cl = Wa);
          else if (h < dl && 0 > w(D, V))
            q[Cl] = D, q[h] = V, Cl = h;
          else break l;
        }
      }
      return P;
    }
    function w(q, P) {
      var V = q.sortIndex - P.sortIndex;
      return V !== 0 ? V : q.id - P.id;
    }
    if (r.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
      var Y = performance;
      r.unstable_now = function() {
        return Y.now();
      };
    } else {
      var X = Date, M = X.now();
      r.unstable_now = function() {
        return X.now() - M;
      };
    }
    var O = [], R = [], _ = 1, x = null, H = 3, $ = !1, ml = !1, rl = !1, Z = !1, C = typeof setTimeout == "function" ? setTimeout : null, ol = typeof clearTimeout == "function" ? clearTimeout : null, ul = typeof setImmediate < "u" ? setImmediate : null;
    function Q(q) {
      for (var P = b(R); P !== null; ) {
        if (P.callback === null) o(R);
        else if (P.startTime <= q)
          o(R), P.sortIndex = P.expirationTime, d(O, P);
        else break;
        P = b(R);
      }
    }
    function nl(q) {
      if (rl = !1, Q(q), !ml)
        if (b(O) !== null)
          ml = !0, _l || (_l = !0, Ol());
        else {
          var P = b(R);
          P !== null && wl(nl, P.startTime - q);
        }
    }
    var _l = !1, L = -1, el = 5, U = -1;
    function y() {
      return Z ? !0 : !(r.unstable_now() - U < el);
    }
    function il() {
      if (Z = !1, _l) {
        var q = r.unstable_now();
        U = q;
        var P = !0;
        try {
          l: {
            ml = !1, rl && (rl = !1, ol(L), L = -1), $ = !0;
            var V = H;
            try {
              a: {
                for (Q(q), x = b(O); x !== null && !(x.expirationTime > q && y()); ) {
                  var Cl = x.callback;
                  if (typeof Cl == "function") {
                    x.callback = null, H = x.priorityLevel;
                    var dl = Cl(
                      x.expirationTime <= q
                    );
                    if (q = r.unstable_now(), typeof dl == "function") {
                      x.callback = dl, Q(q), P = !0;
                      break a;
                    }
                    x === b(O) && o(O), Q(q);
                  } else o(O);
                  x = b(O);
                }
                if (x !== null) P = !0;
                else {
                  var ca = b(R);
                  ca !== null && wl(
                    nl,
                    ca.startTime - q
                  ), P = !1;
                }
              }
              break l;
            } finally {
              x = null, H = V, $ = !1;
            }
            P = void 0;
          }
        } finally {
          P ? Ol() : _l = !1;
        }
      }
    }
    var Ol;
    if (typeof ul == "function")
      Ol = function() {
        ul(il);
      };
    else if (typeof MessageChannel < "u") {
      var B = new MessageChannel(), ua = B.port2;
      B.port1.onmessage = il, Ol = function() {
        ua.postMessage(null);
      };
    } else
      Ol = function() {
        C(il, 0);
      };
    function wl(q, P) {
      L = C(function() {
        q(r.unstable_now());
      }, P);
    }
    r.unstable_IdlePriority = 5, r.unstable_ImmediatePriority = 1, r.unstable_LowPriority = 4, r.unstable_NormalPriority = 3, r.unstable_Profiling = null, r.unstable_UserBlockingPriority = 2, r.unstable_cancelCallback = function(q) {
      q.callback = null;
    }, r.unstable_forceFrameRate = function(q) {
      0 > q || 125 < q ? console.error(
        "forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"
      ) : el = 0 < q ? Math.floor(1e3 / q) : 5;
    }, r.unstable_getCurrentPriorityLevel = function() {
      return H;
    }, r.unstable_next = function(q) {
      switch (H) {
        case 1:
        case 2:
        case 3:
          var P = 3;
          break;
        default:
          P = H;
      }
      var V = H;
      H = P;
      try {
        return q();
      } finally {
        H = V;
      }
    }, r.unstable_requestPaint = function() {
      Z = !0;
    }, r.unstable_runWithPriority = function(q, P) {
      switch (q) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          q = 3;
      }
      var V = H;
      H = q;
      try {
        return P();
      } finally {
        H = V;
      }
    }, r.unstable_scheduleCallback = function(q, P, V) {
      var Cl = r.unstable_now();
      switch (typeof V == "object" && V !== null ? (V = V.delay, V = typeof V == "number" && 0 < V ? Cl + V : Cl) : V = Cl, q) {
        case 1:
          var dl = -1;
          break;
        case 2:
          dl = 250;
          break;
        case 5:
          dl = 1073741823;
          break;
        case 4:
          dl = 1e4;
          break;
        default:
          dl = 5e3;
      }
      return dl = V + dl, q = {
        id: _++,
        callback: P,
        priorityLevel: q,
        startTime: V,
        expirationTime: dl,
        sortIndex: -1
      }, V > Cl ? (q.sortIndex = V, d(R, q), b(O) === null && q === b(R) && (rl ? (ol(L), L = -1) : rl = !0, wl(nl, V - Cl))) : (q.sortIndex = dl, d(O, q), ml || $ || (ml = !0, _l || (_l = !0, Ol()))), q;
    }, r.unstable_shouldYield = y, r.unstable_wrapCallback = function(q) {
      var P = H;
      return function() {
        var V = H;
        H = P;
        try {
          return q.apply(this, arguments);
        } finally {
          H = V;
        }
      };
    };
  })(kr)), kr;
}
var wh;
function ip() {
  return wh || (wh = 1, Jr.exports = np()), Jr.exports;
}
var $r = { exports: {} }, tl = {};
var Dh;
function up() {
  if (Dh) return tl;
  Dh = 1;
  var r = /* @__PURE__ */ Symbol.for("react.transitional.element"), d = /* @__PURE__ */ Symbol.for("react.portal"), b = /* @__PURE__ */ Symbol.for("react.fragment"), o = /* @__PURE__ */ Symbol.for("react.strict_mode"), w = /* @__PURE__ */ Symbol.for("react.profiler"), Y = /* @__PURE__ */ Symbol.for("react.consumer"), X = /* @__PURE__ */ Symbol.for("react.context"), M = /* @__PURE__ */ Symbol.for("react.forward_ref"), O = /* @__PURE__ */ Symbol.for("react.suspense"), R = /* @__PURE__ */ Symbol.for("react.memo"), _ = /* @__PURE__ */ Symbol.for("react.lazy"), x = /* @__PURE__ */ Symbol.for("react.activity"), H = /* @__PURE__ */ Symbol.for("react.view_transition"), $ = Symbol.iterator;
  function ml(h) {
    return h === null || typeof h != "object" ? null : (h = $ && h[$] || h["@@iterator"], typeof h == "function" ? h : null);
  }
  var rl = {
    isMounted: function() {
      return !1;
    },
    enqueueForceUpdate: function() {
    },
    enqueueReplaceState: function() {
    },
    enqueueSetState: function() {
    }
  }, Z = Object.assign, C = {};
  function ol(h, D, W) {
    this.props = h, this.context = D, this.refs = C, this.updater = W || rl;
  }
  ol.prototype.isReactComponent = {}, ol.prototype.setState = function(h, D) {
    if (typeof h != "object" && typeof h != "function" && h != null)
      throw Error(
        "takes an object of state variables to update or a function which returns an object of state variables."
      );
    this.updater.enqueueSetState(this, h, D, "setState");
  }, ol.prototype.forceUpdate = function(h) {
    this.updater.enqueueForceUpdate(this, h, "forceUpdate");
  };
  function ul() {
  }
  ul.prototype = ol.prototype;
  function Q(h, D, W) {
    this.props = h, this.context = D, this.refs = C, this.updater = W || rl;
  }
  var nl = Q.prototype = new ul();
  nl.constructor = Q, Z(nl, ol.prototype), nl.isPureReactComponent = !0;
  var _l = Array.isArray;
  function L() {
  }
  var el = { H: null, A: null, T: null, S: null }, U = Object.prototype.hasOwnProperty;
  function y(h, D, W) {
    var F = W.ref;
    return {
      $$typeof: r,
      type: h,
      key: D,
      ref: F !== void 0 ? F : null,
      props: W
    };
  }
  function il(h, D) {
    return y(h.type, D, h.props);
  }
  function Ol(h) {
    return typeof h == "object" && h !== null && h.$$typeof === r;
  }
  function B(h) {
    var D = { "=": "=0", ":": "=2" };
    return "$" + h.replace(/[=:]/g, function(W) {
      return D[W];
    });
  }
  var ua = /\/+/g;
  function wl(h, D) {
    return typeof h == "object" && h !== null && h.key != null ? B("" + h.key) : D.toString(36);
  }
  function q(h) {
    switch (h.status) {
      case "fulfilled":
        return h.value;
      case "rejected":
        throw h.reason;
      default:
        switch (typeof h.status == "string" ? h.then(L, L) : (h.status = "pending", h.then(
          function(D) {
            h.status === "pending" && (h.status = "fulfilled", h.value = D);
          },
          function(D) {
            h.status === "pending" && (h.status = "rejected", h.reason = D);
          }
        )), h.status) {
          case "fulfilled":
            return h.value;
          case "rejected":
            throw h.reason;
        }
    }
    throw h;
  }
  function P(h, D, W, F, bl) {
    var Sl = typeof h;
    (Sl === "undefined" || Sl === "boolean") && (h = null);
    var Tl = !1;
    if (h === null) Tl = !0;
    else
      switch (Sl) {
        case "bigint":
        case "string":
        case "number":
          Tl = !0;
          break;
        case "object":
          switch (h.$$typeof) {
            case r:
            case d:
              Tl = !0;
              break;
            case _:
              return Tl = h._init, P(
                Tl(h._payload),
                D,
                W,
                F,
                bl
              );
          }
      }
    if (Tl)
      return bl = bl(h), Tl = F === "" ? "." + wl(h, 0) : F, _l(bl) ? (W = "", Tl != null && (W = Tl.replace(ua, "$&/") + "/"), P(bl, D, W, "", function(za) {
        return za;
      })) : bl != null && (Ol(bl) && (bl = il(
        bl,
        W + (bl.key == null || h && h.key === bl.key ? "" : ("" + bl.key).replace(
          ua,
          "$&/"
        ) + "/") + Tl
      )), D.push(bl)), 1;
    Tl = 0;
    var k = F === "" ? "." : F + ":";
    if (_l(h))
      for (var ll = 0; ll < h.length; ll++)
        F = h[ll], Sl = k + wl(F, ll), Tl += P(
          F,
          D,
          W,
          Sl,
          bl
        );
    else if (ll = ml(h), typeof ll == "function")
      for (h = ll.call(h), ll = 0; !(F = h.next()).done; )
        F = F.value, Sl = k + wl(F, ll++), Tl += P(
          F,
          D,
          W,
          Sl,
          bl
        );
    else if (Sl === "object") {
      if (typeof h.then == "function")
        return P(
          q(h),
          D,
          W,
          F,
          bl
        );
      throw D = String(h), Error(
        "Objects are not valid as a React child (found: " + (D === "[object Object]" ? "object with keys {" + Object.keys(h).join(", ") + "}" : D) + "). If you meant to render a collection of children, use an array instead."
      );
    }
    return Tl;
  }
  function V(h, D, W) {
    if (h == null) return h;
    var F = [], bl = 0;
    return P(h, F, "", "", function(Sl) {
      return D.call(W, Sl, bl++);
    }), F;
  }
  function Cl(h) {
    if (h._status === -1) {
      var D = h._result, W = D();
      W.then(
        function(F) {
          (h._status === 0 || h._status === -1) && (h._status = 1, h._result = F, W.status === void 0 && (W.status = "fulfilled", W.value = F));
        },
        function(F) {
          (h._status === 0 || h._status === -1) && (h._status = 2, h._result = F, W.status === void 0 && (W.status = "rejected", W.reason = F));
        }
      ), h._status === -1 && (h._status = 0, h._result = W);
    }
    if (h._status === 1) return h._result.default;
    throw h._result;
  }
  var dl = typeof reportError == "function" ? reportError : function(h) {
    if (typeof window == "object" && typeof window.ErrorEvent == "function") {
      var D = new window.ErrorEvent("error", {
        bubbles: !0,
        cancelable: !0,
        message: typeof h == "object" && h !== null && typeof h.message == "string" ? String(h.message) : String(h),
        error: h
      });
      if (!window.dispatchEvent(D)) return;
    } else if (typeof process == "object" && typeof process.emit == "function") {
      process.emit("uncaughtException", h);
      return;
    }
    console.error(h);
  };
  function ca(h) {
    var D = el.T, W = {};
    W.types = D !== null ? D.types : null, el.T = W;
    try {
      var F = h(), bl = el.S;
      bl !== null && bl(W, F), typeof F == "object" && F !== null && typeof F.then == "function" && F.then(L, dl);
    } catch (Sl) {
      dl(Sl);
    } finally {
      D !== null && W.types !== null && (D.types = W.types), el.T = D;
    }
  }
  function Wa(h) {
    var D = el.T;
    if (D !== null) {
      var W = D.types;
      W === null ? D.types = [h] : W.indexOf(h) === -1 && W.push(h);
    } else ca(Wa.bind(null, h));
  }
  var ne = {
    map: V,
    forEach: function(h, D, W) {
      V(
        h,
        function() {
          D.apply(this, arguments);
        },
        W
      );
    },
    count: function(h) {
      var D = 0;
      return V(h, function() {
        D++;
      }), D;
    },
    toArray: function(h) {
      return V(h, function(D) {
        return D;
      }) || [];
    },
    only: function(h) {
      if (!Ol(h))
        throw Error(
          "React.Children.only expected to receive a single React element child."
        );
      return h;
    }
  };
  return tl.Activity = x, tl.Children = ne, tl.Component = ol, tl.Fragment = b, tl.Profiler = w, tl.PureComponent = Q, tl.StrictMode = o, tl.Suspense = O, tl.ViewTransition = H, tl.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = el, tl.__COMPILER_RUNTIME = {
    __proto__: null,
    c: function(h) {
      return el.H.useMemoCache(h);
    }
  }, tl.addTransitionType = Wa, tl.cache = function(h) {
    return function() {
      return h.apply(null, arguments);
    };
  }, tl.cacheSignal = function() {
    return null;
  }, tl.cloneElement = function(h, D, W) {
    if (h == null)
      throw Error(
        "The argument must be a React element, but you passed " + h + "."
      );
    var F = Z({}, h.props), bl = h.key;
    if (D != null)
      for (Sl in D.key !== void 0 && (bl = "" + D.key), D)
        !U.call(D, Sl) || Sl === "key" || Sl === "__self" || Sl === "__source" || Sl === "ref" && D.ref === void 0 || (F[Sl] = D[Sl]);
    var Sl = arguments.length - 2;
    if (Sl === 1) F.children = W;
    else if (1 < Sl) {
      for (var Tl = Array(Sl), k = 0; k < Sl; k++)
        Tl[k] = arguments[k + 2];
      F.children = Tl;
    }
    return y(h.type, bl, F);
  }, tl.createContext = function(h) {
    return h = {
      $$typeof: X,
      _currentValue: h,
      _currentValue2: h,
      _threadCount: 0,
      Provider: null,
      Consumer: null
    }, h.Provider = h, h.Consumer = {
      $$typeof: Y,
      _context: h
    }, h;
  }, tl.createElement = function(h, D, W) {
    var F, bl = {}, Sl = null;
    if (D != null)
      for (F in D.key !== void 0 && (Sl = "" + D.key), D)
        U.call(D, F) && F !== "key" && F !== "__self" && F !== "__source" && (bl[F] = D[F]);
    var Tl = arguments.length - 2;
    if (Tl === 1) bl.children = W;
    else if (1 < Tl) {
      for (var k = Array(Tl), ll = 0; ll < Tl; ll++)
        k[ll] = arguments[ll + 2];
      bl.children = k;
    }
    if (h && h.defaultProps)
      for (F in Tl = h.defaultProps, Tl)
        bl[F] === void 0 && (bl[F] = Tl[F]);
    return y(h, Sl, bl);
  }, tl.createRef = function() {
    return { current: null };
  }, tl.forwardRef = function(h) {
    return { $$typeof: M, render: h };
  }, tl.isValidElement = Ol, tl.lazy = function(h) {
    return {
      $$typeof: _,
      _payload: { _status: -1, _result: h },
      _init: Cl
    };
  }, tl.memo = function(h, D) {
    return {
      $$typeof: R,
      type: h,
      compare: D === void 0 ? null : D
    };
  }, tl.startTransition = ca, tl.unstable_useCacheRefresh = function() {
    return el.H.useCacheRefresh();
  }, tl.use = function(h) {
    return el.H.use(h);
  }, tl.useActionState = function(h, D, W) {
    return el.H.useActionState(h, D, W);
  }, tl.useCallback = function(h, D) {
    return el.H.useCallback(h, D);
  }, tl.useContext = function(h) {
    return el.H.useContext(h);
  }, tl.useDebugValue = function() {
  }, tl.useDeferredValue = function(h, D) {
    return el.H.useDeferredValue(h, D);
  }, tl.useEffect = function(h, D) {
    return el.H.useEffect(h, D);
  }, tl.useEffectEvent = function(h) {
    return el.H.useEffectEvent(h);
  }, tl.useId = function() {
    return el.H.useId();
  }, tl.useImperativeHandle = function(h, D, W) {
    return el.H.useImperativeHandle(h, D, W);
  }, tl.useInsertionEffect = function(h, D) {
    return el.H.useInsertionEffect(h, D);
  }, tl.useLayoutEffect = function(h, D) {
    return el.H.useLayoutEffect(h, D);
  }, tl.useMemo = function(h, D) {
    return el.H.useMemo(h, D);
  }, tl.useOptimistic = function(h, D) {
    return el.H.useOptimistic(h, D);
  }, tl.useReducer = function(h, D, W) {
    return el.H.useReducer(h, D, W);
  }, tl.useRef = function(h) {
    return el.H.useRef(h);
  }, tl.useState = function(h) {
    return el.H.useState(h);
  }, tl.useSyncExternalStore = function(h, D, W) {
    return el.H.useSyncExternalStore(
      h,
      D,
      W
    );
  }, tl.useTransition = function() {
    return el.H.useTransition();
  }, tl.version = "19.3.1", tl;
}
var Mh;
function Pr() {
  return Mh || (Mh = 1, $r.exports = up()), $r.exports;
}
var Wr = { exports: {} }, ha = {};
var Uh;
function cp() {
  if (Uh) return ha;
  Uh = 1;
  var r = Pr();
  function d(_) {
    var x = "https://react.dev/errors/" + _;
    if (1 < arguments.length) {
      x += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var H = 2; H < arguments.length; H++)
        x += "&args[]=" + encodeURIComponent(arguments[H]);
    }
    return "Minified React error #" + _ + "; visit " + x + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  function b() {
  }
  var o = {
    d: {
      f: b,
      r: function() {
        throw Error(d(522));
      },
      D: b,
      C: b,
      L: b,
      m: b,
      X: b,
      S: b,
      M: b
    },
    p: 0,
    findDOMNode: null
  }, w = /* @__PURE__ */ Symbol.for("react.portal"), Y = /* @__PURE__ */ Symbol.for("react.recoverable"), X = /* @__PURE__ */ Symbol.for("react.optimistic_key");
  function M(_, x, H) {
    var $ = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
    return {
      $$typeof: w,
      key: $ == null ? null : $ === X ? X : "" + $,
      children: _,
      containerInfo: x,
      implementation: H
    };
  }
  var O = r.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  function R(_, x) {
    if (_ === "font") return "";
    if (typeof x == "string")
      return x === "use-credentials" ? x : "";
  }
  return ha.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = o, ha.browser = function(_) {
    return { $$typeof: Y, _reason: _ };
  }, ha.createPortal = function(_, x) {
    var H = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
    if (!x || x.nodeType !== 1 && x.nodeType !== 9 && x.nodeType !== 11)
      throw Error(d(299));
    return M(_, x, null, H);
  }, ha.flushSync = function(_) {
    var x = O.T, H = o.p;
    try {
      if (O.T = null, o.p = 2, _) return _();
    } finally {
      O.T = x, o.p = H, o.d.f();
    }
  }, ha.preconnect = function(_, x) {
    typeof _ == "string" && (x ? (x = x.crossOrigin, x = typeof x == "string" ? x === "use-credentials" ? x : "" : void 0) : x = null, o.d.C(_, x));
  }, ha.prefetchDNS = function(_) {
    typeof _ == "string" && o.d.D(_);
  }, ha.preinit = function(_, x) {
    if (typeof _ == "string" && x && typeof x.as == "string") {
      var H = x.as, $ = R(H, x.crossOrigin), ml = typeof x.integrity == "string" ? x.integrity : void 0, rl = typeof x.fetchPriority == "string" ? x.fetchPriority : void 0;
      H === "style" ? o.d.S(
        _,
        typeof x.precedence == "string" ? x.precedence : void 0,
        {
          crossOrigin: $,
          integrity: ml,
          fetchPriority: rl
        }
      ) : H === "script" && o.d.X(_, {
        crossOrigin: $,
        integrity: ml,
        fetchPriority: rl,
        nonce: typeof x.nonce == "string" ? x.nonce : void 0
      });
    }
  }, ha.preinitModule = function(_, x) {
    if (typeof _ == "string")
      if (typeof x == "object" && x !== null) {
        if (x.as == null || x.as === "script") {
          var H = R(
            x.as,
            x.crossOrigin
          );
          o.d.M(_, {
            crossOrigin: H,
            integrity: typeof x.integrity == "string" ? x.integrity : void 0,
            nonce: typeof x.nonce == "string" ? x.nonce : void 0,
            fetchPriority: typeof x.fetchPriority == "string" ? x.fetchPriority : void 0
          });
        }
      } else x == null && o.d.M(_);
  }, ha.preload = function(_, x) {
    if (typeof _ == "string" && typeof x == "object" && x !== null && typeof x.as == "string") {
      var H = x.as, $ = R(H, x.crossOrigin);
      o.d.L(_, H, {
        crossOrigin: $,
        integrity: typeof x.integrity == "string" ? x.integrity : void 0,
        nonce: typeof x.nonce == "string" ? x.nonce : void 0,
        type: typeof x.type == "string" ? x.type : void 0,
        fetchPriority: typeof x.fetchPriority == "string" ? x.fetchPriority : void 0,
        referrerPolicy: typeof x.referrerPolicy == "string" ? x.referrerPolicy : void 0,
        imageSrcSet: typeof x.imageSrcSet == "string" ? x.imageSrcSet : void 0,
        imageSizes: typeof x.imageSizes == "string" ? x.imageSizes : void 0,
        media: typeof x.media == "string" ? x.media : void 0
      });
    }
  }, ha.preloadModule = function(_, x) {
    if (typeof _ == "string")
      if (x) {
        var H = R(x.as, x.crossOrigin);
        o.d.m(_, {
          as: typeof x.as == "string" && x.as !== "script" ? x.as : void 0,
          crossOrigin: H,
          integrity: typeof x.integrity == "string" ? x.integrity : void 0,
          nonce: typeof x.nonce == "string" ? x.nonce : void 0,
          fetchPriority: typeof x.fetchPriority == "string" ? x.fetchPriority : void 0
        });
      } else o.d.m(_);
  }, ha.requestFormReset = function(_) {
    o.d.r(_);
  }, ha.unstable_batchedUpdates = function(_, x) {
    return _(x);
  }, ha.useFormState = function(_, x, H) {
    return O.H.useFormState(_, x, H);
  }, ha.useFormStatus = function() {
    return O.H.useHostTransitionStatus();
  }, ha.version = "19.3.1", ha;
}
var Rh;
function sp() {
  if (Rh) return Wr.exports;
  Rh = 1;
  function r() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(r);
      } catch (d) {
        console.error(d);
      }
  }
  return r(), Wr.exports = cp(), Wr.exports;
}
var Hh;
function rp() {
  if (Hh) return Oi;
  Hh = 1;
  var r = ip(), d = Pr(), b = sp();
  function o(l) {
    var a = "https://react.dev/errors/" + l;
    if (1 < arguments.length) {
      a += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var e = 2; e < arguments.length; e++)
        a += "&args[]=" + encodeURIComponent(arguments[e]);
    }
    return "Minified React error #" + l + "; visit " + a + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  function w(l) {
    return !(!l || l.nodeType !== 1 && l.nodeType !== 9 && l.nodeType !== 11);
  }
  function Y(l) {
    for (var a = l, e = a; e && !e.alternate; )
      a = e, (a.flags & 4098) !== 0 && (l = a.return), e = a.return;
    for (; a.return; ) a = a.return;
    return a.tag === 3 ? l : null;
  }
  function X(l) {
    if (l.tag === 13) {
      var a = l.memoizedState;
      if (a === null && (l = l.alternate, l !== null && (a = l.memoizedState)), a !== null) return a.dehydrated;
    }
    return null;
  }
  function M(l) {
    if (l.tag === 31) {
      var a = l.memoizedState;
      if (a === null && (l = l.alternate, l !== null && (a = l.memoizedState)), a !== null) return a.dehydrated;
    }
    return null;
  }
  function O(l) {
    if (Y(l) !== l)
      throw Error(o(188));
  }
  function R(l) {
    var a = l.alternate;
    if (!a) {
      if (a = Y(l), a === null) throw Error(o(188));
      return a !== l ? null : l;
    }
    for (var e = l, t = a; ; ) {
      var n = e.return;
      if (n === null) break;
      var i = n.alternate;
      if (i === null) {
        if (t = n.return, t !== null) {
          e = t;
          continue;
        }
        break;
      }
      if (n.child === i.child) {
        for (i = n.child; i; ) {
          if (i === e) return O(n), l;
          if (i === t) return O(n), a;
          i = i.sibling;
        }
        throw Error(o(188));
      }
      if (e.return !== t.return) e = n, t = i;
      else {
        for (var c = !1, s = n.child; s; ) {
          if (s === e) {
            c = !0, e = n, t = i;
            break;
          }
          if (s === t) {
            c = !0, t = n, e = i;
            break;
          }
          s = s.sibling;
        }
        if (!c) {
          for (s = i.child; s; ) {
            if (s === e) {
              c = !0, e = i, t = n;
              break;
            }
            if (s === t) {
              c = !0, t = i, e = n;
              break;
            }
            s = s.sibling;
          }
          if (!c) throw Error(o(189));
        }
      }
      if (e.alternate !== t) throw Error(o(190));
    }
    if (e.tag !== 3) throw Error(o(188));
    return e.stateNode.current === e ? l : a;
  }
  function _(l) {
    var a = l.tag;
    if (a === 5 || a === 26 || a === 27 || a === 6) return l;
    for (l = l.child; l !== null; ) {
      if (a = _(l), a !== null) return a;
      l = l.sibling;
    }
    return null;
  }
  function x(l, a, e, t, n, i) {
    for (; l !== null; ) {
      if ((l.tag === 5 || l.tag === 27 || l.tag === 6) && e(l, t, n, i) || (l.tag !== 22 || l.memoizedState === null) && (a || l.tag !== 5 && l.tag !== 27) && x(
        l.child,
        a,
        e,
        t,
        n,
        i
      ))
        return !0;
      l = l.sibling;
    }
    return !1;
  }
  function H(l) {
    for (l = l.return; l !== null; ) {
      if (l.tag === 3 || l.tag === 5 || l.tag === 27) return l;
      l = l.return;
    }
    return null;
  }
  function $(l) {
    var a = !1;
    for (l = l.return; l !== null && (l.tag === 4 && (a = !0), !(l.tag === 3 || l.tag === 5 || l.tag === 27)); )
      l = l.return;
    return a;
  }
  function ml(l) {
    var a = [null, null], e = H(l);
    return e === null || rl(
      a,
      l,
      e.child,
      { foundSelf: !1 }
    ), a;
  }
  function rl(l, a, e, t) {
    for (; e !== null; ) {
      if (e === a) t.foundSelf = !0;
      else if (e.tag === 5 || e.tag === 27 || e.tag === 6) {
        if (t.foundSelf) return l[1] = e, !0;
        l[0] = e;
      } else if ((e.tag !== 22 || e.memoizedState === null) && rl(
        l,
        a,
        e.child,
        t
      ))
        return !0;
      e = e.sibling;
    }
    return !1;
  }
  function Z(l) {
    switch (l.tag) {
      case 5:
      case 27:
      case 6:
        return l.stateNode;
      case 3:
        return l.stateNode.containerInfo;
      default:
        throw Error(o(559));
    }
  }
  var C = null, ol = null;
  function ul(l, a, e) {
    return l === e ? !0 : l === a ? (C = l, !0) : !1;
  }
  function Q(l, a, e) {
    return l === e ? (ol = l, !1) : l === a ? (ol !== null && (C = l), !0) : !1;
  }
  function nl(l) {
    if (l === null) return null;
    do
      l = l === null ? null : l.return;
    while (l && l.tag !== 5 && l.tag !== 27 && l.tag !== 3);
    return l || null;
  }
  function _l(l, a, e) {
    for (var t = 0, n = l; n; n = e(n)) t++;
    n = 0;
    for (var i = a; i; i = e(i)) n++;
    for (; 0 < t - n; ) l = e(l), t--;
    for (; 0 < n - t; ) a = e(a), n--;
    for (; t--; ) {
      if (l === a || a !== null && l === a.alternate)
        return l;
      l = e(l), a = e(a);
    }
    return null;
  }
  var L = Object.assign, el = /* @__PURE__ */ Symbol.for("react.element"), U = /* @__PURE__ */ Symbol.for("react.transitional.element"), y = /* @__PURE__ */ Symbol.for("react.portal"), il = /* @__PURE__ */ Symbol.for("react.fragment"), Ol = /* @__PURE__ */ Symbol.for("react.strict_mode"), B = /* @__PURE__ */ Symbol.for("react.profiler"), ua = /* @__PURE__ */ Symbol.for("react.consumer"), wl = /* @__PURE__ */ Symbol.for("react.context"), q = /* @__PURE__ */ Symbol.for("react.forward_ref"), P = /* @__PURE__ */ Symbol.for("react.suspense"), V = /* @__PURE__ */ Symbol.for("react.suspense_list"), Cl = /* @__PURE__ */ Symbol.for("react.memo"), dl = /* @__PURE__ */ Symbol.for("react.lazy"), ca = /* @__PURE__ */ Symbol.for("react.activity"), Wa = /* @__PURE__ */ Symbol.for("react.legacy_hidden"), ne = /* @__PURE__ */ Symbol.for("react.memo_cache_sentinel"), h = /* @__PURE__ */ Symbol.for("react.view_transition"), D = /* @__PURE__ */ Symbol.for("react.recoverable"), W = Symbol.iterator;
  function F(l) {
    return l === null || typeof l != "object" ? null : (l = W && l[W] || l["@@iterator"], typeof l == "function" ? l : null);
  }
  var bl = /* @__PURE__ */ Symbol.for("react.client.reference");
  function Sl(l) {
    if (l == null) return null;
    if (typeof l == "function")
      return l.$$typeof === bl ? null : l.displayName || l.name || null;
    if (typeof l == "string") return l;
    switch (l) {
      case il:
        return "Fragment";
      case B:
        return "Profiler";
      case Ol:
        return "StrictMode";
      case P:
        return "Suspense";
      case V:
        return "SuspenseList";
      case ca:
        return "Activity";
      case h:
        return "ViewTransition";
    }
    if (typeof l == "object")
      switch (l.$$typeof) {
        case y:
          return "Portal";
        case wl:
          return l.displayName || "Context";
        case ua:
          return (l._context.displayName || "Context") + ".Consumer";
        case q:
          var a = l.render;
          return l = l.displayName, l || (l = a.displayName || a.name || "", l = l !== "" ? "ForwardRef(" + l + ")" : "ForwardRef"), l;
        case Cl:
          return a = l.displayName || null, a !== null ? a : Sl(l.type) || "Memo";
        case dl:
          a = l._payload, l = l._init;
          try {
            return Sl(l(a));
          } catch {
          }
      }
    return null;
  }
  var Tl = Array.isArray, k = d.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, ll = b.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, za = {
    pending: !1,
    data: null,
    method: null,
    action: null
  }, T = [], El = -1;
  function Xl(l) {
    return { current: l };
  }
  function Vl(l) {
    0 > El || (l.current = T[El], T[El] = null, El--);
  }
  function Yl(l, a) {
    El++, T[El] = l.current, l.current = a;
  }
  var ie = Xl(null), Mn = Xl(null), Re = Xl(null), Ai = Xl(null);
  function wi(l, a) {
    switch (Yl(Re, a), Yl(Mn, l), Yl(ie, null), a.nodeType) {
      case 9:
      case 11:
        l = (l = a.documentElement) && (l = l.namespaceURI) ? Bm(l) : 0;
        break;
      default:
        if (l = a.tagName, a = a.namespaceURI)
          a = Bm(a), l = Ym(a, l);
        else
          switch (l) {
            case "svg":
              l = 1;
              break;
            case "math":
              l = 2;
              break;
            default:
              l = 0;
          }
    }
    Vl(ie), Yl(ie, l);
  }
  function qt() {
    Vl(ie), Vl(Mn), Vl(Re);
  }
  function fc(l) {
    var a = l.memoizedState;
    a !== null && (zn._currentValue = a.memoizedState, Yl(Ai, l)), a = ie.current;
    var e = Ym(a, l.type);
    a !== e && (Yl(Mn, l), Yl(ie, e));
  }
  function Di(l) {
    Mn.current === l && (Vl(ie), Vl(Mn)), Ai.current === l && (Vl(Ai), zn._currentValue = za);
  }
  var dc, eo;
  function He(l) {
    if (dc === void 0)
      try {
        throw Error();
      } catch (e) {
        var a = e.stack.trim().match(/\n( *(at )?)/);
        dc = a && a[1] || "", eo = -1 < e.stack.indexOf(`
    at`) ? " (<anonymous>)" : -1 < e.stack.indexOf("@") ? "@unknown:0:0" : "";
      }
    return `
` + dc + l + eo;
  }
  var mc = !1;
  function hc(l, a) {
    if (!l || mc) return "";
    mc = !0;
    var e = Error.prepareStackTrace;
    Error.prepareStackTrace = void 0;
    try {
      var t = {
        DetermineComponentFrameRoot: function() {
          try {
            if (a) {
              var z = function() {
                throw Error();
              };
              if (Object.defineProperty(z.prototype, "props", {
                set: function() {
                  throw Error();
                }
              }), typeof Reflect == "object" && Reflect.construct) {
                try {
                  Reflect.construct(z, []);
                } catch (G) {
                  var v = G;
                }
                Reflect.construct(l, [], z);
              } else {
                try {
                  z.call();
                } catch (G) {
                  v = G;
                }
                z = !1;
                try {
                  var j = Object.getOwnPropertyDescriptor(
                    l.prototype,
                    "props"
                  );
                  Object.defineProperty(l.prototype, "props", {
                    configurable: !0,
                    set: function() {
                      throw Error();
                    }
                  }), z = !0, new l();
                } finally {
                  z && (j !== void 0 ? Object.defineProperty(l.prototype, "props", j) : delete l.prototype.props);
                }
              }
            } else {
              try {
                throw Error();
              } catch (G) {
                v = G;
              }
              (z = l()) && typeof z.catch == "function" && z.catch(function() {
              });
            }
          } catch (G) {
            if (G && v && typeof G.stack == "string")
              return [G.stack, v.stack];
          }
          return [null, null];
        }
      };
      t.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
      var n = Object.getOwnPropertyDescriptor(
        t.DetermineComponentFrameRoot,
        "name"
      );
      n && n.configurable && Object.defineProperty(
        t.DetermineComponentFrameRoot,
        "name",
        { value: "DetermineComponentFrameRoot" }
      );
      var i = t.DetermineComponentFrameRoot(), c = i[0], s = i[1];
      if (c && s) {
        var f = c.split(`
`), p = s.split(`
`);
        for (n = t = 0; t < f.length && !f[t].includes("DetermineComponentFrameRoot"); )
          t++;
        for (; n < p.length && !p[n].includes(
          "DetermineComponentFrameRoot"
        ); )
          n++;
        if (t === f.length || n === p.length)
          for (t = f.length - 1, n = p.length - 1; 1 <= t && 0 <= n && f[t] !== p[n]; )
            n--;
        for (; 1 <= t && 0 <= n; t--, n--)
          if (f[t] !== p[n]) {
            if (t !== 1 || n !== 1)
              do
                if (t--, n--, 0 > n || f[t] !== p[n]) {
                  var N = `
` + f[t].replace(" at new ", " at ");
                  return l.displayName && N.includes("<anonymous>") && (N = N.replace("<anonymous>", l.displayName)), N;
                }
              while (1 <= t && 0 <= n);
            break;
          }
      }
    } finally {
      mc = !1, Error.prepareStackTrace = e;
    }
    return (e = l ? l.displayName || l.name : "") ? He(e) : "";
  }
  function Ph(l, a) {
    switch (l.tag) {
      case 26:
      case 27:
      case 5:
        return He(l.type);
      case 16:
        return He("Lazy");
      case 13:
        return l.child !== a && a !== null ? He("Suspense Fallback") : He("Suspense");
      case 19:
        return He("SuspenseList");
      case 0:
      case 15:
        return hc(l.type, !1);
      case 11:
        return hc(l.type.render, !1);
      case 1:
        return hc(l.type, !0);
      case 31:
        return He("Activity");
      case 30:
        return He("ViewTransition");
      default:
        return "";
    }
  }
  function to(l) {
    try {
      var a = "", e = null;
      do
        a += Ph(l, e), e = l, l = l.return;
      while (l);
      return a;
    } catch (t) {
      return `
Error generating stack: ` + t.message + `
` + t.stack;
    }
  }
  var vc = Object.prototype.hasOwnProperty, gc = r.unstable_scheduleCallback, pc = r.unstable_cancelCallback, lv = r.unstable_shouldYield, av = r.unstable_requestPaint, Oa = r.unstable_now, ev = r.unstable_getCurrentPriorityLevel, no = r.unstable_ImmediatePriority, io = r.unstable_UserBlockingPriority, Mi = r.unstable_NormalPriority, tv = r.unstable_LowPriority, uo = r.unstable_IdlePriority, nv = r.log, iv = r.unstable_setDisableYieldValue, Un = null, Ca = null;
  function Be(l) {
    if (typeof nv == "function" && iv(l), Ca && typeof Ca.setStrictMode == "function")
      try {
        Ca.setStrictMode(Un, l);
      } catch {
      }
  }
  var Aa = Math.clz32 ? Math.clz32 : sv, uv = Math.log, cv = Math.LN2;
  function sv(l) {
    return l >>>= 0, l === 0 ? 32 : 31 - (uv(l) / cv | 0) | 0;
  }
  var Ui = 256, Ri = 262144, Hi = 4194304;
  function dt(l) {
    var a = l & 42;
    if (a !== 0) return a;
    switch (l & -l) {
      case 1:
        return 1;
      case 2:
        return 2;
      case 4:
        return 4;
      case 8:
        return 8;
      case 16:
        return 16;
      case 32:
        return 32;
      case 64:
        return 64;
      case 128:
        return 128;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
        return l & -l;
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return l & 3932160;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return l & 62914560;
      case 67108864:
        return 67108864;
      case 134217728:
        return 134217728;
      case 268435456:
        return 268435456;
      case 536870912:
        return 536870912;
      case 1073741824:
        return 0;
      default:
        return l;
    }
  }
  function Bi(l, a, e) {
    var t = l.pendingLanes;
    if (t === 0) return 0;
    var n = 0, i = l.suspendedLanes, c = l.pingedLanes;
    l = l.warmLanes;
    var s = t & 134217727;
    return s !== 0 ? (t = s & ~i, t !== 0 ? n = dt(t) : (c &= s, c !== 0 ? n = dt(c) : e || (e = s & ~l, e !== 0 && (n = dt(e))))) : (s = t & ~i, s !== 0 ? n = dt(s) : c !== 0 ? n = dt(c) : e || (e = t & ~l, e !== 0 && (n = dt(e)))), n === 0 ? 0 : a !== 0 && a !== n && (a & i) === 0 && (i = n & -n, e = a & -a, i >= e || i === 32 && (e & 4194048) !== 0) ? a : n;
  }
  function Rn(l, a) {
    return (l.pendingLanes & ~(l.suspendedLanes & ~l.pingedLanes) & a) === 0;
  }
  function co(l, a) {
    (a & 8) !== 0 && (a |= a & 32);
    var e = l.entangledLanes;
    if (e !== 0)
      for (l = l.entanglements, e &= a; 0 < e; ) {
        var t = 31 - Aa(e), n = 1 << t;
        a |= l[t], e &= ~n;
      }
    return a;
  }
  function rv(l, a) {
    switch (l) {
      case 1:
      case 2:
      case 4:
      case 8:
      case 64:
        return a + 250;
      case 16:
      case 32:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return a + 5e3;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return -1;
      case 67108864:
      case 134217728:
      case 268435456:
      case 536870912:
      case 1073741824:
        return -1;
      default:
        return -1;
    }
  }
  function so() {
    var l = Hi;
    return Hi <<= 1, (Hi & 62914560) === 0 && (Hi = 4194304), l;
  }
  function yc(l) {
    for (var a = [], e = 0; 31 > e; e++) a.push(l);
    return a;
  }
  function Hn(l, a) {
    l.pendingLanes |= a, a !== 268435456 && (l.suspendedLanes = 0, l.pingedLanes = 0, l.warmLanes = 0);
  }
  function ov(l, a, e, t, n, i) {
    var c = l.pendingLanes;
    l.pendingLanes = e, l.suspendedLanes = 0, l.pingedLanes = 0, l.warmLanes = 0, l.expiredLanes &= e, l.entangledLanes &= e, l.errorRecoveryDisabledLanes &= e, l.shellSuspendCounter = 0;
    var s = l.entanglements, f = l.expirationTimes, p = l.hiddenUpdates;
    for (e = c & ~e; 0 < e; ) {
      var N = 31 - Aa(e), z = 1 << N;
      s[N] = 0, f[N] = -1;
      var v = p[N];
      if (v !== null)
        for (p[N] = null, N = 0; N < v.length; N++) {
          var j = v[N];
          j !== null && (j.lane &= -536870913);
        }
      e &= ~z;
    }
    t !== 0 && ro(l, t, 0), i !== 0 && n === 0 && l.tag !== 0 && (l.suspendedLanes |= i & ~(c & ~a));
  }
  function ro(l, a, e) {
    l.pendingLanes |= a, l.suspendedLanes &= ~a;
    var t = 31 - Aa(a);
    l.entangledLanes |= a, l.entanglements[t] = l.entanglements[t] | 1073741824 | e & 261930;
  }
  function oo(l, a) {
    var e = l.entangledLanes |= a;
    for (l = l.entanglements; e; ) {
      var t = 31 - Aa(e), n = 1 << t;
      n & a | l[t] & a && (l[t] |= a), e &= ~n;
    }
  }
  function fo(l, a) {
    var e = a & -a;
    return e = (e & 42) !== 0 ? 1 : xc(e), (e & (l.suspendedLanes | a)) !== 0 ? 0 : e;
  }
  function xc(l) {
    switch (l) {
      case 2:
        l = 1;
        break;
      case 8:
        l = 4;
        break;
      case 32:
        l = 16;
        break;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        l = 128;
        break;
      case 268435456:
        l = 134217728;
        break;
      default:
        l = 0;
    }
    return l;
  }
  function bc(l) {
    return l &= -l, 2 < l ? 8 < l ? (l & 134217727) !== 0 ? 32 : 268435456 : 8 : 2;
  }
  function mo() {
    var l = ll.p;
    return l !== 0 ? l : (l = window.event, l === void 0 ? 32 : Sh(l.type));
  }
  function ho(l, a) {
    var e = ll.p;
    try {
      return ll.p = l, a();
    } finally {
      ll.p = e;
    }
  }
  var pe = Math.random().toString(36).slice(2), sa = "__reactFiber$" + pe, Sa = "__reactProps$" + pe, Gt = "__reactContainer$" + pe, vo = "__reactEvents$" + pe, fv = "__reactListeners$" + pe, dv = "__reactHandles$" + pe, go = "__reactResources$" + pe, Bn = "__reactMarker$" + pe, Yi = "__reactLoad$" + pe;
  function qi(l) {
    delete l[sa], delete l[Sa], delete l[fv], delete l[dv];
  }
  function mt(l) {
    var a;
    if (a = l[sa]) return a;
    for (var e = l.parentNode; e; ) {
      if (a = e[Gt] || e[sa]) {
        if (e = a.alternate, a.child !== null || e !== null && e.child !== null)
          for (l = ah(l); l !== null; ) {
            if (e = l[sa]) return e;
            l = ah(l);
          }
        return a;
      }
      l = e, e = l.parentNode;
    }
    return null;
  }
  function Qt(l) {
    if (l = l[sa] || l[Gt]) {
      var a = l.tag;
      if (a === 5 || a === 6 || a === 13 || a === 31 || a === 26 || a === 27 || a === 3)
        return l;
    }
    return null;
  }
  function Yn(l) {
    var a = l.tag;
    if (a === 5 || a === 26 || a === 27 || a === 6) return l.stateNode;
    throw Error(o(33));
  }
  function Xt(l) {
    var a = l[go];
    return a || (a = l[go] = { hoistableStyles: /* @__PURE__ */ new Map(), hoistableScripts: /* @__PURE__ */ new Map() }), a;
  }
  function aa(l) {
    l[Bn] = !0;
  }
  function po(l) {
    l[Yi] = void 0;
  }
  var yo = /* @__PURE__ */ new Set(), xo = {};
  function ht(l, a) {
    Lt(l, a), Lt(l + "Capture", a);
  }
  function Lt(l, a) {
    for (xo[l] = a, l = 0; l < a.length; l++)
      yo.add(a[l]);
  }
  var mv = RegExp(
    "^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"
  ), bo = {}, So = {};
  function hv(l) {
    return vc.call(So, l) ? !0 : vc.call(bo, l) ? !1 : mv.test(l) ? So[l] = !0 : (bo[l] = !0, !1);
  }
  var zl = !1;
  function jo() {
    var l = zl;
    return zl = !1, l;
  }
  function Gi(l, a, e) {
    if (hv(a))
      if (e === null) l.removeAttribute(a);
      else {
        switch (typeof e) {
          case "undefined":
          case "function":
          case "symbol":
            l.removeAttribute(a);
            return;
          case "boolean":
            var t = a.toLowerCase().slice(0, 5);
            if (t !== "data-" && t !== "aria-") {
              l.removeAttribute(a);
              return;
            }
        }
        l.setAttribute(a, e);
      }
  }
  function Qi(l, a, e) {
    if (e === null) l.removeAttribute(a);
    else {
      switch (typeof e) {
        case "undefined":
        case "function":
        case "symbol":
        case "boolean":
          l.removeAttribute(a);
          return;
      }
      l.setAttribute(a, e);
    }
  }
  function ye(l, a, e, t) {
    if (t === null) l.removeAttribute(e);
    else {
      switch (typeof t) {
        case "undefined":
        case "function":
        case "symbol":
        case "boolean":
          l.removeAttribute(e);
          return;
      }
      l.setAttributeNS(a, e, t);
    }
  }
  function wa(l) {
    switch (typeof l) {
      case "bigint":
      case "boolean":
      case "number":
      case "string":
      case "undefined":
        return l;
      case "object":
        return l;
      default:
        return "";
    }
  }
  function No(l) {
    var a = l.type;
    return (l = l.nodeName) && l.toLowerCase() === "input" && (a === "checkbox" || a === "radio");
  }
  function vv(l, a, e) {
    var t = Object.getOwnPropertyDescriptor(
      l.constructor.prototype,
      a
    );
    if (!l.hasOwnProperty(a) && typeof t < "u" && typeof t.get == "function" && typeof t.set == "function") {
      var n = t.get, i = t.set;
      return Object.defineProperty(l, a, {
        configurable: !0,
        get: function() {
          return n.call(this);
        },
        set: function(c) {
          e = "" + c, i.call(this, c);
        }
      }), Object.defineProperty(l, a, {
        enumerable: t.enumerable
      }), {
        getValue: function() {
          return e;
        },
        setValue: function(c) {
          e = "" + c;
        },
        stopTracking: function() {
          l._valueTracker = null, delete l[a];
        }
      };
    }
  }
  function Sc(l) {
    if (!l._valueTracker) {
      var a = No(l) ? "checked" : "value";
      l._valueTracker = vv(
        l,
        a,
        "" + l[a]
      );
    }
  }
  function _o(l) {
    if (!l) return !1;
    var a = l._valueTracker;
    if (!a) return !0;
    var e = a.getValue(), t = "";
    return l && (t = No(l) ? l.checked ? "true" : "false" : l.value), l = t, l !== e ? (a.setValue(l), !0) : !1;
  }
  var gv = /[\n"\\]/g;
  function qa(l) {
    return l.replace(
      gv,
      function(a) {
        return "\\" + a.charCodeAt(0).toString(16) + " ";
      }
    );
  }
  function jc(l, a, e, t, n, i, c, s) {
    l.name = "", c != null && typeof c != "function" && typeof c != "symbol" && typeof c != "boolean" ? l.type = c : l.removeAttribute("type"), a != null ? c === "number" ? (a === 0 && l.value === "" || l.value != a) && (l.value = "" + wa(a)) : l.value !== "" + wa(a) && (l.value = "" + wa(a)) : c !== "submit" && c !== "reset" || l.removeAttribute("value"), a != null ? c === "number" && l.value == a ? Nc(l, wa(l.value)) : Nc(l, wa(a)) : e != null ? Nc(l, wa(e)) : t != null && l.removeAttribute("value"), n == null && i != null && (l.defaultChecked = !!i), n != null && (l.checked = n && typeof n != "function" && typeof n != "symbol"), s != null && typeof s != "function" && typeof s != "symbol" && typeof s != "boolean" ? l.name = "" + wa(s) : l.removeAttribute("name");
  }
  function To(l, a, e, t, n, i, c, s) {
    if (i != null && typeof i != "function" && typeof i != "symbol" && typeof i != "boolean" && (l.type = i), a != null || e != null) {
      if (!(i !== "submit" && i !== "reset" || a != null)) {
        Sc(l);
        return;
      }
      e = e != null ? "" + wa(e) : "", a = a != null ? "" + wa(a) : e, s || a === l.value || (l.value = a), l.defaultValue = a;
    }
    t = t ?? n, t = typeof t != "function" && typeof t != "symbol" && !!t, l.checked = s ? l.checked : !!t, l.defaultChecked = !!t, c != null && typeof c != "function" && typeof c != "symbol" && typeof c != "boolean" && (l.name = c), Sc(l);
  }
  function Nc(l, a) {
    l.defaultValue !== "" + a && (l.defaultValue = "" + a);
  }
  function Zt(l, a, e, t) {
    if (l = l.options, a) {
      a = {};
      for (var n = 0; n < e.length; n++)
        a["$" + e[n]] = !0;
      for (e = 0; e < l.length; e++)
        n = a.hasOwnProperty("$" + l[e].value), l[e].selected !== n && (l[e].selected = n), n && t && (l[e].defaultSelected = !0);
    } else {
      for (e = "" + wa(e), a = null, n = 0; n < l.length; n++) {
        if (l[n].value === e) {
          l[n].selected = !0, t && (l[n].defaultSelected = !0);
          return;
        }
        a !== null || l[n].disabled || (a = l[n]);
      }
      a !== null && (a.selected = !0);
    }
  }
  function Eo(l, a, e) {
    if (a != null && (a = "" + wa(a), a !== l.value && (l.value = a), e == null)) {
      l.defaultValue !== a && (l.defaultValue = a);
      return;
    }
    l.defaultValue = e != null ? "" + wa(e) : "";
  }
  function zo(l, a, e, t) {
    if (a == null) {
      if (t != null) {
        if (e != null) throw Error(o(92));
        if (Tl(t)) {
          if (1 < t.length) throw Error(o(93));
          t = t[0];
        }
        e = t;
      }
      e == null && (e = ""), a = e;
    }
    e = wa(a), l.defaultValue = e, t = l.textContent, t === e && t !== "" && t !== null && (l.value = t), Sc(l);
  }
  function Vt(l, a) {
    if (a) {
      var e = l.firstChild;
      if (e && e === l.lastChild && e.nodeType === 3) {
        e.nodeValue = a;
        return;
      }
    }
    l.textContent = a;
  }
  var pv = new Set(
    "animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(
      " "
    )
  );
  function Oo(l, a, e) {
    var t = a.indexOf("--") === 0;
    e == null || typeof e == "boolean" || e === "" ? t ? l.setProperty(a, "") : a === "float" ? l.cssFloat = "" : l[a] = "" : t ? l.setProperty(a, e) : typeof e != "number" || e === 0 || pv.has(a) ? a === "float" ? l.cssFloat = e : l[a] = ("" + e).trim() : l[a] = e + "px";
  }
  function Co(l, a, e) {
    if (a != null && typeof a != "object")
      throw Error(o(62));
    if (l = l.style, e != null) {
      for (var t in e)
        !e.hasOwnProperty(t) || a != null && a.hasOwnProperty(t) || (t.indexOf("--") === 0 ? l.setProperty(t, "") : t === "float" ? l.cssFloat = "" : l[t] = "", zl = !0);
      for (var n in a)
        t = a[n], a.hasOwnProperty(n) && e[n] !== t && (Oo(l, n, t), zl = !0);
    } else
      for (var i in a)
        a.hasOwnProperty(i) && Oo(l, i, a[i]);
  }
  function _c(l) {
    if (l.indexOf("-") === -1) return !1;
    switch (l) {
      case "annotation-xml":
      case "color-profile":
      case "font-face":
      case "font-face-src":
      case "font-face-uri":
      case "font-face-format":
      case "font-face-name":
      case "missing-glyph":
        return !1;
      default:
        return !0;
    }
  }
  var yv = /* @__PURE__ */ new Map([
    ["acceptCharset", "accept-charset"],
    ["htmlFor", "for"],
    ["httpEquiv", "http-equiv"],
    ["crossOrigin", "crossorigin"],
    ["accentHeight", "accent-height"],
    ["alignmentBaseline", "alignment-baseline"],
    ["arabicForm", "arabic-form"],
    ["baselineShift", "baseline-shift"],
    ["capHeight", "cap-height"],
    ["clipPath", "clip-path"],
    ["clipRule", "clip-rule"],
    ["colorInterpolation", "color-interpolation"],
    ["colorInterpolationFilters", "color-interpolation-filters"],
    ["colorProfile", "color-profile"],
    ["colorRendering", "color-rendering"],
    ["dominantBaseline", "dominant-baseline"],
    ["enableBackground", "enable-background"],
    ["fillOpacity", "fill-opacity"],
    ["fillRule", "fill-rule"],
    ["floodColor", "flood-color"],
    ["floodOpacity", "flood-opacity"],
    ["fontFamily", "font-family"],
    ["fontSize", "font-size"],
    ["fontSizeAdjust", "font-size-adjust"],
    ["fontStretch", "font-stretch"],
    ["fontStyle", "font-style"],
    ["fontVariant", "font-variant"],
    ["fontWeight", "font-weight"],
    ["glyphName", "glyph-name"],
    ["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
    ["glyphOrientationVertical", "glyph-orientation-vertical"],
    ["horizAdvX", "horiz-adv-x"],
    ["horizOriginX", "horiz-origin-x"],
    ["imageRendering", "image-rendering"],
    ["letterSpacing", "letter-spacing"],
    ["lightingColor", "lighting-color"],
    ["markerEnd", "marker-end"],
    ["markerMid", "marker-mid"],
    ["markerStart", "marker-start"],
    ["maskType", "mask-type"],
    ["overlinePosition", "overline-position"],
    ["overlineThickness", "overline-thickness"],
    ["paintOrder", "paint-order"],
    ["panose-1", "panose-1"],
    ["pointerEvents", "pointer-events"],
    ["renderingIntent", "rendering-intent"],
    ["shapeRendering", "shape-rendering"],
    ["stopColor", "stop-color"],
    ["stopOpacity", "stop-opacity"],
    ["strikethroughPosition", "strikethrough-position"],
    ["strikethroughThickness", "strikethrough-thickness"],
    ["strokeDasharray", "stroke-dasharray"],
    ["strokeDashoffset", "stroke-dashoffset"],
    ["strokeLinecap", "stroke-linecap"],
    ["strokeLinejoin", "stroke-linejoin"],
    ["strokeMiterlimit", "stroke-miterlimit"],
    ["strokeOpacity", "stroke-opacity"],
    ["strokeWidth", "stroke-width"],
    ["textAnchor", "text-anchor"],
    ["textDecoration", "text-decoration"],
    ["textRendering", "text-rendering"],
    ["transformOrigin", "transform-origin"],
    ["underlinePosition", "underline-position"],
    ["underlineThickness", "underline-thickness"],
    ["unicodeBidi", "unicode-bidi"],
    ["unicodeRange", "unicode-range"],
    ["unitsPerEm", "units-per-em"],
    ["vAlphabetic", "v-alphabetic"],
    ["vHanging", "v-hanging"],
    ["vIdeographic", "v-ideographic"],
    ["vMathematical", "v-mathematical"],
    ["vectorEffect", "vector-effect"],
    ["vertAdvY", "vert-adv-y"],
    ["vertOriginX", "vert-origin-x"],
    ["vertOriginY", "vert-origin-y"],
    ["wordSpacing", "word-spacing"],
    ["writingMode", "writing-mode"],
    ["xmlnsXlink", "xmlns:xlink"],
    ["xHeight", "x-height"]
  ]), xv = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
  function Xi(l) {
    return xv.test("" + l) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : l;
  }
  function ue() {
  }
  var Tc = null;
  function Ec(l) {
    return l = l.target || l.srcElement || window, l.correspondingUseElement && (l = l.correspondingUseElement), l.nodeType === 3 ? l.parentNode : l;
  }
  var Kt = null, Jt = null;
  function Ao(l) {
    var a = Qt(l);
    if (a && (l = a.stateNode)) {
      var e = l[Sa] || null;
      l: switch (l = a.stateNode, a.type) {
        case "input":
          if (jc(
            l,
            e.value,
            e.defaultValue,
            e.defaultValue,
            e.checked,
            e.defaultChecked,
            e.type,
            e.name
          ), a = e.name, e.type === "radio" && a != null) {
            for (e = l; e.parentNode; ) e = e.parentNode;
            for (e = e.querySelectorAll(
              'input[name="' + qa(
                "" + a
              ) + '"][type="radio"]'
            ), a = 0; a < e.length; a++) {
              var t = e[a];
              if (t !== l && t.form === l.form) {
                var n = t[Sa] || null;
                if (!n) throw Error(o(90));
                jc(
                  t,
                  n.value,
                  n.defaultValue,
                  n.defaultValue,
                  n.checked,
                  n.defaultChecked,
                  n.type,
                  n.name
                );
              }
            }
            for (a = 0; a < e.length; a++)
              t = e[a], t.form === l.form && _o(t);
          }
          break l;
        case "textarea":
          Eo(l, e.value, e.defaultValue);
          break l;
        case "select":
          a = e.value, a != null && Zt(l, !!e.multiple, a, !1);
      }
    }
  }
  var zc = !1;
  function wo(l, a, e) {
    if (zc) return l(a, e);
    zc = !0;
    try {
      var t = l(a);
      return t;
    } finally {
      if (zc = !1, (Kt !== null || Jt !== null) && (Xu(), Kt && (a = Kt, l = Jt, Jt = Kt = null, Ao(a), l)))
        for (a = 0; a < l.length; a++) Ao(l[a]);
    }
  }
  function qn(l, a) {
    var e = l.stateNode;
    if (e === null) return null;
    var t = e[Sa] || null;
    if (t === null) return null;
    e = t[a];
    l: switch (a) {
      case "onClick":
      case "onClickCapture":
      case "onDoubleClick":
      case "onDoubleClickCapture":
      case "onMouseDown":
      case "onMouseDownCapture":
      case "onMouseMove":
      case "onMouseMoveCapture":
      case "onMouseUp":
      case "onMouseUpCapture":
      case "onMouseEnter":
        (t = !t.disabled) || (l = l.type, t = !(l === "button" || l === "input" || l === "select" || l === "textarea")), l = !t;
        break l;
      default:
        l = !1;
    }
    if (l) return null;
    if (e && typeof e != "function")
      throw Error(
        o(231, a, typeof e)
      );
    return e;
  }
  var xe = !(typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u"), Oc = !1;
  if (xe)
    try {
      var Gn = {};
      Object.defineProperty(Gn, "passive", {
        get: function() {
          Oc = !0;
        }
      }), window.addEventListener("test", Gn, Gn), window.removeEventListener("test", Gn, Gn);
    } catch {
      Oc = !1;
    }
  var Ye = null, Cc = null, Li = null;
  function Do() {
    if (Li) return Li;
    var l, a = Cc, e = a.length, t, n = "value" in Ye ? Ye.value : Ye.textContent, i = n.length;
    for (l = 0; l < e && a[l] === n[l]; l++) ;
    var c = e - l;
    for (t = 1; t <= c && a[e - t] === n[i - t]; t++) ;
    return Li = n.slice(l, 1 < t ? 1 - t : void 0);
  }
  function Zi(l) {
    var a = l.keyCode;
    return "charCode" in l ? (l = l.charCode, l === 0 && a === 13 && (l = 13)) : l = a, l === 10 && (l = 13), 32 <= l || l === 13 ? l : 0;
  }
  function Vi() {
    return !0;
  }
  function Mo() {
    return !1;
  }
  function pa(l) {
    function a(e, t, n, i, c) {
      this._reactName = e, this._targetInst = n, this.type = t, this.nativeEvent = i, this.target = c, this.currentTarget = null;
      for (var s in l)
        l.hasOwnProperty(s) && (e = l[s], this[s] = e ? e(i) : i[s]);
      return this.isDefaultPrevented = (i.defaultPrevented != null ? i.defaultPrevented : i.returnValue === !1) ? Vi : Mo, this.isPropagationStopped = Mo, this;
    }
    return L(a.prototype, {
      preventDefault: function() {
        this.defaultPrevented = !0;
        var e = this.nativeEvent;
        e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = Vi);
      },
      stopPropagation: function() {
        var e = this.nativeEvent;
        e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = Vi);
      },
      persist: function() {
      },
      isPersistent: Vi
    }), a;
  }
  var qe = {
    eventPhase: 0,
    bubbles: 0,
    cancelable: 0,
    timeStamp: function(l) {
      return l.timeStamp || Date.now();
    },
    defaultPrevented: 0,
    isTrusted: 0
  }, Ki = pa(qe), Qn = L({}, qe, { view: 0, detail: 0 }), bv = pa(Qn), Ac, wc, Xn, Ji = L({}, Qn, {
    screenX: 0,
    screenY: 0,
    clientX: 0,
    clientY: 0,
    pageX: 0,
    pageY: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    getModifierState: Mc,
    button: 0,
    buttons: 0,
    relatedTarget: function(l) {
      return l.relatedTarget === void 0 ? l.fromElement === l.srcElement ? l.toElement : l.fromElement : l.relatedTarget;
    },
    movementX: function(l) {
      return "movementX" in l ? l.movementX : (l !== Xn && (Xn && l.type === "mousemove" ? (Ac = l.screenX - Xn.screenX, wc = l.screenY - Xn.screenY) : wc = Ac = 0, Xn = l), Ac);
    },
    movementY: function(l) {
      return "movementY" in l ? l.movementY : wc;
    }
  }), Uo = pa(Ji), Sv = L({}, Ji, { dataTransfer: 0 }), jv = pa(Sv), Nv = L({}, Qn, { relatedTarget: 0 }), Dc = pa(Nv), _v = L({}, qe, {
    animationName: 0,
    elapsedTime: 0,
    pseudoElement: 0
  }), Tv = pa(_v), Ev = L({}, qe, {
    clipboardData: function(l) {
      return "clipboardData" in l ? l.clipboardData : window.clipboardData;
    }
  }), zv = pa(Ev), Ov = L({}, qe, { data: 0 }), Ro = pa(Ov), Cv = {
    Esc: "Escape",
    Spacebar: " ",
    Left: "ArrowLeft",
    Up: "ArrowUp",
    Right: "ArrowRight",
    Down: "ArrowDown",
    Del: "Delete",
    Win: "OS",
    Menu: "ContextMenu",
    Apps: "ContextMenu",
    Scroll: "ScrollLock",
    MozPrintableKey: "Unidentified"
  }, Av = {
    8: "Backspace",
    9: "Tab",
    12: "Clear",
    13: "Enter",
    16: "Shift",
    17: "Control",
    18: "Alt",
    19: "Pause",
    20: "CapsLock",
    27: "Escape",
    32: " ",
    33: "PageUp",
    34: "PageDown",
    35: "End",
    36: "Home",
    37: "ArrowLeft",
    38: "ArrowUp",
    39: "ArrowRight",
    40: "ArrowDown",
    45: "Insert",
    46: "Delete",
    112: "F1",
    113: "F2",
    114: "F3",
    115: "F4",
    116: "F5",
    117: "F6",
    118: "F7",
    119: "F8",
    120: "F9",
    121: "F10",
    122: "F11",
    123: "F12",
    144: "NumLock",
    145: "ScrollLock",
    224: "Meta"
  }, wv = {
    Alt: "altKey",
    Control: "ctrlKey",
    Meta: "metaKey",
    Shift: "shiftKey"
  };
  function Dv(l) {
    var a = this.nativeEvent;
    return a.getModifierState ? a.getModifierState(l) : (l = wv[l]) ? !!a[l] : !1;
  }
  function Mc() {
    return Dv;
  }
  var Mv = L({}, Qn, {
    key: function(l) {
      if (l.key) {
        var a = Cv[l.key] || l.key;
        if (a !== "Unidentified") return a;
      }
      return l.type === "keypress" ? (l = Zi(l), l === 13 ? "Enter" : String.fromCharCode(l)) : l.type === "keydown" || l.type === "keyup" ? Av[l.keyCode] || "Unidentified" : "";
    },
    code: 0,
    location: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    repeat: 0,
    locale: 0,
    getModifierState: Mc,
    charCode: function(l) {
      return l.type === "keypress" ? Zi(l) : 0;
    },
    keyCode: function(l) {
      return l.type === "keydown" || l.type === "keyup" ? l.keyCode : 0;
    },
    which: function(l) {
      return l.type === "keypress" ? Zi(l) : l.type === "keydown" || l.type === "keyup" ? l.keyCode : 0;
    }
  }), Uv = pa(Mv), Rv = L({}, Ji, {
    pointerId: 0,
    width: 0,
    height: 0,
    pressure: 0,
    tangentialPressure: 0,
    tiltX: 0,
    tiltY: 0,
    twist: 0,
    pointerType: 0,
    isPrimary: 0
  }), Ho = pa(Rv), Hv = L({}, qe, { submitter: 0 }), Bv = pa(Hv), Yv = L({}, Qn, {
    touches: 0,
    targetTouches: 0,
    changedTouches: 0,
    altKey: 0,
    metaKey: 0,
    ctrlKey: 0,
    shiftKey: 0,
    getModifierState: Mc
  }), qv = pa(Yv), Gv = L({}, qe, {
    propertyName: 0,
    elapsedTime: 0,
    pseudoElement: 0
  }), Qv = pa(Gv), Xv = L({}, Ji, {
    deltaX: function(l) {
      return "deltaX" in l ? l.deltaX : "wheelDeltaX" in l ? -l.wheelDeltaX : 0;
    },
    deltaY: function(l) {
      return "deltaY" in l ? l.deltaY : "wheelDeltaY" in l ? -l.wheelDeltaY : "wheelDelta" in l ? -l.wheelDelta : 0;
    },
    deltaZ: 0,
    deltaMode: 0
  }), Lv = pa(Xv), Zv = L({}, qe, {
    newState: 0,
    oldState: 0,
    source: 0
  }), Vv = pa(Zv), Kv = [9, 13, 27, 32], Uc = xe && "CompositionEvent" in window, Ln = null;
  xe && "documentMode" in document && (Ln = document.documentMode);
  var Jv = xe && "TextEvent" in window && !Ln, Bo = xe && (!Uc || Ln && 8 < Ln && 11 >= Ln), Yo = " ", qo = !1;
  function Go(l, a) {
    switch (l) {
      case "keyup":
        return Kv.indexOf(a.keyCode) !== -1;
      case "keydown":
        return a.keyCode !== 229;
      case "keypress":
      case "mousedown":
      case "focusout":
        return !0;
      default:
        return !1;
    }
  }
  function Qo(l) {
    return l = l.detail, typeof l == "object" && "data" in l ? l.data : null;
  }
  var kt = !1;
  function kv(l, a) {
    switch (l) {
      case "compositionend":
        return Qo(a);
      case "keypress":
        return a.which !== 32 ? null : (qo = !0, Yo);
      case "textInput":
        return l = a.data, l === Yo && qo ? null : l;
      default:
        return null;
    }
  }
  function $v(l, a) {
    if (kt)
      return l === "compositionend" || !Uc && Go(l, a) ? (l = Do(), Li = Cc = Ye = null, kt = !1, l) : null;
    switch (l) {
      case "paste":
        return null;
      case "keypress":
        if (!(a.ctrlKey || a.altKey || a.metaKey) || a.ctrlKey && a.altKey) {
          if (a.char && 1 < a.char.length)
            return a.char;
          if (a.which) return String.fromCharCode(a.which);
        }
        return null;
      case "compositionend":
        return Bo && a.locale !== "ko" ? null : a.data;
      default:
        return null;
    }
  }
  var Wv = {
    color: !0,
    date: !0,
    datetime: !0,
    "datetime-local": !0,
    email: !0,
    month: !0,
    number: !0,
    password: !0,
    range: !0,
    search: !0,
    tel: !0,
    text: !0,
    time: !0,
    url: !0,
    week: !0
  };
  function Xo(l) {
    var a = l && l.nodeName && l.nodeName.toLowerCase();
    return a === "input" ? !!Wv[l.type] : a === "textarea";
  }
  function Lo(l, a, e, t) {
    Kt ? Jt ? Jt.push(t) : Jt = [t] : Kt = t, a = ku(a, "onChange"), 0 < a.length && (e = new Ki(
      "onChange",
      "change",
      null,
      e,
      t
    ), l.push({ event: e, listeners: a }));
  }
  var Zn = null, Vn = null;
  function Fv(l) {
    wm(l, 0);
  }
  function ki(l) {
    var a = Yn(l);
    if (_o(a)) return l;
  }
  function Zo(l, a) {
    if (l === "change") return a;
  }
  var Vo = !1;
  if (xe) {
    var Rc;
    if (xe) {
      var Hc = "oninput" in document;
      if (!Hc) {
        var Ko = document.createElement("div");
        Ko.setAttribute("oninput", "return;"), Hc = typeof Ko.oninput == "function";
      }
      Rc = Hc;
    } else Rc = !1;
    Vo = Rc && (!document.documentMode || 9 < document.documentMode);
  }
  function Jo() {
    Zn && (Zn.detachEvent("onpropertychange", ko), Vn = Zn = null);
  }
  function ko(l) {
    if (l.propertyName === "value" && ki(Vn)) {
      var a = [];
      Lo(
        a,
        Vn,
        l,
        Ec(l)
      ), wo(Fv, a);
    }
  }
  function Iv(l, a, e) {
    l === "focusin" ? (Jo(), Zn = a, Vn = e, Zn.attachEvent("onpropertychange", ko)) : l === "focusout" && Jo();
  }
  function Pv(l) {
    if (l === "selectionchange" || l === "keyup" || l === "keydown")
      return ki(Vn);
  }
  function lg(l, a) {
    if (l === "click") return ki(a);
  }
  function ag(l, a) {
    if (l === "input" || l === "change")
      return ki(a);
  }
  function eg(l, a) {
    return l === a && (l !== 0 || 1 / l === 1 / a) || l !== l && a !== a;
  }
  var Da = typeof Object.is == "function" ? Object.is : eg;
  function Kn(l, a) {
    if (Da(l, a)) return !0;
    if (typeof l != "object" || l === null || typeof a != "object" || a === null)
      return !1;
    var e = Object.keys(l), t = Object.keys(a);
    if (e.length !== t.length) return !1;
    for (t = 0; t < e.length; t++) {
      var n = e[t];
      if (!vc.call(a, n) || !Da(l[n], a[n]))
        return !1;
    }
    return !0;
  }
  function Bc(l) {
    if (l = l || (typeof document < "u" ? document : void 0), typeof l > "u") return null;
    try {
      return l.activeElement || l.body;
    } catch {
      return l.body;
    }
  }
  function $o(l) {
    for (; l && l.firstChild; ) l = l.firstChild;
    return l;
  }
  function Wo(l, a) {
    var e = $o(l);
    l = 0;
    for (var t; e; ) {
      if (e.nodeType === 3) {
        if (t = l + e.textContent.length, l <= a && t >= a)
          return { node: e, offset: a - l };
        l = t;
      }
      l: {
        for (; e; ) {
          if (e.nextSibling) {
            e = e.nextSibling;
            break l;
          }
          e = e.parentNode;
        }
        e = void 0;
      }
      e = $o(e);
    }
  }
  function Fo(l, a) {
    return l && a ? l === a ? !0 : l && l.nodeType === 3 ? !1 : a && a.nodeType === 3 ? Fo(l, a.parentNode) : "contains" in l ? l.contains(a) : l.compareDocumentPosition ? !!(l.compareDocumentPosition(a) & 16) : !1 : !1;
  }
  function Io(l) {
    l = l != null && l.ownerDocument != null && l.ownerDocument.defaultView != null ? l.ownerDocument.defaultView : window;
    for (var a = Bc(l.document); a instanceof l.HTMLIFrameElement; ) {
      try {
        var e = typeof a.contentWindow.location.href == "string";
      } catch {
        e = !1;
      }
      if (e) l = a.contentWindow;
      else break;
      a = Bc(l.document);
    }
    return a;
  }
  function Yc(l) {
    var a = l && l.nodeName && l.nodeName.toLowerCase();
    return a && (a === "input" && (l.type === "text" || l.type === "search" || l.type === "tel" || l.type === "url" || l.type === "password") || a === "textarea" || l.contentEditable === "true");
  }
  var tg = xe && "documentMode" in document && 11 >= document.documentMode, $t = null, qc = null, Jn = null, Gc = !1;
  function Po(l, a, e) {
    var t = e.window === e ? e.document : e.nodeType === 9 ? e : e.ownerDocument;
    Gc || $t == null || $t !== Bc(t) || (t = $t, "selectionStart" in t && Yc(t) ? t = { start: t.selectionStart, end: t.selectionEnd } : (t = (t.ownerDocument && t.ownerDocument.defaultView || window).getSelection(), t = {
      anchorNode: t.anchorNode,
      anchorOffset: t.anchorOffset,
      focusNode: t.focusNode,
      focusOffset: t.focusOffset
    }), Jn && Kn(Jn, t) || (Jn = t, t = ku(qc, "onSelect"), 0 < t.length && (a = new Ki(
      "onSelect",
      "select",
      null,
      a,
      e
    ), l.push({ event: a, listeners: t }), a.target = $t)));
  }
  function vt(l, a) {
    var e = {};
    return e[l.toLowerCase()] = a.toLowerCase(), e["Webkit" + l] = "webkit" + a, e["Moz" + l] = "moz" + a, e;
  }
  var Wt = {
    animationend: vt("Animation", "AnimationEnd"),
    animationiteration: vt("Animation", "AnimationIteration"),
    animationstart: vt("Animation", "AnimationStart"),
    transitionrun: vt("Transition", "TransitionRun"),
    transitionstart: vt("Transition", "TransitionStart"),
    transitioncancel: vt("Transition", "TransitionCancel"),
    transitionend: vt("Transition", "TransitionEnd")
  }, Qc = {}, lf = {};
  xe && (lf = document.createElement("div").style, "AnimationEvent" in window || (delete Wt.animationend.animation, delete Wt.animationiteration.animation, delete Wt.animationstart.animation), "TransitionEvent" in window || delete Wt.transitionend.transition);
  function gt(l) {
    if (Qc[l]) return Qc[l];
    if (!Wt[l]) return l;
    var a = Wt[l], e;
    for (e in a)
      if (a.hasOwnProperty(e) && e in lf)
        return Qc[l] = a[e];
    return l;
  }
  var af = gt("animationend"), ef = gt("animationiteration"), tf = gt("animationstart"), ng = gt("transitionrun"), ig = gt("transitionstart"), ug = gt("transitioncancel"), nf = gt("transitionend"), uf = /* @__PURE__ */ new Map(), Xc = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(
    " "
  );
  Xc.push("scrollEnd");
  function Fa(l, a) {
    uf.set(l, a), ht(a, [l]);
  }
  var cg = 0;
  function be(l, a) {
    if (l.name != null && l.name !== "auto") return l.name;
    if (a.autoName !== null) return a.autoName;
    l = ae.identifierPrefix;
    var e = cg++;
    return l = "_" + l + "t_" + e.toString(32) + "_", a.autoName = l;
  }
  function cf(l) {
    if (l == null || typeof l == "string")
      return l;
    var a = null, e = pn;
    if (e !== null)
      for (var t = 0; t < e.length; t++) {
        var n = l[e[t]];
        if (n != null) {
          if (n === "none") return "none";
          a = a == null ? n : a + (" " + n);
        }
      }
    return a ?? l.default;
  }
  function Se(l, a) {
    return l = cf(l), a = cf(a), a == null ? l === "auto" ? null : l : a === "auto" ? null : a;
  }
  var $i = typeof reportError == "function" ? reportError : function(l) {
    if (typeof window == "object" && typeof window.ErrorEvent == "function") {
      var a = new window.ErrorEvent("error", {
        bubbles: !0,
        cancelable: !0,
        message: typeof l == "object" && l !== null && typeof l.message == "string" ? String(l.message) : String(l),
        error: l
      });
      if (!window.dispatchEvent(a)) return;
    } else if (typeof process == "object" && typeof process.emit == "function") {
      process.emit("uncaughtException", l);
      return;
    }
    console.error(l);
  }, Ga = [], Ft = 0, Lc = 0;
  function Wi() {
    for (var l = Ft, a = Lc = Ft = 0; a < l; ) {
      var e = Ga[a];
      Ga[a++] = null;
      var t = Ga[a];
      Ga[a++] = null;
      var n = Ga[a];
      Ga[a++] = null;
      var i = Ga[a];
      if (Ga[a++] = null, t !== null && n !== null) {
        var c = t.pending;
        c === null ? n.next = n : (n.next = c.next, c.next = n), t.pending = n;
      }
      i !== 0 && sf(e, n, i);
    }
  }
  function Fi(l, a, e, t) {
    Ga[Ft++] = l, Ga[Ft++] = a, Ga[Ft++] = e, Ga[Ft++] = t, Lc |= t, l.lanes |= t, l = l.alternate, l !== null && (l.lanes |= t);
  }
  function Zc(l, a, e, t) {
    return Fi(l, a, e, t), Ii(l);
  }
  function pt(l, a) {
    return Fi(l, null, null, a), Ii(l);
  }
  function sf(l, a, e) {
    l.lanes |= e;
    var t = l.alternate;
    t !== null && (t.lanes |= e);
    for (var n = !1, i = l.return; i !== null; )
      i.childLanes |= e, t = i.alternate, t !== null && (t.childLanes |= e), i.tag === 22 && (l = i.stateNode, l === null || l._visibility & 1 || (n = !0)), l = i, i = i.return;
    return l.tag === 3 ? (i = l.stateNode, n && a !== null && (n = 31 - Aa(e), l = i.hiddenUpdates, t = l[n], t === null ? l[n] = [a] : t.push(a), a.lane = e | 536870912), i) : null;
  }
  function Ii(l) {
    if (50 < vi)
      throw vi = 0, Qu = null, Error(o(185));
    for (var a = l.return; a !== null; )
      l = a, a = l.return;
    return l.tag === 3 ? l.stateNode : null;
  }
  var It = {};
  function sg(l, a, e, t) {
    this.tag = l, this.key = e, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = a, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = t, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
  }
  function ja(l, a, e, t) {
    return new sg(l, a, e, t);
  }
  function Vc(l) {
    return l = l.prototype, !(!l || !l.isReactComponent);
  }
  function je(l, a) {
    var e = l.alternate;
    return e === null ? (e = ja(
      l.tag,
      a,
      l.key,
      l.mode
    ), e.elementType = l.elementType, e.type = l.type, e.stateNode = l.stateNode, e.alternate = l, l.alternate = e) : (e.pendingProps = a, e.type = l.type, e.flags = 0, e.subtreeFlags = 0, e.deletions = null), e.flags = l.flags & 1206910976, e.childLanes = l.childLanes, e.lanes = l.lanes, e.child = l.child, e.memoizedProps = l.memoizedProps, e.memoizedState = l.memoizedState, e.updateQueue = l.updateQueue, a = l.dependencies, e.dependencies = a === null ? null : { lanes: a.lanes, firstContext: a.firstContext }, e.sibling = l.sibling, e.index = l.index, e.ref = l.ref, e.refCleanup = l.refCleanup, e;
  }
  function rf(l, a) {
    l.flags &= 1206910978;
    var e = l.alternate;
    return e === null ? (l.childLanes = 0, l.lanes = a, l.child = null, l.subtreeFlags = 0, l.memoizedProps = null, l.memoizedState = null, l.updateQueue = null, l.dependencies = null, l.stateNode = null) : (l.childLanes = e.childLanes, l.lanes = e.lanes, l.child = e.child, l.subtreeFlags = 0, l.deletions = null, l.memoizedProps = e.memoizedProps, l.memoizedState = e.memoizedState, l.updateQueue = e.updateQueue, l.type = e.type, a = e.dependencies, l.dependencies = a === null ? null : {
      lanes: a.lanes,
      firstContext: a.firstContext
    }), l;
  }
  function Pi(l, a, e, t, n, i) {
    var c = 0;
    if (t = l, typeof t == "function") Vc(t) && (c = 1);
    else if (typeof t == "string")
      c = H0(
        l,
        e,
        ie.current
      ) ? 26 : l === "html" || l === "head" || l === "body" ? 27 : 5;
    else
      l: switch (t) {
        case ca:
          return l = ja(31, e, a, n), l.elementType = ca, l.lanes = i, l;
        case il:
          return yt(e.children, n, i, a);
        case Ol:
          c = 8, n |= 24;
          break;
        case B:
          return l = ja(12, e, a, n | 2), l.elementType = B, l.lanes = i, l;
        case P:
          return l = ja(13, e, a, n), l.elementType = P, l.lanes = i, l;
        case V:
          return l = ja(19, e, a, n), l.elementType = V, l.lanes = i, l;
        case Wa:
        case h:
          return l = n | 32, l = ja(30, e, a, l), l.elementType = h, l.lanes = i, l.stateNode = {
            autoName: null,
            paired: null,
            clones: null,
            ref: null
          }, l;
        default:
          if (typeof t == "object" && t !== null)
            switch (t.$$typeof) {
              case wl:
                c = 10;
                break l;
              case ua:
                c = 9;
                break l;
              case q:
                c = 11;
                break l;
              case Cl:
                c = 14;
                break l;
              case dl:
                c = 16, t = null;
                break l;
            }
          c = 29, e = Error(
            o(130, l === null ? "null" : typeof l, "")
          ), t = null;
      }
    return a = ja(c, e, a, n), a.elementType = l, a.type = t, a.lanes = i, a;
  }
  function yt(l, a, e, t) {
    return l = ja(7, l, t, a), l.lanes = e, l;
  }
  function Kc(l, a, e) {
    return l = ja(6, l, null, a), l.lanes = e, l;
  }
  function of(l) {
    var a = ja(18, null, null, 0);
    return a.stateNode = l, a;
  }
  function Jc(l, a, e) {
    return a = ja(
      4,
      l.children !== null ? l.children : [],
      l.key,
      a
    ), a.lanes = e, a.stateNode = {
      containerInfo: l.containerInfo,
      pendingChildren: null,
      implementation: l.implementation
    }, a;
  }
  var ff = /* @__PURE__ */ new WeakMap();
  function Qa(l, a) {
    if (typeof l == "object" && l !== null) {
      var e = ff.get(l);
      return e !== void 0 ? e : (a = {
        value: l,
        source: a,
        stack: to(a)
      }, ff.set(l, a), a);
    }
    return {
      value: l,
      source: a,
      stack: to(a)
    };
  }
  var Pt = [], ln = 0, lu = null, kn = 0, Xa = [], La = 0, Ge = null, ce = 1, se = "";
  function Ne(l, a) {
    Pt[ln++] = kn, Pt[ln++] = lu, lu = l, kn = a;
  }
  function df(l, a, e) {
    Xa[La++] = ce, Xa[La++] = se, Xa[La++] = Ge, Ge = l;
    var t = ce;
    l = se;
    var n = 32 - Aa(t) - 1;
    t &= ~(1 << n), e += 1;
    var i = 32 - Aa(a) + n;
    if (30 < i) {
      var c = n - n % 5;
      i = (t & (1 << c) - 1).toString(32), t >>= c, n -= c, ce = 1 << 32 - Aa(a) + n | e << n | t, se = i + l;
    } else
      ce = 1 << i | e << n | t, se = l;
  }
  function au(l) {
    l.return !== null && (Ne(l, 1), df(l, 1, 0));
  }
  function kc(l) {
    for (; l === lu; )
      lu = Pt[--ln], Pt[ln] = null, kn = Pt[--ln], Pt[ln] = null;
    for (; l === Ge; )
      Ge = Xa[--La], Xa[La] = null, se = Xa[--La], Xa[La] = null, ce = Xa[--La], Xa[La] = null;
  }
  function mf(l, a) {
    Xa[La++] = ce, Xa[La++] = se, Xa[La++] = Ge, ce = a.id, se = a.overflow, Ge = l;
  }
  var ea = null, ql = null, fl = !1, Qe = null, Za = !1, $c = Error(o(519));
  function Xe(l) {
    var a = Error(
      o(
        418,
        1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML",
        ""
      )
    );
    throw $n(Qa(a, l)), $c;
  }
  function hf(l) {
    var a = l.stateNode, e = l.type, t = l.memoizedProps;
    switch (a[sa] = l, a[Sa] = t, e) {
      case "dialog":
        vl("cancel", a), vl("close", a);
        break;
      case "iframe":
      case "object":
      case "embed":
        vl("load", a);
        break;
      case "video":
      case "audio":
        for (e = 0; e < pi.length; e++)
          vl(pi[e], a);
        break;
      case "source":
        vl("error", a);
        break;
      case "img":
      case "image":
      case "link":
        vl("error", a), vl("load", a);
        break;
      case "details":
        vl("toggle", a);
        break;
      case "input":
        vl("invalid", a), To(
          a,
          t.value,
          t.defaultValue,
          t.checked,
          t.defaultChecked,
          t.type,
          t.name,
          !0
        );
        break;
      case "select":
        vl("invalid", a);
        break;
      case "textarea":
        vl("invalid", a), zo(a, t.value, t.defaultValue, t.children);
    }
    e = t.children, typeof e != "string" && typeof e != "number" && typeof e != "bigint" || a.textContent === "" + e || t.suppressHydrationWarning === !0 || Rm(a.textContent, e) ? (t.popover != null && (vl("beforetoggle", a), vl("toggle", a)), t.onScroll != null && vl("scroll", a), t.onScrollEnd != null && vl("scrollend", a), t.onClick != null && (a.onclick = ue), a = !0) : a = !1, a || Xe(l, !0);
  }
  function eu(l) {
    for (ea = l.return; ea; )
      switch (ea.tag) {
        case 5:
        case 31:
        case 13:
          Za = !1;
          return;
        case 27:
        case 3:
          Za = !0;
          return;
        default:
          ea = ea.return;
      }
  }
  function an(l) {
    if (l !== ea) return !1;
    if (!fl) return eu(l), fl = !0, !1;
    var a = l.tag, e;
    if ((e = a !== 3 && a !== 27) && ((e = a === 5) && (e = l.type, e = !(e !== "form" && e !== "button") || Tr(l.type, l.memoizedProps)), e = !e), e && ql && Xe(l), eu(l), a === 13) {
      if (l = l.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(o(317));
      ql = lh(l);
    } else if (a === 31) {
      if (l = l.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(o(317));
      ql = lh(l);
    } else
      a === 27 ? (a = ql, nt(l.type) ? (l = Ur, Ur = null, ql = l) : ql = a) : ql = ea ? Ka(l.stateNode.nextSibling) : null;
    return !0;
  }
  function xt() {
    ql = ea = null, fl = !1;
  }
  function Wc() {
    var l = Qe;
    return l !== null && (Ta === null ? Ta = l : Ta.push.apply(
      Ta,
      l
    ), Qe = null), l;
  }
  function $n(l) {
    Qe === null ? Qe = [l] : Qe.push(l);
  }
  var Fc = Xl(null), bt = null, _e = null;
  function Le(l, a, e) {
    Yl(Fc, a._currentValue), a._currentValue = e;
  }
  function Te(l) {
    l._currentValue = Fc.current, Vl(Fc);
  }
  function tu(l, a, e) {
    for (; l !== null; ) {
      var t = l.alternate;
      if ((l.childLanes & a) !== a ? (l.childLanes |= a, t !== null && (t.childLanes |= a)) : t !== null && (t.childLanes & a) !== a && (t.childLanes |= a), l === e) break;
      l = l.return;
    }
  }
  function Ic(l, a, e, t) {
    var n = l.child;
    for (n !== null && (n.return = l); n !== null; ) {
      var i = n.dependencies;
      if (i !== null) {
        var c = n.child;
        i = i.firstContext;
        l: for (; i !== null; ) {
          var s = i;
          i = n;
          for (var f = 0; f < a.length; f++)
            if (s.context === a[f]) {
              i.lanes |= e, s = i.alternate, s !== null && (s.lanes |= e), tu(
                i.return,
                e,
                l
              ), t || (c = null);
              break l;
            }
          i = s.next;
        }
      } else if (n.tag === 18) {
        if (c = n.return, c === null) throw Error(o(341));
        c.lanes |= e, i = c.alternate, i !== null && (i.lanes |= e), tu(c, e, l), c = null;
      } else
        n.tag === 13 && n.memoizedState !== null && n.memoizedState.dehydrated === null ? (n.lanes |= e, c = n.alternate, c !== null && (c.lanes |= e), tu(
          n.return,
          e,
          l
        ), c = n.child, c = c !== null ? c.sibling : null) : c = n.child;
      if (c !== null) c.return = n;
      else
        for (c = n; c !== null; ) {
          if (c === l) {
            c = null;
            break;
          }
          if (n = c.sibling, n !== null) {
            n.return = c.return, c = n;
            break;
          }
          c = c.return;
        }
      n = c;
    }
  }
  function St(l, a, e, t) {
    l = null;
    for (var n = a, i = !1; n !== null; ) {
      if (!i) {
        if ((n.flags & 524288) !== 0) i = !0;
        else if ((n.flags & 262144) !== 0) break;
      }
      if (n.tag === 10) {
        var c = n.alternate;
        if (c === null) throw Error(o(387));
        if (c = c.memoizedProps, c !== null) {
          var s = n.type;
          Da(n.pendingProps.value, c.value) || (l !== null ? l.push(s) : l = [s]);
        }
      } else if (n === Ai.current) {
        if (c = n.alternate, c === null) throw Error(o(387));
        c.memoizedState.memoizedState !== n.memoizedState.memoizedState && (l !== null ? l.push(zn) : l = [zn]);
      }
      n = n.return;
    }
    return l !== null && Ic(
      a,
      l,
      e,
      t
    ), a.flags |= 262144, l !== null;
  }
  function nu(l) {
    for (l = l.firstContext; l !== null; ) {
      if (!Da(
        l.context._currentValue,
        l.memoizedValue
      ))
        return !0;
      l = l.next;
    }
    return !1;
  }
  function jt(l) {
    bt = l, _e = null, l = l.dependencies, l !== null && (l.firstContext = null);
  }
  function ra(l) {
    return vf(bt, l);
  }
  function iu(l, a) {
    return bt === null && jt(l), vf(l, a);
  }
  function vf(l, a) {
    var e = a._currentValue;
    if (a = { context: a, memoizedValue: e, next: null }, _e === null) {
      if (l === null) throw Error(o(308));
      _e = a, l.dependencies = { lanes: 0, firstContext: a }, l.flags |= 524288;
    } else _e = _e.next = a;
    return e;
  }
  var rg = typeof AbortController < "u" ? AbortController : function() {
    var l = [], a = this.signal = {
      aborted: !1,
      addEventListener: function(e, t) {
        l.push(t);
      }
    };
    this.abort = function() {
      a.aborted = !0, l.forEach(function(e) {
        return e();
      });
    };
  }, og = r.unstable_scheduleCallback, fg = r.unstable_NormalPriority, $l = {
    $$typeof: wl,
    Consumer: null,
    Provider: null,
    _currentValue: null,
    _currentValue2: null,
    _threadCount: 0
  };
  function Pc() {
    return {
      controller: new rg(),
      data: /* @__PURE__ */ new Map(),
      refCount: 0
    };
  }
  function Wn(l) {
    l.refCount--, l.refCount === 0 && og(fg, function() {
      l.controller.abort();
    });
  }
  function gf(l, a) {
    if ((l.pendingLanes & 4194048) !== 0) {
      var e = l.transitionTypes;
      for (e === null && (e = l.transitionTypes = []), l = 0; l < a.length; l++) {
        var t = a[l];
        e.indexOf(t) === -1 && e.push(t);
      }
    }
  }
  var Fn = null;
  function dg(l) {
    var a = l.transitionTypes;
    return l.transitionTypes = null, a;
  }
  var In = null, ls = 0, Nt = 0, en = null;
  function mg(l, a) {
    if (In === null) {
      var e = In = [];
      ls = 0, Nt = gr(), en = {
        status: "pending",
        value: void 0,
        then: function(t) {
          e.push(t);
        }
      };
    }
    return ls++, a.then(pf, pf), a;
  }
  function pf() {
    if (--ls === 0 && (Fn = null, In !== null)) {
      en !== null && (en.status = "fulfilled");
      var l = In;
      In = null, Nt = 0, en = null;
      for (var a = 0; a < l.length; a++) (0, l[a])();
    }
  }
  function hg(l, a) {
    var e = [], t = {
      status: "pending",
      value: null,
      reason: null,
      then: function(n) {
        e.push(n);
      }
    };
    return l.then(
      function() {
        t.status = "fulfilled", t.value = a;
        for (var n = 0; n < e.length; n++) (0, e[n])(a);
      },
      function(n) {
        for (t.status = "rejected", t.reason = n, n = 0; n < e.length; n++)
          (0, e[n])(void 0);
      }
    ), t;
  }
  var yf = k.S;
  k.S = function(l, a) {
    if (om = Oa(), typeof a == "object" && a !== null && typeof a.then == "function" && mg(l, a), Fn !== null)
      for (var e = Sn; e !== null; )
        gf(e, Fn), e = e.next;
    if (e = l.types, e !== null) {
      for (var t = Sn; t !== null; )
        gf(t, e), t = t.next;
      if (Nt !== 0) {
        t = Fn, t === null && (t = Fn = []);
        for (var n = 0; n < e.length; n++) {
          var i = e[n];
          t.indexOf(i) === -1 && t.push(i);
        }
      }
    }
    yf !== null && yf(l, a);
  };
  var _t = Xl(null);
  function as() {
    var l = _t.current;
    return l !== null ? l : Bl.pooledCache;
  }
  function uu(l, a) {
    a === null ? Yl(_t, _t.current) : Yl(_t, a.pool);
  }
  function xf() {
    var l = as();
    return l === null ? null : { parent: $l._currentValue, pool: l };
  }
  var tn = Error(o(460)), es = Error(o(474)), cu = Error(o(542)), su = { then: function() {
  } };
  function bf(l) {
    return l = l.status, l === "fulfilled" || l === "rejected";
  }
  function Sf(l, a, e) {
    switch (e = l[e], e === void 0 ? l.push(a) : e !== a && (a.then(ue, ue), a = e), a.status) {
      case "fulfilled":
        return a.value;
      case "rejected":
        throw l = a.reason, Nf(l), l === void 0 && !("reason" in a) ? Error(o(600)) : l;
      default:
        if (typeof a.status == "string") a.then(ue, ue);
        else {
          if (l = Bl, l !== null && 100 < l.shellSuspendCounter)
            throw Error(o(482));
          l = a, l.status = "pending", l.then(
            function(t) {
              if (a.status === "pending") {
                var n = a;
                n.status = "fulfilled", n.value = t;
              }
            },
            function(t) {
              if (a.status === "pending") {
                var n = a;
                n.status = "rejected", n.reason = t;
              }
            }
          );
        }
        switch (a.status) {
          case "fulfilled":
            return a.value;
          case "rejected":
            throw l = a.reason, Nf(l), l;
        }
        throw Et = a, tn;
    }
  }
  function Tt(l) {
    try {
      var a = l._init;
      return a(l._payload);
    } catch (e) {
      throw e !== null && typeof e == "object" && typeof e.then == "function" ? (Et = e, tn) : e;
    }
  }
  var Et = null;
  function jf() {
    if (Et === null) throw Error(o(459));
    var l = Et;
    return Et = null, l;
  }
  function Nf(l) {
    if (l === tn || l === cu)
      throw Error(o(483));
  }
  var nn = null, Pn = 0;
  function ru(l) {
    var a = Pn;
    return Pn += 1, nn === null && (nn = []), Sf(nn, l, a);
  }
  function Ze(l, a) {
    a = a.props.ref, l.ref = a !== void 0 ? a : null;
  }
  function ou(l, a) {
    throw a.$$typeof === el ? Error(o(525)) : (l = Object.prototype.toString.call(a), Error(
      o(
        31,
        l === "[object Object]" ? "object with keys {" + Object.keys(a).join(", ") + "}" : l
      )
    ));
  }
  function _f(l) {
    function a(g, m) {
      if (l) {
        var S = g.deletions;
        S === null ? (g.deletions = [m], g.flags |= 16) : S.push(m);
      }
    }
    function e(g, m) {
      if (!l) return null;
      for (; m !== null; )
        a(g, m), m = m.sibling;
      return null;
    }
    function t(g) {
      for (var m = /* @__PURE__ */ new Map(); g !== null; )
        g.key === null ? m.set(g.index, g) : m.set(g.key, g), g = g.sibling;
      return m;
    }
    function n(g, m) {
      return g = je(g, m), g.index = 0, g.sibling = null, g;
    }
    function i(g, m, S) {
      return g.index = S, l ? (S = g.alternate, S !== null ? (S = S.index, S < m ? (g.flags |= 2, m) : S) : (g.flags |= 134217730, m)) : (g.flags |= 1048576, m);
    }
    function c(g) {
      return l && g.alternate === null && (g.flags |= 134217730), g;
    }
    function s(g, m, S, E) {
      return m === null || m.tag !== 6 ? (m = Kc(S, g.mode, E), m.return = g, m) : (m = n(m, S), m.return = g, m);
    }
    function f(g, m, S, E) {
      var K = S.type;
      return K === il ? (g = N(
        g,
        m,
        S.props.children,
        E,
        S.key
      ), Ze(g, S), g) : m !== null && (m.elementType === K || typeof K == "object" && K !== null && K.$$typeof === dl && Tt(K) === m.type) ? (m = n(m, S.props), Ze(m, S), m.return = g, m) : (m = Pi(
        S.type,
        S.key,
        S.props,
        null,
        g.mode,
        E
      ), Ze(m, S), m.return = g, m);
    }
    function p(g, m, S, E) {
      return m === null || m.tag !== 4 || m.stateNode.containerInfo !== S.containerInfo || m.stateNode.implementation !== S.implementation ? (m = Jc(S, g.mode, E), m.return = g, m) : (m = n(m, S.children || []), m.return = g, m);
    }
    function N(g, m, S, E, K) {
      return m === null || m.tag !== 7 ? (m = yt(
        S,
        g.mode,
        E,
        K
      ), m.return = g, m) : (m = n(m, S), m.return = g, m);
    }
    function z(g, m, S) {
      if (typeof m == "string" && m !== "" || typeof m == "number" || typeof m == "bigint")
        return m = Kc(
          "" + m,
          g.mode,
          S
        ), m.return = g, m;
      if (typeof m == "object" && m !== null) {
        switch (m.$$typeof) {
          case U:
            return S = Pi(
              m.type,
              m.key,
              m.props,
              null,
              g.mode,
              S
            ), Ze(S, m), S.return = g, S;
          case y:
            return m = Jc(
              m,
              g.mode,
              S
            ), m.return = g, m;
          case dl:
            return m = Tt(m), z(g, m, S);
        }
        if (Tl(m) || F(m))
          return m = yt(
            m,
            g.mode,
            S,
            null
          ), m.return = g, m;
        if (typeof m.then == "function")
          return z(g, ru(m), S);
        if (m.$$typeof === wl)
          return z(
            g,
            iu(g, m),
            S
          );
        ou(g, m);
      }
      return null;
    }
    function v(g, m, S, E) {
      var K = m !== null ? m.key : null;
      if (typeof S == "string" && S !== "" || typeof S == "number" || typeof S == "bigint")
        return K !== null ? null : s(g, m, "" + S, E);
      if (typeof S == "object" && S !== null) {
        switch (S.$$typeof) {
          case U:
            return S.key === K ? f(g, m, S, E) : null;
          case y:
            return S.key === K ? p(g, m, S, E) : null;
          case dl:
            return S = Tt(S), v(g, m, S, E);
        }
        if (Tl(S) || F(S))
          return K !== null ? null : N(g, m, S, E, null);
        if (typeof S.then == "function")
          return v(
            g,
            m,
            ru(S),
            E
          );
        if (S.$$typeof === wl)
          return v(
            g,
            m,
            iu(g, S),
            E
          );
        ou(g, S);
      }
      return null;
    }
    function j(g, m, S, E, K) {
      if (typeof E == "string" && E !== "" || typeof E == "number" || typeof E == "bigint")
        return g = g.get(S) || null, s(m, g, "" + E, K);
      if (typeof E == "object" && E !== null) {
        switch (E.$$typeof) {
          case U:
            return g = g.get(
              E.key === null ? S : E.key
            ) || null, f(m, g, E, K);
          case y:
            return g = g.get(
              E.key === null ? S : E.key
            ) || null, p(m, g, E, K);
          case dl:
            return E = Tt(E), j(
              g,
              m,
              S,
              E,
              K
            );
        }
        if (Tl(E) || F(E))
          return g = g.get(S) || null, N(m, g, E, K, null);
        if (typeof E.then == "function")
          return j(
            g,
            m,
            S,
            ru(E),
            K
          );
        if (E.$$typeof === wl)
          return j(
            g,
            m,
            S,
            iu(m, E),
            K
          );
        ou(m, E);
      }
      return null;
    }
    function G(g, m, S, E) {
      for (var K = null, yl = null, I = m, al = m = 0, Il = null; I !== null && al < S.length; al++) {
        I.index > al ? (Il = I, I = null) : Il = I.sibling;
        var jl = v(
          g,
          I,
          S[al],
          E
        );
        if (jl === null) {
          I === null && (I = Il);
          break;
        }
        l && I && jl.alternate === null && a(g, I), m = i(jl, m, al), yl === null ? K = jl : yl.sibling = jl, yl = jl, I = Il;
      }
      if (al === S.length)
        return e(g, I), fl && Ne(g, al), K;
      if (I === null) {
        for (; al < S.length; al++)
          I = z(g, S[al], E), I !== null && (m = i(
            I,
            m,
            al
          ), yl === null ? K = I : yl.sibling = I, yl = I);
        return fl && Ne(g, al), K;
      }
      for (I = t(I); al < S.length; al++)
        Il = j(
          I,
          g,
          al,
          S[al],
          E
        ), Il !== null && (l && (jl = Il.alternate, jl !== null && I.delete(jl.key === null ? al : jl.key)), m = i(
          Il,
          m,
          al
        ), yl === null ? K = Il : yl.sibling = Il, yl = Il);
      return l && I.forEach(function(rt) {
        return a(g, rt);
      }), fl && Ne(g, al), K;
    }
    function J(g, m, S, E) {
      if (S == null) throw Error(o(151));
      for (var K = null, yl = null, I = m, al = m = 0, Il = null, jl = S.next(); I !== null && !jl.done; al++, jl = S.next()) {
        I.index > al ? (Il = I, I = null) : Il = I.sibling;
        var rt = v(g, I, jl.value, E);
        if (rt === null) {
          I === null && (I = Il);
          break;
        }
        l && I && rt.alternate === null && a(g, I), m = i(rt, m, al), yl === null ? K = rt : yl.sibling = rt, yl = rt, I = Il;
      }
      if (jl.done)
        return e(g, I), fl && Ne(g, al), K;
      if (I === null) {
        for (; !jl.done; al++, jl = S.next())
          jl = z(g, jl.value, E), jl !== null && (m = i(jl, m, al), yl === null ? K = jl : yl.sibling = jl, yl = jl);
        return fl && Ne(g, al), K;
      }
      for (I = t(I); !jl.done; al++, jl = S.next())
        jl = j(I, g, al, jl.value, E), jl !== null && (l && (Il = jl.alternate, Il !== null && I.delete(
          Il.key === null ? al : Il.key
        )), m = i(jl, m, al), yl === null ? K = jl : yl.sibling = jl, yl = jl);
      return l && I.forEach(function(k0) {
        return a(g, k0);
      }), fl && Ne(g, al), K;
    }
    function sl(g, m, S, E) {
      if (typeof S == "object" && S !== null && S.type === il && S.key === null && S.props.ref === void 0 && (S = S.props.children), typeof S == "object" && S !== null) {
        switch (S.$$typeof) {
          case U:
            l: {
              for (var K = S.key; m !== null; ) {
                if (m.key === K) {
                  if (K = S.type, K === il) {
                    if (m.tag === 7) {
                      e(
                        g,
                        m.sibling
                      ), E = n(
                        m,
                        S.props.children
                      ), Ze(E, S), E.return = g, g = E;
                      break l;
                    }
                  } else if (m.elementType === K || typeof K == "object" && K !== null && K.$$typeof === dl && Tt(K) === m.type) {
                    e(
                      g,
                      m.sibling
                    ), E = n(m, S.props), Ze(E, S), E.return = g, g = E;
                    break l;
                  }
                  e(g, m);
                  break;
                } else a(g, m);
                m = m.sibling;
              }
              S.type === il ? (E = yt(
                S.props.children,
                g.mode,
                E,
                S.key
              ), Ze(E, S), E.return = g, g = E) : (E = Pi(
                S.type,
                S.key,
                S.props,
                null,
                g.mode,
                E
              ), Ze(E, S), E.return = g, g = E);
            }
            return c(g);
          case y:
            l: {
              for (K = S.key; m !== null; ) {
                if (m.key === K)
                  if (m.tag === 4 && m.stateNode.containerInfo === S.containerInfo && m.stateNode.implementation === S.implementation) {
                    e(
                      g,
                      m.sibling
                    ), E = n(m, S.children || []), E.return = g, g = E;
                    break l;
                  } else {
                    e(g, m);
                    break;
                  }
                else a(g, m);
                m = m.sibling;
              }
              E = Jc(S, g.mode, E), E.return = g, g = E;
            }
            return c(g);
          case dl:
            return S = Tt(S), sl(
              g,
              m,
              S,
              E
            );
        }
        if (Tl(S))
          return G(
            g,
            m,
            S,
            E
          );
        if (F(S)) {
          if (K = F(S), typeof K != "function") throw Error(o(150));
          return S = K.call(S), J(
            g,
            m,
            S,
            E
          );
        }
        if (typeof S.then == "function")
          return sl(
            g,
            m,
            ru(S),
            E
          );
        if (S.$$typeof === wl)
          return sl(
            g,
            m,
            iu(g, S),
            E
          );
        ou(g, S);
      }
      return typeof S == "string" && S !== "" || typeof S == "number" || typeof S == "bigint" ? (S = "" + S, m !== null && m.tag === 6 ? (e(g, m.sibling), E = n(m, S), E.return = g, g = E) : (e(g, m), E = Kc(S, g.mode, E), E.return = g, g = E), c(g)) : e(g, m);
    }
    return function(g, m, S, E) {
      try {
        Pn = 0;
        var K = sl(
          g,
          m,
          S,
          E
        );
        return nn = null, K;
      } catch (I) {
        if (I === tn || I === cu) throw I;
        var yl = ja(29, I, null, g.mode);
        return yl.lanes = E, yl.return = g, yl;
      }
    };
  }
  var zt = _f(!0), Tf = _f(!1), Ve = !1;
  function ts(l) {
    l.updateQueue = {
      baseState: l.memoizedState,
      firstBaseUpdate: null,
      lastBaseUpdate: null,
      shared: { pending: null, lanes: 0, hiddenCallbacks: null },
      callbacks: null
    };
  }
  function ns(l, a) {
    l = l.updateQueue, a.updateQueue === l && (a.updateQueue = {
      baseState: l.baseState,
      firstBaseUpdate: l.firstBaseUpdate,
      lastBaseUpdate: l.lastBaseUpdate,
      shared: l.shared,
      callbacks: null
    });
  }
  function Ke(l) {
    return { lane: l, tag: 0, payload: null, callback: null, next: null };
  }
  function Je(l, a, e) {
    var t = l.updateQueue;
    if (t === null) return null;
    if (t = t.shared, (Al & 2) !== 0) {
      var n = t.pending;
      return n === null ? a.next = a : (a.next = n.next, n.next = a), t.pending = a, a = Ii(l), sf(l, null, e), a;
    }
    return Fi(l, t, a, e), Ii(l);
  }
  function li(l, a, e) {
    if (a = a.updateQueue, a !== null && (a = a.shared, (e & 4194048) !== 0)) {
      var t = a.lanes;
      t &= l.pendingLanes, e |= t, a.lanes = e, oo(l, e);
    }
  }
  function is(l, a) {
    var e = l.updateQueue, t = l.alternate;
    if (t !== null && (t = t.updateQueue, e === t)) {
      var n = null, i = null;
      if (e = e.firstBaseUpdate, e !== null) {
        do {
          var c = {
            lane: e.lane,
            tag: e.tag,
            payload: e.payload,
            callback: null,
            next: null
          };
          i === null ? n = i = c : i = i.next = c, e = e.next;
        } while (e !== null);
        i === null ? n = i = a : i = i.next = a;
      } else n = i = a;
      e = {
        baseState: t.baseState,
        firstBaseUpdate: n,
        lastBaseUpdate: i,
        shared: t.shared,
        callbacks: t.callbacks
      }, l.updateQueue = e;
      return;
    }
    l = e.lastBaseUpdate, l === null ? e.firstBaseUpdate = a : l.next = a, e.lastBaseUpdate = a;
  }
  var us = !1;
  function ai() {
    if (us) {
      var l = en;
      if (l !== null) throw l;
    }
  }
  function ei(l, a, e, t) {
    us = !1;
    var n = l.updateQueue;
    Ve = !1;
    var i = n.firstBaseUpdate, c = n.lastBaseUpdate, s = n.shared.pending;
    if (s !== null) {
      n.shared.pending = null;
      var f = s, p = f.next;
      f.next = null, c === null ? i = p : c.next = p, c = f;
      var N = l.alternate;
      N !== null && (N = N.updateQueue, s = N.lastBaseUpdate, s !== c && (s === null ? N.firstBaseUpdate = p : s.next = p, N.lastBaseUpdate = f));
    }
    if (i !== null) {
      var z = n.baseState;
      c = 0, N = p = f = null, s = i;
      do {
        var v = s.lane & -536870913, j = v !== s.lane;
        if (j ? (pl & v) === v : (t & v) === v) {
          v !== 0 && v === Nt && (us = !0), N !== null && (N = N.next = {
            lane: 0,
            tag: s.tag,
            payload: s.payload,
            callback: null,
            next: null
          });
          l: {
            var G = l, J = s;
            v = a;
            var sl = e;
            switch (J.tag) {
              case 1:
                if (G = J.payload, typeof G == "function") {
                  z = G.call(sl, z, v);
                  break l;
                }
                z = G;
                break l;
              case 3:
                G.flags = G.flags & -65537 | 128;
              case 0:
                if (G = J.payload, v = typeof G == "function" ? G.call(sl, z, v) : G, v == null) break l;
                z = L({}, z, v);
                break l;
              case 2:
                Ve = !0;
            }
          }
          v = s.callback, v !== null && (l.flags |= 64, j && (l.flags |= 8192), j = n.callbacks, j === null ? n.callbacks = [v] : j.push(v));
        } else
          j = {
            lane: v,
            tag: s.tag,
            payload: s.payload,
            callback: s.callback,
            next: null
          }, N === null ? (p = N = j, f = z) : N = N.next = j, c |= v;
        if (s = s.next, s === null) {
          if (s = n.shared.pending, s === null)
            break;
          j = s, s = j.next, j.next = null, n.lastBaseUpdate = j, n.shared.pending = null;
        }
      } while (!0);
      N === null && (f = z), n.baseState = f, n.firstBaseUpdate = p, n.lastBaseUpdate = N, i === null && (n.shared.lanes = 0), lt |= c, l.lanes = c, l.memoizedState = z;
    }
  }
  function Ef(l, a) {
    if (typeof l != "function")
      throw Error(o(191, l));
    l.call(a);
  }
  function zf(l, a) {
    var e = l.callbacks;
    if (e !== null)
      for (l.callbacks = null, l = 0; l < e.length; l++)
        Ef(e[l], a);
  }
  var ke = Xl(null), fu = Xl(0);
  function Of(l, a) {
    l = Ae, Yl(fu, l), Yl(ke, a), Ae = l | a.baseLanes;
  }
  function cs() {
    Yl(fu, Ae), Yl(ke, ke.current);
  }
  function ss() {
    Ae = fu.current, Vl(ke), Vl(fu);
  }
  var oa = Xl(null), ga = null;
  function $e(l) {
    var a = l.alternate;
    Yl(fa, fa.current & 1), Yl(oa, l), ga === null && (a === null || ke.current !== null || a.memoizedState !== null) && (ga = l);
  }
  function rs(l) {
    Yl(fa, fa.current), Yl(oa, l), ga === null && (ga = l);
  }
  function Cf(l) {
    l.tag === 22 ? (Yl(fa, fa.current), Yl(oa, l), ga === null && (ga = l)) : We();
  }
  function We() {
    Yl(fa, fa.current), Yl(oa, oa.current);
  }
  function Ma(l) {
    Vl(oa), ga === l && (ga = null), Vl(fa);
  }
  var fa = Xl(0);
  function ti(l, a) {
    Yl(oa, oa.current), Yl(fa, a);
  }
  function os(l) {
    Vl(fa), Vl(oa), ga === l && (ga = null);
  }
  function du(l) {
    for (var a = l; a !== null; ) {
      if (a.tag === 13) {
        var e = a.memoizedState;
        if (e !== null && (e = e.dehydrated, e === null || Dr(e) || Mr(e)))
          return a;
      } else if (a.tag === 19 && a.memoizedProps.revealOrder !== "independent") {
        if ((a.flags & 128) !== 0) return a;
      } else if (a.child !== null) {
        a.child.return = a, a = a.child;
        continue;
      }
      if (a === l) break;
      for (; a.sibling === null; ) {
        if (a.return === null || a.return === l) return null;
        a = a.return;
      }
      a.sibling.return = a.return, a = a.sibling;
    }
    return null;
  }
  var Ee = 0, cl = null, Hl = null, Wl = null, mu = !1, un = !1, Ot = !1, hu = 0, ni = 0, cn = null, vg = 0;
  function Kl() {
    throw Error(o(321));
  }
  function fs(l, a) {
    if (a === null) return !1;
    for (var e = 0; e < a.length && e < l.length; e++)
      if (!Da(l[e], a[e])) return !1;
    return !0;
  }
  function ds(l, a, e, t, n, i) {
    return Ee = i, cl = a, a.memoizedState = null, a.updateQueue = null, a.lanes = 0, k.H = l === null || l.memoizedState === null ? dd : md, Ot = !1, i = e(t, n), Ot = !1, un && (i = wf(
      a,
      e,
      t,
      n
    )), Af(l), i;
  }
  function Af(l) {
    k.H = Su;
    var a = Hl !== null && Hl.next !== null;
    if (Ee = 0, Wl = Hl = cl = null, mu = !1, ni = 0, cn = null, a) throw Error(o(300));
    l === null || Fl || (l = l.dependencies, l !== null && nu(l) && (Fl = !0));
  }
  function wf(l, a, e, t) {
    cl = l;
    var n = 0;
    do {
      if (un && (cn = null), ni = 0, un = !1, 25 <= n) throw Error(o(301));
      if (n += 1, Wl = Hl = null, l.updateQueue != null) {
        var i = l.updateQueue;
        i.lastEffect = null, i.events = null, i.stores = null, i.memoCache != null && (i.memoCache.index = 0);
      }
      k.H = Ng, i = a(e, t);
    } while (un);
    return i;
  }
  function gg() {
    var l = k.H, a = l.useState()[0];
    return a = typeof a.then == "function" ? ii(a) : a, l = l.useState()[0], (Hl !== null ? Hl.memoizedState : null) !== l && (cl.flags |= 1024), a;
  }
  function ms() {
    var l = hu !== 0;
    return hu = 0, l;
  }
  function hs(l, a, e) {
    a.updateQueue = l.updateQueue, a.flags &= -2053, l.lanes &= ~e;
  }
  function vs(l) {
    if (mu) {
      for (l = l.memoizedState; l !== null; ) {
        var a = l.queue;
        a !== null && (a.pending = null), l = l.next;
      }
      mu = !1;
    }
    Ee = 0, Wl = Hl = cl = null, un = !1, ni = hu = 0, cn = null;
  }
  function ya() {
    var l = {
      memoizedState: null,
      baseState: null,
      baseQueue: null,
      queue: null,
      next: null
    };
    return Wl === null ? cl.memoizedState = Wl = l : Wl = Wl.next = l, Wl;
  }
  function kl() {
    if (Hl === null) {
      var l = cl.alternate;
      l = l !== null ? l.memoizedState : null;
    } else l = Hl.next;
    var a = Wl === null ? cl.memoizedState : Wl.next;
    if (a !== null)
      Wl = a, Hl = l;
    else {
      if (l === null)
        throw cl.alternate === null ? Error(o(467)) : Error(o(310));
      Hl = l, l = {
        memoizedState: Hl.memoizedState,
        baseState: Hl.baseState,
        baseQueue: Hl.baseQueue,
        queue: Hl.queue,
        next: null
      }, Wl === null ? cl.memoizedState = Wl = l : Wl = Wl.next = l;
    }
    return Wl;
  }
  function vu() {
    return { lastEffect: null, events: null, stores: null, memoCache: null };
  }
  function ii(l) {
    var a = ni;
    return ni += 1, cn === null && (cn = []), l = Sf(cn, l, a), a = cl, (Wl === null ? a.memoizedState : Wl.next) === null && (a = a.alternate, k.H = a === null || a.memoizedState === null ? dd : md), l;
  }
  function gu(l) {
    if (l !== null && typeof l == "object") {
      if (typeof l.then == "function") return ii(l);
      if (l.$$typeof === D) return;
      if (l.$$typeof === wl) return ra(l);
    }
    throw Error(o(438, String(l)));
  }
  function gs(l) {
    var a = null, e = cl.updateQueue;
    if (e !== null && (a = e.memoCache), a == null) {
      var t = cl.alternate;
      t !== null && (t = t.updateQueue, t !== null && (t = t.memoCache, t != null && (a = {
        data: t.data.map(function(n) {
          return n.slice();
        }),
        index: 0
      })));
    }
    if (a == null && (a = { data: [], index: 0 }), e === null && (e = vu(), cl.updateQueue = e), e.memoCache = a, e = a.data[a.index], e === void 0)
      for (e = a.data[a.index] = Array(l), t = 0; t < l; t++)
        e[t] = ne;
    return a.index++, e;
  }
  function ze(l, a) {
    return typeof a == "function" ? a(l) : a;
  }
  function pu(l) {
    var a = kl();
    return ps(a, Hl, l);
  }
  function ps(l, a, e) {
    var t = l.queue;
    if (t === null) throw Error(o(311));
    t.lastRenderedReducer = e;
    var n = l.baseQueue, i = t.pending;
    if (i !== null) {
      if (n !== null) {
        var c = n.next;
        n.next = i.next, i.next = c;
      }
      a.baseQueue = n = i, t.pending = null;
    }
    if (i = l.baseState, n === null) l.memoizedState = i;
    else {
      a = n.next;
      var s = c = null, f = null, p = a, N = !1;
      do {
        var z = p.lane & -536870913;
        if (z !== p.lane ? (pl & z) === z : (Ee & z) === z) {
          var v = p.revertLane;
          if (v === 0)
            f !== null && (f = f.next = {
              lane: 0,
              revertLane: 0,
              gesture: null,
              action: p.action,
              hasEagerState: p.hasEagerState,
              eagerState: p.eagerState,
              next: null
            }), z === Nt && (N = !0);
          else if ((Ee & v) === v) {
            p = p.next, v === Nt && (N = !0);
            continue;
          } else
            z = {
              lane: 0,
              revertLane: p.revertLane,
              gesture: null,
              action: p.action,
              hasEagerState: p.hasEagerState,
              eagerState: p.eagerState,
              next: null
            }, f === null ? (s = f = z, c = i) : f = f.next = z, cl.lanes |= v, lt |= v;
          z = p.action, Ot && e(i, z), i = p.hasEagerState ? p.eagerState : e(i, z);
        } else
          v = {
            lane: z,
            revertLane: p.revertLane,
            gesture: p.gesture,
            action: p.action,
            hasEagerState: p.hasEagerState,
            eagerState: p.eagerState,
            next: null
          }, f === null ? (s = f = v, c = i) : f = f.next = v, cl.lanes |= z, lt |= z;
        p = p.next;
      } while (p !== null && p !== a);
      if (f === null ? c = i : f.next = s, !Da(i, l.memoizedState) && (Fl = !0, N && (e = en, e !== null)))
        throw e;
      l.memoizedState = i, l.baseState = c, l.baseQueue = f, t.lastRenderedState = i;
    }
    return n === null && (t.lanes = 0), [l.memoizedState, t.dispatch];
  }
  function ys(l) {
    var a = kl(), e = a.queue;
    if (e === null) throw Error(o(311));
    e.lastRenderedReducer = l;
    var t = e.dispatch, n = e.pending, i = a.memoizedState;
    if (n !== null) {
      e.pending = null;
      var c = n = n.next;
      do
        i = l(i, c.action), c = c.next;
      while (c !== n);
      Da(i, a.memoizedState) || (Fl = !0), a.memoizedState = i, a.baseQueue === null && (a.baseState = i), e.lastRenderedState = i;
    }
    return [i, t];
  }
  function Df(l, a, e) {
    var t = cl, n = kl(), i = fl;
    if (i) {
      if (e === void 0) throw Error(o(407));
      e = e();
    } else e = a();
    var c = !Da(
      (Hl || n).memoizedState,
      e
    );
    if (c && (n.memoizedState = e, Fl = !0), n = n.queue, Ss(Rf.bind(null, t, n, l), [
      l
    ]), l = n.getSnapshot !== a || c || Wl !== null && (Wl.memoizedState.tag & 1) !== 0, sn(
      l ? 9 : 8,
      { destroy: void 0 },
      Uf.bind(null, t, n, e, a),
      null
    ), l) {
      if (t.flags |= 2048, Bl === null) throw Error(o(349));
      i || (Ee & 127) !== 0 || Mf(t, a, e);
    }
    return e;
  }
  function Mf(l, a, e) {
    l.flags |= 16384, l = { getSnapshot: a, value: e }, a = cl.updateQueue, a === null ? (a = vu(), cl.updateQueue = a, a.stores = [l]) : (e = a.stores, e === null ? a.stores = [l] : e.push(l));
  }
  function Uf(l, a, e, t) {
    a.value = e, a.getSnapshot = t, Hf(a) && Bf(l);
  }
  function Rf(l, a, e) {
    return e(function() {
      Hf(a) && Bf(l);
    });
  }
  function Hf(l) {
    var a = l.getSnapshot;
    l = l.value;
    try {
      var e = a();
      return !Da(l, e);
    } catch {
      return !0;
    }
  }
  function Bf(l) {
    var a = pt(l, 2);
    a !== null && Ea(a, l, 2);
  }
  function xs(l) {
    var a = ya();
    if (typeof l == "function") {
      var e = l;
      if (l = e(), Ot) {
        Be(!0);
        try {
          e();
        } finally {
          Be(!1);
        }
      }
    }
    return a.memoizedState = a.baseState = l, a.queue = {
      pending: null,
      lanes: 0,
      dispatch: null,
      lastRenderedReducer: ze,
      lastRenderedState: l
    }, a;
  }
  function Yf(l, a, e, t) {
    return l.baseState = e, ps(
      l,
      Hl,
      typeof t == "function" ? t : ze
    );
  }
  function pg(l, a, e, t, n) {
    if (bu(l)) throw Error(o(485));
    if (l = a.action, l !== null) {
      var i = {
        payload: n,
        action: l,
        next: null,
        isTransition: !0,
        status: "pending",
        value: null,
        reason: null,
        listeners: [],
        then: function(c) {
          i.listeners.push(c);
        }
      };
      k.T !== null ? e(!0) : i.isTransition = !1, t(i), e = a.pending, e === null ? (i.next = a.pending = i, qf(a, i)) : (i.next = e.next, a.pending = e.next = i);
    }
  }
  function qf(l, a) {
    var e = a.action, t = a.payload, n = l.state;
    if (a.isTransition) {
      var i = k.T, c = {};
      c.types = i !== null ? i.types : null, k.T = c;
      try {
        var s = e(n, t), f = k.S;
        f !== null && f(c, s), Gf(l, a, s);
      } catch (p) {
        bs(l, a, p);
      } finally {
        i !== null && c.types !== null && (i.types = c.types), k.T = i;
      }
    } else
      try {
        i = e(n, t), Gf(l, a, i);
      } catch (p) {
        bs(l, a, p);
      }
  }
  function Gf(l, a, e) {
    e !== null && typeof e == "object" && typeof e.then == "function" ? e.then(
      function(t) {
        Qf(l, a, t);
      },
      function(t) {
        return bs(l, a, t);
      }
    ) : Qf(l, a, e);
  }
  function Qf(l, a, e) {
    a.status = "fulfilled", a.value = e, Xf(a), l.state = e, a = l.pending, a !== null && (e = a.next, e === a ? l.pending = null : (e = e.next, a.next = e, qf(l, e)));
  }
  function bs(l, a, e) {
    var t = l.pending;
    if (l.pending = null, t !== null) {
      t = t.next;
      do
        a.status = "rejected", a.reason = e, Xf(a), a = a.next;
      while (a !== t);
    }
    l.action = null;
  }
  function Xf(l) {
    l = l.listeners;
    for (var a = 0; a < l.length; a++) (0, l[a])();
  }
  function Lf(l, a) {
    return a;
  }
  function Zf(l, a) {
    if (fl) {
      var e = Bl.formState;
      if (e !== null) {
        l: {
          var t = cl;
          if (fl) {
            if (ql) {
              a: {
                for (var n = ql, i = Za; n.nodeType !== 8; ) {
                  if (!i) {
                    n = null;
                    break a;
                  }
                  if (n = Ka(
                    n.nextSibling
                  ), n === null) {
                    n = null;
                    break a;
                  }
                }
                i = n.data, n = i === "F!" || i === "F" ? n : null;
              }
              if (n) {
                ql = Ka(
                  n.nextSibling
                ), t = n.data === "F!";
                break l;
              }
            }
            Xe(t);
          }
          t = !1;
        }
        t && (a = e[0]);
      }
    }
    return e = ya(), e.memoizedState = e.baseState = a, t = {
      pending: null,
      lanes: 0,
      dispatch: null,
      lastRenderedReducer: Lf,
      lastRenderedState: a
    }, e.queue = t, e = rd.bind(
      null,
      cl,
      t
    ), t.dispatch = e, t = xs(!1), i = Es.bind(
      null,
      cl,
      !1,
      t.queue
    ), t = ya(), n = {
      state: a,
      dispatch: null,
      action: l,
      pending: null
    }, t.queue = n, e = pg.bind(
      null,
      cl,
      n,
      i,
      e
    ), n.dispatch = e, t.memoizedState = l, [a, e, !1];
  }
  function Vf(l) {
    var a = kl();
    return Kf(a, Hl, l);
  }
  function Kf(l, a, e) {
    if (a = ps(
      l,
      a,
      Lf
    )[0], l = pu(ze)[0], typeof a == "object" && a !== null && typeof a.then == "function")
      try {
        var t = ii(a);
      } catch (c) {
        throw c === tn ? cu : c;
      }
    else t = a;
    a = kl();
    var n = a.queue, i = n.dispatch;
    return e !== a.memoizedState && (cl.flags |= 2048, sn(
      9,
      { destroy: void 0 },
      yg.bind(null, n, e),
      null
    )), [t, i, l];
  }
  function yg(l, a) {
    l.action = a;
  }
  function Jf(l) {
    var a = kl(), e = Hl;
    if (e !== null)
      return Kf(a, e, l);
    kl(), a = a.memoizedState, e = kl();
    var t = e.queue.dispatch;
    return e.memoizedState = l, [a, t, !1];
  }
  function sn(l, a, e, t) {
    return l = { tag: l, create: e, deps: t, inst: a, next: null }, a = cl.updateQueue, a === null && (a = vu(), cl.updateQueue = a), e = a.lastEffect, e === null ? a.lastEffect = l.next = l : (t = e.next, e.next = l, l.next = t, a.lastEffect = l), l;
  }
  function kf() {
    return kl().memoizedState;
  }
  function yu(l, a, e, t) {
    var n = ya();
    cl.flags |= l, n.memoizedState = sn(
      1 | a,
      { destroy: void 0 },
      e,
      t === void 0 ? null : t
    );
  }
  function xu(l, a, e, t) {
    var n = kl();
    t = t === void 0 ? null : t;
    var i = n.memoizedState.inst;
    Hl !== null && t !== null && fs(t, Hl.memoizedState.deps) ? n.memoizedState = sn(a, i, e, t) : (cl.flags |= l, n.memoizedState = sn(
      1 | a,
      i,
      e,
      t
    ));
  }
  function $f(l, a) {
    yu(8390656, 8, l, a);
  }
  function Ss(l, a) {
    xu(2048, 8, l, a);
  }
  function xg(l) {
    cl.flags |= 4;
    var a = cl.updateQueue;
    if (a === null)
      a = vu(), cl.updateQueue = a, a.events = [l];
    else {
      var e = a.events;
      e === null ? a.events = [l] : e.push(l);
    }
  }
  function Wf(l) {
    var a = kl().memoizedState;
    return xg({ ref: a, nextImpl: l }), function() {
      if ((Al & 2) !== 0) throw Error(o(440));
      return a.impl.apply(void 0, arguments);
    };
  }
  function Ff(l, a) {
    return xu(4, 2, l, a);
  }
  function If(l, a) {
    return xu(4, 4, l, a);
  }
  function Pf(l, a) {
    if (typeof a == "function") {
      l = l();
      var e = a(l);
      return function() {
        typeof e == "function" ? e() : a(null);
      };
    }
    if (a != null)
      return l = l(), a.current = l, function() {
        a.current = null;
      };
  }
  function ld(l, a, e) {
    e = e != null ? e.concat([l]) : null, xu(4, 4, Pf.bind(null, a, l), e);
  }
  function js() {
  }
  function ad(l, a) {
    var e = kl();
    a = a === void 0 ? null : a;
    var t = e.memoizedState;
    return a !== null && fs(a, t[1]) ? t[0] : (e.memoizedState = [l, a], l);
  }
  function ed(l, a) {
    var e = kl();
    a = a === void 0 ? null : a;
    var t = e.memoizedState;
    if (a !== null && fs(a, t[1]))
      return t[0];
    if (t = l(), Ot) {
      Be(!0);
      try {
        l();
      } finally {
        Be(!1);
      }
    }
    return e.memoizedState = [t, a], t;
  }
  function Ns(l, a, e) {
    return e === void 0 || (Ee & 1073741824) !== 0 && (pl & 261930) === 0 ? l.memoizedState = a : (l.memoizedState = e, l = dm(), cl.lanes |= l, lt |= l, e);
  }
  function td(l, a, e, t) {
    return Da(e, a) ? e : ke.current !== null ? (l = Ns(l, e, t), Da(l, a) || (Fl = !0), l) : (Ee & 106) === 0 || (Ee & 1073741824) !== 0 && (pl & 261930) === 0 ? (Fl = !0, l.memoizedState = e) : (l = dm(), cl.lanes |= l, lt |= l, a);
  }
  function nd(l, a, e, t, n) {
    var i = ll.p;
    ll.p = i !== 0 && 8 > i ? i : 8;
    var c = k.T, s = {};
    s.types = c !== null ? c.types : null, k.T = s, Es(l, !1, a, e);
    try {
      var f = n(), p = k.S;
      if (p !== null && p(s, f), f !== null && typeof f == "object" && typeof f.then == "function") {
        var N = hg(
          f,
          t
        );
        ui(
          l,
          a,
          N,
          Ba(l)
        );
      } else
        ui(
          l,
          a,
          t,
          Ba(l)
        );
    } catch (z) {
      ui(
        l,
        a,
        { then: function() {
        }, status: "rejected", reason: z },
        Ba()
      );
    } finally {
      ll.p = i, c !== null && s.types !== null && (c.types = s.types), k.T = c;
    }
  }
  function bg() {
  }
  function _s(l, a, e, t) {
    if (l.tag !== 5) throw Error(o(476));
    var n = id(l).queue;
    nd(
      l,
      n,
      a,
      za,
      e === null ? bg : function() {
        return ud(l), e(t);
      }
    );
  }
  function id(l) {
    var a = l.memoizedState;
    if (a !== null) return a;
    a = {
      memoizedState: za,
      baseState: za,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: ze,
        lastRenderedState: za
      },
      next: null
    };
    var e = {};
    return a.next = {
      memoizedState: e,
      baseState: e,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: ze,
        lastRenderedState: e
      },
      next: null
    }, l.memoizedState = a, l = l.alternate, l !== null && (l.memoizedState = a), a;
  }
  function ud(l) {
    var a = id(l);
    a.next === null && (a = l.alternate.memoizedState), ui(
      l,
      a.next.queue,
      {},
      Ba()
    );
  }
  function Ts() {
    return ra(zn);
  }
  function cd() {
    return kl().memoizedState;
  }
  function sd() {
    return kl().memoizedState;
  }
  function Sg(l) {
    for (var a = l.return; a !== null; ) {
      switch (a.tag) {
        case 24:
        case 3:
          var e = Ba();
          l = Ke(e);
          var t = Je(a, l, e);
          t !== null && (Ea(t, a, e), li(t, a, e)), a = { cache: Pc() }, l.payload = a;
          return;
      }
      a = a.return;
    }
  }
  function jg(l, a, e) {
    var t = Ba();
    e = {
      lane: t,
      revertLane: 0,
      gesture: null,
      action: e,
      hasEagerState: !1,
      eagerState: null,
      next: null
    }, bu(l) ? od(a, e) : (e = Zc(l, a, e, t), e !== null && (Ea(e, l, t), fd(e, a, t)));
  }
  function rd(l, a, e) {
    var t = Ba();
    ui(l, a, e, t);
  }
  function ui(l, a, e, t) {
    var n = {
      lane: t,
      revertLane: 0,
      gesture: null,
      action: e,
      hasEagerState: !1,
      eagerState: null,
      next: null
    };
    if (bu(l)) od(a, n);
    else {
      var i = l.alternate;
      if (l.lanes === 0 && (i === null || i.lanes === 0) && (i = a.lastRenderedReducer, i !== null))
        try {
          var c = a.lastRenderedState, s = i(c, e);
          if (n.hasEagerState = !0, n.eagerState = s, Da(s, c))
            return Fi(l, a, n, 0), Bl === null && Wi(), !1;
        } catch {
        }
      if (e = Zc(l, a, n, t), e !== null)
        return Ea(e, l, t), fd(e, a, t), !0;
    }
    return !1;
  }
  function Es(l, a, e, t) {
    if (t = {
      lane: 2,
      revertLane: gr(),
      gesture: null,
      action: t,
      hasEagerState: !1,
      eagerState: null,
      next: null
    }, bu(l)) {
      if (a) throw Error(o(479));
    } else
      a = Zc(
        l,
        e,
        t,
        2
      ), a !== null && Ea(a, l, 2);
  }
  function bu(l) {
    var a = l.alternate;
    return l === cl || a !== null && a === cl;
  }
  function od(l, a) {
    un = mu = !0;
    var e = l.pending;
    e === null ? a.next = a : (a.next = e.next, e.next = a), l.pending = a;
  }
  function fd(l, a, e) {
    if ((e & 4194048) !== 0) {
      var t = a.lanes;
      t &= l.pendingLanes, e |= t, a.lanes = e, oo(l, e);
    }
  }
  var Su = {
    readContext: ra,
    use: gu,
    useCallback: Kl,
    useContext: Kl,
    useEffect: Kl,
    useImperativeHandle: Kl,
    useLayoutEffect: Kl,
    useInsertionEffect: Kl,
    useMemo: Kl,
    useReducer: Kl,
    useRef: Kl,
    useState: Kl,
    useDebugValue: Kl,
    useDeferredValue: Kl,
    useTransition: Kl,
    useSyncExternalStore: Kl,
    useId: Kl,
    useHostTransitionStatus: Kl,
    useFormState: Kl,
    useActionState: Kl,
    useOptimistic: Kl,
    useMemoCache: Kl,
    useCacheRefresh: Kl,
    useEffectEvent: Kl
  }, dd = {
    readContext: ra,
    use: gu,
    useCallback: function(l, a) {
      return ya().memoizedState = [
        l,
        a === void 0 ? null : a
      ], l;
    },
    useContext: ra,
    useEffect: $f,
    useImperativeHandle: function(l, a, e) {
      e = e != null ? e.concat([l]) : null, yu(
        4194308,
        4,
        Pf.bind(null, a, l),
        e
      );
    },
    useLayoutEffect: function(l, a) {
      return yu(4194308, 4, l, a);
    },
    useInsertionEffect: function(l, a) {
      yu(4, 2, l, a);
    },
    useMemo: function(l, a) {
      var e = ya();
      a = a === void 0 ? null : a;
      var t = l();
      if (Ot) {
        Be(!0);
        try {
          l();
        } finally {
          Be(!1);
        }
      }
      return e.memoizedState = [t, a], t;
    },
    useReducer: function(l, a, e) {
      var t = ya();
      if (e !== void 0) {
        var n = e(a);
        if (Ot) {
          Be(!0);
          try {
            e(a);
          } finally {
            Be(!1);
          }
        }
      } else n = a;
      return t.memoizedState = t.baseState = n, l = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: l,
        lastRenderedState: n
      }, t.queue = l, l = l.dispatch = jg.bind(
        null,
        cl,
        l
      ), [t.memoizedState, l];
    },
    useRef: function(l) {
      var a = ya();
      return l = { current: l }, a.memoizedState = l;
    },
    useState: function(l) {
      l = xs(l);
      var a = l.queue, e = rd.bind(null, cl, a);
      return a.dispatch = e, [l.memoizedState, e];
    },
    useDebugValue: js,
    useDeferredValue: function(l, a) {
      var e = ya();
      return Ns(e, l, a);
    },
    useTransition: function() {
      var l = xs(!1);
      return l = nd.bind(
        null,
        cl,
        l.queue,
        !0,
        !1
      ), ya().memoizedState = l, [!1, l];
    },
    useSyncExternalStore: function(l, a, e) {
      var t = cl, n = ya();
      if (fl) {
        if (e === void 0)
          throw Error(o(407));
        e = e();
      } else {
        if (e = a(), Bl === null)
          throw Error(o(349));
        (pl & 127) !== 0 || Mf(t, a, e);
      }
      n.memoizedState = e;
      var i = { value: e, getSnapshot: a };
      return n.queue = i, $f(Rf.bind(null, t, i, l), [
        l
      ]), t.flags |= 2048, sn(
        9,
        { destroy: void 0 },
        Uf.bind(
          null,
          t,
          i,
          e,
          a
        ),
        null
      ), e;
    },
    useId: function() {
      var l = ya(), a = Bl.identifierPrefix;
      if (fl) {
        var e = se, t = ce;
        e = (t & ~(1 << 32 - Aa(t) - 1)).toString(32) + e, a = "_" + a + "R_" + e, e = hu++, 0 < e && (a += "H" + e.toString(32)), a += "_";
      } else
        e = vg++, a = "_" + a + "r_" + e.toString(32) + "_";
      return l.memoizedState = a;
    },
    useHostTransitionStatus: Ts,
    useFormState: Zf,
    useActionState: Zf,
    useOptimistic: function(l) {
      var a = ya();
      a.memoizedState = a.baseState = l;
      var e = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: null,
        lastRenderedState: null
      };
      return a.queue = e, a = Es.bind(
        null,
        cl,
        !0,
        e
      ), e.dispatch = a, [l, a];
    },
    useMemoCache: gs,
    useCacheRefresh: function() {
      return ya().memoizedState = Sg.bind(
        null,
        cl
      );
    },
    useEffectEvent: function(l) {
      var a = ya(), e = { impl: l };
      return a.memoizedState = e, function() {
        if ((Al & 2) !== 0)
          throw Error(o(440));
        return e.impl.apply(void 0, arguments);
      };
    }
  }, md = {
    readContext: ra,
    use: gu,
    useCallback: ad,
    useContext: ra,
    useEffect: Ss,
    useImperativeHandle: ld,
    useInsertionEffect: Ff,
    useLayoutEffect: If,
    useMemo: ed,
    useReducer: pu,
    useRef: kf,
    useState: function() {
      return pu(ze);
    },
    useDebugValue: js,
    useDeferredValue: function(l, a) {
      var e = kl();
      return td(
        e,
        Hl.memoizedState,
        l,
        a
      );
    },
    useTransition: function() {
      var l = pu(ze)[0], a = kl().memoizedState;
      return [
        typeof l == "boolean" ? l : ii(l),
        a
      ];
    },
    useSyncExternalStore: Df,
    useId: cd,
    useHostTransitionStatus: Ts,
    useFormState: Vf,
    useActionState: Vf,
    useOptimistic: function(l, a) {
      var e = kl();
      return Yf(e, Hl, l, a);
    },
    useMemoCache: gs,
    useCacheRefresh: sd,
    useEffectEvent: Wf
  }, Ng = {
    readContext: ra,
    use: gu,
    useCallback: ad,
    useContext: ra,
    useEffect: Ss,
    useImperativeHandle: ld,
    useInsertionEffect: Ff,
    useLayoutEffect: If,
    useMemo: ed,
    useReducer: ys,
    useRef: kf,
    useState: function() {
      return ys(ze);
    },
    useDebugValue: js,
    useDeferredValue: function(l, a) {
      var e = kl();
      return Hl === null ? Ns(e, l, a) : td(
        e,
        Hl.memoizedState,
        l,
        a
      );
    },
    useTransition: function() {
      var l = ys(ze)[0], a = kl().memoizedState;
      return [
        typeof l == "boolean" ? l : ii(l),
        a
      ];
    },
    useSyncExternalStore: Df,
    useId: cd,
    useHostTransitionStatus: Ts,
    useFormState: Jf,
    useActionState: Jf,
    useOptimistic: function(l, a) {
      var e = kl();
      return Hl !== null ? Yf(e, Hl, l, a) : (e.baseState = l, [l, e.queue.dispatch]);
    },
    useMemoCache: gs,
    useCacheRefresh: sd,
    useEffectEvent: Wf
  };
  function zs(l, a, e, t) {
    a = l.memoizedState, e = e(t, a), e = e == null ? a : L({}, a, e), l.memoizedState = e, l.lanes === 0 && (l.updateQueue.baseState = e);
  }
  var Os = {
    enqueueSetState: function(l, a, e) {
      l = l._reactInternals;
      var t = Ba(), n = Ke(t);
      n.payload = a, e != null && (n.callback = e), a = Je(l, n, t), a !== null && (Ea(a, l, t), li(a, l, t));
    },
    enqueueReplaceState: function(l, a, e) {
      l = l._reactInternals;
      var t = Ba(), n = Ke(t);
      n.tag = 1, n.payload = a, e != null && (n.callback = e), a = Je(l, n, t), a !== null && (Ea(a, l, t), li(a, l, t));
    },
    enqueueForceUpdate: function(l, a) {
      l = l._reactInternals;
      var e = Ba(), t = Ke(e);
      t.tag = 2, a != null && (t.callback = a), a = Je(l, t, e), a !== null && (Ea(a, l, e), li(a, l, e));
    }
  };
  function hd(l, a, e, t, n, i, c) {
    return l = l.stateNode, typeof l.shouldComponentUpdate == "function" ? l.shouldComponentUpdate(t, i, c) : a.prototype && a.prototype.isPureReactComponent ? !Kn(e, t) || !Kn(n, i) : !0;
  }
  function vd(l, a, e, t) {
    l = a.state, typeof a.componentWillReceiveProps == "function" && a.componentWillReceiveProps(e, t), typeof a.UNSAFE_componentWillReceiveProps == "function" && a.UNSAFE_componentWillReceiveProps(e, t), a.state !== l && Os.enqueueReplaceState(a, a.state, null);
  }
  function Ct(l, a) {
    var e = a;
    if ("ref" in a) {
      e = {};
      for (var t in a)
        t !== "ref" && (e[t] = a[t]);
    }
    if (l = l.defaultProps) {
      e === a && (e = L({}, e));
      for (var n in l)
        e[n] === void 0 && (e[n] = l[n]);
    }
    return e;
  }
  function gd(l) {
    $i(l);
  }
  function pd(l) {
    console.error(l);
  }
  function yd(l) {
    $i(l);
  }
  function ju(l, a) {
    try {
      var e = l.onUncaughtError;
      e(a.value, { componentStack: a.stack });
    } catch (t) {
      setTimeout(function() {
        throw t;
      });
    }
  }
  function xd(l, a, e) {
    try {
      var t = l.onCaughtError;
      t(e.value, {
        componentStack: e.stack,
        errorBoundary: a.tag === 1 ? a.stateNode : null
      });
    } catch (n) {
      setTimeout(function() {
        throw n;
      });
    }
  }
  function Cs(l, a, e) {
    return e = Ke(e), e.tag = 3, e.payload = { element: null }, e.callback = function() {
      ju(l, a);
    }, e;
  }
  function bd(l) {
    return l = Ke(l), l.tag = 3, l;
  }
  function Sd(l, a, e, t) {
    var n = e.type.getDerivedStateFromError;
    if (typeof n == "function") {
      var i = t.value;
      l.payload = function() {
        return n(i);
      }, l.callback = function() {
        xd(a, e, t);
      };
    }
    var c = e.stateNode;
    c !== null && typeof c.componentDidCatch == "function" && (l.callback = function() {
      xd(a, e, t), typeof n != "function" && (at === null ? at = /* @__PURE__ */ new Set([this]) : at.add(this));
      var s = t.stack;
      this.componentDidCatch(t.value, {
        componentStack: s !== null ? s : ""
      });
    });
  }
  function _g(l, a, e, t, n) {
    if (e.flags |= 32768, t !== null && typeof t == "object" && typeof t.then == "function") {
      if (a = e.alternate, a !== null && St(
        a,
        e,
        n,
        !0
      ), e = oa.current, e !== null) {
        switch (e.tag) {
          case 31:
          case 13:
          case 19:
            return ga === null ? Lu() : e.alternate === null && Jl === 0 && (Jl = 3), e.flags &= -257, e.flags |= 65536, e.lanes = n, t === su ? e.flags |= 16384 : (a = e.updateQueue, a === null ? e.updateQueue = /* @__PURE__ */ new Set([t]) : a.add(t), mr(l, t, n)), !1;
          case 22:
            return e.flags |= 65536, t === su ? e.flags |= 16384 : (a = e.updateQueue, a === null ? (a = {
              transitions: null,
              markerInstances: null,
              retryQueue: /* @__PURE__ */ new Set([t])
            }, e.updateQueue = a) : (e = a.retryQueue, e === null ? a.retryQueue = /* @__PURE__ */ new Set([t]) : e.add(t)), mr(l, t, n)), !1;
        }
        throw Error(o(435, e.tag));
      }
      return mr(l, t, n), Lu(), !1;
    }
    if (fl)
      return a = oa.current, a !== null ? ((a.flags & 65536) === 0 && (a.flags |= 256), a.flags |= 65536, a.lanes = n, t !== $c && (l = Error(o(422), { cause: t }), $n(Qa(l, e)))) : (t !== $c && (a = Error(o(423), {
        cause: t
      }), $n(
        Qa(a, e)
      )), l = l.current.alternate, l.flags |= 65536, n &= -n, l.lanes |= n, t = Qa(t, e), n = Cs(
        l.stateNode,
        t,
        n
      ), is(l, n), Jl !== 4 && (Jl = 2)), !1;
    var i = Error(o(520), { cause: t });
    if (i = Qa(i, e), hi === null ? hi = [i] : hi.push(i), Jl !== 4 && (Jl = 2), a === null) return !0;
    t = Qa(t, e), e = a;
    do {
      switch (e.tag) {
        case 3:
          return e.flags |= 65536, l = n & -n, e.lanes |= l, l = Cs(e.stateNode, t, l), is(e, l), !1;
        case 1:
          if (a = e.type, i = e.stateNode, (e.flags & 128) === 0 && (typeof a.getDerivedStateFromError == "function" || i !== null && typeof i.componentDidCatch == "function" && (at === null || !at.has(i))))
            return e.flags |= 65536, n &= -n, e.lanes |= n, n = bd(n), Sd(
              n,
              l,
              e,
              t
            ), is(e, n), !1;
          break;
        case 22:
          if (e.memoizedState !== null)
            return e.flags |= 65536, !1;
      }
      e = e.return;
    } while (e !== null);
    return !1;
  }
  var As = Error(o(461)), Fl = !1;
  function la(l, a, e, t) {
    a.child = l === null ? Tf(a, null, e, t) : zt(
      a,
      l.child,
      e,
      t
    );
  }
  function jd(l, a, e, t, n) {
    e = e.render;
    var i = a.ref;
    if ("ref" in t) {
      var c = {};
      for (var s in t)
        s !== "ref" && (c[s] = t[s]);
    } else c = t;
    return jt(a), t = ds(
      l,
      a,
      e,
      c,
      i,
      n
    ), s = ms(), l !== null && !Fl ? (hs(l, a, n), Oe(l, a, n)) : (fl && s && au(a), a.flags |= 1, la(l, a, t, n), a.child);
  }
  function Nd(l, a, e, t, n) {
    if (l === null) {
      var i = e.type;
      return typeof i == "function" && !Vc(i) && i.defaultProps === void 0 && e.compare === null ? (a.tag = 15, a.type = i, _d(
        l,
        a,
        i,
        t,
        n
      )) : (l = Pi(
        e.type,
        null,
        t,
        a,
        a.mode,
        n
      ), l.ref = a.ref, l.return = a, a.child = l);
    }
    if (i = l.child, !Ys(l, n)) {
      var c = i.memoizedProps;
      if (e = e.compare, e = e !== null ? e : Kn, e(c, t) && l.ref === a.ref)
        return Oe(l, a, n);
    }
    return a.flags |= 1, l = je(i, t), l.ref = a.ref, l.return = a, a.child = l;
  }
  function _d(l, a, e, t, n) {
    if (l !== null) {
      var i = l.memoizedProps;
      if (Kn(i, t) && l.ref === a.ref)
        if (Fl = !1, a.pendingProps = t = i, Ys(l, n))
          (l.flags & 131072) !== 0 && (Fl = !0);
        else
          return a.lanes = l.lanes, Oe(l, a, n);
    }
    return ws(
      l,
      a,
      e,
      t,
      n
    );
  }
  function Td(l, a, e, t) {
    var n = t.children, i = l !== null ? l.memoizedState : null;
    if (l === null && a.stateNode === null && (a.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    }), t.mode === "hidden") {
      if ((a.flags & 128) !== 0) {
        if (i = i !== null ? i.baseLanes | e : e, l !== null) {
          for (t = a.child = l.child, n = 0; t !== null; )
            n = n | t.lanes | t.childLanes, t = t.sibling;
          t = n & ~i;
        } else t = 0, a.child = null;
        return Ed(
          l,
          a,
          i,
          e,
          t
        );
      }
      if ((e & 536870912) !== 0)
        a.memoizedState = { baseLanes: 0, cachePool: null }, l !== null && uu(
          a,
          i !== null ? i.cachePool : null
        ), i !== null ? Of(a, i) : cs(), Cf(a);
      else
        return t = a.lanes = 536870912, Ed(
          l,
          a,
          i !== null ? i.baseLanes | e : e,
          e,
          t
        );
    } else
      i !== null ? (uu(a, i.cachePool), Of(a, i), We(), a.memoizedState = null) : (l !== null && uu(a, null), cs(), We());
    return la(l, a, n, e), a.child;
  }
  function ci(l, a) {
    return l !== null && l.tag === 22 || a.stateNode !== null || (a.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    }), a.sibling;
  }
  function Ed(l, a, e, t, n) {
    var i = as();
    return i = i === null ? null : { parent: $l._currentValue, pool: i }, a.memoizedState = {
      baseLanes: e,
      cachePool: i
    }, l !== null && uu(a, null), cs(), Cf(a), l !== null && St(l, a, t, !0), a.childLanes = n, null;
  }
  function Nu(l, a) {
    return a = _u(
      { mode: a.mode, children: a.children },
      l.mode
    ), a.ref = l.ref, l.child = a, a.return = l, a;
  }
  function zd(l, a, e) {
    return zt(a, l.child, null, e), l = Nu(a, a.pendingProps), l.flags |= 2, Ma(a), a.memoizedState = null, l;
  }
  function Tg(l, a, e) {
    var t = a.pendingProps, n = (a.flags & 128) !== 0;
    if (a.flags &= -129, l === null) {
      if (fl) {
        if (t.mode === "hidden")
          return l = Nu(a, t), a.lanes = 536870912, l.memoizedState = { baseLanes: 0, cachePool: null }, ci(null, l);
        if (rs(a), (l = ql) ? (l = Pm(
          l,
          Za
        ), l = l !== null && l.data === "&" ? l : null, l !== null && (a.memoizedState = {
          dehydrated: l,
          treeContext: Ge !== null ? { id: ce, overflow: se } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, e = of(l), e.return = a, a.child = e, ea = a, ql = null)) : l = null, l === null) throw Xe(a);
        return a.lanes = 536870912, null;
      }
      return Nu(a, t);
    }
    var i = l.memoizedState;
    if (i !== null) {
      var c = i.dehydrated;
      if (rs(a), n)
        if (a.flags & 256)
          a.flags &= -257, a = zd(
            l,
            a,
            e
          );
        else if (a.memoizedState !== null)
          a.child = l.child, a.flags |= 128, a = null;
        else throw Error(o(558));
      else if (Fl || St(l, a, e, !1), n = (e & l.childLanes) !== 0, Fl || n) {
        if (ke.current === null) {
          if (t = Bl, t !== null && (c = fo(t, e), c !== 0 && c !== i.retryLane))
            throw i.retryLane = c, pt(l, c), Ea(t, l, c), As;
          Lu();
        }
        a = zd(
          l,
          a,
          e
        );
      } else
        l = i.treeContext, ql = Ka(c.nextSibling), ea = a, fl = !0, Qe = null, Za = !1, l !== null && mf(a, l), a = Nu(a, t), a.flags |= 134221824;
      return a;
    }
    return l = je(l.child, {
      mode: t.mode,
      children: t.children
    }), l.ref = a.ref, a.child = l, l.return = a, l;
  }
  function rn(l, a) {
    var e = a.ref;
    if (e === null)
      l !== null && l.ref !== null && (a.flags |= 4194816);
    else {
      if (typeof e != "function" && typeof e != "object")
        throw Error(o(284));
      (l === null || l.ref !== e) && (a.flags |= 4194816);
    }
  }
  function ws(l, a, e, t, n) {
    return jt(a), e = ds(
      l,
      a,
      e,
      t,
      void 0,
      n
    ), t = ms(), l !== null && !Fl ? (hs(l, a, n), Oe(l, a, n)) : (fl && t && au(a), a.flags |= 1, la(l, a, e, n), a.child);
  }
  function Od(l, a, e, t, n, i) {
    return jt(a), a.updateQueue = null, e = wf(
      a,
      t,
      e,
      n
    ), Af(l), t = ms(), l !== null && !Fl ? (hs(l, a, i), Oe(l, a, i)) : (fl && t && au(a), a.flags |= 1, la(l, a, e, i), a.child);
  }
  function Cd(l, a, e, t, n) {
    if (jt(a), a.stateNode === null) {
      var i = It, c = e.contextType;
      typeof c == "object" && c !== null && (i = ra(c)), i = new e(t, i), a.memoizedState = i.state !== null && i.state !== void 0 ? i.state : null, i.updater = Os, a.stateNode = i, i._reactInternals = a, i = a.stateNode, i.props = t, i.state = a.memoizedState, i.refs = {}, ts(a), c = e.contextType, i.context = typeof c == "object" && c !== null ? ra(c) : It, i.state = a.memoizedState, c = e.getDerivedStateFromProps, typeof c == "function" && (zs(
        a,
        e,
        c,
        t
      ), i.state = a.memoizedState), typeof e.getDerivedStateFromProps == "function" || typeof i.getSnapshotBeforeUpdate == "function" || typeof i.UNSAFE_componentWillMount != "function" && typeof i.componentWillMount != "function" || (c = i.state, typeof i.componentWillMount == "function" && i.componentWillMount(), typeof i.UNSAFE_componentWillMount == "function" && i.UNSAFE_componentWillMount(), c !== i.state && Os.enqueueReplaceState(i, i.state, null), ei(a, t, i, n), ai(), i.state = a.memoizedState), typeof i.componentDidMount == "function" && (a.flags |= 4194308), t = !0;
    } else if (l === null) {
      i = a.stateNode;
      var s = a.memoizedProps, f = Ct(e, s);
      i.props = f;
      var p = i.context, N = e.contextType;
      c = It, typeof N == "object" && N !== null && (c = ra(N));
      var z = e.getDerivedStateFromProps;
      N = typeof z == "function" || typeof i.getSnapshotBeforeUpdate == "function", s = a.pendingProps !== s, N || typeof i.UNSAFE_componentWillReceiveProps != "function" && typeof i.componentWillReceiveProps != "function" || (s || p !== c) && vd(
        a,
        i,
        t,
        c
      ), Ve = !1;
      var v = a.memoizedState;
      i.state = v, ei(a, t, i, n), ai(), p = a.memoizedState, s || v !== p || Ve ? (typeof z == "function" && (zs(
        a,
        e,
        z,
        t
      ), p = a.memoizedState), (f = Ve || hd(
        a,
        e,
        f,
        t,
        v,
        p,
        c
      )) ? (N || typeof i.UNSAFE_componentWillMount != "function" && typeof i.componentWillMount != "function" || (typeof i.componentWillMount == "function" && i.componentWillMount(), typeof i.UNSAFE_componentWillMount == "function" && i.UNSAFE_componentWillMount()), typeof i.componentDidMount == "function" && (a.flags |= 4194308)) : (typeof i.componentDidMount == "function" && (a.flags |= 4194308), a.memoizedProps = t, a.memoizedState = p), i.props = t, i.state = p, i.context = c, t = f) : (typeof i.componentDidMount == "function" && (a.flags |= 4194308), t = !1);
    } else {
      i = a.stateNode, ns(l, a), c = a.memoizedProps, N = Ct(e, c), i.props = N, z = a.pendingProps, v = i.context, p = e.contextType, f = It, typeof p == "object" && p !== null && (f = ra(p)), s = e.getDerivedStateFromProps, (p = typeof s == "function" || typeof i.getSnapshotBeforeUpdate == "function") || typeof i.UNSAFE_componentWillReceiveProps != "function" && typeof i.componentWillReceiveProps != "function" || (c !== z || v !== f) && vd(
        a,
        i,
        t,
        f
      ), Ve = !1, v = a.memoizedState, i.state = v, ei(a, t, i, n), ai();
      var j = a.memoizedState;
      c !== z || v !== j || Ve || l !== null && l.dependencies !== null && nu(l.dependencies) ? (typeof s == "function" && (zs(
        a,
        e,
        s,
        t
      ), j = a.memoizedState), (N = Ve || hd(
        a,
        e,
        N,
        t,
        v,
        j,
        f
      ) || l !== null && l.dependencies !== null && nu(l.dependencies)) ? (p || typeof i.UNSAFE_componentWillUpdate != "function" && typeof i.componentWillUpdate != "function" || (typeof i.componentWillUpdate == "function" && i.componentWillUpdate(t, j, f), typeof i.UNSAFE_componentWillUpdate == "function" && i.UNSAFE_componentWillUpdate(
        t,
        j,
        f
      )), typeof i.componentDidUpdate == "function" && (a.flags |= 4), typeof i.getSnapshotBeforeUpdate == "function" && (a.flags |= 1024)) : (typeof i.componentDidUpdate != "function" || c === l.memoizedProps && v === l.memoizedState || (a.flags |= 4), typeof i.getSnapshotBeforeUpdate != "function" || c === l.memoizedProps && v === l.memoizedState || (a.flags |= 1024), a.memoizedProps = t, a.memoizedState = j), i.props = t, i.state = j, i.context = f, t = N) : (typeof i.componentDidUpdate != "function" || c === l.memoizedProps && v === l.memoizedState || (a.flags |= 4), typeof i.getSnapshotBeforeUpdate != "function" || c === l.memoizedProps && v === l.memoizedState || (a.flags |= 1024), t = !1);
    }
    return i = t, rn(l, a), t = (a.flags & 128) !== 0, i || t ? (i = a.stateNode, e = t && typeof e.getDerivedStateFromError != "function" ? null : i.render(), a.flags |= 1, l !== null && t ? (a.child = zt(
      a,
      l.child,
      null,
      n
    ), a.child = zt(
      a,
      null,
      e,
      n
    )) : la(l, a, e, n), a.memoizedState = i.state, l = a.child) : l = Oe(
      l,
      a,
      n
    ), l;
  }
  function Ad(l, a, e, t) {
    return xt(), a.flags |= 256, la(l, a, e, t), a.child;
  }
  var Ds = {
    dehydrated: null,
    treeContext: null,
    retryLane: 0,
    hydrationErrors: null
  };
  function Ms(l) {
    return { baseLanes: l, cachePool: xf() };
  }
  function Us(l, a, e) {
    return l = l !== null ? l.childLanes & ~e : 0, a && (l |= Ha), l;
  }
  function wd(l, a, e) {
    var t = a.pendingProps, n = !1, i = (a.flags & 128) !== 0, c;
    if ((c = i) || (c = l !== null && l.memoizedState === null ? !1 : (fa.current & 2) !== 0), c && (n = !0, a.flags &= -129), c = (a.flags & 32) !== 0, a.flags &= -33, l === null) {
      if (fl) {
        if (n ? $e(a) : We(), (l = ql) ? (l = Pm(
          l,
          Za
        ), l = l !== null && l.data !== "&" ? l : null, l !== null && (a.memoizedState = {
          dehydrated: l,
          treeContext: Ge !== null ? { id: ce, overflow: se } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, e = of(l), e.return = a, a.child = e, ea = a, ql = null)) : l = null, l === null) throw Xe(a);
        return Mr(l) ? a.lanes = 32 : a.lanes = 536870912, null;
      }
      return i = t.children, t = t.fallback, n ? (We(), n = a.mode, i = _u(
        { mode: "hidden", children: i },
        n
      ), t = yt(
        t,
        n,
        e,
        null
      ), i.return = a, t.return = a, i.sibling = t, a.child = i, t = a.child, t.memoizedState = Ms(e), t.childLanes = Us(
        l,
        c,
        e
      ), a.memoizedState = Ds, ci(null, t)) : ($e(a), Rs(a, i));
    }
    var s = l.memoizedState;
    if (s !== null) {
      var f = s.dehydrated;
      if (f !== null)
        return Eg(
          l,
          a,
          i,
          c,
          t,
          f,
          s,
          e
        );
    }
    return n ? (We(), n = t.fallback, i = a.mode, s = l.child, f = s.sibling, t = je(s, {
      mode: "hidden",
      children: t.children
    }), t.subtreeFlags = s.subtreeFlags & 1206910976, f !== null ? n = je(f, n) : (n = yt(
      n,
      i,
      e,
      null
    ), n.flags |= 2), n.return = a, t.return = a, t.sibling = n, a.child = t, ci(null, t), t = a.child, n = l.child.memoizedState, n === null ? n = Ms(e) : (i = n.cachePool, i !== null ? (s = $l._currentValue, i = i.parent !== s ? { parent: s, pool: s } : i) : i = xf(), n = {
      baseLanes: n.baseLanes | e,
      cachePool: i
    }), t.memoizedState = n, t.childLanes = Us(
      l,
      c,
      e
    ), a.memoizedState = Ds, ci(l.child, t)) : ($e(a), e = l.child, l = e.sibling, e = je(e, {
      mode: "visible",
      children: t.children
    }), e.return = a, e.sibling = null, l !== null && (c = a.deletions, c === null ? (a.deletions = [l], a.flags |= 16) : c.push(l)), a.child = e, a.memoizedState = null, e);
  }
  function Rs(l, a) {
    return a = _u(
      { mode: "visible", children: a },
      l.mode
    ), a.return = l, l.child = a;
  }
  function _u(l, a) {
    return l = ja(22, l, null, a), l.lanes = 0, l;
  }
  function Tu(l, a, e) {
    return zt(a, l.child, null, e), l = Rs(
      a,
      a.pendingProps.children
    ), l.flags |= 2, a.memoizedState = null, l;
  }
  function Eg(l, a, e, t, n, i, c, s) {
    if (e)
      return a.flags & 256 ? ($e(a), a.flags &= -257, Tu(
        l,
        a,
        s
      )) : a.memoizedState !== null ? (We(), a.child = l.child, a.flags |= 128, null) : (We(), i = n.fallback, c = a.mode, n = _u(
        { mode: "visible", children: n.children },
        c
      ), i = yt(
        i,
        c,
        s,
        null
      ), i.flags |= 2, n.return = a, i.return = a, n.sibling = i, a.child = n, zt(a, l.child, null, s), n = a.child, n.memoizedState = Ms(s), n.childLanes = Us(
        l,
        t,
        s
      ), a.memoizedState = Ds, ci(null, n));
    if ($e(a), Mr(i)) {
      if (t = i.nextSibling && i.nextSibling.dataset, t) var f = t.dgst;
      return t = f, t !== "" && (n = Error(o(419)), n.stack = "", n.digest = t, $n({ value: n, source: null, stack: null })), Tu(
        l,
        a,
        s
      );
    }
    if (Fl || St(l, a, s, !1), t = (s & l.childLanes) !== 0, Fl || t) {
      if (ke.current !== null)
        return Tu(
          l,
          a,
          s
        );
      if (t = Bl, t !== null && (n = fo(
        t,
        s
      ), n !== 0 && n !== c.retryLane))
        throw c.retryLane = n, pt(l, n), Ea(t, l, n), As;
      return Dr(i) || Lu(), Tu(
        l,
        a,
        s
      );
    }
    return Dr(i) ? (a.flags |= 192, a.child = l.child, null) : (l = c.treeContext, ql = Ka(i.nextSibling), ea = a, fl = !0, Qe = null, Za = !1, l !== null && mf(a, l), a = Rs(
      a,
      n.children
    ), a.flags |= 134221824, a);
  }
  function Dd(l, a, e) {
    l.lanes |= a;
    var t = l.alternate;
    t !== null && (t.lanes |= a), tu(l.return, a, e);
  }
  function Md(l) {
    for (var a = null; l !== null; ) {
      var e = l.alternate;
      e !== null && du(e) === null && (a = l), l = l.sibling;
    }
    return a;
  }
  function Eu(l, a, e, t, n, i) {
    var c = l.memoizedState;
    c === null ? l.memoizedState = {
      isBackwards: a,
      rendering: null,
      renderingStartTime: 0,
      last: t,
      tail: e,
      tailMode: n,
      treeForkCount: i
    } : (c.isBackwards = a, c.rendering = null, c.renderingStartTime = 0, c.last = t, c.tail = e, c.tailMode = n, c.treeForkCount = i);
  }
  function Hs(l) {
    var a = l.child;
    for (l.child = null; a !== null; ) {
      var e = a.sibling;
      a.sibling = l.child, l.child = a, a = e;
    }
  }
  function Bs(l, a, e) {
    var t = a.pendingProps, n = t.revealOrder, i = t.tail;
    t = t.children;
    var c = fa.current;
    if (a.flags & 128)
      return ti(a, c), null;
    var s = (c & 2) !== 0;
    if (s ? (c = c & 1 | 2, a.flags |= 128) : c &= 1, ti(a, c), n === "backwards" && l !== null ? (Hs(l), la(l, a, t, e), Hs(l)) : la(l, a, t, e), t = fl ? kn : 0, !s && l !== null && (l.flags & 128) !== 0)
      l: for (l = a.child; l !== null; ) {
        if (l.tag === 13)
          l.memoizedState !== null && Dd(l, e, a);
        else if (l.tag === 19)
          Dd(l, e, a);
        else if (l.child !== null) {
          l.child.return = l, l = l.child;
          continue;
        }
        if (l === a) break l;
        for (; l.sibling === null; ) {
          if (l.return === null || l.return === a)
            break l;
          l = l.return;
        }
        l.sibling.return = l.return, l = l.sibling;
      }
    switch (n) {
      case "backwards":
        e = Md(a.child), e === null ? (n = a.child, a.child = null) : (n = e.sibling, e.sibling = null, Hs(a)), Eu(
          a,
          !0,
          n,
          null,
          i,
          t
        );
        break;
      case "unstable_legacy-backwards":
        for (e = null, n = a.child, a.child = null; n !== null; ) {
          if (l = n.alternate, l !== null && du(l) === null) {
            a.child = n;
            break;
          }
          l = n.sibling, n.sibling = e, e = n, n = l;
        }
        Eu(
          a,
          !0,
          e,
          null,
          i,
          t
        );
        break;
      case "together":
        Eu(
          a,
          !1,
          null,
          null,
          void 0,
          t
        );
        break;
      case "independent":
        a.memoizedState = null;
        break;
      default:
        e = Md(a.child), e === null ? (n = a.child, a.child = null) : (n = e.sibling, e.sibling = null), Eu(
          a,
          !1,
          n,
          e,
          i,
          t
        );
    }
    return a.child;
  }
  function Ud(l, a, e) {
    var t = a.pendingProps;
    return Le(a, a.type, t.value), la(l, a, t.children, e), a.child;
  }
  function Oe(l, a, e) {
    if (l !== null && (a.dependencies = l.dependencies), lt |= a.lanes, (e & a.childLanes) === 0)
      if (l !== null) {
        if (St(
          l,
          a,
          e,
          !1
        ), (e & a.childLanes) === 0)
          return null;
      } else return null;
    if (l !== null && a.child !== l.child)
      throw Error(o(153));
    if (a.child !== null) {
      for (l = a.child, e = je(l, l.pendingProps), a.child = e, e.return = a; l.sibling !== null; )
        l = l.sibling, e = e.sibling = je(l, l.pendingProps), e.return = a;
      e.sibling = null;
    }
    return a.child;
  }
  function Ys(l, a) {
    return (l.lanes & a) !== 0 ? !0 : (l = l.dependencies, !!(l !== null && nu(l)));
  }
  function zg(l, a, e) {
    switch (a.tag) {
      case 3:
        wi(a, a.stateNode.containerInfo), Le(a, $l, l.memoizedState.cache), xt();
        break;
      case 27:
      case 5:
        fc(a);
        break;
      case 4:
        wi(a, a.stateNode.containerInfo);
        break;
      case 10:
        Le(
          a,
          a.type,
          a.memoizedProps.value
        );
        break;
      case 31:
        if (a.memoizedState !== null)
          return a.flags |= 128, rs(a), null;
        break;
      case 13:
        var t = a.memoizedState;
        if (t !== null) {
          if (t.dehydrated !== null)
            return $e(a), a.flags |= 128, null;
          t = St(
            l,
            a,
            e,
            !1
          );
          var n = a.child.childLanes;
          return t || (e & n) !== 0 ? wd(l, a, e) : ($e(a), l = Oe(
            l,
            a,
            e
          ), l !== null ? l.sibling : null);
        }
        $e(a);
        break;
      case 19:
        if (a.flags & 128)
          return Bs(
            l,
            a,
            e
          );
        if (n = (l.flags & 128) !== 0, t = (e & a.childLanes) !== 0, t || (St(
          l,
          a,
          e,
          !1
        ), t = (e & a.childLanes) !== 0), n) {
          if (t)
            return Bs(
              l,
              a,
              e
            );
          a.flags |= 128;
        }
        if (n = a.memoizedState, n !== null && (n.rendering = null, n.tail = null, n.lastEffect = null), ti(a, fa.current), t) break;
        return null;
      case 22:
        return a.lanes = 0, Td(
          l,
          a,
          e,
          a.pendingProps
        );
      case 24:
        Le(a, $l, l.memoizedState.cache);
    }
    return Oe(l, a, e);
  }
  function Rd(l, a, e) {
    if (l !== null)
      if (l.memoizedProps !== a.pendingProps)
        Fl = !0;
      else {
        if (!Ys(l, e) && (a.flags & 128) === 0)
          return Fl = !1, zg(
            l,
            a,
            e
          );
        Fl = (l.flags & 131072) !== 0;
      }
    else
      Fl = !1, fl && (a.flags & 1048576) !== 0 && df(a, kn, a.index);
    switch (a.lanes = 0, a.tag) {
      case 16:
        l: {
          var t = a.pendingProps;
          if (l = Tt(a.elementType), a.type = l, typeof l == "function")
            Vc(l) ? (t = Ct(l, t), a.tag = 1, a = Cd(
              null,
              a,
              l,
              t,
              e
            )) : (a.tag = 0, a = ws(
              null,
              a,
              l,
              t,
              e
            ));
          else {
            if (l != null) {
              var n = l.$$typeof;
              if (n === q) {
                a.tag = 11, a = jd(
                  null,
                  a,
                  l,
                  t,
                  e
                );
                break l;
              } else if (n === Cl) {
                a.tag = 14, a = Nd(
                  null,
                  a,
                  l,
                  t,
                  e
                );
                break l;
              } else if (n === wl) {
                a.tag = 10, a.type = l, a = Ud(
                  null,
                  a,
                  e
                );
                break l;
              }
            }
            throw a = Sl(l) || l, Error(o(306, a, ""));
          }
        }
        return a;
      case 0:
        return ws(
          l,
          a,
          a.type,
          a.pendingProps,
          e
        );
      case 1:
        return t = a.type, n = Ct(
          t,
          a.pendingProps
        ), Cd(
          l,
          a,
          t,
          n,
          e
        );
      case 3:
        l: {
          if (wi(
            a,
            a.stateNode.containerInfo
          ), l === null) throw Error(o(387));
          t = a.pendingProps;
          var i = a.memoizedState;
          n = i.element, ns(l, a), ei(a, t, null, e);
          var c = a.memoizedState;
          if (t = c.cache, Le(a, $l, t), t !== i.cache && Ic(
            a,
            [$l],
            e,
            !0
          ), ai(), t = c.element, i.isDehydrated)
            if (i = {
              element: t,
              isDehydrated: !1,
              cache: c.cache
            }, a.updateQueue.baseState = i, a.memoizedState = i, a.flags & 256) {
              a = Ad(
                l,
                a,
                t,
                e
              );
              break l;
            } else if (t !== n) {
              n = Qa(
                Error(o(424)),
                a
              ), $n(n), a = Ad(
                l,
                a,
                t,
                e
              );
              break l;
            } else
              for (l = a.stateNode.containerInfo, l.nodeType === 9 ? l = l.body : l = l.nodeName === "HTML" ? l.ownerDocument.body : l, ql = Ka(l.firstChild), ea = a, fl = !0, Qe = null, Za = !0, e = Tf(
                a,
                null,
                t,
                e
              ), a.child = e; e; )
                e.flags = e.flags & -3 | 134221824, e = e.sibling;
          else {
            if (xt(), t === n) {
              a = Oe(
                l,
                a,
                e
              );
              break l;
            }
            la(l, a, t, e);
          }
          a = a.child;
        }
        return a;
      case 26:
        return rn(l, a), l === null ? (e = uh(
          a.type,
          null,
          a.pendingProps,
          null
        )) ? a.memoizedState = e : fl || (a.stateNode = qm(
          a.type,
          a.pendingProps,
          Re.current,
          a
        )) : a.memoizedState = uh(
          a.type,
          l.memoizedProps,
          a.pendingProps,
          l.memoizedState
        ), null;
      case 27:
        return fc(a), l === null && fl && (t = a.stateNode = eh(
          a.type,
          a.pendingProps,
          Re.current
        ), ea = a, Za = !0, n = ql, nt(a.type) ? (Ur = n, ql = Ka(t.firstChild)) : ql = n), la(
          l,
          a,
          a.pendingProps.children,
          e
        ), rn(l, a), l === null && (a.flags |= 4194304), a.child;
      case 5:
        return l === null && fl && ((n = t = ql) && (t = S0(
          t,
          a.type,
          a.pendingProps,
          Za
        ), t !== null ? (a.stateNode = t, ea = a, ql = Ka(t.firstChild), Za = !1, n = !0) : n = !1), n || Xe(a)), fc(a), n = a.type, i = a.pendingProps, c = l !== null ? l.memoizedProps : null, t = i.children, Tr(n, i) ? t = null : c !== null && Tr(n, c) && (a.flags |= 32), a.memoizedState !== null && (n = ds(
          l,
          a,
          gg,
          null,
          null,
          e
        ), zn._currentValue = n), rn(l, a), la(l, a, t, e), a.child;
      case 6:
        return l === null && fl && ((l = e = ql) && (e = j0(
          e,
          a.pendingProps,
          Za
        ), e !== null ? (a.stateNode = e, ea = a, ql = null, l = !0) : l = !1), l || Xe(a)), null;
      case 13:
        return wd(l, a, e);
      case 4:
        return wi(
          a,
          a.stateNode.containerInfo
        ), t = a.pendingProps, l === null ? a.child = zt(
          a,
          null,
          t,
          e
        ) : la(l, a, t, e), a.child;
      case 11:
        return jd(
          l,
          a,
          a.type,
          a.pendingProps,
          e
        );
      case 7:
        return t = a.pendingProps, rn(l, a), la(l, a, t, e), a.child;
      case 8:
        return la(
          l,
          a,
          a.pendingProps.children,
          e
        ), a.child;
      case 12:
        return la(
          l,
          a,
          a.pendingProps.children,
          e
        ), a.child;
      case 10:
        return Ud(l, a, e);
      case 9:
        return n = a.type._context, t = a.pendingProps.children, jt(a), n = ra(n), t = t(n), a.flags |= 1, la(l, a, t, e), a.child;
      case 14:
        return Nd(
          l,
          a,
          a.type,
          a.pendingProps,
          e
        );
      case 15:
        return _d(
          l,
          a,
          a.type,
          a.pendingProps,
          e
        );
      case 19:
        return Bs(l, a, e);
      case 31:
        return Tg(l, a, e);
      case 22:
        return Td(
          l,
          a,
          e,
          a.pendingProps
        );
      case 24:
        return jt(a), t = ra($l), l === null ? (n = as(), n === null && (n = Bl, i = Pc(), n.pooledCache = i, i.refCount++, i !== null && (n.pooledCacheLanes |= e), n = i), a.memoizedState = { parent: t, cache: n }, ts(a), Le(a, $l, n)) : ((l.lanes & e) !== 0 && (ns(l, a), ei(a, null, null, e), ai()), n = l.memoizedState, i = a.memoizedState, n.parent !== t ? (n = { parent: t, cache: t }, a.memoizedState = n, a.lanes === 0 && (a.memoizedState = a.updateQueue.baseState = n), Le(a, $l, t)) : (t = i.cache, Le(a, $l, t), t !== n.cache && Ic(
          a,
          [$l],
          e,
          !0
        ))), la(
          l,
          a,
          a.pendingProps.children,
          e
        ), a.child;
      case 30:
        return a.stateNode === null && (a.stateNode = {
          autoName: null,
          paired: null,
          clones: null,
          ref: null
        }), t = a.pendingProps, t.name != null && t.name !== "auto" ? a.flags |= l === null ? 18882560 : 18874368 : fl && au(a), l !== null && l.memoizedProps.name !== t.name ? a.flags |= 4194816 : rn(l, a), la(l, a, t.children, e), a.child;
      case 29:
        throw a.pendingProps;
    }
    throw Error(o(156, a.tag));
  }
  function Ce(l) {
    l.flags |= 4;
  }
  function qs(l, a, e, t, n) {
    var i;
    if ((i = (l.mode & 32) !== 0) && (i = e === null ? oh(a, t) : oh(a, t) && (t.src !== e.src || t.srcSet !== e.srcSet)), i) {
      if (l.flags |= 16777216, (n & 335544128) === n)
        if (l.stateNode.complete) l.flags |= 8192;
        else if (gm()) l.flags |= 8192;
        else
          throw Et = su, es;
    } else l.flags &= -16777217;
  }
  function Hd(l, a) {
    if (a.type !== "stylesheet" || (a.state.loading & 4) !== 0)
      l.flags &= -16777217;
    else if (l.flags |= 16777216, !fh(a))
      if (gm()) l.flags |= 8192;
      else
        throw Et = su, es;
  }
  function zu(l, a) {
    a !== null && (l.flags |= 4), l.flags & 16384 && (a = l.tag !== 22 ? so() : 536870912, l.lanes |= a, hn |= a);
  }
  function si(l, a) {
    if (!fl)
      switch (l.tailMode) {
        case "visible":
          break;
        case "collapsed":
          for (var e = l.tail, t = null; e !== null; )
            e.alternate !== null && (t = e), e = e.sibling;
          t === null ? a || l.tail === null ? l.tail = null : l.tail.sibling = null : t.sibling = null;
          break;
        default:
          for (a = l.tail, e = null; a !== null; )
            a.alternate !== null && (e = a), a = a.sibling;
          e === null ? l.tail = null : e.sibling = null;
      }
  }
  function Gl(l) {
    var a = l.alternate !== null && l.alternate.child === l.child, e = 0, t = 0;
    if (a)
      for (var n = l.child; n !== null; )
        e |= n.lanes | n.childLanes, t |= n.subtreeFlags & 1206910976, t |= n.flags & 1206910976, n.return = l, n = n.sibling;
    else
      for (n = l.child; n !== null; )
        e |= n.lanes | n.childLanes, t |= n.subtreeFlags, t |= n.flags, n.return = l, n = n.sibling;
    return l.subtreeFlags |= t, l.childLanes = e, a;
  }
  function Og(l, a, e) {
    var t = a.pendingProps;
    switch (kc(a), a.tag) {
      case 16:
      case 15:
      case 0:
      case 11:
      case 7:
      case 8:
      case 12:
      case 9:
      case 14:
        return Gl(a), null;
      case 1:
        return Gl(a), null;
      case 3:
        return e = a.stateNode, t = null, l !== null && (t = l.memoizedState.cache), a.memoizedState.cache !== t && (a.flags |= 2048), Te($l), qt(), e.pendingContext && (e.context = e.pendingContext, e.pendingContext = null), (l === null || l.child === null) && (an(a) ? Ce(a) : l === null || l.memoizedState.isDehydrated && (a.flags & 256) === 0 || (a.flags |= 1024, Wc())), Gl(a), null;
      case 26:
        var n = a.type, i = a.memoizedState;
        return l === null ? (Ce(a), i !== null ? (Gl(a), Hd(a, i)) : (Gl(a), qs(
          a,
          n,
          null,
          t,
          e
        ))) : i ? i !== l.memoizedState ? (Ce(a), Gl(a), Hd(a, i)) : (Gl(a), a.flags &= -16777217) : (l = l.memoizedProps, l !== t && Ce(a), Gl(a), qs(
          a,
          n,
          l,
          t,
          e
        )), null;
      case 27:
        if (Di(a), e = Re.current, n = a.type, l !== null && a.stateNode != null)
          l.memoizedProps !== t && Ce(a);
        else {
          if (!t) {
            if (a.stateNode === null)
              throw Error(o(166));
            return Gl(a), a.subtreeFlags &= -33554433, null;
          }
          l = ie.current, an(a) ? hf(a) : (l = eh(n, t, e), a.stateNode = l, Ce(a));
        }
        return Gl(a), a.subtreeFlags &= -33554433, null;
      case 5:
        if (Di(a), n = a.type, l !== null && a.stateNode != null)
          l.memoizedProps !== t && Ce(a);
        else {
          if (!t) {
            if (a.stateNode === null)
              throw Error(o(166));
            return Gl(a), a.subtreeFlags &= -33554433, null;
          }
          if (i = ie.current, an(a))
            hf(a);
          else {
            var c = xi(
              Re.current
            );
            switch (i) {
              case 1:
                i = c.createElementNS(
                  "http://www.w3.org/2000/svg",
                  n
                );
                break;
              case 2:
                i = c.createElementNS(
                  "http://www.w3.org/1998/Math/MathML",
                  n
                );
                break;
              default:
                switch (n) {
                  case "svg":
                    i = c.createElementNS(
                      "http://www.w3.org/2000/svg",
                      n
                    );
                    break;
                  case "math":
                    i = c.createElementNS(
                      "http://www.w3.org/1998/Math/MathML",
                      n
                    );
                    break;
                  case "script":
                    i = c.createElement("div"), i.innerHTML = "<script><\/script>", i = i.removeChild(
                      i.firstChild
                    );
                    break;
                  case "select":
                    i = typeof t.is == "string" ? c.createElement("select", {
                      is: t.is
                    }) : c.createElement("select"), t.multiple ? i.multiple = !0 : t.size && (i.size = t.size);
                    break;
                  default:
                    i = typeof t.is == "string" ? c.createElement(n, { is: t.is }) : c.createElement(n);
                }
            }
            i[sa] = a, i[Sa] = t;
            l: for (c = a.child; c !== null; ) {
              if (c.tag === 5 || c.tag === 6)
                i.appendChild(c.stateNode);
              else if (c.tag !== 4 && c.tag !== 27 && c.child !== null) {
                c.child.return = c, c = c.child;
                continue;
              }
              if (c === a) break l;
              for (; c.sibling === null; ) {
                if (c.return === null || c.return === a)
                  break l;
                c = c.return;
              }
              c.sibling.return = c.return, c = c.sibling;
            }
            a.stateNode = i;
            l: switch (ma(i, n, t), n) {
              case "button":
              case "input":
              case "select":
              case "textarea":
                t = !!t.autoFocus;
                break l;
              case "img":
                t = !0;
                break l;
              default:
                t = !1;
            }
            t && Ce(a);
          }
        }
        return Gl(a), a.subtreeFlags &= -33554433, qs(
          a,
          a.type,
          l === null ? null : l.memoizedProps,
          a.pendingProps,
          e
        ), null;
      case 6:
        if (l && a.stateNode != null)
          l.memoizedProps !== t && Ce(a);
        else {
          if (typeof t != "string" && a.stateNode === null)
            throw Error(o(166));
          if (l = Re.current, an(a)) {
            if (l = a.stateNode, e = a.memoizedProps, t = null, n = ea, n !== null)
              switch (n.tag) {
                case 27:
                case 5:
                  t = n.memoizedProps;
              }
            l[sa] = a, l = !!(l.nodeValue === e || t !== null && t.suppressHydrationWarning === !0 || Rm(l.nodeValue, e)), l || Xe(a, !0);
          } else
            l = xi(l).createTextNode(
              t
            ), l[sa] = a, a.stateNode = l;
        }
        return Gl(a), null;
      case 31:
        if (e = a.memoizedState, l === null || l.memoizedState !== null) {
          if (t = an(a), e !== null) {
            if (l === null) {
              if (!t) throw Error(o(318));
              if (l = a.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(o(557));
              l[sa] = a;
            } else
              xt(), (a.flags & 128) === 0 && (a.memoizedState = null), a.flags |= 4;
            Gl(a), l = !1;
          } else
            e = Wc(), l !== null && l.memoizedState !== null && (l.memoizedState.hydrationErrors = e), l = !0;
          if (!l)
            return a.flags & 256 ? (Ma(a), a) : (Ma(a), null);
          if ((a.flags & 128) !== 0)
            throw Error(o(558));
        }
        return Gl(a), null;
      case 13:
        if (t = a.memoizedState, l === null || l.memoizedState !== null && l.memoizedState.dehydrated !== null) {
          if (n = an(a), t !== null && t.dehydrated !== null) {
            if (l === null) {
              if (!n) throw Error(o(318));
              if (n = a.memoizedState, n = n !== null ? n.dehydrated : null, !n) throw Error(o(317));
              n[sa] = a;
            } else
              xt(), (a.flags & 128) === 0 && (a.memoizedState = null), a.flags |= 4;
            Gl(a), n = !1;
          } else
            n = Wc(), l !== null && l.memoizedState !== null && (l.memoizedState.hydrationErrors = n), n = !0;
          if (!n)
            return a.flags & 256 ? (Ma(a), a) : (Ma(a), null);
        }
        return Ma(a), (a.flags & 128) !== 0 ? (a.lanes = e, a) : (e = t !== null, l = l !== null && l.memoizedState !== null, e && (t = a.child, n = null, t.alternate !== null && t.alternate.memoizedState !== null && t.alternate.memoizedState.cachePool !== null && (n = t.alternate.memoizedState.cachePool.pool), i = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (i = t.memoizedState.cachePool.pool), i !== n && (t.flags |= 2048)), e !== l && e && (a.child.flags |= 8192), zu(a, a.updateQueue), Gl(a), null);
      case 4:
        return qt(), l === null && br(a.stateNode.containerInfo), a.flags |= 67108864, Gl(a), null;
      case 10:
        return Te(a.type), Gl(a), null;
      case 19:
        if (os(a), t = a.memoizedState, t === null) return Gl(a), null;
        if (n = (a.flags & 128) !== 0, i = t.rendering, i === null)
          if (n) si(t, !1);
          else {
            if (Jl !== 0 || l !== null && (l.flags & 128) !== 0)
              for (l = a.child; l !== null; ) {
                if (i = du(l), i !== null) {
                  for (a.flags |= 128, si(t, !1), l = i.updateQueue, a.updateQueue = l, zu(a, l), a.subtreeFlags = 0, l = e, e = a.child; e !== null; )
                    rf(e, l), e = e.sibling;
                  return ti(
                    a,
                    fa.current & 1 | 2
                  ), fl && Ne(a, t.treeForkCount), a.child;
                }
                l = l.sibling;
              }
            t.tail !== null && Oa() > qu && (a.flags |= 128, n = !0, si(t, !1), a.lanes = 4194304);
          }
        else {
          if (!n)
            if (l = du(i), l !== null) {
              if (a.flags |= 128, n = !0, l = l.updateQueue, a.updateQueue = l, zu(a, l), si(t, !0), t.tail === null && t.tailMode !== "collapsed" && t.tailMode !== "visible" && !i.alternate && !fl)
                return Gl(a), null;
            } else
              2 * Oa() - t.renderingStartTime > qu && e !== 536870912 && (a.flags |= 128, n = !0, si(t, !1), a.lanes = 4194304);
          t.isBackwards ? (i.sibling = a.child, a.child = i) : (l = t.last, l !== null ? l.sibling = i : a.child = i, t.last = i);
        }
        if (t.tail !== null) {
          l = t.tail;
          l: {
            for (e = l; e !== null; ) {
              if (e.alternate !== null) {
                e = !1;
                break l;
              }
              e = e.sibling;
            }
            e = !0;
          }
          return t.rendering = l, t.tail = l.sibling, t.renderingStartTime = Oa(), l.sibling = null, i = fa.current, i = n ? i & 1 | 2 : i & 1, t.tailMode === "visible" || t.tailMode === "collapsed" || !e || fl ? ti(a, i) : (e = i, Yl(oa, a), Yl(fa, e), ga === null && (ga = a)), fl && Ne(a, t.treeForkCount), l;
        }
        return Gl(a), null;
      case 22:
      case 23:
        return Ma(a), ss(), t = a.memoizedState !== null, l !== null ? l.memoizedState !== null !== t && (a.flags |= 8192) : t && (a.flags |= 8192), t ? (e & 536870912) !== 0 && (a.flags & 128) === 0 && (Gl(a), a.subtreeFlags & 6 && (a.flags |= 8192)) : Gl(a), e = a.updateQueue, e !== null && zu(a, e.retryQueue), e = null, l !== null && l.memoizedState !== null && l.memoizedState.cachePool !== null && (e = l.memoizedState.cachePool.pool), t = null, a.memoizedState !== null && a.memoizedState.cachePool !== null && (t = a.memoizedState.cachePool.pool), t !== e && (a.flags |= 2048), l !== null && Vl(_t), null;
      case 24:
        return e = null, l !== null && (e = l.memoizedState.cache), a.memoizedState.cache !== e && (a.flags |= 2048), Te($l), Gl(a), null;
      case 25:
        return null;
      case 30:
        return a.flags |= 33554432, Gl(a), null;
    }
    throw Error(o(156, a.tag));
  }
  function Cg(l, a) {
    switch (kc(a), a.tag) {
      case 1:
        return l = a.flags, l & 65536 ? (a.flags = l & -65537 | 128, a) : null;
      case 3:
        return Te($l), qt(), l = a.flags, (l & 65536) !== 0 && (l & 128) === 0 ? (a.flags = l & -65537 | 128, a) : null;
      case 26:
      case 27:
      case 5:
        return Di(a), null;
      case 31:
        if (a.memoizedState !== null) {
          if (Ma(a), a.alternate === null)
            throw Error(o(340));
          xt();
        }
        return l = a.flags, l & 65536 ? (a.flags = l & -65537 | 128, a) : null;
      case 13:
        if (Ma(a), l = a.memoizedState, l !== null && l.dehydrated !== null) {
          if (a.alternate === null)
            throw Error(o(340));
          xt();
        }
        return l = a.flags, l & 65536 ? (a.flags = l & -65537 | 128, a) : null;
      case 19:
        return os(a), l = a.flags, l & 65536 ? (a.flags = l & -65537 | 128, l = a.memoizedState, l !== null && (l.rendering = null, l.tail = null), a.flags |= 4, a) : null;
      case 4:
        return qt(), null;
      case 10:
        return Te(a.type), null;
      case 22:
      case 23:
        return Ma(a), ss(), l !== null && Vl(_t), l = a.flags, l & 65536 ? (a.flags = l & -65537 | 128, a) : null;
      case 24:
        return Te($l), null;
      case 25:
        return null;
      default:
        return null;
    }
  }
  function Bd(l, a) {
    switch (kc(a), a.tag) {
      case 3:
        Te($l), qt();
        break;
      case 26:
      case 27:
      case 5:
        Di(a);
        break;
      case 4:
        qt();
        break;
      case 31:
        a.memoizedState !== null && Ma(a);
        break;
      case 13:
        Ma(a);
        break;
      case 19:
        os(a);
        break;
      case 10:
        Te(a.type);
        break;
      case 22:
      case 23:
        Ma(a), ss(), l !== null && Vl(_t);
        break;
      case 24:
        Te($l);
    }
  }
  function ri(l, a) {
    try {
      var e = a.updateQueue, t = e !== null ? e.lastEffect : null;
      if (t !== null) {
        var n = t.next;
        e = n;
        do {
          if ((e.tag & l) === l) {
            t = void 0;
            var i = e.create, c = e.inst;
            t = i(), c.destroy = t;
          }
          e = e.next;
        } while (e !== n);
      }
    } catch (s) {
      Ul(a, a.return, s);
    }
  }
  function Fe(l, a, e) {
    try {
      var t = a.updateQueue, n = t !== null ? t.lastEffect : null;
      if (n !== null) {
        var i = n.next;
        t = i;
        do {
          if ((t.tag & l) === l) {
            var c = t.inst, s = c.destroy;
            if (s !== void 0) {
              c.destroy = void 0, n = a;
              var f = e, p = s;
              try {
                p();
              } catch (N) {
                Ul(
                  n,
                  f,
                  N
                );
              }
            }
          }
          t = t.next;
        } while (t !== i);
      }
    } catch (N) {
      Ul(a, a.return, N);
    }
  }
  function Yd(l) {
    var a = l.updateQueue;
    if (a !== null) {
      var e = l.stateNode;
      try {
        zf(a, e);
      } catch (t) {
        Ul(l, l.return, t);
      }
    }
  }
  function qd(l, a, e) {
    e.props = Ct(
      l.type,
      l.memoizedProps
    ), e.state = l.memoizedState;
    try {
      e.componentWillUnmount();
    } catch (t) {
      Ul(l, a, t);
    }
  }
  function re(l, a) {
    try {
      var e = l.ref;
      if (e !== null) {
        switch (l.tag) {
          case 26:
          case 27:
          case 5:
            var t = l.stateNode;
            break;
          case 30:
            var n = l.stateNode, i = be(l.memoizedProps, n);
            (n.ref === null || n.ref.name !== i) && (n.ref = Km(i)), t = n.ref;
            break;
          case 7:
            if (l.stateNode === null) {
              var c = new Ya(l);
              x(
                l.child,
                !1,
                x0,
                c,
                void 0,
                void 0
              ), l.stateNode = c;
            }
            t = l.stateNode;
            break;
          default:
            t = l.stateNode;
        }
        typeof e == "function" ? l.refCleanup = e(t) : e.current = t;
      }
    } catch (s) {
      Ul(l, a, s);
    }
  }
  function da(l, a) {
    var e = l.ref, t = l.refCleanup;
    if (e !== null)
      if (typeof t == "function")
        try {
          t();
        } catch (n) {
          Ul(l, a, n);
        } finally {
          l.refCleanup = null, l = l.alternate, l != null && (l.refCleanup = null);
        }
      else if (typeof e == "function")
        try {
          e(null);
        } catch (n) {
          Ul(l, a, n);
        }
      else e.current = null;
  }
  function Ou(l, a) {
    if ((l.tag === 5 || l.tag === 27 || l.tag === 6) && l.alternate === null && a !== null)
      for (var e = 0; e < a.length; e++)
        Im(
          l.stateNode,
          a[e]
        );
  }
  function Gd(l) {
    for (var a = l.return; a !== null && (Qs(a) && Im(l.stateNode, a.stateNode), !Gs(a)); )
      a = a.return;
  }
  function oi(l) {
    for (var a = l.return; a !== null && (Qs(a) && b0(l.stateNode, a.stateNode), !Gs(a)); )
      a = a.return;
  }
  function Gs(l) {
    return l.tag === 5 || l.tag === 3 || l.tag === 27;
  }
  function Qs(l) {
    return l && l.tag === 7 && l.stateNode !== null;
  }
  function Xs(l) {
    var a = l.type, e = l.memoizedProps, t = l.stateNode;
    try {
      l: switch (a) {
        case "button":
        case "input":
        case "select":
        case "textarea":
          e.autoFocus && t.focus();
          break l;
        case "img":
          e.src ? t.src = e.src : e.srcSet && (t.srcset = e.srcSet);
      }
    } catch (n) {
      Ul(l, l.return, n);
    }
  }
  function Ls(l, a, e) {
    try {
      var t = l.stateNode;
      a0(t, l.type, e, a), t[Sa] = a;
    } catch (n) {
      Ul(l, l.return, n);
    }
  }
  function Qd(l) {
    return l.tag === 5 || l.tag === 3 || l.tag === 26 || l.tag === 27 && nt(l.type) || l.tag === 4;
  }
  function Zs(l) {
    l: for (; ; ) {
      for (; l.sibling === null; ) {
        if (l.return === null || Qd(l.return)) return null;
        l = l.return;
      }
      for (l.sibling.return = l.return, l = l.sibling; l.tag !== 5 && l.tag !== 6 && l.tag !== 18; ) {
        if (l.tag === 27 && nt(l.type) || l.flags & 2 || l.child === null || l.tag === 4) continue l;
        l.child.return = l, l = l.child;
      }
      if (!(l.flags & 2)) return l.stateNode;
    }
  }
  function Vs(l, a, e, t) {
    var n = l.tag;
    if (n === 5 || n === 6)
      n = l.stateNode, a ? (e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e).insertBefore(n, a) : (a = e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, a.appendChild(n), e = e._reactRootContainer, e != null || a.onclick !== null || (a.onclick = ue)), Ou(l, t), zl = !0;
    else if (n !== 4 && (n === 27 && (Ou(l, t), t = null, nt(l.type) && (e = l.stateNode, a = null)), l = l.child, l !== null))
      for (Vs(
        l,
        a,
        e,
        t
      ), l = l.sibling; l !== null; )
        Vs(
          l,
          a,
          e,
          t
        ), l = l.sibling;
  }
  function Cu(l, a, e, t) {
    var n = l.tag;
    if (n === 5 || n === 6)
      n = l.stateNode, a ? e.insertBefore(n, a) : e.appendChild(n), Ou(l, t), zl = !0;
    else if (n !== 4 && (n === 27 && (Ou(l, t), t = null, nt(l.type) && (e = l.stateNode)), l = l.child, l !== null))
      for (Cu(
        l,
        a,
        e,
        t
      ), l = l.sibling; l !== null; )
        Cu(
          l,
          a,
          e,
          t
        ), l = l.sibling;
  }
  function Xd(l) {
    var a = l.stateNode, e = l.memoizedProps;
    try {
      for (var t = l.type, n = a.attributes; n.length; )
        a.removeAttributeNode(n[0]);
      ma(a, t, e), a[sa] = l, a[Sa] = e;
    } catch (i) {
      Ul(l, l.return, i);
    }
  }
  var Au = !1, Ua = null;
  function Ld(l) {
    (l.tag === 30 || (l.subtreeFlags & 33554432) !== 0) && (Au = !0);
  }
  var oe = null;
  function Zd() {
    var l = oe;
    return oe = null, l;
  }
  var Na = 0;
  function on(l, a, e, t, n) {
    return Na = 0, Vd(
      l.child,
      a,
      e,
      t,
      n
    );
  }
  function Vd(l, a, e, t, n) {
    for (var i = !1; l !== null; ) {
      if (l.tag === 5) {
        var c = l.stateNode;
        if (t !== null) {
          var s = Or(c);
          t.push(s), s.view && (i = !0);
        } else
          i || Or(c).view && (i = !0);
        Au = !0, Zm(
          c,
          Na === 0 ? a : a + "_" + Na,
          e
        ), Na++;
      } else (l.tag !== 22 || l.memoizedState === null) && (l.tag === 30 && n || Vd(
        l.child,
        a,
        e,
        t,
        n
      ) && (i = !0));
      l = l.sibling;
    }
    return i;
  }
  function fe(l, a) {
    for (; l !== null; )
      l.tag === 5 ? Vm(l.stateNode, l.memoizedProps) : (l.tag !== 22 || l.memoizedState === null) && (l.tag === 30 && a || fe(
        l.child,
        a
      )), l = l.sibling;
  }
  function wu(l) {
    if ((l.subtreeFlags & 18874368) !== 0)
      for (l = l.child; l !== null; ) {
        if ((l.tag !== 22 || l.memoizedState === null) && (wu(l), l.tag === 30 && (l.flags & 18874368) !== 0 && l.stateNode.paired)) {
          var a = l.memoizedProps;
          if (a.name == null || a.name === "auto")
            throw Error(o(544));
          var e = a.name;
          a = Se(a.default, a.share), a !== "none" && (on(
            l,
            e,
            a,
            null,
            !1
          ) || fe(l.child, !1));
        }
        l = l.sibling;
      }
  }
  function Ks(l, a) {
    if (l.tag === 30) {
      var e = l.stateNode, t = l.memoizedProps, n = be(t, e), i = Se(
        t.default,
        e.paired ? t.share : t.enter
      );
      i !== "none" ? on(l, n, i, null, !1) ? (wu(l), e.paired || a || yn(l, t.onEnter)) : fe(l.child, !1) : wu(l);
    } else if ((l.subtreeFlags & 33554432) !== 0)
      for (l = l.child; l !== null; )
        Ks(l, a), l = l.sibling;
    else wu(l);
  }
  function Js(l) {
    if (Ua !== null && Ua.size !== 0) {
      var a = Ua;
      if ((l.subtreeFlags & 18874368) !== 0)
        for (l = l.child; l !== null; ) {
          if (l.tag !== 22 || l.memoizedState === null) {
            if (l.tag === 30 && (l.flags & 18874368) !== 0) {
              var e = l.memoizedProps, t = e.name;
              if (t != null && t !== "auto") {
                var n = a.get(t);
                if (n !== void 0) {
                  var i = Se(
                    e.default,
                    e.share
                  );
                  if (i !== "none" && (on(
                    l,
                    t,
                    i,
                    null,
                    !1
                  ) ? (i = l.stateNode, n.paired = i, i.paired = n, yn(l, e.onShare)) : fe(l.child, !1)), a.delete(t), a.size === 0) break;
                }
              }
            }
            Js(l);
          }
          l = l.sibling;
        }
    }
  }
  function ks(l) {
    if (l.tag === 30) {
      var a = l.memoizedProps, e = be(a, l.stateNode), t = Ua !== null ? Ua.get(e) : void 0, n = Se(
        a.default,
        t !== void 0 ? a.share : a.exit
      );
      n !== "none" && (on(l, e, n, null, !1) ? t !== void 0 ? (n = l.stateNode, t.paired = n, n.paired = t, Ua.delete(e), yn(l, a.onShare)) : yn(l, a.onExit) : fe(l.child, !1)), Ua !== null && Js(l);
    } else if ((l.subtreeFlags & 33554432) !== 0)
      for (l = l.child; l !== null; )
        ks(l), l = l.sibling;
    else
      Ua !== null && Js(l);
  }
  function Kd(l) {
    for (l = l.child; l !== null; ) {
      if (l.tag === 30) {
        var a = l.memoizedProps, e = be(a, l.stateNode);
        a = Se(a.default, a.update), l.flags &= -5, a !== "none" && on(
          l,
          e,
          a,
          l.memoizedState = [],
          !1
        );
      } else
        (l.subtreeFlags & 33554432) !== 0 && Kd(l);
      l = l.sibling;
    }
  }
  function $s(l) {
    if ((l.subtreeFlags & 18874368) !== 0)
      for (l = l.child; l !== null; ) {
        if (l.tag !== 22 || l.memoizedState === null) {
          if (l.tag === 30 && (l.flags & 18874368) !== 0) {
            var a = l.stateNode;
            a.paired !== null && (a.paired = null, fe(l.child, !1));
          }
          $s(l);
        }
        l = l.sibling;
      }
  }
  function Du(l) {
    if (l.tag === 30)
      l.stateNode.paired = null, fe(l.child, !1), $s(l);
    else if ((l.subtreeFlags & 33554432) !== 0)
      for (l = l.child; l !== null; )
        Du(l), l = l.sibling;
    else $s(l);
  }
  function Jd(l) {
    for (l = l.child; l !== null; )
      l.tag === 30 ? fe(l.child, !1) : (l.subtreeFlags & 33554432) !== 0 && Jd(l), l = l.sibling;
  }
  function Ws(l, a, e, t, n, i, c) {
    for (var s = !1; a !== null; ) {
      if (a.tag === 5) {
        var f = a.stateNode;
        if (i !== null && Na < i.length) {
          var p = i[Na], N = Or(f);
          (p.view || N.view) && (s = !0);
          var z;
          if (z = (l.flags & 4) === 0)
            if (N.clip) z = !0;
            else {
              z = p.rect;
              var v = N.rect;
              z = z.y !== v.y || z.x !== v.x || z.height !== v.height || z.width !== v.width;
            }
          z && (l.flags |= 4), N.abs ? N = !p.abs : (p = p.rect, N = N.rect, N = p.height !== N.height || p.width !== N.width), N && (l.flags |= 32);
        } else l.flags |= 32;
        (l.flags & 4) !== 0 && Zm(
          f,
          Na === 0 ? e : e + "_" + Na,
          n
        ), s && (l.flags & 4) !== 0 || (oe === null && (oe = []), oe.push(
          f,
          Na === 0 ? t : t + "_" + Na,
          a.memoizedProps
        )), Na++;
      } else (a.tag !== 22 || a.memoizedState === null) && (a.tag === 30 && c ? l.flags |= a.flags & 32 : Ws(
        l,
        a.child,
        e,
        t,
        n,
        i,
        c
      ) && (s = !0));
      a = a.sibling;
    }
    return s;
  }
  function kd(l, a) {
    for (l = l.child; l !== null; ) {
      if (l.tag === 30) {
        var e = l.memoizedProps, t = l.stateNode, n = be(e, t), i = Se(e.default, e.update), c;
        c = l.memoizedState, l.memoizedState = null, t = l;
        var s = l.child;
        Na = 0, n = Ws(
          t,
          s,
          n,
          n,
          i,
          c,
          !1
        ), (l.flags & 4) !== 0 && n && yn(l, e.onUpdate);
      } else
        (l.subtreeFlags & 33554432) !== 0 && kd(l);
      l = l.sibling;
    }
  }
  var ta = !1, Dl = !1, de = !1, Fs = !1, $d = typeof WeakSet == "function" ? WeakSet : Set, na = null, me = !1, fi = !1, Mu = !1, Is = !1;
  function Ag(l, a, e) {
    if (l = l.containerInfo, Nr = On, l = Io(l), Yc(l)) {
      if ("selectionStart" in l)
        var t = {
          start: l.selectionStart,
          end: l.selectionEnd
        };
      else
        l: {
          t = (t = l.ownerDocument) && t.defaultView || window;
          var n = t.getSelection && t.getSelection();
          if (n && n.rangeCount !== 0) {
            t = n.anchorNode;
            var i = n.anchorOffset, c = n.focusNode;
            n = n.focusOffset;
            try {
              t.nodeType, c.nodeType;
            } catch {
              t = null;
              break l;
            }
            var s = 0, f = -1, p = -1, N = 0, z = 0, v = l, j = null;
            a: for (; ; ) {
              for (var G; v !== t || i !== 0 && v.nodeType !== 3 || (f = s + i), v !== c || n !== 0 && v.nodeType !== 3 || (p = s + n), v.nodeType === 3 && (s += v.nodeValue.length), (G = v.firstChild) !== null; )
                j = v, v = G;
              for (; ; ) {
                if (v === l) break a;
                if (j === t && ++N === i && (f = s), j === c && ++z === n && (p = s), (G = v.nextSibling) !== null) break;
                v = j, j = v.parentNode;
              }
              v = G;
            }
            t = f === -1 || p === -1 ? null : { start: f, end: p };
          } else t = null;
        }
      t = t || { start: 0, end: 0 };
    } else t = null;
    for (_r = { focusedElem: l, selectionRange: t }, On = !1, e = (e & 335544064) === e, na = a, a = e ? 9270 : 1024; na !== null; ) {
      if (l = na, e && (t = l.deletions, t !== null))
        for (i = 0; i < t.length; i++)
          e && ks(t[i]);
      if (l.alternate === null && (l.flags & 2) !== 0)
        e && Ld(l), Uu(e);
      else {
        if (l.tag === 22) {
          if (t = l.alternate, l.memoizedState !== null) {
            t !== null && t.memoizedState === null && e && ks(t), Uu(e);
            continue;
          } else if (t !== null && t.memoizedState !== null) {
            e && Ld(l), Uu(e);
            continue;
          }
        }
        t = l.child, (l.subtreeFlags & a) !== 0 && t !== null ? (t.return = l, na = t) : (e && Kd(l), Uu(e));
      }
    }
    Ua = null;
  }
  function Uu(l) {
    for (; na !== null; ) {
      var a = na, e = l, t = a.alternate, n = a.flags;
      switch (a.tag) {
        case 0:
        case 11:
        case 15:
          break;
        case 1:
          if ((n & 1024) !== 0 && t !== null) {
            e = void 0, n = t.memoizedProps, t = t.memoizedState;
            var i = a.stateNode;
            try {
              var c = Ct(
                a.type,
                n
              );
              e = i.getSnapshotBeforeUpdate(
                c,
                t
              ), i.__reactInternalSnapshotBeforeUpdate = e;
            } catch (s) {
              Ul(a, a.return, s);
            }
          }
          break;
        case 3:
          if ((n & 1024) !== 0) {
            if (t = a.stateNode.containerInfo, e = t.nodeType, e === 9)
              wr(t);
            else if (e === 1)
              switch (t.nodeName) {
                case "HEAD":
                case "HTML":
                case "BODY":
                  wr(t);
                  break;
                default:
                  t.textContent = "";
              }
          }
          break;
        case 5:
        case 26:
        case 27:
        case 6:
        case 4:
        case 17:
          break;
        case 30:
          e && t !== null && (e = be(
            t.memoizedProps,
            t.stateNode
          ), n = a.memoizedProps, n = Se(n.default, n.update), n !== "none" && on(
            t,
            e,
            n,
            t.memoizedState = [],
            !0
          ));
          break;
        default:
          if ((n & 1024) !== 0) throw Error(o(163));
      }
      if (t = a.sibling, t !== null) {
        t.return = a.return, na = t;
        break;
      }
      na = a.return;
    }
  }
  function Wd(l, a, e) {
    var t = e.flags;
    switch (e.tag) {
      case 0:
      case 11:
      case 15:
        he(l, e), t & 4 && ri(5, e);
        break;
      case 1:
        if (he(l, e), t & 4)
          if (l = e.stateNode, a === null)
            try {
              l.componentDidMount();
            } catch (c) {
              Ul(e, e.return, c);
            }
          else {
            var n = Ct(
              e.type,
              a.memoizedProps
            );
            a = a.memoizedState;
            try {
              l.componentDidUpdate(
                n,
                a,
                l.__reactInternalSnapshotBeforeUpdate
              );
            } catch (c) {
              Ul(
                e,
                e.return,
                c
              );
            }
          }
        t & 64 && Yd(e), t & 512 && re(e, e.return);
        break;
      case 3:
        if (he(l, e), t & 64 && (l = e.updateQueue, l !== null)) {
          if (a = null, e.child !== null)
            switch (e.child.tag) {
              case 27:
              case 5:
                a = e.child.stateNode;
                break;
              case 1:
                a = e.child.stateNode;
            }
          try {
            zf(l, a);
          } catch (c) {
            Ul(e, e.return, c);
          }
        }
        break;
      case 27:
        a === null && t & 4 && Xd(e);
      case 26:
      case 5:
        he(l, e), a === null && t & 4 && Xs(e), t & 512 && re(e, e.return);
        break;
      case 12:
        he(l, e);
        break;
      case 31:
        he(l, e), t & 4 && lm(l, e);
        break;
      case 13:
        he(l, e), t & 4 && am(l, e), t & 64 && (l = e.memoizedState, l !== null && (l = l.dehydrated, l !== null && (e = Xg.bind(
          null,
          e
        ), N0(l, e))));
        break;
      case 22:
        if (t = e.memoizedState !== null || ta, !t) {
          var i = a !== null && a.memoizedState !== null || Dl;
          a = ta, n = Dl, ta = t, (Dl = i) && !n ? (t = 2, (e.subtreeFlags & 8772) !== 0 && (t |= 1), le(
            l,
            e,
            t
          )) : he(l, e), ta = a, Dl = n;
        }
        break;
      case 30:
        he(l, e), t & 512 && re(e, e.return);
        break;
      case 7:
        t & 512 && re(e, e.return);
      default:
        he(l, e);
    }
  }
  function Ps(l, a) {
    for (l = l.child; l !== null; )
      Fd(l, a), l = l.sibling;
  }
  function Fd(l, a) {
    switch (l.tag) {
      case 5:
      case 26:
        try {
          var e = l.stateNode;
          if (a) {
            var t = e.style;
            typeof t.setProperty == "function" ? t.setProperty("display", "none", "important") : t.display = "none";
          } else {
            var n = l.stateNode, i = l.memoizedProps.style, c = i != null && i.hasOwnProperty("display") ? i.display : null;
            n.style.display = c == null || typeof c == "boolean" ? "" : ("" + c).trim();
          }
        } catch (f) {
          Ul(l, l.return, f);
        }
        lr(l, a);
        break;
      case 6:
        try {
          l.stateNode.nodeValue = a ? "" : l.memoizedProps, zl = !0;
        } catch (f) {
          Ul(l, l.return, f);
        }
        break;
      case 18:
        try {
          var s = l.stateNode;
          a ? Lm(s, !0) : Lm(l.stateNode, !1);
        } catch (f) {
          Ul(l, l.return, f);
        }
        break;
      case 22:
      case 23:
        l.memoizedState === null && Ps(l, a);
        break;
      default:
        Ps(l, a);
    }
  }
  function lr(l, a) {
    if (l.subtreeFlags & 67108864)
      for (l = l.child; l !== null; ) {
        l: {
          var e = l, t = a;
          switch (e.tag) {
            case 4:
              Fd(e, t);
              break l;
            case 22:
              e.memoizedState === null && lr(e, t);
              break l;
            default:
              lr(e, t);
          }
        }
        l = l.sibling;
      }
  }
  function Id(l) {
    var a = l.alternate;
    a !== null && (l.alternate = null, Id(a)), l.child = null, l.deletions = null, l.sibling = null, l.tag === 5 && (a = l.stateNode, a !== null && qi(a)), l.stateNode = null, l.return = null, l.dependencies = null, l.memoizedProps = null, l.memoizedState = null, l.pendingProps = null, l.stateNode = null, l.updateQueue = null;
  }
  var Ll = null, _a = !1;
  function Ia(l, a, e) {
    for (e = e.child; e !== null; )
      Pd(l, a, e), e = e.sibling;
  }
  function Pd(l, a, e) {
    if (Ca && typeof Ca.onCommitFiberUnmount == "function")
      try {
        Ca.onCommitFiberUnmount(Un, e);
      } catch {
      }
    switch (e.tag) {
      case 26:
        Dl || da(e, a), Ia(
          l,
          a,
          e
        ), e.memoizedState ? e.memoizedState.count-- : e.stateNode && !Dl && (e = e.stateNode, e.parentNode.removeChild(e));
        break;
      case 27:
        Dl || da(e, a), oi(e);
        var t = Ll, n = _a;
        nt(e.type) && (Ll = e.stateNode, _a = !1), Ia(
          l,
          a,
          e
        ), th(
          e.stateNode,
          e.type,
          e.memoizedProps
        ), Ll = t, _a = n;
        break;
      case 5:
        Dl || da(e, a), oi(e);
      case 6:
        if (e.tag === 6 && oi(e), t = Ll, n = _a, Ll = null, Ia(
          l,
          a,
          e
        ), Ll = t, _a = n, Ll !== null)
          if (_a)
            try {
              (Ll.nodeType === 9 ? Ll.body : Ll.nodeName === "HTML" ? Ll.ownerDocument.body : Ll).removeChild(e.stateNode), zl = !0;
            } catch (i) {
              Ul(
                e,
                a,
                i
              );
            }
          else
            try {
              Ll.removeChild(e.stateNode), zl = !0;
            } catch (i) {
              Ul(
                e,
                a,
                i
              );
            }
        break;
      case 18:
        Ll !== null && (_a ? (l = Ll, Xm(
          l.nodeType === 9 ? l.body : l.nodeName === "HTML" ? l.ownerDocument.body : l,
          e.stateNode
        ), Cn(l)) : Xm(Ll, e.stateNode));
        break;
      case 4:
        t = Ll, n = _a, Ll = e.stateNode.containerInfo, _a = !0, Ia(
          l,
          a,
          e
        ), Ll = t, _a = n;
        break;
      case 0:
      case 11:
      case 14:
      case 15:
        Fe(2, e, a), Dl || Fe(4, e, a), Ia(
          l,
          a,
          e
        );
        break;
      case 1:
        Dl || (da(e, a), t = e.stateNode, typeof t.componentWillUnmount == "function" && qd(
          e,
          a,
          t
        )), Ia(
          l,
          a,
          e
        );
        break;
      case 21:
        Ia(
          l,
          a,
          e
        );
        break;
      case 22:
        Dl = (t = Dl) || e.memoizedState !== null, Ia(
          l,
          a,
          e
        ), Dl = t;
        break;
      case 30:
        da(e, a), Ia(
          l,
          a,
          e
        );
        break;
      case 7:
        Dl || da(e, a), Ia(
          l,
          a,
          e
        );
        break;
      default:
        Ia(
          l,
          a,
          e
        );
    }
  }
  function lm(l, a) {
    if (a.memoizedState === null && (l = a.alternate, l !== null && (l = l.memoizedState, l !== null))) {
      l = l.dehydrated;
      try {
        Cn(l);
      } catch (e) {
        Ul(a, a.return, e);
      }
    }
  }
  function am(l, a) {
    if (a.memoizedState === null && (l = a.alternate, l !== null && (l = l.memoizedState, l !== null && (l = l.dehydrated, l !== null))))
      try {
        Cn(l);
      } catch (e) {
        Ul(a, a.return, e);
      }
  }
  function wg(l) {
    switch (l.tag) {
      case 31:
      case 13:
      case 19:
        var a = l.stateNode;
        return a === null && (a = l.stateNode = new $d()), a;
      case 22:
        return l = l.stateNode, a = l._retryCache, a === null && (a = l._retryCache = new $d()), a;
      default:
        throw Error(o(435, l.tag));
    }
  }
  function Ru(l, a) {
    var e = wg(l);
    a.forEach(function(t) {
      if (!e.has(t)) {
        e.add(t);
        var n = Lg.bind(null, l, t);
        t.then(n, n);
      }
    });
  }
  function xa(l, a, e) {
    var t = a.deletions;
    if (t !== null)
      for (var n = 0; n < t.length; n++) {
        var i = t[n], c = l, s = a, f = s;
        l: for (; f !== null; ) {
          switch (f.tag) {
            case 27:
              if (nt(f.type)) {
                Ll = f.stateNode, _a = !1;
                break l;
              }
              break;
            case 5:
              Ll = f.stateNode, _a = !1;
              break l;
            case 3:
            case 4:
              Ll = f.stateNode.containerInfo, _a = !0;
              break l;
          }
          f = f.return;
        }
        if (Ll === null) throw Error(o(160));
        Pd(c, s, i), Ll = null, _a = !1, c = i.alternate, c !== null && (c.return = null), i.return = null;
      }
    if (a.subtreeFlags & 13886)
      for (a = a.child; a !== null; )
        em(a, l, e), a = a.sibling;
  }
  var Pa = null;
  function em(l, a, e) {
    var t = l.alternate, n = l.flags;
    switch (l.tag) {
      case 0:
      case 11:
      case 14:
      case 15:
        if (n & 4 && (t = l.updateQueue, t = t !== null ? t.events : null, t !== null))
          for (var i = 0; i < t.length; i++) {
            var c = t[i];
            c.ref.impl = c.nextImpl;
          }
        xa(a, l, e), ba(l), n & 4 && (Fe(3, l, l.return), ri(3, l), Fe(5, l, l.return));
        break;
      case 1:
        xa(a, l, e), ba(l), n & 512 && (Dl || t === null || da(t, t.return)), n & 64 && ta && (l = l.updateQueue, l !== null && (a = l.callbacks, a !== null && (e = l.shared.hiddenCallbacks, l.shared.hiddenCallbacks = e === null ? a : e.concat(a))));
        break;
      case 26:
        if (i = Pa, xa(a, l, e), ba(l), n & 512 && (Dl || t === null || da(t, t.return)), n & 4)
          if (n = t !== null ? t.memoizedState : null, e = l.memoizedState, t === null)
            if (e === null)
              if (l.stateNode === null)
                if (ta)
                  l.stateNode = qm(
                    l.type,
                    l.memoizedProps,
                    a.containerInfo,
                    l
                  );
                else {
                  l: {
                    a = l.type, e = l.memoizedProps, n = i.ownerDocument || i;
                    a: switch (a) {
                      case "title":
                        t = n.getElementsByTagName("title")[0], (!t || t[Bn] || t[sa] || t.namespaceURI === "http://www.w3.org/2000/svg" || t.hasAttribute("itemprop")) && (t = n.createElement(a), n.head.insertBefore(
                          t,
                          n.querySelector("head > title")
                        )), ma(t, a, e), t[sa] = l, aa(t), a = t;
                        break l;
                      case "link":
                        if (i = rh(
                          "link",
                          "href",
                          n
                        ).get(a + (e.href || ""))) {
                          for (c = 0; c < i.length; c++)
                            if (t = i[c], t.getAttribute("href") === (e.href == null || e.href === "" ? null : e.href) && t.getAttribute("rel") === (e.rel == null ? null : e.rel) && t.getAttribute("title") === (e.title == null ? null : e.title) && t.getAttribute("crossorigin") === (e.crossOrigin == null ? null : e.crossOrigin)) {
                              i.splice(c, 1);
                              break a;
                            }
                        }
                        t = n.createElement(a), ma(t, a, e), n.head.appendChild(t);
                        break;
                      case "meta":
                        if (i = rh(
                          "meta",
                          "content",
                          n
                        ).get(a + (e.content || ""))) {
                          for (c = 0; c < i.length; c++)
                            if (t = i[c], t.getAttribute("content") === (e.content == null ? null : "" + e.content) && t.getAttribute("name") === (e.name == null ? null : e.name) && t.getAttribute("property") === (e.property == null ? null : e.property) && t.getAttribute("http-equiv") === (e.httpEquiv == null ? null : e.httpEquiv) && t.getAttribute("charset") === (e.charSet == null ? null : e.charSet)) {
                              i.splice(c, 1);
                              break a;
                            }
                        }
                        t = n.createElement(a), ma(t, a, e), n.head.appendChild(t);
                        break;
                      default:
                        throw Error(o(468, a));
                    }
                    t[sa] = l, aa(t), a = t;
                  }
                  l.stateNode = a;
                }
              else
                ta || Yr(i, l.type, l.stateNode);
            else
              l.stateNode = sh(
                i,
                e,
                l.memoizedProps
              );
          else
            n !== e ? (n === null ? (a = t.stateNode, a === null || Dl || a.parentNode.removeChild(a)) : n.count--, e === null ? ta || Yr(i, l.type, l.stateNode) : sh(i, e, l.memoizedProps)) : e === null && l.stateNode !== null && Ls(
              l,
              l.memoizedProps,
              t.memoizedProps
            );
        break;
      case 27:
        xa(a, l, e), ba(l), n & 512 && (Dl || t === null || da(t, t.return)), t !== null && n & 4 && Ls(
          l,
          l.memoizedProps,
          t.memoizedProps
        );
        break;
      case 5:
        if (i = de, de = !1, xa(a, l, e), de = i, ba(l), n & 512 && (Dl || t === null || da(t, t.return)), l.flags & 32) {
          a = l.stateNode;
          try {
            Vt(a, ""), zl = !0;
          } catch (N) {
            Ul(l, l.return, N);
          }
        }
        n & 4 && l.stateNode != null && (a = l.memoizedProps, Ls(
          l,
          a,
          t !== null ? t.memoizedProps : a
        )), n & 1024 && (Fs = !0);
        break;
      case 6:
        if (xa(a, l, e), ba(l), n & 4) {
          if (l.stateNode === null)
            throw Error(o(162));
          a = l.memoizedProps, e = l.stateNode;
          try {
            e.nodeValue = a, zl = !0;
          } catch (N) {
            Ul(l, l.return, N);
          }
        }
        break;
      case 3:
        if (zl = !1, Wu = null, i = Pa, Pa = bi(a.containerInfo), xa(a, l, e), Pa = i, ba(l), n & 4 && t !== null && t.memoizedState.isDehydrated)
          try {
            Cn(a.containerInfo);
          } catch (N) {
            Ul(l, l.return, N);
          }
        Fs && (Fs = !1, tm(l)), zl = !1;
        break;
      case 4:
        n = de, de = ta, t = jo(), i = Pa, Pa = bi(
          l.stateNode.containerInfo
        ), xa(a, l, e), ba(l), Pa = i, zl && fi && (Mu = !0), zl = t, de = n;
        break;
      case 12:
        xa(a, l, e), ba(l);
        break;
      case 31:
        xa(a, l, e), ba(l), n & 4 && (a = l.updateQueue, a !== null && (l.updateQueue = null, Ru(l, a)));
        break;
      case 13:
        xa(a, l, e), ba(l), l.child.flags & 8192 && l.memoizedState !== null != (t !== null && t.memoizedState !== null) && (Yu = Oa()), n & 4 && (a = l.updateQueue, a !== null && (l.updateQueue = null, Ru(l, a)));
        break;
      case 22:
        i = l.memoizedState !== null, c = t !== null && t.memoizedState !== null;
        var s = ta, f = Dl, p = de;
        ta = s || i, de = p || i, Dl = f || c, xa(a, l, e), Dl = f, de = p, ta = s, ba(l), n & 8192 && (a = l.stateNode, a._visibility = i ? a._visibility & -2 : a._visibility | 1, !i || t === null || c || ta || Dl || (a = c || Dl, e = ta, t = Dl, ta = i || ta, Dl = a, Ie(l, 2), ta = e, Dl = t), !i && de || Ps(l, i)), n & 4 && (a = l.updateQueue, a !== null && (e = a.retryQueue, e !== null && (a.retryQueue = null, Ru(l, e))));
        break;
      case 19:
        xa(a, l, e), ba(l), n & 4 && (a = l.updateQueue, a !== null && (l.updateQueue = null, Ru(l, a)));
        break;
      case 30:
        n & 512 && (Dl || t === null || da(t, t.return)), n = jo(), i = fi, c = (e & 335544064) === e, s = l.memoizedProps, fi = c && Se(
          s.default,
          s.update
        ) !== "none", xa(a, l, e), ba(l), c && t !== null && zl && (l.flags |= 4), fi = i, zl = n;
        break;
      case 21:
        break;
      case 7:
        n & 512 && (Dl || t === null || da(t, t.return)), t && t.stateNode !== null && (t.stateNode._fragmentFiber = l);
      default:
        xa(a, l, e), ba(l);
    }
  }
  function ba(l) {
    var a = l.flags;
    if (a & 2) {
      try {
        for (var e, t = l.return; t !== null; ) {
          if (Qd(t)) {
            e = t;
            break;
          }
          t = t.return;
        }
        t = null;
        for (var n = l.return; n !== null; ) {
          if (Qs(n)) {
            var i = n.stateNode;
            t === null ? t = [i] : t.push(i);
          }
          if (Gs(n)) break;
          n = n.return;
        }
        var c = t;
        if (e == null) throw Error(o(160));
        switch (e.tag) {
          case 27:
            var s = e.stateNode, f = Zs(l);
            Cu(
              l,
              f,
              s,
              c
            );
            break;
          case 5:
            var p = e.stateNode;
            e.flags & 32 && (Vt(p, ""), e.flags &= -33);
            var N = Zs(l);
            Cu(
              l,
              N,
              p,
              c
            );
            break;
          case 3:
          case 4:
            var z = e.stateNode.containerInfo, v = Zs(l);
            Vs(
              l,
              v,
              z,
              c
            );
            break;
          default:
            throw Error(o(161));
        }
      } catch (j) {
        Ul(l, l.return, j);
      }
      l.flags &= -3;
    }
    a & 4096 && (l.flags &= -4097);
  }
  function tm(l) {
    if (l.subtreeFlags & 1024)
      for (l = l.child; l !== null; ) {
        var a = l;
        tm(a), a.tag === 5 && a.flags & 1024 && (a = a.stateNode, On = !0, a.reset(), On = !1), l = l.sibling;
      }
  }
  function fn(l, a) {
    if (a.subtreeFlags & 9270)
      for (a = a.child; a !== null; )
        nm(a, l), a = a.sibling;
    else kd(a);
  }
  function nm(l, a) {
    var e = l.alternate;
    if (e === null) Ks(l, !1);
    else
      switch (l.tag) {
        case 3:
          if (Is = me = !1, Zd(), fn(a, l), !me && !Mu) {
            if (l = oe, l !== null)
              for (var t = 0; t < l.length; t += 3) {
                e = l[t];
                var n = l[t + 1];
                Vm(e, l[t + 2]), e = e.ownerDocument.documentElement, e !== null && e.animate(
                  { opacity: [0, 0], pointerEvents: ["none", "none"] },
                  {
                    duration: 0,
                    fill: "forwards",
                    pseudoElement: "::view-transition-group(" + n + ")"
                  }
                );
              }
            l = a.containerInfo, l = l.nodeType === 9 ? l.documentElement : l.ownerDocument.documentElement, l !== null && l.style.viewTransitionName === "" && (l.style.viewTransitionName = "none", l.animate(
              { opacity: [0, 0], pointerEvents: ["none", "none"] },
              {
                duration: 0,
                fill: "forwards",
                pseudoElement: "::view-transition-group(root)"
              }
            ), l.animate(
              { width: [0, 0], height: [0, 0] },
              {
                duration: 0,
                fill: "forwards",
                pseudoElement: "::view-transition"
              }
            )), Is = !0;
          }
          oe = null;
          break;
        case 5:
          fn(a, l);
          break;
        case 4:
          t = me, me = !1, fn(a, l), me && (Mu = !0), me = t;
          break;
        case 22:
          l.memoizedState === null && (e.memoizedState !== null ? Ks(l, !1) : fn(a, l));
          break;
        case 30:
          t = me, n = Zd(), me = !1, fn(a, l), me && (l.flags |= 4);
          var i = l.memoizedProps, c = l.stateNode;
          a = be(i, c), c = be(e.memoizedProps, c);
          var s = Se(i.default, i.update);
          s === "none" ? a = !1 : (i = e.memoizedState, e.memoizedState = null, e = l.child, Na = 0, a = Ws(
            l,
            e,
            a,
            c,
            s,
            i,
            !0
          ), Na !== (i === null ? 0 : i.length) && (l.flags |= 32)), (l.flags & 4) !== 0 && a ? (yn(
            l,
            l.memoizedProps.onUpdate
          ), oe = n) : n !== null && (n.push.apply(n, oe), oe = n), me = (l.flags & 32) !== 0 ? !0 : t;
          break;
        default:
          fn(a, l);
      }
  }
  function he(l, a) {
    if (a.subtreeFlags & 8772)
      for (a = a.child; a !== null; )
        Wd(l, a.alternate, a), a = a.sibling;
  }
  function Ie(l, a) {
    for (l = l.child; l !== null; ) {
      var e = l, t = a;
      switch (e.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          Fe(4, e, e.return), Ie(
            e,
            t
          );
          break;
        case 1:
          da(e, e.return);
          var n = e.stateNode;
          typeof n.componentWillUnmount == "function" && qd(
            e,
            e.return,
            n
          ), Ie(
            e,
            t
          );
          break;
        case 27:
          (t & 2) !== 0 && th(
            e.stateNode,
            e.type,
            e.memoizedProps
          );
        case 5:
          da(e, e.return), e.tag !== 5 && e.tag !== 27 || oi(e), Ie(
            e,
            t
          );
          break;
        case 6:
          oi(e);
          break;
        case 26:
          da(e, e.return), n = e.stateNode, e.memoizedState !== null || n === null || Dl || n.parentNode.removeChild(n), Ie(
            e,
            t
          );
          break;
        case 22:
          e.memoizedState === null && Ie(
            e,
            t
          );
          break;
        case 30:
          da(e, e.return), Ie(
            e,
            t
          );
          break;
        case 7:
          da(e, e.return);
        default:
          Ie(
            e,
            t
          );
      }
      l = l.sibling;
    }
  }
  function le(l, a, e) {
    for (e = (a.subtreeFlags & 8772) !== 0 ? e : e & -2, a = a.child; a !== null; ) {
      var t = a.alternate, n = l, i = a, c = i.flags, s = (e & 1) !== 0;
      switch (i.tag) {
        case 0:
        case 11:
        case 15:
          le(
            n,
            i,
            e
          ), ri(4, i);
          break;
        case 1:
          if (le(
            n,
            i,
            e
          ), t = i, n = t.stateNode, typeof n.componentDidMount == "function")
            try {
              n.componentDidMount();
            } catch (N) {
              Ul(t, t.return, N);
            }
          if (t = i, n = t.updateQueue, n !== null) {
            var f = t.stateNode;
            try {
              var p = n.shared.hiddenCallbacks;
              if (p !== null)
                for (n.shared.hiddenCallbacks = null, n = 0; n < p.length; n++)
                  Ef(p[n], f);
            } catch (N) {
              Ul(t, t.return, N);
            }
          }
          s && c & 64 && Yd(i), re(i, i.return);
          break;
        case 27:
          (e & 2) !== 0 && Xd(i);
        case 5:
          i.tag !== 5 && i.tag !== 27 || Gd(i), le(
            n,
            i,
            e
          ), s && t === null && c & 4 && Xs(i), re(i, i.return);
          break;
        case 6:
          Gd(i);
          break;
        case 26:
          f = i.stateNode, i.memoizedState !== null || f === null || ta || Yr(
            bi(f.ownerDocument),
            i.type,
            f
          ), le(
            n,
            i,
            e
          ), s && t === null && c & 4 && Xs(i), re(i, i.return);
          break;
        case 12:
          le(
            n,
            i,
            e
          );
          break;
        case 31:
          le(
            n,
            i,
            e
          ), s && c & 4 && lm(n, i);
          break;
        case 13:
          le(
            n,
            i,
            e
          ), s && c & 4 && am(n, i);
          break;
        case 22:
          i.memoizedState === null && le(
            n,
            i,
            e
          ), re(i, i.return);
          break;
        case 30:
          le(
            n,
            i,
            e
          ), re(i, i.return);
          break;
        case 7:
          re(i, i.return);
        default:
          le(
            n,
            i,
            e
          );
      }
      a = a.sibling;
    }
  }
  function ar(l, a) {
    var e = null;
    l !== null && l.memoizedState !== null && l.memoizedState.cachePool !== null && (e = l.memoizedState.cachePool.pool), l = null, a.memoizedState !== null && a.memoizedState.cachePool !== null && (l = a.memoizedState.cachePool.pool), l !== e && (l != null && l.refCount++, e != null && Wn(e));
  }
  function er(l, a) {
    l = null, a.alternate !== null && (l = a.alternate.memoizedState.cache), a = a.memoizedState.cache, a !== l && (a.refCount++, l != null && Wn(l));
  }
  function Va(l, a, e, t) {
    var n = (e & 335544064) === e;
    if (a.subtreeFlags & (n ? 10262 : 10256))
      for (a = a.child; a !== null; )
        im(
          l,
          a,
          e,
          t
        ), a = a.sibling;
    else n && Jd(a);
  }
  function im(l, a, e, t) {
    var n = (e & 335544064) === e;
    n && a.alternate === null && a.return !== null && a.return.alternate !== null && Du(a);
    var i = a.flags;
    switch (a.tag) {
      case 0:
      case 11:
      case 15:
        Va(
          l,
          a,
          e,
          t
        ), i & 2048 && ri(9, a);
        break;
      case 1:
        Va(
          l,
          a,
          e,
          t
        );
        break;
      case 3:
        Va(
          l,
          a,
          e,
          t
        ), n && Is && (l = l.containerInfo, l = l.nodeType === 9 ? l.body : l.nodeName === "HTML" ? l.ownerDocument.body : l, l.style.viewTransitionName === "root" && (l.style.viewTransitionName = ""), l = l.ownerDocument.documentElement, l !== null && l.style.viewTransitionName === "none" && (l.style.viewTransitionName = "")), i & 2048 && (i = null, a.alternate !== null && (i = a.alternate.memoizedState.cache), a = a.memoizedState.cache, a !== i && (a.refCount++, i != null && Wn(i)));
        break;
      case 12:
        if (i & 2048) {
          Va(
            l,
            a,
            e,
            t
          ), i = a.stateNode;
          try {
            var c = a.memoizedProps, s = c.id, f = c.onPostCommit;
            typeof f == "function" && f(
              s,
              a.alternate === null ? "mount" : "update",
              i.passiveEffectDuration,
              -0
            );
          } catch (p) {
            Ul(a, a.return, p);
          }
        } else
          Va(
            l,
            a,
            e,
            t
          );
        break;
      case 31:
        Va(
          l,
          a,
          e,
          t
        );
        break;
      case 13:
        Va(
          l,
          a,
          e,
          t
        );
        break;
      case 23:
        break;
      case 22:
        c = a.stateNode, s = a.alternate, a.memoizedState !== null ? (n && s !== null && s.memoizedState === null && Du(s), c._visibility & 2 ? Va(
          l,
          a,
          e,
          t
        ) : di(
          l,
          a
        )) : (n && s !== null && s.memoizedState !== null && Du(a), c._visibility & 2 ? Va(
          l,
          a,
          e,
          t
        ) : (c._visibility |= 2, dn(
          l,
          a,
          e,
          t,
          (a.subtreeFlags & 10256) !== 0 || !1
        ))), i & 2048 && ar(s, a);
        break;
      case 24:
        Va(
          l,
          a,
          e,
          t
        ), i & 2048 && er(a.alternate, a);
        break;
      case 30:
        n && (i = a.alternate, i !== null && (fe(i.child, !0), fe(a.child, !0))), Va(
          l,
          a,
          e,
          t
        );
        break;
      default:
        Va(
          l,
          a,
          e,
          t
        );
    }
  }
  function dn(l, a, e, t, n) {
    for (n = n && ((a.subtreeFlags & 10256) !== 0 || !1), a = a.child; a !== null; ) {
      var i = l, c = a, s = e, f = t, p = c.flags;
      switch (c.tag) {
        case 0:
        case 11:
        case 15:
          dn(
            i,
            c,
            s,
            f,
            n
          ), ri(8, c);
          break;
        case 23:
          break;
        case 22:
          var N = c.stateNode;
          c.memoizedState !== null ? N._visibility & 2 ? dn(
            i,
            c,
            s,
            f,
            n
          ) : di(
            i,
            c
          ) : (N._visibility |= 2, dn(
            i,
            c,
            s,
            f,
            n
          )), n && p & 2048 && ar(
            c.alternate,
            c
          );
          break;
        case 24:
          dn(
            i,
            c,
            s,
            f,
            n
          ), n && p & 2048 && er(c.alternate, c);
          break;
        default:
          dn(
            i,
            c,
            s,
            f,
            n
          );
      }
      a = a.sibling;
    }
  }
  function di(l, a) {
    if (a.subtreeFlags & 10256)
      for (a = a.child; a !== null; ) {
        var e = l, t = a, n = t.flags;
        switch (t.tag) {
          case 22:
            di(e, t), n & 2048 && ar(
              t.alternate,
              t
            );
            break;
          case 24:
            di(e, t), n & 2048 && er(t.alternate, t);
            break;
          default:
            di(e, t);
        }
        a = a.sibling;
      }
  }
  var At = 8192;
  function wt(l, a, e) {
    if (l.subtreeFlags & At)
      for (l = l.child; l !== null; )
        um(
          l,
          a,
          e
        ), l = l.sibling;
  }
  function um(l, a, e) {
    switch (l.tag) {
      case 26:
        wt(
          l,
          a,
          e
        ), l.flags & At && (l.memoizedState !== null ? B0(
          e,
          Pa,
          l.memoizedState,
          l.memoizedProps
        ) : (l = l.stateNode, (a & 335544128) === a && mh(e, l)));
        break;
      case 5:
        wt(
          l,
          a,
          e
        ), l.flags & At && (l = l.stateNode, (a & 335544128) === a && mh(e, l));
        break;
      case 3:
      case 4:
        var t = Pa;
        Pa = bi(l.stateNode.containerInfo), wt(
          l,
          a,
          e
        ), Pa = t;
        break;
      case 22:
        l.memoizedState === null && (t = l.alternate, t !== null && t.memoizedState !== null ? (t = At, At = 16777216, wt(
          l,
          a,
          e
        ), At = t) : wt(
          l,
          a,
          e
        ));
        break;
      case 30:
        if ((l.flags & At) !== 0 && (t = l.memoizedProps.name, t != null && t !== "auto")) {
          var n = l.stateNode;
          n.paired = null, Ua === null && (Ua = /* @__PURE__ */ new Map()), Ua.set(t, n);
        }
        wt(
          l,
          a,
          e
        );
        break;
      default:
        wt(
          l,
          a,
          e
        );
    }
  }
  function cm(l) {
    var a = l.alternate;
    if (a !== null && (l = a.child, l !== null)) {
      a.child = null;
      do
        a = l.sibling, l.sibling = null, l = a;
      while (l !== null);
    }
  }
  function mi(l) {
    var a = l.deletions;
    if ((l.flags & 16) !== 0) {
      if (a !== null)
        for (var e = 0; e < a.length; e++) {
          var t = a[e];
          na = t, rm(
            t,
            l
          );
        }
      cm(l);
    }
    if (l.subtreeFlags & 10256)
      for (l = l.child; l !== null; )
        sm(l), l = l.sibling;
  }
  function sm(l) {
    switch (l.tag) {
      case 0:
      case 11:
      case 15:
        mi(l), l.flags & 2048 && Fe(9, l, l.return);
        break;
      case 3:
        mi(l);
        break;
      case 12:
        mi(l);
        break;
      case 22:
        var a = l.stateNode;
        l.memoizedState !== null && a._visibility & 2 && (l.return === null || l.return.tag !== 13) ? (a._visibility &= -3, Hu(l)) : mi(l);
        break;
      default:
        mi(l);
    }
  }
  function Hu(l) {
    var a = l.deletions;
    if ((l.flags & 16) !== 0) {
      if (a !== null)
        for (var e = 0; e < a.length; e++) {
          var t = a[e];
          na = t, rm(
            t,
            l
          );
        }
      cm(l);
    }
    for (l = l.child; l !== null; ) {
      switch (a = l, a.tag) {
        case 0:
        case 11:
        case 15:
          Fe(8, a, a.return), Hu(a);
          break;
        case 22:
          e = a.stateNode, e._visibility & 2 && (e._visibility &= -3, Hu(a));
          break;
        default:
          Hu(a);
      }
      l = l.sibling;
    }
  }
  function rm(l, a) {
    for (; na !== null; ) {
      var e = na;
      switch (e.tag) {
        case 0:
        case 11:
        case 15:
          Fe(8, e, a);
          break;
        case 23:
        case 22:
          if (e.memoizedState !== null && e.memoizedState.cachePool !== null) {
            var t = e.memoizedState.cachePool.pool;
            t != null && t.refCount++;
          }
          break;
        case 24:
          Wn(e.memoizedState.cache);
      }
      if (t = e.child, t !== null) t.return = e, na = t;
      else
        l: for (e = l; na !== null; ) {
          t = na;
          var n = t.sibling, i = t.return;
          if (Id(t), t === e) {
            na = null;
            break l;
          }
          if (n !== null) {
            n.return = i, na = n;
            break l;
          }
          na = i;
        }
    }
  }
  var Dg = {
    getCacheForType: function(l) {
      var a = ra($l), e = a.data.get(l);
      return e === void 0 && (e = l(), a.data.set(l, e)), e;
    },
    cacheSignal: function() {
      return ra($l).controller.signal;
    }
  }, Mg = typeof WeakMap == "function" ? WeakMap : Map, Al = 0, Bl = null, hl = null, pl = 0, Ml = 0, Ra = null, Pe = !1, mn = !1, tr = !1, Ae = 0, Jl = 0, lt = 0, Dt = 0, Bu = 0, Ha = 0, hn = 0, hi = null, Ta = null, nr = !1, Yu = 0, om = 0, qu = 1 / 0, Gu = null, at = null, Zl = 0, ae = null, Mt = null, ve = 0, ir = 0, ur = null, fm = null, vn = null, gn = null, pn = null, vi = 0, Qu = null;
  function Ba() {
    return (Al & 2) !== 0 && pl !== 0 ? pl & -pl : k.T !== null ? gr() : mo();
  }
  function dm() {
    if (Ha === 0)
      if ((pl & 536870912) === 0 || fl) {
        var l = Ri;
        Ri <<= 1, (Ri & 3932160) === 0 && (Ri = 262144), Ha = l;
      } else Ha = 536870912;
    return l = oa.current, l !== null && (l.flags |= 32), Ha;
  }
  function yn(l, a) {
    if (a != null) {
      var e = l.stateNode, t = e.ref;
      t === null && (t = e.ref = Km(
        be(l.memoizedProps, e)
      )), gn === null && (gn = []), gn.push(a.bind(null, t));
    }
  }
  function Ea(l, a, e) {
    (l === Bl && (Ml === 2 || Ml === 9) || l.cancelPendingCommit !== null) && (xn(l, 0), et(
      l,
      pl,
      Ha,
      !1
    )), Hn(l, e), ((Al & 2) === 0 || l !== Bl) && (l === Bl && ((Al & 2) === 0 && (Dt |= e), Jl === 4 && et(
      l,
      pl,
      Ha,
      !1
    )), ge(l));
  }
  function mm(l, a, e) {
    if ((Al & 6) !== 0) throw Error(o(327));
    var t = !e && (a & 127) === 0 && (a & l.expiredLanes) === 0 || Rn(l, a), n = t ? Hg(l, a) : sr(l, a, !0), i = t;
    do {
      if (n === 0) {
        mn && !t && et(l, a, 0, !1);
        break;
      } else {
        if (e = l.current.alternate, i && !Ug(e)) {
          n = sr(l, a, !1), i = !1;
          continue;
        }
        if (n === 2) {
          if (i = a, l.errorRecoveryDisabledLanes & i)
            var c = 0;
          else
            c = l.pendingLanes & -536870913, c = c !== 0 ? c : c & 536870912 ? 536870912 : 0;
          if (c !== 0) {
            a = c;
            l: {
              var s = l;
              n = hi;
              var f = s.current.memoizedState.isDehydrated;
              if (f && (xn(s, c).flags |= 256), c = sr(
                s,
                c,
                !1
              ), c !== 2 && c !== 6) {
                if (tr && !f) {
                  s.errorRecoveryDisabledLanes |= i, Dt |= i, n = 4;
                  break l;
                }
                i = Ta, Ta = n, i !== null && (Ta === null ? Ta = i : Ta.push.apply(
                  Ta,
                  i
                ));
              }
              n = c;
            }
            if (i = !1, n !== 2) continue;
          }
        }
        if (n === 1) {
          xn(l, 0), et(l, a, 0, !0);
          break;
        }
        l: {
          switch (t = l, i = n, i) {
            case 0:
            case 1:
              throw Error(o(345));
            case 4:
              if ((a & 4194048) !== a && (a & 62914560) !== a)
                break;
            case 6:
              et(
                t,
                a,
                Ha,
                !Pe
              );
              break l;
            case 2:
              Ta = null;
              break;
            case 3:
            case 5:
              break;
            default:
              throw Error(o(329));
          }
          if ((a & 62914560) === a && (n = Yu + 300 - Oa(), 10 < n)) {
            if (et(
              t,
              a,
              Ha,
              !Pe
            ), Bi(t, 0, !0) !== 0) break l;
            ve = a, t.timeoutHandle = zr(
              hm.bind(
                null,
                t,
                e,
                Ta,
                Gu,
                nr,
                a,
                Ha,
                Dt,
                hn,
                Pe,
                i,
                "Throttled",
                -0,
                0
              ),
              n
            );
            break l;
          }
          hm(
            t,
            e,
            Ta,
            Gu,
            nr,
            a,
            Ha,
            Dt,
            hn,
            Pe,
            i,
            null,
            -0,
            0
          );
        }
      }
      break;
    } while (!0);
    ge(l);
  }
  function hm(l, a, e, t, n, i, c, s, f, p, N, z, v, j) {
    l.timeoutHandle = -1;
    var G = a.subtreeFlags, J = (i & 335544064) === i;
    if (z = null, (J || G & 8192 || (G & 16785408) === 16785408) && (z = {
      stylesheets: null,
      count: 0,
      imgCount: 0,
      imgBytes: 0,
      suspenseyImages: [],
      waitingForImages: !0,
      waitingForViewTransition: !1,
      unsuspend: ue
    }, Ua = null, um(
      a,
      i,
      z
    ), J && (G = z, J = l.containerInfo, J = (J.nodeType === 9 ? J : J.ownerDocument).__reactViewTransition, J != null && (G.count++, G.waitingForViewTransition = !0, G = Ni.bind(G), J.finished.then(G, G))), G = (i & 62914560) === i ? Yu - Oa() : (i & 4194048) === i ? om - Oa() : 0, G = Y0(
      z,
      G
    ), G !== null)) {
      ve = i, l.cancelPendingCommit = G(
        jm.bind(
          null,
          l,
          a,
          i,
          e,
          t,
          n,
          c,
          s,
          f,
          p,
          N,
          z,
          null,
          v,
          j
        )
      ), et(l, i, c, !p);
      return;
    }
    jm(
      l,
      a,
      i,
      e,
      t,
      n,
      c,
      s,
      f,
      p,
      N,
      z
    );
  }
  function Ug(l) {
    for (var a = l; ; ) {
      var e = a.tag;
      if ((e === 0 || e === 11 || e === 15) && a.flags & 16384 && (e = a.updateQueue, e !== null && (e = e.stores, e !== null)))
        for (var t = 0; t < e.length; t++) {
          var n = e[t], i = n.getSnapshot;
          n = n.value;
          try {
            if (!Da(i(), n)) return !1;
          } catch {
            return !1;
          }
        }
      if (e = a.child, a.subtreeFlags & 16384 && e !== null)
        e.return = a, a = e;
      else {
        if (a === l) break;
        for (; a.sibling === null; ) {
          if (a.return === null || a.return === l) return !0;
          a = a.return;
        }
        a.sibling.return = a.return, a = a.sibling;
      }
    }
    return !0;
  }
  function et(l, a, e, t) {
    a = co(l, a), a &= ~Bu, a &= ~Dt, l.suspendedLanes |= a, l.pingedLanes &= ~a, t && (l.warmLanes |= a), t = l.expirationTimes;
    for (var n = a; 0 < n; ) {
      var i = 31 - Aa(n), c = 1 << i;
      t[i] = -1, n &= ~c;
    }
    e !== 0 && ro(l, e, a);
  }
  function Xu() {
    return (Al & 6) === 0 ? (gi(0), !1) : !0;
  }
  function cr() {
    if (hl !== null) {
      if (Ml === 0)
        var l = hl.return;
      else
        l = hl, _e = bt = null, vs(l), nn = null, Pn = 0, l = hl;
      for (; l !== null; )
        Bd(l.alternate, l), l = l.return;
      hl = null;
    }
  }
  function xn(l, a) {
    var e = l.timeoutHandle;
    return e !== -1 && (l.timeoutHandle = -1, n0(e)), e = l.cancelPendingCommit, e !== null && (l.cancelPendingCommit = null, e()), ve = 0, cr(), Bl = l, hl = e = je(l.current, null), pl = a, Ml = 0, Ra = null, Pe = !1, mn = Rn(l, a), tr = !1, hn = Ha = Bu = Dt = lt = Jl = 0, Ta = hi = null, nr = !1, Ae = co(l, a), Wi(), e;
  }
  function vm(l, a) {
    cl = null, k.H = Su, a === tn || a === cu ? (a = jf(), Ml = 3) : a === es ? (a = jf(), Ml = 4) : Ml = a === As ? 8 : a !== null && typeof a == "object" && typeof a.then == "function" ? 6 : 1, Ra = a, hl === null && (Jl = 1, ju(
      l,
      Qa(a, l.current)
    ));
  }
  function gm() {
    var l = oa.current;
    return l === null ? !0 : (pl & 4194048) === pl ? ga === null : (pl & 62914560) === pl || (pl & 536870912) !== 0 ? l === ga : !1;
  }
  function pm() {
    var l = k.H;
    return k.H = Su, l === null ? Su : l;
  }
  function ym() {
    var l = k.A;
    return k.A = Dg, l;
  }
  function Lu() {
    Jl = 4, Pe || (pl & 4194048) !== pl && oa.current !== null || (mn = !0), (lt & 134217727) === 0 && (Dt & 134217727) === 0 || Bl === null || et(
      Bl,
      pl,
      Ha,
      !1
    );
  }
  function sr(l, a, e) {
    var t = Al;
    Al |= 2;
    var n = pm(), i = ym();
    (Bl !== l || pl !== a) && (Gu = null, xn(l, a)), a = !1;
    var c = Jl;
    l: do
      try {
        if (Ml !== 0 && hl !== null) {
          var s = hl, f = Ra;
          switch (Ml) {
            case 8:
              cr(), c = 6;
              break l;
            case 3:
            case 2:
            case 9:
            case 6:
              oa.current === null && (a = !0);
              var p = Ml;
              if (Ml = 0, Ra = null, bn(l, s, f, p), e && mn) {
                c = 0;
                break l;
              }
              break;
            default:
              p = Ml, Ml = 0, Ra = null, bn(l, s, f, p);
          }
        }
        Rg(), c = Jl;
        break;
      } catch (N) {
        vm(l, N);
      }
    while (!0);
    return a && l.shellSuspendCounter++, _e = bt = null, Al = t, k.H = n, k.A = i, hl === null && (Bl = null, pl = 0, Wi()), c;
  }
  function Rg() {
    for (; hl !== null; ) xm(hl);
  }
  function Hg(l, a) {
    var e = Al;
    Al |= 2;
    var t = pm(), n = ym();
    Bl !== l || pl !== a ? (Gu = null, qu = Oa() + 500, xn(l, a)) : mn = Rn(
      l,
      a
    );
    l: do
      try {
        if (Ml !== 0 && hl !== null) {
          a = hl;
          var i = Ra;
          a: switch (Ml) {
            case 1:
              Ml = 0, Ra = null, bn(l, a, i, 1);
              break;
            case 2:
            case 9:
              if (bf(i)) {
                Ml = 0, Ra = null, bm(a);
                break;
              }
              a = function() {
                Ml !== 2 && Ml !== 9 || Bl !== l || (Ml = 7), ge(l);
              }, i.then(a, a);
              break l;
            case 3:
              Ml = 7;
              break l;
            case 4:
              Ml = 5;
              break l;
            case 7:
              bf(i) ? (Ml = 0, Ra = null, bm(a)) : (Ml = 0, Ra = null, bn(l, a, i, 7));
              break;
            case 5:
              var c = null;
              switch (hl.tag) {
                case 26:
                  c = hl.memoizedState;
                case 5:
                case 27:
                  var s = hl;
                  if (c ? fh(c) : s.stateNode.complete) {
                    Ml = 0, Ra = null;
                    var f = s.sibling;
                    if (f !== null) hl = f;
                    else {
                      var p = s.return;
                      p !== null ? (hl = p, Zu(p)) : hl = null;
                    }
                    break a;
                  }
              }
              Ml = 0, Ra = null, bn(l, a, i, 5);
              break;
            case 6:
              Ml = 0, Ra = null, bn(l, a, i, 6);
              break;
            case 8:
              cr(), Jl = 6;
              break l;
            default:
              throw Error(o(462));
          }
        }
        Bg();
        break;
      } catch (N) {
        vm(l, N);
      }
    while (!0);
    return _e = bt = null, k.H = t, k.A = n, Al = e, hl !== null ? 0 : (Bl = null, pl = 0, Wi(), Jl);
  }
  function Bg() {
    for (; hl !== null && !lv(); )
      xm(hl);
  }
  function xm(l) {
    var a = Rd(l.alternate, l, Ae);
    l.memoizedProps = l.pendingProps, a === null ? Zu(l) : hl = a;
  }
  function bm(l) {
    var a = l, e = a.alternate;
    switch (a.tag) {
      case 15:
      case 0:
        a = Od(
          e,
          a,
          a.pendingProps,
          a.type,
          void 0,
          pl
        );
        break;
      case 11:
        a = Od(
          e,
          a,
          a.pendingProps,
          a.type.render,
          a.ref,
          pl
        );
        break;
      case 5:
        vs(a);
        var t = a;
        t === ea && (fl ? (eu(t), t.tag === 5 && t.stateNode != null && (ql = t.stateNode)) : (eu(t), fl = !0));
      default:
        Bd(e, a), a = hl = rf(a, Ae), a = Rd(e, a, Ae);
    }
    l.memoizedProps = l.pendingProps, a === null ? Zu(l) : hl = a;
  }
  function bn(l, a, e, t) {
    _e = bt = null, vs(a), nn = null, Pn = 0;
    var n = a.return;
    try {
      if (_g(
        l,
        n,
        a,
        e,
        pl
      )) {
        Jl = 1, ju(
          l,
          Qa(e, l.current)
        ), hl = null;
        return;
      }
    } catch (i) {
      if (n !== null) throw hl = n, i;
      Jl = 1, ju(
        l,
        Qa(e, l.current)
      ), hl = null;
      return;
    }
    a.flags & 32768 ? (fl || t === 1 ? l = !0 : mn || (pl & 536870912) !== 0 ? l = !1 : (Pe = l = !0, (t === 2 || t === 9 || t === 3 || t === 6) && (t = oa.current, t !== null && t.tag === 13 && (t.flags |= 16384))), Sm(a, l)) : Zu(a);
  }
  function Zu(l) {
    var a = l;
    do {
      if ((a.flags & 32768) !== 0) {
        Sm(
          a,
          Pe
        );
        return;
      }
      l = a.return;
      var e = Og(
        a.alternate,
        a,
        Ae
      );
      if (e !== null) {
        hl = e;
        return;
      }
      if (a = a.sibling, a !== null) {
        hl = a;
        return;
      }
      hl = a = l;
    } while (a !== null);
    Jl === 0 && (Jl = 5);
  }
  function Sm(l, a) {
    do {
      var e = Cg(l.alternate, l);
      if (e !== null) {
        e.flags &= 32767, hl = e;
        return;
      }
      if (e = l.return, e !== null && (e.flags |= 32768, e.subtreeFlags = 0, e.deletions = null), !a && (l = l.sibling, l !== null)) {
        hl = l;
        return;
      }
      hl = l = e;
    } while (l !== null);
    Jl = 6, hl = null;
  }
  function jm(l, a, e, t, n, i, c, s, f, p, N, z) {
    l.cancelPendingCommit = null;
    do
      Vu();
    while (Zl !== 0);
    if ((Al & 6) !== 0) throw Error(o(327));
    if (a !== null) {
      if (a === l.current) throw Error(o(177));
      l === Bl && (hl = Bl = null, pl = 0), Mt = a, ae = l, ve = e, ur = n, fm = t, Yg(
        l,
        a,
        e,
        c,
        s,
        f,
        z
      );
    }
  }
  function Yg(l, a, e, t, n, i, c) {
    var s = a.lanes | a.childLanes;
    if (ir = s, s |= Lc, ov(
      l,
      e,
      s,
      t,
      n,
      i
    ), gn = null, (e & 335544064) === e ? (pn = dg(l), t = 10262) : (pn = null, t = 10256), (a.subtreeFlags & t) !== 0 || (a.flags & t) !== 0 ? (l.callbackNode = null, l.callbackPriority = 0, Zg(Mi, function() {
      return dr(), null;
    })) : (l.callbackNode = null, l.callbackPriority = 0), Au = !1, t = (a.flags & 13878) !== 0, (a.subtreeFlags & 13878) !== 0 || t) {
      t = k.T, k.T = null, n = ll.p, ll.p = 2, i = Al, Al |= 4;
      try {
        Ag(l, a, e);
      } finally {
        Al = i, ll.p = n, k.T = t;
      }
    }
    Zl = 1, Au ? vn = o0(
      c,
      l.containerInfo,
      pn,
      rr,
      or,
      Gg,
      fr,
      dr,
      qg
    ) : (rr(), or(), fr());
  }
  function qg(l) {
    if (Zl !== 0) {
      var a = ae.onRecoverableError;
      a(l, { componentStack: null });
    }
  }
  function Gg() {
    Zl === 3 && (Zl = 0, nm(Mt, ae), Zl = 4);
  }
  function rr() {
    if (Zl === 1) {
      Zl = 0;
      var l = ae, a = Mt, e = ve, t = (a.flags & 13878) !== 0;
      if ((a.subtreeFlags & 13878) !== 0 || t) {
        t = k.T, k.T = null;
        var n = ll.p;
        ll.p = 2;
        var i = Al;
        Al |= 4;
        try {
          fi = Mu = !1, em(a, l, e), e = _r;
          var c = Io(l.containerInfo), s = e.focusedElem, f = e.selectionRange;
          if (c !== s && s && s.ownerDocument && Fo(
            s.ownerDocument.documentElement,
            s
          )) {
            if (f !== null && Yc(s)) {
              var p = f.start, N = f.end;
              if (N === void 0 && (N = p), "selectionStart" in s)
                s.selectionStart = p, s.selectionEnd = Math.min(
                  N,
                  s.value.length
                );
              else {
                var z = s.ownerDocument || document, v = z && z.defaultView || window;
                if (v.getSelection) {
                  var j = v.getSelection(), G = s.textContent.length, J = Math.min(f.start, G), sl = f.end === void 0 ? J : Math.min(f.end, G);
                  !j.extend && J > sl && (c = sl, sl = J, J = c);
                  var g = Wo(
                    s,
                    J
                  ), m = Wo(
                    s,
                    sl
                  );
                  if (g && m && (j.rangeCount !== 1 || j.anchorNode !== g.node || j.anchorOffset !== g.offset || j.focusNode !== m.node || j.focusOffset !== m.offset)) {
                    var S = z.createRange();
                    S.setStart(g.node, g.offset), j.removeAllRanges(), J > sl ? (j.addRange(S), j.extend(m.node, m.offset)) : (S.setEnd(m.node, m.offset), j.addRange(S));
                  }
                }
              }
            }
            for (z = [], j = s; j = j.parentNode; )
              j.nodeType === 1 && z.push({
                element: j,
                left: j.scrollLeft,
                top: j.scrollTop
              });
            for (typeof s.focus == "function" && s.focus(), s = 0; s < z.length; s++) {
              var E = z[s];
              E.element.scrollLeft = E.left, E.element.scrollTop = E.top;
            }
          }
          On = !!Nr, _r = Nr = null;
        } finally {
          Al = i, ll.p = n, k.T = t;
        }
      }
      l.current = a, Zl = 2;
    }
  }
  function or() {
    if (Zl === 2) {
      Zl = 0;
      var l = ae, a = Mt, e = (a.flags & 8772) !== 0;
      if ((a.subtreeFlags & 8772) !== 0 || e) {
        e = k.T, k.T = null;
        var t = ll.p;
        ll.p = 2;
        var n = Al;
        Al |= 4;
        try {
          Wd(l, a.alternate, a);
        } finally {
          Al = n, ll.p = t, k.T = e;
        }
      }
      Zl = 3;
    }
  }
  function fr() {
    if (Zl === 4 || Zl === 3) {
      Zl = 0;
      var l = vn;
      vn = null, av();
      var a = ae, e = Mt, t = ve, n = fm, i = (t & 335544064) === t ? 10262 : 10256;
      if ((e.subtreeFlags & i) !== 0 || (e.flags & i) !== 0 ? Zl = 5 : (Zl = 0, Mt = ae = null, Nm(a, a.pendingLanes)), i = a.pendingLanes, i === 0 && (at = null), bc(t), e = e.stateNode, Ca && typeof Ca.onCommitFiberRoot == "function")
        try {
          Ca.onCommitFiberRoot(
            Un,
            e,
            void 0,
            (e.current.flags & 128) === 128
          );
        } catch {
        }
      if (n !== null) {
        e = k.T, i = ll.p, ll.p = 2, k.T = null;
        try {
          for (var c = a.onRecoverableError, s = 0; s < n.length; s++) {
            var f = n[s];
            c(f.value, {
              componentStack: f.stack
            });
          }
        } finally {
          k.T = e, ll.p = i;
        }
      }
      if (n = gn, c = pn, pn = null, n !== null && (gn = null, c === null && (c = []), l !== null))
        for (f = 0; f < n.length; f++)
          e = (0, n[f])(
            c
          ), e !== void 0 && l.finished.finally(e);
      (ve & 3) !== 0 && Vu(), ge(a), i = a.pendingLanes, (t & 261930) !== 0 && (i & 42) !== 0 ? a === Qu ? vi++ : (vi = 0, Qu = a) : (vi = 0, Qu = null), gi(0);
    }
  }
  function Nm(l, a) {
    (l.pooledCacheLanes &= a) === 0 && (a = l.pooledCache, a != null && (l.pooledCache = null, Wn(a)));
  }
  function Vu() {
    return vn !== null && (vn.skipTransition(), vn = null), rr(), or(), fr(), dr();
  }
  function dr() {
    if (Zl !== 5) return !1;
    var l = ae, a = ir;
    ir = 0;
    var e = bc(ve), t = k.T, n = ll.p;
    try {
      ll.p = 32 > e ? 32 : e, k.T = null, e = ur, ur = null;
      var i = ae, c = ve;
      if (Zl = 0, Mt = ae = null, ve = 0, (Al & 6) !== 0) throw Error(o(331));
      var s = Al;
      if (Al |= 4, sm(i.current), im(
        i,
        i.current,
        c,
        e
      ), Al = s, gi(0, !1), Ca && typeof Ca.onPostCommitFiberRoot == "function")
        try {
          Ca.onPostCommitFiberRoot(Un, i);
        } catch {
        }
      return !0;
    } finally {
      ll.p = n, k.T = t, Nm(l, a);
    }
  }
  function _m(l, a, e) {
    a = Qa(e, a), a = Cs(l.stateNode, a, 2), l = Je(l, a, 2), l !== null && (Hn(l, 2), ge(l));
  }
  function Ul(l, a, e) {
    if (l.tag === 3)
      _m(l, l, e);
    else
      for (; a !== null; ) {
        if (a.tag === 3) {
          _m(
            a,
            l,
            e
          );
          break;
        } else if (a.tag === 1) {
          var t = a.stateNode;
          if (typeof a.type.getDerivedStateFromError == "function" || typeof t.componentDidCatch == "function" && (at === null || !at.has(t))) {
            l = Qa(e, l), e = bd(2), t = Je(a, e, 2), t !== null && (Sd(
              e,
              t,
              a,
              l
            ), Hn(t, 2), ge(t));
            break;
          }
        }
        a = a.return;
      }
  }
  function mr(l, a, e) {
    var t = l.pingCache;
    if (t === null) {
      t = l.pingCache = new Mg();
      var n = /* @__PURE__ */ new Set();
      t.set(a, n);
    } else
      n = t.get(a), n === void 0 && (n = /* @__PURE__ */ new Set(), t.set(a, n));
    n.has(e) || (tr = !0, n.add(e), l = Qg.bind(null, l, a, e), a.then(l, l));
  }
  function Qg(l, a, e) {
    var t = l.pingCache;
    t !== null && t.delete(a), l.pingedLanes |= l.suspendedLanes & e, l.warmLanes &= ~e, Bl === l && (pl & e) === e && ((Jl === 4 || Jl === 3 && (pl & 62914560) === pl && 300 > Oa() - Yu) && (Al & 2) === 0 ? xn(l, 0) : Bu |= e, hn === pl && (hn = 0)), ge(l);
  }
  function Tm(l, a) {
    a === 0 && (a = so()), l = pt(l, a), l !== null && (Hn(l, a), ge(l));
  }
  function Xg(l) {
    var a = l.memoizedState, e = 0;
    a !== null && (e = a.retryLane), Tm(l, e);
  }
  function Lg(l, a) {
    var e = 0;
    switch (l.tag) {
      case 31:
      case 13:
        var t = l.stateNode, n = l.memoizedState;
        n !== null && (e = n.retryLane);
        break;
      case 19:
        t = l.stateNode;
        break;
      case 22:
        t = l.stateNode._retryCache;
        break;
      default:
        throw Error(o(314));
    }
    t !== null && t.delete(a), Tm(l, e);
  }
  function Zg(l, a) {
    return gc(l, a);
  }
  var Sn = null, jn = null, hr = !1, Ku = !1, vr = !1, tt = 0;
  function ge(l) {
    l !== jn && l.next === null && (jn === null ? Sn = jn = l : jn = jn.next = l), Ku = !0, hr || (hr = !0, Kg());
  }
  function gi(l, a) {
    if (!vr && Ku) {
      vr = !0;
      do
        for (var e = !1, t = Sn; t !== null; ) {
          if (l !== 0) {
            var n = t.pendingLanes;
            if (n === 0) var i = 0;
            else {
              var c = t.suspendedLanes, s = t.pingedLanes;
              i = (1 << 31 - Aa(42 | l) + 1) - 1, i &= n & ~(c & ~s), i = i & 201326741 ? i & 201326741 | 1 : i ? i | 2 : 0;
            }
            i !== 0 && (e = !0, Cm(t, i));
          } else
            i = pl, i = Bi(
              t,
              t === Bl ? i : 0,
              t.cancelPendingCommit !== null || t.timeoutHandle !== -1
            ), (i & 3) === 0 || Rn(t, i) || (e = !0, Cm(t, i));
          t = t.next;
        }
      while (e);
      vr = !1;
    }
  }
  function Vg() {
    Em();
  }
  function Em() {
    Ku = hr = !1;
    var l = 0;
    tt !== 0 && t0() && (l = tt);
    for (var a = Oa(), e = null, t = Sn; t !== null; ) {
      var n = t.next, i = zm(t, a);
      i === 0 ? (t.next = null, e === null ? Sn = n : e.next = n, n === null && (jn = e)) : (e = t, (l !== 0 || (i & 3) !== 0) && (Ku = !0)), t = n;
    }
    Zl !== 0 && Zl !== 5 || gi(l), tt !== 0 && (tt = 0);
  }
  function zm(l, a) {
    for (var e = l.suspendedLanes, t = l.pingedLanes, n = l.expirationTimes, i = l.pendingLanes & -62914561; 0 < i; ) {
      var c = 31 - Aa(i), s = 1 << c, f = n[c];
      f === -1 ? ((s & e) === 0 || (s & t) !== 0) && (n[c] = rv(s, a)) : f <= a && (l.expiredLanes |= s), i &= ~s;
    }
    if (a = Bl, e = pl, e = Bi(
      l,
      l === a ? e : 0,
      l.cancelPendingCommit !== null || l.timeoutHandle !== -1
    ), t = l.callbackNode, e === 0 || l === a && (Ml === 2 || Ml === 9) || l.cancelPendingCommit !== null)
      return t !== null && t !== null && pc(t), l.callbackNode = null, l.callbackPriority = 0;
    if ((e & 3) === 0 || Rn(l, e)) {
      if (a = e & -e, a === l.callbackPriority) return a;
      switch (t !== null && pc(t), bc(e)) {
        case 2:
        case 8:
          e = io;
          break;
        case 32:
          e = Mi;
          break;
        case 268435456:
          e = uo;
          break;
        default:
          e = Mi;
      }
      return t = Om.bind(null, l), e = gc(e, t), l.callbackPriority = a, l.callbackNode = e, a;
    }
    return t !== null && t !== null && pc(t), l.callbackPriority = 2, l.callbackNode = null, 2;
  }
  function Om(l, a) {
    if (Zl !== 0 && Zl !== 5)
      return l.callbackNode = null, l.callbackPriority = 0, null;
    var e = l.callbackNode;
    if (Vu() && l.callbackNode !== e)
      return null;
    var t = pl;
    return t = Bi(
      l,
      l === Bl ? t : 0,
      l.cancelPendingCommit !== null || l.timeoutHandle !== -1
    ), t === 0 ? null : (mm(l, t, a), zm(l, Oa()), l.callbackNode != null && l.callbackNode === e ? Om.bind(null, l) : null);
  }
  function Cm(l, a) {
    if (Vu()) return null;
    mm(l, a, !0);
  }
  function Kg() {
    i0(function() {
      (Al & 6) !== 0 ? gc(
        no,
        Vg
      ) : Em();
    });
  }
  function gr() {
    if (tt === 0) {
      var l = Nt;
      l === 0 && (l = Ui, Ui <<= 1, (Ui & 261888) === 0 && (Ui = 256)), tt = l;
    }
    return tt;
  }
  function Am(l) {
    return l == null || typeof l == "symbol" || typeof l == "boolean" ? null : typeof l == "function" ? l : Xi(l);
  }
  function Jg(l, a, e, t, n) {
    if (a === "submit" && e && e.stateNode === n) {
      var i = Am(
        (n[Sa] || null).action
      ), c = t.submitter;
      c && (a = (a = c[Sa] || null) ? Am(a.formAction) : c.getAttribute("formAction"), a !== null && (i = a, c = null));
      var s = new Ki(
        "action",
        "action",
        null,
        t,
        n
      );
      l.push({
        event: s,
        listeners: [
          {
            instance: null,
            listener: function() {
              if (t.defaultPrevented) {
                if (tt !== 0) {
                  var f = new FormData(n, c);
                  _s(
                    e,
                    {
                      pending: !0,
                      data: f,
                      method: n.method,
                      action: i
                    },
                    null,
                    f
                  );
                }
              } else
                typeof i == "function" && (s.preventDefault(), f = new FormData(n, c), _s(
                  e,
                  {
                    pending: !0,
                    data: f,
                    method: n.method,
                    action: i
                  },
                  i,
                  f
                ));
            },
            currentTarget: n
          }
        ]
      });
    }
  }
  for (var pr = 0; pr < Xc.length; pr++) {
    var yr = Xc[pr], kg = yr.toLowerCase(), $g = yr[0].toUpperCase() + yr.slice(1);
    Fa(
      kg,
      "on" + $g
    );
  }
  Fa(af, "onAnimationEnd"), Fa(ef, "onAnimationIteration"), Fa(tf, "onAnimationStart"), Fa("dblclick", "onDoubleClick"), Fa("focusin", "onFocus"), Fa("focusout", "onBlur"), Fa(ng, "onTransitionRun"), Fa(ig, "onTransitionStart"), Fa(ug, "onTransitionCancel"), Fa(nf, "onTransitionEnd"), Lt("onMouseEnter", ["mouseout", "mouseover"]), Lt("onMouseLeave", ["mouseout", "mouseover"]), Lt("onPointerEnter", ["pointerout", "pointerover"]), Lt("onPointerLeave", ["pointerout", "pointerover"]), ht(
    "onChange",
    "change click focusin focusout input keydown keyup selectionchange".split(" ")
  ), ht(
    "onSelect",
    "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(
      " "
    )
  ), ht("onBeforeInput", [
    "compositionend",
    "keypress",
    "textInput",
    "paste"
  ]), ht(
    "onCompositionEnd",
    "compositionend focusout keydown keypress keyup mousedown".split(" ")
  ), ht(
    "onCompositionStart",
    "compositionstart focusout keydown keypress keyup mousedown".split(" ")
  ), ht(
    "onCompositionUpdate",
    "compositionupdate focusout keydown keypress keyup mousedown".split(" ")
  );
  var pi = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(
    " "
  ), Wg = new Set(
    "beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(pi)
  );
  function wm(l, a) {
    a = (a & 4) !== 0;
    for (var e = 0; e < l.length; e++) {
      var t = l[e], n = t.event;
      t = t.listeners;
      l: {
        var i = void 0;
        if (a)
          for (var c = t.length - 1; 0 <= c; c--) {
            var s = t[c], f = s.instance, p = s.currentTarget;
            if (s = s.listener, f !== i && n.isPropagationStopped())
              break l;
            i = s, n.currentTarget = p;
            try {
              i(n);
            } catch (N) {
              $i(N);
            }
            n.currentTarget = null, i = f;
          }
        else
          for (c = 0; c < t.length; c++) {
            if (s = t[c], f = s.instance, p = s.currentTarget, s = s.listener, f !== i && n.isPropagationStopped())
              break l;
            i = s, n.currentTarget = p;
            try {
              i(n);
            } catch (N) {
              $i(N);
            }
            n.currentTarget = null, i = f;
          }
      }
    }
  }
  function vl(l, a) {
    var e = a[vo];
    e === void 0 && (e = a[vo] = /* @__PURE__ */ new Set());
    var t = l + "__bubble";
    e.has(t) || (Dm(a, l, 2, !1), e.add(t));
  }
  function xr(l, a, e) {
    var t = 0;
    a && (t |= 4), Dm(
      e,
      l,
      t,
      a
    );
  }
  var Ju = "_reactListening" + Math.random().toString(36).slice(2);
  function br(l) {
    if (!l[Ju]) {
      l[Ju] = !0, yo.forEach(function(e) {
        e !== "selectionchange" && (Wg.has(e) || xr(e, !1, l), xr(e, !0, l));
      });
      var a = l.nodeType === 9 ? l : l.ownerDocument;
      a === null || a[Ju] || (a[Ju] = !0, xr("selectionchange", !1, a));
    }
  }
  function Dm(l, a, e, t) {
    switch (Sh(a)) {
      case 2:
        var n = X0;
        break;
      case 8:
        n = L0;
        break;
      default:
        n = Gr;
    }
    e = n.bind(
      null,
      a,
      e,
      l
    ), n = void 0, !Oc || a !== "touchstart" && a !== "touchmove" && a !== "wheel" || (n = !0), t ? n !== void 0 ? l.addEventListener(a, e, {
      capture: !0,
      passive: n
    }) : l.addEventListener(a, e, !0) : n !== void 0 ? l.addEventListener(a, e, {
      passive: n
    }) : l.addEventListener(a, e, !1);
  }
  function Sr(l, a, e, t, n) {
    var i = t;
    if ((a & 1) === 0 && (a & 2) === 0 && t !== null)
      l: for (; ; ) {
        if (t === null) return;
        var c = t.tag;
        if (c === 3 || c === 4) {
          var s = t.stateNode.containerInfo;
          if (s === n) break;
          if (c === 4)
            for (c = t.return; c !== null; ) {
              var f = c.tag;
              if ((f === 3 || f === 4) && c.stateNode.containerInfo === n)
                return;
              c = c.return;
            }
          for (; s !== null; ) {
            if (c = mt(s), c === null) return;
            if (f = c.tag, f === 5 || f === 6 || f === 26 || f === 27) {
              t = i = c;
              continue l;
            }
            s = s.parentNode;
          }
        }
        t = t.return;
      }
    wo(function() {
      var p = i, N = Ec(e), z = [];
      l: {
        var v = uf.get(l);
        if (v !== void 0) {
          var j = Ki, G = l;
          switch (l) {
            case "keypress":
              if (Zi(e) === 0) break l;
            case "keydown":
            case "keyup":
              j = Uv;
              break;
            case "focusin":
              G = "focus", j = Dc;
              break;
            case "focusout":
              G = "blur", j = Dc;
              break;
            case "beforeblur":
            case "afterblur":
              j = Dc;
              break;
            case "click":
              if (e.button === 2) break l;
            case "auxclick":
            case "dblclick":
            case "mousedown":
            case "mousemove":
            case "mouseup":
            case "mouseout":
            case "mouseover":
            case "contextmenu":
              j = Uo;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              j = jv;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              j = qv;
              break;
            case af:
            case ef:
            case tf:
              j = Tv;
              break;
            case nf:
              j = Qv;
              break;
            case "scroll":
            case "scrollend":
              j = bv;
              break;
            case "wheel":
              j = Lv;
              break;
            case "copy":
            case "cut":
            case "paste":
              j = zv;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              j = Ho;
              break;
            case "submit":
              j = Bv;
              break;
            case "toggle":
            case "beforetoggle":
              j = Vv;
          }
          var J = (a & 4) !== 0, sl = !J && (l === "scroll" || l === "scrollend"), g = J ? v !== null ? v + "Capture" : null : v;
          J = [];
          for (var m = p, S; m !== null; ) {
            var E = m;
            if (S = E.stateNode, E = E.tag, E !== 5 && E !== 26 && E !== 27 || S === null || g === null || (E = qn(m, g), E != null && J.push(
              yi(m, E, S)
            )), sl) break;
            m = m.return;
          }
          0 < J.length && (v = new j(
            v,
            G,
            null,
            e,
            N
          ), z.push({ event: v, listeners: J }));
        }
      }
      if ((a & 7) === 0) {
        l: {
          if (j = l === "mouseover" || l === "pointerover", v = l === "mouseout" || l === "pointerout", j && e !== Tc && (G = e.relatedTarget || e.fromElement) && (mt(G) || G[Gt]))
            break l;
          (v || j) && (G = N.window === N ? N : (j = N.ownerDocument) ? j.defaultView || j.parentWindow : window, v ? (j = e.relatedTarget || e.toElement, v = p, j = j ? mt(j) : null, j !== null && (sl = Y(j), J = j.tag, j !== sl || J !== 5 && J !== 27 && J !== 6) && (j = null)) : (v = null, j = p), v !== j && (J = Uo, E = "onMouseLeave", g = "onMouseEnter", m = "mouse", (l === "pointerout" || l === "pointerover") && (J = Ho, E = "onPointerLeave", g = "onPointerEnter", m = "pointer"), sl = v == null ? G : Yn(v), S = j == null ? G : Yn(j), G = new J(
            E,
            m + "leave",
            v,
            e,
            N
          ), G.target = sl, G.relatedTarget = S, E = null, mt(N) === p && (J = new J(
            g,
            m + "enter",
            j,
            e,
            N
          ), J.target = S, J.relatedTarget = sl, E = J), sl = E, J = v && j ? _l(
            v,
            j,
            Fg
          ) : null, v !== null && Mm(
            z,
            G,
            v,
            J,
            !1
          ), j !== null && sl !== null && Mm(
            z,
            sl,
            j,
            J,
            !0
          )));
        }
        l: {
          if (v = p ? Yn(p) : window, j = v.nodeName && v.nodeName.toLowerCase(), j === "select" || j === "input" && v.type === "file")
            var K = Zo;
          else if (Xo(v))
            if (Vo)
              K = ag;
            else {
              K = Pv;
              var yl = Iv;
            }
          else
            j = v.nodeName, !j || j.toLowerCase() !== "input" || v.type !== "checkbox" && v.type !== "radio" ? p && _c(p.elementType) && (K = Zo) : K = lg;
          if (K && (K = K(l, p))) {
            Lo(
              z,
              K,
              e,
              N
            );
            break l;
          }
          yl && yl(l, v, p);
        }
        switch (yl = p ? Yn(p) : window, l) {
          case "focusin":
            (Xo(yl) || yl.contentEditable === "true") && ($t = yl, qc = p, Jn = null);
            break;
          case "focusout":
            Jn = qc = $t = null;
            break;
          case "mousedown":
            Gc = !0;
            break;
          case "contextmenu":
          case "mouseup":
          case "dragend":
            Gc = !1, Po(z, e, N);
            break;
          case "selectionchange":
            if (tg) break;
          case "keydown":
          case "keyup":
            Po(z, e, N);
        }
        var I;
        if (Uc)
          l: {
            switch (l) {
              case "compositionstart":
                var al = "onCompositionStart";
                break l;
              case "compositionend":
                al = "onCompositionEnd";
                break l;
              case "compositionupdate":
                al = "onCompositionUpdate";
                break l;
            }
            al = void 0;
          }
        else
          kt ? Go(l, e) && (al = "onCompositionEnd") : l === "keydown" && e.keyCode === 229 && (al = "onCompositionStart");
        al && (Bo && e.locale !== "ko" && (kt || al !== "onCompositionStart" ? al === "onCompositionEnd" && kt && (I = Do()) : (Ye = N, Cc = "value" in Ye ? Ye.value : Ye.textContent, kt = !0)), yl = ku(p, al), 0 < yl.length && (al = new Ro(
          al,
          l,
          null,
          e,
          N
        ), z.push({ event: al, listeners: yl }), I ? al.data = I : (I = Qo(e), I !== null && (al.data = I)))), (I = Jv ? kv(l, e) : $v(l, e)) && (al = ku(p, "onBeforeInput"), 0 < al.length && (yl = new Ro(
          "onBeforeInput",
          "beforeinput",
          null,
          e,
          N
        ), z.push({
          event: yl,
          listeners: al
        }), yl.data = I)), Jg(
          z,
          l,
          p,
          e,
          N
        );
      }
      wm(z, a);
    });
  }
  function yi(l, a, e) {
    return {
      instance: l,
      listener: a,
      currentTarget: e
    };
  }
  function ku(l, a) {
    for (var e = a + "Capture", t = []; l !== null; ) {
      var n = l, i = n.stateNode;
      if (n = n.tag, n !== 5 && n !== 26 && n !== 27 || i === null || (n = qn(l, e), n != null && t.unshift(
        yi(l, n, i)
      ), n = qn(l, a), n != null && t.push(
        yi(l, n, i)
      )), l.tag === 3) return t;
      l = l.return;
    }
    return [];
  }
  function Fg(l) {
    if (l === null) return null;
    do
      l = l.return;
    while (l && l.tag !== 5 && l.tag !== 27);
    return l || null;
  }
  function Mm(l, a, e, t, n) {
    for (var i = a._reactName, c = []; e !== null && e !== t; ) {
      var s = e, f = s.alternate, p = s.stateNode;
      if (s = s.tag, f !== null && f === t) break;
      s !== 5 && s !== 26 && s !== 27 || p === null || (f = p, n ? (p = qn(e, i), p != null && c.unshift(
        yi(e, p, f)
      )) : n || (p = qn(e, i), p != null && c.push(
        yi(e, p, f)
      ))), e = e.return;
    }
    c.length !== 0 && l.push({ event: a, listeners: c });
  }
  var Ig = /\r\n?/g, Pg = /\u0000|\uFFFD/g;
  function Um(l) {
    return (typeof l == "string" ? l : "" + l).replace(Ig, `
`).replace(Pg, "");
  }
  function Rm(l, a) {
    return a = Um(a), Um(l) === a;
  }
  function Rl(l, a, e, t, n, i) {
    switch (e) {
      case "children":
        if (typeof t == "string")
          a === "body" || a === "textarea" && t === "" || Vt(l, t);
        else if (typeof t == "number" || typeof t == "bigint")
          a !== "body" && Vt(l, "" + t);
        else return;
        break;
      case "className":
        Qi(l, "class", t);
        break;
      case "tabIndex":
        Qi(l, "tabindex", t);
        break;
      case "dir":
      case "role":
      case "viewBox":
      case "width":
      case "height":
        Qi(l, e, t);
        break;
      case "style":
        Co(l, t, i);
        return;
      case "data":
        if (a !== "object") {
          Qi(l, "data", t);
          break;
        }
      case "src":
      case "href":
        if (t === "" && (a !== "a" || e !== "href")) {
          l.removeAttribute(e);
          break;
        }
        if (t == null || typeof t == "function" || typeof t == "symbol" || typeof t == "boolean") {
          l.removeAttribute(e);
          break;
        }
        t = Xi(t), l.setAttribute(e, t);
        break;
      case "action":
      case "formAction":
        if (typeof t == "function") {
          l.setAttribute(
            e,
            "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')"
          );
          break;
        } else
          typeof i == "function" && (e === "formAction" ? (a !== "input" && Rl(l, a, "name", n.name, n, null), Rl(
            l,
            a,
            "formEncType",
            n.formEncType,
            n,
            null
          ), Rl(
            l,
            a,
            "formMethod",
            n.formMethod,
            n,
            null
          ), Rl(
            l,
            a,
            "formTarget",
            n.formTarget,
            n,
            null
          )) : (Rl(l, a, "encType", n.encType, n, null), Rl(l, a, "method", n.method, n, null), Rl(l, a, "target", n.target, n, null)));
        if (t == null || typeof t == "symbol" || typeof t == "boolean") {
          l.removeAttribute(e);
          break;
        }
        t = Xi(t), l.setAttribute(e, t);
        break;
      case "onClick":
        t != null && (l.onclick = ue);
        return;
      case "onScroll":
        t != null && vl("scroll", l);
        return;
      case "onScrollEnd":
        t != null && vl("scrollend", l);
        return;
      case "dangerouslySetInnerHTML":
        if (t != null) {
          if (typeof t != "object" || !("__html" in t))
            throw Error(o(61));
          if (e = t.__html, e != null) {
            if (n.children != null) throw Error(o(60));
            i?.__html !== e && (l.innerHTML = e);
          }
        }
        break;
      case "multiple":
        l.multiple = t && typeof t != "function" && typeof t != "symbol";
        break;
      case "muted":
        l.muted = t && typeof t != "function" && typeof t != "symbol";
        break;
      case "suppressContentEditableWarning":
      case "suppressHydrationWarning":
      case "defaultValue":
      case "defaultChecked":
      case "innerHTML":
      case "ref":
        break;
      case "autoFocus":
        break;
      case "xlinkHref":
        if (t == null || typeof t == "function" || typeof t == "boolean" || typeof t == "symbol") {
          l.removeAttribute("xlink:href");
          break;
        }
        e = Xi(t), l.setAttributeNS(
          "http://www.w3.org/1999/xlink",
          "xlink:href",
          e
        );
        break;
      case "contentEditable":
      case "spellCheck":
      case "draggable":
      case "value":
      case "autoReverse":
      case "externalResourcesRequired":
      case "focusable":
      case "preserveAlpha":
        t != null && typeof t != "function" && typeof t != "symbol" ? l.setAttribute(e, t) : l.removeAttribute(e);
        break;
      case "inert":
      case "allowFullScreen":
      case "async":
      case "autoPlay":
      case "controls":
      case "credentialless":
      case "default":
      case "defer":
      case "disabled":
      case "disablePictureInPicture":
      case "disableRemotePlayback":
      case "formNoValidate":
      case "hidden":
      case "loop":
      case "noModule":
      case "noValidate":
      case "open":
      case "playsInline":
      case "readOnly":
      case "required":
      case "reversed":
      case "scoped":
      case "seamless":
      case "itemScope":
        t && typeof t != "function" && typeof t != "symbol" ? l.setAttribute(e, "") : l.removeAttribute(e);
        break;
      case "capture":
      case "download":
        t === !0 ? l.setAttribute(e, "") : t !== !1 && t != null && typeof t != "function" && typeof t != "symbol" ? l.setAttribute(e, t) : l.removeAttribute(e);
        break;
      case "cols":
      case "rows":
      case "size":
      case "span":
        t != null && typeof t != "function" && typeof t != "symbol" && !isNaN(t) && 1 <= t ? l.setAttribute(e, t) : l.removeAttribute(e);
        break;
      case "rowSpan":
      case "start":
        t == null || typeof t == "function" || typeof t == "symbol" || isNaN(t) ? l.removeAttribute(e) : l.setAttribute(e, t);
        break;
      case "popover":
        vl("beforetoggle", l), vl("toggle", l), Gi(l, "popover", t);
        break;
      case "xlinkActuate":
        ye(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:actuate",
          t
        );
        break;
      case "xlinkArcrole":
        ye(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:arcrole",
          t
        );
        break;
      case "xlinkRole":
        ye(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:role",
          t
        );
        break;
      case "xlinkShow":
        ye(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:show",
          t
        );
        break;
      case "xlinkTitle":
        ye(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:title",
          t
        );
        break;
      case "xlinkType":
        ye(
          l,
          "http://www.w3.org/1999/xlink",
          "xlink:type",
          t
        );
        break;
      case "xmlBase":
        ye(
          l,
          "http://www.w3.org/XML/1998/namespace",
          "xml:base",
          t
        );
        break;
      case "xmlLang":
        ye(
          l,
          "http://www.w3.org/XML/1998/namespace",
          "xml:lang",
          t
        );
        break;
      case "xmlSpace":
        ye(
          l,
          "http://www.w3.org/XML/1998/namespace",
          "xml:space",
          t
        );
        break;
      case "is":
        Gi(l, "is", t);
        break;
      case "innerText":
      case "textContent":
        return;
      default:
        if (!(2 < e.length) || e[0] !== "o" && e[0] !== "O" || e[1] !== "n" && e[1] !== "N")
          e = yv.get(e) || e, Gi(l, e, t);
        else return;
    }
    zl = !0;
  }
  function jr(l, a, e, t, n, i) {
    switch (e) {
      case "style":
        Co(l, t, i);
        return;
      case "dangerouslySetInnerHTML":
        if (t != null) {
          if (typeof t != "object" || !("__html" in t))
            throw Error(o(61));
          if (e = t.__html, e != null) {
            if (n.children != null) throw Error(o(60));
            i?.__html !== e && (l.innerHTML = e);
          }
        }
        break;
      case "children":
        if (typeof t == "string") Vt(l, t);
        else if (typeof t == "number" || typeof t == "bigint")
          Vt(l, "" + t);
        else return;
        break;
      case "onScroll":
        t != null && vl("scroll", l);
        return;
      case "onScrollEnd":
        t != null && vl("scrollend", l);
        return;
      case "onClick":
        t != null && (l.onclick = ue);
        return;
      case "suppressContentEditableWarning":
      case "suppressHydrationWarning":
      case "innerHTML":
      case "ref":
        return;
      case "innerText":
      case "textContent":
        return;
      default:
        if (!xo.hasOwnProperty(e))
          l: {
            if (e[0] === "o" && e[1] === "n" && (n = e.endsWith("Capture"), i = e.slice(2, n ? e.length - 7 : void 0), a = l[Sa] || null, a = a != null ? a[e] : null, typeof a == "function" && l.removeEventListener(i, a, n), typeof t == "function")) {
              typeof a != "function" && a !== null && (e in l ? l[e] = null : l.hasAttribute(e) && l.removeAttribute(e)), l.addEventListener(i, t, n);
              break l;
            }
            zl = !0, e in l ? l[e] = t : t === !0 ? l.setAttribute(e, "") : Gi(l, e, t);
          }
        return;
    }
    zl = !0;
  }
  function ma(l, a, e) {
    switch (a) {
      case "div":
      case "span":
      case "svg":
      case "path":
      case "a":
      case "g":
      case "p":
      case "li":
        break;
      case "img":
        vl("error", l), vl("load", l);
        var t = !1, n = !1, i;
        for (i in e)
          if (e.hasOwnProperty(i)) {
            var c = e[i];
            if (c != null)
              switch (i) {
                case "src":
                  t = !0;
                  break;
                case "srcSet":
                  n = !0;
                  break;
                case "children":
                case "dangerouslySetInnerHTML":
                  throw Error(o(137, a));
                default:
                  Rl(l, a, i, c, e, null);
              }
          }
        n && Rl(l, a, "srcSet", e.srcSet, e, null), t && Rl(l, a, "src", e.src, e, null);
        return;
      case "input":
        vl("invalid", l);
        var s = i = c = n = null, f = null, p = null;
        for (t in e)
          if (e.hasOwnProperty(t)) {
            var N = e[t];
            if (N != null)
              switch (t) {
                case "name":
                  n = N;
                  break;
                case "type":
                  c = N;
                  break;
                case "checked":
                  f = N;
                  break;
                case "defaultChecked":
                  p = N;
                  break;
                case "value":
                  i = N;
                  break;
                case "defaultValue":
                  s = N;
                  break;
                case "children":
                case "dangerouslySetInnerHTML":
                  if (N != null)
                    throw Error(o(137, a));
                  break;
                default:
                  Rl(l, a, t, N, e, null);
              }
          }
        To(
          l,
          i,
          s,
          f,
          p,
          c,
          n,
          !1
        );
        return;
      case "select":
        vl("invalid", l), t = c = i = null;
        for (n in e)
          if (e.hasOwnProperty(n) && (s = e[n], s != null))
            switch (n) {
              case "value":
                i = s;
                break;
              case "defaultValue":
                c = s;
                break;
              case "multiple":
                t = s;
              default:
                Rl(l, a, n, s, e, null);
            }
        a = i, e = c, l.multiple = !!t, a != null ? Zt(l, !!t, a, !1) : e != null && Zt(l, !!t, e, !0);
        return;
      case "textarea":
        vl("invalid", l), i = n = t = null;
        for (c in e)
          if (e.hasOwnProperty(c) && (s = e[c], s != null))
            switch (c) {
              case "value":
                t = s;
                break;
              case "defaultValue":
                n = s;
                break;
              case "children":
                i = s;
                break;
              case "dangerouslySetInnerHTML":
                if (s != null) throw Error(o(91));
                break;
              default:
                Rl(l, a, c, s, e, null);
            }
        zo(l, t, n, i);
        return;
      case "option":
        for (f in e)
          e.hasOwnProperty(f) && (t = e[f], t != null) && (f === "selected" ? l.selected = t && typeof t != "function" && typeof t != "symbol" : Rl(l, a, f, t, e, null));
        return;
      case "dialog":
        vl("beforetoggle", l), vl("toggle", l), vl("cancel", l), vl("close", l);
        break;
      case "iframe":
      case "object":
        vl("load", l);
        break;
      case "video":
      case "audio":
        for (t = 0; t < pi.length; t++)
          vl(pi[t], l);
        break;
      case "image":
        vl("error", l), vl("load", l);
        break;
      case "details":
        vl("toggle", l);
        break;
      case "embed":
      case "source":
      case "link":
        vl("error", l), vl("load", l);
      case "area":
      case "base":
      case "br":
      case "col":
      case "hr":
      case "keygen":
      case "meta":
      case "param":
      case "track":
      case "wbr":
      case "menuitem":
        for (p in e)
          if (e.hasOwnProperty(p) && (t = e[p], t != null))
            switch (p) {
              case "children":
              case "dangerouslySetInnerHTML":
                throw Error(o(137, a));
              default:
                Rl(l, a, p, t, e, null);
            }
        return;
      default:
        if (_c(a)) {
          for (N in e)
            e.hasOwnProperty(N) && (t = e[N], t !== void 0 && jr(
              l,
              a,
              N,
              t,
              e,
              void 0
            ));
          return;
        }
    }
    for (s in e)
      e.hasOwnProperty(s) && (t = e[s], t != null && Rl(l, a, s, t, e, null));
  }
  var l0 = {};
  function a0(l, a, e, t) {
    switch (a) {
      case "div":
      case "span":
      case "svg":
      case "path":
      case "a":
      case "g":
      case "p":
      case "li":
        break;
      case "input":
        var n = null, i = null, c = null, s = null, f = null, p = null, N = null;
        for (j in e) {
          var z = e[j];
          if (e.hasOwnProperty(j) && z != null)
            switch (j) {
              case "checked":
                break;
              case "value":
                break;
              case "defaultValue":
                f = z;
              default:
                t.hasOwnProperty(j) || Rl(l, a, j, null, t, z);
            }
        }
        for (var v in t) {
          var j = t[v];
          if (z = e[v], t.hasOwnProperty(v) && (j != null || z != null))
            switch (v) {
              case "type":
                j !== z && (zl = !0), i = j;
                break;
              case "name":
                j !== z && (zl = !0), n = j;
                break;
              case "checked":
                j !== z && (zl = !0), p = j;
                break;
              case "defaultChecked":
                j !== z && (zl = !0), N = j;
                break;
              case "value":
                j !== z && (zl = !0), c = j;
                break;
              case "defaultValue":
                j !== z && (zl = !0), s = j;
                break;
              case "children":
              case "dangerouslySetInnerHTML":
                if (j != null)
                  throw Error(o(137, a));
                break;
              default:
                j !== z && Rl(
                  l,
                  a,
                  v,
                  j,
                  t,
                  z
                );
            }
        }
        jc(
          l,
          c,
          s,
          f,
          p,
          N,
          i,
          n
        );
        return;
      case "select":
        j = c = s = v = null;
        for (i in e)
          if (f = e[i], e.hasOwnProperty(i) && f != null)
            switch (i) {
              case "value":
                break;
              case "multiple":
                j = f;
              default:
                t.hasOwnProperty(i) || Rl(
                  l,
                  a,
                  i,
                  null,
                  t,
                  f
                );
            }
        for (n in t)
          if (i = t[n], f = e[n], t.hasOwnProperty(n) && (i != null || f != null))
            switch (n) {
              case "value":
                i !== f && (zl = !0), v = i;
                break;
              case "defaultValue":
                i !== f && (zl = !0), s = i;
                break;
              case "multiple":
                i !== f && (zl = !0), c = i;
              default:
                i !== f && Rl(
                  l,
                  a,
                  n,
                  i,
                  t,
                  f
                );
            }
        a = s, e = c, t = j, v != null ? Zt(l, !!e, v, !1) : !!t != !!e && (a != null ? Zt(l, !!e, a, !0) : Zt(l, !!e, e ? [] : "", !1));
        return;
      case "textarea":
        j = v = null;
        for (s in e)
          if (n = e[s], e.hasOwnProperty(s) && n != null && !t.hasOwnProperty(s))
            switch (s) {
              case "value":
                break;
              case "children":
                break;
              default:
                Rl(l, a, s, null, t, n);
            }
        for (c in t)
          if (n = t[c], i = e[c], t.hasOwnProperty(c) && (n != null || i != null))
            switch (c) {
              case "value":
                n !== i && (zl = !0), v = n;
                break;
              case "defaultValue":
                n !== i && (zl = !0), j = n;
                break;
              case "children":
                break;
              case "dangerouslySetInnerHTML":
                if (n != null) throw Error(o(91));
                break;
              default:
                n !== i && Rl(l, a, c, n, t, i);
            }
        Eo(l, v, j);
        return;
      case "option":
        for (var G in e)
          v = e[G], e.hasOwnProperty(G) && v != null && !t.hasOwnProperty(G) && (G === "selected" ? l.selected = !1 : Rl(
            l,
            a,
            G,
            null,
            t,
            v
          ));
        for (f in t)
          v = t[f], j = e[f], t.hasOwnProperty(f) && v !== j && (v != null || j != null) && (f === "selected" ? (v !== j && (zl = !0), l.selected = v && typeof v != "function" && typeof v != "symbol") : Rl(
            l,
            a,
            f,
            v,
            t,
            j
          ));
        return;
      case "img":
      case "link":
      case "area":
      case "base":
      case "br":
      case "col":
      case "embed":
      case "hr":
      case "keygen":
      case "meta":
      case "param":
      case "source":
      case "track":
      case "wbr":
      case "menuitem":
        for (var J in e)
          v = e[J], e.hasOwnProperty(J) && v != null && !t.hasOwnProperty(J) && Rl(l, a, J, null, t, v);
        for (p in t)
          if (v = t[p], j = e[p], t.hasOwnProperty(p) && v !== j && (v != null || j != null))
            switch (p) {
              case "children":
              case "dangerouslySetInnerHTML":
                if (v != null)
                  throw Error(o(137, a));
                break;
              default:
                Rl(
                  l,
                  a,
                  p,
                  v,
                  t,
                  j
                );
            }
        return;
      default:
        if (_c(a)) {
          for (var sl in e)
            v = e[sl], e.hasOwnProperty(sl) && v !== void 0 && !t.hasOwnProperty(sl) && jr(
              l,
              a,
              sl,
              void 0,
              t,
              v
            );
          for (N in t)
            v = t[N], j = e[N], !t.hasOwnProperty(N) || v === j || v === void 0 && j === void 0 || jr(
              l,
              a,
              N,
              v,
              t,
              j
            );
          return;
        }
    }
    for (var g in e)
      v = e[g], e.hasOwnProperty(g) && v != null && !t.hasOwnProperty(g) && Rl(l, a, g, null, t, v);
    for (z in t)
      v = t[z], j = e[z], !t.hasOwnProperty(z) || v === j || v == null && j == null || Rl(l, a, z, v, t, j);
  }
  function Hm(l) {
    switch (l) {
      case "css":
      case "script":
      case "font":
      case "img":
      case "image":
      case "input":
      case "link":
        return !0;
      default:
        return !1;
    }
  }
  function e0() {
    if (typeof performance.getEntriesByType == "function") {
      for (var l = 0, a = 0, e = performance.getEntriesByType("resource"), t = 0; t < e.length; t++) {
        var n = e[t], i = n.transferSize, c = n.initiatorType, s = n.duration;
        if (i && s && Hm(c)) {
          for (c = 0, s = n.responseEnd, t += 1; t < e.length; t++) {
            var f = e[t], p = f.startTime;
            if (p > s) break;
            var N = f.transferSize, z = f.initiatorType;
            N && Hm(z) && (f = f.responseEnd, c += N * (f < s ? 1 : (s - p) / (f - p)));
          }
          if (--t, a += 8 * (i + c) / (n.duration / 1e3), l++, 10 < l) break;
        }
      }
      if (0 < l) return a / l / 1e6;
    }
    return navigator.connection && (l = navigator.connection.downlink, typeof l == "number") ? l : 5;
  }
  var Nr = null, _r = null;
  function xi(l) {
    return l.nodeType === 9 ? l : l.ownerDocument;
  }
  function Bm(l) {
    switch (l) {
      case "http://www.w3.org/2000/svg":
        return 1;
      case "http://www.w3.org/1998/Math/MathML":
        return 2;
      default:
        return 0;
    }
  }
  function Ym(l, a) {
    if (l === 0)
      switch (a) {
        case "svg":
          return 1;
        case "math":
          return 2;
        default:
          return 0;
      }
    return l === 1 && a === "foreignObject" ? 0 : l;
  }
  function qm(l, a, e, t) {
    return e = xi(
      e
    ).createElement(l), e[sa] = t, e[Sa] = a, ma(e, l, a), aa(e), e;
  }
  function Tr(l, a) {
    return l === "textarea" || l === "noscript" || typeof a.children == "string" || typeof a.children == "number" || typeof a.children == "bigint" || typeof a.dangerouslySetInnerHTML == "object" && a.dangerouslySetInnerHTML !== null && a.dangerouslySetInnerHTML.__html != null;
  }
  var Er = null;
  function t0() {
    var l = window.event;
    return l && l.type === "popstate" ? l === Er ? !1 : (Er = l, !0) : (Er = null, !1);
  }
  var zr = typeof setTimeout == "function" ? setTimeout : void 0, n0 = typeof clearTimeout == "function" ? clearTimeout : void 0, Gm = typeof Promise == "function" ? Promise : void 0, Qm = typeof requestAnimationFrame == "function" ? requestAnimationFrame : zr, i0 = typeof queueMicrotask == "function" ? queueMicrotask : typeof Gm < "u" ? function(l) {
    return Gm.resolve(null).then(l).catch(u0);
  } : zr;
  function u0(l) {
    setTimeout(function() {
      throw l;
    });
  }
  function nt(l) {
    return l === "head";
  }
  function Xm(l, a) {
    var e = a, t = 0;
    do {
      var n = e.nextSibling;
      if (l.removeChild(e), n && n.nodeType === 8)
        if (e = n.data, e === "/$" || e === "/&") {
          if (t === 0) {
            l.removeChild(n), Cn(a);
            return;
          }
          t--;
        } else if (e === "$" || e === "$?" || e === "$~" || e === "$!" || e === "&")
          t++;
        else if (e === "html")
          Rr(
            l.ownerDocument.documentElement
          );
        else if (e === "head") {
          e = l.ownerDocument.head, Rr(e);
          for (var i = e.firstChild; i; ) {
            var c = i.nextSibling, s = i.nodeName;
            i[Bn] || s === "SCRIPT" || s === "STYLE" || s === "LINK" && i.rel.toLowerCase() === "stylesheet" || e.removeChild(i), i = c;
          }
        } else
          e === "body" && Rr(l.ownerDocument.body);
      e = n;
    } while (e);
    Cn(a);
  }
  function Lm(l, a) {
    var e = l;
    l = 0;
    do {
      var t = e.nextSibling;
      if (e.nodeType === 1 ? a ? (e._stashedDisplay = e.style.display, e.style.display = "none") : (e.style.display = e._stashedDisplay || "", e.getAttribute("style") === "" && e.removeAttribute("style")) : e.nodeType === 3 && (a ? (e._stashedText = e.nodeValue, e.nodeValue = "") : e.nodeValue = e._stashedText || ""), t && t.nodeType === 8)
        if (e = t.data, e === "/$") {
          if (l === 0) break;
          l--;
        } else
          e !== "$" && e !== "$?" && e !== "$~" && e !== "$!" || l++;
      e = t;
    } while (e);
  }
  function Zm(l, a, e) {
    if (a = CSS.escape(a) !== a ? "r-" + btoa(a).replace(/=/g, "") : a, l.style.viewTransitionName = a, e != null && (l.style.viewTransitionClass = e), e = getComputedStyle(l), e.display === "inline") {
      if (a = l.getClientRects(), a.length === 1) var t = 1;
      else
        for (var n = t = 0; n < a.length; n++) {
          var i = a[n];
          0 < i.width && 0 < i.height && t++;
        }
      t === 1 && (l = l.style, l.display = a.length === 1 ? "inline-block" : "block", l.marginTop = "-" + e.paddingTop, l.marginBottom = "-" + e.paddingBottom);
    }
  }
  function Vm(l, a) {
    l = l.style, a = a.style;
    var e = a != null ? a.hasOwnProperty("viewTransitionName") ? a.viewTransitionName : a.hasOwnProperty("view-transition-name") ? a["view-transition-name"] : null : null;
    l.viewTransitionName = e == null || typeof e == "boolean" ? "" : ("" + e).trim(), e = a != null ? a.hasOwnProperty("viewTransitionClass") ? a.viewTransitionClass : a.hasOwnProperty("view-transition-class") ? a["view-transition-class"] : null : null, l.viewTransitionClass = e == null || typeof e == "boolean" ? "" : ("" + e).trim(), l.display === "inline-block" && (a == null ? l.display = l.margin = "" : (e = a.display, l.display = e == null || typeof e == "boolean" ? "" : e, e = a.margin, e != null ? l.margin = e : (e = a.hasOwnProperty("marginTop") ? a.marginTop : a["margin-top"], l.marginTop = e == null || typeof e == "boolean" ? "" : e, a = a.hasOwnProperty("marginBottom") ? a.marginBottom : a["margin-bottom"], l.marginBottom = a == null || typeof a == "boolean" ? "" : a)));
  }
  function c0(l, a, e) {
    return e = e.ownerDocument.defaultView, {
      rect: l,
      abs: a.position === "absolute" || a.position === "fixed",
      clip: a.clipPath !== "none" || a.overflow !== "visible" || a.filter !== "none" || a.mask !== "none" || a.mask !== "none" || a.borderRadius !== "0px",
      view: 0 <= l.bottom && 0 <= l.right && l.top <= e.innerHeight && l.left <= e.innerWidth
    };
  }
  function Or(l) {
    var a = l.getBoundingClientRect(), e = getComputedStyle(l);
    return c0(a, e, l);
  }
  function s0(l) {
    return l.documentElement.clientHeight;
  }
  function r0(l) {
    this.addEventListener("load", l), this.addEventListener("error", l);
  }
  function o0(l, a, e, t, n, i, c, s, f) {
    var p = a.nodeType === 9 ? a : a.ownerDocument;
    try {
      var N = p.startViewTransition({
        update: function() {
          var v = p.defaultView, j = v.navigation && v.navigation.transition, G = p.fonts.status;
          t();
          var J = [];
          if (G === "loaded" && (s0(p), p.fonts.status === "loading" && J.push(p.fonts.ready)), G = J.length, l !== null)
            for (var sl = l.suspenseyImages, g = 0, m = 0; m < sl.length; m++) {
              var S = sl[m];
              if (!S.complete) {
                var E = S.getBoundingClientRect();
                if (0 < E.bottom && 0 < E.right && E.top < v.innerHeight && E.left < v.innerWidth) {
                  if (g += dh(S), g > Fu) {
                    J.length = G;
                    break;
                  }
                  S = new Promise(
                    r0.bind(S)
                  ), J.push(S);
                }
              }
            }
          if (0 < J.length)
            return v = Promise.race([
              Promise.all(J),
              new Promise(function(K) {
                return setTimeout(K, 500);
              })
            ]).then(n, n), (j ? Promise.allSettled([j.finished, v]) : v).then(i, i);
          if (n(), j)
            return j.finished.then(
              i,
              i
            );
          i();
        },
        types: e
      });
      p.__reactViewTransition = N;
      var z = [];
      return N.ready.then(
        function() {
          for (var v = p.documentElement.getAnimations({
            subtree: !0
          }), j = 0; j < v.length; j++) {
            var G = v[j], J = G.effect, sl = J.pseudoElement;
            if (sl != null && sl.startsWith("::view-transition")) {
              z.push(G), G = J.getKeyframes();
              for (var g = sl = void 0, m = !0, S = 0; S < G.length; S++) {
                var E = G[S], K = E.width;
                if (sl === void 0) sl = K;
                else if (sl !== K) {
                  m = !1;
                  break;
                }
                if (K = E.height, g === void 0) g = K;
                else if (g !== K) {
                  m = !1;
                  break;
                }
                delete E.width, delete E.height, E.transform === "none" && delete E.transform;
              }
              m && sl !== void 0 && g !== void 0 && (J.setKeyframes(G), m = getComputedStyle(
                J.target,
                J.pseudoElement
              ), m.width !== sl || m.height !== g) && (m = G[0], m.width = sl, m.height = g, m = G[G.length - 1], m.width = sl, m.height = g, J.setKeyframes(G));
            }
          }
          c();
        },
        function(v) {
          p.__reactViewTransition === N && (p.__reactViewTransition = null);
          try {
            typeof v == "object" && v !== null && v.name === "InvalidStateError" && (v.message === "View transition was skipped because document visibility state is hidden." || v.message === "Skipping view transition because document visibility state has become hidden." || v.message === "Skipping view transition because viewport size changed." || v.message === "Transition was aborted because of invalid state") && (v = null), v !== null && f(v);
          } finally {
            t(), n(), c();
          }
        }
      ), N.finished.finally(function() {
        for (var v = 0; v < z.length; v++)
          z[v].cancel();
        p.__reactViewTransition === N && (p.__reactViewTransition = null), s();
      }), N;
    } catch {
      return t(), n(), c(), null;
    }
  }
  function Ut(l, a) {
    this._scope = document.documentElement, this._selector = "::view-transition-" + l + "(" + a + ")";
  }
  Ut.prototype.animate = function(l, a) {
    return a = typeof a == "number" ? { duration: a } : L({}, a), a.pseudoElement = this._selector, this._scope.animate(l, a);
  }, Ut.prototype.getAnimations = function() {
    for (var l = this._scope, a = this._selector, e = l.getAnimations({ subtree: !0 }), t = [], n = 0; n < e.length; n++) {
      var i = e[n].effect;
      i !== null && i.target === l && i.pseudoElement === a && t.push(e[n]);
    }
    return t;
  }, Ut.prototype.getComputedStyle = function() {
    return getComputedStyle(this._scope, this._selector);
  };
  function Km(l) {
    return {
      name: l,
      group: new Ut("group", l),
      imagePair: new Ut("image-pair", l),
      old: new Ut("old", l),
      new: new Ut("new", l)
    };
  }
  function Ya(l) {
    this._fragmentFiber = l, this._observers = this._eventListeners = null;
  }
  Ya.prototype.addEventListener = function(l, a, e) {
    var t = null, n = null;
    if (!(e != null && typeof e != "boolean" && (t = e.signal || null, t !== null && t.aborted))) {
      this._eventListeners === null && (this._eventListeners = []);
      var i = this._eventListeners;
      if (km(i, l, a, e) === -1) {
        var c = this, s = a;
        e != null && typeof e != "boolean" && e.once === !0 && (s = function(f) {
          c.removeEventListener(
            l,
            a,
            e
          ), typeof a == "function" ? a.call(this, f) : a.handleEvent(f);
        }), t !== null && (n = c.removeEventListener.bind(
          c,
          l,
          a,
          e
        ), t.addEventListener("abort", n, { once: !0 }), n = t.removeEventListener.bind(t, "abort", n)), t = Nn(e), i.push({
          type: l,
          listener: a,
          optionsOrUseCapture: e,
          attachedListener: s,
          cleanup: n
        }), x(
          this._fragmentFiber.child,
          !1,
          f0,
          l,
          s,
          t
        );
      }
      this._eventListeners = i;
    }
  };
  function f0(l, a, e, t) {
    return Z(l).addEventListener(
      a,
      e,
      t
    ), !1;
  }
  Ya.prototype.removeEventListener = function(l, a, e) {
    var t = this._eventListeners;
    if (t !== null && (a = km(
      t,
      l,
      a,
      e
    ), a !== -1)) {
      var n = t[a];
      e = n.attachedListener;
      var i = n.cleanup;
      n = Nn(n.optionsOrUseCapture), x(
        this._fragmentFiber.child,
        !1,
        d0,
        l,
        e,
        n
      ), t.splice(a, 1), i !== null && i();
    }
  };
  function d0(l, a, e, t) {
    return Z(l).removeEventListener(
      a,
      e,
      t
    ), !1;
  }
  function Nn(l) {
    return l != null && typeof l != "boolean" && (l.once === !0 || l.signal instanceof AbortSignal) ? { capture: l.capture, passive: l.passive } : l;
  }
  function Jm(l) {
    return l == null ? "c=0" : typeof l == "boolean" ? "c=" + (l ? "1" : "0") : "c=" + (l.capture ? "1" : "0");
  }
  function km(l, a, e, t) {
    if (l.length === 0) return -1;
    t = Jm(t);
    for (var n = 0; n < l.length; n++) {
      var i = l[n];
      if (i.type === a && i.listener === e && Jm(i.optionsOrUseCapture) === t)
        return n;
    }
    return -1;
  }
  Ya.prototype.dispatchEvent = function(l) {
    var a = H(
      this._fragmentFiber
    );
    if (a === null) return !0;
    a = Z(a);
    var e = this._eventListeners;
    if (e !== null && 0 < e.length || !l.bubbles) {
      var t = a.nodeType === 9 ? a.createComment("") : document.createTextNode("");
      if (e)
        for (var n = 0; n < e.length; n++) {
          var i = e[n];
          t.addEventListener(
            i.type,
            i.attachedListener,
            Nn(i.optionsOrUseCapture)
          );
        }
      if (a.appendChild(t), l = t.dispatchEvent(l), e)
        for (n = 0; n < e.length; n++)
          i = e[n], t.removeEventListener(
            i.type,
            i.attachedListener,
            Nn(i.optionsOrUseCapture)
          );
      return a.removeChild(t), l;
    }
    return a.dispatchEvent(l);
  }, Ya.prototype.focus = function(l) {
    x(
      this._fragmentFiber.child,
      !0,
      $m,
      l,
      void 0,
      void 0
    );
  };
  function $m(l, a) {
    return l.tag === 6 ? !1 : (l = Z(l), _0(l, a));
  }
  Ya.prototype.focusLast = function(l) {
    var a = [];
    x(
      this._fragmentFiber.child,
      !0,
      Cr,
      a,
      void 0,
      void 0
    );
    for (var e = a.length - 1; 0 <= e && !$m(a[e], l); e--) ;
  };
  function Cr(l, a) {
    return a.push(l), !1;
  }
  Ya.prototype.blur = function() {
    var l = H(
      this._fragmentFiber
    );
    l !== null && (l = Z(l), l = xi(l).activeElement, l !== null && x(
      this._fragmentFiber.child,
      !1,
      m0,
      l,
      void 0,
      void 0
    ));
  };
  function m0(l, a) {
    return l.tag === 6 ? !1 : (l = Z(l), l === a || l.contains(a) ? (a.blur(), !0) : !1);
  }
  Ya.prototype.observeUsing = function(l) {
    this._observers === null && (this._observers = /* @__PURE__ */ new Set()), this._observers.add(l), x(
      this._fragmentFiber.child,
      !1,
      h0,
      l,
      void 0,
      void 0
    );
  };
  function h0(l, a) {
    return l.tag === 6 || (l = Z(l), a.observe(l)), !1;
  }
  Ya.prototype.unobserveUsing = function(l) {
    var a = this._observers;
    if (a !== null && a.has(l)) {
      a.delete(l), x(
        this._fragmentFiber.child,
        !1,
        v0,
        l,
        void 0,
        void 0
      );
      for (var e = a = 0; e < ee.length; e++) {
        var t = ee[e];
        t.fragmentInstance === this && t.observer === l ? l.unobserve(t.instance) : ee[a++] = t;
      }
      ee.length = a;
    }
  };
  function v0(l, a) {
    return l.tag === 6 || (l = Z(l), a.unobserve(l)), !1;
  }
  var ee = [], Ar = !1;
  function g0(l, a, e) {
    ee.push({
      fragmentInstance: l,
      observer: a,
      instance: e
    }), Ar || (Ar = !0, T0(function() {
      Ar = !1;
      var t = ee;
      ee = [];
      for (var n = 0; n < t.length; n++) {
        var i = t[n];
        i.observer.unobserve(i.instance);
      }
    }));
  }
  Ya.prototype.getClientRects = function() {
    var l = [];
    return x(
      this._fragmentFiber.child,
      !1,
      p0,
      l,
      void 0,
      void 0
    ), l;
  };
  function p0(l, a) {
    if (l.tag === 6) {
      l = l.stateNode;
      var e = l.ownerDocument.createRange();
      e.selectNodeContents(l), a.push.apply(a, e.getClientRects());
    } else
      l = Z(l), a.push.apply(a, l.getClientRects());
    return !1;
  }
  Ya.prototype.getRootNode = function(l) {
    var a = H(
      this._fragmentFiber
    );
    return a === null ? this : Z(a).getRootNode(l);
  }, Ya.prototype.compareDocumentPosition = function(l) {
    var a = H(
      this._fragmentFiber
    );
    if (a === null) return Node.DOCUMENT_POSITION_DISCONNECTED;
    var e = [];
    x(
      this._fragmentFiber.child,
      !1,
      Cr,
      e,
      void 0,
      void 0
    );
    var t = Z(a);
    if (e.length === 0) {
      if (e = t, $(this._fragmentFiber)) {
        l: {
          for (a = this._fragmentFiber.return; a !== null; ) {
            if (a.tag === 4) {
              a = a.stateNode.containerInfo;
              break l;
            }
            if (a.tag === 3 || a.tag === 5 || a.tag === 27)
              break;
            a = a.return;
          }
          a = null;
        }
        a != null && (e = a);
      }
      a = this._fragmentFiber;
      var n = t = e.compareDocumentPosition(l);
      return e === l ? n = Node.DOCUMENT_POSITION_CONTAINS : t & Node.DOCUMENT_POSITION_CONTAINED_BY && (e = ml(a)[1], e === null ? n = Node.DOCUMENT_POSITION_PRECEDING : (l = Z(e).compareDocumentPosition(
        l
      ), n = l === 0 || l & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING)), n |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
    }
    a = Z(e[0]), n = Z(e[e.length - 1]);
    var i = $(this._fragmentFiber) ? a.parentElement : t;
    if (i == null)
      return Node.DOCUMENT_POSITION_DISCONNECTED;
    t = i.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_CONTAINED_BY, i = i.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_CONTAINED_BY;
    var c = a.compareDocumentPosition(l), s = n.compareDocumentPosition(l), f = c & Node.DOCUMENT_POSITION_CONTAINED_BY || s & Node.DOCUMENT_POSITION_CONTAINED_BY;
    return s = t && i && c & Node.DOCUMENT_POSITION_FOLLOWING && s & Node.DOCUMENT_POSITION_PRECEDING, a = t && a === l || i && n === l || f || s ? Node.DOCUMENT_POSITION_CONTAINED_BY : !t && a === l || !i && n === l ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : c, a & Node.DOCUMENT_POSITION_DISCONNECTED || a & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || y0(
      a,
      this._fragmentFiber,
      e[0],
      e[e.length - 1],
      l
    ) ? a : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
  };
  function y0(l, a, e, t, n) {
    var i = mt(n);
    if (l & Node.DOCUMENT_POSITION_CONTAINED_BY) {
      if (e = !!i)
        l: {
          for (; i !== null; ) {
            if (i.tag === 7 && (i === a || i.alternate === a)) {
              e = !0;
              break l;
            }
            i = i.return;
          }
          e = !1;
        }
      return e;
    }
    if (l & Node.DOCUMENT_POSITION_CONTAINS) {
      if (i === null)
        return i = n.ownerDocument, n === i || n === i.documentElement || n === i.body;
      l: {
        for (i = a, a = H(a); i !== null; ) {
          if (!(i.tag !== 5 && i.tag !== 3 && i.tag !== 27 || i !== a && i.alternate !== a)) {
            i = !0;
            break l;
          }
          i = i.return;
        }
        i = !1;
      }
      return i;
    }
    return l & Node.DOCUMENT_POSITION_PRECEDING ? ((a = !!i) && !(a = i === e) && (a = _l(
      e,
      i,
      nl
    ), a === null ? a = !1 : (x(
      a,
      !0,
      ul,
      i,
      e
    ), i = C, C = null, a = i !== null)), a) : l & Node.DOCUMENT_POSITION_FOLLOWING ? ((a = !!i) && !(a = i === t) && (a = _l(
      t,
      i,
      nl
    ), a === null ? a = !1 : (x(
      a,
      !0,
      Q,
      i,
      t
    ), i = C, ol = C = null, a = i !== null)), a) : !1;
  }
  function Wm(l, a) {
    var e = l.ownerDocument.createRange();
    e.selectNodeContents(l), l = e.getBoundingClientRect(), window.scrollTo(
      window.scrollX + l.left,
      a ? window.scrollY + l.top : window.scrollY + l.bottom - window.innerHeight
    );
  }
  Ya.prototype.scrollIntoView = function(l) {
    if (typeof l == "object") throw Error(o(566));
    var a = [];
    x(
      this._fragmentFiber.child,
      !1,
      Cr,
      a,
      void 0,
      void 0
    );
    var e = l !== !1;
    if (a.length === 0) {
      var t = ml(
        this._fragmentFiber
      );
      if (t = e ? t[1] || t[0] || H(this._fragmentFiber) : t[0] || t[1], t === null) return;
      if (t.tag === 6) {
        l = Z(t), Wm(l, e);
        return;
      }
      if (t = Z(t), t.nodeType !== 9) {
        if (t.nodeType === 11) {
          e = "host" in t ? t.host : null, e !== null && e.scrollIntoView(l);
          return;
        }
        t.scrollIntoView(l);
      }
    }
    for (t = e ? a.length - 1 : 0; t !== (e ? -1 : a.length); ) {
      var n = a[t];
      n.tag === 6 ? (n = Z(n), Wm(n, e)) : Z(n).scrollIntoView(l), t += e ? -1 : 1;
    }
  };
  function x0(l, a) {
    return l = Z(l), Fm(l, a), !1;
  }
  function Fm(l, a) {
    l.reactFragments == null && (l.reactFragments = /* @__PURE__ */ new Set()), l.reactFragments.add(a);
  }
  function Im(l, a) {
    var e = a._eventListeners;
    if (e !== null)
      for (var t = 0; t < e.length; t++) {
        var n = e[t];
        l.addEventListener(
          n.type,
          n.attachedListener,
          Nn(n.optionsOrUseCapture)
        );
      }
    l.nodeType !== 3 && (e = a._observers, e !== null && e.forEach(function(i) {
      for (var c = 0, s = 0; s < ee.length; s++) {
        var f = ee[s];
        (f.fragmentInstance !== a || f.observer !== i || f.instance !== l) && (ee[c++] = f);
      }
      ee.length = c, i.observe(l);
    }), Fm(l, a));
  }
  function b0(l, a) {
    var e = a._eventListeners;
    if (e !== null)
      for (var t = 0; t < e.length; t++) {
        var n = e[t];
        l.removeEventListener(
          n.type,
          n.attachedListener,
          Nn(n.optionsOrUseCapture)
        );
      }
    l.nodeType !== 3 && (e = a._observers, e !== null && e.forEach(function(i) {
      typeof i.rootMargin == "string" ? g0(
        a,
        i,
        l
      ) : i.unobserve(l);
    }), l.reactFragments != null && l.reactFragments.delete(a));
  }
  function wr(l) {
    var a = l.firstChild;
    for (a && a.nodeType === 10 && (a = a.nextSibling); a; ) {
      var e = a;
      switch (a = a.nextSibling, e.nodeName) {
        case "HTML":
        case "HEAD":
        case "BODY":
          wr(e), qi(e);
          continue;
        case "SCRIPT":
        case "STYLE":
          continue;
        case "LINK":
          if (e.rel.toLowerCase() === "stylesheet") continue;
      }
      l.removeChild(e);
    }
  }
  function S0(l, a, e, t) {
    for (; l.nodeType === 1; ) {
      var n = e;
      if (l.nodeName.toLowerCase() !== a.toLowerCase()) {
        if (!t && (l.nodeName !== "INPUT" || l.type !== "hidden"))
          break;
      } else if (t) {
        if (!l[Bn])
          switch (a) {
            case "meta":
              if (!l.hasAttribute("itemprop")) break;
              return l;
            case "link":
              if (i = l.getAttribute("rel"), i === "stylesheet" && l.hasAttribute("data-precedence"))
                break;
              if (i !== n.rel || l.getAttribute("href") !== (n.href == null || n.href === "" ? null : n.href) || l.getAttribute("crossorigin") !== (n.crossOrigin == null ? null : n.crossOrigin) || l.getAttribute("title") !== (n.title == null ? null : n.title))
                break;
              return l;
            case "style":
              if (l.hasAttribute("data-precedence")) break;
              return l;
            case "script":
              if (i = l.getAttribute("src"), (i !== (n.src == null ? null : n.src) || l.getAttribute("type") !== (n.type == null ? null : n.type) || l.getAttribute("crossorigin") !== (n.crossOrigin == null ? null : n.crossOrigin)) && i && l.hasAttribute("async") && !l.hasAttribute("itemprop"))
                break;
              return l;
            default:
              return l;
          }
      } else if (a === "input" && l.type === "hidden") {
        var i = n.name == null ? null : "" + n.name;
        if (n.type === "hidden" && l.getAttribute("name") === i)
          return l;
      } else return l;
      if (l = Ka(l.nextSibling), l === null) break;
    }
    return null;
  }
  function j0(l, a, e) {
    if (a === "") return null;
    for (; l.nodeType !== 3; )
      if ((l.nodeType !== 1 || l.nodeName !== "INPUT" || l.type !== "hidden") && !e || (l = Ka(l.nextSibling), l === null)) return null;
    return l;
  }
  function Pm(l, a) {
    for (; l.nodeType !== 8; )
      if ((l.nodeType !== 1 || l.nodeName !== "INPUT" || l.type !== "hidden") && !a || (l = Ka(l.nextSibling), l === null)) return null;
    return l;
  }
  function Dr(l) {
    return l.data === "$?" || l.data === "$~";
  }
  function Mr(l) {
    return l.data === "$!" || l.data === "$?" && l.ownerDocument.readyState !== "loading";
  }
  function N0(l, a) {
    var e = l.ownerDocument;
    if (l.data === "$~") l._reactRetry = a;
    else if (l.data !== "$?" || e.readyState !== "loading")
      a();
    else {
      var t = function() {
        a(), e.removeEventListener("DOMContentLoaded", t);
      };
      e.addEventListener("DOMContentLoaded", t), l._reactRetry = t;
    }
  }
  function Ka(l) {
    for (; l != null; l = l.nextSibling) {
      var a = l.nodeType;
      if (a === 1 || a === 3) break;
      if (a === 8) {
        if (a = l.data, a === "$" || a === "$!" || a === "$?" || a === "$~" || a === "&" || a === "F!" || a === "F")
          break;
        if (a === "/$" || a === "/&") return null;
      }
    }
    return l;
  }
  var Ur = null;
  function lh(l) {
    l = l.nextSibling;
    for (var a = 0; l; ) {
      if (l.nodeType === 8) {
        var e = l.data;
        if (e === "/$" || e === "/&") {
          if (a === 0)
            return Ka(l.nextSibling);
          a--;
        } else
          e !== "$" && e !== "$!" && e !== "$?" && e !== "$~" && e !== "&" || a++;
      }
      l = l.nextSibling;
    }
    return null;
  }
  function ah(l) {
    l = l.previousSibling;
    for (var a = 0; l; ) {
      if (l.nodeType === 8) {
        var e = l.data;
        if (e === "$" || e === "$!" || e === "$?" || e === "$~" || e === "&") {
          if (a === 0) return l;
          a--;
        } else e !== "/$" && e !== "/&" || a++;
      }
      l = l.previousSibling;
    }
    return null;
  }
  function _0(l, a) {
    function e() {
      t = !0;
    }
    if (l.ownerDocument.activeElement === l) return !0;
    var t = !1;
    try {
      l.ownerDocument.addEventListener("focus", e, !0), (l.focus || HTMLElement.prototype.focus).call(l, a);
    } finally {
      l.ownerDocument.removeEventListener("focus", e, !0);
    }
    return t;
  }
  function T0(l) {
    Qm(function() {
      Qm(function(a) {
        return l(a);
      });
    });
  }
  function eh(l, a, e) {
    switch (a = xi(e), l) {
      case "html":
        if (l = a.documentElement, !l) throw Error(o(452));
        return l;
      case "head":
        if (l = a.head, !l) throw Error(o(453));
        return l;
      case "body":
        if (l = a.body, !l) throw Error(o(454));
        return l;
      default:
        throw Error(o(451));
    }
  }
  function th(l, a, e) {
    for (var t in e) {
      var n = e[t];
      e.hasOwnProperty(t) && n != null && Rl(l, a, t, null, l0, n);
    }
    e.dangerouslySetInnerHTML != null && (l.textContent = ""), l.onclick === ue && (l.onclick = null), qi(l);
  }
  function Rr(l) {
    for (var a = l.attributes; a.length; )
      l.removeAttributeNode(a[0]);
    qi(l);
  }
  var Ja = /* @__PURE__ */ new Map(), nh = /* @__PURE__ */ new Set();
  function bi(l) {
    if (typeof l.getRootNode == "function") {
      var a = l.getRootNode();
      if (a.nodeType === 9 || a.nodeType === 11) return a;
    }
    return l.nodeType === 9 ? l : l.ownerDocument;
  }
  var we = ll.d;
  ll.d = {
    f: E0,
    r: z0,
    D: O0,
    C: C0,
    L: A0,
    m: w0,
    X: M0,
    S: D0,
    M: U0
  };
  function E0() {
    var l = we.f(), a = Xu();
    return l || a;
  }
  function z0(l) {
    var a = Qt(l);
    a !== null && a.tag === 5 && a.type === "form" ? ud(a) : we.r(l);
  }
  var _n = typeof document > "u" ? null : document;
  function ih(l, a, e) {
    var t = _n;
    if (t && typeof a == "string" && a) {
      var n = qa(a);
      n = 'link[rel="' + l + '"][href="' + n + '"]', typeof e == "string" && (n += '[crossorigin="' + e + '"]'), nh.has(n) || (nh.add(n), l = { rel: l, crossOrigin: e, href: a }, t.querySelector(n) === null && (a = t.createElement("link"), ma(a, "link", l), aa(a), t.head.appendChild(a)));
    }
  }
  function O0(l) {
    we.D(l), ih("dns-prefetch", l, null);
  }
  function C0(l, a) {
    we.C(l, a), ih("preconnect", l, a);
  }
  function A0(l, a, e) {
    we.L(l, a, e);
    var t = _n;
    if (t && l && a) {
      var n = 'link[rel="preload"][as="' + qa(a) + '"]';
      a === "image" && e && e.imageSrcSet ? (n += '[imagesrcset="' + qa(
        e.imageSrcSet
      ) + '"]', typeof e.imageSizes == "string" && (n += '[imagesizes="' + qa(
        e.imageSizes
      ) + '"]')) : n += '[href="' + qa(l) + '"]';
      var i = n;
      switch (a) {
        case "style":
          i = Tn(l);
          break;
        case "script":
          i = En(l);
      }
      if (!(Ja.has(i) || (l = L(
        {
          rel: "preload",
          href: a === "image" && e && e.imageSrcSet ? void 0 : l,
          as: a
        },
        e
      ), Ja.set(i, l), t.querySelector(n) !== null || a === "style" && t.querySelector(Si(i)) || a === "script" && t.querySelector(ji(i))))) {
        var c = t.createElement("link");
        ma(c, "link", l), a === "style" && (c[Yi] = !0, c.onload = c.onerror = function() {
          po(c);
        }), aa(c), t.head.appendChild(c);
      }
    }
  }
  function w0(l, a) {
    we.m(l, a);
    var e = _n;
    if (e && l) {
      var t = a && typeof a.as == "string" ? a.as : "script", n = 'link[rel="modulepreload"][as="' + qa(t) + '"][href="' + qa(l) + '"]', i = n;
      switch (t) {
        case "audioworklet":
        case "paintworklet":
        case "serviceworker":
        case "sharedworker":
        case "worker":
        case "script":
          i = En(l);
      }
      if (!Ja.has(i) && (l = L({ rel: "modulepreload", href: l }, a), Ja.set(i, l), e.querySelector(n) === null)) {
        switch (t) {
          case "audioworklet":
          case "paintworklet":
          case "serviceworker":
          case "sharedworker":
          case "worker":
          case "script":
            if (e.querySelector(ji(i)))
              return;
        }
        t = e.createElement("link"), ma(t, "link", l), aa(t), e.head.appendChild(t);
      }
    }
  }
  function D0(l, a, e) {
    we.S(l, a, e);
    var t = _n;
    if (t && l) {
      var n = Xt(t).hoistableStyles, i = Tn(l);
      a = a || "default";
      var c = n.get(i);
      if (!c) {
        var s = { loading: 0, preload: null };
        if (c = t.querySelector(
          Si(i)
        ))
          s.loading = 5;
        else {
          l = L(
            { rel: "stylesheet", href: l, "data-precedence": a },
            e
          ), (e = Ja.get(i)) && Hr(l, e);
          var f = c = t.createElement("link");
          aa(f), ma(f, "link", l), f._p = new Promise(function(p, N) {
            f.onload = p, f.onerror = N;
          }), f.addEventListener("load", function() {
            s.loading |= 1;
          }), f.addEventListener("error", function() {
            s.loading |= 2;
          }), s.loading |= 4, $u(c, a, t);
        }
        c = {
          type: "stylesheet",
          instance: c,
          count: 1,
          state: s
        }, n.set(i, c);
      }
    }
  }
  function M0(l, a) {
    we.X(l, a);
    var e = _n;
    if (e && l) {
      var t = Xt(e).hoistableScripts, n = En(l), i = t.get(n);
      i || (i = e.querySelector(ji(n)), i || (l = L({ src: l, async: !0 }, a), (a = Ja.get(n)) && Br(l, a), i = e.createElement("script"), aa(i), ma(i, "link", l), e.head.appendChild(i)), i = {
        type: "script",
        instance: i,
        count: 1,
        state: null
      }, t.set(n, i));
    }
  }
  function U0(l, a) {
    we.M(l, a);
    var e = _n;
    if (e && l) {
      var t = Xt(e).hoistableScripts, n = En(l), i = t.get(n);
      i || (i = e.querySelector(ji(n)), i || (l = L({ src: l, async: !0, type: "module" }, a), (a = Ja.get(n)) && Br(l, a), i = e.createElement("script"), aa(i), ma(i, "link", l), e.head.appendChild(i)), i = {
        type: "script",
        instance: i,
        count: 1,
        state: null
      }, t.set(n, i));
    }
  }
  function uh(l, a, e, t) {
    var n = (n = Re.current) ? bi(n) : null;
    if (!n) throw Error(o(446));
    switch (l) {
      case "meta":
      case "title":
        return null;
      case "style":
        return typeof e.precedence == "string" && typeof e.href == "string" ? (e = Tn(e.href), a = Xt(
          n
        ).hoistableStyles, t = a.get(e), t || (t = {
          type: "style",
          instance: null,
          count: 0,
          state: null
        }, a.set(e, t)), t) : { type: "void", instance: null, count: 0, state: null };
      case "link":
        if (e.rel === "stylesheet" && typeof e.href == "string" && typeof e.precedence == "string") {
          l = Tn(e.href);
          var i = Xt(
            n
          ).hoistableStyles, c = i.get(l);
          if (c || (n = n.ownerDocument || n, c = {
            type: "stylesheet",
            instance: null,
            count: 0,
            state: { loading: 0, preload: null }
          }, i.set(l, c), (i = n.querySelector(
            Si(l)
          )) ? i._p || (c.instance = i, c.state.loading = 5) : (i = Ja.get(l), i || (i = {
            rel: "preload",
            as: "style",
            href: e.href,
            crossOrigin: e.crossOrigin,
            integrity: e.integrity,
            media: e.media,
            hrefLang: e.hrefLang,
            referrerPolicy: e.referrerPolicy
          }, Ja.set(l, i)), R0(
            n,
            l,
            i,
            c.state
          ))), a && t === null)
            throw Error(o(528, ""));
          return c;
        }
        if (a && t !== null)
          throw Error(o(529, ""));
        return null;
      case "script":
        return a = e.async, e = e.src, typeof e == "string" && a && typeof a != "function" && typeof a != "symbol" ? (e = En(e), a = Xt(
          n
        ).hoistableScripts, t = a.get(e), t || (t = {
          type: "script",
          instance: null,
          count: 0,
          state: null
        }, a.set(e, t)), t) : { type: "void", instance: null, count: 0, state: null };
      default:
        throw Error(o(444, l));
    }
  }
  function Tn(l) {
    return 'href="' + qa(l) + '"';
  }
  function Si(l) {
    return 'link[rel="stylesheet"][' + l + "]";
  }
  function ch(l) {
    return L({}, l, {
      "data-precedence": l.precedence,
      precedence: null
    });
  }
  function R0(l, a, e, t) {
    if (a = l.querySelector(
      'link[rel="preload"][as="style"][' + a + "]"
    )) {
      if (a[Yi] !== !0) {
        t.loading = 1;
        return;
      }
    } else
      a = l.createElement("link"), a[Yi] = !0, a.onload = a.onerror = po.bind(null, a), ma(a, "link", e), aa(a), l.head.appendChild(a);
    t.preload = a, a.addEventListener("load", function() {
      return t.loading |= 1;
    }), a.addEventListener("error", function() {
      return t.loading |= 2;
    });
  }
  function En(l) {
    return '[src="' + qa(l) + '"]';
  }
  function ji(l) {
    return "script[async]" + l;
  }
  function sh(l, a, e) {
    if (a.count++, a.instance === null)
      switch (a.type) {
        case "style":
          var t = l.querySelector(
            'style[data-href~="' + qa(e.href) + '"]'
          );
          if (t)
            return a.instance = t, aa(t), t;
          var n = L({}, e, {
            "data-href": e.href,
            "data-precedence": e.precedence,
            href: null,
            precedence: null
          });
          return t = (l.ownerDocument || l).createElement(
            "style"
          ), aa(t), ma(t, "style", n), $u(t, e.precedence, l), a.instance = t;
        case "stylesheet":
          n = Tn(e.href);
          var i = l.querySelector(
            Si(n)
          );
          if (i)
            return a.state.loading |= 4, a.instance = i, aa(i), i;
          t = ch(e), (n = Ja.get(n)) && Hr(t, n), i = (l.ownerDocument || l).createElement("link"), aa(i);
          var c = i;
          return c._p = new Promise(function(s, f) {
            c.onload = s, c.onerror = f;
          }), ma(i, "link", t), a.state.loading |= 4, $u(i, e.precedence, l), a.instance = i;
        case "script":
          return i = En(e.src), (n = l.querySelector(
            ji(i)
          )) ? (a.instance = n, aa(n), n) : (t = e, (n = Ja.get(i)) && (t = L({}, e), Br(t, n)), l = l.ownerDocument || l, n = l.createElement("script"), aa(n), ma(n, "link", t), l.head.appendChild(n), a.instance = n);
        case "void":
          return null;
        default:
          throw Error(o(443, a.type));
      }
    else
      a.type === "stylesheet" && (a.state.loading & 4) === 0 && (t = a.instance, a.state.loading |= 4, $u(t, e.precedence, l));
    return a.instance;
  }
  function $u(l, a, e) {
    for (var t = e.querySelectorAll(
      'link[rel="stylesheet"][data-precedence],style[data-precedence]'
    ), n = t.length ? t[t.length - 1] : null, i = n, c = 0; c < t.length; c++) {
      var s = t[c];
      if (s.dataset.precedence === a) i = s;
      else if (i !== n) break;
    }
    i ? i.parentNode.insertBefore(l, i.nextSibling) : (a = e.nodeType === 9 ? e.head : e, a.insertBefore(l, a.firstChild));
  }
  function Hr(l, a) {
    l.crossOrigin == null && (l.crossOrigin = a.crossOrigin), l.referrerPolicy == null && (l.referrerPolicy = a.referrerPolicy), l.title == null && (l.title = a.title);
  }
  function Br(l, a) {
    l.crossOrigin == null && (l.crossOrigin = a.crossOrigin), l.referrerPolicy == null && (l.referrerPolicy = a.referrerPolicy), l.integrity == null && (l.integrity = a.integrity);
  }
  var Wu = null;
  function rh(l, a, e) {
    if (Wu === null) {
      var t = /* @__PURE__ */ new Map(), n = Wu = /* @__PURE__ */ new Map();
      n.set(e, t);
    } else
      n = Wu, t = n.get(e), t || (t = /* @__PURE__ */ new Map(), n.set(e, t));
    if (t.has(l)) return t;
    for (t.set(l, null), e = e.getElementsByTagName(l), n = 0; n < e.length; n++) {
      var i = e[n];
      if (!(i[Bn] || i[sa] || l === "link" && i.getAttribute("rel") === "stylesheet") && i.namespaceURI !== "http://www.w3.org/2000/svg") {
        var c = i.getAttribute(a) || "";
        c = l + c;
        var s = t.get(c);
        s ? s.push(i) : t.set(c, [i]);
      }
    }
    return t;
  }
  function Yr(l, a, e) {
    l = l.ownerDocument || l, l.head.insertBefore(
      e,
      a === "title" ? l.querySelector("head > title") : null
    );
  }
  function H0(l, a, e) {
    if (e === 1 || a.itemProp != null) return !1;
    switch (l) {
      case "meta":
      case "title":
        return !0;
      case "style":
        if (typeof a.precedence != "string" || typeof a.href != "string" || a.href === "")
          break;
        return !0;
      case "link":
        if (typeof a.rel != "string" || typeof a.href != "string" || a.href === "" || a.onLoad || a.onError)
          break;
        return a.rel === "stylesheet" ? (l = a.disabled, typeof a.precedence == "string" && l == null) : !0;
      case "script":
        if (a.async && typeof a.async != "function" && typeof a.async != "symbol" && !a.onLoad && !a.onError && a.src && typeof a.src == "string")
          return !0;
    }
    return !1;
  }
  function oh(l, a) {
    return l === "img" && a.src != null && a.src !== "" && a.onLoad == null && a.loading !== "lazy";
  }
  function fh(l) {
    return !(l.type === "stylesheet" && (l.state.loading & 3) === 0);
  }
  function dh(l) {
    return (l.width || 100) * (l.height || 100) * (typeof devicePixelRatio == "number" ? devicePixelRatio : 1) * 0.25;
  }
  function mh(l, a) {
    typeof a.decode == "function" && (l.imgCount++, a.complete || (l.imgBytes += dh(a), l.suspenseyImages.push(a)), l = q0.bind(l), a.decode().then(l, l));
  }
  function B0(l, a, e, t) {
    if (e.type === "stylesheet" && (typeof t.media != "string" || matchMedia(t.media).matches !== !1) && (e.state.loading & 4) === 0) {
      if (e.instance === null) {
        var n = Tn(t.href), i = a.querySelector(
          Si(n)
        );
        if (i) {
          a = i._p, a !== null && typeof a == "object" && typeof a.then == "function" && (l.count++, l = Ni.bind(l), a.then(l, l)), e.state.loading |= 4, e.instance = i, aa(i);
          return;
        }
        i = a.ownerDocument || a, t = ch(t), (n = Ja.get(n)) && Hr(t, n), i = i.createElement("link"), aa(i);
        var c = i;
        c._p = new Promise(function(s, f) {
          c.onload = s, c.onerror = f;
        }), ma(i, "link", t), e.instance = i;
      }
      l.stylesheets === null && (l.stylesheets = /* @__PURE__ */ new Map()), l.stylesheets.set(e, a), (a = e.state.preload) && (e.state.loading & 3) === 0 && (l.count++, e = Ni.bind(l), a.addEventListener("load", e), a.addEventListener("error", e));
    }
  }
  var Fu = 0;
  function Y0(l, a) {
    return l.stylesheets && l.count === 0 && Pu(l, l.stylesheets), 0 < l.count || 0 < l.imgCount ? function(e) {
      var t = setTimeout(function() {
        if (l.stylesheets && Pu(l, l.stylesheets), l.unsuspend) {
          var i = l.unsuspend;
          l.unsuspend = null, i();
        }
      }, 6e4 + a);
      0 < l.imgBytes && Fu === 0 && (Fu = 62500 * e0());
      var n = setTimeout(
        function() {
          if (l.waitingForImages = !1, l.count === 0 && (l.stylesheets && Pu(l, l.stylesheets), l.unsuspend)) {
            var i = l.unsuspend;
            l.unsuspend = null, i();
          }
        },
        (l.imgBytes > Fu ? 50 : 800) + a
      );
      return l.unsuspend = e, function() {
        l.unsuspend = null, clearTimeout(t), clearTimeout(n);
      };
    } : null;
  }
  function hh(l) {
    if (l.count === 0 && (l.imgCount === 0 || !l.waitingForImages)) {
      if (l.stylesheets) Pu(l, l.stylesheets);
      else if (l.unsuspend) {
        var a = l.unsuspend;
        l.unsuspend = null, a();
      }
    }
  }
  function Ni() {
    this.count--, hh(this);
  }
  function q0() {
    this.imgCount--, hh(this);
  }
  var Iu = null;
  function Pu(l, a) {
    l.stylesheets = null, l.unsuspend !== null && (l.count++, Iu = /* @__PURE__ */ new Map(), a.forEach(G0, l), Iu = null, Ni.call(l));
  }
  function G0(l, a) {
    if (!(a.state.loading & 4)) {
      var e = Iu.get(l);
      if (e) var t = e.get(null);
      else {
        e = /* @__PURE__ */ new Map(), Iu.set(l, e);
        for (var n = l.querySelectorAll(
          "link[data-precedence],style[data-precedence]"
        ), i = 0; i < n.length; i++) {
          var c = n[i];
          (c.nodeName === "LINK" || c.getAttribute("media") !== "not all") && (e.set(c.dataset.precedence, c), t = c);
        }
        t && e.set(null, t);
      }
      n = a.instance, c = n.getAttribute("data-precedence"), i = e.get(c) || t, i === t && e.set(null, n), e.set(c, n), this.count++, t = Ni.bind(this), n.addEventListener("load", t), n.addEventListener("error", t), i ? i.parentNode.insertBefore(n, i.nextSibling) : (l = l.nodeType === 9 ? l.head : l, l.insertBefore(n, l.firstChild)), a.state.loading |= 4;
    }
  }
  var zn = {
    $$typeof: wl,
    Provider: null,
    Consumer: null,
    _currentValue: za,
    _currentValue2: za,
    _threadCount: 0
  };
  function Q0(l, a, e, t, n, i, c, s, f) {
    this.tag = 1, this.containerInfo = l, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = yc(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = yc(0), this.hiddenUpdates = yc(null), this.identifierPrefix = t, this.onUncaughtError = n, this.onCaughtError = i, this.onRecoverableError = c, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = f, this.transitionTypes = null, this.incompleteTransitions = /* @__PURE__ */ new Map();
  }
  function vh(l, a, e, t, n, i, c, s, f, p, N, z) {
    return l = new Q0(
      l,
      a,
      e,
      c,
      f,
      p,
      N,
      z,
      s
    ), a = 1, i === !0 && (a |= 24), i = ja(3, null, null, a), l.current = i, i.stateNode = l, a = Pc(), a.refCount++, l.pooledCache = a, a.refCount++, i.memoizedState = {
      element: t,
      isDehydrated: e,
      cache: a
    }, ts(i), l;
  }
  function gh(l) {
    return l ? (l = It, l) : It;
  }
  function ph(l, a, e, t, n, i) {
    n = gh(n), t.context === null ? t.context = n : t.pendingContext = n, t = Ke(a), t.payload = { element: e }, i = i === void 0 ? null : i, i !== null && (t.callback = i), e = Je(l, t, a), e !== null && (Ea(e, l, a), li(e, l, a));
  }
  function yh(l, a) {
    if (l = l.memoizedState, l !== null && l.dehydrated !== null) {
      var e = l.retryLane;
      l.retryLane = e !== 0 && e < a ? e : a;
    }
  }
  function qr(l, a) {
    yh(l, a), (l = l.alternate) && yh(l, a);
  }
  function xh(l) {
    if (l.tag === 13 || l.tag === 31) {
      var a = pt(l, 67108864);
      a !== null && Ea(a, l, 67108864), qr(l, 67108864);
    }
  }
  function bh(l) {
    if (l.tag === 13 || l.tag === 31) {
      var a = Ba();
      a = xc(a);
      var e = pt(l, a);
      e !== null && Ea(e, l, a), qr(l, a);
    }
  }
  var On = !0;
  function X0(l, a, e, t) {
    var n = k.T;
    k.T = null;
    var i = ll.p;
    try {
      ll.p = 2, Gr(l, a, e, t);
    } finally {
      ll.p = i, k.T = n;
    }
  }
  function L0(l, a, e, t) {
    var n = k.T;
    k.T = null;
    var i = ll.p;
    try {
      ll.p = 8, Gr(l, a, e, t);
    } finally {
      ll.p = i, k.T = n;
    }
  }
  function Gr(l, a, e, t) {
    if (On) {
      var n = Qr(t);
      if (n === null)
        Sr(
          l,
          a,
          t,
          lc,
          e
        ), jh(l, t);
      else if (V0(
        n,
        l,
        a,
        e,
        t
      ))
        t.stopPropagation();
      else if (jh(l, t), a & 4 && -1 < Z0.indexOf(l)) {
        for (; n !== null; ) {
          var i = Qt(n);
          if (i !== null)
            switch (i.tag) {
              case 3:
                if (i = i.stateNode, i.current.memoizedState.isDehydrated) {
                  var c = dt(i.pendingLanes);
                  if (c !== 0) {
                    var s = i;
                    for (s.pendingLanes |= 2, s.entangledLanes |= 2; c; ) {
                      var f = 1 << 31 - Aa(c);
                      s.entanglements[1] |= f, c &= ~f;
                    }
                    ge(i), (Al & 6) === 0 && (qu = Oa() + 500, gi(0));
                  }
                }
                break;
              case 31:
              case 13:
                s = pt(i, 2), s !== null && Ea(s, i, 2), Xu(), qr(i, 2);
            }
          if (i = Qr(t), i === null && Sr(
            l,
            a,
            t,
            lc,
            e
          ), i === n) break;
          n = i;
        }
        n !== null && t.stopPropagation();
      } else
        Sr(
          l,
          a,
          t,
          null,
          e
        );
    }
  }
  function Qr(l) {
    return l = Ec(l), Xr(l);
  }
  var lc = null;
  function Xr(l) {
    if (lc = null, l = mt(l), l !== null) {
      var a = Y(l);
      if (a === null) l = null;
      else {
        var e = a.tag;
        if (e === 13) {
          if (l = X(a), l !== null) return l;
          l = null;
        } else if (e === 31) {
          if (l = M(a), l !== null) return l;
          l = null;
        } else if (e === 3) {
          if (a.stateNode.current.memoizedState.isDehydrated)
            return a.tag === 3 ? a.stateNode.containerInfo : null;
          l = null;
        } else a !== l && (l = null);
      }
    }
    return lc = l, null;
  }
  function Sh(l) {
    switch (l) {
      case "beforetoggle":
      case "cancel":
      case "click":
      case "close":
      case "contextmenu":
      case "copy":
      case "cut":
      case "auxclick":
      case "dblclick":
      case "dragend":
      case "dragstart":
      case "drop":
      case "focusin":
      case "focusout":
      case "input":
      case "invalid":
      case "keydown":
      case "keypress":
      case "keyup":
      case "mousedown":
      case "mouseup":
      case "paste":
      case "pause":
      case "play":
      case "pointercancel":
      case "pointerdown":
      case "pointerup":
      case "ratechange":
      case "reset":
      case "seeked":
      case "submit":
      case "toggle":
      case "touchcancel":
      case "touchend":
      case "touchstart":
      case "volumechange":
      case "change":
      case "selectionchange":
      case "textInput":
      case "compositionstart":
      case "compositionend":
      case "compositionupdate":
      case "beforeblur":
      case "afterblur":
      case "beforeinput":
      case "blur":
      case "fullscreenchange":
      case "fullscreenerror":
      case "focus":
      case "hashchange":
      case "popstate":
      case "select":
      case "selectstart":
        return 2;
      case "drag":
      case "dragenter":
      case "dragexit":
      case "dragleave":
      case "dragover":
      case "mousemove":
      case "mouseout":
      case "mouseover":
      case "pointermove":
      case "pointerout":
      case "pointerover":
      case "resize":
      case "scroll":
      case "touchmove":
      case "wheel":
      case "mouseenter":
      case "mouseleave":
      case "pointerenter":
      case "pointerleave":
        return 8;
      case "message":
        switch (ev()) {
          case no:
            return 2;
          case io:
            return 8;
          case Mi:
          case tv:
            return 32;
          case uo:
            return 268435456;
          default:
            return 32;
        }
      default:
        return 32;
    }
  }
  var Lr = !1, it = null, ut = null, ct = null, _i = /* @__PURE__ */ new Map(), Ti = /* @__PURE__ */ new Map(), st = [], Z0 = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(
    " "
  );
  function jh(l, a) {
    switch (l) {
      case "focusin":
      case "focusout":
        it = null;
        break;
      case "dragenter":
      case "dragleave":
        ut = null;
        break;
      case "mouseover":
      case "mouseout":
        ct = null;
        break;
      case "pointerover":
      case "pointerout":
        _i.delete(a.pointerId);
        break;
      case "gotpointercapture":
      case "lostpointercapture":
        Ti.delete(a.pointerId);
    }
  }
  function Ei(l, a, e, t, n, i) {
    return l === null || l.nativeEvent !== i ? (l = {
      blockedOn: a,
      domEventName: e,
      eventSystemFlags: t,
      nativeEvent: i,
      targetContainers: [n]
    }, a !== null && (a = Qt(a), a !== null && xh(a)), l) : (l.eventSystemFlags |= t, a = l.targetContainers, n !== null && a.indexOf(n) === -1 && a.push(n), l);
  }
  function V0(l, a, e, t, n) {
    switch (a) {
      case "focusin":
        return it = Ei(
          it,
          l,
          a,
          e,
          t,
          n
        ), !0;
      case "dragenter":
        return ut = Ei(
          ut,
          l,
          a,
          e,
          t,
          n
        ), !0;
      case "mouseover":
        return ct = Ei(
          ct,
          l,
          a,
          e,
          t,
          n
        ), !0;
      case "pointerover":
        var i = n.pointerId;
        return _i.set(
          i,
          Ei(
            _i.get(i) || null,
            l,
            a,
            e,
            t,
            n
          )
        ), !0;
      case "gotpointercapture":
        return i = n.pointerId, Ti.set(
          i,
          Ei(
            Ti.get(i) || null,
            l,
            a,
            e,
            t,
            n
          )
        ), !0;
    }
    return !1;
  }
  function Nh(l) {
    var a = mt(l.target);
    if (a !== null) {
      var e = Y(a);
      if (e !== null) {
        if (a = e.tag, a === 13) {
          if (a = X(e), a !== null) {
            l.blockedOn = a, ho(l.priority, function() {
              bh(e);
            });
            return;
          }
        } else if (a === 31) {
          if (a = M(e), a !== null) {
            l.blockedOn = a, ho(l.priority, function() {
              bh(e);
            });
            return;
          }
        } else if (a === 3 && e.stateNode.current.memoizedState.isDehydrated) {
          l.blockedOn = e.tag === 3 ? e.stateNode.containerInfo : null;
          return;
        }
      }
    }
    l.blockedOn = null;
  }
  function ac(l) {
    if (l.blockedOn !== null) return !1;
    for (var a = l.targetContainers; 0 < a.length; ) {
      var e = Qr(l.nativeEvent);
      if (e === null) {
        e = l.nativeEvent;
        var t = new e.constructor(
          e.type,
          e
        );
        Tc = t, e.target.dispatchEvent(t), Tc = null;
      } else
        return a = Qt(e), a !== null && xh(a), l.blockedOn = e, !1;
      a.shift();
    }
    return !0;
  }
  function _h(l, a, e) {
    ac(l) && e.delete(a);
  }
  function K0() {
    Lr = !1, it !== null && ac(it) && (it = null), ut !== null && ac(ut) && (ut = null), ct !== null && ac(ct) && (ct = null), _i.forEach(_h), Ti.forEach(_h);
  }
  function ec(l, a) {
    l.blockedOn === a && (l.blockedOn = null, Lr || (Lr = !0, r.unstable_scheduleCallback(
      r.unstable_NormalPriority,
      K0
    )));
  }
  var tc = null;
  function Th(l) {
    tc !== l && (tc = l, r.unstable_scheduleCallback(
      r.unstable_NormalPriority,
      function() {
        tc === l && (tc = null);
        for (var a = 0; a < l.length; a += 3) {
          var e = l[a], t = l[a + 1], n = l[a + 2];
          if (typeof t != "function") {
            if (Xr(t || e) === null)
              continue;
            break;
          }
          var i = Qt(e);
          i !== null && (l.splice(a, 3), a -= 3, _s(
            i,
            {
              pending: !0,
              data: n,
              method: e.method,
              action: t
            },
            t,
            n
          ));
        }
      }
    ));
  }
  function Cn(l) {
    function a(f) {
      return ec(f, l);
    }
    it !== null && ec(it, l), ut !== null && ec(ut, l), ct !== null && ec(ct, l), _i.forEach(a), Ti.forEach(a);
    for (var e = 0; e < st.length; e++) {
      var t = st[e];
      t.blockedOn === l && (t.blockedOn = null);
    }
    for (; 0 < st.length && (e = st[0], e.blockedOn === null); )
      Nh(e), e.blockedOn === null && st.shift();
    if (e = (l.ownerDocument || l).$$reactFormReplay, e != null)
      for (t = 0; t < e.length; t += 3) {
        var n = e[t], i = e[t + 1], c = n[Sa] || null;
        if (typeof i == "function")
          c || Th(e);
        else if (c) {
          var s = null;
          if (i && i.hasAttribute("formAction")) {
            if (n = i, c = i[Sa] || null)
              s = c.formAction;
            else if (Xr(n) !== null) continue;
          } else s = c.action;
          typeof s == "function" ? e[t + 1] = s : (e.splice(t, 3), t -= 3), Th(e);
        }
      }
  }
  function Eh() {
    function l(i) {
      i.canIntercept && i.info === "react-transition" && i.intercept({
        handler: function() {
          return new Promise(function(c) {
            return n = c;
          });
        },
        focusReset: "manual",
        scroll: "manual"
      });
    }
    function a() {
      n !== null && (n(), n = null), t || setTimeout(e, 20);
    }
    function e() {
      if (!t && !navigation.transition) {
        var i = navigation.currentEntry;
        i && i.url != null && navigation.navigate(i.url, {
          state: i.getState(),
          info: "react-transition",
          history: "replace"
        });
      }
    }
    if (typeof navigation == "object") {
      var t = !1, n = null;
      return navigation.addEventListener("navigate", l), navigation.addEventListener("navigatesuccess", a), navigation.addEventListener("navigateerror", a), setTimeout(e, 100), function() {
        t = !0, navigation.removeEventListener("navigate", l), navigation.removeEventListener("navigatesuccess", a), navigation.removeEventListener("navigateerror", a), n !== null && (n(), n = null);
      };
    }
  }
  function Zr(l) {
    this._internalRoot = l;
  }
  nc.prototype.render = Zr.prototype.render = function(l) {
    var a = this._internalRoot;
    if (a === null) throw Error(o(409));
    var e = a.current, t = Ba();
    ph(e, t, l, a, null, null);
  }, nc.prototype.unmount = Zr.prototype.unmount = function() {
    var l = this._internalRoot;
    if (l !== null) {
      this._internalRoot = null;
      var a = l.containerInfo;
      ph(l.current, 2, null, l, null, null), Xu(), a[Gt] = null;
    }
  };
  function nc(l) {
    this._internalRoot = l;
  }
  nc.prototype.unstable_scheduleHydration = function(l) {
    if (l) {
      var a = mo();
      l = { blockedOn: null, target: l, priority: a };
      for (var e = 0; e < st.length && a !== 0 && a < st[e].priority; e++) ;
      st.splice(e, 0, l), e === 0 && Nh(l);
    }
  };
  var zh = d.version;
  if (zh !== "19.3.1")
    throw Error(
      o(
        527,
        zh,
        "19.3.1"
      )
    );
  ll.findDOMNode = function(l) {
    var a = l._reactInternals;
    if (a === void 0)
      throw typeof l.render == "function" ? Error(o(188)) : (l = Object.keys(l).join(","), Error(o(268, l)));
    return l = R(a), l = l !== null ? _(l) : null, l = l === null ? null : l.stateNode, l;
  };
  var J0 = {
    bundleType: 0,
    version: "19.3.1",
    rendererPackageName: "react-dom",
    currentDispatcherRef: k,
    reconcilerVersion: "19.3.1"
  };
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
    var ic = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!ic.isDisabled && ic.supportsFiber)
      try {
        Un = ic.inject(
          J0
        ), Ca = ic;
      } catch {
      }
  }
  return Oi.createRoot = function(l, a) {
    if (!w(l)) throw Error(o(299));
    var e = !1, t = "", n = gd, i = pd, c = yd;
    return a != null && (a.unstable_strictMode === !0 && (e = !0), a.identifierPrefix !== void 0 && (t = a.identifierPrefix), a.onUncaughtError !== void 0 && (n = a.onUncaughtError), a.onCaughtError !== void 0 && (i = a.onCaughtError), a.onRecoverableError !== void 0 && (c = a.onRecoverableError)), a = vh(
      l,
      1,
      !1,
      null,
      null,
      e,
      t,
      null,
      n,
      i,
      c,
      Eh
    ), l[Gt] = a.current, br(l), new Zr(a);
  }, Oi.hydrateRoot = function(l, a, e) {
    if (!w(l)) throw Error(o(299));
    var t = !1, n = "", i = gd, c = pd, s = yd, f = null;
    return e != null && (e.unstable_strictMode === !0 && (t = !0), e.identifierPrefix !== void 0 && (n = e.identifierPrefix), e.onUncaughtError !== void 0 && (i = e.onUncaughtError), e.onCaughtError !== void 0 && (c = e.onCaughtError), e.onRecoverableError !== void 0 && (s = e.onRecoverableError), e.formState !== void 0 && (f = e.formState)), a = vh(
      l,
      1,
      !0,
      a,
      e ?? null,
      t,
      n,
      f,
      i,
      c,
      s,
      Eh
    ), a.context = gh(null), e = a.current, t = Ba(), t = xc(t), n = Ke(t), n.callback = null, Je(e, n, t), e = t, a.current.lanes = e, Hn(a, e), ge(a), l[Gt] = a.current, br(l), new nc(a);
  }, Oi.version = "19.3.1", Oi;
}
var Bh;
function op() {
  if (Bh) return Kr.exports;
  Bh = 1;
  function r() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(r);
      } catch (d) {
        console.error(d);
      }
  }
  return r(), Kr.exports = rp(), Kr.exports;
}
var Kh = op(), A = Pr();
const Jh = "/image-archive/api/v1";
async function xl(r, d) {
  const b = await Zh(Jh + r, d);
  if (!b.ok) {
    let o = `HTTP ${b.status}`;
    try {
      const w = await b.json();
      w?.error?.message && (o = w.error.message);
    } catch {
    }
    throw new Error(o);
  }
  return await b.json();
}
function Rt(r) {
  const d = new URLSearchParams();
  for (const [o, w] of Object.entries(r))
    w == null || w === "" || d.set(o, String(w));
  const b = d.toString();
  return b ? `?${b}` : "";
}
const gl = {
  health: () => xl("/health"),
  dashboard: () => xl("/dashboard/summary"),
  coverage: () => xl("/dashboard/coverage"),
  status: () => xl("/dashboard/status"),
  indexStatus: () => xl("/admin/index-status"),
  reindex: (r = !1) => xl("/admin/reindex", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ force: r })
  }),
  search: (r) => xl(`/search${Rt({ q: r, limit: 5 })}`),
  images: (r) => xl(`/images${Rt(r)}`),
  imageIds: (r) => xl(`/images/ids${Rt(r)}`),
  image: (r) => xl(`/images/${r}`),
  filters: () => xl("/images/filters"),
  annotateImage: (r, d) => xl(`/images/${r}/annotations`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(d)
  }),
  annotateBatch: (r) => xl("/images/annotations/batch", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(r)
  }),
  workflows: (r) => xl(`/workflows${Rt(r)}`),
  workflow: (r) => xl(`/workflows/${r}`),
  renameWorkflow: (r, d) => xl(
    `/workflows/${r}/annotations`,
    { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ alias: d }) }
  ),
  workflowFile: async (r, d) => {
    const b = await Zh(`${Jh}/workflows/${r}/file${Rt({ kind: d })}`);
    if (!b.ok) throw new Error(`HTTP ${b.status}`);
    return await b.json();
  },
  prompts: (r) => xl(`/prompts${Rt(r)}`),
  prompt: (r) => xl(`/prompts/${r}`),
  annotatePrompt: (r, d) => xl(`/prompts/${r}/annotations`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ favorite: d })
  }),
  renamePrompt: (r, d) => xl(`/prompts/${r}/annotations`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: d })
  }),
  tags: () => xl("/tags"),
  folders: () => xl("/folders"),
  createTag: (r) => xl("/tags", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: r }) }),
  createFolder: (r) => xl("/folders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: r }) }),
  deleteTag: (r) => xl(`/tags/${r}`, { method: "DELETE" }),
  deleteFolder: (r) => xl(`/folders/${r}`, { method: "DELETE" }),
  reviews: (r) => xl(`/reviews${Rt({ status: r })}`),
  resolveReview: (r, d) => xl(`/reviews/${r}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(d)
  }),
  resolveReviewBatch: (r) => xl("/reviews/batch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(r)
  }),
  deletionPreview: (r) => xl("/images/delete/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: r })
  }),
  deleteExecute: (r) => xl("/images/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ job_id: r })
  }),
  deletionStatus: (r) => xl(`/deletions/${r}`),
  unlinkImage: (r) => xl(`/images/${r}/unlink`, { method: "POST" }),
  backups: () => xl("/admin/backups"),
  createBackup: () => xl("/admin/backups", { method: "POST" }),
  restoreBackup: (r) => xl(`/admin/backups/${r}/restore`, { method: "POST" })
};
function Pl(...r) {
  return r.filter(Boolean).join(" ");
}
function ft(r) {
  if (r == null || !Number.isFinite(r)) return "未记录";
  if (r < 1024) return `${r} B`;
  const d = ["KB", "MB", "GB", "TB"];
  let b = r / 1024, o = 0;
  for (; b >= 1024 && o < d.length - 1; )
    b /= 1024, o += 1;
  return `${b.toFixed(b >= 10 ? 1 : 2)} ${d[o]}`;
}
function Me(r) {
  if (!r) return "未记录";
  const d = Date.parse(r.includes("T") ? r : r.replace(" ", "T"));
  if (Number.isNaN(d)) return r;
  const b = new Date(d), o = (w) => String(w).padStart(2, "0");
  return `${b.getFullYear()}-${o(b.getMonth() + 1)}-${o(b.getDate())} ${o(b.getHours())}:${o(b.getMinutes())}`;
}
function Dn(r) {
  if (!r) return "—";
  const d = Date.parse(r.includes("T") ? r : r.replace(" ", "T"));
  if (Number.isNaN(d)) return r;
  const b = Math.round((Date.now() - d) / 1e3);
  return b < 60 ? "刚刚" : b < 3600 ? `${Math.floor(b / 60)} 分钟前` : b < 86400 ? `${Math.floor(b / 3600)} 小时前` : b < 86400 * 30 ? `${Math.floor(b / 86400)} 天前` : Me(r);
}
function kh(r, d = 34) {
  return r ? r.length > d ? `${r.slice(0, d - 1)}…` : r : "未命名";
}
const Yh = {
  image_metadata: "图片元数据",
  image_file_fallback: "图片文件内嵌",
  task_metadata_fallback: "任务级补充",
  image_universal_metadata: "图片通用元数据",
  image_prompt_graph: "图片内嵌 Prompt Graph",
  history_api_graph: "History API Graph",
  task_universal_fallback: "任务级参数",
  unknown: "未记录"
};
function cc(r) {
  return r ? Yh[r] ?? r : Yh.unknown;
}
function ka({ label: r }) {
  return /* @__PURE__ */ u.jsxs("div", { className: "ia-loading", children: [
    /* @__PURE__ */ u.jsx("span", { className: "ia-spin" }),
    r ?? "加载中…"
  ] });
}
function te({ error: r, onRetry: d }) {
  return r ? /* @__PURE__ */ u.jsxs("div", { className: "ia-error", children: [
    r,
    d ? /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", style: { marginLeft: 10 }, onClick: d, children: "重试" }) : null
  ] }) : null;
}
function ia({ children: r, hint: d }) {
  return /* @__PURE__ */ u.jsxs("div", { className: "ia-empty", children: [
    /* @__PURE__ */ u.jsx("div", { children: r ?? "暂无数据" }),
    d ? /* @__PURE__ */ u.jsx("div", { style: { marginTop: 4, color: "#6f7f99", fontSize: 11 }, children: d }) : null
  ] });
}
function va({ tone: r, dot: d, children: b }) {
  return /* @__PURE__ */ u.jsxs("span", { className: Pl("ia-chip", r), children: [
    d ? /* @__PURE__ */ u.jsx("span", { className: Pl("ia-dot", r) }) : null,
    b
  ] });
}
function De({
  title: r,
  actions: d,
  children: b,
  defaultOpen: o = !0
}) {
  const [w, Y] = A.useState(o);
  return /* @__PURE__ */ u.jsxs("div", { className: "ia-group", children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-group-head", onClick: () => Y((X) => !X), style: { cursor: "pointer" }, children: [
      /* @__PURE__ */ u.jsx("span", { style: { color: "#5d769b", fontSize: 10 }, children: w ? "▾" : "▸" }),
      r,
      d ? /* @__PURE__ */ u.jsx("span", { onClick: (X) => X.stopPropagation(), style: { marginLeft: "auto", display: "flex", gap: 6 }, children: d }) : null
    ] }),
    w ? /* @__PURE__ */ u.jsx("div", { className: "ia-group-body", children: b }) : null
  ] });
}
function Ql({
  label: r,
  value: d,
  mono: b,
  title: o
}) {
  const w = d == null || d === "";
  return /* @__PURE__ */ u.jsxs("dl", { className: "ia-field", children: [
    /* @__PURE__ */ u.jsx("dt", { children: r }),
    /* @__PURE__ */ u.jsx("dd", { className: Pl(b && !w ? "ia-mono" : "", w ? "ia-missing" : ""), title: o, children: w ? "未记录" : d })
  ] });
}
function Bt({ text: r, label: d = "复制" }) {
  const [b, o] = A.useState(!1);
  return /* @__PURE__ */ u.jsx(
    "button",
    {
      className: "ia-btn sm",
      disabled: !r,
      onClick: async () => {
        try {
          await ap(r);
        } catch {
          Nl({ severity: "error", summary: "复制失败", detail: "请手动选择文本" });
          return;
        }
        o(!0), window.setTimeout(() => o(!1), 1400);
      },
      children: b ? "已复制" : d
    }
  );
}
function $a(r, d) {
  const [b, o] = A.useState(null), [w, Y] = A.useState(null), [X, M] = A.useState(!0), [O, R] = A.useState(0), _ = A.useRef(0);
  A.useEffect(() => {
    const H = ++_.current;
    M(!0), Y(null), r().then(($) => {
      H === _.current && o($);
    }).catch(($) => {
      H === _.current && Y($ instanceof Error ? $.message : String($));
    }).finally(() => {
      H === _.current && M(!1);
    });
  }, [...d, O]);
  const x = A.useCallback(() => R((H) => H + 1), []);
  return { data: b, error: w, loading: X, reload: x };
}
function oc(r, d = 320) {
  const [b, o] = A.useState(r);
  return A.useEffect(() => {
    const w = window.setTimeout(() => o(r), d);
    return () => window.clearTimeout(w);
  }, [r, d]), b;
}
function fp({ src: r, onClose: d }) {
  return A.useEffect(() => {
    if (!r) return;
    const b = (o) => {
      o.key === "Escape" && d();
    };
    return window.addEventListener("keydown", b), () => window.removeEventListener("keydown", b);
  }, [r, d]), r ? /* @__PURE__ */ u.jsx("div", { className: "ia-lightbox", onClick: d, children: /* @__PURE__ */ u.jsx("img", { src: r, alt: "" }) }) : null;
}
function $h({
  item: r,
  selected: d,
  selecting: b = !1,
  onSelect: o,
  onOpen: w,
  onFavorite: Y
}) {
  const X = r.thumbnail_url ?? r.thumb_url ?? r.file_url ?? "";
  return /* @__PURE__ */ u.jsxs("div", { className: Pl("ia-card", d && "selected", b && "selecting"), children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-card-media", onClick: b ? o : w, children: [
      /* @__PURE__ */ u.jsx("img", { src: X, alt: r.filename, loading: "lazy" }),
      /* @__PURE__ */ u.jsx(
        "span",
        {
          className: Pl("ia-check", d && "on"),
          onClick: (M) => {
            M.stopPropagation(), o();
          },
          title: "选择",
          children: d ? "✓" : ""
        }
      ),
      /* @__PURE__ */ u.jsx("span", { className: "ia-card-hover", children: /* @__PURE__ */ u.jsx(
        "button",
        {
          className: Pl("ia-icon-btn", r.favorite && "on"),
          title: r.favorite ? "取消收藏" : "收藏",
          onClick: (M) => {
            M.stopPropagation(), Y();
          },
          children: r.favorite ? "★" : "☆"
        }
      ) })
    ] }),
    /* @__PURE__ */ u.jsxs("div", { className: "ia-card-body", children: [
      /* @__PURE__ */ u.jsx("div", { className: "ia-card-name ia-clamp1", title: r.filename, children: r.filename }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
        /* @__PURE__ */ u.jsx("span", { children: r.width && r.height ? `${r.width}×${r.height}` : "尺寸未记录" }),
        r.sampler ? /* @__PURE__ */ u.jsx("span", { children: r.sampler }) : null,
        r.steps ? /* @__PURE__ */ u.jsxs("span", { children: [
          r.steps,
          " steps"
        ] }) : null
      ] }),
      /* @__PURE__ */ u.jsx("div", { className: "ia-card-meta", children: /* @__PURE__ */ u.jsx("span", { children: Dn(r.created_at ?? r.archived_at) }) })
    ] })
  ] });
}
const dp = {
  MODEL: "#39D8F2",
  CLIP: "#9B7BFF",
  VAE: "#35C98A",
  LATENT: "#E9B65A",
  CONDITIONING: "#EF8FB5",
  IMAGE: "#91A2BB",
  MASK: "#E9B65A",
  CONTROL_NET: "#9B7BFF"
}, uc = {
  loader: "#39D8F2",
  sampler: "#9B7BFF",
  text: "#35C98A",
  save: "#E9B65A"
};
function mp(r) {
  const d = r.toLowerCase();
  return d.includes("loader") ? uc.loader : d.includes("sampler") || d.includes("guidance") ? uc.sampler : d.includes("text") || d.includes("prompt") || d.includes("cliptext") ? uc.text : d.includes("save") || d.includes("preview") ? uc.save : "#91A2BB";
}
function Wh({ data: r, height: d = 380 }) {
  const b = A.useMemo(() => {
    const M = Array.isArray(r?.nodes) ? r?.nodes : [], O = Array.isArray(r?.links) ? r?.links : [];
    if (!M.length) return null;
    const R = M.map((Z) => {
      const C = Array.isArray(Z.pos) ? Z.pos : [0, 0], ol = Array.isArray(Z.size) ? Z.size : [210, 60];
      return {
        id: String(Z.id),
        title: Z.title || Z.type || `Node ${Z.id}`,
        type: Z.type || "",
        x: Number(C[0]) || 0,
        y: Number(C[1]) || 0,
        w: Number(ol[0]) || 210,
        h: Number(ol[1]) || 60
      };
    }), _ = new Map(R.map((Z) => [Z.id, Z])), x = [];
    for (const Z of O) {
      if (!Array.isArray(Z) || Z.length < 6) continue;
      const C = _.get(String(Z[1])), ol = _.get(String(Z[3]));
      if (!C || !ol) continue;
      const ul = String(Z[5] ?? "").toUpperCase();
      x.push({ from: C, to: ol, color: dp[ul] ?? "#4c6a8f", key: `${Z[0]}` });
    }
    const H = Math.min(...R.map((Z) => Z.x)), $ = Math.min(...R.map((Z) => Z.y)), ml = Math.max(...R.map((Z) => Z.x + Z.w)), rl = Math.max(...R.map((Z) => Z.y + Z.h));
    return { boxes: R, edges: x, minX: H, minY: $, maxX: ml, maxY: rl };
  }, [r]);
  if (!b) return /* @__PURE__ */ u.jsx(ia, { children: "没有可显示的 UI 工作流图" });
  const o = 40, w = Math.max(1, b.maxX - b.minX), Y = Math.max(1, b.maxY - b.minY), X = `${b.minX - o} ${b.minY - o} ${w + o * 2} ${Y + o * 2}`;
  return /* @__PURE__ */ u.jsxs("svg", { className: "ia-graph", viewBox: X, style: { height: d }, preserveAspectRatio: "xMidYMid meet", role: "img", children: [
    b.edges.map((M) => {
      const O = M.from.x + M.from.w, R = M.from.y + M.from.h / 2, _ = M.to.x, x = M.to.y + M.to.h / 2, H = Math.max(30, Math.abs(_ - O) / 2);
      return /* @__PURE__ */ u.jsx(
        "path",
        {
          d: `M ${O} ${R} C ${O + H} ${R}, ${_ - H} ${x}, ${_} ${x}`,
          fill: "none",
          stroke: M.color,
          strokeWidth: 2.2,
          strokeOpacity: 0.72
        },
        M.key
      );
    }),
    b.boxes.map((M) => /* @__PURE__ */ u.jsxs("g", { children: [
      /* @__PURE__ */ u.jsx("rect", { x: M.x, y: M.y, width: M.w, height: M.h, rx: 8, fill: "#111A2B", stroke: "#2b405c" }),
      /* @__PURE__ */ u.jsx("rect", { x: M.x, y: M.y, width: 4, height: M.h, rx: 2, fill: mp(M.type) }),
      /* @__PURE__ */ u.jsx("text", { x: M.x + 14, y: M.y + 20, fill: "#E8F0FC", fontSize: 12, children: M.title.length > 26 ? `${M.title.slice(0, 25)}…` : M.title }),
      /* @__PURE__ */ u.jsxs("text", { x: M.x + 14, y: M.y + 38, fill: "#6f8bb0", fontSize: 10, children: [
        "#",
        M.id,
        " · ",
        M.type.length > 24 ? `${M.type.slice(0, 23)}…` : M.type
      ] })
    ] }, M.id))
  ] });
}
async function sc(r) {
  if (!Vh())
    return Nl({
      severity: "warn",
      summary: "当前版本不支持独立标签页加载",
      detail: "为避免覆盖当前画布，已禁用加载；可用「下载 UI JSON」拿到文件后手动导入。"
    }), !1;
  try {
    const d = await gl.workflowFile(r, "ui");
    return await F0(d), Nl({ severity: "success", summary: "工作流已在新标签页打开", detail: "未执行，是否运行由你决定" }), !0;
  } catch (d) {
    return Nl({
      severity: "error",
      summary: "工作流加载失败",
      detail: d instanceof Error ? d.message : String(d)
    }), !1;
  }
}
function hp(r, d) {
  const b = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }), o = URL.createObjectURL(b), w = document.createElement("a");
  w.href = o, w.download = r, document.body.appendChild(w), w.click(), w.remove(), URL.revokeObjectURL(o);
}
async function rc(r, d, b) {
  try {
    const o = await gl.workflowFile(r, d), w = d === "ui" ? "workflow" : "workflow_api";
    hp(`${b.replace(/[\\/:*?"<>|]/g, "_")}.${w}.json`, o);
  } catch (o) {
    Nl({
      severity: "error",
      summary: "下载失败",
      detail: o instanceof Error ? o.message : String(o)
    });
  }
}
function An({ label: r, value: d, hint: b }) {
  return /* @__PURE__ */ u.jsxs("div", { className: "ia-stat", children: [
    /* @__PURE__ */ u.jsx("div", { className: "ia-stat-label", children: r }),
    /* @__PURE__ */ u.jsx("div", { className: "ia-stat-value", children: d }),
    /* @__PURE__ */ u.jsx("div", { className: "ia-stat-hint", children: b })
  ] });
}
function vp({ coverage: r, error: d }) {
  if (d)
    return /* @__PURE__ */ u.jsxs("div", { className: "ia-empty", style: { textAlign: "left" }, children: [
      "覆盖范围暂不可核对：",
      d
    ] });
  if (!r) return /* @__PURE__ */ u.jsx(ka, { label: "核对覆盖范围…" });
  if (!r.available)
    return /* @__PURE__ */ u.jsxs("div", { className: "ia-empty", style: { textAlign: "left" }, children: [
      /* @__PURE__ */ u.jsx("div", { children: /* @__PURE__ */ u.jsx(va, { tone: "warn", dot: !0, children: "暂不可核对" }) }),
      /* @__PURE__ */ u.jsx("div", { style: { marginTop: 6 }, children: r.note }),
      /* @__PURE__ */ u.jsx("div", { style: { marginTop: 4, color: "#6f7f99" }, children: r.error })
    ] });
  const b = (r.unarchived_count ?? 0) > 0;
  return /* @__PURE__ */ u.jsxs("div", { children: [
    /* @__PURE__ */ u.jsxs("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }, children: [
      /* @__PURE__ */ u.jsx(va, { tone: b ? "warn" : "good", dot: !0, children: b ? "覆盖不全" : "已覆盖当前 history" }),
      /* @__PURE__ */ u.jsxs("span", { className: "ia-card-meta", children: [
        "当前 history ",
        r.history_total,
        " 条 / 未入库 ",
        r.unarchived_count,
        " 条"
      ] }),
      /* @__PURE__ */ u.jsxs("span", { className: "ia-card-meta", children: [
        "核对时间 ",
        Me(r.checked_at)
      ] })
    ] }),
    /* @__PURE__ */ u.jsx("div", { style: { marginTop: 6, color: "#8fa4c2", fontSize: 11.5 }, children: r.note }),
    b && r.unarchived.length ? /* @__PURE__ */ u.jsx("div", { className: "ia-pre", style: { marginTop: 6, maxHeight: 92 }, children: r.unarchived.join(`
`) }) : null
  ] });
}
function gp() {
  const r = $a(() => gl.backups(), []), [d, b] = A.useState(null), o = A.useCallback(async () => {
    b("create");
    try {
      await gl.createBackup(), Nl({ severity: "success", summary: "已创建备份" }), r.reload();
    } catch (X) {
      Nl({
        severity: "error",
        summary: "备份失败",
        detail: X instanceof Error ? X.message : String(X)
      });
    } finally {
      b(null);
    }
  }, [r]), w = A.useCallback(
    async (X) => {
      if (window.confirm("恢复到该备份？当前 Catalog 会先被自动备份，恢复后索引可能需要重新扫描。")) {
        b(`restore-${X}`);
        try {
          await gl.restoreBackup(X), Nl({ severity: "success", summary: "已恢复，正在重新扫描引用" }), r.reload();
        } catch (M) {
          Nl({
            severity: "error",
            summary: "恢复失败",
            detail: M instanceof Error ? M.message : String(M)
          });
        } finally {
          b(null);
        }
      }
    },
    [r]
  );
  if (r.loading && !r.data) return /* @__PURE__ */ u.jsx(ka, { label: "读取备份…" });
  if (r.error) return /* @__PURE__ */ u.jsx(te, { error: r.error, onRetry: r.reload });
  const Y = r.data?.items ?? [];
  return /* @__PURE__ */ u.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 6 }, children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
      /* @__PURE__ */ u.jsx("span", { children: Y.length ? `共 ${Y.length} 份备份` : "还没有备份" }),
      /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm primary", disabled: d === "create", onClick: () => {
        o();
      }, children: d === "create" ? "备份中…" : "立即备份" })
    ] }),
    Y.length === 0 ? /* @__PURE__ */ u.jsx(ia, { hint: "Catalog 轻量备份不含原图，只含索引与管理数据", children: "没有备份记录" }) : Y.slice(0, 5).map((X) => /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
      /* @__PURE__ */ u.jsxs("dt", { style: { minWidth: 0 }, children: [
        /* @__PURE__ */ u.jsxs("div", { className: "ia-clamp1", title: X.path, children: [
          X.kind,
          " · ",
          Me(X.created_at)
        ] }),
        /* @__PURE__ */ u.jsxs("div", { style: { fontSize: 10, color: "#6f8bb0" }, children: [
          ft(X.size_bytes),
          " · ",
          X.integrity_ok ? "校验通过" : "校验失败"
        ] })
      ] }),
      /* @__PURE__ */ u.jsx("dd", { children: /* @__PURE__ */ u.jsx(
        "button",
        {
          className: "ia-btn sm",
          disabled: d === `restore-${X.id}` || !X.integrity_ok,
          onClick: () => {
            w(X.id);
          },
          children: d === `restore-${X.id}` ? "恢复中…" : "恢复"
        }
      ) })
    ] }, X.id))
  ] });
}
function pp({
  onOpenImage: r,
  onGoto: d
}) {
  const b = $a(() => gl.dashboard(), []), o = $a(() => gl.coverage(), []), [w, Y] = A.useState(null), X = A.useCallback(async (_) => {
    Y(_);
    const x = await sc(_);
    Y(null), x && window.dispatchEvent(new CustomEvent("ia:workflow-loaded"));
  }, []), M = A.useCallback(
    async (_, x) => {
      try {
        await gl.annotatePrompt(_, x), Nl({ severity: "success", summary: x ? "已收藏提示词" : "已取消收藏" }), b.reload();
      } catch (H) {
        Nl({
          severity: "error",
          summary: "收藏失败",
          detail: H instanceof Error ? H.message : String(H)
        });
      }
    },
    [b]
  );
  if (b.loading && !b.data) return /* @__PURE__ */ u.jsx(ka, { label: "读取档案馆…" });
  if (b.error) return /* @__PURE__ */ u.jsx(te, { error: b.error, onRetry: b.reload });
  const O = b.data;
  if (!O) return /* @__PURE__ */ u.jsx(ia, { children: "档案馆暂无数据" });
  const R = O.overview;
  return /* @__PURE__ */ u.jsxs("div", { children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-page-head", children: [
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-page-title", children: "创作工作台" }),
        /* @__PURE__ */ u.jsx("div", { className: "ia-page-sub", children: "接着用上次的工作流和提示词，而不是从零开始" })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-page-actions", children: [
        /* @__PURE__ */ u.jsx("button", { className: "ia-btn", onClick: () => d("gallery"), children: "打开图片库" }),
        /* @__PURE__ */ u.jsx("button", { className: "ia-btn primary", onClick: () => d("workflows"), children: "打开工作流库" })
      ] })
    ] }),
    /* @__PURE__ */ u.jsxs("div", { className: "ia-dash-grid", children: [
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", children: [
          /* @__PURE__ */ u.jsxs("div", { className: "ia-section-head", children: [
            /* @__PURE__ */ u.jsx("span", { className: "ia-section-title", children: "最近可用的 UI Workflow" }),
            /* @__PURE__ */ u.jsx("button", { className: "ia-btn ghost sm", onClick: () => d("workflows"), children: "全部 →" })
          ] }),
          O.recent_workflows.length === 0 ? /* @__PURE__ */ u.jsx(ia, { hint: "归档里还没有可用 UI Workflow", children: "没有可加载的历史工作流" }) : /* @__PURE__ */ u.jsx("div", { className: "ia-wf-grid", children: O.recent_workflows.map((_) => /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-card", children: [
            /* @__PURE__ */ u.jsx("div", { className: "ia-wf-name ia-clamp2", title: _.name, children: kh(_.name, 46) }),
            /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-meta", children: [
              /* @__PURE__ */ u.jsxs("span", { children: [
                _.node_count,
                " 节点"
              ] }),
              /* @__PURE__ */ u.jsxs("span", { children: [
                _.usage_count,
                " 次使用"
              ] })
            ] }),
            /* @__PURE__ */ u.jsx("div", { className: "ia-wf-meta ia-clamp1", title: _.node_types.join(", "), children: _.node_types.slice(0, 4).join(" · ") || "节点类型未记录" }),
            /* @__PURE__ */ u.jsx("div", { className: "ia-wf-meta", children: /* @__PURE__ */ u.jsx("span", { children: Dn(_.last_used_at) }) }),
            /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-actions", children: [
              /* @__PURE__ */ u.jsx(
                "button",
                {
                  className: "ia-btn sm primary",
                  disabled: w === _.id,
                  onClick: () => {
                    X(_.id);
                  },
                  children: w === _.id ? "加载中…" : "加载到画布"
                }
              ),
              _.cover_image_id ? /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", onClick: () => r(_.cover_image_id), children: "关联图片" }) : null
            ] })
          ] }, _.id)) })
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", children: [
          /* @__PURE__ */ u.jsxs("div", { className: "ia-section-head", children: [
            /* @__PURE__ */ u.jsx("span", { className: "ia-section-title", children: "收藏的提示词" }),
            /* @__PURE__ */ u.jsx("button", { className: "ia-btn ghost sm", onClick: () => d("prompts"), children: "全部 →" })
          ] }),
          O.favorite_prompts.length === 0 ? /* @__PURE__ */ u.jsx(ia, { hint: "在提示词库里点星标即可收藏", children: "还没有收藏提示词" }) : /* @__PURE__ */ u.jsx("div", { className: "ia-cols", style: { gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }, children: O.favorite_prompts.map((_) => /* @__PURE__ */ u.jsxs("div", { className: "ia-prompt-card", children: [
            /* @__PURE__ */ u.jsx("div", { className: "ia-prompt-text ia-clamp4", children: _.positive_text || "（空正向提示词）" }),
            _.negative_text ? /* @__PURE__ */ u.jsx("div", { className: "ia-prompt-text ia-prompt-neg ia-clamp2", children: _.negative_text }) : null,
            /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-meta", children: [
              /* @__PURE__ */ u.jsxs("span", { children: [
                _.usage_count,
                " 次使用"
              ] }),
              /* @__PURE__ */ u.jsxs("span", { children: [
                _.image_count,
                " 张图"
              ] })
            ] }),
            /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-actions", children: [
              /* @__PURE__ */ u.jsx(Bt, { text: _.positive_text, label: "复制正向" }),
              /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", onClick: () => {
                M(_.id, !1);
              }, children: "取消收藏" })
            ] })
          ] }, _.id)) })
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", children: [
          /* @__PURE__ */ u.jsxs("div", { className: "ia-section-head", children: [
            /* @__PURE__ */ u.jsx("span", { className: "ia-section-title", children: "最近归档图片" }),
            /* @__PURE__ */ u.jsx("button", { className: "ia-btn ghost sm", onClick: () => d("gallery"), children: "全部 →" })
          ] }),
          O.recent_images.length === 0 ? /* @__PURE__ */ u.jsx(ia, { hint: "归档 Worker 抓到新任务后会自动出现在这里", children: "还没有归档图片" }) : /* @__PURE__ */ u.jsx("div", { className: "ia-thumb-grid", children: O.recent_images.map((_) => /* @__PURE__ */ u.jsxs(
            "div",
            {
              className: "ia-thumb",
              onClick: () => r(_.id),
              title: `${_.filename}
${_.width}×${_.height} · ${ft(_.size_bytes)}`,
              children: [
                /* @__PURE__ */ u.jsx("img", { src: _.thumbnail_url ?? _.thumb_url ?? "", alt: _.filename, loading: "lazy" }),
                /* @__PURE__ */ u.jsx("div", { className: "ia-thumb-badge ia-clamp1", children: _.filename })
              ]
            },
            _.id
          )) })
        ] })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-section-head", children: /* @__PURE__ */ u.jsx("span", { className: "ia-section-title", children: "资产概览" }) }),
          /* @__PURE__ */ u.jsxs("div", { className: "ia-stats", style: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }, children: [
            /* @__PURE__ */ u.jsx(An, { label: "归档任务", value: R.archives, hint: "一个 prompt_id 一个任务" }),
            /* @__PURE__ */ u.jsx(An, { label: "图片", value: R.images, hint: "任务输出图片总数" }),
            /* @__PURE__ */ u.jsx(
              An,
              {
                label: "工作流记录",
                value: R.workflow_records,
                hint: "UI + API 记录条数"
              }
            ),
            /* @__PURE__ */ u.jsx(
              An,
              {
                label: "有效 UI Workflow",
                value: R.ui_workflows,
                hint: "可加载到画布的去重数"
              }
            ),
            /* @__PURE__ */ u.jsx(An, { label: "去重提示词", value: R.prompts, hint: "正/负文本组合去重" }),
            /* @__PURE__ */ u.jsx(An, { label: "收藏图片", value: R.favorites, hint: "本机标注" })
          ] })
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-section-head", children: /* @__PURE__ */ u.jsx("span", { className: "ia-section-title", children: "档案覆盖范围" }) }),
          /* @__PURE__ */ u.jsx(vp, { coverage: o.data, error: o.error })
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-section-head", children: /* @__PURE__ */ u.jsx("span", { className: "ia-section-title", children: "索引状态" }) }),
          /* @__PURE__ */ u.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 6, fontSize: 11.5 }, children: [
            /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
              /* @__PURE__ */ u.jsx("dt", { children: "最近扫描" }),
              /* @__PURE__ */ u.jsx("dd", { children: O.index.last_scan ? Me(O.index.last_scan) : "尚未扫描" })
            ] }),
            /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
              /* @__PURE__ */ u.jsx("dt", { children: "扫描结果" }),
              /* @__PURE__ */ u.jsx("dd", { className: "ia-clamp2", title: O.index.last_scan_stats ?? "", children: O.index.last_scan_stats ?? "未记录" })
            ] }),
            /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
              /* @__PURE__ */ u.jsx("dt", { children: "最近错误" }),
              /* @__PURE__ */ u.jsx("dd", { children: O.recent_errors.length ? `${O.recent_errors.length} 条` : "无" })
            ] })
          ] }),
          O.recent_errors.length ? /* @__PURE__ */ u.jsx("div", { className: "ia-pre", style: { marginTop: 8, maxHeight: 120 }, children: O.recent_errors.map((_) => `${_.archive_relpath} · ${_.index_status}${_.index_error ? ` · ${_.index_error}` : ""}`).join(`
`) }) : null,
          /* @__PURE__ */ u.jsx("div", { style: { marginTop: 10 }, children: /* @__PURE__ */ u.jsx("button", { className: Pl("ia-btn sm"), onClick: () => {
            b.reload();
          }, children: "刷新" }) })
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-section-head", children: /* @__PURE__ */ u.jsx("span", { className: "ia-section-title", children: "备份与恢复" }) }),
          /* @__PURE__ */ u.jsx(gp, {})
        ] })
      ] })
    ] })
  ] });
}
const qh = 60;
function yp(r) {
  if (!r) return "未知日期";
  const d = Date.parse(r.includes("T") ? r : r.replace(" ", "T"));
  if (Number.isNaN(d)) return "未知日期";
  const b = new Date(d), o = (w) => String(w).padStart(2, "0");
  return `${b.getFullYear()}-${o(b.getMonth() + 1)}-${o(b.getDate())}`;
}
function xp({
  items: r,
  selected: d,
  selecting: b,
  onSelect: o,
  onOpen: w
}) {
  const Y = A.useMemo(() => {
    const X = /* @__PURE__ */ new Map();
    for (const M of r) {
      const O = yp(M.created_at ?? M.archived_at), R = X.get(O);
      R ? R.push(M) : X.set(O, [M]);
    }
    return Array.from(X.entries());
  }, [r]);
  return /* @__PURE__ */ u.jsx("div", { style: { display: "flex", flexDirection: "column", gap: 16 }, children: Y.map(([X, M]) => /* @__PURE__ */ u.jsxs("div", { className: "ia-timeline-day", children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-timeline-head", children: [
      /* @__PURE__ */ u.jsx("span", { className: "ia-timeline-dot" }),
      /* @__PURE__ */ u.jsx("span", { className: "ia-timeline-label", children: X }),
      /* @__PURE__ */ u.jsxs("span", { className: "ia-card-meta", children: [
        M.length,
        " 张"
      ] })
    ] }),
    /* @__PURE__ */ u.jsx("div", { className: "ia-grid", children: M.map((O) => /* @__PURE__ */ u.jsx(
      $h,
      {
        item: O,
        selected: d.includes(O.id),
        selecting: b,
        onSelect: () => o(O.id),
        onOpen: () => w(O.id),
        onFavorite: () => w(O.id)
      },
      O.id
    )) })
  ] }, X)) });
}
const bp = [
  { value: "created_at", label: "生成时间" },
  { value: "archived_at", label: "归档时间" },
  { value: "filename", label: "文件名" },
  { value: "size_bytes", label: "文件大小" },
  { value: "id", label: "入库顺序" }
];
function Sp({ onOpenImage: r }) {
  const [d, b] = A.useState(""), [o, w] = A.useState("created_at"), [Y, X] = A.useState("desc"), [M, O] = A.useState("grid"), [R, _] = A.useState(1), [x, H] = A.useState(""), [$, ml] = A.useState(""), [rl, Z] = A.useState(""), [C, ol] = A.useState(""), [ul, Q] = A.useState(""), [nl, _l] = A.useState(!1), [L, el] = A.useState([]), [U, y] = A.useState(!1), [il, Ol] = A.useState(!1), [B, ua] = A.useState(null), wl = oc(d, 320), q = $a(() => gl.filters(), []), P = A.useMemo(
    () => ({
      page: R,
      page_size: qh,
      q: wl.trim() || void 0,
      sort: o,
      order: Y,
      model: x || void 0,
      sampler: $ || void 0,
      tag: rl || void 0,
      folder_id: C || void 0,
      metadata_source: ul || void 0,
      favorite: nl ? !0 : void 0
    }),
    [R, wl, o, Y, x, $, rl, C, ul, nl]
  ), V = $a(() => gl.images(P), [JSON.stringify(P)]), Cl = A.useCallback(
    async (T) => {
      try {
        const El = await gl.imageIds(P);
        r(T, El.ids);
      } catch {
        r(T, []);
      }
    },
    [P, r]
  ), dl = A.useCallback((T) => (El) => {
    T(El), _(1);
  }, []), ca = A.useCallback((T) => {
    y(!0), el((El) => El.includes(T) ? El.filter((Xl) => Xl !== T) : [...El, T]);
  }, []), Wa = A.useCallback(() => {
    y(!0), el((T) => Array.from(/* @__PURE__ */ new Set([...T, ...(V.data?.items ?? []).map((El) => El.id)])));
  }, [V.data]), ne = A.useCallback(() => {
    el([]), y(!1);
  }, []), h = A.useCallback(
    async (T) => {
      try {
        await gl.annotateImage(T.id, { favorite: !T.favorite }), V.reload();
      } catch (El) {
        Nl({
          severity: "error",
          summary: "收藏失败",
          detail: El instanceof Error ? El.message : String(El)
        });
      }
    },
    [V]
  ), D = A.useCallback(
    async (T, El) => {
      if (L.length) {
        Ol(!0);
        try {
          await gl.annotateBatch({ ids: L, ...T }), Nl({ severity: "success", summary: `${El}：${L.length} 张` }), el([]), y(!1), V.reload(), q.reload();
        } catch (Xl) {
          Nl({
            severity: "error",
            summary: `${El}失败`,
            detail: Xl instanceof Error ? Xl.message : String(Xl)
          });
        } finally {
          Ol(!1);
        }
      }
    },
    [L, V, q]
  ), W = A.useCallback(async () => {
    const T = window.prompt("给选中图片添加标签（留空取消）");
    T?.trim() && await D({ tags: [T.trim()], tags_mode: "add" }, "添加标签");
  }, [D]), F = A.useCallback(async () => {
    const T = (q.data?.folders ?? []).map((Vl) => `${Vl.id}: ${Vl.name}`).join(`
`), El = window.prompt(
      `输入目标文件夹 ID（留空移出文件夹）

已有文件夹：
${T || "（还没有文件夹）"}`
    );
    if (El === null) return;
    const Xl = El.trim();
    await D({ folder_id: Xl === "" ? null : Number(Xl) }, "移动到文件夹");
  }, [D, q.data]), bl = A.useCallback(async () => {
    if (L.length) {
      Ol(!0);
      try {
        const T = await gl.deletionPreview(L);
        ua(T);
      } catch (T) {
        Nl({
          severity: "error",
          summary: "删除预检失败",
          detail: T instanceof Error ? T.message : String(T)
        });
      } finally {
        Ol(!1);
      }
    }
  }, [L]), Sl = A.useCallback(async () => {
    if (B) {
      Ol(!0);
      try {
        const T = await gl.deleteExecute(B.job_id), El = T.skipped ?? 0, Xl = T.failed ?? 0, Vl = T.success ?? 0;
        Nl({
          severity: Xl > 0 ? "error" : "success",
          summary: `删除完成：${Vl} 成功${El ? `，${El} 跳过` : ""}${Xl ? `，${Xl} 失败` : ""}`,
          detail: Xl > 0 ? "部分文件删除失败，详见删除任务日志" : void 0
        }), ua(null), el([]), y(!1), V.reload(), q.reload();
      } catch (T) {
        Nl({
          severity: "error",
          summary: "删除失败",
          detail: T instanceof Error ? T.message : String(T)
        });
      } finally {
        Ol(!1);
      }
    }
  }, [B, V, q]), Tl = A.useCallback(() => {
    H(""), ml(""), Z(""), ol(""), Q(""), _l(!1), b(""), _(1);
  }, []), k = V.data?.total ?? 0, ll = V.data?.pages ?? 1, za = [x, $, rl, C, ul].filter(Boolean).length + (nl ? 1 : 0);
  return /* @__PURE__ */ u.jsxs("div", { children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-page-head", children: [
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-page-title", children: "图片库" }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-page-sub", children: [
          V.loading ? "读取中…" : `共 ${k} 张，第 ${R} / ${ll} 页`,
          za ? ` · ${za} 个筛选生效` : ""
        ] })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-page-actions", children: [
        /* @__PURE__ */ u.jsxs("div", { className: "ia-view-switch", role: "group", "aria-label": "视图切换", children: [
          /* @__PURE__ */ u.jsx(
            "button",
            {
              className: Pl("ia-btn sm", M === "grid" && "primary"),
              onClick: () => O("grid"),
              children: "网格"
            }
          ),
          /* @__PURE__ */ u.jsx(
            "button",
            {
              className: Pl("ia-btn sm", M === "list" && "primary"),
              onClick: () => O("list"),
              children: "列表"
            }
          ),
          /* @__PURE__ */ u.jsx(
            "button",
            {
              className: Pl("ia-btn sm", M === "timeline" && "primary"),
              onClick: () => O("timeline"),
              children: "时间轴"
            }
          )
        ] }),
        /* @__PURE__ */ u.jsx(
          "button",
          {
            className: Pl("ia-btn sm", U && "primary"),
            onClick: () => U ? ne() : y(!0),
            children: U ? "退出选择" : "选择图片"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ u.jsxs("div", { className: "ia-filterbar", children: [
      /* @__PURE__ */ u.jsx(
        "input",
        {
          className: "ia-input search",
          placeholder: "搜索提示词或文件名",
          value: d,
          onChange: (T) => {
            b(T.target.value), _(1);
          }
        }
      ),
      /* @__PURE__ */ u.jsxs("label", { children: [
        "排序",
        /* @__PURE__ */ u.jsx("select", { className: "ia-select", value: o, onChange: (T) => dl(w)(T.target.value), children: bp.map((T) => /* @__PURE__ */ u.jsx("option", { value: T.value, children: T.label }, T.value)) })
      ] }),
      /* @__PURE__ */ u.jsxs("label", { children: [
        "方向",
        /* @__PURE__ */ u.jsxs(
          "select",
          {
            className: "ia-select",
            value: Y,
            onChange: (T) => dl(X)(T.target.value),
            children: [
              /* @__PURE__ */ u.jsx("option", { value: "desc", children: "降序" }),
              /* @__PURE__ */ u.jsx("option", { value: "asc", children: "升序" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ u.jsxs("label", { children: [
        "模型",
        /* @__PURE__ */ u.jsxs("select", { className: "ia-select", value: x, onChange: (T) => dl(H)(T.target.value), children: [
          /* @__PURE__ */ u.jsx("option", { value: "", children: "全部" }),
          (q.data?.models ?? []).map((T) => /* @__PURE__ */ u.jsxs("option", { value: T.name, children: [
            T.name,
            " (",
            T.image_count,
            ")"
          ] }, `${T.role}-${T.name}`))
        ] })
      ] }),
      /* @__PURE__ */ u.jsxs("label", { children: [
        "Sampler",
        /* @__PURE__ */ u.jsxs("select", { className: "ia-select", value: $, onChange: (T) => dl(ml)(T.target.value), children: [
          /* @__PURE__ */ u.jsx("option", { value: "", children: "全部" }),
          (q.data?.samplers ?? []).map((T) => /* @__PURE__ */ u.jsx("option", { value: T, children: T }, T))
        ] })
      ] }),
      /* @__PURE__ */ u.jsxs("label", { children: [
        "标签",
        /* @__PURE__ */ u.jsxs("select", { className: "ia-select", value: rl, onChange: (T) => dl(Z)(T.target.value), children: [
          /* @__PURE__ */ u.jsx("option", { value: "", children: "全部" }),
          (q.data?.tags ?? []).map((T) => /* @__PURE__ */ u.jsxs("option", { value: T.name, children: [
            T.name,
            " (",
            T.image_count,
            ")"
          ] }, T.name))
        ] })
      ] }),
      /* @__PURE__ */ u.jsxs("label", { children: [
        "文件夹",
        /* @__PURE__ */ u.jsxs(
          "select",
          {
            className: "ia-select",
            value: C,
            onChange: (T) => dl(ol)(T.target.value),
            children: [
              /* @__PURE__ */ u.jsx("option", { value: "", children: "全部" }),
              (q.data?.folders ?? []).map((T) => /* @__PURE__ */ u.jsxs("option", { value: String(T.id), children: [
                T.name,
                " (",
                T.image_count,
                ")"
              ] }, T.id))
            ]
          }
        )
      ] }),
      /* @__PURE__ */ u.jsxs("label", { children: [
        "字段来源",
        /* @__PURE__ */ u.jsxs("select", { className: "ia-select", value: ul, onChange: (T) => dl(Q)(T.target.value), children: [
          /* @__PURE__ */ u.jsx("option", { value: "", children: "全部" }),
          (q.data?.metadata_sources ?? []).map((T) => /* @__PURE__ */ u.jsx("option", { value: T, children: cc(T) }, T))
        ] })
      ] }),
      /* @__PURE__ */ u.jsxs("label", { children: [
        /* @__PURE__ */ u.jsx(
          "input",
          {
            type: "checkbox",
            checked: nl,
            onChange: (T) => {
              _l(T.target.checked), _(1);
            }
          }
        ),
        "只看收藏"
      ] }),
      /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm ghost", onClick: Tl, children: "清除筛选" })
    ] }),
    U ? /* @__PURE__ */ u.jsxs("div", { className: "ia-bulkbar", children: [
      /* @__PURE__ */ u.jsxs("span", { className: "ia-bulk-count", children: [
        "已选 ",
        L.length,
        " 张"
      ] }),
      /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", onClick: Wa, children: "全选本页" }),
      /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm ghost", disabled: !L.length, onClick: () => el([]), children: "清空" }),
      /* @__PURE__ */ u.jsx("span", { className: "ia-bulk-sep" }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-bulk-group", children: [
        /* @__PURE__ */ u.jsx(
          "button",
          {
            className: "ia-btn sm",
            disabled: il || !L.length,
            onClick: () => {
              D({ favorite: !0 }, "批量收藏");
            },
            children: "收藏"
          }
        ),
        /* @__PURE__ */ u.jsx(
          "button",
          {
            className: "ia-btn sm",
            disabled: il || !L.length,
            onClick: () => {
              D({ favorite: !1 }, "批量取消收藏");
            },
            children: "取消收藏"
          }
        ),
        /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", disabled: il || !L.length, onClick: () => {
          W();
        }, children: "标签" }),
        /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", disabled: il || !L.length, onClick: () => {
          F();
        }, children: "移动到文件夹" })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-bulk-right", children: [
        /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm danger", disabled: il || !L.length, onClick: () => {
          bl();
        }, children: "删除…" }),
        /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm ghost", onClick: ne, children: "完成" })
      ] })
    ] }) : null,
    /* @__PURE__ */ u.jsx(te, { error: V.error, onRetry: V.reload }),
    V.loading && !V.data ? /* @__PURE__ */ u.jsx(ka, { label: "读取图片列表…" }) : !V.data || V.data.items.length === 0 ? /* @__PURE__ */ u.jsx(ia, { hint: "归档 Worker 抓到新任务后会自动索引；也可以手动重新索引", children: za || wl ? "没有符合筛选条件的图片" : "还没有归档图片" }) : M === "grid" ? /* @__PURE__ */ u.jsx("div", { className: "ia-grid", children: V.data.items.map((T) => /* @__PURE__ */ u.jsx(
      $h,
      {
        item: T,
        selected: L.includes(T.id),
        selecting: U,
        onSelect: () => ca(T.id),
        onOpen: () => {
          Cl(T.id);
        },
        onFavorite: () => {
          h(T);
        }
      },
      T.id
    )) }) : M === "timeline" ? /* @__PURE__ */ u.jsx(
      xp,
      {
        items: V.data.items,
        selected: L,
        selecting: U,
        onSelect: ca,
        onOpen: (T) => {
          Cl(T);
        }
      }
    ) : /* @__PURE__ */ u.jsxs("table", { className: "ia-table", children: [
      /* @__PURE__ */ u.jsx("thead", { children: /* @__PURE__ */ u.jsxs("tr", { children: [
        /* @__PURE__ */ u.jsx("th", { style: { width: 34 } }),
        /* @__PURE__ */ u.jsx("th", { children: "文件名" }),
        /* @__PURE__ */ u.jsx("th", { children: "尺寸" }),
        /* @__PURE__ */ u.jsx("th", { children: "大小" }),
        /* @__PURE__ */ u.jsx("th", { children: "Sampler" }),
        /* @__PURE__ */ u.jsx("th", { children: "Steps" }),
        /* @__PURE__ */ u.jsx("th", { children: "字段来源" }),
        /* @__PURE__ */ u.jsx("th", { children: "生成时间" })
      ] }) }),
      /* @__PURE__ */ u.jsx("tbody", { children: V.data.items.map((T) => /* @__PURE__ */ u.jsxs(
        "tr",
        {
          className: Pl(U && "selecting", L.includes(T.id) && "selected"),
          onClick: U ? () => ca(T.id) : void 0,
          children: [
            /* @__PURE__ */ u.jsx("td", { children: /* @__PURE__ */ u.jsx(
              "span",
              {
                className: Pl("ia-check", L.includes(T.id) && "on"),
                style: { position: "static", display: "grid" },
                onClick: (El) => {
                  El.stopPropagation(), ca(T.id);
                },
                children: L.includes(T.id) ? "✓" : ""
              }
            ) }),
            /* @__PURE__ */ u.jsx("td", { children: /* @__PURE__ */ u.jsx(
              "button",
              {
                className: "ia-link",
                onClick: () => U ? ca(T.id) : void Cl(T.id),
                children: T.filename
              }
            ) }),
            /* @__PURE__ */ u.jsx("td", { children: T.width && T.height ? `${T.width}×${T.height}` : "未记录" }),
            /* @__PURE__ */ u.jsx("td", { children: ft(T.size_bytes) }),
            /* @__PURE__ */ u.jsx("td", { children: T.sampler ?? "未记录" }),
            /* @__PURE__ */ u.jsx("td", { children: T.steps ?? "未记录" }),
            /* @__PURE__ */ u.jsx("td", { children: /* @__PURE__ */ u.jsx("span", { className: "ia-source-tag", children: cc(T.metadata_source) }) }),
            /* @__PURE__ */ u.jsx("td", { children: Me(T.created_at) })
          ]
        },
        T.id
      )) })
    ] }),
    /* @__PURE__ */ u.jsxs("div", { className: "ia-pager", children: [
      /* @__PURE__ */ u.jsxs(va, { children: [
        k,
        " 张 · 每页 ",
        qh
      ] }),
      /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", disabled: R <= 1, onClick: () => _((T) => Math.max(1, T - 1)), children: "上一页" }),
      /* @__PURE__ */ u.jsxs("span", { children: [
        R,
        " / ",
        ll
      ] }),
      /* @__PURE__ */ u.jsx(
        "button",
        {
          className: "ia-btn sm",
          disabled: R >= ll,
          onClick: () => _((T) => Math.min(ll, T + 1)),
          children: "下一页"
        }
      )
    ] }),
    B ? /* @__PURE__ */ u.jsx("div", { className: "ia-lightbox", onClick: () => ua(null), children: /* @__PURE__ */ u.jsxs(
      "div",
      {
        className: "ia-dialog",
        onClick: (T) => T.stopPropagation(),
        role: "dialog",
        "aria-modal": "true",
        children: [
          /* @__PURE__ */ u.jsxs("div", { className: "ia-section-title", children: [
            "删除预览 · ",
            B.total_items,
            " 项"
          ] }),
          /* @__PURE__ */ u.jsx("div", { className: "ia-dialog-body", children: B.items.map((T, El) => /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
            /* @__PURE__ */ u.jsxs("dt", { style: { minWidth: 0 }, children: [
              /* @__PURE__ */ u.jsxs("div", { children: [
                /* @__PURE__ */ u.jsx(va, { tone: T.kind === "archive_copy" ? "warn" : "good", children: T.kind }),
                /* @__PURE__ */ u.jsx("span", { className: "ia-mono", style: { marginLeft: 6 }, children: T.image_relpath })
              ] }),
              /* @__PURE__ */ u.jsx("div", { style: { fontSize: 10, color: "#6f8bb0" }, children: T.target_path })
            ] }),
            /* @__PURE__ */ u.jsx("dd", { children: T.image_id ? /* @__PURE__ */ u.jsx(
              "img",
              {
                className: "ia-dialog-thumb",
                src: `/image-archive/api/v1/images/${T.image_id}/thumbnail`,
                alt: `图片 ${T.image_id}`,
                loading: "lazy"
              }
            ) : null })
          ] }, `${T.kind}-${T.target_path}-${El}`)) }),
          /* @__PURE__ */ u.jsx("div", { className: "ia-wf-meta", style: { marginTop: 8 }, children: /* @__PURE__ */ u.jsx("span", { children: "此操作永久删除档案馆副本、对应原始 output 与直接关联 temp，不可撤销。" }) }),
          /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-actions", style: { marginTop: 8, justifyContent: "flex-end" }, children: [
            /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm ghost", disabled: il, onClick: () => ua(null), children: "取消" }),
            /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", disabled: il, onClick: () => {
              Sl();
            }, children: il ? "删除中…" : "永久删除" })
          ] })
        ]
      }
    ) }) : null
  ] });
}
function Fr(r, d) {
  const b = d[r];
  return !b || b === "unknown" ? null : cc(b);
}
const Gh = {
  complete: { label: "完整", tone: "good" },
  partial: { label: "部分", tone: "warn" },
  ambiguous: { label: "歧义", tone: "warn" },
  unavailable: { label: "未记录", tone: "bad" }
}, jp = {
  seed: "Seed",
  steps: "Steps",
  cfg: "CFG",
  sampler: "Sampler",
  scheduler: "Scheduler",
  denoise: "Denoise"
};
function Np(r) {
  const d = Object.entries(r.values ?? {}).filter(([, o]) => o != null && o !== "").map(([o, w]) => `${jp[o] ?? o}=${String(w)}`), b = Object.entries(r.extended ?? {}).filter(([, o]) => o != null && o !== "").map(([o, w]) => `${o}=${String(w)}`);
  return [...d, ...b].join(" · ") || "该阶段没有可解析字段";
}
function _p({ data: r }) {
  if (!r) return /* @__PURE__ */ u.jsx(ia, { hint: "归档任务没有 environment.json", children: "未记录环境快照" });
  const d = [
    ["捕获时间", r.captured_at],
    ["归档器版本", r.archiver_version],
    ["操作系统", r.os],
    ["Python", r.python],
    ["ComfyUI", r.comfyui_version],
    ["PyTorch", r.pytorch_version],
    ["CUDA", r.cuda_version],
    ["前端版本", r.comfyui_frontend_version]
  ], b = Array.isArray(r.devices) ? r.devices : [], o = r.comfyui_git ?? null, w = Array.isArray(r.custom_nodes) ? r.custom_nodes : [];
  return /* @__PURE__ */ u.jsxs("div", { children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-kv-grid", children: [
      d.map(([Y, X]) => /* @__PURE__ */ u.jsx(Ql, { label: Y, value: X == null ? null : String(X) }, Y)),
      o?.commit ? /* @__PURE__ */ u.jsx(Ql, { label: "ComfyUI commit", value: String(o.commit).slice(0, 12), mono: !0 }) : null
    ] }),
    b.length ? /* @__PURE__ */ u.jsxs("div", { style: { marginTop: 8 }, children: [
      /* @__PURE__ */ u.jsx("div", { className: "ia-section-title", style: { marginBottom: 4 }, children: "设备" }),
      b.map((Y, X) => /* @__PURE__ */ u.jsx(
        Ql,
        {
          label: `${String(Y.type ?? "device")}:${String(Y.index ?? X)}`,
          value: `${String(Y.name ?? "")} · 显存 ${ft(Number(Y.vram_total ?? 0))}`
        },
        X
      ))
    ] }) : null,
    /* @__PURE__ */ u.jsx(Ql, { label: "自定义节点快照", value: w.length ? `${w.length} 个` : null })
  ] });
}
function Qh({
  imageId: r,
  navIds: d = [],
  onBack: b,
  onOpen: o
}) {
  const w = $a(() => gl.image(r), [r]), [Y, X] = A.useState(null), [M, O] = A.useState(""), [R, _] = A.useState(!1), [x, H] = A.useState(!1), $ = A.useMemo(() => w.data?.workflows.find((B) => B.kind === "ui") ?? null, [w.data]), ml = A.useMemo(() => w.data?.workflows.find((B) => B.kind === "api") ?? null, [w.data]), rl = $a(
    () => R && $?.workflow_asset_id ? gl.workflowFile($.workflow_asset_id, "ui") : Promise.resolve(null),
    [R, $?.workflow_asset_id]
  ), Z = A.useCallback(
    async (B, ua) => {
      H(!0);
      try {
        await gl.annotateImage(r, B), Nl({ severity: "success", summary: ua }), w.reload();
      } catch (wl) {
        Nl({
          severity: "error",
          summary: "保存失败",
          detail: wl instanceof Error ? wl.message : String(wl)
        });
      } finally {
        H(!1);
      }
    },
    [r, w]
  );
  if (w.loading && !w.data) return /* @__PURE__ */ u.jsx(ka, { label: "读取图片详情…" });
  if (w.error) return /* @__PURE__ */ u.jsx(te, { error: w.error, onRetry: w.reload });
  const C = w.data;
  if (!C) return /* @__PURE__ */ u.jsx(ia, { children: "图片不存在" });
  const ol = C.file_url ?? "", ul = d.length ? d.indexOf(r) : -1, Q = ul > 0 ? d[ul - 1] : C.prev_id, nl = ul >= 0 && ul < d.length - 1 ? d[ul + 1] : C.next_id, _l = C.field_sources ?? {}, L = C.sampling ?? null, el = L?.status ?? (C.seed || C.steps || C.cfg || C.sampler ? "partial" : "unavailable"), U = Gh[el] ?? Gh.unavailable, y = L?.source && L.source !== "unknown" ? cc(L.source) : Fr("seed", _l), il = L?.missing_fields ?? [], Ol = L?.stages ?? [];
  return /* @__PURE__ */ u.jsxs("div", { children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-page-head", children: [
      /* @__PURE__ */ u.jsxs("div", { style: { minWidth: 0 }, children: [
        /* @__PURE__ */ u.jsx("button", { className: "ia-btn ghost sm", onClick: b, children: "← 返回图片库" }),
        /* @__PURE__ */ u.jsx("div", { className: "ia-page-title ia-clamp1", title: C.filename, style: { marginTop: 6 }, children: C.filename }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-page-sub", children: [
          C.width && C.height ? `${C.width}×${C.height}` : "尺寸未记录",
          " · ",
          ft(C.size_bytes),
          " ·",
          " ",
          C.format ?? "格式未记录",
          " · 归档 ",
          Me(C.archived_at)
        ] })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-page-actions", children: [
        /* @__PURE__ */ u.jsx(
          "button",
          {
            className: Pl("ia-icon-btn", C.favorite && "on"),
            title: C.favorite ? "取消收藏" : "收藏",
            disabled: x,
            onClick: () => {
              Z({ favorite: !C.favorite }, C.favorite ? "已取消收藏" : "已收藏");
            },
            children: C.favorite ? "★" : "☆"
          }
        ),
        /* @__PURE__ */ u.jsx(Bt, { text: C.positive_prompt ?? "", label: "复制提示词" }),
        /* @__PURE__ */ u.jsx(
          "button",
          {
            className: "ia-btn sm primary",
            disabled: !$ || $.availability !== "available" || x,
            onClick: () => $ && void sc($.workflow_asset_id),
            children: "加载工作流"
          }
        ),
        /* @__PURE__ */ u.jsx(
          "button",
          {
            className: "ia-btn sm ghost",
            disabled: x,
            title: "只解除工作流/运行与这张图的关联，不删除任何文件",
            onClick: async () => {
              if (window.confirm("解除这张图与工作流/运行的关联？文件不会被删除，后续重新扫描可能再次关联。")) {
                H(!0);
                try {
                  await gl.unlinkImage(r), Nl({ severity: "success", summary: "已解除关联" }), w.reload();
                } catch (B) {
                  Nl({
                    severity: "error",
                    summary: "解除关联失败",
                    detail: B instanceof Error ? B.message : String(B)
                  });
                } finally {
                  H(!1);
                }
              }
            },
            children: "解除关联"
          }
        ),
        /* @__PURE__ */ u.jsx(
          "button",
          {
            className: "ia-btn sm ghost",
            disabled: x,
            title: "永久删除这张图片的档案记录与相关副本",
            onClick: async () => {
              if (window.confirm("永久删除这张图片？将清理档案馆副本、对应原始 output 和直接关联的 temp，不可撤销。")) {
                H(!0);
                try {
                  const B = await gl.deletionPreview([r]), wl = (await gl.deleteExecute(B.job_id)).failed ?? 0;
                  Nl({
                    severity: wl > 0 ? "error" : "success",
                    summary: wl > 0 ? `删除部分失败（${wl} 项）` : "已删除"
                  }), b();
                } catch (B) {
                  Nl({
                    severity: "error",
                    summary: "删除失败",
                    detail: B instanceof Error ? B.message : String(B)
                  }), H(!1);
                }
              }
            },
            children: "删除"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ u.jsxs("div", { className: "ia-detail", children: [
      /* @__PURE__ */ u.jsxs("div", { className: "ia-detail-stage", children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-stage", children: /* @__PURE__ */ u.jsx("img", { src: ol, alt: C.filename, onClick: () => X(ol) }) }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-stage-nav", children: [
          /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", disabled: !Q, onClick: () => Q && o(Q, d), children: "← 上一张" }),
          /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", disabled: !nl, onClick: () => nl && o(nl, d), children: "下一张 →" }),
          /* @__PURE__ */ u.jsx("span", { className: "ia-card-meta", style: { marginLeft: "auto" }, children: C.siblings.length ? `同任务另有 ${C.siblings.length} 张` : "该任务只有这一张输出" })
        ] }),
        C.siblings.length ? /* @__PURE__ */ u.jsx("div", { className: "ia-siblings", children: C.siblings.map((B) => /* @__PURE__ */ u.jsx(
          "img",
          {
            src: `/image-archive/api/v1/images/${B}/thumbnail`,
            alt: `图片 ${B}`,
            onClick: () => o(B, d),
            title: `打开图片 ${B}`
          },
          B
        )) }) : null,
        /* @__PURE__ */ u.jsx("div", { className: "ia-card-meta", children: /* @__PURE__ */ u.jsx("span", { className: "ia-mono", children: C.archive_relpath }) })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-side", children: [
        /* @__PURE__ */ u.jsxs(De, { title: "基础信息", children: [
          /* @__PURE__ */ u.jsx(Ql, { label: "文件名", value: C.filename }),
          /* @__PURE__ */ u.jsx(Ql, { label: "格式", value: C.format }),
          /* @__PURE__ */ u.jsx(Ql, { label: "分辨率", value: C.width && C.height ? `${C.width} × ${C.height}` : null }),
          /* @__PURE__ */ u.jsx(Ql, { label: "大小", value: ft(C.size_bytes) }),
          /* @__PURE__ */ u.jsx(Ql, { label: "生成时间", value: Me(C.created_at) }),
          /* @__PURE__ */ u.jsx(Ql, { label: "归档时间", value: Me(C.archived_at) }),
          /* @__PURE__ */ u.jsx(Ql, { label: "prompt_id", value: C.prompt_id, mono: !0 }),
          /* @__PURE__ */ u.jsx(Ql, { label: "SHA-256", value: C.sha256, mono: !0, title: C.sha256 ?? void 0 }),
          /* @__PURE__ */ u.jsx(Ql, { label: "归档状态", value: C.archive_status === "ok" ? "正常" : C.archive_status })
        ] }),
        /* @__PURE__ */ u.jsxs(
          De,
          {
            title: "提示词",
            actions: /* @__PURE__ */ u.jsxs(u.Fragment, { children: [
              /* @__PURE__ */ u.jsx(Bt, { text: C.positive_prompt ?? "", label: "复制正向" }),
              /* @__PURE__ */ u.jsx(Bt, { text: C.negative_prompt ?? "", label: "复制反向" })
            ] }),
            children: [
              /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
                /* @__PURE__ */ u.jsx("span", { children: "字段来源" }),
                /* @__PURE__ */ u.jsx("span", { className: "ia-source-tag", children: Fr("positive", _l) ?? "未记录" })
              ] }),
              /* @__PURE__ */ u.jsx("div", { className: "ia-prompt-body", children: C.positive_prompt || "未记录" }),
              /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", style: { marginTop: 4 }, children: [
                /* @__PURE__ */ u.jsx("span", { children: "反向提示词" }),
                /* @__PURE__ */ u.jsx("span", { className: "ia-source-tag", children: Fr("negative", _l) ?? "未记录" })
              ] }),
              /* @__PURE__ */ u.jsx("div", { className: "ia-prompt-body ia-prompt-neg", children: C.negative_prompt || "未记录" })
            ]
          }
        ),
        /* @__PURE__ */ u.jsxs(De, { title: "采样参数", children: [
          /* @__PURE__ */ u.jsxs("div", { className: "ia-kv-grid", children: [
            /* @__PURE__ */ u.jsx(Ql, { label: "Seed", value: C.seed, mono: !0 }),
            /* @__PURE__ */ u.jsx(Ql, { label: "Steps", value: C.steps }),
            /* @__PURE__ */ u.jsx(Ql, { label: "CFG", value: C.cfg }),
            /* @__PURE__ */ u.jsx(Ql, { label: "Sampler", value: C.sampler }),
            /* @__PURE__ */ u.jsx(Ql, { label: "Scheduler", value: C.scheduler }),
            /* @__PURE__ */ u.jsx(Ql, { label: "Denoise", value: C.denoise })
          ] }),
          /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
            /* @__PURE__ */ u.jsx("span", { children: "参数状态" }),
            /* @__PURE__ */ u.jsx(va, { tone: U.tone, children: U.label })
          ] }),
          /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
            /* @__PURE__ */ u.jsx("span", { children: "参数来源" }),
            /* @__PURE__ */ u.jsx("span", { className: "ia-source-tag", children: y ?? "未记录" })
          ] }),
          il.length ? /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
            /* @__PURE__ */ u.jsx("span", { children: "缺失字段" }),
            /* @__PURE__ */ u.jsx("span", { className: "ia-source-tag", children: il.join("、") })
          ] }) : null,
          el === "ambiguous" ? /* @__PURE__ */ u.jsx("div", { className: "ia-prompt-body", style: { fontSize: 11 }, children: "工作流中存在多条采样链，无法确定这张图属于哪一条，所以没有套用任何一组参数。" }) : null,
          el === "unavailable" ? /* @__PURE__ */ u.jsx("div", { className: "ia-prompt-body", style: { fontSize: 11 }, children: "图片、通用元数据和 History API Graph 里都没有可确定的采样信息。" }) : null,
          L?.sampler_node_id ? /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
            /* @__PURE__ */ u.jsx("span", { children: "采样节点" }),
            /* @__PURE__ */ u.jsxs("span", { className: "ia-source-tag", children: [
              L.sampler_node_type ?? "unknown",
              " #",
              L.sampler_node_id,
              L.node_id_source === "filename_prefix" ? "（按文件名前缀关联）" : ""
            ] })
          ] }) : null,
          Ol.length > 1 ? /* @__PURE__ */ u.jsxs("div", { style: { marginTop: 8 }, children: [
            /* @__PURE__ */ u.jsxs("div", { className: "ia-section-title", style: { marginBottom: 4 }, children: [
              "多阶段采样（",
              Ol.length,
              " 段）"
            ] }),
            Ol.map((B) => /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
              /* @__PURE__ */ u.jsxs("dt", { style: { minWidth: 0 }, children: [
                "第 ",
                B.index + 1,
                " 段 · ",
                B.node_type,
                " #",
                B.node_id
              ] }),
              /* @__PURE__ */ u.jsx("dd", { className: "ia-mono", style: { whiteSpace: "normal" }, children: Np(B) })
            ] }, `${B.node_id}-${B.index}`))
          ] }) : null
        ] }),
        /* @__PURE__ */ u.jsx(De, { title: `模型引用 (${C.models.length})`, defaultOpen: C.models.length > 0, children: C.models.length === 0 ? /* @__PURE__ */ u.jsx(ia, { hint: "归档 metadata 没有记录模型引用", children: "未记录模型" }) : C.models.map((B) => /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
          /* @__PURE__ */ u.jsxs("dt", { style: { minWidth: 0 }, children: [
            /* @__PURE__ */ u.jsx("div", { className: "ia-clamp1", title: B.name, children: B.name }),
            /* @__PURE__ */ u.jsxs("div", { style: { fontSize: 10, color: "#6f8bb0" }, children: [
              B.category ?? B.role,
              " · ",
              B.hash_status ?? "哈希未记录"
            ] })
          ] }),
          /* @__PURE__ */ u.jsx("dd", { className: "ia-mono", title: B.sha256 ?? "", children: B.sha256 ? B.sha256.slice(0, 10) : "—" })
        ] }, `${B.role}-${B.name}`)) }),
        /* @__PURE__ */ u.jsx(De, { title: `输入素材 (${C.assets.length})`, defaultOpen: C.assets.length > 0, children: C.assets.length === 0 ? /* @__PURE__ */ u.jsx(ia, { hint: "该任务没有复制输入素材，或归档时未记录", children: "未记录输入素材" }) : C.assets.map((B) => /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
          /* @__PURE__ */ u.jsxs("dt", { style: { minWidth: 0 }, children: [
            /* @__PURE__ */ u.jsx("div", { className: "ia-clamp1", title: B.name, children: B.name }),
            /* @__PURE__ */ u.jsxs("div", { style: { fontSize: 10, color: "#6f8bb0" }, children: [
              B.role,
              " · ",
              ft(B.size_bytes),
              " · ",
              B.status ?? "状态未记录"
            ] })
          ] }),
          /* @__PURE__ */ u.jsx("dd", { className: "ia-mono", children: B.sha256 ? B.sha256.slice(0, 10) : "—" })
        ] }, B.name)) }),
        /* @__PURE__ */ u.jsxs(De, { title: "Workflow", children: [
          /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
            /* @__PURE__ */ u.jsx("dt", { children: "UI Workflow" }),
            /* @__PURE__ */ u.jsx("dd", { children: $ ? /* @__PURE__ */ u.jsx(va, { tone: $.availability === "available" ? "good" : "warn", children: $.availability === "available" ? "可用" : $.availability }) : /* @__PURE__ */ u.jsx(va, { tone: "warn", children: "未记录" }) })
          ] }),
          /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
            /* @__PURE__ */ u.jsx("dt", { children: "API Prompt Graph" }),
            /* @__PURE__ */ u.jsx("dd", { children: ml ? /* @__PURE__ */ u.jsx(va, { tone: ml.availability === "available" ? "good" : "warn", children: ml.availability === "available" ? "可用" : ml.availability }) : /* @__PURE__ */ u.jsx(va, { tone: "warn", children: "未记录" }) })
          ] }),
          /* @__PURE__ */ u.jsxs("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" }, children: [
            /* @__PURE__ */ u.jsx(
              "button",
              {
                className: "ia-btn sm primary",
                disabled: !$ || $.availability !== "available",
                onClick: () => $ && void sc($.workflow_asset_id),
                children: "加载到画布"
              }
            ),
            /* @__PURE__ */ u.jsx(
              "button",
              {
                className: "ia-btn sm",
                disabled: !$ || $.availability !== "available",
                onClick: () => $ && _((B) => !B),
                children: R ? "收起节点图" : "只读节点图"
              }
            ),
            /* @__PURE__ */ u.jsx(
              "button",
              {
                className: "ia-btn sm",
                disabled: !$,
                onClick: () => $ && void rc($.workflow_asset_id, "ui", C.filename),
                children: "下载 UI JSON"
              }
            ),
            /* @__PURE__ */ u.jsx(
              "button",
              {
                className: "ia-btn sm",
                disabled: !ml,
                onClick: () => ml && void rc(ml.workflow_asset_id, "api", C.filename),
                children: "下载 API JSON"
              }
            )
          ] }),
          R ? rl.loading ? /* @__PURE__ */ u.jsx(ka, { label: "读取工作流…" }) : rl.error ? /* @__PURE__ */ u.jsx(te, { error: rl.error, onRetry: rl.reload }) : /* @__PURE__ */ u.jsx(Wh, { data: rl.data, height: 300 }) : null
        ] }),
        /* @__PURE__ */ u.jsx(De, { title: "Environment", defaultOpen: !1, children: /* @__PURE__ */ u.jsx(_p, { data: C.environment }) }),
        /* @__PURE__ */ u.jsx(De, { title: "Manifest", defaultOpen: !1, children: C.manifest?.files?.length ? C.manifest.files.map((B) => /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
          /* @__PURE__ */ u.jsx("dt", { className: "ia-clamp1", style: { minWidth: 0 }, title: B.path, children: B.path }),
          /* @__PURE__ */ u.jsx("dd", { className: "ia-mono", title: B.sha256, children: ft(B.size_bytes) })
        ] }, B.path)) : /* @__PURE__ */ u.jsx(ia, { hint: "归档目录没有 manifest.json 文件清单", children: "未记录文件清单" }) }),
        /* @__PURE__ */ u.jsxs(De, { title: "整理", children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-tagline", children: C.tags.length === 0 ? /* @__PURE__ */ u.jsx("span", { className: "ia-missing", children: "还没有标签" }) : C.tags.map((B) => /* @__PURE__ */ u.jsxs("span", { className: "ia-tag", children: [
            B,
            /* @__PURE__ */ u.jsx(
              "button",
              {
                title: "移除标签",
                onClick: () => {
                  Z(
                    { tags: C.tags.filter((ua) => ua !== B), tags_mode: "replace" },
                    "已移除标签"
                  );
                },
                children: "×"
              }
            )
          ] }, B)) }),
          /* @__PURE__ */ u.jsxs("div", { style: { display: "flex", gap: 6 }, children: [
            /* @__PURE__ */ u.jsx(
              "input",
              {
                className: "ia-input",
                style: { flex: 1 },
                placeholder: "新标签",
                value: M,
                onChange: (B) => O(B.target.value),
                onKeyDown: (B) => {
                  B.key !== "Enter" || !M.trim() || (Z({ tags: [...C.tags, M.trim()], tags_mode: "replace" }, "已添加标签"), O(""));
                }
              }
            ),
            /* @__PURE__ */ u.jsx(
              "button",
              {
                className: "ia-btn sm",
                disabled: !M.trim(),
                onClick: () => {
                  Z({ tags: [...C.tags, M.trim()], tags_mode: "replace" }, "已添加标签"), O("");
                },
                children: "添加"
              }
            )
          ] }),
          /* @__PURE__ */ u.jsx(Ql, { label: "文件夹 ID", value: C.folder_id === null ? null : String(C.folder_id) }),
          /* @__PURE__ */ u.jsx(Ql, { label: "上次刷新", value: Dn((/* @__PURE__ */ new Date()).toISOString()) })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ u.jsx(fp, { src: Y, onClose: () => X(null) })
  ] });
}
const Tp = 30, Ep = [
  { value: "last_used_at", label: "最近使用" },
  { value: "usage_count", label: "使用次数" },
  { value: "image_count", label: "关联图片" },
  { value: "node_count", label: "节点数量" },
  { value: "name", label: "名称" }
];
function zp({ onOpenImage: r }) {
  const [d, b] = A.useState(""), [o, w] = A.useState("last_used_at"), [Y, X] = A.useState(""), [M, O] = A.useState(1), [R, _] = A.useState(null), [x, H] = A.useState(!1), [$, ml] = A.useState(!1), [rl, Z] = A.useState(""), C = oc(d, 320), ol = A.useMemo(
    () => ({
      page: M,
      page_size: Tp,
      q: C.trim() || void 0,
      sort: o,
      order: "desc",
      availability: Y || void 0
    }),
    [M, C, o, Y]
  ), ul = $a(() => gl.workflows(ol), [JSON.stringify(ol)]);
  A.useEffect(() => {
    const y = (il) => {
      const Ol = il.detail;
      typeof Ol == "number" && _(Ol);
    };
    return window.addEventListener("ia:open-workflow", y), () => window.removeEventListener("ia:open-workflow", y);
  }, []), A.useEffect(() => {
    R === null && ul.data?.items.length && _(ul.data.items[0].id);
  }, [ul.data, R]);
  const Q = $a(
    () => R === null ? Promise.resolve(null) : gl.workflow(R),
    [R]
  ), nl = $a(
    () => Q.data && Q.data.availability === "available" ? gl.workflowFile(Q.data.default_version_id ?? Q.data.id, "ui") : Promise.resolve(null),
    [Q.data?.id, Q.data?.default_version_id, Q.data?.availability]
  ), _l = A.useCallback(async (y) => {
    H(!0), await sc(y), H(!1);
  }, []), L = A.useCallback(async () => {
    if (Q.data) {
      H(!0);
      try {
        await gl.renameWorkflow(Q.data.id, rl), Nl({ severity: "success", summary: rl.trim() ? "别名已保存" : "已恢复原名" }), ml(!1), Q.reload(), ul.reload();
      } catch (y) {
        Nl({
          severity: "error",
          summary: "别名保存失败",
          detail: y instanceof Error ? y.message : String(y)
        });
      } finally {
        H(!1);
      }
    }
  }, [rl, Q, ul]), el = ul.data?.total ?? 0, U = ul.data?.pages ?? 1;
  return /* @__PURE__ */ u.jsxs("div", { children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-page-head", children: [
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-page-title", children: "工作流库" }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-page-sub", children: [
          "按逻辑工作流主项去重，共 ",
          el,
          " 个；每个主项含版本历史与代表作品"
        ] })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-page-actions", children: [
        /* @__PURE__ */ u.jsx(
          "input",
          {
            className: "ia-input search",
            placeholder: "搜索名称、节点类型或模型",
            value: d,
            onChange: (y) => {
              b(y.target.value), O(1);
            }
          }
        ),
        /* @__PURE__ */ u.jsx("select", { className: "ia-select", value: o, onChange: (y) => w(y.target.value), children: Ep.map((y) => /* @__PURE__ */ u.jsx("option", { value: y.value, children: y.label }, y.value)) }),
        /* @__PURE__ */ u.jsxs("select", { className: "ia-select", value: Y, onChange: (y) => X(y.target.value), children: [
          /* @__PURE__ */ u.jsx("option", { value: "", children: "全部状态" }),
          /* @__PURE__ */ u.jsx("option", { value: "available", children: "可用" }),
          /* @__PURE__ */ u.jsx("option", { value: "missing", children: "缺失" }),
          /* @__PURE__ */ u.jsx("option", { value: "invalid", children: "损坏" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ u.jsx(te, { error: ul.error, onRetry: ul.reload }),
    /* @__PURE__ */ u.jsxs("div", { className: "ia-split", children: [
      /* @__PURE__ */ u.jsxs("div", { children: [
        ul.loading && !ul.data ? /* @__PURE__ */ u.jsx(ka, { label: "读取工作流…" }) : !ul.data || ul.data.items.length === 0 ? /* @__PURE__ */ u.jsx(ia, { hint: "归档目录里的 workflow.json 会被去重聚合到这里", children: "没有匹配的工作流" }) : /* @__PURE__ */ u.jsx("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: ul.data.items.map((y) => /* @__PURE__ */ u.jsxs(
          "div",
          {
            className: "ia-wf-card",
            style: {
              cursor: "pointer",
              minHeight: 0,
              borderColor: R === y.id ? "#2c6b83" : void 0,
              boxShadow: R === y.id ? "inset 2px 0 0 #39D8F2" : void 0
            },
            onClick: () => _(y.id),
            children: [
              /* @__PURE__ */ u.jsx("div", { className: "ia-wf-name ia-clamp2", title: y.name, children: kh(y.name, 52) }),
              /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-meta", children: [
                /* @__PURE__ */ u.jsx(va, { tone: y.availability === "available" ? "good" : "warn", children: y.availability === "available" ? "UI 可用" : y.availability }),
                /* @__PURE__ */ u.jsxs("span", { children: [
                  y.node_count,
                  " 节点"
                ] }),
                /* @__PURE__ */ u.jsxs("span", { children: [
                  y.usage_count,
                  " 次使用"
                ] }),
                /* @__PURE__ */ u.jsxs("span", { children: [
                  y.image_count,
                  " 张图"
                ] })
              ] }),
              y.cover_image_id ? /* @__PURE__ */ u.jsx(
                "button",
                {
                  className: "ia-wf-cover",
                  title: "打开代表作品",
                  onClick: (il) => {
                    il.stopPropagation(), r(y.cover_image_id);
                  },
                  children: /* @__PURE__ */ u.jsx(
                    "img",
                    {
                      src: `/image-archive/api/v1/images/${y.cover_image_id}/thumbnail`,
                      alt: y.name,
                      loading: "lazy"
                    }
                  )
                }
              ) : null,
              /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-meta", children: [
                /* @__PURE__ */ u.jsxs("span", { children: [
                  y.version_count,
                  " 个版本"
                ] }),
                y.original_name && y.alias ? /* @__PURE__ */ u.jsxs("span", { children: [
                  "原名 ",
                  y.original_name
                ] }) : null
              ] }),
              /* @__PURE__ */ u.jsx("div", { className: "ia-wf-meta ia-clamp1", title: y.node_types.join(", "), children: y.node_types.slice(0, 5).join(" · ") || "节点类型未记录" }),
              /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-meta", children: [
                /* @__PURE__ */ u.jsx("span", { children: Dn(y.last_used_at) }),
                /* @__PURE__ */ u.jsx("span", { className: "ia-mono", children: y.content_hash.slice(0, 10) })
              ] })
            ]
          },
          y.id
        )) }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-pager", children: [
          /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", disabled: M <= 1, onClick: () => O((y) => Math.max(1, y - 1)), children: "上一页" }),
          /* @__PURE__ */ u.jsxs("span", { children: [
            M,
            " / ",
            U
          ] }),
          /* @__PURE__ */ u.jsx(
            "button",
            {
              className: "ia-btn sm",
              disabled: M >= U,
              onClick: () => O((y) => Math.min(U, y + 1)),
              children: "下一页"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ u.jsx("div", { children: Q.loading && !Q.data ? /* @__PURE__ */ u.jsx(ka, { label: "读取工作流详情…" }) : Q.error ? /* @__PURE__ */ u.jsx(te, { error: Q.error, onRetry: Q.reload }) : Q.data ? /* @__PURE__ */ u.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 12 }, children: [
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", style: { marginBottom: 0 }, children: [
          /* @__PURE__ */ u.jsxs("div", { className: "ia-section-head", children: [
            /* @__PURE__ */ u.jsx("span", { className: "ia-section-title ia-clamp1", title: Q.data.name, children: Q.data.name }),
            /* @__PURE__ */ u.jsx(
              "button",
              {
                className: "ia-btn sm ghost",
                disabled: x,
                onClick: () => {
                  ml(!0), Z(Q.data.alias ?? "");
                },
                children: "改别名"
              }
            ),
            /* @__PURE__ */ u.jsx(va, { tone: Q.data.availability === "available" ? "good" : "warn", children: Q.data.availability === "available" ? "可加载" : Q.data.availability })
          ] }),
          $ ? /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-meta", style: { marginBottom: 8 }, children: [
            /* @__PURE__ */ u.jsx(
              "input",
              {
                className: "ia-input",
                "aria-label": "工作流别名",
                placeholder: "给工作流起个名字；原 JSON 名不会改",
                value: rl,
                autoFocus: !0,
                onChange: (y) => Z(y.target.value),
                onKeyDown: (y) => {
                  y.key === "Enter" && L(), y.key === "Escape" && ml(!1);
                }
              }
            ),
            /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm primary", disabled: x, onClick: () => {
              L();
            }, children: "保存" })
          ] }) : null,
          /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-meta", style: { marginBottom: 8 }, children: [
            /* @__PURE__ */ u.jsxs("span", { children: [
              Q.data.version_count,
              " 个版本"
            ] }),
            /* @__PURE__ */ u.jsxs("span", { children: [
              Q.data.image_count,
              " 张关联图"
            ] }),
            Q.data.original_name ? /* @__PURE__ */ u.jsxs("span", { children: [
              "原 JSON 名：",
              Q.data.original_name
            ] }) : null
          ] }),
          /* @__PURE__ */ u.jsxs("div", { className: "ia-kv-grid", children: [
            /* @__PURE__ */ u.jsx(Ql, { label: "节点数量", value: String(Q.data.node_count) }),
            /* @__PURE__ */ u.jsx(Ql, { label: "使用任务", value: `${Q.data.usage_count} 个` }),
            /* @__PURE__ */ u.jsx(Ql, { label: "关联图片", value: `${Q.data.images.length} 张` }),
            /* @__PURE__ */ u.jsx(
              Ql,
              {
                label: "API Graph",
                value: Q.data.api_availability === "available" ? "可用" : Q.data.api_availability
              }
            )
          ] }),
          /* @__PURE__ */ u.jsxs("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }, children: [
            /* @__PURE__ */ u.jsx(
              "button",
              {
                className: "ia-btn sm primary",
                disabled: x || Q.data.availability !== "available",
                onClick: () => {
                  _l(Q.data.default_version_id ?? Q.data.id);
                },
                children: x ? "加载中…" : "加载到画布"
              }
            ),
            /* @__PURE__ */ u.jsx(
              "button",
              {
                className: "ia-btn sm",
                disabled: Q.data.availability !== "available",
                onClick: () => {
                  rc(Q.data.default_version_id ?? Q.data.id, "ui", Q.data.name);
                },
                children: "下载 UI JSON"
              }
            ),
            /* @__PURE__ */ u.jsx(
              "button",
              {
                className: "ia-btn sm",
                disabled: Q.data.api_availability !== "available",
                onClick: () => {
                  rc(Q.data.default_version_id ?? Q.data.id, "api", Q.data.name);
                },
                children: "下载 API JSON"
              }
            )
          ] }),
          Q.data.availability !== "available" ? /* @__PURE__ */ u.jsxs("div", { className: "ia-error", style: { marginTop: 8, marginBottom: 0 }, children: [
            "该工作流不可加载：",
            Q.data.availability
          ] }) : null
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", style: { marginBottom: 0 }, children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-section-head", children: /* @__PURE__ */ u.jsx("span", { className: "ia-section-title", children: "只读节点图" }) }),
          nl.loading ? /* @__PURE__ */ u.jsx(ka, { label: "读取 workflow.json…" }) : nl.error ? /* @__PURE__ */ u.jsx(te, { error: nl.error, onRetry: nl.reload }) : /* @__PURE__ */ u.jsx(Wh, { data: nl.data, height: 340 })
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", style: { marginBottom: 0 }, children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-section-head", children: /* @__PURE__ */ u.jsx("span", { className: "ia-section-title", children: "节点类型" }) }),
          /* @__PURE__ */ u.jsx("div", { className: "ia-node-list", children: Q.data.node_types.map((y) => /* @__PURE__ */ u.jsx("div", { className: "ia-node", children: y }, y)) })
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", style: { marginBottom: 0 }, children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-section-head", children: /* @__PURE__ */ u.jsxs("span", { className: "ia-section-title", children: [
            "模型依赖 (",
            Q.data.dependencies.length,
            ")"
          ] }) }),
          Q.data.dependencies.length === 0 ? /* @__PURE__ */ u.jsx(ia, { children: "未记录模型依赖" }) : Q.data.dependencies.map((y) => /* @__PURE__ */ u.jsx(
            Ql,
            {
              label: `${y.category ?? y.role}`,
              value: y.name,
              title: y.sha256 ?? void 0
            },
            `${y.role}-${y.name}`
          ))
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", style: { marginBottom: 0 }, children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-section-head", children: /* @__PURE__ */ u.jsxs("span", { className: "ia-section-title", children: [
            "版本历史 (",
            Q.data.versions.length,
            ")"
          ] }) }),
          Q.data.versions.map((y) => /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
            /* @__PURE__ */ u.jsxs("dt", { style: { minWidth: 0 }, children: [
              /* @__PURE__ */ u.jsxs("div", { children: [
                "v",
                y.version_no,
                " · ",
                y.node_count,
                " 节点"
              ] }),
              /* @__PURE__ */ u.jsx("div", { className: "ia-mono", style: { fontSize: 10 }, children: y.normalized_hash ? y.normalized_hash.slice(0, 10) : "—" })
            ] }),
            /* @__PURE__ */ u.jsx("dd", { children: /* @__PURE__ */ u.jsx(va, { tone: y.availability === "available" ? "good" : "warn", children: y.availability === "available" ? "可用" : y.availability }) })
          ] }, y.id))
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", style: { marginBottom: 0 }, children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-section-head", children: /* @__PURE__ */ u.jsxs("span", { className: "ia-section-title", children: [
            "来源任务 (",
            Q.data.sources.length,
            ")"
          ] }) }),
          Q.data.sources.map((y) => /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
            /* @__PURE__ */ u.jsxs("dt", { style: { minWidth: 0 }, children: [
              /* @__PURE__ */ u.jsx("div", { className: "ia-mono ia-clamp1", title: y.prompt_id, children: y.prompt_id.slice(0, 8) }),
              /* @__PURE__ */ u.jsx("div", { style: { fontSize: 10, color: "#6f8bb0" }, children: y.archive_relpath })
            ] }),
            /* @__PURE__ */ u.jsx("dd", { children: y.cover_image_id ? /* @__PURE__ */ u.jsx("button", { className: "ia-link", onClick: () => r(y.cover_image_id), children: "查看图片" }) : "无图片" })
          ] }, `${y.archive_id}-${y.kind}`))
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section", style: { marginBottom: 0 }, children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-section-head", children: /* @__PURE__ */ u.jsxs("span", { className: "ia-section-title", children: [
            "关联图片 (",
            Q.data.images.length,
            ")"
          ] }) }),
          Q.data.images.length === 0 ? /* @__PURE__ */ u.jsx(ia, { children: "没有关联图片" }) : /* @__PURE__ */ u.jsx("div", { className: "ia-thumb-grid", children: Q.data.images.slice(0, 12).map((y) => /* @__PURE__ */ u.jsx("div", { className: "ia-thumb", onClick: () => r(y), children: /* @__PURE__ */ u.jsx(
            "img",
            {
              src: `/image-archive/api/v1/images/${y}/thumbnail`,
              alt: `图片 ${y}`,
              loading: "lazy"
            }
          ) }, y)) })
        ] })
      ] }) : /* @__PURE__ */ u.jsx(ia, { children: "从左侧选择一个工作流" }) })
    ] })
  ] });
}
const Op = 24, Cp = [
  { value: "last_used_at", label: "最近使用" },
  { value: "usage_count", label: "使用次数" },
  { value: "image_count", label: "关联图片" },
  { value: "id", label: "入库顺序" }
];
function Ap({ onOpenImage: r }) {
  const [d, b] = A.useState(""), [o, w] = A.useState("both"), [Y, X] = A.useState("last_used_at"), [M, O] = A.useState(!1), [R, _] = A.useState(1), [x, H] = A.useState(null), [$, ml] = A.useState(null), [rl, Z] = A.useState(""), [C, ol] = A.useState(null), ul = oc(d, 320), Q = A.useMemo(
    () => ({
      page: R,
      page_size: Op,
      q: ul.trim() || void 0,
      field: o,
      sort: Y,
      order: "desc",
      favorite: M ? !0 : void 0
    }),
    [R, ul, o, Y, M]
  ), nl = $a(() => gl.prompts(Q), [JSON.stringify(Q)]), _l = A.useCallback(
    async (y) => {
      ol(y.id);
      try {
        await gl.annotatePrompt(y.id, !y.favorite), nl.reload();
      } catch (il) {
        Nl({
          severity: "error",
          summary: "收藏失败",
          detail: il instanceof Error ? il.message : String(il)
        });
      } finally {
        ol(null);
      }
    },
    [nl]
  ), L = A.useCallback(
    async (y) => {
      ol(y.id);
      try {
        await gl.renamePrompt(y.id, rl), Nl({ severity: "success", summary: rl.trim() ? "标题已保存" : "已恢复为无标题" }), ml(null), nl.reload();
      } catch (il) {
        Nl({
          severity: "error",
          summary: "标题保存失败",
          detail: il instanceof Error ? il.message : String(il)
        });
      } finally {
        ol(null);
      }
    },
    [nl, rl]
  ), el = nl.data?.total ?? 0, U = nl.data?.pages ?? 1;
  return /* @__PURE__ */ u.jsxs("div", { children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-page-head", children: [
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-page-title", children: "提示词库" }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-page-sub", children: [
          "按正向 + 反向文本组合去重，共 ",
          el,
          " 组；复制内容与原始归档完全一致"
        ] })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-page-actions", children: [
        /* @__PURE__ */ u.jsx(
          "input",
          {
            className: "ia-input search",
            placeholder: "搜索标题或原始提示词",
            value: d,
            onChange: (y) => {
              b(y.target.value), _(1);
            }
          }
        ),
        /* @__PURE__ */ u.jsxs(
          "select",
          {
            className: "ia-select",
            value: o,
            onChange: (y) => {
              w(y.target.value), _(1);
            },
            children: [
              /* @__PURE__ */ u.jsx("option", { value: "both", children: "正向 + 反向" }),
              /* @__PURE__ */ u.jsx("option", { value: "positive", children: "只搜正向" }),
              /* @__PURE__ */ u.jsx("option", { value: "negative", children: "只搜反向" })
            ]
          }
        ),
        /* @__PURE__ */ u.jsx("select", { className: "ia-select", value: Y, onChange: (y) => X(y.target.value), children: Cp.map((y) => /* @__PURE__ */ u.jsx("option", { value: y.value, children: y.label }, y.value)) }),
        /* @__PURE__ */ u.jsx(
          "button",
          {
            className: Pl("ia-btn sm", M && "primary"),
            onClick: () => {
              O((y) => !y), _(1);
            },
            children: M ? "只看收藏" : "全部"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ u.jsx(te, { error: nl.error, onRetry: nl.reload }),
    nl.loading && !nl.data ? /* @__PURE__ */ u.jsx(ka, { label: "读取提示词…" }) : !nl.data || nl.data.items.length === 0 ? /* @__PURE__ */ u.jsx(ia, { hint: "提示词来自归档图片的元数据解析结果", children: "没有匹配的提示词" }) : /* @__PURE__ */ u.jsx("div", { className: "ia-prompt-masonry", children: nl.data.items.map((y) => {
      const il = x === y.id, Ol = [y.positive_text, y.negative_text].filter(Boolean).join(`

---

`);
      return /* @__PURE__ */ u.jsxs("div", { className: "ia-prompt-card", children: [
        /* @__PURE__ */ u.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 6 }, children: [
          /* @__PURE__ */ u.jsxs("span", { className: "ia-badge-count", children: [
            "#",
            y.id
          ] }),
          /* @__PURE__ */ u.jsxs(va, { children: [
            y.usage_count,
            " 次使用"
          ] }),
          /* @__PURE__ */ u.jsxs(va, { children: [
            y.image_count,
            " 张图"
          ] }),
          /* @__PURE__ */ u.jsx(
            "button",
            {
              className: Pl("ia-icon-btn", y.favorite && "on"),
              style: { marginLeft: "auto", width: 26, height: 26 },
              disabled: C === y.id,
              title: y.favorite ? "取消收藏" : "收藏",
              onClick: () => {
                _l(y);
              },
              children: y.favorite ? "★" : "☆"
            }
          )
        ] }),
        $ === y.id ? /* @__PURE__ */ u.jsxs("div", { className: "ia-prompt-title-edit", children: [
          /* @__PURE__ */ u.jsx(
            "input",
            {
              className: "ia-input",
              "aria-label": "提示词标题",
              placeholder: "给这组提示词起个名字",
              value: rl,
              autoFocus: !0,
              onChange: (B) => Z(B.target.value),
              onKeyDown: (B) => {
                B.key === "Enter" && L(y), B.key === "Escape" && ml(null);
              }
            }
          ),
          /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm primary", disabled: C === y.id, onClick: () => {
            L(y);
          }, children: "保存" })
        ] }) : /* @__PURE__ */ u.jsx(
          "button",
          {
            className: "ia-link ia-prompt-title",
            title: "编辑标题；不会改动原始提示词",
            onClick: () => {
              ml(y.id), Z(y.title ?? "");
            },
            children: y.title || "+ 添加标题"
          }
        ),
        y.thumb_url ? /* @__PURE__ */ u.jsx("button", { className: "ia-prompt-cover", title: "打开这组提示词的代表图片", onClick: () => {
          Xh(y.id, r);
        }, children: /* @__PURE__ */ u.jsx("img", { src: y.thumb_url, alt: y.title || "提示词代表作品", loading: "lazy" }) }) : null,
        /* @__PURE__ */ u.jsx(
          "div",
          {
            className: Pl("ia-prompt-text", !il && "ia-clamp4"),
            style: { cursor: "pointer" },
            onClick: () => H(il ? null : y.id),
            title: il ? "点击收起" : "点击展开全文",
            children: y.positive_text || "（空正向提示词）"
          }
        ),
        y.negative_text ? /* @__PURE__ */ u.jsx("div", { className: Pl("ia-prompt-text ia-prompt-neg", !il && "ia-clamp2"), children: y.negative_text }) : null,
        /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-meta", children: [
          /* @__PURE__ */ u.jsx("span", { children: Dn(y.last_used_at) }),
          /* @__PURE__ */ u.jsxs("span", { children: [
            "首次 ",
            Dn(y.first_seen_at)
          ] })
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-wf-actions", style: { flexWrap: "wrap" }, children: [
          /* @__PURE__ */ u.jsx(Bt, { text: y.positive_text, label: "复制正向" }),
          /* @__PURE__ */ u.jsx(Bt, { text: y.negative_text, label: "复制反向" }),
          /* @__PURE__ */ u.jsx(Bt, { text: Ol, label: "复制组合" }),
          /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", onClick: () => {
            Xh(y.id, r);
          }, children: "关联图片" })
        ] })
      ] }, y.id);
    }) }),
    /* @__PURE__ */ u.jsxs("div", { className: "ia-pager", children: [
      /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", disabled: R <= 1, onClick: () => _((y) => Math.max(1, y - 1)), children: "上一页" }),
      /* @__PURE__ */ u.jsxs("span", { children: [
        R,
        " / ",
        U
      ] }),
      /* @__PURE__ */ u.jsx(
        "button",
        {
          className: "ia-btn sm",
          disabled: R >= U,
          onClick: () => _((y) => Math.min(U, y + 1)),
          children: "下一页"
        }
      )
    ] })
  ] });
}
async function Xh(r, d) {
  try {
    const b = await gl.prompt(r);
    if (!b.images.length) {
      Nl({ severity: "info", summary: "该提示词没有关联图片" });
      return;
    }
    d(b.images[0]);
  } catch (b) {
    Nl({
      severity: "error",
      summary: "读取关联图片失败",
      detail: b instanceof Error ? b.message : String(b)
    });
  }
}
const Lh = {
  seed: "Seed",
  steps: "Steps",
  cfg: "CFG",
  sampler: "Sampler",
  scheduler: "Scheduler",
  denoise: "Denoise",
  sampling: "采样参数"
};
function wp({ onOpenImage: r }) {
  const [d, b] = A.useState(""), [o, w] = A.useState(null), Y = $a(() => gl.reviews(d || void 0), [d]), X = A.useCallback(
    async (O, R, _) => {
      w(O.id);
      try {
        const x = { status: R };
        R === "confirmed" && _ !== void 0 && _ !== "" && (x.value = _), await gl.resolveReview(O.id, x), Nl({
          severity: "success",
          summary: R === "confirmed" ? "已确认并锁定" : R === "ignored" ? "已忽略" : "已标记不可恢复"
        }), Y.reload();
      } catch (x) {
        Nl({
          severity: "error",
          summary: "处理失败",
          detail: x instanceof Error ? x.message : String(x)
        });
      } finally {
        w(null);
      }
    },
    [Y]
  ), M = A.useMemo(() => Y.data?.items.filter((O) => O.status === "pending") ?? [], [Y.data]);
  return Y.loading && !Y.data ? /* @__PURE__ */ u.jsx(ka, { label: "读取审核队列…" }) : Y.error ? /* @__PURE__ */ u.jsx(te, { error: Y.error, onRetry: Y.reload }) : !Y.data || Y.data.items.length === 0 ? /* @__PURE__ */ u.jsxs("div", { children: [
    /* @__PURE__ */ u.jsx("div", { className: "ia-page-head", children: /* @__PURE__ */ u.jsxs("div", { children: [
      /* @__PURE__ */ u.jsx("div", { className: "ia-page-title", children: "待审核" }),
      /* @__PURE__ */ u.jsx("div", { className: "ia-page-sub", children: "自动解析无法确定的字段会出现在这里，由你确认或忽略" })
    ] }) }),
    /* @__PURE__ */ u.jsx(ia, { hint: "只有多采样节点歧义这类真正无法裁决的情况才会进审核，普通缺失不会打扰你", children: "没有待审核项" })
  ] }) : /* @__PURE__ */ u.jsxs("div", { children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-page-head", children: [
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-page-title", children: "待审核" }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-page-sub", children: [
          "共 ",
          Y.data.total,
          " 项",
          M.length ? `，其中 ${M.length} 项待处理` : ""
        ] })
      ] }),
      /* @__PURE__ */ u.jsx("div", { className: "ia-page-actions", children: /* @__PURE__ */ u.jsxs("select", { className: "ia-select", value: d, onChange: (O) => b(O.target.value), children: [
        /* @__PURE__ */ u.jsx("option", { value: "", children: "全部状态" }),
        /* @__PURE__ */ u.jsx("option", { value: "pending", children: "待处理" }),
        /* @__PURE__ */ u.jsx("option", { value: "confirmed", children: "已确认" }),
        /* @__PURE__ */ u.jsx("option", { value: "ignored", children: "已忽略" }),
        /* @__PURE__ */ u.jsx("option", { value: "irrecoverable", children: "不可恢复" })
      ] }) })
    ] }),
    /* @__PURE__ */ u.jsx(te, { error: Y.error, onRetry: Y.reload }),
    /* @__PURE__ */ u.jsx("div", { style: { display: "flex", flexDirection: "column", gap: 10 }, children: Y.data.items.map((O) => {
      const R = Array.isArray(O.evidence?.candidates) ? O.evidence.candidates : [], _ = Array.isArray(O.evidence?.node_ids) ? O.evidence.node_ids : [];
      return /* @__PURE__ */ u.jsxs("div", { className: "ia-section", style: { marginBottom: 0 }, children: [
        /* @__PURE__ */ u.jsxs("div", { className: "ia-section-head", children: [
          /* @__PURE__ */ u.jsxs("span", { className: "ia-section-title", children: [
            Lh[O.field] ?? O.field,
            " · #",
            O.id
          ] }),
          /* @__PURE__ */ u.jsx(va, { tone: O.status === "pending" ? "warn" : O.status === "confirmed" ? "good" : "bad", children: O.status === "pending" ? "待处理" : O.status === "confirmed" ? "已确认" : O.status === "ignored" ? "已忽略" : "不可恢复" })
        ] }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-kv-grid", children: [
          /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
            /* @__PURE__ */ u.jsx("dt", { children: "图片" }),
            /* @__PURE__ */ u.jsx("dd", { children: /* @__PURE__ */ u.jsx("button", { className: "ia-link", onClick: () => r(O.image_id), children: O.filename ?? `图片 ${O.image_id}` }) })
          ] }),
          /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
            /* @__PURE__ */ u.jsx("dt", { children: "字段" }),
            /* @__PURE__ */ u.jsx("dd", { children: Lh[O.field] ?? O.field })
          ] }),
          /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
            /* @__PURE__ */ u.jsx("dt", { children: "自动值" }),
            /* @__PURE__ */ u.jsx("dd", { className: Pl(!O.auto_value && "ia-missing"), children: O.auto_value ?? "未确定" })
          ] }),
          O.after_value ? /* @__PURE__ */ u.jsxs("div", { className: "ia-field", children: [
            /* @__PURE__ */ u.jsx("dt", { children: "确认值" }),
            /* @__PURE__ */ u.jsx("dd", { children: O.after_value })
          ] }) : null
        ] }),
        R.length ? /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", style: { marginTop: 4 }, children: [
          /* @__PURE__ */ u.jsx("span", { children: "候选采样节点" }),
          /* @__PURE__ */ u.jsx("span", { className: "ia-source-tag", children: R.join("、") })
        ] }) : null,
        _.length ? /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
          /* @__PURE__ */ u.jsx("span", { children: "涉及节点" }),
          /* @__PURE__ */ u.jsx("span", { className: "ia-source-tag", children: _.join("、") })
        ] }) : null,
        /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
          /* @__PURE__ */ u.jsx("span", { children: "创建" }),
          /* @__PURE__ */ u.jsx("span", { children: Me(O.created_at) })
        ] }),
        O.review_reason ? /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
          /* @__PURE__ */ u.jsx("span", { children: "说明" }),
          /* @__PURE__ */ u.jsx("span", { children: O.review_reason })
        ] }) : null,
        O.status === "pending" ? /* @__PURE__ */ u.jsxs("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }, children: [
          /* @__PURE__ */ u.jsx(
            "input",
            {
              className: "ia-input",
              style: { flex: 1, minWidth: 160 },
              placeholder: "确认值（如 123 或 euler）",
              id: `ia-review-value-${O.id}`
            }
          ),
          /* @__PURE__ */ u.jsx(
            "button",
            {
              className: "ia-btn sm primary",
              disabled: o === O.id,
              onClick: () => {
                const x = document.getElementById(`ia-review-value-${O.id}`);
                X(O, "confirmed", x?.value ?? "");
              },
              children: o === O.id ? "处理中…" : "确认"
            }
          ),
          /* @__PURE__ */ u.jsx("button", { className: "ia-btn sm", disabled: o === O.id, onClick: () => {
            X(O, "ignored");
          }, children: "忽略" }),
          /* @__PURE__ */ u.jsx(
            "button",
            {
              className: "ia-btn sm ghost",
              disabled: o === O.id,
              onClick: () => {
                X(O, "irrecoverable");
              },
              children: "标记不可恢复"
            }
          )
        ] }) : null
      ] }, O.id);
    }) })
  ] });
}
const Dp = [
  { id: "dashboard", icon: "◧", label: "创作工作台", countKey: "archives" },
  { id: "gallery", icon: "▦", label: "图片库", countKey: "images" },
  { id: "workflows", icon: "◈", label: "工作流库", countKey: "ui_workflows" },
  { id: "prompts", icon: "❝", label: "提示词库", countKey: "prompts" },
  { id: "reviews", icon: "◬", label: "待审核" }
];
function Mp(r) {
  if (!r) return [{ tone: "warn", text: "状态读取中" }];
  const d = [];
  r.config_ok ? r.catalog_error ? d.push({ tone: "bad", text: "索引异常" }) : r.index.scanning ? d.push({ tone: "warn", text: "索引中" }) : d.push({ tone: "good", text: "索引正常" }) : d.push({ tone: "bad", text: "配置错误" });
  const b = r.archiver;
  b.blocked ? d.push({ tone: "warn", text: "归档器被占用" }) : b.error ? d.push({ tone: "bad", text: "归档线程异常" }) : b.running ? d.push({ tone: "good", text: "归档运行中" }) : b.auto_start ? d.push({ tone: "warn", text: "归档待启动" }) : d.push({ tone: "warn", text: "归档未启动" });
  const o = r.comfyui.reachable;
  return d.push(
    o === !0 ? { tone: "good", text: "ComfyUI 在线" } : o === !1 ? { tone: "bad", text: "ComfyUI 离线" } : { tone: "warn", text: "ComfyUI 未知" }
  ), d;
}
function Up({ onClose: r }) {
  const [d, b] = A.useState({ module: "dashboard", imageId: null, from: "dashboard", navIds: [], galleryScrollTop: 0 }), [o, w] = A.useState(null), [Y, X] = A.useState(null), [M, O] = A.useState(!1), [R, _] = A.useState(""), [x, H] = A.useState(null), [$, ml] = A.useState(!1), rl = oc(R, 320), Z = A.useRef(null), C = A.useRef(null), ol = A.useCallback(async () => {
    try {
      const U = await gl.status();
      w(U);
    } catch (U) {
      w(null), console.warn("[图片档案馆] 状态读取失败", U);
    }
  }, []), ul = A.useCallback(async () => {
    try {
      const U = await gl.dashboard();
      X(U.overview);
    } catch (U) {
      console.warn("[图片档案馆] 统计读取失败", U);
    }
  }, []);
  A.useEffect(() => {
    ol(), ul();
    const U = window.setInterval(() => {
      ol();
    }, 2e4);
    return () => window.clearInterval(U);
  }, [ol, ul]), A.useEffect(() => {
    !d.imageId && d.module === "gallery" && C.current && (C.current.scrollTop = d.galleryScrollTop);
  }, [d.imageId, d.module, d.galleryScrollTop]), A.useEffect(() => {
    const U = (y) => {
      if (y.key === "Escape") {
        if (R) {
          _(""), H(null);
          return;
        }
        r();
      }
      (y.ctrlKey || y.metaKey) && y.key.toLowerCase() === "k" && (y.preventDefault(), Z.current?.focus());
    };
    return window.addEventListener("keydown", U), () => window.removeEventListener("keydown", U);
  }, [r, R]), A.useEffect(() => {
    const U = rl.trim();
    if (U.length < 2) {
      H(null);
      return;
    }
    let y = !0;
    return ml(!0), gl.search(U).then((il) => {
      y && H(il);
    }).catch(() => {
      y && H(null);
    }).finally(() => {
      y && ml(!1);
    }), () => {
      y = !1;
    };
  }, [rl]);
  const Q = A.useCallback(async () => {
    O(!0);
    try {
      await gl.reindex(!1), Nl({ severity: "success", summary: "已请求重新索引", detail: "增量扫描在后台线程运行" }), window.setTimeout(() => {
        ol(), ul();
      }, 2500);
    } catch (U) {
      Nl({
        severity: "error",
        summary: "重新索引失败",
        detail: U instanceof Error ? U.message : String(U)
      });
    } finally {
      O(!1);
    }
  }, [ol, ul]), nl = A.useCallback((U) => {
    b({ module: U, imageId: null, from: U, navIds: [], galleryScrollTop: 0 }), _(""), H(null);
  }, []), _l = A.useCallback((U, y = []) => {
    const Ol = document.querySelector(".ia-main")?.scrollTop ?? 0;
    b((B) => ({ module: "gallery", imageId: U, from: B.module, navIds: y, galleryScrollTop: Ol })), _(""), H(null);
  }, []), L = A.useMemo(() => Mp(o), [o]), el = d.imageId ? "gallery" : d.module;
  return /* @__PURE__ */ u.jsxs("div", { className: "ia-root", children: [
    /* @__PURE__ */ u.jsxs("header", { className: "ia-topbar", children: [
      /* @__PURE__ */ u.jsxs("div", { className: "ia-brand", children: [
        /* @__PURE__ */ u.jsx("span", { className: "ia-brand-mark", children: "◈" }),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-brand-text", children: [
          /* @__PURE__ */ u.jsx("div", { className: "ia-brand-title", children: "图片档案馆" }),
          /* @__PURE__ */ u.jsx("div", { className: "ia-brand-sub", children: "生成资产档案与复用工作台" })
        ] })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-search", children: [
        /* @__PURE__ */ u.jsx("span", { className: "ia-search-icon", children: "⌕" }),
        /* @__PURE__ */ u.jsx(
          "input",
          {
            ref: Z,
            value: R,
            placeholder: "搜索提示词、文件名、工作流…（⌘K / Ctrl+K）",
            onChange: (U) => _(U.target.value)
          }
        ),
        x && R.trim().length >= 2 ? /* @__PURE__ */ u.jsxs("div", { className: "ia-search-pop", children: [
          x.images.length === 0 && x.workflows.length === 0 && x.prompts.length === 0 ? /* @__PURE__ */ u.jsx("div", { className: "ia-search-group", children: $ ? "搜索中…" : "没有匹配结果" }) : null,
          x.images.length ? /* @__PURE__ */ u.jsx("div", { className: "ia-search-group", children: "图片" }) : null,
          x.images.map((U) => /* @__PURE__ */ u.jsxs("div", { className: "ia-search-hit", onClick: () => _l(U.id), children: [
            /* @__PURE__ */ u.jsx("img", { src: U.thumbnail_url ?? U.thumb_url ?? "", alt: "", loading: "lazy" }),
            /* @__PURE__ */ u.jsxs("div", { style: { minWidth: 0 }, children: [
              /* @__PURE__ */ u.jsx("div", { className: "ia-clamp1", children: U.filename }),
              /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
                /* @__PURE__ */ u.jsx("span", { children: U.width && U.height ? `${U.width}×${U.height}` : "尺寸未记录" }),
                /* @__PURE__ */ u.jsx("span", { children: U.sampler ?? "sampler 未记录" })
              ] })
            ] })
          ] }, `img-${U.id}`)),
          x.workflows.length ? /* @__PURE__ */ u.jsx("div", { className: "ia-search-group", children: "工作流" }) : null,
          x.workflows.map((U) => /* @__PURE__ */ u.jsx(
            "div",
            {
              className: "ia-search-hit",
              onClick: () => {
                nl("workflows"), b({ module: "workflows", imageId: null, from: "workflows", navIds: [], galleryScrollTop: 0 }), window.setTimeout(() => {
                  window.dispatchEvent(new CustomEvent("ia:open-workflow", { detail: U.id }));
                }, 0);
              },
              children: /* @__PURE__ */ u.jsxs("div", { style: { minWidth: 0 }, children: [
                /* @__PURE__ */ u.jsx("div", { className: "ia-clamp1", children: U.name }),
                /* @__PURE__ */ u.jsxs("div", { className: "ia-card-meta", children: [
                  /* @__PURE__ */ u.jsxs("span", { children: [
                    U.node_count,
                    " 节点"
                  ] }),
                  /* @__PURE__ */ u.jsx("span", { children: U.availability === "available" ? "可用" : "不可用" })
                ] })
              ] })
            },
            `wf-${U.id}`
          )),
          x.prompts.length ? /* @__PURE__ */ u.jsx("div", { className: "ia-search-group", children: "提示词" }) : null,
          x.prompts.map((U) => /* @__PURE__ */ u.jsx("div", { className: "ia-search-hit", onClick: () => nl("prompts"), children: /* @__PURE__ */ u.jsx("div", { style: { minWidth: 0 }, children: /* @__PURE__ */ u.jsx("div", { className: "ia-clamp2", children: U.positive_text || "（空正向提示词）" }) }) }, `pr-${U.id}`))
        ] }) : null
      ] }),
      /* @__PURE__ */ u.jsxs("div", { className: "ia-top-actions", children: [
        L.map((U) => /* @__PURE__ */ u.jsx(va, { tone: U.tone, dot: !0, children: U.text }, U.text)),
        /* @__PURE__ */ u.jsx("button", { className: "ia-btn", onClick: () => {
          Q();
        }, disabled: M, children: M ? "请求中…" : "重新索引" }),
        /* @__PURE__ */ u.jsx("button", { className: "ia-btn", onClick: r, title: "关闭工作台，回到画布", children: "关闭" })
      ] })
    ] }),
    /* @__PURE__ */ u.jsxs("div", { className: "ia-shell", children: [
      /* @__PURE__ */ u.jsxs("nav", { className: "ia-sidebar", children: [
        Dp.map((U) => /* @__PURE__ */ u.jsxs(
          "button",
          {
            className: Pl("ia-nav", el === U.id && "on"),
            onClick: () => nl(U.id),
            title: U.label,
            children: [
              /* @__PURE__ */ u.jsx("span", { className: "ia-nav-icon", children: U.icon }),
              /* @__PURE__ */ u.jsx("span", { className: "ia-nav-text", children: U.label }),
              /* @__PURE__ */ u.jsx("span", { className: "ia-nav-count", children: U.countKey && Y ? Y[U.countKey] : "" })
            ]
          },
          U.id
        )),
        /* @__PURE__ */ u.jsxs("div", { className: "ia-sidebar-foot", children: [
          /* @__PURE__ */ u.jsx("span", { children: o?.archive_root ?? "归档目录未配置" }),
          /* @__PURE__ */ u.jsx("span", { children: o?.index.scanning ? "索引中…" : o?.index.last_scan ? `上次扫描 ${String(o.index.last_scan.finished_at ?? "—")}` : "尚未扫描" })
        ] })
      ] }),
      /* @__PURE__ */ u.jsx("main", { className: "ia-main", ref: C, children: /* @__PURE__ */ u.jsx("div", { className: "ia-main-inner", children: d.module === "gallery" ? /* @__PURE__ */ u.jsxs(u.Fragment, { children: [
        /* @__PURE__ */ u.jsx("div", { style: { display: d.imageId ? "none" : "block" }, children: /* @__PURE__ */ u.jsx(Sp, { onOpenImage: _l }) }),
        d.imageId ? /* @__PURE__ */ u.jsx(
          Qh,
          {
            imageId: d.imageId,
            navIds: d.navIds,
            onBack: () => b({ module: d.from, imageId: null, from: d.from, navIds: [], galleryScrollTop: d.galleryScrollTop }),
            onOpen: _l
          }
        ) : null
      ] }) : d.imageId ? /* @__PURE__ */ u.jsx(
        Qh,
        {
          imageId: d.imageId,
          navIds: d.navIds,
          onBack: () => b({ module: d.from, imageId: null, from: d.from, navIds: [], galleryScrollTop: d.galleryScrollTop }),
          onOpen: _l
        }
      ) : d.module === "dashboard" ? /* @__PURE__ */ u.jsx(pp, { onOpenImage: _l, onGoto: nl }) : d.module === "workflows" ? /* @__PURE__ */ u.jsx(zp, { onOpenImage: _l }) : d.module === "prompts" ? /* @__PURE__ */ u.jsx(Ap, { onOpenImage: _l }) : /* @__PURE__ */ u.jsx(wp, { onOpenImage: _l }) }) })
    ] })
  ] });
}
const Rp = `
.ia-root {
  --archive-bg: #090E1A;
  --archive-surface: #111A2B;
  --archive-raised: #17243A;
  --archive-border: #26364F;
  --archive-text: #E8F0FC;
  --archive-muted: #91A2BB;
  --archive-cyan: #39D8F2;
  --archive-violet: #9B7BFF;
  --archive-success: #35C98A;
  --archive-warning: #E9B65A;
  --archive-danger: #F07178;
  position: fixed; inset: 0; z-index: 9000;
  display: flex; flex-direction: column;
  background: var(--archive-bg); color: var(--archive-text);
  font: 13px/1.5 "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  text-align: left;
}
.ia-root *, .ia-root *::before, .ia-root *::after { box-sizing: border-box; }
.ia-root h1, .ia-root h2, .ia-root h3, .ia-root p { margin: 0; letter-spacing: 0; }
.ia-root button { font: inherit; color: inherit; cursor: pointer; }
.ia-root ::-webkit-scrollbar { width: 10px; height: 10px; }
.ia-root ::-webkit-scrollbar-thumb { background: #22304a; border-radius: 6px; }
.ia-root ::-webkit-scrollbar-track { background: transparent; }

/* top bar */
.ia-topbar { height: 56px; flex: 0 0 56px; display: flex; align-items: center; gap: 16px;
  padding: 0 16px; background: var(--archive-surface); border-bottom: 1px solid var(--archive-border); }
.ia-brand { display: flex; align-items: center; gap: 10px; min-width: 208px; }
.ia-brand-mark { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center;
  background: linear-gradient(135deg, rgba(57,216,242,.18), rgba(155,123,255,.22));
  border: 1px solid #2b3f5e; color: var(--archive-cyan); font-size: 14px; }
.ia-brand-title { font-size: 14px; font-weight: 600; }
.ia-brand-sub { font-size: 10.5px; color: var(--archive-muted); }
.ia-search { position: relative; flex: 1 1 auto; max-width: 560px; }
.ia-search input { width: 100%; height: 32px; padding: 0 12px 0 30px; border-radius: 8px;
  background: #0c1524; border: 1px solid var(--archive-border); color: var(--archive-text); outline: none; }
.ia-search input:focus { border-color: #3a5d80; box-shadow: 0 0 0 3px rgba(57,216,242,.10); }
.ia-search-icon { position: absolute; left: 10px; top: 8px; color: var(--archive-muted); font-size: 12px; }
.ia-search-pop { position: absolute; z-index: 30; top: 38px; left: 0; right: 0; max-height: 60vh; overflow: auto;
  background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 10px;
  box-shadow: 0 18px 40px rgba(2,6,14,.55); padding: 6px; }
.ia-search-group { padding: 6px 8px 3px; font-size: 10.5px; color: var(--archive-muted); text-transform: uppercase; letter-spacing: .08em; }
.ia-search-hit { display: flex; gap: 8px; align-items: center; padding: 7px 8px; border-radius: 7px; cursor: pointer; }
.ia-search-hit:hover { background: #1d2c44; }
.ia-search-hit img { width: 34px; height: 34px; object-fit: cover; border-radius: 6px; background: #0a1220; }
.ia-top-actions { display: flex; align-items: center; gap: 8px; margin-left: auto; }

/* shell */
.ia-shell { flex: 1 1 auto; display: flex; min-height: 0; }
.ia-sidebar { width: 224px; flex: 0 0 224px; display: flex; flex-direction: column; gap: 4px;
  padding: 12px 10px; background: var(--archive-surface); border-right: 1px solid var(--archive-border); }
.ia-nav { display: flex; align-items: center; gap: 10px; height: 36px; padding: 0 10px; border: 1px solid transparent;
  border-radius: 8px; background: transparent; color: var(--archive-muted); text-align: left; width: 100%; }
.ia-nav:hover { background: #16233a; color: var(--archive-text); }
.ia-nav.on { background: linear-gradient(90deg, rgba(57,216,242,.14), rgba(155,123,255,.08));
  border-color: #2c4460; color: var(--archive-text); box-shadow: inset 2px 0 0 var(--archive-cyan); }
.ia-nav-icon { width: 18px; text-align: center; font-size: 13px; opacity: .9; }
.ia-nav-count { margin-left: auto; font-size: 11px; color: var(--archive-muted); font-variant-numeric: tabular-nums; }
.ia-sidebar-foot { margin-top: auto; padding: 10px; border-top: 1px solid #1d2b42; font-size: 10.5px;
  color: var(--archive-muted); display: flex; flex-direction: column; gap: 4px; }
.ia-main { flex: 1 1 auto; min-width: 0; overflow: auto; position: relative; }
.ia-main-inner { padding: 18px 20px 40px; min-height: 100%; }

/* primitives */
.ia-chip { display: inline-flex; align-items: center; gap: 6px; height: 22px; padding: 0 8px; border-radius: 999px;
  border: 1px solid var(--archive-border); background: #0e1929; color: var(--archive-muted); font-size: 11px; white-space: nowrap; }
.ia-chip.good { color: #7ee0b4; border-color: #23624a; background: rgba(53,201,138,.08); }
.ia-chip.warn { color: var(--archive-warning); border-color: #5c4726; background: rgba(233,182,90,.08); }
.ia-chip.bad { color: var(--archive-danger); border-color: #5e2b33; background: rgba(240,113,120,.08); }
.ia-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--archive-muted); }
.ia-dot.good { background: var(--archive-success); box-shadow: 0 0 0 3px rgba(53,201,138,.14); }
.ia-dot.warn { background: var(--archive-warning); box-shadow: 0 0 0 3px rgba(233,182,90,.14); }
.ia-dot.bad { background: var(--archive-danger); box-shadow: 0 0 0 3px rgba(240,113,120,.14); }
.ia-btn { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 11px; border-radius: 7px;
  border: 1px solid var(--archive-border); background: #132033; color: var(--archive-text); font-size: 12px; }
.ia-btn:hover { border-color: #3a5578; background: #172741; }
.ia-btn:disabled { opacity: .45; cursor: not-allowed; }
.ia-btn.primary { border-color: #2c6b83; background: rgba(57,216,242,.14); color: #b8f2ff; }
.ia-btn.primary:hover { background: rgba(57,216,242,.2); }
.ia-btn.ghost { background: transparent; border-color: transparent; color: var(--archive-muted); }
.ia-btn.ghost:hover { color: var(--archive-text); background: #16233a; }
.ia-btn.danger { color: #ffb3b8; border-color: #5e2b33; background: rgba(240,113,120,.08); }
.ia-btn.sm { height: 24px; padding: 0 8px; font-size: 11px; }
.ia-icon-btn { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 7px;
  border: 1px solid var(--archive-border); background: #132033; }
.ia-icon-btn:hover { border-color: #3a5578; }
.ia-icon-btn.on { color: var(--archive-warning); border-color: #5c4726; background: rgba(233,182,90,.1); }
.ia-field { display: flex; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px dashed #1b2a41; font-size: 12px; }
.ia-field:last-child { border-bottom: 0; }
.ia-field dt { color: var(--archive-muted); flex: 0 0 auto; }
.ia-field dd { margin: 0; text-align: right; word-break: break-word; min-width: 0; }
.ia-missing { color: #6f7f99; font-style: italic; }
.ia-mono { font-family: "Cascadia Code", Consolas, "SF Mono", monospace; font-size: 11.5px; }
.ia-clamp1 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ia-clamp2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ia-clamp4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }

/* page chrome */
.ia-page-head { display: flex; align-items: flex-end; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.ia-page-title { font-size: 19px; font-weight: 600; }
.ia-page-sub { color: var(--archive-muted); font-size: 11.5px; margin-top: 2px; }
.ia-page-actions { margin-left: auto; display: flex; gap: 8px; align-items: center; }
.ia-section { background: var(--archive-surface); border: 1px solid var(--archive-border); border-radius: 12px; padding: 14px; margin-bottom: 14px; }
.ia-section-head { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.ia-section-title { font-size: 12px; font-weight: 600; letter-spacing: .04em; color: #c8d6ea; }
.ia-section-head .ia-btn { margin-left: auto; }
.ia-cols { display: grid; gap: 14px; }
.ia-empty { padding: 26px 12px; text-align: center; color: var(--archive-muted); font-size: 12px;
  border: 1px dashed #24344d; border-radius: 10px; background: #0c1421; }
.ia-error { padding: 10px 12px; border-radius: 8px; border: 1px solid #5e2b33; background: rgba(240,113,120,.08);
  color: #ffc2c6; font-size: 12px; margin-bottom: 12px; }
.ia-loading { display: flex; align-items: center; gap: 8px; color: var(--archive-muted); font-size: 12px; padding: 18px; }
.ia-spin { width: 13px; height: 13px; border-radius: 50%; border: 2px solid #2a3c57; border-top-color: var(--archive-cyan);
  animation: ia-spin .8s linear infinite; }
@keyframes ia-spin { to { transform: rotate(360deg); } }
.ia-toast { position: fixed; right: 22px; bottom: 22px; z-index: 9500; max-width: 380px;
  padding: 10px 13px; border-radius: 9px; background: #172741; border: 1px solid #35507a;
  box-shadow: 0 16px 36px rgba(2,6,14,.6); font-size: 12px; }
.ia-toast.bad { border-color: #6b3038; background: #2a1620; color: #ffc2c6; }

/* stats */
.ia-stats { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.ia-stat { background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 10px; padding: 10px 12px; }
.ia-stat-label { color: var(--archive-muted); font-size: 10.5px; }
.ia-stat-value { font-size: 24px; font-weight: 600; font-variant-numeric: tabular-nums; margin-top: 2px; }
.ia-stat-hint { color: #6f7f99; font-size: 10px; margin-top: 2px; }

/* dashboard */
.ia-dash-grid { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 14px; align-items: start; }
.ia-wf-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.ia-wf-card { background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 10px;
  padding: 10px; display: flex; flex-direction: column; gap: 8px; min-height: 132px; }
.ia-wf-card:hover { border-color: #37516f; }
.ia-wf-name { font-size: 12px; font-weight: 600; }
.ia-wf-cover { width: 100%; height: 120px; overflow: hidden; border-radius: 8px; border: 1px solid var(--archive-border); background: #0a1220; padding: 0; cursor: pointer; }
.ia-wf-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ia-wf-meta { color: var(--archive-muted); font-size: 10.5px; display: flex; gap: 8px; flex-wrap: wrap; }
.ia-wf-actions { margin-top: auto; display: flex; gap: 6px; }
.ia-prompt-card { background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
.ia-thumb-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; }
.ia-thumb { position: relative; border-radius: 8px; overflow: hidden; border: 1px solid var(--archive-border);
  background: #0a1220; aspect-ratio: 2 / 3; cursor: pointer; }
.ia-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .25s ease; }
.ia-thumb:hover img { transform: scale(1.03); }
.ia-thumb-badge { position: absolute; inset: auto 0 0 0; padding: 12px 7px 5px; font-size: 10px; color: #dbe7f7;
  background: linear-gradient(180deg, transparent, rgba(3,7,14,.85)); }

/* gallery */
.ia-toolbar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 12px; }
.ia-input, .ia-select { height: 30px; padding: 0 9px; border-radius: 7px; background: #0c1524;
  border: 1px solid var(--archive-border); color: var(--archive-text); font-size: 12px; outline: none; }
.ia-input:focus, .ia-select:focus { border-color: #3a5d80; }
.ia-input.search { width: 260px; }
.ia-filterbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px 12px;
  border: 1px solid var(--archive-border); background: var(--archive-surface); border-radius: 10px; margin-bottom: 12px; }
.ia-filterbar label { display: flex; align-items: center; gap: 6px; color: var(--archive-muted); font-size: 11px; }
.ia-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
.ia-timeline-day { display: flex; flex-direction: column; gap: 10px; }
.ia-timeline-head { display: flex; align-items: center; gap: 8px; }
.ia-timeline-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--archive-cyan); flex: none; }
.ia-timeline-label { font-size: 12.5px; font-weight: 600; color: var(--archive-text); }
.ia-card { background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; }
.ia-card:hover { border-color: #37516f; box-shadow: 0 8px 24px rgba(3,8,18,.45); }
.ia-card-media { position: relative; background: #080f1a; display: grid; place-items: center; aspect-ratio: 2 / 3; cursor: pointer; }
.ia-card-media img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
.ia-card-hover { position: absolute; top: 6px; right: 6px; display: flex; gap: 4px; opacity: 0; transition: opacity .15s; }
.ia-card:hover .ia-card-hover, .ia-card.selected .ia-card-hover { opacity: 1; }
.ia-card-hover .ia-icon-btn { width: 26px; height: 26px; background: rgba(9,15,26,.82); backdrop-filter: blur(4px); }
.ia-card-body { padding: 8px 9px 9px; display: flex; flex-direction: column; gap: 3px; border-top: 1px solid #1c2b42; }
.ia-card-name { font-size: 11.5px; }
.ia-card-meta { color: var(--archive-muted); font-size: 10.5px; display: flex; gap: 8px; flex-wrap: wrap; }
.ia-card.selected { border-color: var(--archive-cyan); box-shadow: 0 0 0 2px rgba(57,216,242,.22); }
.ia-check { position: absolute; top: 6px; left: 6px; width: 20px; height: 20px; border-radius: 5px;
  border: 1px solid #466184; background: rgba(9,15,26,.8); display: grid; place-items: center; font-size: 11px; color: var(--archive-cyan); }
.ia-check.on { background: rgba(57,216,242,.2); border-color: var(--archive-cyan); }
.ia-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.ia-table th { text-align: left; font-weight: 500; color: var(--archive-muted); font-size: 10.5px;
  padding: 7px 9px; border-bottom: 1px solid var(--archive-border); text-transform: uppercase; letter-spacing: .05em; }
.ia-table td { padding: 7px 9px; border-bottom: 1px solid #182638; }
.ia-table tr:hover td { background: #141f33; }
.ia-pager { display: flex; align-items: center; gap: 8px; justify-content: flex-end; margin-top: 12px; color: var(--archive-muted); font-size: 11.5px; }
.ia-view-switch { display: flex; }
.ia-view-switch .ia-btn { border-radius: 0; margin-left: -1px; }
.ia-view-switch .ia-btn:first-child { border-radius: 7px 0 0 7px; margin-left: 0; }
.ia-view-switch .ia-btn:last-child { border-radius: 0 7px 7px 0; }
.ia-view-switch .ia-btn.primary { position: relative; z-index: 1; }
.ia-bulkbar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
  padding: 8px 12px; margin-bottom: 10px; border: 1px solid #2c6b83; background: var(--archive-surface);
  border-radius: 9px; font-size: 11.5px; box-shadow: 0 6px 18px rgba(3,8,18,.35); }
.ia-bulk-count { font-weight: 600; color: var(--archive-text); min-width: 74px; }
.ia-bulk-sep { width: 1px; height: 18px; background: var(--archive-border); }
.ia-bulk-group { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.ia-bulk-right { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.ia-card.selecting .ia-card-media { cursor: cell; }
.ia-card.selecting .ia-check { width: 22px; height: 22px; }
.ia-table tr.selecting { cursor: pointer; }
.ia-table tr.selected td { background: rgba(57,216,242,.08); }

/* detail */
.ia-detail { display: grid; grid-template-columns: minmax(0, 1fr) 400px; gap: 16px; align-items: start; }
.ia-detail-stage { background: #070d17; border: 1px solid var(--archive-border); border-radius: 12px; padding: 10px;
  display: flex; flex-direction: column; gap: 10px; min-height: 420px; position: sticky; top: 12px; }
.ia-stage { position: relative; display: grid; place-items: center; min-height: 380px; background:
  radial-gradient(circle at 50% 30%, rgba(57,216,242,.05), transparent 60%), #060b14; border-radius: 8px; overflow: hidden; }
.ia-stage img { max-width: 100%; max-height: 66vh; object-fit: contain; cursor: zoom-in; display: block; }
.ia-stage.zoomed img { cursor: zoom-out; transform: scale(1.35); }
.ia-stage-nav { display: flex; align-items: center; gap: 8px; }
.ia-siblings { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
.ia-siblings img { width: 54px; height: 54px; object-fit: cover; border-radius: 6px; border: 1px solid var(--archive-border); cursor: pointer; }
.ia-side { display: flex; flex-direction: column; gap: 12px; }
.ia-group { background: var(--archive-surface); border: 1px solid var(--archive-border); border-radius: 11px; overflow: hidden; }
.ia-group-head { display: flex; align-items: center; gap: 8px; padding: 9px 11px; font-size: 11.5px; font-weight: 600;
  color: #c8d6ea; background: #0f1a2b; border-bottom: 1px solid #1c2b42; user-select: none; }
.ia-group-head .ia-btn { margin-left: auto; }
.ia-group-body { padding: 9px 11px 11px; display: flex; flex-direction: column; gap: 8px; }
.ia-prompt-body { font-size: 12px; color: #d6e3f5; background: #0c1626; border: 1px solid #1c2b42;
  border-radius: 8px; padding: 8px 9px; max-height: 170px; overflow: auto; white-space: pre-wrap; word-break: break-word; }
.ia-source-tag { font-size: 10px; color: #6f8bb0; border: 1px solid #24374f; border-radius: 5px; padding: 0 5px; }
.ia-tagline { display: flex; flex-wrap: wrap; gap: 5px; }
.ia-tag { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; padding: 2px 7px; border-radius: 999px;
  border: 1px solid #2b405c; background: #12203300; color: #a9bdd8; }
.ia-tag button { border: 0; background: none; color: #7d90ac; padding: 0; font-size: 11px; line-height: 1; }
.ia-lightbox { position: fixed; inset: 0; z-index: 9600; background: rgba(3,7,14,.94); display: grid; place-items: center; cursor: zoom-out; }
.ia-lightbox img { max-width: 96vw; max-height: 94vh; object-fit: contain; }
.ia-dialog { background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 12px;
  padding: 16px; max-width: 760px; width: 92vw; max-height: 88vh; display: flex; flex-direction: column; cursor: default; }
.ia-dialog-body { overflow: auto; display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
.ia-dialog-thumb { width: 48px; height: 64px; object-fit: cover; border-radius: 6px; border: 1px solid var(--archive-border); }
.ia-split { display: grid; grid-template-columns: minmax(0, 380px) minmax(0, 1fr); gap: 14px; align-items: start; }
.ia-graph { width: 100%; height: 380px; background: #080f1a; border: 1px solid #1c2b42; border-radius: 9px; }
.ia-node-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 6px; font-size: 11px; }
.ia-node { border: 1px solid #22344d; border-radius: 7px; padding: 5px 7px; background: #0e1929; }
.ia-node-id { color: var(--archive-muted); font-size: 10px; }
.ia-kv-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 16px; }
.ia-pre { font: 11px/1.5 "Cascadia Code", Consolas, monospace; background: #0a1220; border: 1px solid #1c2b42;
  border-radius: 8px; padding: 8px; max-height: 240px; overflow: auto; white-space: pre-wrap; word-break: break-all; }
.ia-link { color: var(--archive-cyan); cursor: pointer; text-decoration: none; background: none; border: 0; padding: 0; font-size: inherit; }
.ia-link:hover { text-decoration: underline; }
.ia-prompt-masonry { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
.ia-prompt-text { font-size: 12px; color: #d6e3f5; white-space: pre-wrap; max-height: 128px; overflow: auto; word-break: break-word; }
.ia-prompt-cover { height: 132px; overflow: hidden; border-radius: 8px; border: 1px solid var(--archive-border); cursor: pointer; background: #0a1220; }
.ia-prompt-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ia-prompt-title { color: #e6f0fc; font-size: 13px; font-weight: 600; text-align: left; }
.ia-prompt-title-edit { display: flex; gap: 6px; }
.ia-prompt-title-edit .ia-input { min-width: 0; flex: 1; }
.ia-prompt-neg { color: #a9b3c4; }
.ia-badge-count { font-variant-numeric: tabular-nums; color: var(--archive-muted); font-size: 10.5px; }

/* sidebar tab panel */
.ia-root-panel { position: static; inset: auto; z-index: auto; display: block; background: transparent;
  color: var(--archive-text); font: 13px/1.5 "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
.ia-panel { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.ia-panel-head { display: flex; align-items: center; gap: 9px; }
.ia-panel-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.ia-panel-value { font-size: 19px; font-weight: 600; font-variant-numeric: tabular-nums; }
.ia-panel .ia-chip { align-self: flex-start; }
.ia-panel .ia-loading { padding: 6px 0; }
.ia-panel .ia-error { font-size: 11px; }

/* responsive */
@media (max-width: 1280px) {
  .ia-detail { grid-template-columns: minmax(0, 1fr) 350px; }
  .ia-thumb-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .ia-wf-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ia-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 1024px) {
  .ia-sidebar { width: 64px; flex-basis: 64px; padding: 10px 8px; }
  .ia-nav span.ia-nav-text, .ia-nav-count, .ia-sidebar-foot { display: none; }
  .ia-nav { justify-content: center; padding: 0; }
  .ia-brand { min-width: 44px; }
  .ia-brand-text { display: none; }
  .ia-dash-grid { grid-template-columns: minmax(0, 1fr); }
  .ia-detail { grid-template-columns: minmax(0, 1fr); }
}
`;
let Ir = !1;
function lo(r = document) {
  if (Ir || r.getElementById("image-archive-styles")) {
    Ir = !0;
    return;
  }
  const d = r.createElement("style");
  d.id = "image-archive-styles", d.textContent = Rp, r.head.appendChild(d), Ir = !0;
}
let wn = null, Yt = null;
function Fh() {
  lo(), !Yt && (wn = document.createElement("div"), wn.className = "ia-host", document.body.appendChild(wn), Yt = Kh.createRoot(wn), Yt.render(/* @__PURE__ */ u.jsx(Up, { onClose: ao })));
}
function ao() {
  Yt && (Yt.unmount(), Yt = null), wn?.remove(), wn = null;
}
function Hp() {
  return Yt !== null;
}
function Bp() {
  const r = new URL(window.location.href);
  r.searchParams.set("image-archive", "1"), window.open(r.toString(), "_blank", "noopener,noreferrer");
}
function Yp() {
  const [r, d] = A.useState(null), [b, o] = A.useState(null), [w, Y] = A.useState(null), [X, M] = A.useState(!0), O = A.useCallback(async () => {
    M(!0);
    try {
      const [R, _] = await Promise.all([gl.health(), gl.dashboard()]);
      d(_.overview), R.config_ok ? R.catalog_error ? o({ label: "索引异常", tone: "bad" }) : R.index.scanning ? o({ label: "索引中", tone: "warn" }) : o({ label: "索引正常", tone: "good" }) : o({ label: "配置错误", tone: "bad" }), Y(null);
    } catch (R) {
      o({ label: "接口不可用", tone: "bad" }), Y(R instanceof Error ? R.message : String(R));
    } finally {
      M(!1);
    }
  }, []);
  return A.useEffect(() => {
    O();
    const R = window.setInterval(() => {
      O();
    }, 3e4);
    return () => window.clearInterval(R);
  }, [O]), /* @__PURE__ */ u.jsxs("div", { className: "ia-panel", children: [
    /* @__PURE__ */ u.jsxs("div", { className: "ia-panel-head", children: [
      /* @__PURE__ */ u.jsx("span", { className: "ia-brand-mark", children: "◈" }),
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-brand-title", children: "图片档案馆" }),
        /* @__PURE__ */ u.jsx("div", { className: "ia-brand-sub", children: "历史生成资产与复用" })
      ] })
    ] }),
    X && !r ? /* @__PURE__ */ u.jsx(ka, { label: "读取状态…" }) : /* @__PURE__ */ u.jsxs("div", { className: "ia-panel-grid", children: [
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-stat-label", children: "图片" }),
        /* @__PURE__ */ u.jsx("div", { className: "ia-panel-value", children: r?.images ?? "—" })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-stat-label", children: "归档任务" }),
        /* @__PURE__ */ u.jsx("div", { className: "ia-panel-value", children: r?.archives ?? "—" })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-stat-label", children: "UI Workflow" }),
        /* @__PURE__ */ u.jsx("div", { className: "ia-panel-value", children: r?.ui_workflows ?? "—" })
      ] }),
      /* @__PURE__ */ u.jsxs("div", { children: [
        /* @__PURE__ */ u.jsx("div", { className: "ia-stat-label", children: "提示词" }),
        /* @__PURE__ */ u.jsx("div", { className: "ia-panel-value", children: r?.prompts ?? "—" })
      ] })
    ] }),
    b ? /* @__PURE__ */ u.jsx(va, { tone: b.tone, dot: !0, children: b.label }) : null,
    w ? /* @__PURE__ */ u.jsx("div", { className: "ia-error", style: { marginBottom: 0 }, children: w }) : null,
    /* @__PURE__ */ u.jsx("button", { className: "ia-btn primary", style: { justifyContent: "center" }, onClick: Bp, children: "在新标签页打开工作台" }),
    /* @__PURE__ */ u.jsx("div", { className: "ia-brand-sub", style: { lineHeight: 1.55 }, children: "新开一个浏览器标签页承载档案馆；当前画布标签页不受影响。" })
  ] });
}
let Ci = null, ot = null;
function qp(r) {
  lo(), !(ot && ot.parentElement === r) && (Ih(), ot = document.createElement("div"), ot.className = "ia-root ia-root-panel", r.appendChild(ot), Ci = Kh.createRoot(ot), Ci.render(/* @__PURE__ */ u.jsx(Yp, {})));
}
function Ih() {
  Ci && (Ci.unmount(), Ci = null), ot?.remove(), ot = null;
}
const Gp = "image-archive";
function Qp() {
  return typeof Ue?.extensionManager?.registerSidebarTab == "function";
}
function Xp() {
  try {
    if (typeof Ht?.addEventListener != "function") {
      console.info("[图片档案馆] 当前前端没有 api.addEventListener，Queue 名称捕获已禁用；运行记录仍由 History 归档兜底。");
      return;
    }
    Ht.addEventListener("execution_start", (r) => {
      const d = r?.detail?.prompt_id;
      typeof d == "string" && d && lp(d);
    });
  } catch {
  }
}
Ue.registerExtension({
  name: "ImageArchive.Workbench",
  async setup() {
    if (lo(), Xp(), new URLSearchParams(window.location.search).get("image-archive") === "1" && Fh(), !Qp()) {
      console.warn(
        "[图片档案馆] 当前 ComfyUI 前端没有 app.extensionManager.registerSidebarTab，侧边栏入口已跳过；仍可在控制台执行 window.__imageArchiveOpen() 打开工作台。"
      );
      return;
    }
    Ue.extensionManager.registerSidebarTab({
      id: Gp,
      title: "图片档案馆",
      tooltip: "浏览归档的历史生成图片、工作流与提示词",
      icon: "pi pi-images",
      type: "custom",
      render: (r) => qp(r),
      destroy: () => Ih()
    });
  }
});
window.__imageArchiveOpen = () => Fh();
window.__imageArchiveClose = () => ao();
window.addEventListener("beforeunload", () => {
  Hp() && ao();
});
