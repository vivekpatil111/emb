# emb: asli code, jaisa mila


- Yeh code website har visitor ke browser ko bhejti hai. Sirf spacing theek ki gayi hai, taaki padha ja sake.
- Naam `e`, `t`, `n` isliye hain ki website ne code chhota (minify) kiya hai. Asli naam pata nahi.
- `!0` = true, `!1` = false, `void 0` = undefined, `1 / 0` = infinity.
- Yeh digitization ke main functions hain, poora code nahi. Server ka code bahar nahi aata, isliye yahan nahi hai.
- ML model ka data (300 trees, 709 KB) nahi daala, sirf use chalane wala code hai.

## List

1. Picture server ko bhejna: `/auto-digitize`
2. Grid banana aur server ke jawab se shapes banana
3. Stitch type ki saari limits
4. Running / satin / tatami chunna (sabse zaroori)
5. Shape ke naap nikalna
6. Beech ki line: Voronoi se graph
7. Beech ki line: sabse lamba raasta
8. Satin ki jaanch
9. Satin ki guide lines
10. Satin: tight mod par chhote stitches
11. Satin: chhote stitch ka %
12. Satin: lamba stitch todna
13. Satin: todne ki jagah khiskana
14. Tatami: 4 rows ka pattern
15. Tatami: rows mein needle points
16. Running stitch
17. Redwork
18. ML model ka score nikalna
19. Tie stitch
20. Lambe stitch ko machine ki limit par todna
21. Machine ke dhaage se colour milana
22. Border todna: limits aur chhote helper functions
23. Border todna: main code
24. Tatami: shape ko hisson mein todna
25. Tatami: plan chunna
26. Tatami: hisson ka order (sabse lamba function)
27. Tatami: beam search
28. Tatami: chhupa travel
29. Satin underlay: settings se type banana
30. Satin underlay: teeno types ka code
31. Satin underlay: mudne wale satin ke liye
32. Satin routing: ek column
33. Satin routing: corner wali outline ke kai hisse
34. Satin routing: kai alag columns jodna
35. Satin routing: spanning tree wala router
36. Satin routing: mudne wala satin, main tareeka
37. Satin routing: mudne wala satin, doosra tareeka
38. Font: size aur font file load karna
39. Text: letters ko line mein lagana (ready fonts)
40. Text: letters ko satin shapes banana
41. Purane fonts: pehle se sile hue letters
42. Custom font: upload aur glyph mangna
43. Custom font: server request `/fontstroke`
44. Custom font: server ke jawab se letters, aur layout
45. Custom font: rails se satin ke points
46. Custom font: strip se satin ke points
47. Arc text
48. Text ko kisi bhi raaste par lagana
49. Bold, italic, underline: formulas
50. Bold, italic, underline: lagana
51. Picture mein text pehchanna
52. Picture ke letters: columns se shapes banana
53. Picture ke letters: server request aur jaanch

## 1. Picture server ko bhejna: `/auto-digitize`

`t` mein picture aur grid hai. 403 = subscription chahiye, 504 = time khatam.

File `4364`, line 5584-5606

```js
async function D(t) {
  let e = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {},
    n = await fetch("".concat(f, "/auto-digitize"), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...y() },
      body: JSON.stringify(t),
      signal: e.signal,
    });
  if (403 === n.status) throw Error("Auto-digitize requires an active subscription");
  if (504 === n.status)
    throw Error("Auto-digitize timed out: this picture took too long to read. Try a simpler or smaller picture.");
  if (!n.ok) {
    let t = await n
      .json()
      .then((t) => {
        var e;
        return null != (e = t.error) ? e : "";
      })
      .catch(() => "");
    throw Error("Auto-digitize failed: ".concat(n.status).concat(t ? " — ".concat(t) : ""));
  }
  return n.json();
}
```

## 2. Grid banana aur server ke jawab se shapes banana

Pehle grid ka size (max 700). Phir har shape ka `kind` dekh kar tatami, satin, run ya border set hota hai.

File `editor_page`, line 9081-9168

```js
async function lE(e) {
  let t = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {},
    n = performance.now(),
    r = e._bounds;
  if (!r) throw Error("Image has no size yet");
  let {
      mmPerPx: i,
      w: l,
      h: a,
    } = (function (e, t, n, r) {
      let i = Math.max(Math.max(e / Math.max(1, n), t / Math.max(1, r)), Math.max(e, t) / 700);
      return { mmPerPx: i, w: Math.max(8, Math.round(e / i)), h: Math.max(8, Math.round(t / i)) };
    })(Math.abs(r.width * e.scale.x) / tP.gy, Math.abs(r.height * e.scale.y) / tP.gy, r.width, r.height),
    s = { minX: 0, minY: 0, width: r.width, height: r.height },
    o = r.width / l,
    c = r.height / a,
    d = (t, n) => (0, lp.Xp)(e, t * o, n * c, s),
    u = d(0, 0),
    h = d(1, 0),
    p = d(0, 1),
    m = { a: h.x - u.x, b: h.y - u.y, c: p.x - u.x, d: p.y - u.y, e: u.x, f: u.y },
    x = { ...(await lA(e.url)), w: l, h: a, mmPerPx: i, toWorld: m, worldPerMm: tP.gy, options: t },
    f = await (0, iv.sA)(x),
    g = performance.now() - n,
    b = f.palette.map((e) => new n2.Q1({ r: e[0], g: e[1], b: e[2] }, "", "", (0, tX.A)(), "")),
    w = (e) => {
      let t = (e * Math.PI) / 180;
      return (
        ((((180 * Math.atan2(m.b * Math.cos(t) + m.d * Math.sin(t), m.a * Math.cos(t) + m.c * Math.sin(t))) / Math.PI + 1) %
          180) +
          180) %
        180
      );
    },
    v = [],
    y = [];
  return (
    (0, eb.h5)(() => {
      for (let e of f.shapes) {
        let t = b[e.label],
          n = new tS.f(!0, t);
        for (let r of (n.setSplineType("spiral"),
        n.setStitchType("fill"),
        n.setIsClosed(!0),
        n.setSelected(!1),
        n.setControlPoints(e.outer.map((e) => ({ ...e }))),
        e.holes)) {
          let e = new tS.f(!0, t);
          (e.setSplineType("spiral"),
            e.setStitchType("fill"),
            e.setIsClosed(!0),
            e.setControlPoints(r.map((e) => ({ ...e }))),
            n.addHole(e));
        }
        ("tatami" === e.kind
          ? n.setFillParameters((0, lm.KV)(n.fillParameters, w(e.fillAngleDeg)))
          : "satin" === e.kind && lM
            ? (lP.set(n, n.fillParameters.selectedFill), n.setFillParameters({ ...n.fillParameters, selectedFill: lM }))
            : "run" === e.kind
              ? (0, lC.E)(n, "run")
              : (0, lC.E)(n, "border"),
          n.setIsLoadingStitchPoints(!0),
          v.push({ shape: n, kind: e.kind }));
        let r = f.colours[e.label];
        y.push({
          shapeId: n.id,
          color: lT(f.palette[e.label]),
          colourType: r.satin ? "satin" : "fill",
          colourWidthMm: +r.widthMm.toFixed(2),
          kind: e.kind,
          reason: e.reason,
          widthMm: +e.widthMm.toFixed(2),
          lengthMm: +e.lengthMm.toFixed(1),
          areaMm2: +e.areaMm2.toFixed(1),
          knots: e.outer.length + e.holes.reduce((e, t) => e + t.length, 0),
        });
      }
    }),
    {
      items: v,
      blobs: y,
      grid: { w: l, h: a, mmPerPx: i },
      palette: f.palette,
      background: f.background,
      timings: { request: Math.round(g), ...f.timings, shapes: Math.round(performance.now() - n - g) },
    }
  );
}
```

## 3. Stitch type ki saari limits

`run...` running ke liye, `satin...` satin ke liye, `border...` patli line ke liye.

File `6355`, line 10-37

```js
let o = {
  runMaxMeanWidthMm: 0.9,
  runMaxWidthMm: 1.5,
  runMinElongation: 4,
  satinMaxMeanWidthMm: 8,
  satinMaxWidthMm: 12,
  satinMinElongation: 2.5,
  satinMaxWidthVariation: 0.6,
  satinMinMainPathCoverage: 0.85,
  satinMaxSpurWidths: 4,
  satinMaxSpurMm: 3,
  satinMinMainPathCoverageWithSpurs: 0.7,
  satinMaxTotalTurnDeg: 540,
  satinMinBendRadiusWidths: 1.5,
  minAreaMm2: 0.5,
  smallConvexMaxWidthMm: 7,
  smallConvexMaxLengthMm: 14,
  smallConvexMinConvexity: 0.85,
  borderMaxWidthMm: 7,
  borderMinWidthMm: 0.3,
  borderMinAxisLengthMm: 6,
  borderMinAxisLengthWidths: 8,
  borderMinAxisFraction: 0.35,
  borderMaxWidthSpread: 1.5,
  borderMaxWidthTaper: 0.25,
  borderMaxWidthToExtent: 0.2,
  borderMaxWidthToExtentWithHoles: 0.35,
};
```

## 4. Running / satin / tatami chunna (sabse zaroori)

`e` mein shape ke naap hain. Har `return` ek faisla hai: `stitchClass` stitch type hai, `rule` wajah hai.

File `6355`, line 52-233

```js
function h(e) {
  let t = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {},
    n = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {},
    i = { ...o, ...t },
    r = [],
    l = (e) => Number(e.toFixed(2)),
    a = Math.max(i.borderMinAxisLengthMm, i.borderMinAxisLengthWidths * e.thinMedianWidthMm),
    s = e.holeCount > 0 ? i.borderMaxWidthToExtentWithHoles : i.borderMaxWidthToExtent,
    h = [
      [
        e.thinAxisLengthMm >= a,
        "thin skeleton "
          .concat(l(e.thinAxisLengthMm), "mm vs ")
          .concat(l(a), "mm (")
          .concat(i.borderMinAxisLengthWidths, " \xd7 ")
          .concat(l(e.thinMedianWidthMm), "mm stroke, at least ")
          .concat(i.borderMinAxisLengthMm, "mm)"),
      ],
      [
        e.thinAxisFraction >= i.borderMinAxisFraction,
        "thin share ".concat(l(e.thinAxisFraction), " vs ").concat(i.borderMinAxisFraction),
      ],
      [
        e.thinMedianWidthMm >= i.borderMinWidthMm,
        "stroke width ".concat(l(e.thinMedianWidthMm), "mm vs ").concat(i.borderMinWidthMm, "mm"),
      ],
      [
        e.thinWidthSpread <= i.borderMaxWidthSpread || e.thinWidthTaper <= i.borderMaxWidthTaper,
        "stroke width spread "
          .concat(l(e.thinWidthSpread), " vs ")
          .concat(i.borderMaxWidthSpread, ", or taper ")
          .concat(l(e.thinWidthTaper), " vs ")
          .concat(i.borderMaxWidthTaper),
      ],
      [
        e.thinMedianWidthMm <= s * e.hullWidthMm,
        "stroke width "
          .concat(l(e.thinMedianWidthMm), "mm vs ")
          .concat(l(s * e.hullWidthMm), "mm (")
          .concat(s, " of the ")
          .concat(l(e.hullWidthMm), "mm extent")
          .concat(e.holeCount > 0 ? ", with holes" : "", ")"),
      ],
    ],
    u =
      !1 !== n.decomposeBorders &&
      h.every((e) => {
        let [t] = e;
        return t;
      }),
    c = () => (
      r.push(
        ...h.map((e) => {
          let [, t] = e;
          return "line work: ".concat(t);
        }),
      ),
      { stitchClass: "satin", rule: "satin-border", reasons: r }
    );
  if (e.areaMm2 < i.minAreaMm2)
    return (
      r.push("area ".concat(l(e.areaMm2), "mm\xb2 below ").concat(i.minAreaMm2, "mm\xb2")),
      { stitchClass: "tatami", rule: "degenerate", reasons: r }
    );
  let d = e.axisLengthMm > 0 && e.meanWidthMm > 0,
    f = e.mainPathCoverage >= i.satinMinMainPathCoverage,
    g = e.closedLoop && 1 === e.holeCount;
  if (
    d &&
    e.meanWidthMm <= i.runMaxMeanWidthMm &&
    e.maxWidthMm <= i.runMaxWidthMm &&
    e.elongation >= i.runMinElongation &&
    (0 === e.holeCount || g) &&
    f
  )
    return (r.push(
      "mean width ".concat(l(e.meanWidthMm), "mm ≤ ").concat(i.runMaxMeanWidthMm, "mm"),
      "elongation ".concat(l(e.elongation), " ≥ ").concat(i.runMinElongation),
    ),
    g)
      ? (r.push("skeleton is one closed loop around the hole"), { stitchClass: "run", rule: "run-loop", reasons: r })
      : { stitchClass: "run", rule: "run", reasons: r };
  if (
    0 === e.holeCount &&
    e.hullWidthMm <= i.smallConvexMaxWidthMm &&
    e.hullLengthMm <= i.smallConvexMaxLengthMm &&
    e.convexity >= i.smallConvexMinConvexity
  )
    return (
      r.push(
        "small convex region: "
          .concat(l(e.hullWidthMm), "mm \xd7 ")
          .concat(l(e.hullLengthMm), "mm within ")
          .concat(i.smallConvexMaxWidthMm, "mm \xd7 ")
          .concat(i.smallConvexMaxLengthMm, "mm"),
        "convexity ".concat(l(e.convexity), " ≥ ").concat(i.smallConvexMinConvexity),
      ),
      { stitchClass: "satin", rule: "small-convex", reasons: r }
    );
  if (!d) return u ? c() : (r.push("no usable medial axis"), { stitchClass: "tatami", rule: "degenerate", reasons: r });
  let p = Math.min(i.satinMaxSpurMm, i.satinMaxSpurWidths * e.meanWidthMm),
    m = e.junctionCount > 0 && 0 === e.cycleCount && e.maxSpurLengthMm <= p,
    x = [
      [
        e.meanWidthMm <= i.satinMaxMeanWidthMm,
        "mean width ".concat(l(e.meanWidthMm), "mm vs ").concat(i.satinMaxMeanWidthMm, "mm"),
      ],
      [e.maxWidthMm <= i.satinMaxWidthMm, "max width ".concat(l(e.maxWidthMm), "mm vs ").concat(i.satinMaxWidthMm, "mm")],
      [e.elongation >= i.satinMinElongation, "elongation ".concat(l(e.elongation), " vs ").concat(i.satinMinElongation)],
      [
        e.widthVariation <= i.satinMaxWidthVariation,
        "width variation ".concat(l(e.widthVariation), " vs ").concat(i.satinMaxWidthVariation),
      ],
      [0 === e.holeCount, "".concat(e.holeCount, " hole(s)")],
      [
        (0 === e.junctionCount && 0 === e.cycleCount) || m,
        m
          ? ""
              .concat(e.junctionCount, " skeleton junction(s) with spurs reaching ")
              .concat(l(e.maxSpurLengthMm), "mm, within ")
              .concat(l(p), "mm")
          : ""
              .concat(e.junctionCount, " skeleton junction(s), ")
              .concat(e.cycleCount, " cycle(s)")
              .concat(
                e.junctionCount > 0 ? "; spurs reach ".concat(l(e.maxSpurLengthMm), "mm vs ").concat(l(p), "mm") : "",
              ),
      ],
      [
        f || (m && e.mainPathCoverage >= i.satinMinMainPathCoverageWithSpurs),
        "main path covers "
          .concat(l(e.mainPathCoverage), " of skeleton vs ")
          .concat(m ? i.satinMinMainPathCoverageWithSpurs : i.satinMinMainPathCoverage),
      ],
      [
        e.totalTurnDeg <= i.satinMaxTotalTurnDeg,
        "total turn ".concat(l(e.totalTurnDeg), "\xb0 vs ").concat(i.satinMaxTotalTurnDeg, "\xb0"),
      ],
      [
        e.meanBendRadiusMm >= i.satinMinBendRadiusWidths * e.meanWidthMm,
        "mean bend radius "
          .concat(Number.isFinite(e.meanBendRadiusMm) ? "".concat(l(e.meanBendRadiusMm), "mm") : "∞", " vs ")
          .concat(l(i.satinMinBendRadiusWidths * e.meanWidthMm), "mm (")
          .concat(i.satinMinBendRadiusWidths, " \xd7 width)"),
      ],
    ],
    y = x
      .filter((e) => {
        let [t] = e;
        return !t;
      })
      .map((e) => {
        let [, t] = e;
        return t;
      });
  return 0 === y.length
    ? n.pieceOfFill
      ? (r.push("one column, but a piece of a larger fill of the same colour; filled with it"),
        { stitchClass: "tatami", rule: "tatami", reasons: r })
      : (r.push(
          ...x.map((e) => {
            let [, t] = e;
            return t;
          }),
        ),
        { stitchClass: "satin", rule: "satin-column", reasons: r })
    : u
      ? (r.push(...y.map((e) => "not one column: ".concat(e))), c())
      : (r.push(...y.map((e) => "not satin: ".concat(e))),
        r.push(
          ...h
            .filter((e) => {
              let [t] = e;
              return !t;
            })
            .map((e) => {
              let [, t] = e;
              return "not line work: ".concat(t);
            }),
        ),
        { stitchClass: "tatami", rule: "tatami", reasons: r });
}
```

## 5. Shape ke naap nikalna

Area, mean width, elongation, coverage, convexity waghera yahin bante hain.

File `6355`, line 234-436

```js
function u(e) {
  let t = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : [],
    n = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {},
    {
      features: u,
      graph: c,
      mainPath: d,
    } = (function (e) {
      var t, n, h, u;
      let c = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : [],
        d = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {},
        f = null != (n = d.scale) ? n : i.gy,
        g = a(e),
        p = c.map(a).filter((e) => e.length >= 3),
        m = (0, r.Dm)(g, p, { simplifyTolerance: 0.2 * f, maxVertices: 600 }),
        x = 1 === p.length ? (0, r.zh)(m) : void 0,
        y = null != x ? x : (0, r.K7)(m),
        M = (0, r.PA)(m, y),
        v = (function (e, t) {
          let n = [],
            i = [],
            r = 0,
            l = 0;
          for (let s of e.edges)
            for (let e = 1; e < s.path.length; e++) {
              var o, a;
              let h = s.path[e - 1],
                u = s.path[e],
                c = Math.hypot(u.x - h.x, u.y - h.y);
              if (!(c > 0)) continue;
              let d = null != (o = s.radii[e - 1]) ? o : 0,
                f = null != (a = s.radii[e]) ? a : 0,
                g = d + f;
              ((r += c),
                g <= t &&
                  ((l += c), n.push({ width: g, length: c }), i.push({ taper: (2 * Math.abs(f - d)) / c, length: c })));
            }
          let s = (e, t, n, i) => {
              let r = e.slice().sort((e, n) => t(e) - t(n)),
                l = r.reduce((e, t) => e + n(t), 0),
                o = 0;
              for (let e of r) if ((o += n(e)) >= l * i) return t(e);
              return r.length > 0 ? t(r[r.length - 1]) : 0;
            },
            h = (e) =>
              s(
                n,
                (e) => e.width,
                (e) => e.length,
                e,
              ),
            u = h(0.25),
            c = h(0.75);
          return {
            thinLength: l,
            totalLength: r,
            medianWidth: h(0.5),
            spread: u > 0 ? c / u : c > 0 ? 1 / 0 : 1,
            taper: s(
              i,
              (e) => e.taper,
              (e) => e.length,
              0.5,
            ),
          };
        })(m, (null != (h = null == (t = d.thresholds) ? void 0 : t.borderMaxWidthMm) ? h : o.borderMaxWidthMm) * f);
      return {
        features: (function (e, t, n, i, r, o, a, h) {
          let u = (function (e) {
              let t = 1 / 0,
                n = 1 / 0,
                i = -1 / 0,
                r = -1 / 0;
              for (let l of e) (l.x < t && (t = l.x), l.y < n && (n = l.y), l.x > i && (i = l.x), l.y > r && (r = l.y));
              return { minX: t, minY: n, maxX: i, maxY: r, width: i - t, height: r - n };
            })(e),
            c = Math.abs((0, l.Ab)(e)) - t.reduce((e, t) => e + Math.abs((0, l.Ab)(t)), 0),
            d = s(e) + t.reduce((e, t) => e + s(t), 0),
            f = (2 * n.meanRadius) / o,
            g = (function (e) {
              let t = e
                .slice()
                .sort((e, t) => e.x - t.x || e.y - t.y)
                .filter((e, t, n) => 0 === t || e.x !== n[t - 1].x || e.y !== n[t - 1].y);
              if (t.length < 3) return t;
              let n = (e, t, n) => (t.x - e.x) * (n.y - e.y) - (t.y - e.y) * (n.x - e.x),
                i = [];
              for (let e of t) {
                for (; i.length >= 2 && 0 >= n(i[i.length - 2], i[i.length - 1], e);) i.pop();
                i.push(e);
              }
              let r = [];
              for (let e = t.length - 1; e >= 0; e--) {
                let i = t[e];
                for (; r.length >= 2 && 0 >= n(r[r.length - 2], r[r.length - 1], i);) r.pop();
                r.push(i);
              }
              return [...i.slice(0, -1), ...r.slice(0, -1)];
            })(e),
            p = Math.abs((0, l.Ab)(g)),
            m = (function (e) {
              if (e.length < 2) return { width: 0, length: 0, minorAxisAngleDeg: 0 };
              if (2 === e.length) {
                let [t, n] = e;
                return {
                  width: 0,
                  length: Math.hypot(n.x - t.x, n.y - t.y),
                  minorAxisAngleDeg: (180 * Math.atan2(-(n.x - t.x), n.y - t.y)) / Math.PI,
                };
              }
              let t = 1 / 0,
                n = 0,
                i = 0;
              for (let r = 0; r < e.length; r++) {
                let l = e[r],
                  o = e[(r + 1) % e.length],
                  a = Math.hypot(o.x - l.x, o.y - l.y);
                if (!(a > 0)) continue;
                let s = (o.x - l.x) / a,
                  h = (o.y - l.y) / a,
                  u = -h,
                  c = 0,
                  d = 1 / 0,
                  f = -1 / 0;
                for (let t of e) {
                  c = Math.max(c, Math.abs((t.x - l.x) * u + (t.y - l.y) * s));
                  let e = (t.x - l.x) * s + (t.y - l.y) * h;
                  ((d = Math.min(d, e)), (f = Math.max(f, e)));
                }
                c < t && ((t = c), (n = f - d), (i = (180 * Math.atan2(s, u)) / Math.PI));
              }
              return { width: Number.isFinite(t) ? t : 0, length: n, minorAxisAngleDeg: i };
            })(g);
          return {
            widthMm: u.width / o,
            heightMm: u.height / o,
            areaMm2: c / (o * o),
            perimeterMm: d / o,
            bboxAspect: Math.max(u.width, u.height) / Math.max(Math.min(u.width, u.height), Number.EPSILON),
            vertexCount: e.length + t.reduce((e, t) => e + t.length, 0),
            holeCount: t.length,
            axisLengthMm: i / o,
            meanWidthMm: f,
            minWidthMm: (2 * n.minRadius) / o,
            maxWidthMm: (2 * n.maxRadius) / o,
            widthVariation: n.radiusVariation,
            elongation: i / o / Math.max(f, Number.EPSILON),
            junctionCount: n.junctionCount,
            leafCount: n.leafCount,
            cycleCount: n.cycleCount,
            closedLoop: r,
            mainPathCoverage: n.mainPathCoverage,
            maxSpurLengthMm: h / o,
            maxTurnDeg: (180 * n.maxTurn) / Math.PI,
            totalTurnDeg: (180 * n.totalTurn) / Math.PI,
            meanBendRadiusMm: n.totalTurn > 0 ? i / o / n.totalTurn : 1 / 0,
            convexity: p > 0 ? Math.min(1, c / p) : 0,
            hullLengthMm: m.length / o,
            hullWidthMm: m.width / o,
            minorAxisAngleDeg: m.minorAxisAngleDeg,
            thinAxisLengthMm: a.thinLength / o,
            thinAxisFraction: a.totalLength > 0 ? a.thinLength / a.totalLength : 0,
            thinMedianWidthMm: a.medianWidth / o,
            thinWidthSpread: a.spread,
            thinWidthTaper: a.taper,
          };
        })(
          g,
          p,
          M,
          null != (u = null == y ? void 0 : y.length) ? u : 0,
          void 0 !== x,
          f,
          v,
          (function (e, t) {
            if (!t || 0 === e.edges.length) return 0;
            let n = e.nodes.map((e) => t.points.some((t) => 0.001 >= Math.abs(t.x - e.x) && 0.001 >= Math.abs(t.y - e.y))),
              i = e.edges.filter((e) => !(n[e.a] && n[e.b]));
            if (0 === i.length) return 0;
            let r = e.nodes.map(() => []);
            for (let e of i) (r[e.a].push({ to: e.b, length: e.length }), r[e.b].push({ to: e.a, length: e.length }));
            let l = e.nodes.map((e, t) => (n[t] ? 0 : 1 / 0)),
              o = e.nodes.map(() => !1);
            for (;;) {
              let e = -1;
              for (let t = 0; t < l.length; t++) !o[t] && Number.isFinite(l[t]) && (e < 0 || l[t] < l[e]) && (e = t);
              if (e < 0) break;
              for (let { to: t, length: n } of ((o[e] = !0), r[e])) l[e] + n < l[t] && (l[t] = l[e] + n);
            }
            return l.reduce((e, t) => (Number.isFinite(t) && t > e ? t : e), 0);
          })(m, y),
        ),
        graph: m,
        mainPath: y,
      };
    })(e, t, n),
    {
      stitchClass: f,
      rule: g,
      reasons: p,
    } = h(u, n.thresholds, { decomposeBorders: n.decomposeBorders, pieceOfFill: n.pieceOfFill });
  return { stitchClass: f, rule: g, reasons: p, features: u, graph: c, mainPath: d };
}
```

## 6. Beech ki line: Voronoi se graph

`s` simplify tolerance hai. Voronoi ki sirf andar wali lines rakhi jaati hain, phir shaakhein kaati jaati hain (`riseRate` 0.5).

File `8255`, line 16764-16894

```js
function eF(t) {
  var e, n;
  let r,
    l = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : [],
    o = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {},
    s = null != (e = o.simplifyTolerance) ? e : 0.1,
    a = eL(t, l, s);
  if (void 0 !== o.maxVertices && s > 0) {
    let e = (t) => t.reduce((t, e) => t + e.length, 0);
    for (let n = 0; n < 4 && e(a.rings) > o.maxVertices; n++) ((s *= 2), (a = eL(t, l, s)));
  }
  let { polygon: h, rings: u } = a,
    c = h.getBoundary(),
    { voronoi: p, tessellate: g } = (0, i.N)();
  try {
    r = p(u, { assumeNoIntersections: !0, skipIntersectionCheck: !0 });
  } catch (t) {
    throw new ek("voronoi-failed", t instanceof Error ? t.message : String(t));
  }
  let m = 1 / 0,
    y = 1 / 0,
    x = -1 / 0,
    M = -1 / 0;
  for (let [t, e] of u[0]) ((m = Math.min(m, t)), (x = Math.max(x, t)), (y = Math.min(y, e)), (M = Math.max(M, e)));
  let v = Math.max(1e-7 * Math.hypot(x - m, M - y), 1e-9),
    w = new Map(),
    b = (t, e) => "".concat(t, ",").concat(e),
    P = Array(r.vertices.length),
    S = [];
  r.vertices.forEach((t, e) => {
    let n,
      i = Math.floor(t.x / v),
      r = Math.floor(t.y / v);
    for (let e = -1; e <= 1 && void 0 === n; e++)
      for (let o = -1; o <= 1 && void 0 === n; o++) {
        var l;
        for (let s of null != (l = w.get(b(i + e, r + o))) ? l : [])
          if (eR(S[s], t) <= v) {
            n = s;
            break;
          }
      }
    if (void 0 === n) {
      n = S.length;
      let e = b(i, r),
        l = w.get(e);
      l ? l.push(n) : w.set(e, [n]);
      let o = f.Pl.createPoint(new d.xp(t.x, t.y));
      S.push({ id: n, x: t.x, y: t.y, radius: t.isInput ? 0 : eI.A.distance(c, o), isInput: t.isInput });
    } else t.isInput && !S[n].isInput && ((S[n].isInput = !0), (S[n].radius = 0));
    P[e] = n;
  });
  let C = [],
    A = new Set();
  for (let t of r.edges) {
    if (
      "interior" !== t.location ||
      t.from < 0 ||
      t.to < 0 ||
      (function (t) {
        let [e, n] = t.sites;
        for (let [t, i] of [
          [e, n],
          [n, e],
        ]) {
          if ("point" !== t.type || "segment" !== i.type || !t.source || !i.segment) continue;
          let e = t.source;
          if (i.segment.some((t) => t && t.input === e.input && t.vertex === e.vertex)) return !0;
        }
        return !1;
      })(t)
    )
      continue;
    let e = P[t.from],
      n = P[t.to];
    if (e === n) continue;
    let i = e < n ? "".concat(e, ",").concat(n) : "".concat(n, ",").concat(e);
    if (A.has(i)) continue;
    A.add(i);
    let r = g(t.geometry).map((t) => ({ x: t.x, y: t.y })),
      l = eR(r[0], S[e]) <= eR(r[r.length - 1], S[e]) ? r : r.reverse(),
      o = eE(l);
    o > 0 &&
      C.push({
        a: e,
        b: n,
        path: l,
        radii: (function (t, e, n, i) {
          let r = [e],
            l = 0;
          for (let o = 1; o < t.length; o++) {
            l += eR(t[o - 1], t[o]);
            let s = i > 0 ? l / i : 1;
            r.push(e + (n - e) * s);
          }
          return r;
        })(l, S[e].radius, S[n].radius, o),
        length: o,
      });
  }
  let I = eD({ nodes: S, edges: C });
  return !1 === o.prune
    ? I
    : (function (t) {
        var e, n, i;
        let r = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {},
          l = null != (e = r.riseRate) ? e : 0.5,
          o = null != (n = r.minLength) ? n : 0,
          s = null != (i = r.maxPasses) ? i : 64,
          a = t;
        for (let e = 0; e < s; e++) {
          let e = eG(a),
            n = new Set();
          if (
            (a.edges.forEach((t, i) => {
              let r = 1 === e[t.a];
              if (r === (1 === e[t.b])) return;
              let s = a.nodes[r ? t.a : t.b],
                h = a.nodes[r ? t.b : t.a];
              (t.length < o || h.radius - s.radius >= l * t.length) && n.add(i);
            }),
            0 === n.size)
          )
            break;
          let i = a.edges.filter((t, e) => !n.has(e));
          if (0 === i.length) return eX(t);
          a = eD({ nodes: a.nodes, edges: i });
        }
        return eX(a);
      })(I, null != (n = o.prune) ? n : {});
}
```

## 7. Beech ki line: sabse lamba raasta

Ek sire se doosre sire tak ki main line.

File `8255`, line 16954-17011

```js
function ej(t) {
  if (0 === t.edges.length) return;
  let e = eB(t),
    n = eG(t),
    i = (i) => {
      let r = (function (t, e, n) {
          let i = Array(t.nodes.length).fill(1 / 0),
            r = Array(t.nodes.length).fill(-1);
          i[n] = 0;
          let l = new k.A();
          for (l.enqueue({ priority: 0, node: n }); !l.isEmpty();) {
            let { priority: n, node: o } = l.dequeue();
            if (!(n > i[o]))
              for (let s of e[o]) {
                let e = t.edges[s],
                  a = e.a === o ? e.b : e.a,
                  h = n + e.length;
                h < i[a] && ((i[a] = h), (r[a] = s), l.enqueue({ priority: h, node: a }));
              }
          }
          return { distance: i, previousEdge: r };
        })(t, e, i),
        l = i;
      for (let t = 0; t < r.distance.length; t++)
        Number.isFinite(r.distance[t]) &&
          (r.distance[t] > r.distance[l] || (r.distance[t] === r.distance[l] && 1 === n[t] && 1 !== n[l])) &&
          (l = t);
      return { node: l, result: r };
    },
    r = 0;
  for (let e = 1; e < t.edges.length; e++) t.edges[e].length > t.edges[r].length && (r = e);
  let l = i(t.edges[r].a),
    o = i(l.node),
    s = o.node,
    a = [],
    h = s;
  for (; h !== l.node;) {
    let e = o.result.previousEdge[h];
    if (e < 0) break;
    a.push(e);
    let n = t.edges[e];
    h = n.a === h ? n.b : n.a;
  }
  a.reverse();
  let u = [];
  for (let e of ((h = l.node), a)) {
    let n = t.edges[e],
      i = eq(t, n, h);
    for (let t = +(0 !== u.length); t < i.points.length; t++) {
      let e = u[u.length - 1],
        n = i.points[t],
        r = e ? e.s + (t > 0 ? eR(i.points[t - 1], n) : 0) : 0;
      u.push({ x: n.x, y: n.y, radius: n.radius, s: r });
    }
    h = n.a === h ? n.b : n.a;
  }
  if (!(u.length < 2)) return { points: u, length: u[u.length - 1].s };
}
```

## 8. Satin ki jaanch

Kam stitches, lamba stitch, bahar jaana, coverage: kuch bhi galat ho to `ok: !1` (yaani fail).

File `8255`, line 432-491

```js
function K(t, e, n) {
  let r;
  if (t.length < n.minStitches) return { ok: !1, reason: "only ".concat(t.length, " stitches generated") };
  if (null != n.maxStitches && t.length > n.maxStitches)
    return { ok: !1, reason: "".concat(t.length, " stitches exceeds limit ").concat(n.maxStitches) };
  let l = n.maxStitchLengthMm * n.scale,
    o = n.insideToleranceMm * n.scale,
    s = n.ignoreOutsideNear,
    a = s ? s.radiusMm * n.scale : 0,
    h = (t) => !!s && s.points.some((e) => Math.hypot(t.x - e.x, t.y - e.y) <= a),
    u = 0,
    c = 0,
    f = 0,
    d = 0,
    p = 0,
    m = 0,
    y = [];
  for (let n of t) {
    if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) return { ok: !1, reason: "non-finite stitch coordinate" };
    if (
      (n.type === i.hi.NORMAL || n.type === i.hi.UNDERLAY) &&
      (c++, y.push(n), !(0, g.s3)(n, e, o) && !h(n) && u++, r && n.type === i.hi.NORMAL && r.type === i.hi.NORMAL)
    ) {
      let t = Math.hypot(n.x - r.x, n.y - r.y);
      (t > l && (p++, (m = Math.max(m, t))), f++, (d += t));
    }
    r = n;
  }
  if (c < n.minStitches) return { ok: !1, reason: "only ".concat(c, " covering stitches generated") };
  if (p > (n.maxLongStitchFraction ? Math.max(1, Math.floor(f * n.maxLongStitchFraction)) : 0))
    return {
      ok: !1,
      reason: ""
        .concat(p, " stitch(es) up to ")
        .concat((m / n.scale).toFixed(2), "mm exceed ")
        .concat(n.maxStitchLengthMm.toFixed(2), "mm"),
    };
  if (u / c > 0.02)
    return { ok: !1, reason: "".concat(u, " of ").concat(c, " covering stitches fall outside the region") };
  if (null != n.maxMeanStitchLengthMm && f > 0) {
    let t = d / f / n.scale;
    if (t > n.maxMeanStitchLengthMm)
      return {
        ok: !1,
        reason: "mean stitch length "
          .concat(t.toFixed(2), "mm exceeds ")
          .concat(n.maxMeanStitchLengthMm.toFixed(2), "mm"),
      };
  }
  if (n.minCoverage > 0) {
    let t = V(e.shell),
      i = V(y),
      r = 2 * n.scale,
      l = t.width > r ? i.width / t.width : 1,
      o = t.height > r ? i.height / t.height : 1;
    if (l < n.minCoverage || o < n.minCoverage)
      return { ok: !1, reason: "stitches cover ".concat((100 * Math.min(l, o)).toFixed(0), "% of the region extent") };
  }
  return { ok: !0 };
}
```

## 9. Satin ki guide lines

Shuru mein doori aur angle ki limits, phir guide banana aur hatana.

File `6355`, line 7724-7961

```js
73621: (e, t, n) => {
  "use strict";
  n.d(t, { u: () => g, y: () => f });
  var i = n(57656),
    r = n(62346),
    l = n(76519),
    o = n(79118);
  let a = {
    minSpacingMm: 1,
    maxSpacingMm: 8,
    maxTurnPerRungDeg: 12,
    redundantAngleToleranceDeg: 4,
    maxTurnBetweenRungsDeg: 30,
    maxGuides: 48,
  };
  function s(e, t) {
    return Math.hypot(t.x - e.x, t.y - e.y);
  }
  function h(e, t) {
    let n = 0,
      i = e.length - 1;
    for (; n < i;) {
      let r = (n + i) >> 1;
      e[r].s < t ? (n = r + 1) : (i = r);
    }
    return n;
  }
  function u(e, t, n) {
    let i = e[t],
      r = e[e.length - 1].s,
      l = Math.min(Math.max(i.radius, n), r / 4),
      o = e[Math.min(t, h(e, i.s - l))],
      a = e[Math.max(t, h(e, i.s + l))],
      u = s(o, a);
    return u > 0 ? { x: (a.x - o.x) / u, y: (a.y - o.y) / u } : { x: 1, y: 0 };
  }
  function c(e, t) {
    let n = Math.abs(d(e - t)) % Math.PI;
    return Math.min(n, Math.PI - n);
  }
  function d(e) {
    let t = e;
    for (; t > Math.PI;) t -= 2 * Math.PI;
    for (; t < -Math.PI;) t += 2 * Math.PI;
    return t;
  }
  function f(e, t, n, i, r, l, o) {
    if (e.length < 2 || !(t > 0)) return [];
    let a = e.map((t, i) => {
        let r = u(e, i, n);
        return Math.atan2(r.y, r.x);
      }),
      s =
        void 0 !== o
          ? Math.min(Math.max(0, o), t / 4)
          : Math.min(0.75 * Math.max(e[0].radius, e[e.length - 1].radius, n), t / 4),
      c = t - s;
    if (c - s < n) return [t / 2];
    let f = [s],
      g = s,
      p = a[h(e, s)];
    for (let t = h(e, s) + 1; t < e.length; t++) {
      let o = e[t].s;
      if (o >= c - 0.5 * n) break;
      if (
        !(o - g < n) &&
        (!(Math.abs(d(a[t] - p)) < r) || !(o - g < i)) &&
        (f.push(o), (g = o), (p = a[t]), f.length >= l - 1)
      )
        break;
    }
    if ((f.push(c), f.length <= l)) return f;
    let m = [];
    for (let e = 0; e < l; e++) m.push(f[Math.round((e * (f.length - 1)) / (l - 1))]);
    return m;
  }
  function g(e, t) {
    var n, h, g, p, m, x, y, M, v, w, b, S;
    let C = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {},
      P = null != (n = C.scale) ? n : i.gy,
      I = (null != (h = C.minSpacingMm) ? h : a.minSpacingMm) * P,
      L = (null != (g = C.maxSpacingMm) ? g : a.maxSpacingMm) * P,
      R = ((null != (p = C.maxTurnPerRungDeg) ? p : a.maxTurnPerRungDeg) * Math.PI) / 180,
      E = ((null != (m = C.redundantAngleToleranceDeg) ? m : a.redundantAngleToleranceDeg) * Math.PI) / 180,
      A = ((null != (x = C.maxTurnBetweenRungsDeg) ? x : a.maxTurnBetweenRungsDeg) * Math.PI) / 180,
      T = Math.max(2, null != (y = C.maxGuides) ? y : a.maxGuides),
      N = null != (M = C.idPrefix) ? M : "auto-rung",
      F = {},
      k = (e) => {
        var t;
        F[e] = (null != (t = F[e]) ? t : 0) + 1;
      },
      O = [],
      D = Math.max(I / 4, t.length / 2e3, 0.001),
      W = (0, r.AD)(t, D),
      q = f(W, t.length, I, L, R, 4 * T),
      j = (e) => {
        let t = 1;
        for (; t < W.length - 1 && W[t].s < e;) t++;
        let n = W[t - 1],
          i = W[t],
          r = i.s - n.s,
          l = r > 0 ? Math.max(0, Math.min(1, (e - n.s) / r)) : 0,
          o = u(W, t - (l < 0.5), I);
        return {
          point: { x: n.x + (i.x - n.x) * l, y: n.y + (i.y - n.y) * l, radius: n.radius + (i.radius - n.radius) * l, s: e },
          normal: { x: -o.y, y: o.x },
        };
      },
      V = [];
    for (let t = 0; t < q.length; t++) {
      let n,
        i = q[t],
        { point: r, normal: o } = j(i),
        a = Math.max(r.radius, D),
        h = 2.5 * a + 0.5 * P,
        u = { start: { x: r.x - o.x * h, y: r.y - o.y * h }, end: { x: r.x + o.x * h, y: r.y + o.y * h } };
      try {
        n = (0, l.sC)(e, u);
      } catch (e) {
        k("no-crossing");
        continue;
      }
      let c = n.candidates.find((e) => {
        let { t, distance: n } = (function (e, t) {
          let n = t.end.x - t.start.x,
            i = t.end.y - t.start.y,
            r = n * n + i * i;
          if (!(r > 0)) return { t: 0, distance: s(e, t.start) };
          let l = ((e.x - t.start.x) * n + (e.y - t.start.y) * i) / r,
            o = Math.max(0, Math.min(1, l));
          return { t: l, distance: s(e, { x: t.start.x + n * o, y: t.start.y + i * o }) };
        })(r, e.segment);
        return t >= -1e-6 && t <= 1 + 1e-6 && n <= 0.1 * a + 1e-6;
      });
      if (!c) {
        k("no-crossing");
        continue;
      }
      let d = c.segment,
        f = s(d.start, d.end);
      if (f > 2 * a * 1.75 + 0.5 * I) {
        k("rung-too-long");
        continue;
      }
      if (f < 0.5 * a) {
        k("rung-too-short");
        continue;
      }
      let g = V[V.length - 1];
      if (g) {
        if ((0, l.$6)(d, g.segment, 1e-9)) {
          k("crosses-previous");
          continue;
        }
        let e = (e, t) => (e.x - t.center.x) * t.normal.x + (e.y - t.center.y) * t.normal.y,
          t = (t, n) => (e(t.segment.start, t) * n > 0 ? t.segment.start : t.segment.end),
          n = Math.max(0.25 * I, 0.05 * P),
          a = { guide: { id: "", start: d.start, end: d.end }, segment: d, center: r, normal: o, station: i },
          h = s(t(a, 1), t(g, 1)),
          u = s(t(a, -1), t(g, -1));
        if (h < n || u < n) {
          k("rails-converge");
          continue;
        }
      }
      let p = Math.min(0.05 * P, 0.01 * f),
        m = (d.end.x - d.start.x) / f,
        x = (d.end.y - d.start.y) / f,
        y = {
          id: "".concat(N, "-").concat(V.length),
          start: { x: d.start.x - m * p, y: d.start.y - x * p },
          end: { x: d.end.x + m * p, y: d.end.y + x * p },
        };
      V.push({ guide: y, segment: d, center: r, normal: o, station: i });
    }
    let B = (e) => Math.atan2(e.segment.end.y - e.segment.start.y, e.segment.end.x - e.segment.start.x),
      G = V.slice();
    for (; G.length > 2;) {
      let e = -1,
        t = 1 / 0;
      for (let n = 1; n < G.length - 1; n++) {
        let i = G[n - 1],
          r = G[n + 1],
          o = B(i),
          a = B(r);
        if (c(o, a) > A || (0, l.$6)(i.segment, r.segment, 1e-9)) continue;
        let s = d(a - o);
        s > Math.PI / 2 ? (s -= Math.PI) : s <= -Math.PI / 2 && (s += Math.PI);
        let h = r.station - i.station,
          u = c(o + s * (h > 0 ? (G[n].station - i.station) / h : 0.5), B(G[n]));
        u < t && ((t = u), (e = n));
      }
      if (e < 0 || t > E) break;
      G.splice(e, 1);
    }
    if (G.length > T) {
      let e = [];
      for (let t = 0; t < T; t++) e.push(G[Math.round((t * (G.length - 1)) / (T - 1))]);
      G.splice(0, G.length, ...e);
    }
    let X = G.map((e) => e.guide);
    for (let t = 0; t < X.length + 1 && X.length > 0; t++)
      try {
        let t = (0, o.X)(e, X);
        if (t.length !== X.length) {
          let e = new Set(t.map((e) => String(e.id))),
            n = X.find((t) => !e.has(t.id));
          throw new l.c0(
            "Guide ".concat(null != (v = null == n ? void 0 : n.id) ? v : "?", " does not cross the region"),
            null != (w = null == n ? void 0 : n.id) ? w : "",
            void 0,
            "unattached-guide-endpoint",
          );
        }
        (0, l.o)({ polygon: e, guides: t, options: { refinement: "sweep" } });
        break;
      } catch (r) {
        let e = r instanceof l.c0 || (r instanceof Error && "InvalidGuideError" === r.name) ? r : void 0,
          t = r instanceof Error ? r.message : String(r);
        O.push(e ? "".concat(e.code, ": ").concat(e.message) : t);
        let n = e ? String(null != (S = null != (b = e.otherGuideId) ? b : e.guideId) ? S : "") : "",
          i = X.length;
        (n && (X = X.filter((e) => e.id !== n)), X.length === i && (X = X.slice(0, -1)), k("validation"));
      }
    let _ = new Set(X.map((e) => e.id)),
      U = G.filter((e) => _.has(e.guide.id)),
      Y = 0,
      J = 0;
    for (let e of U) {
      let t = Math.atan2(e.segment.end.y - e.segment.start.y, e.segment.end.x - e.segment.start.x),
        n = s(e.segment.start, e.segment.end);
      ((Y += Math.sin(2 * t) * n), (J += Math.cos(2 * t) * n));
    }
    let z = U.length > 0 ? ((Math.atan2(Y, J) / 2) * 180) / Math.PI : NaN;
    return { guides: U.map((e) => e.guide), requested: q.length, dropped: F, dominantRungAngleDeg: z, validationErrors: O };
  }
},
```

## 10. Satin: tight mod par chhote stitches

Doori 50% se kam ho to us side ka stitch chhota hota hai.

File `6355`, line 12355-12418

```js
applyStitchShortening(e, t) {
  var n, i, r, l, o;
  if (e.length < 2 || void 0 === this.shortening) return e;
  let a = Math.max(0, Math.min(100, null != (n = this.shortening.triggerSpacingPercent) ? n : 50)),
    s = Math.max(0, Math.min(5, Math.floor(null != (i = this.shortening.maxConsecutive) ? i : 5)));
  if (a <= 0 || s <= 0) return e;
  let h = this.densityMm * t * (a / 100),
    u = null != (r = this.shortening.fullStitchSpacingRatio) ? r : 1,
    d = (Number.isFinite(u) ? Math.max(0, u) : 1) * this.densityMm * t,
    f = Array(e.length).fill(void 0),
    g = Array(e.length).fill(0),
    p = +!this.isClosed,
    m = this.isClosed ? e.length : e.length - 1;
  for (let t = p; t < e.length; t++) {
    let n = (t - 1 + e.length) % e.length,
      i = e[t].left.distance(e[n].left),
      r = e[t].right.distance(e[n].right),
      l = Math.min(i, r);
    ((g[t] = l), t < m && l < h && Math.abs(i - r) > 1e-7 && (f[t] = i < r ? "left" : "right"));
  }
  let x = e.map((e) => {
      let { left: t, right: n } = e;
      return { left: new c.xp(t.x, t.y), right: new c.xp(n.x, n.y) };
    }),
    y = this.createShorteningRandom(null != (l = this.shortening.randomSeed) ? l : 0),
    M = null == (o = this.shortening.randomize) || o,
    v = (t) => {
      let n = this.getShorteningPercentages(t.length);
      M && this.shuffleShorteningPercentages(n, y);
      for (let i = 0; i < t.length; i++) {
        let r = t[i],
          l = f[r];
        if (void 0 === l) continue;
        let o = n[i] / 100,
          a = e[r];
        "left" === l
          ? (x[r].left = new c.xp(a.right.x + (a.left.x - a.right.x) * o, a.right.y + (a.left.y - a.right.y) * o))
          : (x[r].right = new c.xp(a.left.x + (a.right.x - a.left.x) * o, a.left.y + (a.right.y - a.left.y) * o));
      }
    },
    w = (e) => {
      let t = 0;
      for (; t < e.length;) {
        for (; t < e.length && void 0 === f[e[t]];) t++;
        let n = t;
        for (; t < e.length && void 0 !== f[e[t]];) t++;
        let i = [],
          r = 0;
        for (let l = n; l < t; l++) {
          let t = e[l];
          r += g[t];
          let n = e[l + 1],
            o = void 0 === n ? 0 : g[n];
          i.length >= s || r + o > d ? (i.length > 0 && v(i), (i.length = 0), (r = 0)) : i.push(t);
        }
        i.length > 0 && v(i);
      }
    };
  if (!this.isClosed) return (w(e.map((e, t) => t)), x);
  let b = f.findIndex((e) => void 0 === e),
    S = b >= 0 ? b : 0,
    C = f[S];
  return ((f[S] = void 0), w(Array.from({ length: e.length + 1 }, (t, n) => (S + n) % e.length)), (f[S] = C), x);
}
```

## 11. Satin: chhote stitch ka %

Lagataar kitne chhote stitch hain, uske hisaab se %.

File `6355`, line 12419-12428

```js
getShorteningPercentages(e) {
  var t, n;
  let i = null == (n = this.shortening) || null == (t = n.lengthPercentByRunLength) ? void 0 : t[e - 1],
    r = S[e - 1];
  return Array.from({ length: e }, (e, t) => {
    var n;
    let l = null != (n = null == i ? void 0 : i[t]) ? n : r[t];
    return Math.max(1, Math.min(100, Number.isFinite(l) ? l : 100));
  });
}
```

## 12. Satin: lamba stitch todna

7 mm se lamba ho to `splitSegment` todta hai.

File `6355`, line 12463-12477

```js
splitSegment(e, t, n, i, r) {
  let { a: l, b: a } = e,
    s = l.distance(a);
  if (s <= n) return [a];
  let h = t.staggerCycles,
    u = Math.ceil(s / n),
    d = void 0 !== h && h > 1 ? this.getStaggerRowShift(i, h, t, s, u, n, r) : 0,
    f = [];
  for (let e = 1; e < u; e++) {
    let t = Math.max(0, Math.min(1, e / u + d)),
      n = o.Mi.fromObject(l).lerp(o.Mi.fromObject(a), t);
    f.push(new c.xp(n.x, n.y));
  }
  return (f.push(a), f);
}
```

## 13. Satin: todne ki jagah khiskana

4 rows ka cycle, taaki line na dikhe.

File `6355`, line 12478-12482

```js
getStaggerRowShift(e, t, n, i, r, l, o) {
  var a;
  let s = Math.min(((null != (a = n.staggerAmountMm) ? a : 2) * o) / i, 1 / r);
  return s * Math.min(1, i / (r * l)) * (((e % t) + 1) / t);
}
```

## 14. Tatami: 4 rows ka pattern

Offset L/4, L/2, 3L/4, L.

File `9573`, line 1382-1393

```js
{
  id: "tatami",
  name: "Tatami",
  image: "/fill-patterns/tatami.webp",
  paid: !1,
  stitchPattern: (t) => [
    { rowOffsetMm: t / 4, rowPatternMm: [t] },
    { rowOffsetMm: t / 2, rowPatternMm: [t] },
    { rowOffsetMm: 0.75 * t, rowPatternMm: [t] },
    { rowOffsetMm: t, rowPatternMm: [t] },
  ],
},
```

## 15. Tatami: rows mein needle points

Har row mein pattern ke hisaab se points.

File `6355`, line 5904-5949

```js
patternedFillRows(e, t, n) {
  let i = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : t,
    r = this.fillPattern.length,
    l = [];
  for (let o = 0; o + 1 < t.length; o += 2) {
    let a = t[o],
      s = t[o + 1],
      h = [a],
      u = 0;
    if (r > 0) {
      let l = this.getFillPatternLaneParameters(e, o / 2, i[o], i[o + 1], n);
      if (i !== t) {
        let e = i[o],
          t = i[o + 1],
          n = A(e, t);
        if (n > 0) {
          let i = Math.sign(l.endCoordinate - l.startCoordinate),
            r = (r, l) => (i * ((r.x - l.x) * (t.x - e.x) + (r.y - l.y) * (t.y - e.y))) / n;
          ((l.startCoordinate += r(a, e)), (l.endCoordinate += r(s, t)));
        }
      }
      let c = this.fillPattern[((l.patternIndex % r) + r) % r],
        d = c.rowPatternMm.map((e) => Math.max(e * n, 0.01));
      if (d.length) {
        let e = this.fillPatternShearPerRowMm * l.patternIndex,
          t = l.anchorCoordinate + (c.rowOffsetMm + e) * n,
          i = 1e-9 * this.diag,
          r = Math.min(l.startCoordinate, l.endCoordinate) + i,
          o = Math.max(l.startCoordinate, l.endCoordinate) - i,
          f = [],
          g = t,
          p = 0;
        for (; g <= o;) (g > r && f.push(g), (g += d[p]), (p = (p + 1) % d.length));
        for (g = t, p = d.length - 1; g >= r;)
          ((g -= d[p]) < o && g > r && f.unshift(g), (p = (p - 1 + d.length) % d.length));
        for (let e of (l.startCoordinate > l.endCoordinate && f.reverse(), f)) {
          let t = (e - l.startCoordinate) / (l.endCoordinate - l.startCoordinate);
          h.push({ x: a.x + t * (s.x - a.x), y: a.y + t * (s.y - a.y) });
        }
        u = f.length;
      }
    }
    ((this.skipLast && 0 !== u) || h.push(s), l.push({ cell: e, lane: o / 2, start: a, end: s, points: h }));
  }
  return l;
}
```

## 16. Running stitch

Corner par todna, barabar stitches, tolerance.

File `6355`, line 2617-2894

```js
18939: (e, t, n) => {
  "use strict";
  n.d(t, { K: () => g });
  var i = n(83470),
    r = n(53771),
    l = n(85916),
    o = n(56448),
    a = n(52329),
    s = n(57656),
    h = n(85054),
    u = n(93743),
    c = n(65780),
    d = n(42117),
    f = n(24026);
  class g {
    getGeometry() {
      return 1 === this.vertices.length ? f.Pl.createPoint(new c.xp(this.vertices[0].x, this.vertices[0].y)) : this.line;
    }
    getStartAndEndPositions(e, t) {
      var n, i, r, l;
      let o = this.startPosition
          ? new c.xp(null == (n = this.startPosition) ? void 0 : n.x, null == (i = this.startPosition) ? void 0 : i.y)
          : void 0,
        a = this.endPosition
          ? new c.xp(null == (r = this.endPosition) ? void 0 : r.x, null == (l = this.endPosition) ? void 0 : l.y)
          : void 0;
      if (o && a) return [o, a];
      if (o) {
        if (this.isClosed) return [o, o];
        let n = e.getLength();
        return t.project(o) < 0.5 * n ? [o, e.getCoordinateN(e.getNumPoints() - 1)] : [o, e.getCoordinateN(0)];
      }
      if (a) {
        if (this.isClosed) return [a, a];
        let n = e.getLength();
        return t.project(a) < 0.5 * n ? [e.getCoordinateN(e.getNumPoints() - 1), a] : [e.getCoordinateN(0), a];
      }
      return this.isClosed
        ? [e.getCoordinateN(0), e.getCoordinateN(0)]
        : [e.getCoordinateN(0), e.getCoordinateN(e.getNumPoints() - 1)];
    }
    splitPath(e, t) {
      if (e.length < 3) return [e.slice()];
      let n = [],
        i = 0,
        r = e[1].subtract(e[0]),
        l = r.length();
      for (let o = 1; o < e.length - 1; o++) {
        let a = r,
          s = e[o + 1].subtract(e[o]),
          [h, u, c] = [a.dot(a), s.dot(s), a.dot(s)],
          d = h * u,
          f = c * Math.abs(c);
        (d > 0 && f <= 0.5 * d && (l >= t && (n.push(e.slice(i, o + 1)), (i = o)), (l = 0)),
          u > 0 && (r = s),
          (l += s.length()));
      }
      return (n.push(e.slice(i)), n);
    }
    resampleEvenly(e, t, n) {
      let i = [];
      if (e.length < 2) return i;
      let r = Array(e.length).fill(0);
      for (let t = e.length - 2; t >= 0; t--) r[t] = r[t + 1] + e[t].distance(e[t + 1]);
      let l = 1,
        o = e[0];
      for (; void 0 !== l && l < e.length;) {
        let a = o.distance(e[l]) + r[l];
        if (0 === a) break;
        let s = a / Math.ceil(a / t) + 1e-6,
          { p: h, idx: u } = this.takeStitch(o, e, l, s, n);
        ((l = u), void 0 !== h && (i.push(h), (o = h)));
      }
      return i;
    }
    takeStitch(e, t, n, i, r) {
      if (n >= t.length) return { p: void 0, idx: void 0 };
      let l = y.all(),
        o = e;
      for (let a = n; a < t.length; a++) {
        let n = t[a],
          s = n.subtract(e);
        if (null == l ? void 0 : l.containsPoint(s))
          if (!(e.distance(n) < i)) return { p: m(e, i, o, n), idx: a };
          else ((l = null == l ? void 0 : l.intersect(y.fromBall(s, r))), (o = n));
        else {
          let t = null == l ? void 0 : l.cutSegment(e, o, n);
          return (t && e.distance(t) > i && (t = m(e, i, o, n)), { p: t, idx: a });
        }
      }
      return { p: t[t.length - 1], idx: void 0 };
    }
    evenRunLine(e, t, n) {
      let i = e.getCoordinates().map((e) => new o.Mi(e.x, e.y)),
        r = [e.getCoordinateN(0)];
      for (let e of this.splitPath(i, 2 * n)) {
        let i = this.resampleEvenly(e, t, n);
        (0, a.u2)(
          r,
          i.map((e) => new c.xp(e.x, e.y)),
        );
      }
      return f.Pl.createLineString(r);
    }
    getStitches() {
      let e = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : s.gy,
        t = arguments.length > 1 ? arguments[1] : void 0;
      if ((0, r.Cf)(t)) return ((0, r.MQ)(e, t), this.accessStitches(e, t));
      let n = [];
      if (this.vertices.length < 2) return this.vertices.map((e) => new h.w(e, u.s.NORMAL));
      let i = this.stitchLengthMm * e,
        a = this.stitchToleranceMm * e,
        [c, d] = this.getStartAndEndPositions(this.line, this.lineIndex),
        g = this.lineIndex.project(c),
        p = this.lineIndex.extractPoint(g),
        m = this.lineIndex.project(d),
        x = this.lineIndex.extractPoint(m),
        y = this.line.getLength(),
        M = g < m ? 0 : y,
        v = g < m ? y : 0,
        w = (e) => {
          let t = this.lineIndex.extractPoint(e);
          return new o.Mi(t.x, t.y);
        },
        b = this.isClosed
          ? f.Pl.createLineString([
              ...this.lineIndex.extractLine(m, M).getCoordinates(),
              ...this.lineIndex.extractLine(v, m).getCoordinates().slice(1),
            ])
          : f.Pl.createLineString([...this.lineIndex.extractLine(M, v).getCoordinates()]),
        S = this.evenRunLine(b, i, a),
        C = this.isClosed ? Math.sign(M - v) : Math.sign(v - M),
        P = this.isClosed ? m : M,
        I = (0, l.Fp)(
          S.getCoordinates().map((e) => new o.Mi(e.x, e.y)),
          b,
        ).map((e) => {
          let { point: t, arc: n } = e,
            i = P + C * n;
          return (i < 0 ? (i += y) : i > y && (i -= y), { point: t, arc: i });
        });
      (c.distance(p) > e && n.push(new h.w(w(g), u.s.JUMP)),
        this.isClosed
          ? p.distance(x) > 1e-7 && (0, l.$3)(n, (0, l.kj)(I, w(g), g, w(m), m, y, Math.abs(g - m) < 0.5 * y))
          : g > e && g < y - e && (0, l.$3)(n, (0, l.kj)(I, w(g), g, w(M), M, y, !0)));
      for (let e = +(0 !== n.length), t = S.getNumPoints(); e < t; e++) {
        let t = S.getCoordinateN(e);
        n.push(new h.w(new o.Mi(t.x, t.y), u.s.NORMAL));
      }
      return (
        !this.isClosed && m > 0 && m < y && (0, l.$3)(n, (0, l.kj)(I, w(v), v, w(m), m, y, !0)),
        d.distance(x) > e && n.push(new h.w(new o.Mi(d.x, d.y), u.s.JUMP)),
        n
      );
    }
    constructor(e, t) {
      var n, l, o, a;
      if (
        ((this.routingCapabilities = { entry: !0, exit: !0 }),
        (this.accessStitches = (n, l) => {
          var o, a, s, h;
          return (0, r.$j)(
            new g(e, {
              ...t,
              startPosition: null != (o = (0, r.w7)(l.entry)) ? o : null == t ? void 0 : t.startPosition,
              endPosition: null != (a = (0, r.w7)(l.exit)) ? a : null == t ? void 0 : t.endPosition,
            }).getStitches(n),
            this.getGeometry(),
            n,
            l,
            null != (s = null == t ? void 0 : t.travelLengthMm) ? s : i.Jn,
            void 0,
            null != (h = null == t ? void 0 : t.travelToleranceMm) ? h : i.m5,
          );
        }),
        (this.vertices = e),
        this.vertices.length < 2)
      )
        this.line = f.Pl.createLineString();
      else {
        let e = this.vertices.map((e) => new c.xp(e.x, e.y));
        this.line = f.Pl.createLineString(e);
      }
      if (
        ((this.lineIndex = new d.W8(this.line)),
        this.vertices.length < 2
          ? (this.isClosed = !1)
          : (this.isClosed = 1e-7 > this.vertices[0].distance(this.vertices[this.vertices.length - 1])),
        (this.startPosition = null == t ? void 0 : t.startPosition),
        (this.endPosition = null == t ? void 0 : t.endPosition),
        (this.stitchLengthMm = Math.max(null != (n = null == t ? void 0 : t.stitchLengthMm) ? n : 3, 0.1)),
        (this.stitchToleranceMm = Math.max(null != (l = null == t ? void 0 : t.stitchToleranceMm) ? l : 1, 0.1)),
        (this.travelLengthMm = Math.max(null != (o = null == t ? void 0 : t.travelLengthMm) ? o : i.Jn, 0.1)),
        (this.travelToleranceMm = null != (a = null == t ? void 0 : t.travelToleranceMm) ? a : i.m5),
        !Number.isFinite(this.travelToleranceMm) || this.travelToleranceMm < 0)
      )
        throw RangeError("Travel tolerance must be nonnegative.");
    }
  }
  function p(e, t, n, i) {
    let r = n.subtract(e),
      l = i.subtract(n),
      a = o.Mi.fromAngle(t),
      s = (r.y * a.x - r.x * a.y) / (l.x * a.y - l.y * a.x);
    return (
      (s < 1e-7 || s > 1 + 1e-7) &&
        console.warn(
          "cutSegmentWithAngle returned a parameter of "
            .concat(s, " with points ")
            .concat(r, " ")
            .concat(i.subtract(e), " and cut line ")
            .concat(a),
        ),
      n.add(l.multiply(s))
    );
  }
  function m(e, t, n, i) {
    let r = n.subtract(e),
      l = i.subtract(n),
      o = r.dot(r),
      a = l.dot(l),
      s = r.dot(l),
      h = (Math.sqrt(s * s + t * t * a - o * a) - s) / a;
    return (
      (h < 1e-7 || h > 1 + 1e-7) && console.warn("cutSegmentWithCircle returned a parameter of ".concat(h)),
      n.add(l.multiply(h))
    );
  }
  let x = 2 * Math.PI;
  class y {
    static all() {
      return new y(0, x, !0);
    }
    static fromBall(e, t) {
      let n = e.length();
      if (n <= t) return y.all();
      let i = e.heading(),
        r = Math.asin(t / n);
      return new y(i - r, i + r);
    }
    static fromSegment(e, t) {
      let n = e.heading(),
        i = t.heading(),
        r = (((i - n) % x) + x) % x;
      return 0 === r || r === Math.PI ? void 0 : r < Math.PI ? new y(n - 1e-6, i + 1e-6) : new y(i - 1e-6, n + 1e-6);
    }
    containsAngle(e) {
      if (this.isAll) return !0;
      let t = (((this.b - this.a) % x) + x) % x;
      return (((e - this.a) % x) + x) % x <= t;
    }
    containsPoint(e) {
      return this.containsAngle(e.heading());
    }
    intersect(e) {
      if (void 0 !== e) {
        if (this.isAll) return e;
        if (e.isAll) return this;
        if (this.containsAngle(e.a)) return e.containsAngle(this.b) ? new y(e.a, this.b) : new y(e.a, e.b);
        if (e.containsAngle(this.a)) return this.containsAngle(e.b) ? new y(this.a, e.b) : new y(this.a, this.b);
      }
    }
    cutSegment(e, t, n) {
      if (this.isAll) return;
      let i = y.fromSegment(t.subtract(e), n.subtract(e));
      return void 0 === i
        ? t
        : i.containsAngle(this.a)
          ? p(e, this.a, t, n)
          : i.containsAngle(this.b)
            ? p(e, this.b, t, n)
            : void 0;
    }
    constructor(e, t, n = !1) {
      ((this.a = e), (this.b = t), (this.isAll = n));
    }
  }
},
```

## 17. Redwork

Har line do baar aur Euler circuit.

File `6355`, line 2161-2415

```js
10252: (e, t, n) => {
  "use strict";
  n.d(t, { f: () => w });
  var i = n(83470),
    r = n(53771),
    l = n(57656),
    o = n(52329),
    a = n(56448),
    s = n(65780),
    h = n(26297),
    u = n(17756),
    c = n(69923),
    d = n(11696),
    f = n(52592),
    g = n(73255),
    p = n(85054),
    m = n(94570),
    x = n(24026),
    y = n(11193),
    M = n(93743),
    v = n(25890);
  class w {
    getGeometry() {
      return x.Pl.createMultiLineString(
        this.routingLines.map((e) => x.Pl.createLineString(e.map((e) => new s.xp(e.x, e.y)))),
      );
    }
    getStitches() {
      let e = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : l.gy,
        t = arguments.length > 1 ? arguments[1] : void 0;
      if ((0, r.Cf)(t)) return ((0, r.MQ)(e, t), this.accessStitches(e, t));
      let n = this.stitchLengthMm * e,
        i = this.stitchToleranceMm * e,
        s = [];
      for (let { type: t, line: l } of this.route)
        if ("STITCH" === t)
          for (let e of (0, y.cg)(l, n, i).getCoordinates()) {
            let t = s[s.length - 1];
            ((null == t ? void 0 : t.stitchType) !== M.s.NORMAL || t.position.x !== e.x || t.position.y !== e.y) &&
              s.push(new p.w(new a.Mi(e.x, e.y), M.s.NORMAL));
          }
        else if ("TRAVEL" === t) {
          var h;
          let t = (0, r.f6)(l.getCoordinates(), this.travelLengthMm * e, this.travelToleranceMm * e);
          (s.length && (null == (h = t[0]) ? void 0 : h.position.distance(s[s.length - 1].position)) < 1e-9 && t.shift(),
            (0, o.u2)(s, t));
        } else {
          if (0 === s.length) {
            let e = l.getCoordinateN(0);
            s.push(new p.w(new a.Mi(e.x, e.y), M.s.NORMAL));
          }
          let e = l.getCoordinateN(l.getNumPoints() - 1);
          s.push(new p.w(new a.Mi(e.x, e.y), M.s.JUMP));
        }
      return s;
    }
    constructor(e, t) {
      var n, l, p, y, M, b, S, C;
      if (
        ((this.routingCapabilities = { entry: !0, exit: !0 }),
        (this.routingLines = []),
        (this.route = []),
        (this.routingLines = e
          .filter((e) => e.length >= 2 && e.some((t) => t.distance(e[0]) > 0))
          .map((e) => e.map(a.Mi.fromObject))),
        (this.accessStitches = (e, n) => {
          var i, l, o;
          let a = null != (i = (0, r.w7)(n.entry)) ? i : null == t ? void 0 : t.entry,
            s = null != (o = null != (l = (0, r.w7)(n.exit)) ? l : null == t ? void 0 : t.exit) ? o : a,
            h = new w(this.routingLines, { ...t, entry: a, exit: s });
          return (0, r.$j)(h.getStitches(e), this.getGeometry(), e, n, this.travelLengthMm, void 0, this.travelToleranceMm);
        }),
        (0, r.MQ)(1, { entry: null == t ? void 0 : t.entry, exit: null == t ? void 0 : t.exit }),
        (this.stitchLengthMm = null != (n = null == t ? void 0 : t.stitchLengthMm) ? n : 3),
        (this.stitchToleranceMm = null != (l = null == t ? void 0 : t.stitchToleranceMm) ? l : 0.1),
        (this.travelLengthMm = null != (p = null == t ? void 0 : t.travelLengthMm) ? p : i.Jn),
        (this.travelToleranceMm = null != (y = null == t ? void 0 : t.travelToleranceMm) ? y : i.m5),
        !Number.isFinite(this.travelToleranceMm) || this.travelToleranceMm < 0)
      )
        throw RangeError("Travel tolerance must be nonnegative.");
      if (!Number.isFinite(this.travelLengthMm) || this.travelLengthMm <= 0)
        throw RangeError("Travel stitch length must be positive.");
      let P = (e) => new s.xp(e.x, e.y),
        I = e
          .filter((e) => e.length >= 2)
          .map((e) => d.A.densify(x.Pl.createLineString(e.map(P)), (null == t ? void 0 : t.densifyDistancePx) || 10))
          .filter((e) => e.getLength() > 0);
      if (0 === I.length) return;
      let L = new s.Og((null == t ? void 0 : t.precisionModelScale) || 10),
        R = new h.A(L).node(g.A.asList(I));
      if (R.isEmpty()) return;
      if (null == t ? void 0 : t.exit) {
        let e = [];
        for (let t = R.iterator(); t.hasNext();) e.push(t.next());
        for (let n of [t.entry, t.exit]) {
          if (!n) continue;
          let t = x.Pl.createMultiLineString(e),
            [i] = new f.A(t, x.Pl.createPoint(new s.xp(n.x, n.y))).nearestLocations(),
            r = i.getGeometryComponent(),
            l = e.indexOf(r),
            o = r.getCoordinates(),
            a = i.getCoordinate(),
            h = i.getSegmentIndex();
          a.equals2D(o[h]) || a.equals2D(o[h + 1]) || (o.splice(h + 1, 0, a), (e[l] = x.Pl.createLineString(o)));
        }
        R = g.A.asList(e);
      }
      let E = new u.A();
      for (let e = 0, t = R.iterator(); t.hasNext(); e++) {
        let n = t.next();
        (n.setUserData(e), E.addEdge(n));
      }
      let A = [],
        T = new c.A(E).getConnectedSubgraphs();
      for (let e = T.iterator(); e.hasNext();) {
        let t = [];
        for (let n = e.next().edgeIterator(); n.hasNext();) t.push(n.next().getLine());
        A.push(x.Pl.createMultiLineString(t));
      }
      let N = (0, v.h)(A),
        F = [];
      for (let { a: e, b: t } of N.edges) {
        let n = e.location.getGeometryComponent().getUserData(),
          i = e.location.getSegmentIndex();
        i > 0 && (n in F || (F[n] = new Set()), F[n].add(i));
        let r = t.location.getGeometryComponent().getUserData(),
          l = t.location.getSegmentIndex();
        l > 0 && (r in F || (F[r] = new Set()), F[r].add(l));
      }
      let k = R.iterator().next().getStartPoint().toString(),
        O = (e) => {
          if (!e) return k;
          let t = new s.xp(e.x, e.y),
            n = x.Pl.createPoint(t),
            { geom: i } = N.componentTree.nearestNeighbour(
              n.getEnvelopeInternal(),
              { geom: n },
              { distance: (e, t) => (e === t ? Number.MAX_VALUE : e.getItem().geom.distance(t.getItem().geom)) },
            ),
            [r, l] = new f.A(i, n).nearestLocations(),
            o = r.getGeometryComponent(),
            a = o.getUserData(),
            h = r.getSegmentIndex();
          return (
            t.distance(o.getCoordinateN(h + 1)) < t.distance(o.getCoordinateN(h)) && h++,
            h > 0 && h < o.getNumPoints() - 1 && (a in F || (F[a] = new Set()), F[a].add(h)),
            o.getPointN(h).toString()
          );
        },
        D = O(null != (M = null == t ? void 0 : t.exit) ? M : null == t ? void 0 : t.entry),
        W = (null == t ? void 0 : t.entry) ? O(t.entry) : D,
        q = new m.TS({ multigraph: !0 }),
        j = (e, t, n) => {
          let i = e.getCoordinates().slice(t, n + 1);
          return x.Pl.createLineString(i);
        };
      for (let e = 0, t = R.iterator(); t.hasNext(); e++) {
        let n = t.next();
        if (e in F) {
          let t = [...F[e]].sort((e, t) => e - t);
          t.push(n.getNumPoints() - 1);
          let [i, r] = [0, n.getPointN(0).toString()];
          for (let l of t) {
            let t = n.getPointN(l).toString();
            (q.setNode(r), q.setNode(t));
            let o = j(n, i, l);
            (q.setEdge(r, t, { type: "STITCH", line: o }, "".concat(e, ",forward")),
              q.setEdge(t, r, { type: "STITCH", line: o.reverse() }, "".concat(e, ",backward")),
              ([i, r] = [l, t]));
          }
        } else {
          let t = n.getStartPoint().toString(),
            i = n.getEndPoint().toString();
          (q.setNode(t),
            q.setNode(i),
            q.setEdge(t, i, { type: "STITCH", line: n }, "".concat(e, ",forward")),
            q.setEdge(i, t, { type: "STITCH", line: n.reverse() }, "".concat(e, ",backward")));
        }
      }
      for (let { a: e, b: t } of N.edges) {
        let n = e.location.getGeometryComponent().getPointN(e.location.getSegmentIndex()),
          i = t.location.getGeometryComponent().getPointN(t.location.getSegmentIndex()),
          r = n.getCoordinate(),
          l = i.getCoordinate(),
          o = x.Pl.createLineString([r, l]),
          a = x.Pl.createLineString([l, r]);
        (q.setEdge(n.toString(), i.toString(), { type: "JUMP", line: o }, "forward"),
          q.setEdge(i.toString(), n.toString(), { type: "JUMP", line: a }, "backward"));
      }
      if (W !== D) {
        let e = m.JI.dijkstra(
            q,
            W,
            (e) => q.edge(e).line.getLength(),
            (e) => {
              var t;
              return null != (t = q.outEdges(e)) ? t : [];
            },
          ),
          t = [];
        for (let n = D; n !== W;) {
          let i = null == (b = e[n]) ? void 0 : b.predecessor;
          if (!i) throw Error("Redwork cannot connect its requested endpoints.");
          let r = (null != (S = q.outEdges(i, n)) ? S : [])
            .map((e) => q.edge(e))
            .sort((e, t) => e.line.getLength() - t.line.getLength())[0];
          if (!r) throw Error("Redwork cannot connect its requested endpoints.");
          (t.unshift(r), (n = i));
        }
        (0, o.u2)(
          this.route,
          t.map((e) => ({ ...e, type: "JUMP" === e.type ? "JUMP" : "TRAVEL" })),
        );
      }
      let V = (e) => {
          var t;
          return ""
            .concat(e.v, ",")
            .concat(e.w, ",")
            .concat(null != (t = e.name) ? t : "");
        },
        B = new Set(q.edges().map((e) => V(e))),
        G = new Map();
      for (let e of q.edges()) (G.has(e.v) || G.set(e.v, []), G.get(e.v).push(e));
      let X = [{ node: D }],
        _ = [];
      for (; X.length;) {
        let e,
          t = X[X.length - 1],
          n = null != (C = G.get(t.node)) ? C : [];
        for (; n.length;) {
          let t = n.pop();
          if (B.delete(V(t))) {
            e = t;
            break;
          }
        }
        if (e) X.push({ node: e.w, edge: e });
        else {
          let e = X.pop();
          e.edge && _.push(q.edge(e.edge));
        }
      }
      _.reverse();
      let U = [];
      for (let { type: e, line: t } of _)
        "JUMP" === e
          ? (U.length > 1 && this.route.push({ type: "STITCH", line: x.Pl.createLineString(U) }),
            (U = []),
            this.route.push({ type: e, line: t }))
          : (0, o.u2)(U, t.getCoordinates().slice(+(U.length > 0)));
      U.length > 1 && this.route.push({ type: "STITCH", line: x.Pl.createLineString(U) });
    }
  }
},
```

## 18. ML model ka score nikalna

Har tree mein left/right jaakar value jodna. Aakhir mein `1 / (1 + e^-r)`.

File `2723`, line 7036-7059

```js
    l = "gradient-boosting" === e.kind,
    o = (e, r) => {
      let n = 0;
      for (; e.left[n] >= 0;) {
        let o = Math.fround(r[t[e.feature[n]]]),
          i = e.threshold[n];
        n = (l ? o < i : o <= i) ? e.left[n] : e.right[n];
      }
      return e.value[n];
    },
    i =
      "gradient-boosting" === e.kind
        ? (t) => {
            let r = e.base;
            for (let e of n) r += o(e, t);
            return 1 / (1 + Math.exp(-r));
          }
        : (e) => {
            let t = 0;
            for (let r of n) t += o(r, e);
            return n.length > 0 ? t / n.length : 0;
          };
  return { model: e, columns: t, groups: r, predict: i };
})(o));
```

## 19. Tie stitch

0.33, 0.66, 0.33, 0 par chaar stitches.

File `4327`, line 590-618

```js
let f = [0.33, 0.66, 0.33, 0];
function g(t, e, i) {
  let s = t.length;
  if (s < 2) return null;
  let l = e ? t[0] : t[s - 1],
    r = l[0],
    n = l[1],
    h = i,
    o = e ? 1 : s - 2,
    a = e ? s : -1,
    d = e ? 1 : -1;
  for (let e = o; e !== a; e += d) {
    let i = t[e][0],
      s = t[e][1],
      l = i - r,
      o = s - n,
      a = Math.hypot(l, o);
    if (!(a < 1e-9)) {
      if (a >= h) {
        let t = h / a;
        return [r + l * t, n + o * t];
      }
      ((r = i), (n = s), (h -= a));
    }
  }
  return 1 > Math.hypot(r - l[0], n - l[1]) ? null : [r, n];
}
function p(t, e) {
  return f.map((i) => [t[0] + (e[0] - t[0]) * i, t[1] + (e[1] - t[1]) * i]);
}
```

## 20. Lambe stitch ko machine ki limit par todna

`n` format ki limit hai.

File `2301`, line 528-546

```js
interpolateGapStitches(t, e, i, h, n, l) {
  let a = this.destinationPattern.stitches,
    r = i - t,
    o = h - e;
  if (Math.abs(r) > n || Math.abs(o) > n) {
    l === s.ft && this.stateSequinMode && this.toggleSequins();
    let i = Math.ceil(Math.abs(r / n)),
      h = Math.ceil(Math.abs(o / n)),
      d = i > h ? i : h,
      u = r / d,
      c = o / d,
      m = t,
      g = e;
    for (let t = 1; t < Math.trunc(d); t++) {
      let t = [(m += u), (g += c), l | this.highFlags];
      (a.push(t), this.updateNeedlePosition(t[0], t[1]));
    }
  }
}
```

## 21. Machine ke dhaage se colour milana

Sabse paas wala colour chunna.

File `4082`, line 1117-1139

```js
findNearestColorIndex(t) {
  return (function (t, e) {
    let i = t instanceof h ? t.color : t,
      l = (i >> 16) & 255,
      s = (i >> 8) & 255,
      r = 255 & i,
      n = null,
      o = 1 / 0;
    for (let t = 0; t < e.length; t++) {
      let i = e[t];
      if (null === i) continue;
      let h = (function (t, e, i, l, s, r) {
        let n = Math.round((t + l) / 2),
          h = t - l,
          o = e - s,
          a = i - r;
        return (((512 + n) * h * h) >> 8) + 4 * o * o + (((767 - n) * a * a) >> 8);
      })(l, s, r, i.getRed(), i.getGreen(), i.getBlue());
      h <= o && ((o = h), (n = t));
    }
    return n;
  })(this.color, t);
}
```

## 22. Border todna: limits aur chhote helper functions

Upar border ki default limits hain (max width 7, corner 110, junction 65). Neeche chhote functions hain jo #23 use karta hai: overlap, footprint, crossing waghera.

File `8255`, line 12-431

```js
function h(t, e) {
  return { leftCmds: (0, i.RO)(t, "left", e), rightCmds: (0, i.RO)(t, "right", e) };
}
n(56448);
var u = n(24423),
  c = n(79438);
(n(79118), n(6082));
var f = n(951),
  d = n(73621),
  p = n(57656),
  g = n(76519);
let m = {
  maxWidthMm: 7,
  runMaxWidthMm: 0.3,
  tripleRunMinWidthMm: 0.2,
  minStrokeLengthMm: 1.5,
  minSpacingMm: 0.5,
  maxSpacingMm: 3,
  maxTurnPerStationDeg: 12,
  maxJunctionTurnDeg: 65,
  cornerSplitDeg: 110,
  railToleranceMm: 0.08,
  maxStationsPerStroke: 160,
  maxStrokes: 200,
};
function y(t) {
  var e;
  let n = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {};
  return t >= (null != (e = n.tripleRunMinWidthMm) ? e : m.tripleRunMinWidthMm) ? "triple" : "single";
}
function x(t, e) {
  return Math.hypot(e.x - t.x, e.y - t.y);
}
function M(t) {
  let e = t;
  for (; e > Math.PI;) e -= 2 * Math.PI;
  for (; e < -Math.PI;) e += 2 * Math.PI;
  return e;
}
function v(t) {
  let e = t[0],
    n = t[t.length - 1];
  return e && n && t.length > 1 && e.x === n.x && e.y === n.y ? t.slice(0, -1) : t;
}
function w(t) {
  var e;
  let n = [];
  for (let i of [t.shell, ...(null != (e = t.holes) ? e : [])]) {
    let t = v(i);
    for (let e = 0; e < t.length; e++) {
      let i = t[e],
        r = t[(e + 1) % t.length];
      n.push({ ax: i.x, ay: i.y, bx: r.x, by: r.y });
    }
  }
  return n;
}
function b(t, e, n) {
  let i = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : 1 / 0,
    r = i,
    l = t.x,
    o = t.y;
  for (let t of n) {
    let n = t.bx - t.ax,
      i = t.by - t.ay,
      s = e.x * i - e.y * n;
    if (1e-12 > Math.abs(s)) continue;
    let a = t.ax - l,
      h = t.ay - o,
      u = (a * i - h * n) / s;
    if (u <= 1e-9 || u >= r) continue;
    let c = (a * e.y - h * e.x) / s;
    c < -1e-9 || c > 1 + 1e-9 || (r = u);
  }
  return r;
}
function P(t, e) {
  let n = !1;
  for (let i of e) i.ay > t.y != i.by > t.y && i.ax + ((t.y - i.ay) * (i.bx - i.ax)) / (i.by - i.ay) > t.x && (n = !n);
  return n;
}
function S(t) {
  let e = 0;
  for (let n = 0; n < t.length; n++) e += x(t[n], t[(n + 1) % t.length]);
  return e;
}
function C(t, e, n) {
  return {
    x: t.x + (e.x - t.x) * n,
    y: t.y + (e.y - t.y) * n,
    radius: t.radius + (e.radius - t.radius) * n,
    s: t.s + (e.s - t.s) * n,
  };
}
let A = (t) => "".concat(t.piece, ":").concat(+!t.atStart);
function I(t, e, n, i, r, l) {
  let [o, s] = n < i ? [n, i] : [i, n],
    a = (e) => {
      let n = Math.max(1, k(t, e)),
        i = t[n - 1],
        r = t[n],
        l = r.s - i.s;
      return C(i, r, l > 0 ? Math.max(0, Math.min(1, (e - i.s) / l)) : 0);
    },
    h = (n, i) => {
      let r = [a(n)];
      if (n < i) {
        for (let e of t) e.s > n && e.s < i && r.push(e);
        r.push(a(i));
      } else {
        for (let i of t) i.s > n && i.s < e && r.push(i);
        for (let n of t) n.s >= 0 && n.s < i && r.push({ ...n, s: n.s + e });
        r.push({ ...a(i), s: i + e });
      }
      let l = 0;
      return r
        .filter((t, e) => 0 === e || x(t, r[e - 1]) > 1e-9)
        .map((t, e, n) => (e > 0 && (l += x(n[e - 1], t)), { x: t.x, y: t.y, radius: t.radius, s: l }));
    },
    u = [];
  for (let [t, n] of [
    [o, s],
    [s, o],
  ]) {
    let i = h(t, n),
      o = i.length > 1 ? i[i.length - 1].s : 0;
    if (!(o > 0)) continue;
    let s = r
      .map((n) => {
        let i = n.s - t;
        return (i < 0 && (i += e), { s: i, radius: n.radius });
      })
      .filter((t) => t.s >= 0 && t.s <= o);
    u.push({ samples: i, length: o, start: l, end: l, junctions: s });
  }
  return u;
}
function T(t) {
  return { points: t.map((t) => ({ x: t.x, y: t.y, radius: t.radius, s: t.s })), length: t[t.length - 1].s };
}
function k(t, e) {
  let n = 0,
    i = t.length - 1;
  for (; n < i;) {
    let r = (n + i) >> 1;
    t[r].s < e ? (n = r + 1) : (i = r);
  }
  return n;
}
function R(t, e) {
  let n = arguments.length > 2 && void 0 !== arguments[2] && arguments[2],
    i = t[t.length - 1].s,
    r = (e) => {
      let r = e;
      return (n && (r = ((e % i) + i) % i), t[k(t, Math.max(0, Math.min(i, r)))]);
    };
  return t.map((t) => {
    let n = Math.max(2 * t.radius, 0.4 * e),
      i = r(t.s - n),
      l = r(t.s + n);
    if (i === t || l === t) return 0;
    let o = Math.atan2(t.y - i.y, t.x - i.x);
    return Math.abs(M(Math.atan2(l.y - t.y, l.x - t.x) - o));
  });
}
function E(t, e, n) {
  let i = [];
  for (let r = 0; r < t.length; r++) {
    let l = t[r],
      o = t[r + 1];
    if (l.s < e) {
      o && o.s > e && i.push(C(l, o, (e - l.s) / (o.s - l.s)));
      continue;
    }
    if (l.s > n) break;
    (i.push(l), o && o.s > n && l.s < n && i.push(C(l, o, (n - l.s) / (o.s - l.s))));
  }
  let r = i.length > 0 ? i[0].s : 0;
  return i.map((t) => ({ ...t, s: t.s - r }));
}
function N(t, e) {
  var n, i;
  let r = (t, e) => {
    let n = x(t, e),
      i = Math.min(0.001, n / 4);
    if (!(n > 0)) return { start: t, end: e };
    let r = (e.x - t.x) / n,
      l = (e.y - t.y) / n;
    return { start: { x: t.x + r * i, y: t.y + l * i }, end: { x: e.x - r * i, y: e.y - l * i } };
  };
  return null != (i = null == (n = (0, g.$6)(r(t.left, t.right), r(e.left, e.right), 1e-9)) ? void 0 : n.point)
    ? i
    : null;
}
function L(t, e) {
  return null !== N(t, e);
}
let O = (25 * Math.PI) / 180;
function F(t, e) {
  let n = 0,
    i = 0,
    r = 0;
  for (let l = 0; l < t.length; l++) {
    let o = x(t[l], e[l]);
    if (((i = Math.max(i, o)), l > 0)) {
      let i = x(D(t[l - 1], e[l - 1]), D(t[l], e[l]));
      ((n += ((o + x(t[l - 1], e[l - 1])) / 2) * i), (r += i));
    }
  }
  return r > 0 ? { meanWidth: n / r, maxWidth: i, length: r } : null;
}
function D(t, e) {
  return { x: (t.x + e.x) / 2, y: (t.y + e.y) / 2 };
}
function G(t) {
  let e = { minX: 1 / 0, minY: 1 / 0, maxX: -1 / 0, maxY: -1 / 0 };
  for (let n of t)
    ((e.minX = Math.min(e.minX, n.x)),
      (e.minY = Math.min(e.minY, n.y)),
      (e.maxX = Math.max(e.maxX, n.x)),
      (e.maxY = Math.max(e.maxY, n.y)));
  return e;
}
function B(t) {
  return [...t.left, ...t.right.slice().reverse()];
}
function X(t, e, n) {
  return { x: t.x + (e.x - t.x) * n, y: t.y + (e.y - t.y) * n };
}
function j(t, e) {
  return Math.min(1.5 * e, Math.max(0.3 * e, 0.5 * t));
}
function W(t, e, n, i) {
  if (
    Math.max(t.x, e.x) < i.minX ||
    Math.min(t.x, e.x) > i.maxX ||
    Math.max(t.y, e.y) < i.minY ||
    Math.min(t.y, e.y) > i.maxY
  )
    return null;
  let r = e.x - t.x,
    l = e.y - t.y,
    o = [0, 1];
  for (let e of n) {
    let n = e.bx - e.ax,
      i = e.by - e.ay,
      s = r * i - l * n;
    if (1e-12 > Math.abs(s)) continue;
    let a = e.ax - t.x,
      h = e.ay - t.y,
      u = (a * i - h * n) / s,
      c = (a * l - h * r) / s;
    u > 0 && u < 1 && c >= 0 && c <= 1 && o.push(u);
  }
  o.sort((t, e) => t - e);
  let s = null,
    a = -1,
    h = (t) => {
      (a >= 0 && (!s || t - a > s[1] - s[0]) && (s = [a, t]), (a = -1));
    };
  for (let i = 0; i + 1 < o.length; i++)
    !(o[i + 1] - o[i] < 1e-9) && (P(X(t, e, (o[i] + o[i + 1]) / 2), n) ? a < 0 && (a = o[i]) : h(o[i]));
  return (h(1), s);
}
function q(t, e, n) {
  var i;
  let r = Math.min(t.left.length, t.right.length),
    l = Math.min(e.left.length, e.right.length);
  if (r < 2 || l < 2) return null;
  let o = B(e),
    s = G(o);
  if (((i = G(B(t))), !(i.minX <= s.maxX) || !(s.minX <= i.maxX) || !(i.minY <= s.maxY) || !(s.minY <= i.maxY)))
    return null;
  let a = w({ shell: o, holes: [] }),
    h = t.left.map((e, n) => D(e, t.right[n])),
    u = e.left.slice(0, l).map((t, n) => D(t, e.right[n])),
    c = [0];
  for (let t = 1; t < l; t++) c.push(c[t - 1] + x(u[t - 1], u[t]));
  let f = (t) => {
      let e = { point: u[0], s: 0, station: 0, d: 1 / 0 };
      for (let n = 0; n + 1 < l; n++) {
        let i = u[n],
          r = u[n + 1],
          l = r.x - i.x,
          o = r.y - i.y,
          s = l * l + o * o,
          a = s > 0 ? Math.max(0, Math.min(1, ((t.x - i.x) * l + (t.y - i.y) * o) / s)) : 0,
          h = { x: i.x + l * a, y: i.y + o * a },
          f = x(t, h);
        f < e.d && (e = { point: h, s: c[n] + (c[n + 1] - c[n]) * a, station: a < 0.5 ? n : n + 1, d: f });
      }
      return e;
    },
    d = (t, e) => {
      let n = x(t, e);
      return n > 0 ? { x: (e.x - t.x) / n, y: (e.y - t.y) / n } : null;
    },
    p = Math.cos((45 * Math.PI) / 180),
    g = (t) => {
      let i = x(t.left, t.right),
        r = W(t.left, t.right, a, s);
      if (!r || (r[1] - r[0]) * i <= j(i, n)) return !1;
      let l = d(t.left, t.right),
        o = f(D(t.left, t.right)),
        h = d(e.left[o.station], e.right[o.station]);
      return !!l && !!h && Math.abs(l.x * h.x + l.y * h.y) >= p;
    },
    m = [0];
  for (let t = 1; t < r; t++) m.push(m[t - 1] + x(h[t - 1], h[t]));
  let y = (e, n, i) => {
    let r = m[n] - m[e],
      l = r > 0 ? Math.max(0, Math.min(1, (i - m[e]) / r)) : 0;
    return { left: X(t.left[e], t.left[n], l), right: X(t.right[e], t.right[n], l) };
  };
  return {
    n: r,
    s: m,
    deep: Array.from({ length: r }, (e, n) => g({ left: t.left[n], right: t.right[n] })),
    lapAt: (e) => j(x(t.left[e], t.right[e]), n),
    chordAt: (e) => W(t.left[e], t.right[e], a, s),
    stationAt: y,
    entryBetween: (t, e) => {
      let n = m[t],
        i = m[e];
      for (let r = 0; r < 8; r++) {
        let r = (n + i) / 2;
        g(y(Math.min(t, e), Math.max(t, e), r)) ? (i = r) : (n = r);
      }
      return (n + i) / 2;
    },
    nearestOnCover: f,
    coverLength: c[l - 1],
    coverLapAt: (t) => j(x(e.left[t], e.right[t]), n),
  };
}
function Y(t, e, n) {
  let i = new Map(),
    r = q(t, e, n);
  if (!r) return i;
  let { n: l, deep: o } = r,
    s = 0.2 * n;
  for (let e = 0; e < l; e++) {
    if (!o[e]) continue;
    let a = e;
    for (; a + 1 < l && o[a + 1];) a++;
    if (e > 0 && a < l - 1) {
      let l = 0;
      for (let n of [e - 1, a + 1]) {
        let e = r.nearestOnCover(D(t.left[n], t.right[n])).point;
        l += Math.sign(x(t.right[n], e) - x(t.left[n], e));
      }
      if (0 !== l) {
        let o = l > 0;
        for (let l = e; l <= a; l++) {
          let e = t.left[l],
            a = t.right[l],
            h = r.nearestOnCover(D(e, a)),
            u = 1.5 * r.coverLapAt(h.station);
          if (h.s < u || h.s > r.coverLength - u) continue;
          let c = r.chordAt(l);
          if (!c) continue;
          let [f, d] = c,
            p = x(e, a);
          if (!(p > 0)) continue;
          let g = Math.min(r.lapAt(l), 0.5 * n) / p;
          if (o ? f > g : d < 1 - g) continue;
          let m = (f + d) / 2,
            y = s / p;
          i.set(l, o ? { left: X(e, a, Math.max(f, m - y)), right: a } : { left: e, right: X(e, a, Math.min(d, m + y)) });
        }
      }
    }
    e = a;
  }
  return i;
}
function U(t, e, n, i) {
  if (t.length < 2) return null;
  let r = F(t, e);
  return !r || r.length < i.minStrokeLengthMm * i.scale
    ? null
    : {
        kind: "satin",
        left: t,
        right: e,
        centerline: t.map((t, n) => D(t, e[n])),
        footprint: [...t, ...e.slice().reverse()],
        lengthMm: r.length / i.scale,
        meanWidthMm: r.meanWidth / i.scale,
        maxWidthMm: r.maxWidth / i.scale,
        ends: n,
      };
}
function z(t) {
  let e = t[0],
    n = t[t.length - 1];
  return e && n && t.length > 1 && e.x === n.x && e.y === n.y ? t.slice(0, -1) : t;
}
function V(t) {
  let e = 1 / 0,
    n = 1 / 0,
    i = -1 / 0,
    r = -1 / 0;
  for (let l of t) (l.x < e && (e = l.x), l.y < n && (n = l.y), l.x > i && (i = l.x), l.y > r && (r = l.y));
  return { minX: e, minY: n, maxX: i, maxY: r, width: i - e, height: r - n };
}
function J(t) {
  return ((t % 180) + 180) % 180;
}
function H(t) {
  let e = J(t),
    n = 90 * Math.round(e / 90);
  return 0.5 > Math.abs(e - n) ? J(n + 1) : e;
}
function _(t) {
  return {
    reason: t instanceof Error ? t.message : String(t),
    code: t && "object" == typeof t && "code" in t && null != t.code ? String(t.code) : void 0,
  };
}
```

## 23. Border todna: main code

Patle aur chaude hisse alag karna, junction jodna, corner par todna, kinare banana, overlap kaatna, aur aakhir mein accept ya reject karna.

File `8255`, line 700-1791

```js
if ("satin-border" === ti && G && g) {
  let e,
    n = tt("satin-border", Z, () => {
      var n, r, l, s, a;
      let h = {
          ...t.borderOptions,
          scale: X,
          graph: G,
          maxWidthMm:
            null !=
            (l = null != (r = null == (n = t.borderOptions) ? void 0 : n.maxWidthMm) ? r : tl.borderMaxWidthMm)
              ? l
              : f.xU.borderMaxWidthMm,
        },
        u = (function (t) {
          var e, n, i, r, l, s, a, h, u, c, f, g, S, D, G;
          let B = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {},
            X = {
              scale: null != (i = B.scale) ? i : p.gy,
              maxWidthMm: null != (r = B.maxWidthMm) ? r : m.maxWidthMm,
              runMaxWidthMm: null != (l = B.runMaxWidthMm) ? l : m.runMaxWidthMm,
              tripleRunMinWidthMm: null != (s = B.tripleRunMinWidthMm) ? s : m.tripleRunMinWidthMm,
              minStrokeLengthMm: null != (a = B.minStrokeLengthMm) ? a : m.minStrokeLengthMm,
              minSpacingMm: null != (h = B.minSpacingMm) ? h : m.minSpacingMm,
              maxSpacingMm: null != (u = B.maxSpacingMm) ? u : m.maxSpacingMm,
              maxTurnPerStationDeg: null != (c = B.maxTurnPerStationDeg) ? c : m.maxTurnPerStationDeg,
              maxJunctionTurnDeg: null != (f = B.maxJunctionTurnDeg) ? f : m.maxJunctionTurnDeg,
              cornerSplitDeg: null != (g = B.cornerSplitDeg) ? g : m.cornerSplitDeg,
              railToleranceMm: null != (S = B.railToleranceMm) ? S : m.railToleranceMm,
              maxStationsPerStroke: null != (D = B.maxStationsPerStroke) ? D : m.maxStationsPerStroke,
              maxStrokes: null != (G = B.maxStrokes) ? G : m.maxStrokes,
            },
            j = X.scale,
            W = v(t.shell),
            z = (null != (e = t.holes) ? e : []).map(v).filter((t) => t.length >= 3),
            V = null != (n = B.graph) ? n : (0, o.Dm)(W, z, { simplifyTolerance: 0.2 * j, maxVertices: 600 }),
            J = (X.maxWidthMm * j) / 2,
            H = w({ shell: W, holes: z }),
            _ = (function (t, e) {
              let n = (0, o.JQ)(t),
                i = [],
                r = new Map(),
                l = 0,
                s = 0,
                a = 0,
                h = (e) => {
                  let i = "n".concat(e),
                    l = r.get(i);
                  if (!l) {
                    var o;
                    let s = t.nodes[e];
                    ((l = {
                      key: i,
                      x: s.x,
                      y: s.y,
                      radius: s.radius,
                      ends: [],
                      fullDegree: null != (o = n[e]) ? o : 0,
                    }),
                      r.set(i, l));
                  }
                  return l;
                },
                u = (t) => {
                  let e = "c".concat(l++),
                    n = { key: e, x: t.x, y: t.y, radius: t.radius, ends: [], fullDegree: 2 };
                  return (r.set(e, n), n);
                };
              for (let n of t.edges) {
                let t = (function (t, e) {
                    let n = t.length;
                    if (n < 2) return [];
                    let i = t.map((t) => t.radius <= e),
                      r = [];
                    for (let t = 0; t < n; t++) {
                      let e = r[r.length - 1];
                      e && e.thin === i[t] ? (e.to = t) : r.push({ thin: i[t], from: t, to: t });
                    }
                    let l = (e) => t[e.to].s - t[e.from].s,
                      o = (e) => {
                        let n = 0;
                        for (let i = e.from; i <= e.to; i++) n = Math.max(n, t[i].radius);
                        return n;
                      };
                    for (let t of r) !t.thin && l(t) < e && o(t) < 1.3 * e && (t.thin = !0);
                    for (let t = 1; t < r.length - 1; t++) {
                      let n = r[t];
                      n.thin && !r[t - 1].thin && !r[t + 1].thin && l(n) < 0.5 * e && (n.thin = !1);
                    }
                    let s = [];
                    for (let t of r) {
                      let e = s[s.length - 1];
                      e && e.thin === t.thin ? (e.to = t.to) : s.push({ ...t });
                    }
                    let a = [];
                    for (let i of s) {
                      if (!i.thin) continue;
                      let r = [],
                        l = i.from > 0,
                        o = i.to < n - 1;
                      if (l) {
                        let n = t[i.from - 1],
                          l = t[i.from],
                          o = n.radius - l.radius,
                          s = o > 1e-9 ? Math.max(0, Math.min(1, (n.radius - e) / o)) : 1;
                        r.push(C(n, l, s));
                      }
                      for (let e = i.from; e <= i.to; e++) r.push(t[e]);
                      if (o) {
                        let n = t[i.to],
                          l = t[i.to + 1],
                          o = l.radius - n.radius,
                          s = o > 1e-9 ? Math.max(0, Math.min(1, (e - n.radius) / o)) : 0;
                        r.push(C(n, l, s));
                      }
                      a.push({ from: i.from, to: i.to, cutStart: l, cutEnd: o, points: r });
                    }
                    return a;
                  })(
                    (function (t) {
                      let e = [],
                        n = 0;
                      for (let r = 0; r < t.path.length; r++) {
                        var i;
                        let l = t.path[r];
                        (r > 0 && (n += x(t.path[r - 1], l)),
                          e.push({ x: l.x, y: l.y, radius: null != (i = t.radii[r]) ? i : 0, s: n }));
                      }
                      return e;
                    })(n),
                    e,
                  ),
                  r = 0;
                for (let e of t) {
                  let t = e.points.map((t) => ({ ...t })),
                    l = t[0].s;
                  for (let e of t) e.s -= l;
                  let o = t[t.length - 1].s;
                  if (!(o > 0)) continue;
                  r += o;
                  let s = e.cutStart ? u(t[0]) : h(n.a),
                    a = e.cutEnd ? u(t[t.length - 1]) : h(n.b),
                    c = i.length;
                  (i.push({ samples: t, length: o, startNode: s.key, endNode: a.key }),
                    s.ends.push({ piece: c, atStart: !0 }),
                    a.ends.push({ piece: c, atStart: !1 }));
                }
                ((s += r), (a += Math.max(0, n.length - r)));
              }
              return { pieces: i, nodes: r, thinLength: s, wideLength: a };
            })(V, J),
            { chains: K, junctionCount: Q } = (function (t, e) {
              let { pieces: n, nodes: i } = t,
                r = e.scale,
                l = (e.maxJunctionTurnDeg * Math.PI) / 180,
                s = new Map(),
                a = new Map(),
                h = 0;
              for (let t of i.values()) {
                let e = t.ends;
                if (0 === e.length) continue;
                if (1 === e.length) {
                  let n = e[0];
                  a.set(A(n), t.fullDegree <= 1 ? { kind: "leaf" } : { kind: "fill" });
                  continue;
                }
                if (2 === e.length) {
                  (s.set(A(e[0]), e[1]), s.set(A(e[1]), e[0]));
                  continue;
                }
                h++;
                let i = Math.max(1.5 * t.radius, 0.3 * r),
                  o = e.map((t) =>
                    (function (t, e, n) {
                      let i = t.samples,
                        r = e ? i[0] : i[i.length - 1],
                        l = e ? i[i.length - 1] : i[0];
                      if (e) {
                        for (let t of i)
                          if (t.s >= n) {
                            l = t;
                            break;
                          }
                      } else
                        for (let e = i.length - 1; e >= 0; e--) {
                          let r = i[e];
                          if (t.length - r.s >= n) {
                            l = r;
                            break;
                          }
                        }
                      let o = x(r, l);
                      return o > 0 ? { x: (l.x - r.x) / o, y: (l.y - r.y) / o } : { x: 1, y: 0 };
                    })(n[t.piece], t.atStart, i),
                  ),
                  u = [];
                for (let t = 0; t < e.length; t++)
                  for (let n = t + 1; n < e.length; n++) {
                    let e = -(o[t].x * o[n].x + o[t].y * o[n].y);
                    u.push({ i: t, j: n, deviation: Math.acos(Math.max(-1, Math.min(1, e))) });
                  }
                u.sort((t, e) => t.deviation - e.deviation);
                let c = new Set();
                for (let t of u) {
                  if (t.deviation > l) break;
                  c.has(t.i) ||
                    c.has(t.j) ||
                    (c.add(t.i), c.add(t.j), s.set(A(e[t.i]), e[t.j]), s.set(A(e[t.j]), e[t.i]));
                }
                let f = -1;
                if (0 === c.size) {
                  let t = -1;
                  e.forEach((e, i) => {
                    let r = n[e.piece].length;
                    r > t && ((t = r), (f = i));
                  });
                }
                e.forEach((e, n) => {
                  c.has(n) ||
                    a.set(
                      A(e),
                      n === f
                        ? { kind: "through", extend: 0.8 * t.radius }
                        : { kind: "junction", radius: t.radius },
                    );
                });
              }
              let u = [],
                c = new Set(),
                f = (t) => {
                  let e = n[t.piece];
                  return i.get(t.atStart ? e.startNode : e.endNode);
                },
                d = (t) => {
                  let e = [],
                    i = [],
                    r = t,
                    l = t,
                    o = !1;
                  for (;;) {
                    let t = n[r.piece];
                    if (c.has(r.piece)) {
                      o = !0;
                      break;
                    }
                    (c.add(r.piece),
                      (function (t, e) {
                        let n = t.length > 0 ? t[t.length - 1].s : 0;
                        for (let i = 0; i < e.length; i++) {
                          let r = e[i];
                          (0 === i && t.length > 0 && 1e-9 > x(t[t.length - 1], r)) ||
                            t.push({ x: r.x, y: r.y, radius: r.radius, s: n + r.s });
                        }
                      })(
                        e,
                        (function (t, e) {
                          if (e) return t.samples;
                          let n = [];
                          for (let e = t.samples.length - 1; e >= 0; e--) {
                            let i = t.samples[e];
                            n.push({ x: i.x, y: i.y, radius: i.radius, s: t.length - i.s });
                          }
                          return n;
                        })(t, r.atStart),
                      ));
                    let a = { piece: r.piece, atStart: !r.atStart };
                    l = a;
                    let h = s.get(A(a));
                    if (!h) break;
                    let u = f(a);
                    (u.ends.length >= 3 && i.push({ s: e[e.length - 1].s, radius: u.radius }), (r = h));
                  }
                  return { samples: e, junctions: i, last: l, closed: o };
                };
              for (let t = 0; t < n.length; t++)
                for (let e of [!0, !1]) {
                  var p, g;
                  let n = { piece: t, atStart: e };
                  if (s.has(A(n)) || c.has(t)) continue;
                  let { samples: i, junctions: r, last: l } = d(n),
                    o = i.length > 0 ? i[i.length - 1].s : 0;
                  o > 0 &&
                    u.push({
                      samples: i,
                      length: o,
                      start: null != (p = a.get(A(n))) ? p : { kind: "leaf" },
                      end: null != (g = a.get(A(l))) ? g : { kind: "leaf" },
                      junctions: r,
                    });
                }
              for (let t = 0; t < n.length; t++) {
                if (c.has(t)) continue;
                let n = d({ piece: t, atStart: !0 }),
                  i = n.junctions,
                  l =
                    n.samples.length > 1 && 1e-6 > x(n.samples[0], n.samples[n.samples.length - 1])
                      ? n.samples.slice(0, -1)
                      : n.samples;
                if ((l.length > 1 ? l[l.length - 1].s : 0) > 0)
                  for (let t of (function (t, e, n, i) {
                    var r, l;
                    let s = t[0],
                      a = [...t, { ...s, s: t[t.length - 1].s + x(t[t.length - 1], s) }],
                      h = a[a.length - 1].s;
                    if (!(h > 0)) return [];
                    let u = Math.max(0.1 * n, Math.min(0.25 * n, h / 32)),
                      c = (0, o.AD)(T(a), u),
                      f = R(c, n, !0),
                      d = (12 * Math.PI) / 180,
                      p = c.length - 1,
                      g = (i * Math.PI) / 180,
                      m = [],
                      y = 0;
                    for (; y < p && f[y] >= g;) y++;
                    for (let t = 0; t < p; t++) {
                      let e = (y + t) % p;
                      if (f[e] < g) continue;
                      let n = e,
                        i = t;
                      for (; i < p && f[(y + i) % p] >= g;) {
                        let t = (y + i) % p;
                        (f[t] > f[n] && (n = t), i++);
                      }
                      (m.push(n), (t = i));
                    }
                    if (m.length >= 2) {
                      let t = (t, e) => {
                          let n = Math.abs(t - e) % h;
                          return Math.min(n, h - n);
                        },
                        n = m.reduce((t, e) => (f[e] > f[t] ? e : t)),
                        i = m
                          .filter((t) => t !== n)
                          .reduce((e, i) => (t(c[i].s, c[n].s) > t(c[e].s, c[n].s) ? i : e));
                      return I(a, h, c[n].s, c[i].s, e, { kind: "corner" });
                    }
                    let M = [],
                      v = -1;
                    for (let t = 0; t < p; t++) {
                      let e = f[t] < d;
                      (e && v < 0 && (v = t),
                        !e &&
                          v >= 0 &&
                          (M.push({
                            from: v,
                            to: t - 1,
                            length: c[t - 1].s - c[v].s,
                            mid: (c[t - 1].s + c[v].s) / 2,
                          }),
                          (v = -1)));
                    }
                    if (v >= 0) {
                      let t = M.length > 0 && 0 === M[0].from ? M.shift() : void 0,
                        e = t ? c[t.to].s + h : c[p - 1].s,
                        n = e - c[v].s;
                      M.push({ from: v, to: t ? t.to : p - 1, length: n, mid: ((c[v].s + e) / 2) % h });
                    }
                    M.sort((t, e) => e.length - t.length);
                    let w = null != (l = null == (r = M[0]) ? void 0 : r.mid) ? l : 0,
                      b = M.find(
                        (t) =>
                          ((t, e) => {
                            let n = Math.abs(t - e) % h;
                            return Math.min(n, h - n);
                          })(t.mid, w) >=
                          0.25 * h,
                      ),
                      P = b ? b.mid : (w + h / 2) % h;
                    return I(a, h, w, P, e, { kind: "loop" });
                  })(l, i, r, e.cornerSplitDeg))
                    u.push(t);
              }
              return { chains: u, junctionCount: h };
            })(_, X),
            Z = {},
            $ = (t) => {
              var e;
              Z[t] = (null != (e = Z[t]) ? e : 0) + 1;
            },
            tt = [];
          for (let t of K.flatMap((t) =>
            (function (t, e) {
              let n = (e.cornerSplitDeg * Math.PI) / 180,
                i = e.minStrokeLengthMm * e.scale,
                r = Math.max(0.1 * e.scale, Math.min(0.25 * e.scale, t.length / 16)),
                l = (0, o.AD)(T(t.samples), r);
              if (l.length < 5) return [t];
              let s = R(l, e.scale),
                a = [],
                h = 0;
              for (; h < l.length;) {
                if (s[h] < n) {
                  h++;
                  continue;
                }
                let t = h,
                  e = h;
                for (; e < l.length && s[e] >= n;) (s[e] > s[t] && (t = e), e++);
                (a.push(t), (h = e));
              }
              if (0 === a.length) return [t];
              let u = [],
                c = 0,
                f = t.start,
                d = [];
              for (let e of a) {
                let n = l[e].s,
                  r = l[c].s;
                if (n - r < i || t.length - n < i) continue;
                d.push(e);
                let o = l.slice(c, e + 1).map((t) => ({ ...t, s: t.s - r }));
                (u.push({
                  samples: o,
                  length: o[o.length - 1].s,
                  start: f,
                  end: { kind: "corner" },
                  junctions: t.junctions
                    .filter((t) => t.s >= r && t.s <= n)
                    .map((t) => ({ s: t.s - r, radius: t.radius })),
                }),
                  (c = e),
                  (f = { kind: "corner" }));
              }
              if (0 === d.length) return [t];
              let p = l[c].s,
                g = l.slice(c).map((t) => ({ ...t, s: t.s - p }));
              return (
                u.push({
                  samples: g,
                  length: g[g.length - 1].s,
                  start: f,
                  end: t.end,
                  junctions: t.junctions.filter((t) => t.s >= p).map((t) => ({ s: t.s - p, radius: t.radius })),
                }),
                u
              );
            })(t, X),
          ).sort((t, e) => e.length - t.length)) {
            if (tt.length >= X.maxStrokes) {
              $("too-many");
              continue;
            }
            let e = (function (t, e, n) {
              let i = n.scale,
                r = (n.maxWidthMm * i) / 2,
                l = n.minStrokeLengthMm * i,
                s = Math.max(0.05 * i, Math.min(0.25 * i, t.length / 12)),
                a = (0, o.AD)(T(t.samples), s),
                h = a[a.length - 1].s,
                u = t.start,
                c = t.end,
                f = a.map((t) => t.radius).sort((t, e) => t - e),
                d = f[Math.floor(f.length / 2)],
                p = Math.max(1.8 * d, d + 0.3 * i),
                g = 0;
              for (; g < a.length - 1 && a[g].radius > p;) g++;
              let m = a.length - 1;
              for (; m > g && a[m].radius > p;) m--;
              let y = 0,
                M = 0;
              if (
                (g > 0 && "junction" !== t.start.kind && ((y = a[g].s), (u = { kind: "fill" })),
                m < a.length - 1 && "junction" !== t.end.kind && ((M = h - a[m].s), (c = { kind: "fill" })),
                (y = Math.min(y, h / 3)),
                (M = Math.min(M, h / 3)),
                y > 0 || M > 0)
              ) {
                if ((a = E(a, y, h - M)).length < 2) return null;
                h = a[a.length - 1].s;
              }
              if (h < l) return null;
              let v = t.junctions.map((t) => ({ s: t.s - y, radius: t.radius }));
              ("junction" === u.kind && v.push({ s: 0, radius: u.radius }),
                "junction" === c.kind && v.push({ s: h, radius: c.radius }));
              let w = () => {
                  let t = 0;
                  for (let e = 0; e < a.length; e++)
                    (e > 0 && (t += x(a[e - 1], a[e])), (a[e] = { ...a[e], s: t }));
                  h = a[a.length - 1].s;
                },
                S = (t, n) => {
                  "corner" === n.kind &&
                    ((t) => {
                      let e = Math.min(1.3 * Math.max(d, 0.05 * i), h / 3),
                        n = t ? E(a, e, h) : E(a, 0, h - e);
                      if (!(n.length < 2) && ((a = n), w(), t)) for (let t of v) t.s -= e;
                    })(t);
                  let l = a.length,
                    o = t ? a[0] : a[l - 1],
                    u = Math.max(d, 0.1 * i),
                    c = t ? a[Math.min(l - 1, k(a, u))] : a[Math.max(0, k(a, h - u) - 1)],
                    f = x(o, c);
                  if (!(f > 0)) return;
                  let p = { x: (o.x - c.x) / f, y: (o.y - c.y) / f },
                    g = ((t, n, l, o) => {
                      let s = Math.max(4 * n, 2 * i),
                        a = b(l, o, e, s),
                        h = a < s || P(l, e) ? a : 0,
                        u = Math.max(0, h - Math.min(0.05 * i, 0.02 * h));
                      switch (t.kind) {
                        case "leaf":
                          return Math.min(u, Math.max(3 * n, +i));
                        case "fill":
                          return Math.min(u, 0.8 * i, r);
                        case "through":
                          return Math.min(u, t.extend);
                        case "loop":
                          return Math.min(u, n);
                        case "corner":
                          return Math.min(u, 3.6 * n);
                        case "junction":
                          return Math.min(u, 0.5 * t.radius);
                      }
                    })(n, "corner" === n.kind ? d : o.radius, o, p);
                  if (!(g > 1e-6)) return;
                  let m = Math.max(1, Math.ceil(g / s)),
                    y = [];
                  for (let t = 1; t <= m; t++) {
                    let e = (g * t) / m;
                    y.push({ x: o.x + p.x * e, y: o.y + p.y * e, radius: o.radius, s: 0 });
                  }
                  if (((a = t ? [...y.reverse(), ...a] : [...a, ...y]), w(), t)) for (let t of v) t.s += g;
                };
              (S(!1, c), S(!0, u));
              let C = a.map((t) => v.some((e) => Math.abs(t.s - e.s) < 1.5 * e.radius)),
                A = a.map((t) => t.radius);
              if (C.some(Boolean)) {
                let t = a.length,
                  e = 0;
                for (; e < t;) {
                  if (!C[e]) {
                    e++;
                    continue;
                  }
                  let n = e;
                  for (; n < t && C[n];) n++;
                  let i = e > 0 ? A[e - 1] : void 0,
                    r = n < t ? A[n] : void 0;
                  for (let t = e; t < n; t++)
                    if (void 0 !== i && void 0 !== r) {
                      let l = (a[t].s - a[e - 1].s) / Math.max(a[n].s - a[e - 1].s, 1e-9);
                      A[t] = i + (r - i) * l;
                    } else
                      void 0 !== i
                        ? (A[t] = i)
                        : void 0 !== r
                          ? (A[t] = r)
                          : (A[t] = Math.min(...a.map((t) => t.radius)));
                  e = n;
                }
              }
              return { samples: a, length: h, base: A, junctions: v, ends: [u.kind, c.kind] };
            })(t, H, X);
            if (!e) {
              $("too-short");
              continue;
            }
            let n = (function (t, e, n) {
              let i = n.scale,
                r = (n.maxWidthMm * i) / 2,
                { samples: l, length: s, base: a, ends: h } = t,
                u = (t, n, l, o) => {
                  let s = b(t, n, e, 3 * r),
                    a = 1.25 * l + 0.03 * i,
                    h = o ? 2.5 * l + 0.03 * i : a,
                    u = s <= Math.max(a, h) ? s : l;
                  return Math.max((u = Math.min(u, r)), 0.03 * i);
                },
                c = (e) => {
                  let {
                      center: n,
                      normal: i,
                      base: r,
                    } = ((t) => {
                      let e = Math.max(
                          1,
                          Math.min(
                            l.length - 1,
                            ((t) => {
                              let e = 0,
                                n = l.length - 1;
                              for (; e < n;) {
                                let i = (e + n) >> 1;
                                l[i].s < t ? (e = i + 1) : (n = i);
                              }
                              return e;
                            })(t),
                          ),
                        ),
                        n = l[e - 1],
                        i = l[e],
                        r = i.s - n.s,
                        o = r > 0 ? Math.max(0, Math.min(1, (t - n.s) / r)) : 0,
                        s = l[Math.max(0, e - 2)],
                        h = l[Math.min(l.length - 1, e + 1)],
                        u = x(s, h),
                        c = u > 0 ? { x: (h.x - s.x) / u, y: (h.y - s.y) / u } : { x: 1, y: 0 };
                      return {
                        center: { x: n.x + (i.x - n.x) * o, y: n.y + (i.y - n.y) * o },
                        normal: { x: -c.y, y: c.x },
                        base: a[e - 1] + (a[e] - a[e - 1]) * o,
                      };
                    })(e),
                    o = !t.junctions.some((t) => Math.abs(e - t.s) < 1.5 * t.radius),
                    s = u(n, i, r, o),
                    h = u(n, { x: -i.x, y: -i.y }, r, o);
                  return {
                    s: e,
                    center: n,
                    left: { x: n.x + i.x * s, y: n.y + i.y * s },
                    right: { x: n.x - i.x * h, y: n.y - i.y * h },
                  };
                },
                f = n.minSpacingMm * i,
                p = n.maxSpacingMm * i,
                g = (n.maxTurnPerStationDeg * Math.PI) / 180,
                m = Math.min(0.15 * i, 0.3 * Math.max(l[0].radius, l[l.length - 1].radius), s / 8),
                v = (0, d.y)(
                  l.map((t) => ({ x: t.x, y: t.y, radius: t.radius, s: t.s })),
                  s,
                  f,
                  p,
                  g,
                  n.maxStationsPerStroke,
                  m,
                );
              if (v.length < 2) return null;
              let w = v.map(c),
                P = n.railToleranceMm * i,
                S = (t, e, n) => {
                  let i = n.x - e.x,
                    r = n.y - e.y,
                    l = i * i + r * r,
                    o = l > 0 ? Math.max(0, Math.min(1, ((t.x - e.x) * i + (t.y - e.y) * r) / l)) : 0;
                  return Math.hypot(t.x - (e.x + i * o), t.y - (e.y + r * o));
                };
              for (let t = 0; t < 4 && w.length < n.maxStationsPerStroke; t++) {
                let t = [w[0]],
                  e = !1;
                for (let i = 1; i < w.length; i++) {
                  let r = w[i - 1],
                    l = w[i];
                  if (l.s - r.s > 1.2 * f && t.length + (w.length - i) < n.maxStationsPerStroke) {
                    let n = c((r.s + l.s) / 2);
                    (S(n.left, r.left, l.left) > P || S(n.right, r.right, l.right) > P) &&
                      (t.push(n), (e = !0));
                  }
                  t.push(l);
                }
                if (((w = t), !e)) break;
              }
              w = (function (t, e, n, i) {
                if (t.length < 2) return t;
                let r = 0.005 * i,
                  l = (function (t) {
                    let e = (t, e) => "".concat(t, ",").concat(e),
                      n = new Map();
                    for (let i of t) n.set(e(i.bx, i.by), i);
                    let i = [];
                    for (let r of t) {
                      let t = n.get(e(r.ax, r.ay));
                      if (!t) continue;
                      let l = { x: t.ax, y: t.ay },
                        o = { x: r.ax, y: r.ay },
                        s = { x: r.bx, y: r.by },
                        a = x(l, o),
                        h = x(o, s);
                      if (!(a > 0) || !(h > 0)) continue;
                      let u = ((o.x - l.x) * (s.y - o.y) - (o.y - l.y) * (s.x - o.x)) / (a * h),
                        c = ((o.x - l.x) * (s.x - o.x) + (o.y - l.y) * (s.y - o.y)) / (a * h);
                      i.push({ point: o, previous: l, next: s, turn: Math.abs(Math.atan2(u, c)) });
                    }
                    return i;
                  })(e),
                  o = (t, e, n, i) => ({
                    s: t,
                    center: { x: (e.x + n.x) / 2, y: (e.y + n.y) / 2 },
                    left: i ? e : n,
                    right: i ? n : e,
                  }),
                  s = [t[0]],
                  a = 1;
                for (; a < t.length;) {
                  let h = s[s.length - 1],
                    u = t[a],
                    c = N(h, u);
                  if (!c) {
                    (s.push(u), a++);
                    continue;
                  }
                  let f = a;
                  for (; f + 1 < t.length && (L(t[f], t[f + 1]) || L(h, t[f + 1]));) f++;
                  let d = x(c, h.left) + x(c, u.left) < x(c, h.right) + x(c, u.right),
                    p = (t) => (d ? t.right : t.left),
                    g = (function (t, e, n, i) {
                      let r,
                        l = e;
                      for (let e of n) {
                        if (e.turn < O) continue;
                        let n = x(t, e.point);
                        if (
                          !(n > 0) ||
                          n >= l ||
                          (function (t, e, n, i) {
                            let r = (t, e, n, i) => t * i - e * n,
                              l = n.x - e.x,
                              o = n.y - e.y,
                              s = i.x - e.x,
                              a = i.y - e.y,
                              h = t.x - e.x,
                              u = t.y - e.y,
                              c = r(l, o, s, a);
                            return r(l, o, h, u) * c >= 0 && -(r(s, a, h, u) * c) >= 0;
                          })(t, e.point, e.previous, e.next)
                        )
                          continue;
                        let o = { x: (e.point.x - t.x) / n, y: (e.point.y - t.y) / n };
                        b(t, o, i, n) < n - 1e-6 || ((r = e), (l = n));
                      }
                      return null == r ? void 0 : r.point;
                    })(c, Math.max(x(h.left, h.right), x(t[f].left, t[f].right)), l, e),
                    m = g
                      ? (() => {
                          let t = x(g, c);
                          return { x: g.x + ((c.x - g.x) / t) * r, y: g.y + ((c.y - g.y) / t) * r };
                        })()
                      : (function (t, e, n, i, r) {
                          let l = x(t, e),
                            o = x(t, n);
                          if (!(l > 0) || !(o > 0)) return t;
                          let s = (e.x - t.x) / l + (n.x - t.x) / o,
                            a = (e.y - t.y) / l + (n.y - t.y) / o,
                            h = Math.hypot(s, a);
                          if (h < 1e-6) return t;
                          let u = { x: -s / h, y: -a / h },
                            c = Math.max(l, o),
                            f = b(t, u, i, c);
                          return !(f < c) || f <= r ? t : { x: t.x + u.x * (f - r), y: t.y + u.y * (f - r) };
                        })(c, p(h), p(t[f]), e, r),
                    y = (t) => o(t.s, m, p(t), d),
                    v = [];
                  for (; s.length > 1 && L(s[s.length - 2], y(s[s.length - 1]));) v.unshift(s.pop());
                  for (; f + 1 < t.length && L(t[f + 1], y(t[f]));) f++;
                  let w = s[s.length - 1],
                    P = t[f],
                    S = p(w),
                    C = p(P),
                    A = x(m, S),
                    I = x(m, C),
                    T = Math.atan2(S.y - m.y, S.x - m.x),
                    k = M(Math.atan2(C.y - m.y, C.x - m.x) - T);
                  if (!(A > 4 * r && I > 4 * r) || Math.abs(k) > (160 * Math.PI) / 180) {
                    s.push(...v);
                    for (let e = a; e <= f; e++) s.push(t[e]);
                    a = f + 1;
                    continue;
                  }
                  let R = 1.5 * Math.max(A, I) + 0.03 * i,
                    E = Math.sign(k) || 1,
                    F = [];
                  for (let t of l) {
                    let n = x(m, t.point);
                    if (!(n > 4 * r) || n > R) continue;
                    let i = M(Math.atan2(t.point.y - m.y, t.point.x - m.x) - T) * E;
                    if (i <= (Math.PI / 180) * 0.5 || i >= Math.abs(k) - (Math.PI / 180) * 0.5) continue;
                    let l = { x: (t.point.x - m.x) / n, y: (t.point.y - m.y) / n };
                    b(m, l, e, n) < n - 1e-6 || F.push({ offset: i, reach: n });
                  }
                  F.sort((t, e) => t.offset - e.offset);
                  let D = [
                    { offset: 0, reach: A },
                    ...F.filter((t, e) => 0 === e || t.offset - F[e - 1].offset > (Math.PI / 180) * 0.5),
                    { offset: Math.abs(k), reach: I },
                  ];
                  s[s.length - 1] = o(w.s, m, S, d);
                  let G = (t, e) => {
                    let n = T + E * t,
                      i = { x: Math.cos(n), y: Math.sin(n) },
                      l = { x: m.x + i.x * r, y: m.y + i.y * r },
                      a = { x: m.x + i.x * e, y: m.y + i.y * e };
                    s.push(o(w.s + (P.s - w.s) * (t / Math.abs(k)), l, a, d));
                  };
                  for (let t = 1; t < D.length; t++) {
                    let i = D[t - 1],
                      r = D[t],
                      l = Math.max(1, Math.ceil((r.offset - i.offset) / n));
                    for (let t = 1; t < l; t++) {
                      let n = t / l,
                        o = i.offset + (r.offset - i.offset) * n,
                        s = T + E * o,
                        a = b(m, { x: Math.cos(s), y: Math.sin(s) }, e, R);
                      G(o, a < R ? a : i.reach + (r.reach - i.reach) * n);
                    }
                    t < D.length - 1 && G(r.offset, r.reach);
                  }
                  let B = { x: (C.x - m.x) / I, y: (C.y - m.y) / I };
                  (s.push(o(P.s, { x: m.x + B.x * r, y: m.y + B.y * r }, C, d)), (a = f + 1));
                }
                return s;
              })(w, e, g, i);
              for (let t = 0; t < w.length; t++) {
                let t = !1;
                for (let e = 1; e < w.length; e++) {
                  let n = w[e - 1];
                  if (L(n, w[e])) {
                    (w.splice(e === w.length - 1 ? e - 1 : e, 1), (t = !0));
                    break;
                  }
                }
                if (!t) break;
              }
              if (w.length < 2) return null;
              let C = w.map((t) => t.left),
                A = w.map((t) => t.right),
                I = F(C, A);
              if (!I) return null;
              let { meanWidth: T, maxWidth: k, length: R } = I,
                E = [...C, ...A.slice().reverse()],
                D = T < n.runMaxWidthMm * i ? "run" : "satin",
                G =
                  "run" === D
                    ? (0, o.UA)(
                        l.map((t) => ({ x: t.x, y: t.y })),
                        0.03 * i,
                      ).map((t) => ({ x: t.x, y: t.y }))
                    : w.map((t) => t.center);
              return {
                kind: D,
                ...("run" === D ? { runStyle: y(T / i, n) } : {}),
                left: C,
                right: A,
                centerline: G,
                footprint: E,
                lengthMm: R / i,
                meanWidthMm: T / i,
                maxWidthMm: k / i,
                ends: h,
              };
            })(e, H, X);
            if (!n) {
              $("no-rails");
              continue;
            }
            if (n.lengthMm < X.minStrokeLengthMm) {
              $("too-short");
              continue;
            }
            if (n.meanWidthMm < 0.15) {
              $("too-thin");
              continue;
            }
            tt.push(n);
          }
          let te = (function (t, e) {
            let n = t.map((t) => ("satin" === t.kind ? t : null)),
              i = 0;
            for (let t = 0; t < n.length; t++)
              for (let r = 0; r < n.length && n[t]; r++) {
                if (r === t || !n[r]) continue;
                let l = n[t],
                  o = (function (t, e) {
                    var n;
                    let i = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {},
                      r = null != (n = i.scale) ? n : p.gy,
                      l = Math.min(t.left.length, t.right.length),
                      o = { first: 0, last: l - 1, cutStart: !1, cutEnd: !1 },
                      s = q(t, e, r);
                    if (!s) return o;
                    let { s: a, deep: h } = s;
                    if (!h.some(Boolean)) return o;
                    if (h.every(Boolean)) return null;
                    let u = (t) => {
                        let e = 0;
                        for (let n = 1; n < l; n++) Math.abs(a[n] - t) < Math.abs(a[e] - t) && (e = n);
                        return e;
                      },
                      c = { ...o },
                      f = 0;
                    for (; h[f];) f++;
                    if (f > 0) {
                      let t = s.entryBetween(f, f - 1),
                        e = s.lapAt(f);
                      if (t > e) {
                        let n = t - e;
                        if (((c.cutStart = !0), i.interpolate)) {
                          for (c.first = f; c.first > 0 && a[c.first - 1] >= n;) c.first--;
                          a[c.first] > n && (c.before = s.stationAt(c.first - 1, c.first, n));
                        } else c.first = Math.min(f, u(n));
                      }
                    }
                    let d = l - 1;
                    for (; h[d];) d--;
                    if (d < l - 1) {
                      let t = s.entryBetween(d, d + 1),
                        e = s.lapAt(d);
                      if (a[l - 1] - t > e) {
                        let n = t + e;
                        if (((c.cutEnd = !0), i.interpolate)) {
                          for (c.last = d; c.last < l - 1 && a[c.last + 1] <= n;) c.last++;
                          a[c.last] < n && (c.after = s.stationAt(c.last, c.last + 1, n));
                        } else c.last = Math.max(d, u(n));
                      }
                    }
                    return c;
                  })(l, n[r], { scale: e.scale }),
                  s =
                    o &&
                    (o.cutStart || o.cutEnd
                      ? U(l.left.slice(o.first, o.last + 1), l.right.slice(o.first, o.last + 1), l.ends, e)
                      : l);
                (!s && i++, (n[t] = s));
              }
            let r = (t, n) => {
              var i;
              if (0 === n.size) return t;
              let r = t.left.slice(),
                l = t.right.slice();
              for (let [t, e] of n) ((r[t] = e.left), (l[t] = e.right));
              return null != (i = U(r, l, t.ends, e)) ? i : t;
            };
            for (let t = 0; t < n.length; t++)
              for (let i = t + 1; i < n.length; i++) {
                if (!n[t] || !n[i]) continue;
                let l = (function (t, e) {
                  var n;
                  let i = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {},
                    r = null != (n = i.scale) ? n : p.gy,
                    l = Y(t, e, r),
                    o = Y(e, t, r);
                  return l.size + o.size > 0 ? { a: l, b: o } : null;
                })(n[t], n[i], { scale: e.scale });
                l && ((n[t] = r(n[t], l.a)), (n[i] = r(n[i], l.b)));
              }
            let l = [];
            return (
              t.forEach((t, e) => {
                "satin" !== t.kind ? l.push(t) : n[e] && l.push(n[e]);
              }),
              { strokes: l, dropped: i }
            );
          })(tt, X);
          for (let t = 0; t < te.dropped; t++) $("covered");
          return {
            strokes: te.strokes,
            dropped: Z,
            thinAxisLengthMm: _.thinLength / j,
            wideAxisLengthMm: _.wideLength / j,
            junctionCount: Q,
          };
        })(J, h),
        c = [],
        D = [],
        B = [],
        j = 0;
      for (let t of u.strokes) {
        let e, n;
        if ("satin" === t.kind) {
          c.push({ ...t, stitchCount: 0 });
          continue;
        }
        try {
          ({ stitches: e, validation: n } = th(t.centerline, null != (s = t.runStyle) ? s : "single"));
        } catch (t) {
          ((n = { ok: !1, reason: _(t).reason }), (e = new i.Tv([])));
        }
        if (!n.ok) {
          (j++,
            D.push(
              "run stroke "
                .concat(t.lengthMm.toFixed(1), "mm \xd7 ")
                .concat(t.meanWidthMm.toFixed(2), "mm: ")
                .concat(n.reason),
            ));
          continue;
        }
        for (let n of (c.push({ ...t, stitchCount: e.length }), e.toFloat32Array())) B.push(n);
      }
      let W = new i.Tv(Float32Array.from(B)),
        z = (function (t, e) {
          var n, i;
          let r = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {},
            l = null != (n = r.scale) ? n : p.gy,
            s = [{ shell: v(t.shell), holes: (null != (i = t.holes) ? i : []).map(v) }],
            a = (0, o.Y8)(s);
          if (!(a > 0)) return { remainders: [], strokeFraction: 0, remainderFraction: 0, droppedFraction: 1 };
          let h = e.map((t) => ({ shell: t.footprint, holes: [] })),
            u = [],
            c = s;
          if (h.length > 0)
            try {
              ((u = (0, o.mg)(s, h, "intersection")), (c = (0, o.mg)(s, h, "difference")));
            } catch (t) {
              return { remainders: [], strokeFraction: 0, remainderFraction: 0, droppedFraction: 1 };
            }
          let f = 0.3 * l * l,
            d = 0.2 * l,
            g = [],
            m = 0;
          for (let t of c) {
            let e = (0, o.Y8)([t]);
            if (e < f) continue;
            let n = S(t.shell) + t.holes.reduce((t, e) => t + S(e), 0);
            n <= 0 || e / n < d || (g.push({ shell: t.shell, holes: t.holes, areaMm2: e / (l * l) }), (m += e));
          }
          let y = (0, o.Y8)(u);
          return {
            remainders: g,
            strokeFraction: y / a,
            remainderFraction: m / a,
            droppedFraction: Math.max(0, 1 - (y + m) / a),
          };
        })(J, c, { scale: X });
      if (
        ((e = {
          strokes: c,
          remainders: z.remainders,
          strokeFraction: z.strokeFraction,
          remainderFraction: z.remainderFraction,
          droppedFraction: z.droppedFraction,
          dropped: { ...u.dropped, ...(j > 0 ? { validation: j } : {}) },
          validationErrors: D,
          thinAxisLengthMm: u.thinAxisLengthMm,
          wideAxisLengthMm: u.wideAxisLengthMm,
          junctionCount: u.junctionCount,
        }),
        0 === c.length)
      )
        return {
          stitches: W,
          validation: {
            ok: !1,
            reason: "no stroke kept (".concat(null != (a = D[0]) ? a : "none produced", ")"),
          },
        };
      if (u.dropped["too-many"])
        return {
          stitches: W,
          validation: {
            ok: !1,
            reason: "".concat(u.dropped["too-many"], " stroke(s) over the limit of ").concat(h.maxStrokes),
          },
        };
      if (z.droppedFraction > 0.15)
        return {
          stitches: W,
          validation: {
            ok: !1,
            reason: "".concat(
              (100 * z.droppedFraction).toFixed(0),
              "% of the region is neither stroke nor fill remainder",
            ),
          },
        };
      let V = c.reduce((t, e) => t + e.lengthMm, 0),
        H = V > 0 ? c.reduce((t, e) => t + e.lengthMm * e.meanWidthMm, 0) / V : 0,
        K = Math.max(4, 0.03 * g.areaMm2, (2.5 * H) ** 2),
        Q = Math.max(1.5, (1.5 * H) ** 2),
        Z = z.remainders.filter((t) => t.areaMm2 < Q),
        $ = z.remainders.filter((t) => t.areaMm2 < K),
        tt = $.reduce((t, e) => t + e.areaMm2, 0),
        te = $.filter((t) => t.areaMm2 >= Q),
        tn = Math.max(3, 0.2 * u.junctionCount);
      if (te.length > tn || tt > 0.06 * g.areaMm2)
        return {
          stitches: W,
          validation: {
            ok: !1,
            reason: ""
              .concat($.length, " small fill remainders (")
              .concat(tt.toFixed(1), "mm\xb2) left between the strokes"),
          },
        };
      if (Z.length > 0) {
        let t = Z.reduce((t, e) => t + e.areaMm2, 0) / g.areaMm2;
        ((e.remainders = z.remainders.filter((t) => t.areaMm2 >= Q)),
          (e.remainderFraction = Math.max(0, z.remainderFraction - t)),
          (e.droppedFraction = z.droppedFraction + t));
      }
      return { stitches: W, validation: { ok: !0 } };
    });
  if (n && e) return { plan: { ...ta, kind: "border", attempts: Z, border: e }, stitches: n };
  ta.border = e;
  let r = ts
    ? { stitchClass: "satin", rule: "satin-column", reasons: ["forced border: single column"] }
    : (0, f.U$)(g, tl, { decomposeBorders: !1, pieceOfFill: t.pieceOfFill });
  ((tn = r.stitchClass),
    (ti = r.rule),
    (tr = [...tr, "decomposition rejected", ...r.reasons]),
    (ta.stitchClass = tn),
    (ta.rule = ti),
    (ta.classificationReasons = tr));
}
```

## 24. Tatami: shape ko hisson mein todna

`getCellDecomposition` shape ko chhed ke aas-paas simple hisson mein todta hai. `getCellFillCorners` har hisse ki rows ke sire nikalta hai.

File `6355`, line 4204-4340

```js
getCellDecomposition() {
  let e = this.decomposition,
    t = e.dcel,
    n = new Map(),
    i = new Set();
  return (
    t.halfEdges.forEach((r, l) => {
      let o = t.halfEdges[r.twin];
      if (r.face < 0 || o.face < 0 || r.face === o.face) return;
      let a = Math.min(l, r.twin);
      if (i.has(a)) return;
      i.add(a);
      let s = Math.min(r.face, o.face),
        h = Math.max(r.face, o.face),
        u = "".concat(s, ",").concat(h),
        c = n.get(u);
      (c || ((c = { cellA: s, cellB: h, segments: [] }), n.set(u, c)),
        c.segments.push([e.vertices[r.origin], e.vertices[o.origin]]));
    }),
    {
      faces: e.faces.map((t) => t.map((t) => e.vertices[t])),
      adjacency: e.graph.adjacency.map((e) => e.slice()),
      portals: [...n.values()],
    }
  );
}
getCellFillCorners(e, t, n, i) {
  return (function (e, t, n, i, r) {
    let l = e.map(i.toSweep),
      o = i.toSweep(t),
      a = 1 / 0,
      s = -1 / 0;
    for (let e of l) (e.x < a && (a = e.x), e.x > s && (s = e.x));
    let h = [];
    for (let e = 0; e < n.length; e++) n[e] >= a - r && n[e] <= s + r && h.push({ x: n[e], k: e });
    if (0 === h.length) return [];
    Math.abs(h[0].x - o.x) < Math.abs(h[h.length - 1].x - o.x) && h.reverse();
    let u = [];
    for (let { x: e, k: t } of h) {
      let n = (function (e, t, n) {
        let i = 1 / 0,
          r = -1 / 0;
        for (let l = 0, o = e.length; l < o; l++) {
          let a = e[l],
            s = e[(l + 1) % o],
            h = Math.abs(a.x - t) <= n ? t : a.x,
            u = Math.abs(s.x - t) <= n ? t : s.x;
          if (h !== u && ((h <= t && t < u) || (u <= t && t < h))) {
            let e = a.y + ((t - h) / (u - h)) * (s.y - a.y);
            (e < i && (i = e), e > r && (r = e));
          }
        }
        return r > i ? { lo: i, hi: r } : null;
      })(l, e, r);
      if (!n) continue;
      let i = t % 2 == 0;
      u.push({ x: e, y: i ? n.lo : n.hi }, { x: e, y: i ? n.hi : n.lo });
    }
    return u.map(i.fromSweep);
  })(t, n, this.globalLaneXs(i), this.rot, 1e-9 * this.diag);
}
shouldSplitExitCell() {
  return !0;
}
getExitCellSplitLine(e, t, n, i) {
  if (!this.shouldSplitExitCell()) return null;
  let r = this.rot.toSweep(n),
    l = this.rot.fromSweep({ x: r.x, y: r.y + 1 }),
    o = { x: l.x - n.x, y: l.y - n.y },
    a = Math.hypot(o.x, o.y);
  return a <= Number.EPSILON ? null : ((o.x /= a), (o.y /= a), { origin: n, direction: o, normal: { x: o.y, y: -o.x } });
}
onExitCellSplit(e, t, n, i, r, l) {}
requiresExactTerminalFillEndpoint() {
  return !1;
}
emitsTerminalFillEndpoint() {
  return !1;
}
rowSpacingAtT(e, t) {
  let n = this.rowSpacingMm * t;
  if (!this.gradient) return n;
  let i = this.gradient.endRowSpacingMm * t;
  if (i === n) return n;
  let { gradient: r } = this;
  if ("ramp" === r.mode) {
    let t = Math.max(0, Math.min(1, r.start)),
      l = Math.max(0, Math.min(1, r.end));
    if (t === l) return n;
    let o = Math.min(t, l),
      a = Math.max(t, l),
      s = t < l ? n : i,
      h = t < l ? i : n;
    return e <= o ? s : e >= a ? h : s + ((e - o) / (a - o)) * (h - s);
  }
  let l = Math.max(0, Math.min(1, r.center)),
    o = 0.5 * Math.max(0, Math.min(1, r.plateauWidth)),
    a = Math.max(0, l - o),
    s = Math.min(1, l + o);
  return e >= a && e <= s
    ? n
    : e < a
      ? 0 === a
        ? n
        : i + (e / a) * (n - i)
      : 1 === s
        ? n
        : n + ((e - s) / (1 - s)) * (i - n);
}
gradientSweepBounds() {
  return [this.sweepXMin, this.sweepXMax];
}
spacingAtSweep(e, t) {
  if (!this.gradient) return Math.max(this.rowSpacingMm * t, 0.001);
  let [n, i] = this.gradientSweepBounds(),
    r = i - n,
    l = r > 0 ? Math.max(0, Math.min(1, (e - n) / r)) : 0;
  return Math.max(this.rowSpacingAtT(l, t), 0.001);
}
globalLaneXs(e) {
  let t = [];
  if (this.gradient) {
    let [n, i] = this.gradientSweepBounds(),
      r = n + this.spacingAtSweep(n, e) / 2;
    for (; r <= i;) (t.push(r), (r += this.spacingAtSweep(r, e)));
  } else {
    let n = Math.max(this.rowSpacingMm * e, 0.001),
      i = this.rot.toSweep(this.fillPatternCenterPosition).x;
    for (let e = Math.ceil((this.sweepXMin - i) / n); i + e * n <= this.sweepXMax; e++) t.push(i + e * n);
  }
  return t;
}
snapToBoundary(e) {
  let t = o.Pl.createPoint(new s.xp(e.x, e.y)),
    n = v.N.nearestPoints(this.boundary, t)[0];
  return { x: n.x, y: n.y };
}
```

## 25. Tatami: plan chunna

`getPlan` alag plans banakar compare karta hai, `planScore` unhe number deta hai.

File `6355`, line 4341-4422

```js
getPlan(e) {
  let t,
    n,
    i = this.compensatedRun(e);
  if (i) return i.getPlan(e);
  if (this.planCache && this.planCache.pixelsPerMm === e) return this.planCache.plan;
  if ("endpoint" === this.tour) {
    let t, n, i, h;
    for (let u of [1, -1]) {
      var r, l, o, a, s;
      for (let r = 0; r < 16; r++)
        try {
          i = { side: u, candidate: r };
          let h = this.planTour(e, "endpoint", u, r);
          if (h.unroutable) throw new R.X("Endpoint fill schedule has unroutable travel.");
          (!t ||
            (h.boundaryTravel && t.boundaryTravel
              ? 0 > c(h.boundaryTravel, t.boundaryTravel)
              : (null != (a = null == (l = h.quality) ? void 0 : l.neighborDelay) ? a : 0) <
                (null != (s = null == (o = t.quality) ? void 0 : o.neighborDelay) ? s : 0))) &&
            ((t = h), (n = i));
          break;
        } catch (e) {
          if (e instanceof G) break;
          if (!(e instanceof R.X)) throw e;
          h = e;
        }
      if (t && !(null == (r = t.endpointPlanning) ? void 0 : r.split)) break;
    }
    if (!t) throw h;
    return (
      n !== i && (t = this.planTour(e, "endpoint", n.side, n.candidate)),
      (this.planCache = { pixelsPerMm: e, plan: t }),
      t
    );
  }
  try {
    t = this.planTour(e, "region-walk" === this.tour ? "region-walk" : "dfs");
  } catch (e) {
    if ("peel" !== this.tour || !(e instanceof R.X)) throw e;
    n = e;
  }
  if ("peel" === this.tour)
    try {
      let n = this.planTour(e, "peel");
      (!t ||
        n.unroutable < t.unroutable ||
        (n.unroutable === t.unroutable && this.planScore(n, e) < this.planScore(t, e))) &&
        (t = n);
    } catch (e) {
      if (!(e instanceof R.X)) throw e;
      n = e;
    }
  if (!t) throw n;
  return ((this.planCache = { pixelsPerMm: e, plan: t }), t);
}
planScore(e, t) {
  let n = Math.max(this.rowSpacingMm * t, 0.001),
    i = [],
    r = 0,
    l = 0,
    o = 0,
    a = 0;
  for (let t of e.steps) {
    if ("seal" === t.type) {
      (0, m.u2)(i, t.walls);
      continue;
    }
    if ("fill" !== t.type || !t.path.length) continue;
    for (let e = 1; e + 1 < t.path.length; e += 2) {
      let i = A(t.path[e], t.path[e + 1]);
      ((l += i), i > 10 * n && o++);
    }
    if (++a >= e.fillSequence.length) break;
    let s = t.path[t.path.length - 1];
    i.some((e) => {
      let [t, i] = e;
      return O(s, t, i) <= 2 * n;
    }) && r++;
  }
  return (e.quality ? (0, E.lz)(e.quality) * e.quality.fillWork : 0) + e.travelLength + l + 100 * o * n + 10 * r * n;
}
```

## 26. Tatami: hisson ka order (sabse lamba function)

`planTour` hisson ka order, direction aur beech ka travel tay karta hai.

File `6355`, line 4423-5858

```js
planTour(e, t) {
  let n,
    i,
    r = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : 1,
    l = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : 0;
  var o,
    s,
    h,
    f,
    g,
    p,
    x,
    y,
    M,
    v = this;
  let w = this.rot,
    S = this.diag,
    C = 1e-9 * S,
    P = this.rowSpacingMm * e,
    I = this.underpath && "row-midpoints" === this.travelRouting,
    L = this.getCellDecomposition(),
    N = L.faces.map((e) => e.map((e) => ({ ...e }))),
    X = N.map(V),
    _ = L.adjacency.map((e) => e.slice()),
    U = (e, t) => (e < t ? "".concat(e, ",").concat(t) : "".concat(t, ",").concat(e)),
    Y = new Map();
  for (let e of L.portals) {
    if (!e.segments.length) continue;
    let t = U(e.cellA, e.cellB),
      n = Y.get(t);
    (n || ((n = { segs: [], mid: { x: 0, y: 0 } }), Y.set(t, n)),
      n.segs.push(
        ...e.segments.map((e) => {
          let [t, n] = e;
          return [{ ...t }, { ...n }];
        }),
      ));
  }
  let J = 1e-6 * S;
  for (let e = 0; e < _.length; e++)
    for (let t of _[e]) {
      if (e === t || !N[e] || !N[t]) continue;
      let n = U(e, t);
      if (Y.has(n)) continue;
      let i = (function (e, t, n) {
        let i = [],
          r = e.length,
          l = t.length;
        for (let o = 0; o < r; o++) {
          let a = e[o],
            s = e[(o + 1) % r];
          for (let e = 0; e < l; e++) {
            let r = (function (e, t, n, i, r) {
              let l = A(e, t);
              if (l <= r) return null;
              let o = (t.x - e.x) / l,
                a = (t.y - e.y) / l,
                s = (t) => -(t.x - e.x) * a + (t.y - e.y) * o;
              if (Math.abs(s(n)) > r || Math.abs(s(i)) > r) return null;
              let h = (t) => (t.x - e.x) * o + (t.y - e.y) * a,
                u = h(n),
                c = h(i),
                d = Math.max(0, Math.min(u, c)),
                f = Math.min(l, Math.max(u, c));
              return f - d <= r
                ? null
                : [
                    { x: e.x + d * o, y: e.y + d * a },
                    { x: e.x + f * o, y: e.y + f * a },
                  ];
            })(a, s, t[e], t[(e + 1) % l], n);
            r && i.push(r);
          }
        }
        return i;
      })(N[e], N[t], J);
      if (!i.length) {
        let n = W(N[e], N[t]);
        i.push([n, n]);
      }
      Y.set(n, { segs: i, mid: { x: 0, y: 0 } });
    }
  for (let e of Y.values()) {
    let t = e.segs[0],
      n = -1;
    for (let i of e.segs) {
      let e = A(i[0], i[1]);
      e > n && ((n = e), (t = i));
    }
    e.mid = T(t[0], t[1]);
  }
  let z = (e, t) => (N[e] && N[t] ? W(N[e], N[t]) : X[e]),
    Q = (e, t) => {
      let n = Y.get(U(e, t));
      return n ? n.mid : z(e, t);
    },
    H = (e, t, n) => {
      let i = Y.get(U(e, t));
      if (!i) return z(e, t);
      let r = i.mid,
        l = 1 / 0;
      for (let [e, t] of i.segs) {
        let i = t.x - e.x,
          o = t.y - e.y,
          a = i * i + o * o,
          s = a > 0 ? ((n.x - e.x) * i + (n.y - e.y) * o) / a : 0;
        s = Math.max(0, Math.min(1, s));
        let h = { x: e.x + s * i, y: e.y + s * o },
          u = A(n, h);
        u < l && ((l = u), (r = h));
      }
      return r;
    },
    $ = this.rings.map((e) => e.map((e) => ({ ...e }))),
    K = null,
    Z = () => {
      K && (K.finder.dispose(), (K = null));
    },
    ee = (e) => {
      for (let t = 0; t < N.length; t++) if (k(e, N[t])) return t;
      let t = 0,
        n = 1 / 0;
      for (let i = 0; i < N.length; i++) {
        let r = D(N[i], e).d;
        r < n && ((n = r), (t = i));
      }
      return t;
    },
    et = (e) => {
      for (let t = 0; t < N.length; t++) if (!eD.has(t) && k(e, N[t])) return t;
      let t = -1,
        n = 1 / 0;
      for (let i = 0; i < N.length; i++) {
        if (eD.has(i)) continue;
        let r = D(N[i], e).d;
        r < n && ((n = r), (t = i));
      }
      return t;
    },
    en = this.snapToBoundary(null != (o = this.entry) ? o : X[0]),
    ei = this.snapToBoundary(null != (s = this.exit) ? s : en),
    er = ee(ei),
    el = !1,
    eo = this.getExitCellSplitLine(er, N[er], ei, e);
  if (eo) {
    let n = N[er].map((e) => (e.x - eo.origin.x) * eo.normal.x + (e.y - eo.origin.y) * eo.normal.y);
    "endpoint" === t &&
      -1 === r &&
      (0, m._h)(n) < -P &&
      (0, m._)(n) > P &&
      (eo.normal = { x: -eo.normal.x, y: -eo.normal.y });
    let i = N[er],
      l = i.length,
      o = (e) => (e.x - eo.origin.x) * eo.normal.x + (e.y - eo.origin.y) * eo.normal.y,
      a = (e) => (e.x - eo.origin.x) * eo.direction.x + (e.y - eo.origin.y) * eo.direction.y,
      s = i.map(o),
      h = 1 / 0,
      u = -1 / 0;
    for (let e of s) ((h = Math.min(h, e)), (u = Math.max(u, e)));
    if (-h > P && u > P) {
      let t = 1e-9 * S,
        n = (e) => (Math.abs(s[e]) <= t ? 0 : s[e] < 0 ? -1 : 1),
        r = new Map(),
        h = (e) => {
          let n = r.get(e);
          if (!n) {
            let o = i[e],
              a = i[(e + 1) % l],
              h = s[e],
              u = h / (h - s[(e + 1) % l]);
            (A((n = { x: o.x + u * (a.x - o.x), y: o.y + u * (a.y - o.y) }), ei) <= 10 * t && (n = { ...ei }),
              r.set(e, n));
          }
          return n;
        },
        u = (e) => {
          let t = [];
          for (let r = 0; r < l; r++) {
            let o = n(r),
              a = n((r + 1) % l);
            ((0 === o || o === e) && t.push(i[r]), 0 !== o && 0 !== a && o !== a && t.push(h(r)));
          }
          return t;
        },
        c = u(-1),
        d = u(1),
        f = [...r.values(), ...i.filter((e, t) => 0 === n(t))];
      if ((f.sort((e, t) => a(e) - a(t)), c.length >= 3 && d.length >= 3 && f.length >= 2)) {
        let t = [f[0], f[f.length - 1]],
          n = er,
          i = N.length;
        ((N[er] = c), N.push(d), (X[er] = V(c)), X.push(V(d)));
        let r = [],
          l = [];
        for (let e of _[er]) {
          let t = Y.get(U(er, e));
          0 >= o(t ? t.mid : X[e])
            ? r.push(e)
            : (l.push(e), t && (Y.delete(U(er, e)), Y.set(U(i, e), t)), (_[e] = _[e].map((e) => (e === er ? i : e))));
        }
        (r.push(i),
          l.push(er),
          (_[er] = r),
          _.push(l),
          Y.set(U(er, i), { segs: [t], mid: T(t[0], t[1]) }),
          (el = !0),
          (er = i),
          this.onExitCellSplit(n, i, t, eo, ei, e));
      }
    }
  }
  let ea = ee(en),
    es =
      "region-walk" === t
        ? (0, d.j)(
            N.map((e) => ({ shell: e })),
            [...Y].map((e) => {
              let [t, n] = e,
                [i, r] = t.split(",").map(Number);
              return { a: i, b: r, segments: n.segs };
            }),
            en,
            ei,
            J,
            { entryRegion: ea, exitRegion: er },
          )
        : void 0,
    eh = 0,
    eu = [],
    ec = en,
    ed = 0,
    ef = 0,
    eg = 0,
    ep = function (e, t) {
      let n = arguments.length > 2 && void 0 !== arguments[2] && arguments[2];
      (eu.push({ type: "travel", path: e, found: t, ...(n ? { jump: !0 } : {}) }), (ed += F(e)));
      let i = e[e.length - 1];
      ec = { x: i.x, y: i.y };
    },
    em = (e) => {
      let t = !1;
      for (let n of $) k(e, n) && (t = !t);
      return t;
    },
    ex = 1e-8 * S,
    ey = (e) => {
      for (let t of $) for (let n = 0; n < t.length; n++) if (O(e, t[n], t[(n + 1) % t.length]) <= ex) return !0;
      return !1;
    },
    eM = (e, t, n) => {
      if (n) {
        for (let [i, r] of n) if (j(e, t, i, r, C)) return !1;
      }
      return (
        I ||
        ((e, t) => {
          let n = t.x - e.x,
            i = t.y - e.y,
            r = n * n + i * i;
          if (r <= ex * ex) return em(e) || ey(e);
          let l = Math.sqrt(r),
            o = ex / l,
            a = [0, 1],
            s = (e) => {
              e >= -o && e <= 1 + o && a.push(Math.max(0, Math.min(1, e)));
            };
          for (let t of $)
            for (let a = 0; a < t.length; a++) {
              let h = t[a],
                u = t[(a + 1) % t.length],
                c = u.x - h.x,
                d = u.y - h.y,
                f = h.x - e.x,
                g = h.y - e.y,
                p = n * d - i * c;
              if (Math.abs(p) > ex * (l + Math.hypot(c, d))) {
                let e = (f * d - g * c) / p,
                  t = (f * i - g * n) / p;
                e >= -o && e <= 1 + o && t >= -o && t <= 1 + o && s(e);
              } else
                Math.abs(f * i - g * n) <= ex * l && (s((f * n + g * i) / r), s(((u.x - e.x) * n + (u.y - e.y) * i) / r));
            }
          a.sort((e, t) => e - t);
          let h = [];
          for (let e of a) (0 === h.length || e - h[h.length - 1] > o) && h.push(e);
          for (let t = 0; t + 1 < h.length; t++) {
            if (h[t + 1] - h[t] <= o) continue;
            let r = 0.5 * (h[t] + h[t + 1]),
              l = { x: e.x + r * n, y: e.y + r * i };
            if (!em(l) && !ey(l)) return !1;
          }
          return !0;
        })(e, t)
      );
    },
    ev = (e, t, n) =>
      eM(e, t, n) &&
      ((e, t) => {
        let n = t.x - e.x,
          i = t.y - e.y,
          r = n * n + i * i;
        if (r <= ex * ex) return 0;
        let l = Math.sqrt(r),
          o = 0;
        for (let t of $)
          for (let a = 0; a < t.length; a++) {
            let s = t[a],
              h = t[(a + 1) % t.length],
              u = s.x - e.x,
              c = s.y - e.y,
              d = h.x - e.x,
              f = h.y - e.y;
            if (Math.abs(u * i - c * n) > ex * l || Math.abs(d * i - f * n) > ex * l) continue;
            let g = (u * n + c * i) / r,
              p = (d * n + f * i) / r;
            o = Math.max(o, Math.max(0, Math.min(1, Math.max(g, p)) - Math.max(0, Math.min(g, p))) * l);
          }
        return o;
      })(e, t) <=
        2 * P,
    ew = (e) => {
      let t = 1 / 0;
      for (let n of $) for (let i = 0; i < n.length; i++) t = Math.min(t, O(e, n[i], n[(i + 1) % n.length]));
      return t;
    },
    eb = (t, n, i) => {
      if (em(t) && !ey(t)) return { ...t };
      let r = Math.max(8 * P, 2 * e),
        l = null,
        o = -1 / 0,
        a = 1 / 0;
      for (let e of [r, r / 2, r / 4, P / 2])
        if (!(e <= ex))
          for (let r = 0; r < 32; r++) {
            let s = (2 * Math.PI * r) / 32,
              h = { x: t.x + e * Math.cos(s), y: t.y + e * Math.sin(s) };
            if (!em(h) || ey(h) || !eM(t, h, i)) continue;
            let u = ew(h),
              c = A(h, n);
            (u > o + ex || (Math.abs(u - o) <= ex && c < a)) && ((l = h), (o = u), (a = c));
          }
      return l;
    },
    eS = this.rings.map((e) => e.map((e) => ({ ...e }))),
    eC = 1e-6 * S,
    eP = (e, t) => {
      let n = -1,
        i = -1,
        r = 0,
        l = 0;
      for (let o = 0; o < eS.length; o++) {
        if (n < 0) {
          let t = D(eS[o], e);
          t.d <= eC && ((n = o), (r = t.edge));
        }
        if (i < 0) {
          let e = D(eS[o], t);
          e.d <= eC && ((i = o), (l = e.edge));
        }
      }
      if (n < 0 || n !== i) return null;
      let o = q(eS[n], r, l, e, t);
      return F(o[0]) <= F(o[1]) ? o[0] : o[1];
    },
    eI = (e, t) => {
      let n = eP(e, t);
      return n ? F(n) : A(e, t);
    },
    eL = null,
    eR = eS.map((e) => {
      let t = [0];
      for (let n = 1; n < e.length; n++) t.push(t[n - 1] + A(e[n - 1], e[n]));
      return t;
    }),
    eE = eS.map((e, t) => eR[t][e.length - 1] + A(e[e.length - 1], e[0])),
    eA = new Map(),
    eT = new Map(),
    eN = (t) => {
      let n = eA.get(t);
      if (!n) {
        let i = this.getCellTravelCorners(t, N[t], X[t], e),
          r = this.createMidpointPassage(t, N[t], i, e);
        (r && eT.set(t, r), (n = []));
        for (let e = 0; e + 1 < i.length; e += 2) n.push(T(i[e], i[e + 1]));
        (n.sort((e, t) => w.toSweep(e).x - w.toSweep(t).x), eA.set(t, n));
      }
      return n;
    },
    eF = (e) => N.flatMap((t, n) => (!eD.has(n) && (k(e, t) || D(t, e).d <= ex) ? [n] : [])),
    ek = (e, t, n) => {
      if (1e-12 > A(ec, e)) return;
      if (I) {
        (eN(0),
          ep(
            (0, R.A)(
              {
                rows: eN,
                adjacency: _,
                filled: eD,
                passage: eT.size ? (e, t, n, i, r) => (eN(e), eT.get(e)(t, n, i, r)) : void 0,
                sweep: (e) => w.toSweep(e).x,
                side: (e, t) => (w.toSweep(Q(e, t)).x < w.toSweep(X[e]).x ? -1 : 1),
                portal: Q,
                tolerance: ex,
              },
              ec,
              e,
              eF(ec),
              void 0 === n ? eF(e) : [n],
              (e, n) => eM(e, n, t),
            ),
            !0,
          ));
        return;
      }
      if (!this.underpath) {
        var i;
        let t = null != (i = eP(ec, e)) ? i : null == eL ? void 0 : eL(ec, e);
        (!t && eg++, ep(null != t ? t : [{ ...ec }, { ...e }], !!t, !t));
        return;
      }
      if (ev(ec, e, t)) return void ep([{ ...ec }, { ...e }], !0);
      let r = ((e, t) => {
          let n = 1e-6 * S,
            i = -1,
            r = -1,
            l = 0,
            o = 0;
          for (let a = 0; a < $.length; a++) {
            if (i < 0) {
              let t = D($[a], e);
              t.d <= n && ((i = a), (l = t.edge));
            }
            if (r < 0) {
              let e = D($[a], t);
              e.d <= n && ((r = a), (o = e.edge));
            }
          }
          if (i < 0 || i !== r) return null;
          let a = q($[i], l, o, e, t);
          return F(a[0]) <= F(a[1]) ? a[0] : a[1];
        })(ec, e),
        l = r ? F(r) : 1 / 0;
      if (r && l <= 2 * P) return void ep(r, !0);
      let o = ((e, t) => {
          let n = et(e),
            i = et(t);
          if (n < 0 || i < 0) return null;
          if (K && K.cells.has(n) && K.cells.has(i)) return K.finder;
          let r = ((e, t) => {
            if (e < 0 || t < 0) return null;
            if (e === t) return [e];
            let n = new Map([[e, 0]]),
              i = new Map(),
              r = new Set();
            for (;;) {
              let e = -1,
                o = 1 / 0;
              for (let [t, i] of n) !r.has(t) && i < o && ((o = i), (e = t));
              if (e < 0 || e === t) break;
              for (let t of (r.add(e), _[e])) {
                var l;
                if (eD.has(t) || r.has(t)) continue;
                let a = o + A(X[e], X[t]);
                a < (null != (l = n.get(t)) ? l : 1 / 0) && (n.set(t, a), i.set(t, e));
              }
            }
            if (!n.has(t)) return null;
            let o = [t];
            for (let n = t; n !== e;) {
              let e = i.get(n);
              if (void 0 === e) return null;
              (o.push(e), (n = e));
            }
            return o.reverse();
          })(n, i);
          if (!r) return null;
          let l = new Set(r);
          for (let e of r) for (let t of _[e]) eD.has(t) || l.add(t);
          let o = B(
            [...l].map((e) => N[e]),
            S,
          );
          Z();
          let a = new ((0, b.N)().MedialAxisPathFinder)(o);
          return ((K = { cells: l, finder: a }), a);
        })(ec, e),
        a = o ? o.findPath(ec, e) : { found: !1, path: [] },
        s = a.found && a.path.length >= 2 && a.path.every((e, n) => 0 === n || ev(a.path[n - 1], e, t)),
        h = () => {
          if (!o) return null;
          let n = eb(ec, e, t),
            i = eb(e, ec, t);
          if (!n || !i) return null;
          let r = ev(n, i, t) ? { found: !0, path: [n, i] } : o.findPath(n, i);
          if (!r.found || r.path.length < 2) return null;
          let l = [],
            a = (e) => {
              let t = l[l.length - 1];
              (!t || A(t, e) > ex) && l.push({ ...e });
            };
          for (let e of (a(ec), a(n), r.path)) a(e);
          return (a(i), a(e), l.length >= 2 && l.every((e, n) => 0 === n || ev(l[n - 1], e, t)) ? l : null);
        },
        u = s ? F(a.path) : 1 / 0;
      if (r && s && 2 * l <= u) {
        let e = h();
        ep(null != e ? e : r, !0);
        return;
      }
      if (s) return void ep(a.path, !0);
      let c = h();
      if (c) return void ep(c, !0);
      let d = ((e, t, n) => {
        let i = [{ ...e }, { ...t }];
        for (let e of $) for (let t of e) i.every((e) => A(e, t) > ex) && i.push({ ...t });
        let r = Array(i.length).fill(1 / 0),
          l = Array(i.length).fill(-1),
          o = Array(i.length).fill(!1);
        for (r[0] = 0; ;) {
          let e = -1,
            t = 1 / 0;
          for (let n = 0; n < i.length; n++) !o[n] && r[n] < t && ((e = n), (t = r[n]));
          if (e < 0 || 1 === e) break;
          o[e] = !0;
          for (let a = 0; a < i.length; a++) {
            if (a === e || o[a] || !ev(i[e], i[a], n)) continue;
            let s = t + A(i[e], i[a]);
            s < r[a] && ((r[a] = s), (l[a] = e));
          }
        }
        if (!Number.isFinite(r[1])) return null;
        let a = [];
        for (let e = 1; e >= 0 && (a.push(i[e]), 0 !== e); e = l[e]);
        return a[a.length - 1] === i[0] ? a.reverse() : null;
      })(ec, e, t);
      return d ? void ep(d, !0) : r ? void ep(r, !0) : void (eg++, ep([{ ...ec }, { ...e }], !1));
    },
    eO = (e, t, n) => {
      if (!t.length) return null;
      let i = t[t.length - 1];
      if (1e-12 > A(i, n)) return [i, n];
      let r = N[e],
        l = r.length,
        o = [];
      for (let e = 0; e + 1 < t.length; e++) o.push([t[e], t[e + 1]]);
      let a = (e, t) => {
        for (let [n, i] of o) if (j(e, t, n, i, C)) return !0;
        return !1;
      };
      if (
        !((e, t) => {
          for (let n = 0; n < l; n++) if (j(e, t, r[n], r[(n + 1) % l], C)) return !0;
          return !1;
        })(i, n) &&
        !a(i, n) &&
        ((e, t) => {
          let n = 1e-6 * S;
          for (let i of [0.25, 0.5, 0.75]) {
            let l = { x: e.x + i * (t.x - e.x), y: e.y + i * (t.y - e.y) };
            if (!k(l, r) && D(r, l).d > n) return !1;
          }
          return !0;
        })(i, n)
      )
        return [i, n];
      let s = D(r, i).edge,
        h = D(r, n).edge,
        u = q(r, s, h, i, n),
        c = Math.max(1e-6 * S, 10 * C),
        d = (e) => {
          let n = 0;
          for (let i of t)
            for (let t = 0; t + 1 < e.length; t++) {
              let r = e[t],
                l = e[t + 1],
                o = l.x - r.x,
                a = l.y - r.y,
                s = o * o + a * a,
                h = s > 0 ? ((i.x - r.x) * o + (i.y - r.y) * a) / s : 0;
              if (((h = Math.max(0, Math.min(1, h))), Math.hypot(i.x - (r.x + h * o), i.y - (r.y + h * a)) <= c)) {
                n++;
                break;
              }
            }
          return n;
        };
      u.sort((e, t) => d(e) - d(t) || F(e) - F(t));
      let f = u[0];
      for (let e = 0; e + 1 < f.length; e++) if (a(f[e], f[e + 1])) return null;
      return f;
    },
    eD = new Set(),
    eW = new Set(),
    eq = new Set(),
    ej = (e) => {
      if ((eW.add(e), I && !eN(e).length)) return;
      eD.add(e);
      let t = [];
      for (let n of _[e]) {
        let i = U(e, n);
        if (eq.has(i)) continue;
        eq.add(i);
        let r = Y.get(i);
        if (r) for (let [e, n] of r.segs) t.push([e, n]);
      }
      (eu.push({ type: "seal", cell: e, walls: t }),
        eD.size < N.length &&
          ($ = B(
            N.filter((e, t) => !eD.has(t)),
            S,
          ).map((e) =>
            e.map((e) => {
              let [t, n] = e;
              return { x: t, y: n };
            }),
          )),
        K && K.cells.has(e) && Z());
    },
    eV = new Map(),
    eB = (t, n) => {
      let i = "".concat(t, "|").concat(n.x, ",").concat(n.y),
        r = eV.get(i);
      return (r || ((r = this.getCellFillCorners(t, N[t], n, e)), eV.set(i, r)), r);
    },
    eG = [0, 1, 2, 3],
    eX = new Map(),
    e_ = new WeakMap(),
    eU = this.createFillDirectionEvaluator(e),
    eY = (e, t) => {
      let n = e_.get(t);
      return (n || ((n = eU(e, t)), e_.set(t, n)), n);
    },
    eJ = { directionMismatch: 0, neighborDelay: 0 },
    ez = (e, i, r, l) =>
      "endpoint" !== t && n ? (0, E.lz)(l ? l(e, eY(e, i)) : n.increment(e, eY(e, i), r)) * n.totalWork : 0,
    eQ = new WeakMap(),
    eH = (e, t) => {
      var n;
      let i;
      if (0 === t) return e;
      let r = null == (n = eQ.get(e)) ? void 0 : n.get(t);
      if (r) return r;
      let l = [];
      for (let t = 0; t + 1 < e.length; t += 2) l.push([e[t], e[t + 1]]);
      t >= 2 && l.reverse();
      let o = [];
      for (let [e, n] of l)
        ((this.hasFixedRowPhase || !i ? t % 2 == 1 : A(i, n) < A(i, e)) && ([e, n] = [n, e]), o.push(e, n), (i = n));
      return (eQ.has(e) || eQ.set(e, new Map()), eQ.get(e).set(t, o), o);
    },
    e$ = new WeakMap(),
    eK = (e) => {
      let t = e$.get(e);
      if (t) return t;
      let n = 0,
        i = 0,
        r = 0;
      for (let t = 1; t + 1 < e.length; t += 2) {
        let l = e[t],
          o = e[t + 1],
          a = A(l, o);
        ((n += a), a > 10 * P && r++);
        for (let n = 0; n + 1 < e.length; n += 2) n !== t - 1 && n !== t + 1 && j(l, o, e[n], e[n + 1], C) && i++;
      }
      let l = { length: n, crossings: i, discontinuities: r };
      return (e$.set(e, l), l);
    },
    eZ = [],
    e0 = function (e, t) {
      let i = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : 0,
        r = eB(e, t);
      if ((i && r.length >= 2 && (r = eH(r, i)), eZ.push(e), n)) {
        let t = eY(e, r),
          i = n.increment(e, t, eX);
        ((eJ.directionMismatch += i.directionMismatch), (eJ.neighborDelay += i.neighborDelay), eX.set(e, t));
      }
      if (!r.length) return r;
      if (es && v.underpath && !I) {
        let e = es.travel(
          eh,
          ec,
          r[0],
          !0,
          (e) => e.slice(1).every((t, n) => ev(e[n], t)),
          !1,
          (e, t, n) => {
            let i = es.within(e, t, n);
            if (!i) return [];
            let r = [i[0]];
            for (let t = 1; t < i.length; t++) {
              let n = i[t - 1],
                l = i[t];
              if (!ev(n, l)) {
                let t,
                  i = A(n, l),
                  o = Math.min(P, i / 4);
                for (let r of [1, -1, 0.5, -0.5, 0.25, -0.25]) {
                  let s = {
                    x: (n.x + l.x) / 2 - ((l.y - n.y) / i) * o * r,
                    y: (n.y + l.y) / 2 + ((l.x - n.x) / i) * o * r,
                  };
                  if ([n, l].every((t) => (0, a.gk)({ start: t, end: s }, { shell: N[e] }, J)) && ev(n, s) && ev(s, l)) {
                    t = s;
                    break;
                  }
                }
                if (!t) return [];
                r.push(t);
              }
              r.push(l);
            }
            return [r];
          },
        );
        e ? ep(e, !0) : (eg++, ep([{ ...ec }, r[0]], !1));
      } else ek(r[0], void 0, e);
      return (eu.push({ type: "fill", cell: e, path: r }), (ef += F(r)), (ec = r[r.length - 1]), r);
    },
    e1 = (e) => {
      let t = [];
      for (let n = 0; n + 1 < e.length; n++) t.push([e[n], e[n + 1]]);
      return t;
    },
    e2 = [];
  for (let [e, t] of Y) {
    let n = e.indexOf(",");
    e2.push({ i: Number(e.slice(0, n)), j: Number(e.slice(n + 1)), segs: t.segs });
  }
  if (("endpoint" === t || this.supportsQualityScoring()) && "region-walk" !== t) {
    let e = N.map((e, t) => eY(t, eB(t, ei)).work);
    n = this.createQualityScorer(
      e2
        .filter((t) => e[t.i] > 0 && e[t.j] > 0)
        .map((e) => ({
          a: e.i,
          b: e.j,
          segments: e.segs,
          length: e.segs.reduce((e, t) => {
            let [n, i] = t;
            return e + A(n, i);
          }, 0),
        })),
      e.reduce((e, t) => e + t, 0),
    );
  }
  let e3 = new WeakMap(),
    e5 = (e, t) => {
      let n = e3.get(e);
      return (
        n ||
          ((n = e2.filter((t) =>
            t.segs.some((t) => {
              let [n, i] = t;
              return O(e, n, i) <= 2 * P;
            }),
          )),
          e3.set(e, n)),
        n.some((e) => t.has(e.i) || t.has(e.j))
      );
    };
  if (!this.underpath && eS.length > 1) {
    let e = [],
      t = new Map(),
      n = (n) => {
        let i = "".concat(n.x, ",").concat(n.y),
          r = t.get(i);
        if (void 0 !== r) return r;
        let l = -1,
          o = 0,
          a = 0;
        for (let e = 0; e < eS.length; e++) {
          let t = D(eS[e], n);
          if (t.d <= eC) {
            ((l = e), (o = t.edge), (a = eR[e][t.edge] + A(eS[e][t.edge], n)));
            break;
          }
        }
        return ((r = e.length), e.push({ p: n, ring: l, e: o, s: a }), t.set(i, r), r);
      },
      i = [];
    for (let e = 0; e < N.length; e++) {
      let t = eB(e, ei);
      for (let e = 0; e + 1 < t.length; e += 2) {
        let r = n(t[e]),
          l = n(t[e + 1]);
        i.push([r, l, A(t[e], t[e + 1])]);
      }
    }
    let r = (e, t, n) => {
      let i = eS[e.ring],
        r = i.length;
      if (e.e === t.e) {
        if (n === t.s >= e.s) return [e.p, t.p];
        let l = [e.p];
        if (n) for (let t = 1; t <= r; t++) l.push(i[(e.e + t) % r]);
        else for (let t = 0; t < r; t++) l.push(i[(e.e - t + r) % r]);
        return (l.push(t.p), l);
      }
      let l = [e.p];
      if (n) for (let n = (e.e + 1) % r; (n - 1 + r) % r !== t.e && (l.push(i[n]), !(l.length > r + 2)); n = (n + 1) % r);
      else for (let n = e.e; l.push(i[n]), n !== (t.e + 1) % r && !(l.length > r + 2); n = (n - 1 + r) % r);
      return (l.push(t.p), l);
    };
    eL = (t, l) => {
      let o = n(t),
        a = n(l);
      if (e[o].ring < 0 || e[a].ring < 0) return null;
      let s = e.length,
        h = eS.map(() => []);
      for (let t = 0; t < s; t++) e[t].ring >= 0 && h[e[t].ring].push(t);
      for (let t of h) t.sort((t, n) => e[t].s - e[n].s);
      let u = new Map();
      for (let e of h) e.forEach((e, t) => u.set(e, t));
      let c = Array(s).fill(1 / 0),
        d = Array(s).fill(null),
        f = Array(s).fill(!1);
      for (c[o] = 0; ;) {
        let t = -1,
          n = 1 / 0;
        for (let e = 0; e < s; e++) !f[e] && c[e] < n && ((n = c[e]), (t = e));
        if (t < 0 || t === a) break;
        f[t] = !0;
        let r = e[t];
        if (r.ring >= 0) {
          let n = h[r.ring];
          if (n.length > 1) {
            let i = u.get(t),
              l = eE[r.ring],
              o = n[(i + 1) % n.length],
              a = n[(i - 1 + n.length) % n.length],
              s = (e[o].s - r.s + l) % l,
              h = (r.s - e[a].s + l) % l;
            (c[t] + s < c[o] && ((c[o] = c[t] + s), (d[o] = { id: t, kind: "fwd" })),
              c[t] + h < c[a] && ((c[a] = c[t] + h), (d[a] = { id: t, kind: "bwd" })));
          }
        }
        for (let [e, n, r] of i) {
          let i = e === t ? n : n === t ? e : -1;
          if (i < 0 || f[i]) continue;
          let l = c[t] + r;
          l < c[i] && ((c[i] = l), (d[i] = { id: t, kind: "row" }));
        }
      }
      if (c[a] === 1 / 0) return null;
      let g = [],
        p = a;
      for (; p !== o;) {
        let t = d[p],
          n = e[t.id],
          i = e[p];
        (g.push("row" === t.kind ? [n.p, i.p] : r(n, i, "fwd" === t.kind)), (p = t.id));
      }
      g.reverse();
      let m = [t];
      for (let e of g) for (let t = 1; t < e.length; t++) m.push(e[t]);
      return m;
    };
  }
  let e4 = new WeakMap(),
    e6 = (e, t, n) => {
      let i = e4.get(n);
      i || e4.set(n, (i = new Map()));
      let r = i.get(t);
      if (!r) {
        let l = n[n.length - 1],
          o = H(e, t, l),
          a = eO(e, n, o);
        ((r = { exitAt: o, hopLength: a ? F(a) : A(l, o) }), i.set(t, r));
      }
      return r;
    },
    e8 = function (e, n, i, r, l) {
      let o = arguments.length > 5 && void 0 !== arguments[5] ? arguments[5] : eX,
        a = arguments.length > 6 ? arguments[6] : void 0,
        s = null,
        h = "endpoint" === t || (I && 1 === _[e].filter((e) => !n.has(e)).length) ? [0, 1] : eG;
      for (let u of _[e]) {
        if ((void 0 !== l && u !== l) || (v.underpath && n.has(u))) continue;
        let c = Q(e, u),
          d = eB(e, c);
        for (let [l, f] of d.length >= 2 ? h.map((e) => [eH(d, e), e]) : [[d, 0]]) {
          let h = 0,
            d,
            g = c;
          if (l.length) {
            let r = eK(l);
            h = 1e3 * r.crossings + 10 * r.discontinuities;
            let o = l[l.length - 1];
            if (v.underpath) {
              let r = e6(e, u, l);
              g = r.exitAt;
              let a = r.hopLength;
              (a > C && e5(o, n) && h++, (d = ("endpoint" === t ? 0 : A(i, l[0])) + 3 * a));
            } else ((g = o), (d = eI(i, l[0])));
            d += r.length;
          } else d = A(i, c);
          let p = 1 / 0;
          for (let e of r) p = Math.min(p, v.underpath ? A(g, e) : eI(g, e));
          (p < 1 / 0 && (d += p),
            (d += ez(e, l, o, a)),
            (!s || h < s.bad || (h === s.bad && d < s.cost)) &&
              (s = { nb: u, phase: f, bad: h, cost: d, exitAt: g, entry: l.length ? l[0] : null, direction: eY(e, l) }));
        }
      }
      return s;
    },
    e9 = (e, t, n) => {
      let i = e0(e, Q(e, t), n);
      if (this.underpath && (!I || i.length)) {
        let n = H(e, t, i.length ? i[i.length - 1] : ec),
          r = eO(e, i, n);
        r ? ep(r, !0) : ek(n, e1(i));
      }
      ej(e);
    },
    e7 = () => {
      let e = 0;
      {
        let n = eB(er, ei);
        if (n.length >= 2) {
          let i = (e) => {
              let n = eK(e),
                i = e[e.length - 1],
                r = eO(er, e, ei),
                l = r ? F(r) : A(i, ei);
              return "endpoint" === t ? l : A(ec, e[0]) + 3 * l + n.length + ez(er, e, eX);
            },
            r = (e) => {
              let n = eK(e),
                i = e[e.length - 1],
                r = eO(er, e, ei),
                l = r ? F(r) : A(i, ei);
              return 1e3 * n.crossings + 10 * n.discontinuities + ("endpoint" !== t && l > C && e5(i, eD) ? 1 : 0);
            },
            l = 1 / 0,
            o = 1 / 0,
            a = !1;
          for (let s of "endpoint" === t ? [0, 1] : eG) {
            let t = eH(n, s),
              h = A(t[t.length - 1], ei) <= C;
            if (this.requiresExactTerminalFillEndpoint()) {
              if (h && !a) ((a = !0), (l = 1 / 0), (o = 1 / 0));
              else if (!h && a) continue;
            }
            let u = r(t),
              c = i(t);
            (u < l || (u === l && c < o)) && ((e = s), (l = u), (o = c));
          }
        }
      }
      return e;
    },
    te = function () {
      let e = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : e7(),
        t = e0(er, ei, e);
      if (A(ec, ei) >= 1e-12) {
        let e = v.underpath ? eO(er, t, ei) : null;
        e ? ep(e, !0) : ek(ei, e1(t));
      }
    };
  try {
    if (es)
      for (let e of es.visits) {
        if (e.index === er) te();
        else {
          let t = e.next,
            n = e8(e.index, eW, ec, [e.exit], t);
          e9(e.index, t, null != (h = null == n ? void 0 : n.phase) ? h : 0);
        }
        eh++;
      }
    else if ("endpoint" === t) {
      let e = N.map((e, t) => eY(t, eB(t, ei)).work),
        t = (0, u.S)(_, e, n.boundaries, er)[l];
      if (!t) throw new G("No more endpoint-first facet orders.");
      let i = e7(),
        r = null != (f = eH(eB(er, ei), i)[0]) ? f : ei,
        o = new Set([er]),
        a = new Map();
      for (let e = t.length - 2; e >= 0; e--) {
        let n = t[e],
          i = new Set(t.filter((e) => e !== n && !o.has(e))),
          l = e8(n, i, r, [r]);
        if (!l) throw new R.X("Endpoint fill facet has no exit into the unfilled suffix.");
        (a.set(n, l), (r = null != (g = l.entry) ? g : Q(n, l.nb)), o.add(n));
      }
      for (let e of t.slice(0, -1)) {
        let t = a.get(e);
        e9(e, t.nb, t.phase);
      }
      te(i);
    } else if ("peel" === t) {
      let e = N.length,
        t = (e) => {
          let t = new Map(),
            n = new Map(),
            i = new Set(),
            r = 0,
            l = (o, a) => {
              (r++, t.set(o, r), n.set(o, r));
              let s = 0;
              for (let r of _[o])
                e.has(r) &&
                  (t.has(r)
                    ? r !== a && n.set(o, Math.min(n.get(o), t.get(r)))
                    : (s++, l(r, o), n.set(o, Math.min(n.get(o), n.get(r))), a >= 0 && n.get(r) >= t.get(o) && i.add(o)));
              a < 0 && s > 1 && i.add(o);
            },
            o = e.values().next();
          return o.done ? [] : (l(o.value, -1), [...e].filter((e) => t.has(e) && !i.has(e)));
        },
        i = 10 * P,
        r = 0.06 * S,
        l = (e, t, n) => {
          let i = 0;
          for (let r of e2)
            if (n.has(r.i) || n.has(r.j)) {
              for (let [n, l] of r.segs)
                if (j(e, t, n, l, C)) {
                  i++;
                  break;
                }
            }
          return i * r;
        },
        o = [{ filled: new Set(), at: en, cost: 0, order: [], profiles: new Map(), locality: 0, travelCost: 0 }];
      for (let r = 0; r + 1 < e; r++) {
        let r = new Map();
        for (let a of o) {
          let o = null == n ? void 0 : n.prepare(a.profiles),
            s = new Set();
          for (let t = 0; t < e; t++) a.filled.has(t) || s.add(t);
          let h = t(s).filter((e) => e !== er);
          n || h.sort((e, t) => A(a.at, X[e]) - A(a.at, X[t]));
          let u = (n ? h : h.slice(0, 6)).map((e) => ({
            cell: e,
            opt: e8(e, a.filled, a.at, [], void 0, a.profiles, o),
          }));
          for (let { cell: e, opt: t } of (n &&
            u.sort((e, t) => {
              var n, r, l, o, a, s, h, u;
              return (
                (null != (a = null == (n = e.opt) ? void 0 : n.bad) ? a : 0) * i +
                (null != (s = null == (r = e.opt) ? void 0 : r.cost) ? s : 0) -
                ((null != (h = null == (l = t.opt) ? void 0 : l.bad) ? h : 0) * i +
                  (null != (u = null == (o = t.opt) ? void 0 : o.cost) ? u : 0))
              );
            }),
          n
            ? [
                ...new Set([
                  ...u.slice(0, 4),
                  ...[...u].sort((e, t) => A(a.at, X[e.cell]) - A(a.at, X[t.cell])).slice(0, 2),
                ]),
              ]
            : u)) {
            let s = new Set(a.filled);
            s.add(e);
            let h = new Map(a.profiles),
              u = null != (p = null == t ? void 0 : t.direction) ? p : eY(e, eB(e, ei));
            h.set(e, u);
            let c = null == o ? void 0 : o(e, u),
              d = n
                ? [...h]
                    .sort((e, t) => {
                      let [n] = e,
                        [i] = t;
                      return n - i;
                    })
                    .map((e) => {
                      let [t, n] = e;
                      return "".concat(t, ":").concat(n.march, ":").concat(n.phase.toFixed(6));
                    })
                    .join(",") +
                  "|"
                    .concat(null != (x = null == t ? void 0 : t.exitAt.x) ? x : a.at.x, ",")
                    .concat(null != (y = null == t ? void 0 : t.exitAt.y) ? y : a.at.y)
                : [...s].sort((e, t) => e - t).join(","),
              f = a.cost + (t ? t.cost + t.bad * i + (t.entry ? l(a.at, t.entry, a.filled) : 0) : 0),
              g = r.get(d);
            (!g || f < g.cost) &&
              r.set(d, {
                filled: s,
                at: t ? t.exitAt : a.at,
                cost: f,
                order: [...a.order, e],
                profiles: h,
                locality: a.locality + (null != (M = null == c ? void 0 : c.neighborDelay) ? M : 0),
                travelCost: a.travelCost + f - a.cost - (c ? (0, E.lz)(c) * n.totalWork : 0),
              });
          }
        }
        if (r.size) {
          let e = [...r.values()];
          ((o = e.sort((e, t) => e.cost - t.cost).slice(0, 8)),
            n &&
              (o = [
                ...new Set([
                  ...o,
                  ...[...e].sort((e, t) => e.locality - t.locality || e.cost - t.cost).slice(0, 4),
                  ...[...e].sort((e, t) => e.travelCost - t.travelCost).slice(0, 4),
                ]),
              ]));
        }
      }
      let a = o[0].order,
        s = 1 / 0;
      for (let t of o) {
        if (t.order.length !== e - 1) continue;
        let i = eB(er, ei),
          r = i.length
            ? n
              ? Math.min(
                  ...eG.map((e) => {
                    let n = eH(i, e);
                    return A(t.at, n[0]) + A(n[n.length - 1], ei) + ez(er, n, t.profiles);
                  }),
                )
              : A(t.at, i[0]) + A(i[i.length - 1], ei)
            : A(t.at, ei);
        t.cost + r < s && ((s = t.cost + r), (a = t.order));
      }
      if (a.length !== e - 1) {
        let n = new Set(a);
        for (; a.length < e - 1;) {
          let i = new Set();
          for (let t = 0; t < e; t++) n.has(t) || i.add(t);
          let r = t(i).filter((e) => e !== er);
          if (!r.length) break;
          (a.push(r[0]), n.add(r[0]));
        }
      }
      for (let e = 0; e < a.length; e++) {
        let t = a[e],
          n = [];
        if (e + 1 < a.length) n.push(X[a[e + 1]]);
        else {
          let e = eB(er, ei);
          n.push(e.length ? e[0] : ei);
        }
        let i = e8(t, eW, ec, n);
        if (i) e9(t, i.nb, i.phase);
        else {
          let e = _[t].find((e) => !eW.has(e));
          void 0 !== e ? e9(t, e, 0) : (e0(t, ei, 0), ej(t));
        }
      }
      te();
    } else {
      let e = Array(N.length).fill(!1);
      e[er] = !0;
      let t = (e, t) => {
          let n = t >= 0 ? Q(e, t) : ei,
            i = eB(e, n);
          return i.length ? i[0] : n;
        },
        n = (e, t) => {
          let n = eB(e, Q(e, t));
          return n.length ? H(e, t, n[n.length - 1]) : Q(e, t);
        },
        i = (t, n) => {
          if (!_[t].every((t) => e[t] || t === n)) return Q(n, t);
          let i = eB(t, Q(t, n));
          return i.length ? i[0] : Q(n, t);
        },
        r = (e) =>
          e.length <= 1 ? [e] : e.flatMap((t, n) => r([...e.slice(0, n), ...e.slice(n + 1)]).map((e) => [t, ...e])),
        l = (e, l, o) => {
          if (1 === o.length) return o[0];
          let a = o[0],
            s = 1 / 0;
          if (o.length <= 5) {
            let h = t(e, l),
              u = new Map(),
              c = new Map();
            for (let t of o) (u.set(t, i(t, e)), c.set(t, n(t, e)));
            for (let e of r(o)) {
              let t = A(ec, u.get(e[0]));
              for (let n = 0; n + 1 < e.length; n++) t += A(c.get(e[n]), u.get(e[n + 1]));
              (t += A(c.get(e[e.length - 1]), h)) < s && ((s = t), (a = e[0]));
            }
          } else
            for (let t of o) {
              let n = A(ec, Q(e, t));
              n < s && ((s = n), (a = t));
            }
          return a;
        },
        o = [{ cell: er, parent: -1 }];
      for (; o.length;) {
        let { cell: n, parent: r } = o[o.length - 1],
          a = _[n].filter((t) => !e[t]);
        if (a.length) {
          let t = l(n, r, a);
          ((e[t] = !0), o.push({ cell: t, parent: n }));
          continue;
        }
        if ((o.pop(), r >= 0)) {
          let l = o[o.length - 1],
            a = _[r].filter((t) => !e[t]),
            s = a.length ? a.map((e) => i(e, r)) : [t(r, l ? l.parent : -1)],
            h = e8(n, eW, ec, s);
          h ? e9(n, h.nb, h.phase) : e9(n, r, 0);
        } else te();
      }
    }
  } finally {
    Z();
  }
  if (!this.underpath && "endpoint" === t) {
    let e = (function (e) {
      var t;
      let { tolerance: n } = e,
        i = [],
        r = new Map(),
        l = (e) => {
          var t, l;
          let o = Math.floor(e.x / n),
            a = Math.floor(e.y / n);
          for (let l = -1; l <= 1; l++)
            for (let s = -1; s <= 1; s++)
              for (let h of null != (t = r.get("".concat(o + l, ",").concat(a + s))) ? t : [])
                if (Math.hypot(i[h].x - e.x, i[h].y - e.y) <= n) return h;
          let s = i.length,
            h = "".concat(o, ",").concat(a);
          i.push(e);
          let u = null != (l = r.get(h)) ? l : [];
          return (u.push(s), r.set(h, u), s);
        },
        o = l(e.start),
        a = l(e.end);
      for (let t of e.steps) {
        if ("travel" === t.type && (!t.found || t.jump)) return null;
        for (let e of "fill" === t.type ? [t.path[0], t.path.at(-1)] : t.path) e && l(e);
      }
      for (let t of e.rings) for (let e of t) l(e);
      let s = [],
        h = new Map(),
        u = (e, t, n) => {
          if (e === t) return;
          let r = e < t ? "".concat(e, ",").concat(t) : "".concat(t, ",").concat(e),
            l = h.get(r);
          return (
            void 0 === l &&
              ((l = s.length),
              h.set(r, l),
              s.push({ u: e, v: t, ring: n, count: 0, length: Math.hypot(i[e].x - i[t].x, i[e].y - i[t].y) })),
            s[l]
          );
        },
        d = (e, t) => {
          let r = t.x - e.x,
            o = t.y - e.y,
            a = Math.hypot(r, o);
          return a <= n
            ? [l(e)]
            : i
                .flatMap((t, i) => {
                  let l = ((t.x - e.x) * r + (t.y - e.y) * o) / a;
                  return Math.abs((t.x - e.x) * o - (t.y - e.y) * r) / a <= n && l >= -n && l <= a + n
                    ? [{ i, t: l }]
                    : [];
                })
                .sort((e, t) => e.t - t.t || e.i - t.i)
                .map((e) => e.i);
        };
      for (let t of (e.rings.forEach((e, t) =>
        e.forEach((n, i) => {
          let r = d(n, e[(i + 1) % e.length]);
          for (let e = 1; e < r.length; e++) u(r[e - 1], r[e], t);
        }),
      ),
      e.steps))
        if ("fill" === t.type)
          t.path.length &&
            s.push({ u: l(t.path[0]), v: l(t.path[t.path.length - 1]), ring: -1, count: 1, length: 0, fill: t });
        else
          for (let e = 1; e < t.path.length; e++) {
            let n = d(t.path[e - 1], t.path[e]);
            for (let e = 1; e < n.length; e++) {
              let t = u(n[e - 1], n[e], -1);
              t && t.count++;
            }
          }
      let f = i.map(() => []);
      s.forEach((e, t) => {
        (f[e.u].push(t), f[e.v].push(t));
      });
      let g = new Set([o, a]);
      for (let e of s) e.fill && (g.add(e.u), g.add(e.v));
      let p = (e) => {
          let t = new Set([o]),
            n = [o];
          for (let i = 0; i < n.length; i++)
            for (let r of f[n[i]])
              if (e[r]) {
                let e = s[r],
                  l = e.u === n[i] ? e.v : e.u;
                t.has(l) || (t.add(l), n.push(l));
              }
          return [...g].every((e) => t.has(e)) && s.every((n, i) => !e[i] || t.has(n.u));
        },
        m = (e) => i.every((t, n) => f[n].reduce((t, n) => t + e[n], 0) % 2 === Number((n === o) != (n === a))),
        x = s.map((e) => (e.fill ? 1 : e.count ? 1 + ((e.count - 1) % 2) : 0));
      if (!p(x) || !m(x)) return null;
      let y = (e) => {
          let t = 0,
            n = 0,
            i = 0,
            r = 0;
          return (
            s.forEach((l, o) => {
              !l.fill &&
                ((r += l.length * e[o]),
                l.ring >= 0 &&
                  ((t += l.length * e[o]), (n += l.length * Math.max(0, e[o] - 1)), (i = Math.max(i, e[o]))));
            }),
            { boundaryLength: t, repeatedLength: n, maxPasses: i, repeatPenalty: n, travelLength: r }
          );
        },
        M = x,
        v = y(M),
        w = s
          .map((e, t) => t)
          .filter((e) => !s[e].fill)
          .sort(
            (e, t) =>
              (s[e].ring >= 0 ? s[e].length : 0) - (s[t].ring >= 0 ? s[t].length : 0) ||
              s[e].length - s[t].length ||
              e - t,
          ),
        b = (e) => {
          let t = s.map((t) => (t.fill ? 1 : (t.count % 2) ^ Number(e.has(t.ring)))),
            n = i.map((e, t) => t),
            r = (e) => {
              for (; n[e] !== e;) ((n[e] = n[n[e]]), (e = n[e]));
              return e;
            },
            l = (e, t) => {
              n[r(e)] = r(t);
            };
          for (let e of (s.forEach((e, n) => {
            t[n] && l(e.u, e.v);
          }),
          w)) {
            let n = s[e];
            r(n.u) !== r(n.v) && ((t[e] = 2), l(n.u, n.v));
          }
          let o = i.map((e, n) => f[n].filter((e) => t[e]).length),
            a = i.map((e, t) => t).filter((e) => 1 === o[e] && !g.has(e));
          for (let e = 0; e < a.length; e++) {
            let n = a[e];
            if (1 !== o[n] || g.has(n)) continue;
            let i = f[n].find((e) => t[e]);
            if (2 !== t[i] || s[i].fill) continue;
            ((t[i] = 0), o[n]--);
            let r = s[i].u === n ? s[i].v : s[i].u;
            1 != --o[r] || g.has(r) || a.push(r);
          }
          if (!p(t) || !m(t)) return;
          let h = y(t);
          0 > c(h, v) && ((M = t), (v = h));
        },
        S = e.rings.length;
      if (S <= 5)
        for (let e = 0; e < 2 ** S; e++) b(new Set(Array.from({ length: S }, (e, t) => t).filter((t) => e & (1 << t))));
      else {
        b(new Set());
        for (let e = 0; e < S; e++) b(new Set([e]));
        b(new Set(Array.from({ length: S }, (e, t) => t)));
      }
      let C = M.slice(),
        P = i.map(() => 0),
        I = [{ vertex: o, edge: -1 }],
        L = [];
      for (; I.length;) {
        let e = I[I.length - 1].vertex;
        for (; P[e] < f[e].length && !C[f[e][P[e]]];) P[e]++;
        let t = f[e][P[e]];
        void 0 === t ? L.push(I.pop()) : (C[t]--, I.push({ vertex: s[t].u === e ? s[t].v : s[t].u, edge: t }));
      }
      if ((L.reverse(), C.some(Boolean) || (null == (t = L.at(-1)) ? void 0 : t.vertex) !== a)) return null;
      let R = [];
      for (let e = 1; e < L.length; e++) {
        let t = s[L[e].edge],
          n = L[e - 1].vertex,
          r = L[e].vertex;
        if (t.fill) R.push({ ...t.fill, path: n === t.u ? t.fill.path : t.fill.path.slice().reverse() });
        else {
          let e = R[R.length - 1];
          (null == e ? void 0 : e.type) === "travel"
            ? e.path.push(i[r])
            : R.push({ type: "travel", path: [i[n], i[r]], found: !0 });
        }
      }
      return { steps: R, quality: v };
    })({
      steps: eu.filter((e) => "seal" !== e.type),
      rings: eS,
      start: en,
      end: ei,
      tolerance: Math.max(1e-9, 1e-9 * S),
    });
    if (!e) throw new R.X("Boundary travel graph could not preserve the fill and access points.");
    (eu.splice(0, eu.length, ...e.steps),
      (i = e.quality),
      (ed = eu.reduce((e, t) => e + ("travel" === t.type ? F(t.path) : 0), 0)));
    let t = eZ.filter((e) => !eu.some((t) => "fill" === t.type && t.cell === e));
    for (let e of (eZ.splice(0, eZ.length, ...t, ...eu.flatMap((e) => ("fill" === e.type ? [e.cell] : []))),
    eX.clear(),
    (eJ.directionMismatch = eJ.neighborDelay = 0),
    eu))
      if ("fill" === e.type && n) {
        let t = eY(e.cell, e.path),
          i = n.increment(e.cell, t, eX);
        ((eJ.directionMismatch += i.directionMismatch), (eJ.neighborDelay += i.neighborDelay), eX.set(e.cell, t));
      }
  }
  return {
    steps: eu,
    faces: N,
    fillSequence: eZ,
    ...(es ? { regionWalk: es.walk } : {}),
    startCell: ea,
    endCell: er,
    ...("endpoint" === t ? { endpointPlanning: { terminalSide: r, split: el, reverseOrder: eZ.slice().reverse() } } : {}),
    start: en,
    end: ei,
    travelLength: ed,
    fillLength: ef,
    unroutable: eg,
    ...(i ? { boundaryTravel: i } : {}),
    ...(n ? { quality: { ...eJ, fillWork: n.totalWork } } : {}),
  };
}
```

## 27. Tatami: beam search

Ek saath kai order aazmaata hai aur sabse sasta rakhta hai. #26 ise use karta hai.

File `6355`, line 11766-11788

```js
97406: (e, t, n) => {
  "use strict";
  function i(e, t, n, i) {
    let r = arguments.length > 4 && void 0 !== arguments[4] ? arguments[4] : 16,
      l = [{ suffix: new Set([i]), reverse: [i], delay: 0 }];
    for (let i = 1; i < e.length; i++) {
      let i = [];
      for (let r of l) {
        let l = new Set();
        for (let t of r.suffix) for (let n of e[t]) r.suffix.has(n) || l.add(n);
        for (let e of [...l].sort((e, t) => e - t)) {
          let l = r.delay;
          for (let i of n) i.a !== e && i.b !== e && r.suffix.has(i.a) !== r.suffix.has(i.b) && (l += i.length * t[e]);
          i.push({ suffix: new Set([...r.suffix, e]), reverse: [...r.reverse, e], delay: l });
        }
      }
      if (!(l = i.sort((e, t) => e.delay - t.delay).slice(0, r)).length)
        throw Error("Endpoint fill planning requires a connected facet graph.");
    }
    return l.map((e) => e.reverse.slice().reverse());
  }
  n.d(t, { S: () => i });
},
```

## 28. Tatami: chhupa travel

Bina sili rows ke beech se raasta. Pehle Dijkstra se kam se kam doori, phir best-first search.

File `6355`, line 11055-11215

```js
91703: (e, t, n) => {
  "use strict";
  n.d(t, { A: () => o, X: () => i });
  class i extends Error {}
  let r = (e, t) => Math.hypot(e.x - t.x, e.y - t.y);
  class l {
    get length() {
      return this.items.length;
    }
    push(e) {
      let t = this.items.length;
      for (this.items.push(e); t > 0;) {
        let n = (t - 1) >> 1;
        if (!this.before(e, this.items[n])) break;
        ((this.items[t] = this.items[n]), (t = n));
      }
      this.items[t] = e;
    }
    pop() {
      let e = this.items[0],
        t = this.items.pop();
      if (this.items.length) {
        let e = 0;
        for (; 2 * e + 1 < this.items.length;) {
          let n = 2 * e + 1;
          if (
            (n + 1 < this.items.length && this.before(this.items[n + 1], this.items[n]) && n++,
            !this.before(this.items[n], t))
          )
            break;
          ((this.items[e] = this.items[n]), (e = n));
        }
        this.items[e] = t;
      }
      return e;
    }
    constructor(e) {
      ((this.before = e), (this.items = []));
    }
  }
  function o(e, t, n, o, a, s) {
    let h,
      { sweep: u, tolerance: c } = e,
      d = new Set(a.filter((t) => !e.filled.has(t))),
      f = new Map(),
      g = new Map(),
      p = (t, n) => e.side(t, n) * (1 / 0),
      m = (e, t) => {
        let n = r(e, t);
        return 0 === n || s(e, t) ? n : 1 / 0;
      },
      x = [{ cell: -1, previous: -1, from: u(n), point: n, arcs: [], incoming: [], remaining: 0 }],
      y = new Map(),
      M = (e, t, n, i) => {
        let r = "".concat(e, "/").concat(t),
          l = y.get(r);
        return (
          void 0 === l &&
            ((l = x.length),
            x.push({ cell: e, previous: t, from: n, point: i, arcs: [], incoming: [], remaining: 1 / 0 }),
            y.set(r, l)),
          l
        );
      },
      v = [...new Set(o)].filter((t) => !e.filled.has(t)).map((e) => M(e, -1, u(t), t)),
      w = (t, n, i, r) => {
        let l,
          o = x[t];
        if (e.passage) {
          let t = e.passage(o.cell, o.point, i, s, o.previous >= 0 || 0 !== n);
          if (!t) return;
          let r = 0;
          for (let e = 1; e < t.length; e++) r += m(t[e - 1], t[e]);
          l = { points: t, length: r, valid: Number.isFinite(r) };
        } else
          l = ((t, n, i) => {
            let r = "".concat(t, "/").concat(n, "/").concat(i),
              l = g.get(r);
            if (!l) {
              let o = ((t, n, i) => {
                  let r = f.get(t);
                  if ((r || ((r = e.rows(t)), f.set(t, r)), !r.length)) return [];
                  if (n === i && !Number.isFinite(n)) return [n < 0 ? r[0] : r[r.length - 1]];
                  let l = Math.min(n, i),
                    o = Math.max(n, i),
                    a = r.filter((e) => u(e) > l + c && u(e) < o - c);
                  if (!a.length && (!Number.isFinite(n) || !Number.isFinite(i))) {
                    let e = Number.isFinite(n) ? n : i;
                    if (e < u(r[0]) - c) return [r[0]];
                    if (e > u(r[r.length - 1]) + c) return [r[r.length - 1]];
                  }
                  return n > i ? a.reverse() : a;
                })(t, n, i),
                a = 0;
              for (let e = 1; e < o.length; e++) a += m(o[e - 1], o[e]);
              ((l = { points: o, length: a, valid: Number.isFinite(a) }), g.set(r, l));
            }
            return l;
          })(o.cell, o.from, r);
        if (!l.valid) return;
        let a = l.points.length ? m(o.point, l.points[0]) + l.length + m(l.points[l.points.length - 1], i) : m(o.point, i);
        Number.isFinite(a) &&
          (o.arcs.push({ to: n, length: a, points: [...l.points, i] }), x[n].incoming.push({ from: t, length: a }));
      };
    for (let t = 1; t < x.length; t++) {
      let i = x[t];
      if (d.has(i.cell)) {
        w(t, 0, n, u(n));
        continue;
      }
      for (let n of e.adjacency[i.cell]) {
        if (e.filled.has(n) || n === i.previous || n === i.cell) continue;
        let r = e.portal(i.cell, n);
        w(t, M(n, i.cell, p(n, i.cell), r), r, p(i.cell, n));
      }
    }
    let b = new l((e, t) => e.length < t.length);
    for (b.push({ node: 0, length: 0 }); b.length;) {
      let e = b.pop();
      if (e.length === x[e.node].remaining)
        for (let t of x[e.node].incoming) {
          let n = e.length + t.length;
          n >= x[t.from].remaining || ((x[t.from].remaining = n), b.push({ node: t.from, length: n }));
        }
    }
    let S = new l((e, t) => e.bound < t.bound || (e.bound === t.bound && e.length > t.length)),
      C = e.adjacency.map((e, t) => 1n << BigInt(t)),
      P = x.map(() => new Map());
    for (let e of v) {
      if (!Number.isFinite(x[e].remaining)) continue;
      let t = C[x[e].cell];
      (P[e].set(t, 0), S.push({ node: e, visited: t, length: 0, bound: x[e].remaining }));
    }
    for (; S.length;) {
      let e = S.pop();
      if (P[e.node].get(e.visited) === e.length) {
        if (0 === e.node) {
          h = e;
          break;
        }
        for (let t of x[e.node].arcs) {
          var I;
          let n = x[t.to];
          if (!Number.isFinite(n.remaining)) continue;
          let i = 0 === t.to ? 0n : C[n.cell];
          if (e.visited & i) continue;
          let r = e.visited | i,
            l = e.length + t.length;
          l >= (null != (I = P[t.to].get(r)) ? I : 1 / 0) ||
            (P[t.to].set(r, l), S.push({ node: t.to, visited: r, length: l, bound: l + n.remaining, parent: e, arc: t }));
        }
      }
    }
    if (!h) throw new i("BCDFill midpoint travel: no valid unfilled-facet route using row and shared-opening midpoints.");
    let L = [];
    for (let e = h; e.arc; e = e.parent) L.push(e.arc);
    let R = [t];
    for (let e of L.reverse()) for (let t of e.points) 0 !== r(R[R.length - 1], t) && R.push(t);
    return R;
  }
},
```

## 29. Satin underlay: settings se type banana

Setting ka `center`, `contour` ya `zigzag` padh kar engine ke underlay options banata hai.

File `8255`, line 2935-2976

```js
function c(t, e, n) {
  return {
    feathering: e.feathering,
    densityMm: e.density,
    travelLengthMm: t,
    travelToleranceMm: i.m5,
    snapEndToRow: !0,
    ...(0, s.QY)(e),
    pullCompensationMethod: "keep-rows",
    pullCompensationMm: (0, r.RA)(e.pullCompensationMm),
    underlays: (function (t) {
      let e = [];
      for (let n of t)
        ("center" === n.underlayType &&
          e.push({
            type: h[n.underlayType],
            options: { stitchToleranceMm: 0.25, capInsetMm: 0, stitchLengthMm: n.underlayStitchLength },
          }),
          "contour" === n.underlayType &&
            e.push({
              type: h[n.underlayType],
              options: {
                capInsetMm: n.underlayContourCapInset,
                sideInsetMm: n.underlayContourInset,
                stitchLengthMm: n.underlayStitchLength,
              },
            }),
          "zigzag" === n.underlayType &&
            e.push({
              type: h[n.underlayType],
              options: {
                densityMm: n.density,
                stitchLengthMm: n.underlayStitchLength,
                capInsetMm: n.underlayZigZagCapInset,
                sideInsetMm: n.underlayZigZagInset,
              },
            }));
      return e;
    })(e.underlays),
    ...(0, a.t)(n),
  };
}
```

## 30. Satin underlay: teeno types ka code

`getContourUnderlay` kinare ke andar loop, `getCenterLineUnderlay` beech ki line, `getZigZagUnderlay` jaakar wapas aane wala zigzag. Upar default values hain.

File `6355`, line 12483-12564

```js
getUnderlayOptionsOrDefault(e) {
  var t, n, i, r, l, o, a;
  return {
    stitchLengthMm: null != (t = null == e ? void 0 : e.stitchLengthMm) ? t : 3,
    stitchToleranceMm: null != (n = null == e ? void 0 : e.stitchToleranceMm) ? n : 1,
    travelLengthMm: null != (i = null == e ? void 0 : e.travelLengthMm) ? i : this.travelLengthMm,
    travelToleranceMm: null != (r = null == e ? void 0 : e.travelToleranceMm) ? r : this.travelToleranceMm,
    densityMm: null != (l = null == e ? void 0 : e.densityMm) ? l : 3,
    capInsetMm: null != (o = null == e ? void 0 : e.capInsetMm) ? o : 0.7,
    sideInsetMm: null != (a = null == e ? void 0 : e.sideInsetMm) ? a : 0.6,
  };
}
getSideInsetAtLocation(e, t) {
  let n = this.lineData.left.locIndex.extractPoint(e),
    i = this.lineData.right.locIndex.extractPoint(e),
    r = n.distance(i),
    l = r > 0 ? Math.min(0.5 * r, t) / r : 0;
  return {
    left: new c.xp(n.x * (1 - l) + i.x * l, n.y * (1 - l) + i.y * l),
    right: new c.xp(n.x * l + i.x * (1 - l), n.y * l + i.y * (1 - l)),
  };
}
getContourUnderlay(e, t, n) {
  let i = { startPosition: e, endPosition: e, ...this.getUnderlayOptionsOrDefault(t) },
    r = i.capInsetMm * n,
    l = i.sideInsetMm * n,
    a = this.lineData.center.lenLocMap.getLocation(r),
    s = this.lineData.center.lenLocMap.getLocation(this.lineData.center.len - r),
    h = this.getSideInsetAtLocation(a, l),
    u = [new o.Mi(h.left.x, h.left.y), new o.Mi(h.right.x, h.right.y)];
  for (let e = a.getSegmentIndex() + 1; e <= s.getSegmentIndex(); e++) {
    let t = new d.hL(e, 0),
      n = this.getSideInsetAtLocation(t, l);
    (u.unshift(new o.Mi(n.left.x, n.left.y)), u.push(new o.Mi(n.right.x, n.right.y)));
  }
  let c = this.getSideInsetAtLocation(s, l);
  return (
    u.unshift(new o.Mi(c.left.x, c.left.y)),
    u.push(new o.Mi(c.right.x, c.right.y)),
    u.push(u[0]),
    new g.K(u, i).getStitches(n)
  );
}
getCenterLineUnderlay(e, t, n) {
  let i = { startPosition: e, ...this.getUnderlayOptionsOrDefault(t) };
  if (i.capInsetMm <= 0) {
    let e = this.lineData.center.line.getCoordinates().map((e) => new o.Mi(e.x, e.y));
    return new g.K(e, i).getStitches(n);
  }
  {
    let e = i.capInsetMm * n,
      t = this.lineData.center.lenLocMap.getLocation(e),
      r = this.lineData.center.lenLocMap.getLocation(-e),
      l = this.lineData.center.locIndex
        .extractLine(t, r)
        .getCoordinates()
        .map((e) => new o.Mi(e.x, e.y));
    return new g.K(l, i).getStitches(n);
  }
}
getZigZagUnderlay(e, t, n) {
  let { densityMm: i, capInsetMm: r, sideInsetMm: l } = this.getUnderlayOptionsOrDefault(t),
    a = [],
    s = r * n,
    g = l * n,
    p = Math.max(1, Math.round((this.lineData.center.len - 2 * s) / (i * n))),
    m = [],
    x = [];
  for (let e = 0; e <= p; e++) {
    let t = this.lineData.center.lenLocMap.getLocation(s + (e / p) * (this.lineData.center.len - 2 * s)),
      n = this.getSideInsetAtLocation(t, g);
    (m.push(e % 2 == 0 ? n.left : n.right), x.push(e % 2 == 0 ? n.right : n.left));
  }
  let y = u.Pl.createLineString([...m, ...x.reverse()]),
    M = new d.Ji(y).project(new c.xp(e.x, e.y));
  for (let e = 0, t = y.getNumPoints(); e <= t; e++) {
    let n = (e + M.getSegmentIndex()) % t,
      i = y.getCoordinateN(n);
    a.push(new h.w(new o.Mi(i.x, i.y), f.s.NORMAL));
  }
  return a;
}
```

## 31. Satin underlay: mudne wale satin ke liye

`foundation` poori shape ka underlay banata hai (sweep satin).

File `8255`, line 14304-14383

```js
foundation(t) {
  var e, n;
  if ((null == (e = this.foundationCache) ? void 0 : e.scale) === t) return this.foundationCache;
  let i = new eC(this.input, {
      ...this.options,
      underlays: [],
      pullCompensationMm: 0,
      pullCompensationMethod: "keep-rows",
      mergeColumns: !0,
      startPosition: void 0,
      endPosition: void 0,
      densityMm: 0.25,
      fractionalSpacing: { offsetFraction: 0.5 },
      split: void 0,
      shortening: void 0,
      feathering: void 0,
    }),
    l = i.getColumns(t),
    o = l.map((e, n) => i.getColumnRows(n, t)),
    s =
      "row-midpoints" === this.options.travelRouting &&
      "triangulated" !== this.options.centerUnderlayMethod &&
      (null == (n = this.options.underlays) ? void 0 : n.some((t) => "CENTER_LINE" === t.type))
        ? (function (t, e, n, i, l, o) {
            var s, a, h;
            let u = (null != (s = i.underlays) ? s : []).filter((t) => "CENTER_LINE" === t.type),
              c = null != (a = i.travelLengthMm) ? a : r.Jn,
              f = null != (h = i.travelToleranceMm) ? h : r.m5,
              d =
                Math.min(
                  c,
                  ...u.flatMap((t) => {
                    var e, n, i, r;
                    return [
                      null != (i = null == (e = t.options) ? void 0 : e.stitchLengthMm) ? i : 3,
                      null != (r = null == (n = t.options) ? void 0 : n.travelLengthMm) ? r : c,
                    ];
                  }),
                ) * l,
              p =
                Math.min(
                  f,
                  ...u.flatMap((t) => {
                    var e, n, i, r;
                    return [
                      null != (i = null == (e = t.options) ? void 0 : e.stitchToleranceMm) ? i : 1,
                      null != (r = null == (n = t.options) ? void 0 : n.travelToleranceMm) ? r : f,
                    ];
                  }),
                ) * l,
              g = (0, z._n)(t, o),
              y = (t, e) => g.containsSegment({ start: t, end: e }),
              x = (0, Q.G0)(t, o),
              M = e.map((t, e) => {
                let i = [t.sections[0], ...n[e], t.sections.at(-1)].map((t) => (0, Q.PV)(t.left, t.right)),
                  r = i.slice(0, 1);
                for (let t = 1; t < i.length; t++) {
                  if ((0, Q.Io)(i[t - 1], i[t]) <= o) continue;
                  let e = y(i[t - 1], i[t]) ? [i[t - 1], i[t]] : x(i[t - 1], i[t]);
                  if (!e) throw Error("No contained whole-shape center connection.");
                  (0, ta.u2)(r, e.slice(1));
                }
                return (0, m._)(r, d, p, y);
              }),
              v = new Map();
            return (
              e.forEach((t, e) =>
                t.parts.forEach((t) => {
                  v.set(
                    t.facet.id,
                    M[e].filter((e) => (0, z.s3)(e, t.facet.polygon, o)),
                  );
                }),
              ),
              { paths: M, byFacet: v, needles: new Set(M.flat()) }
            );
          })(this.polygon, l, o, this.options, t, this.tolerance)
        : void 0;
  return (this.foundationCache = { scale: t, columns: l, rows: o, shared: s });
}
```

## 32. Satin routing: ek column

`getStartAndEndPositions` shuru aur ant, `getTravelStitches` beech ki line par travel, `getUnderlayStitches` underlay ka order, `getSatinStitches` upar ka satin.

File `6355`, line 11857-11988

```js
getStartAndEndPositions(e, t) {
  return e && t
    ? [e, t]
    : e
      ? this.isClosed
        ? [e, e]
        : this.lineData.center.lenIndex.project(new c.xp(e.x, e.y)) < 0.5 * this.lineData.center.len
          ? [e, this.quadStripVertices[this.quadStripVertices.length - 1]]
          : [e, this.quadStripVertices[0]]
      : t
        ? this.isClosed
          ? [t, t]
          : this.lineData.center.lenIndex.project(new c.xp(t.x, t.y)) < 0.5 * this.lineData.center.len
            ? [this.quadStripVertices[this.quadStripVertices.length - 1], t]
            : [this.quadStripVertices[0], t]
        : this.isClosed
          ? [this.quadStripVertices[0], this.quadStripVertices[0]]
          : [this.quadStripVertices[0], this.quadStripVertices[this.quadStripVertices.length - 1]];
}
getTravelStitches(e, t, n) {
  let i = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : this.travelToleranceMm;
  if (2 > e.getNumPoints()) return [];
  let r = (e) => (0, l.J1)(n, e, this.travelLengthMm * t, i * t),
    o = (e, t) => new c.xp(0.5 * (e.x + t.x), 0.5 * (e.y + t.y)),
    a = o(e.getCoordinateN(0), e.getCoordinateN(1)),
    s = o(e.getCoordinateN(e.getNumPoints() - 1), e.getCoordinateN(e.getNumPoints() - 2)),
    h = this.lineData.center.lenIndex.project(a),
    u = this.lineData.center.lenIndex.project(s);
  if (Math.abs(h - u) < 0.5 * t) return r([s]);
  let d = this.lineData.center.lenIndex.extractLine(h, u);
  return r(2 > d.getNumPoints() ? [s] : d.getLength() > e.getLength() + 1e-6 ? [a, s] : d.getCoordinates());
}
getStitches() {
  let e = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : a.gy,
    t = arguments.length > 1 ? arguments[1] : void 0;
  if ((0, l.Cf)(t)) return ((0, l.MQ)(e, t), this.accessStitches(e, t));
  this.validateCompensationScale(e);
  let n = [new h.w(this.startPosition, f.s.START)];
  return (
    (0, s.u2)(n, this.getUnderlayStitches(this.startPosition, e)),
    this.densityMm > 0 && (0, s.u2)(n, this.getSatinStitches(n.slice(-1)[0].position, this.endPosition, e)),
    n
  );
}
getUnderlayStitches(e, t) {
  let n = [],
    i = e;
  for (let e of this.underlays) {
    var r, l, o;
    switch (e.type) {
      case "CONTOUR":
        (0, s.u2)(n, this.getContourUnderlay(i, null != (r = e.options) ? r : {}, t));
        break;
      case "CENTER_LINE":
        (0, s.u2)(n, this.getCenterLineUnderlay(i, null != (l = e.options) ? l : {}, t));
        break;
      case "ZIGZAG":
        (0, s.u2)(n, this.getZigZagUnderlay(i, null != (o = e.options) ? o : {}, t));
        break;
      default:
        console.log("Unknown underlay type (".concat(e.type, ") in ClassicSatin..."));
    }
    i = n.slice(-1)[0].position;
  }
  return n.map((e) => (e.stitchType === f.s.NORMAL ? new h.w(e.position, f.s.UNDERLAY) : e));
}
getSatinStitches(e, t, n) {
  var i, r, a, u, g, p, m, x, M, v, w, b, S;
  let C = this.expandedRun(n);
  if (C) return C.getSatinStitches(e, t, n);
  if ((0, y.Ym)(this.feathering)) {
    let i = this.featheredSatinStitches(e, t, n);
    if (i) return i;
  } else if (this.compensationSides.some((e) => e > 0)) {
    let i = this.compensatedSatinStitches(e, t, n);
    if (i) return i;
  }
  let P = [],
    I = this.fullSatinData(n),
    L = I.line,
    R = L.getLength(),
    E = new d.W8(L),
    A = E.project(new c.xp(e.x, e.y)),
    T = E.extractPoint(A),
    N = null != (r = this.snappedEndIndex(I, t, !1)) ? r : E.project(new c.xp(t.x, t.y)),
    F = A < N ? 0 : R,
    k = A < N ? R : 0,
    O = E.extractLine(A, F),
    D = E.extractLine(F, N),
    W = E.extractLine(N, k),
    q = E.extractLine(k, N),
    j = E.extractLine(A, N);
  if (
    (T.distance(new c.xp(e.x, e.y)) > 0.5 * n &&
      (0, s.u2)(P, (0, l.J1)(e, [T], this.travelLengthMm * n, this.travelToleranceMm * n)),
    this.isClosed)
  ) {
    j.getLength() < O.getLength() + q.getLength()
      ? (0, s.u2)(P, this.getTravelStitches(j, n, null != (x = null == (m = P.at(-1)) ? void 0 : m.position) ? x : e))
      : ((0, s.u2)(P, this.getTravelStitches(O, n, null != (w = null == (M = P.at(-1)) ? void 0 : M.position) ? w : e)),
        (0, s.u2)(P, this.getTravelStitches(q, n, null != (b = null == (v = P.at(-1)) ? void 0 : v.position) ? b : e)));
    let t = E.extractLine(N, R),
      i = E.extractLine(0, N);
    for (let e of [...t.getCoordinates(), ...i.getCoordinates()]) P.push(new h.w(new o.Mi(e.x, e.y), f.s.NORMAL));
  } else {
    for (let t of ((0, s.u2)(
      P,
      this.getTravelStitches(O, n, null != (g = null == (a = P.at(-1)) ? void 0 : a.position) ? g : e),
    ),
    D.getCoordinates()))
      P.push(new h.w(new o.Mi(t.x, t.y), f.s.NORMAL));
    for (let t of ((0, s.u2)(
      P,
      this.getTravelStitches(W, n, null != (p = null == (u = P.at(-1)) ? void 0 : u.position) ? p : e),
    ),
    q.getCoordinates()))
      P.push(new h.w(new o.Mi(t.x, t.y), f.s.NORMAL));
  }
  return (
    this.snapEndToRow ||
      (0, s.u2)(
        P,
        (0, l.J1)(
          null != (S = null == (i = P.at(-1)) ? void 0 : i.position) ? S : e,
          [t],
          this.travelLengthMm * n,
          this.travelToleranceMm * n,
        ),
      ),
    P
  );
}
```

## 33. Satin routing: corner wali outline ke kai hisse

Do ya zyada strips hon to unka order aur direction travel ke hisaab se chunta hai.

File `8255`, line 8169-8322

```js
return s.length >= 2
  ? (function (t, e, n, i, l) {
      let o,
        s = tU(e, n, "coverage"),
        a = () => tz(t, [], e, n, "coverage", i),
        h = Number.isFinite((o = n.width)) && o > 0 ? Math.min(1, o / 4) : 1,
        u = (function (t, e, n) {
          var i, r;
          let l,
            o = t.length,
            s = null != (i = null == e ? void 0 : e.startPoint) ? i : null,
            a = null != (r = null == e ? void 0 : e.endPoint) ? r : null,
            h = (t) => t.map((e, n) => ({ strip: e, approach: n ? t_(t[n - 1], e) : [] }));
          if (!s && !a) return { legs: h(t) };
          let u = [],
            c = [];
          t.forEach((e, n) => {
            (n > 0 && (0, tq.u2)(u, t_(t[n - 1], e).slice(1, -1)), c.push(u.length), (0, tq.u2)(u, tK(e)));
          });
          let f = u.length - 1,
            d = (t, e) => {
              let n = (t) => m(u[Math.floor(t)], u[Math.ceil(t)], t - Math.floor(t)),
                i = [];
              if (t <= e) for (let n = Math.floor(t) + 1; n < e; n++) i.push(u[n]);
              else for (let n = Math.ceil(t) - 1; n > e; n--) i.push(u[n]);
              return t2([n(t), ...i, n(e)]);
            },
            p = (e, i) => {
              let r = d(e, i);
              if (!n) return r;
              let l = t_(t[o - 1], t[0]),
                s = t2(e <= i ? [...d(e, 0), ...[...l].reverse(), ...d(f, i)] : [...d(e, f), ...l, ...d(0, i)]);
              return t1(s) < t1(r) ? s : r;
            },
            g = (t, e) => ({ ...e, k: t, u: c[t] + e.rung + e.t }),
            y = (e) => {
              let n,
                i,
                r =
                  ((n = 0),
                  (i = 1 / 0),
                  t.forEach((t, r) => {
                    let l = t$(t, e);
                    l < i && ((i = l), (n = r));
                  }),
                  n);
              return g(r, tQ(t[r], e));
            },
            x = (e) => {
              let i = t[(e - 1 + o) % o];
              return (e > 0 || n) && tH(i, t[e]) > 0 ? g(e, tQ(t[e], tJ(i, "end"))) : null;
            },
            M = (e, n, i) => {
              let r = [],
                l = (t, e) => {
                  if (!t.length) return;
                  let n = r[r.length - 1];
                  r.push({ strip: t, approach: n ? t2([tJ(n.strip, "end"), ...e()]) : [] });
                };
              for (let r = e; r >= n - 1; r--) {
                let e = r >= n ? x(r) : null,
                  [o, s] = e ? tZ(t[r], e) : [[], r >= n ? t[r] : i],
                  a = (function (t) {
                    let e = [];
                    for (let n = t.length / 2 - 1; n >= 0; n--) e.push(t[2 * n], t[2 * n + 1]);
                    return e;
                  })(s);
                (l(a, () => [tJ(a, "start")]), l(o, () => tK(o).reverse()));
              }
              return r;
            },
            v = s ? y(s) : null;
          for (let e of a ? [y(a)] : n ? [v] : [g(o - 1, tQ(t[o - 1], u[f])), g(0, tQ(t[0], u[0]))]) {
            let i = e.k,
              r = x(i),
              u = r && r.u > e.u ? r : e,
              [g, m] = tZ(t[i], u),
              y = [];
            if (n) {
              let e = Array.from({ length: o - 1 }, (e, n) => t[(i + 1 + n) % o]);
              y.push({
                legs: h([m, ...e, g].filter((t) => t.length)),
                begins: m.length ? u.u : c[(i + 1) % o],
                cost: 0,
              });
            } else {
              let n = { legs: h([...t.slice(0, i), g].filter((t) => t.length)), begins: 0 },
                r = { legs: M(o - 1, i + 1, m), begins: f };
              for (let [t, i] of u === e
                ? [
                    [n, r],
                    [r, n],
                  ]
                : [[r, n]]) {
                let [e, n] = [t.legs[t.legs.length - 1], i.legs[0]],
                  r = e && n ? t2([tJ(e.strip, "end"), ...d(u.u, i.begins), tJ(n.strip, "start")]) : [];
                y.push({
                  legs: [...t.legs, ...(n ? [{ ...n, approach: r }] : []), ...i.legs.slice(1)],
                  begins: e ? t.begins : i.begins,
                  cost: t1(r),
                });
              }
            }
            for (let { legs: t, begins: n, cost: i } of y) {
              let r = t[0].strip,
                o = !!v && 1e-6 >= t$(r, v.at),
                h = o ? v.at : tJ(r, "start"),
                u = v ? t2([s, ...(o ? [] : p(v.u, n)), h]) : [],
                c = i + t1(u);
              if (!l || c < l.cost - 1e-9) {
                let n = t[t.length - 1].strip,
                  i = a ? (1e-6 >= t$(n, e.at) ? e.at : tJ(n, "end")) : void 0;
                l = { legs: [{ strip: r, approach: u }, ...t.slice(1)], entry: h, exit: i, cost: c };
              }
            }
          }
          return l;
        })(t, i, l),
        c = [];
      for (let [t, n] of u.legs.entries()) {
        if (t > 0) {
          let t = n.approach;
          if (t.length < 2 || t0(t[0], t[t.length - 1])) return a();
          c.push(
            new r.KF(
              t.map((t) => new r.Mi(t.x, t.y)),
              { stitchLengthMm: e, stitchToleranceMm: h },
            ),
          );
        }
        c.push(new r.Od(n.strip, { ...s, endPosition: t === u.legs.length - 1 ? u.exit : void 0 }));
      }
      try {
        let t = new r.RS(c, { startPosition: u.entry }).getStitches(),
          n = (function (t, e, n) {
            let i = t.filter((e, n) => !n || !t0(e, t[n - 1]));
            return i.length < 2
              ? []
              : new r.KF(
                  i.map((t) => new r.Mi(t.x, t.y)),
                  { stitchLengthMm: e, stitchToleranceMm: n },
                )
                  .getStitches()
                  .map((t) => ((t.stitchType = r.sl.TRAVEL), t));
          })(u.legs[0].approach, e, h);
        if (!n.length) return t;
        n[0].stitchType = r.sl.START;
        let i = t0(n[n.length - 1].position, t[0].position);
        return [...n, ...t.slice(+!!i)];
      } catch (t) {
        return a();
      }
    })(s, e, n, i, l)
  : tz(s, a, e, n, "coverage", i);
```

## 34. Satin routing: kai alag columns jodna

Same colour ke satin group ko ek saath route karta hai. Fail ho to columns diye gaye order mein hi silte hain.

File `8255`, line 3183-3313

```js
v = (t, e, n, r) => {
  let a,
    h,
    u = f(e, n, r),
    c = (0, s.e4)(n.corners),
    g = [],
    m = [];
  for (let e of t) {
    let t = (function (t, e) {
        if ("blocks" === t.kind) {
          let e = d(t.leftCmds, t.rightCmds);
          return { strips: e.length >= 4 ? [e] : [], plain: !0 };
        }
        return (0, s.NC)(
          t.points,
          t.closed,
          (0, o.ZS)(t.width),
          t.corners ? (0, s.e4)(t.corners) : e,
          t.controlPoints,
          void 0,
          t.endCaps,
        );
      })(e, c),
      n = {
        ...u,
        rowDistribution: t.plain ? "length" : "coverage",
        ...(null != e.randomSeed && u.shortening ? { shortening: { ...u.shortening, randomSeed: e.randomSeed } } : {}),
      };
    for (let e of t.strips)
      e.length < 4 ||
        (a || (a = e[0]),
        (h = e[e.length - 1]),
        m.push(new i.Od(e, n)),
        g.push(
          (function (t, e) {
            let { startPosition: n, endPosition: r, ...o } = e,
              s = new i.XP(t, o);
            return (
              (s.getShape = () =>
                (function (t) {
                  let e = [],
                    n = [];
                  for (let r = 0; r + 1 < t.length; r += 2)
                    (e.push(new i.Mi(t[r].x, t[r].y)), n.push(new i.Mi(t[r + 1].x, t[r + 1].y)));
                  let r = ((t) => {
                      if (!t.length) return t;
                      let e = t[0],
                        n = t[t.length - 1];
                      return e.x !== n.x || e.y !== n.y ? [...t, new i.Mi(e.x, e.y)] : t;
                    })([...p(e), ...p(n).reverse()]),
                    o = () => {
                      let e = t.map((t) => t.x),
                        n = t.map((t) => t.y),
                        r = (0, l._h)(e),
                        o = (0, l._)(e),
                        s = (0, l._h)(n),
                        a = (0, l._)(n);
                      return (0, i.N6)([
                        new i.Mi(r - 1, s - 1),
                        new i.Mi(o + 1, s - 1),
                        new i.Mi(o + 1, a + 1),
                        new i.Mi(r - 1, a + 1),
                        new i.Mi(r - 1, s - 1),
                      ]);
                    };
                  if (r.length < 4) return o();
                  try {
                    var s, a, h, u, c;
                    let t = (0, i.N6)(r);
                    if ("function" == typeof t.buffer) {
                      let e = t.buffer(0);
                      e && !e.isEmpty() && (t = e);
                    }
                    if ((null == (s = t.getGeometryType) ? void 0 : s.call(t)) === "Polygon" && !t.isEmpty()) {
                      if ("function" == typeof t.buffer && 4 > t.getArea()) {
                        let e = t.buffer(1);
                        if (e && !e.isEmpty() && (null == (h = e.getGeometryType) ? void 0 : h.call(e)) === "Polygon")
                          return e;
                      }
                      return t;
                    }
                    if ((null == (a = t.getGeometryType) ? void 0 : a.call(t)) === "MultiPolygon") {
                      let e = null,
                        n = 0;
                      for (let i = 0; i < t.getNumGeometries(); i++) {
                        let r = t.getGeometryN(i),
                          l = null != (c = null == (u = r.getArea) ? void 0 : u.call(r)) ? c : 0;
                        l > n && ((n = l), (e = r));
                      }
                      if (e) return e;
                    }
                  } catch (t) {}
                  return o();
                })(t)),
              (s.getStitches = (n, r) =>
                new i.Od(t, {
                  startPosition: (null == r ? void 0 : r.entry) ? new i.Mi(r.entry.x, r.entry.y) : void 0,
                  endPosition: (null == r ? void 0 : r.exit) ? new i.Mi(r.exit.x, r.exit.y) : void 0,
                  densityMm: s.densityMm,
                  travelLengthMm: s.travelLengthMm,
                  travelToleranceMm: s.travelToleranceMm,
                  snapEndToRow: e.snapEndToRow && (!(null == r ? void 0 : r.exit) || !!r.exitIsHint),
                  split: s.split,
                  shortening: s.shortening,
                  fractionalSpacing: s.fractionalSpacing,
                  rowDistribution: s.rowDistribution,
                  pullCompensationMm: s.pullCompensationMm,
                  pullCompensationMethod: s.pullCompensationMethod,
                  feathering: s.feathering,
                  underlays: s.underlays,
                }).getStitches(n)),
              s
            );
          })(e, n),
        ));
  }
  if (0 === g.length) return [];
  if (1 === g.length) return m[0].getStitches();
  try {
    var y, x;
    return new i.pD(g, {
      snapExitToRun: !0,
      travelLengthMm: u.travelLengthMm,
      travelToleranceMm: u.travelToleranceMm,
      entry: null != (y = u.startPosition) ? y : a,
      exit: null != (x = u.endPosition) ? x : h,
    }).getStitches();
  } catch (t) {
    return m.flatMap((t) => t.getStitches());
  }
};
```

## 35. Satin routing: spanning tree wala router

`tE` hisson ka graph aur Kruskal se minimum spanning tree banata hai. `tN` us plan se stitches, travel aur jump nikalta hai.

File `8255`, line 12044-12443

```js
class tE {
  getStitchPlan(t, e) {
    let n, i, r;
    if (0 === this.runs.length) return 1e-5 > P.N.distance(t, e) ? [] : [this.getTravel(t, e)];
    if (1 === this.runs.length && 0 === this.travels.length)
      return [{ nodeId: this.componentId, runIndex: 0, entry: t.getCoordinate(), exit: e.getCoordinate() }];
    if (1e-5 > P.N.distance(f.Pl.createMultiPolygon(this.runs.map((t) => t.boundary)), e)) {
      ((r = !0), (i = "0"));
      let t = P.N.distance(this.runs[0].boundary, e);
      for (let n = 1; n < this.runs.length; n++) {
        let r = P.N.distance(this.runs[n].boundary, e);
        r < t && ((i = n.toString()), (t = r));
      }
      n = tO(tS.JI.dijkstra(this.spanningTree, i, (t) => this.spanningTree.edge(t).weight));
    } else {
      r = !1;
      let t = (function (t, e) {
        let n = t.nodes();
        if (0 === n.length) throw Error("Graph is empty");
        let i = n[0],
          r = tO(tS.JI.dijkstra(t, i, e)),
          l = tS.JI.dijkstra(t, r, e),
          o = tO(l),
          s = [],
          a = o;
        for (; void 0 !== a && (s.push(a), a !== r);) a = l[a].predecessor;
        return (s.reverse(), { start: r, end: o, distance: l[o].distance, path: s });
      })(this.spanningTree, (t) => this.spanningTree.edge(t).weight);
      ((n = t.start),
        (i = t.end),
        this.pathFinder.findPath(e, this.runs[parseInt(t.start)].boundary) <
          this.pathFinder.findPath(e, this.runs[parseInt(t.end)].boundary) && ((n = t.end), (i = t.start)));
    }
    let l = tL(this.spanningTree, i, n);
    if (1 === l.length)
      return [{ nodeId: this.componentId, runIndex: parseInt(l[0]), entry: t.getCoordinate(), exit: e.getCoordinate() }];
    let o = this.spanningTree.edge(this.spanningTree.nodeEdges(l[1], l[0])[0]),
      s = o.path instanceof d.bR ? o.path : o.fromNode === l[0] ? o.path.getStartPoint() : o.path.getEndPoint(),
      a = r ? e : s,
      h = [];
    (r || h.unshift(this.pathFinder.findPath(a, e)),
      h.unshift({
        nodeId: this.componentId,
        runIndex: parseInt(l[0]),
        entry: s.getCoordinate(),
        exit: a.getCoordinate(),
      }),
      h.unshift(o.fromNode === l[0] ? o.path.reverse() : o.path));
    let u = o,
      c = new Set([l[0]]);
    for (let t = 1; t < l.length - 1; t++) {
      if (
        ((s =
          (o = this.spanningTree.edge(this.spanningTree.nodeEdges(l[t + 1], l[t])[0])).path instanceof d.bR
            ? o.path
            : o.fromNode === l[t]
              ? o.path.getStartPoint()
              : o.path.getEndPoint()),
        (a = u.path instanceof d.bR ? u.path : u.fromNode === l[t] ? u.path.getStartPoint() : u.path.getEndPoint()),
        c.has(l[t]))
      ) {
        let e = this.runs[parseInt(l[t])].pathFinder;
        h.unshift(e.findPath(s, a));
      } else
        (h.unshift({
          nodeId: this.componentId,
          runIndex: parseInt(l[t]),
          entry: s.getCoordinate(),
          exit: a.getCoordinate(),
        }),
          c.add(l[t]));
      (h.unshift(o.fromNode === l[t] ? o.path.reverse() : o.path), (u = o));
    }
    ((a = u.path instanceof d.bR ? u.path : u.fromNode === n ? u.path.getStartPoint() : u.path.getEndPoint()),
      c.has(n) ||
        h.unshift({ nodeId: this.componentId, runIndex: parseInt(n), entry: a.getCoordinate(), exit: a.getCoordinate() }),
      h.unshift(this.pathFinder.findPath(t, a)));
    let p = [],
      g = [];
    for (let t of h)
      if (t instanceof d.gW) (0, ta.u2)(g, t.getCoordinates());
      else {
        if (g.length > 0) {
          let t = tG(g);
          (t.length > 1 && p.push(f.Pl.createLineString(t)), (g = []));
        }
        p.push(t);
      }
    if (g.length > 0) {
      let t = tG(g);
      t.length > 1 && p.push(f.Pl.createLineString(t));
    }
    return p;
  }
  getTravel(t, e) {
    return this.pathFinder.findPath(t, e);
  }
  constructor(t, e, n, i, r = 0) {
    ((this.componentId = t),
      (this.runs = e),
      (this.travels = n),
      (this.freeSpace = i),
      (this.pathFinder = new tI.A(this.freeSpace)),
      (this.graph = new tS.TS({ directed: !1, multigraph: !0 })));
    for (let t = 0; t < this.runs.length; t++) {
      this.graph.setNode(t.toString(), t);
      let e = this.runs[t].boundary.getBoundary();
      for (let n = 0; n < t; n++) {
        let i = this.runs[n].boundary.getBoundary();
        if (tm.V.intersects(e, i)) {
          let r = M.q.intersection(e, i).getCoordinate();
          this.graph.setEdge(
            t.toString(),
            n.toString(),
            { path: f.Pl.createPoint(r), weight: 0, fromNode: t.toString() },
            t.toString(),
          );
        } else if (r > 0 && P.N.isWithinDistance(e, i, r)) {
          let r = new P.N(e, i).nearestPoints();
          this.graph.setEdge(
            t.toString(),
            n.toString(),
            { path: f.Pl.createLineString(r), weight: P.N.distance(e, i), fromNode: t.toString() },
            t.toString(),
          );
        }
      }
    }
    if (this.travels.length > 0) {
      let t = new tA.A(0);
      for (let n of e) n.run.routeAsHole && t.add(n.boundary);
      let i = tC.A.union(t),
        r = new tA.A(0);
      for (let t of n) r.add(t);
      let l = tC.A.union(r),
        o = null === i ? l : M.q.difference(l, i);
      if (!o.isEmpty())
        for (let t = 0; t < o.getNumGeometries(); t++) {
          let e = o.getGeometryN(t),
            n = [];
          for (let t = 0; t < this.runs.length; t++) P.N.isWithinDistance(e, this.runs[t].boundary, 1e-6) && n.push(t);
          if (n.length > 0) {
            let i = new tI.A(e);
            for (let e = 1; e < n.length; e++) {
              let r = this.runs[n[e]].boundary;
              for (let l = 0; l < e; l++) {
                let o = this.runs[n[l]].boundary,
                  s = i.findPath(r, o);
                s.isEmpty() ||
                  this.graph.setEdge(
                    n[e].toString(),
                    n[l].toString(),
                    { path: s, weight: s.getLength(), fromNode: n[e].toString() },
                    t.toString(),
                  );
              }
            }
          }
        }
    }
    this.spanningTree = (function (t, e) {
      if (t.isDirected()) throw Error("Kruskal MST requires an undirected graph.");
      let n = new tS.TS({ directed: !1, multigraph: !0 });
      for (let e of (n.setGraph(t.graph()), t.nodes())) n.setNode(e, t.node(e));
      let i = new tT.A(t.nodes());
      for (let r of t.edges().sort((n, i) => e(t.edge(n), n) - e(t.edge(i), i)))
        if (i.union(r.v, r.w) && (n.setEdge(r.v, r.w, t.edge(r), r.name), n.edgeCount() === t.nodeCount() - 1)) break;
      return n;
    })(this.graph, (t) => t.weight);
  }
}
class tN {
  getRoutingPhases(t) {
    return this.routingPhases(t);
  }
  getGeometry() {
    return this.routingGeometry;
  }
  getStitches() {
    let t = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : y.gy,
      e = arguments.length > 1 ? arguments[1] : void 0;
    return (0, g.Cf)(e) ? ((0, g.MQ)(t, e), this.accessStitches(t, e)) : this.generatePhase(t, "all");
  }
  generatePhase(t, e) {
    let n = this.travelLengthMm * t,
      i = this.travelToleranceMm * t,
      r = [],
      s =
        this.snapExitToRun && "underlay" !== e
          ? [...this.travelPlan].reverse().find((t) => !(t instanceof d.bR) && !(t instanceof d.gW) && !("type" in t))
          : void 0;
    for (let p of this.travelPlan) {
      var a, h, u, f;
      if (!(p instanceof d.bR))
        if (p instanceof d.gW)
          (0, ta.u2)(r, (0, g.J1)(null == (a = r.at(-1)) ? void 0 : a.position, p.getCoordinates(), n, i));
        else if ("type" in p) r.push(new l.w(c.Mi.fromObject(p.destination), o.s.JUMP));
        else {
          let a = this.graph.node(p.nodeId).runs[p.runIndex].run,
            c = { entry: p.entry, exit: p.exit, exitIsHint: p === s };
          if ("all" !== e) {
            let d = null == (h = a.getRoutingPhases) ? void 0 : h.call(a),
              m =
                "underlay" === e
                  ? d
                    ? null != (f = null == (u = d.underlay) ? void 0 : u.call(d, t, c))
                      ? f
                      : []
                    : a.getUnderlayStitches(t, c)
                  : d
                    ? d.cover(t, c)
                    : a.getStitches(t, c),
              y = a.getShape(),
              x = m.length
                ? (0, g.$j)(
                    m,
                    y,
                    t,
                    p === s ? { entry: c.entry } : c,
                    this.travelLengthMm,
                    void 0,
                    this.travelToleranceMm,
                  )
                : (0, g.f6)((0, g._y)(y, c.entry, c.exit, (0, g.w9)(y)), n, i);
            if (
              ((0, ta.u2)(
                r,
                x.map(
                  (t) =>
                    new l.w(t.position, "underlay" === e && t.stitchType === o.s.NORMAL ? o.s.UNDERLAY : t.stitchType),
                ),
              ),
              p === s)
            )
              break;
            continue;
          }
          let d = a.getUnderlayStitches(t, c);
          if (
            (d.length > 0 &&
              (d.forEach((t) => {
                t.stitchType === o.s.NORMAL && (t.stitchType = o.s.UNDERLAY);
              }),
              (0, ta.u2)(r, d),
              (c.entry = p.exit)),
            (0, ta.u2)(r, a.getStitches(t, c)),
            p === s)
          )
            break;
        }
    }
    return r;
  }
  constructor(t, e) {
    var n, i, l, o, s;
    if (
      ((this.routingCapabilities = { entry: !0, exit: !0 }),
      (this.routingPhases = (n) => {
        let i = (n) => (i, r) => {
          var l, o;
          return new tN(t, {
            ...e,
            entry: null != (l = (0, g.w7)(null == r ? void 0 : r.entry)) ? l : null == e ? void 0 : e.entry,
            snapExitToRun: (null == r || !r.exit || !!r.exitIsHint) && (null == e ? void 0 : e.snapExitToRun),
            exit: null != (o = (0, g.w7)(null == r ? void 0 : r.exit)) ? o : null == e ? void 0 : e.exit,
          }).generatePhase(i, n);
        };
        return {
          underlay: t.some((t) => {
            var e;
            return (null == (e = t.getRoutingPhases) ? void 0 : e.call(t).underlay) || t.getUnderlayRuns(n).length;
          })
            ? i("underlay")
            : void 0,
          cover: i("cover"),
        };
      }),
      (this.accessStitches = (n, i) => {
        var l, o, s, a;
        return (0, g.$j)(
          new tN(t, {
            ...e,
            snapExitToRun: (!i.exit || !!i.exitIsHint) && (null == e ? void 0 : e.snapExitToRun),
            entry: null != (l = (0, g.w7)(i.entry)) ? l : null == e ? void 0 : e.entry,
            exit: null != (o = (0, g.w7)(i.exit)) ? o : null == e ? void 0 : e.exit,
          }).getStitches(n),
          this.getGeometry(),
          n,
          i,
          null != (s = null == e ? void 0 : e.travelLengthMm) ? s : r.Jn,
          void 0,
          null != (a = null == e ? void 0 : e.travelToleranceMm) ? a : r.m5,
        );
      }),
      0 === t.length)
    )
      throw Error("Empty array routedRuns passed to AutoRoute constructor...");
    ((this.snapExitToRun = null != (n = null == e ? void 0 : e.snapExitToRun) && n),
      (this.graph = new tS.TS({ directed: !1 })),
      (this.travelPlan = []),
      (this.entry = { nodeId: "", point: f.Pl.createPoint() }),
      (this.exit = { nodeId: "", point: f.Pl.createPoint() }),
      (this.preserveOrder = null != (i = null == e ? void 0 : e.preserveOrder) && i),
      (this.travelLengthMm = null != (l = null == e ? void 0 : e.travelLengthMm) ? l : r.Jn),
      (this.travelToleranceMm = null != (o = null == e ? void 0 : e.travelToleranceMm) ? o : r.m5));
    let a = [],
      h = [],
      u = new tA.A(0);
    for (let e of t) {
      let t = e.getShape(),
        n = new tI.A(t);
      (u.add(t), a.push({ run: e, boundary: t, pathFinder: n }));
    }
    if (null == e ? void 0 : e.travelPolygons)
      for (let { shell: t, holes: n } of e.travelPolygons) {
        let e = (0, f.N6)(t, n);
        (u.add(e), h.push(e));
      }
    let c = null != (s = null == e ? void 0 : e.freeSpace) ? s : tC.A.union(u);
    this.routingGeometry = c;
    let p = new b.a(),
      m = new Set(a.keys()),
      y = new Set(h.keys());
    for (let t = 0; t < c.getNumGeometries(); t++) {
      let n = t.toString(),
        i = c.getGeometryN(t),
        r = { nodeId: n, geometry: i };
      p.insert(i.getEnvelopeInternal(), r);
      let l = [],
        o = [];
      for (let t of m) {
        let e = a[t],
          n = tm.V.relate(i, e.boundary);
        Math.max(n.get(0, 0), n.get(0, 1), n.get(1, 0), n.get(1, 1)) > 0 && (l.push(e), m.delete(t));
      }
      for (let t of y) {
        let e = h[t],
          n = tm.V.relate(i, e);
        Math.max(n.get(0, 0), n.get(0, 1), n.get(1, 0), n.get(1, 1)) > 0 && (o.push(e), y.delete(t));
      }
      let s = new tE(n, l, o, i, null == e ? void 0 : e.boundaryTolerance);
      this.graph.setNode(n, s);
    }
    p.build();
    let x = this.graph.nodes();
    for (let { a: t, b: e } of (0, tk.h)(x.map((t) => this.graph.node(t).freeSpace)).edges) {
      let n = { nodeId: x[t.index], point: f.Pl.createPoint(t.location.getCoordinate()) },
        i = { nodeId: x[e.index], point: f.Pl.createPoint(e.location.getCoordinate()) },
        r = { p: n, q: i, weight: n.point.distance(i.point) };
      this.graph.setEdge(x[t.index], x[e.index], r);
    }
    let M = new tR();
    if (null == e ? void 0 : e.entry) {
      let t = new d.xp(e.entry.x, e.entry.y),
        n = f.Pl.createPoint(t),
        i = n.getEnvelopeInternal(),
        r = p.nearestNeighbour(i, { geometry: n }, M);
      ((this.entry.nodeId = r.nodeId), (this.entry.point = f.Pl.createPoint(P.N.nearestPoints(r.geometry, n)[0])));
    }
    if (null == e ? void 0 : e.exit) {
      let t = new d.xp(e.exit.x, e.exit.y),
        n = f.Pl.createPoint(t),
        i = n.getEnvelopeInternal(),
        r = p.nearestNeighbour(i, { geometry: n }, M);
      ((this.exit.nodeId = r.nodeId), (this.exit.point = f.Pl.createPoint(P.N.nearestPoints(r.geometry, n)[0])));
    }
    if ("" === this.entry.nodeId || "" === this.exit.nodeId) {
      let t = new d.xp(0, 0),
        e = f.Pl.createPoint(t),
        n = e.getEnvelopeInternal(),
        i = p.nearestNeighbour(n, { geometry: e }, M),
        r = P.N.nearestPoints(i.geometry, e)[0];
      ("" === this.entry.nodeId && ((this.entry.nodeId = i.nodeId), (this.entry.point = f.Pl.createPoint(r))),
        "" === this.exit.nodeId && ((this.exit.nodeId = i.nodeId), (this.exit.point = f.Pl.createPoint(r))));
    }
    let v = tL(this.graph, this.exit.nodeId, this.entry.nodeId);
    if (1 === v.length) this.travelPlan.push(...this.graph.node(v[0]).getStitchPlan(this.entry.point, this.exit.point));
    else {
      let t = this.graph.edge(v[0], v[1]),
        e = t.p.nodeId === v[0] ? t.q.point : t.p.point,
        n = t.p.nodeId === v[0] ? t.p.point : t.q.point,
        i = this.exit.point;
      (this.travelPlan.unshift(...this.graph.node(v[0]).getStitchPlan(n, i)),
        this.travelPlan.unshift({ type: "JUMP", destination: n.getCoordinate() }),
        (i = e));
      let r = new Set([v[0]]);
      for (let l = 1; l < v.length - 1; l++)
        ((e = (t = this.graph.edge(v[l + 1], v[l])).p.nodeId === v[l] ? t.q.point : t.p.point),
          (n = t.p.nodeId === v[l] ? t.p.point : t.q.point),
          r.has(v[l])
            ? this.travelPlan.unshift(this.graph.node(v[l]).getTravel(n, i))
            : (this.travelPlan.unshift(...this.graph.node(v[l]).getStitchPlan(n, i)), r.add(v[l])),
          this.travelPlan.unshift({ type: "JUMP", destination: n.getCoordinate() }),
          (i = e));
      r.has(this.entry.nodeId)
        ? this.travelPlan.unshift(this.graph.node(this.entry.nodeId).getTravel(this.entry.point, i))
        : this.travelPlan.unshift(...this.graph.node(this.entry.nodeId).getStitchPlan(this.entry.point, i));
    }
  }
}
```

## 36. Satin routing: mudne wala satin, main tareeka

`travelRouting` ki setting `row-midpoints` ho tab yeh chalta hai. Rows ke beech se chhupa travel, aur columns ka order entry se exit tak.

File `8255`, line 15223-15975

```js
if ("row-midpoints" === this.options.travelRouting) {
  let e = this.plannedColumnRows(t);
  try {
    let n =
        (null == (M = this.sharedCenter) ? void 0 : M.scale) === t
          ? this.sharedCenter.value
          : "column" !== this.options.underlayScope &&
              "triangulated" !== this.options.centerUnderlayMethod &&
              (null == (v = this.options.underlays) ? void 0 : v.some((t) => "CENTER_LINE" === t.type))
            ? this.foundation(t).shared
            : void 0,
      i = (function (t) {
        let e,
          n,
          { columns: i, authoredRows: r, rows: l, tolerance: o, entry: s, exit: a } = t,
          h = (0, z._n)(t.polygon, o),
          u = i.flatMap((t, e) =>
            t.parts.map((t) => {
              let n = {
                  shell: [...t.sections.map((t) => t.left), ...t.sections.map((t) => t.right).reverse()].filter(
                    (t, e, n) => (0, Q.Io)(t, n[(e + n.length - 1) % n.length]) > o,
                  ),
                },
                i = r[e].flatMap((t, e) => ((0, z.s3)((0, Q.PV)(t.left, t.right), n, o) ? [e] : [])),
                l = (e) => (0, Q.cM)(t.field, e),
                s = i
                  .map((t) => r[e][t])
                  .sort((t, e) => l((0, Q.PV)(t.left, t.right)) - l((0, Q.PV)(e.left, e.right))),
                a = [t.sections[0], t.sections.at(-1)].sort(
                  (t, e) => l((0, Q.PV)(t.left, t.right)) - l((0, Q.PV)(e.left, e.right)),
                );
              return { owner: e, part: t, polygon: n, indices: i, coordinate: l, run: [a[0], ...s, a[1]] };
            }),
          ),
          c = u.map((t) => t.run),
          p = new WeakSet(),
          g = u.map((n) => {
            var i, r;
            let { owner: s, part: a, polygon: h, indices: u, coordinate: c, run: f } = n,
              d = u.flatMap((t) => [l[s][t].left, l[s][t].right]),
              g = (0, t0.f)(d, c),
              m =
                null == (r = t.sharedCenter) || null == (i = r.byFacet.get(a.facet.id))
                  ? void 0
                  : i.filter((t) => (0, z.s3)(t, h, o)),
              y = (null == m ? void 0 : m.length) ? (0, t0.h)(m, c) : void 0,
              x = f.map((t) => (0, Q.PV)(t.left, t.right)),
              M = new WeakMap();
            return {
              owner: s,
              polygon: h,
              rows: u.map((t) => (0, Q.PV)(l[s][t].left, l[s][t].right)),
              passage: (t, n, i, r) => {
                let l = M.get(i);
                l || ((l = new WeakMap()), M.set(i, l));
                let s = l.get(t);
                s || ((s = new WeakMap()), l.set(t, s));
                let a = s.get(n);
                a || ((a = []), s.set(n, a));
                let h = Number(!!r) | (Number(p.has(t)) << 1) | (Number(p.has(n)) << 2),
                  u = a[h];
                if (void 0 !== u) return u;
                let f = ((t, n, i, r) => {
                  var l;
                  let s = (r, l) =>
                      i(r, l) && ((r === t && p.has(t)) || (l === n && p.has(n)) || e.containsSegment(r, l)),
                    a = null != (l = null == y ? void 0 : y(t, n, s, r)) ? l : g(t, n, s, r);
                  if (a) return a;
                  if (!g(t, n, i, r) || Math.abs(c(t) - c(n)) > o) return null;
                  let h = x
                    .slice()
                    .sort((e, i) => (0, Q.Io)(t, e) + (0, Q.Io)(e, n) - (0, Q.Io)(t, i) - (0, Q.Io)(i, n))
                    .find((e) => s(t, e) && s(e, n));
                  return h ? [h] : null;
                })(t, n, i, r);
                return ((a[h] = f), f);
              },
            };
          }),
          m = g.map(() => []),
          y = i.map(() => new Set()),
          x = new Map(),
          M = new Map(),
          v = [],
          w = (t, e) => "".concat(Math.min(t, e), "/").concat(Math.max(t, e));
        for (let t = 0; t < g.length; t++)
          for (let e = t + 1; e < g.length; e++) {
            let n = (0, t$.O)(g[t].polygon, g[e].polygon, o);
            if (!n.length) continue;
            for (let i of [t, e])
              for (let [t, e] of n) {
                let n = u[i],
                  l = n.coordinate((0, Q.PV)(t, e)),
                  s = n.indices.map((t) => r[n.owner][t]),
                  a = (s.length ? s : n.run)
                    .filter((t) => Math.abs(n.coordinate((0, Q.PV)(t.left, t.right)) - l) > o)
                    .reduce(
                      (t, e) =>
                        !t ||
                        Math.abs(n.coordinate((0, Q.PV)(e.left, e.right)) - l) <
                          Math.abs(n.coordinate((0, Q.PV)(t.left, t.right)) - l)
                          ? e
                          : t,
                      void 0,
                    );
                a && c.push([{ left: t, right: e }, a]);
              }
            let i = n.reduce((t, e) => ((0, Q.Io)(...e) > (0, Q.Io)(...t) ? e : t));
            (x.set(w(t, e), (0, Q.PV)(...i)), M.set(w(t, e), n), m[t].push(e), m[e].push(t));
            let l = g[t].owner,
              s = g[e].owner;
            l !== s &&
              (y[l].add(s), y[s].add(l), v.push({ a: l, b: s, length: n.reduce((t, e) => t + (0, Q.Io)(...e), 0) }));
          }
        e = (function (t, e, n) {
          let i = [];
          for (let t of e) {
            let e = t.map((t) => {
                let { left: e, right: n } = t,
                  i = (0, Q.PV)(e, n);
                return { left: (0, Q.PV)(e, i), right: (0, Q.PV)(n, i) };
              }),
              r = (function (t, e) {
                let n = 0;
                for (let i = 1; i < t.length; i++) {
                  let r = t[i - 1],
                    l = t[i];
                  if (
                    (r.right.x - r.left.x) * (l.right.x - l.left.x) +
                      (r.right.y - r.left.y) * (l.right.y - l.left.y) <
                    0
                  )
                    return;
                  for (let [t, i, o] of [
                    [r.left, r.right, l.right],
                    [r.left, l.right, l.left],
                  ]) {
                    let r = (i.x - t.x) * (o.y - t.y) - (i.y - t.y) * (o.x - t.x);
                    if (0 === r) continue;
                    if (Math.abs(r) <= e * e) return;
                    let l = Math.sign(r);
                    if (n && l !== n) return;
                    n = l;
                  }
                }
                if (!n) return;
                let i = [...t.map((t) => t.left), ...t.map((t) => t.right).reverse()].filter((t, e, n) => {
                  let i = n[(e + n.length - 1) % n.length];
                  return t.x !== i.x || t.y !== i.y;
                });
                if (i.length < 3) return;
                let r = (0, f.N6)([...i, i[0]]);
                return r.isValid() ? r : void 0;
              })(e, n);
            if (r) {
              i.push(r);
              continue;
            }
            for (let t = 1; t < e.length; t++) {
              let r = e[t - 1],
                l = e[t];
              for (let t of ((r.right.x - r.left.x) * (l.right.x - l.left.x) +
                (r.right.y - r.left.y) * (l.right.y - l.left.y) <
                0 && (l = { left: l.right, right: l.left }),
              [
                [r.left, r.right, l.right],
                [r.left, l.right, l.left],
              ])) {
                let [e, r, l] = t;
                Math.abs((r.x - e.x) * (l.y - e.y) - (r.y - e.y) * (l.x - e.x)) <= n * n ||
                  i.push((0, f.N6)([...t, t[0]]));
              }
            }
          }
          let r = [],
            l = (t) => {
              if (t instanceof d.tS) {
                let e = t.getExteriorRing().getCoordinates().slice(0, -1);
                e.length < 3 ||
                  r.push({
                    shell: e,
                    holes: Array.from({ length: t.getNumInteriorRing() }, (e, n) =>
                      t.getInteriorRingN(n).getCoordinates().slice(0, -1),
                    ),
                  });
              } else if (t.getNumGeometries() > 1 || t.getGeometryN(0) !== t)
                for (let e = 0; e < t.getNumGeometries(); e++) l(t.getGeometryN(e));
            };
          i.length && l(new t7(tW.A.asList(i)).union());
          let o = (0, z._n)(t, n),
            s = r.map((t) => (0, z._n)(t, n)),
            a = new WeakMap(),
            h = new WeakMap();
          return {
            polygons: r,
            containsPoint: (t) => {
              let e = a.get(t);
              return (
                void 0 === e && ((e = o.containsPoint(t) && s.some((e) => e.containsPoint(t))), a.set(t, e)),
                e
              );
            },
            containsSegment: (t, e) => {
              let n = h.get(t);
              n || ((n = new WeakMap()), h.set(t, n));
              let i = n.get(e);
              return (
                void 0 === i &&
                  ((i =
                    o.containsSegment({ start: t, end: e }) &&
                    s.some((n) => n.containsSegment({ start: t, end: e }))),
                  n.set(e, i)),
                i
              );
            },
          };
        })(t.polygon, c, o);
        let b = i.map((e, n) => t.candidates(n));
        if (b.some((t) => !t.length)) throw new t1.X("No valid satin orientation.");
        let P = en(s, i, o).point,
          S = en(null != a ? a : b.at(-1)[0].endAnchor, i, o),
          C = S.point,
          A = S.columns;
        if (!A.length) throw new t1.X("Satin exit is outside its columns.");
        let I = l.map((t) => t.reduce((t, e) => t + (0, Q.Io)(e.left, e.right), 0)),
          T = A.flatMap((t) =>
            (0, t8.S)(
              y.map((t) => [...t]),
              I,
              v,
              t,
            ),
          ),
          k = (t) => {
            let e = new Map(t.map((t, e) => [t, e]));
            return v.reduce((n, i) => {
              let r = e.get(i.a),
                l = e.get(i.b);
              return n + i.length * t.slice(Math.min(r, l) + 1, Math.max(r, l)).reduce((t, e) => t + I[e], 0);
            }, 0);
          },
          R = t.snapEndToRow && t.cover && !!a,
          E = (t) =>
            Math.min(
              ...b[t]
                .filter((t) => !1 !== t.terminal)
                .map((t) => {
                  var e;
                  return null != (e = t.endDistance) ? e : (0, Q.Io)(t.end, C);
                }),
            );
        T.sort((t, e) => (R ? E(t.at(-1)) - E(e.at(-1)) : 0) || k(t) - k(e));
        let N = (t, e) =>
            g.flatMap((n, i) => ((void 0 === e || n.owner === e) && (0, z.s3)(t, n.polygon, o) ? [i] : [])),
          L = (t) => [i[t].polygon],
          O = (t, e, n) => {
            var r;
            return [i[t].polygon.shell, ...(null != (r = i[t].polygon.holes) ? r : [])].flatMap((t) =>
              (0, t6.Zu)(t, e, n, o),
            );
          },
          F = new WeakMap(),
          D = (t, e) => {
            let n = F.get(t);
            n || ((n = new WeakMap()), F.set(t, n));
            let i = n.get(e);
            return (void 0 === i && ((i = h.containsSegment({ start: t, end: e })), n.set(e, i)), i);
          };
        for (let r of T) {
          let l = new Set(),
            s = new Map(),
            h = [],
            u = (t) => {
              let e = [...t].sort((t, e) => t - e).join(","),
                n = s.get(e);
              if (!n) {
                let i = new t4.zs(o);
                for (let e of [...t].flatMap(L)) i.complete(e);
                let r = new WeakMap();
                ((n = (t, e) => {
                  let n = r.get(t);
                  n || ((n = new WeakMap()), r.set(t, n));
                  let l = n.get(e);
                  return (void 0 === l && ((l = D(t, e) && i.length([t, e]) <= o), n.set(e, l)), l);
                }),
                  s.set(e, n));
              }
              return n;
            },
            c = function (t, e, n, r, s, a) {
              let h = arguments.length > 6 && void 0 !== arguments[6] && arguments[6],
                c = arguments.length > 7 ? arguments[7] : void 0;
              (p.add(n), p.add(r));
              let f = u(l),
                d = new Set(g.flatMap((t, e) => (l.has(t.owner) || (h && t.owner !== s) ? [e] : []))),
                y = N(r, s),
                v = {
                  rows: (t) => g[t].rows,
                  adjacency: m,
                  filled: d,
                  sweep: (t) => t.x,
                  side: () => 1,
                  portal: (t, e) => x.get(w(t, e)),
                  tolerance: o,
                  passage: (t, e, n, i, r) => g[t].passage(e, n, i, r),
                };
              if (void 0 === a || !l.has(a)) {
                let i = [t, ...(0, t1.A)(v, n, r, N(n), y, f), e];
                return { points: i, cost: et(i) };
              }
              let b = new Set(l);
              b.delete(a);
              let P = u(b),
                S = [];
              for (let l = 0; l < g.length; l++)
                if (g[l].owner === a) {
                  for (let s of m[l])
                    if (!d.has(s)) {
                      let h = M.get(w(l, s)),
                        u = x.get(w(l, s));
                      if (c) {
                        let t = i[a].sections,
                          e = [t[0], t.at(-1)].map((t) => (0, Q.Lf)(u, t.left, t.right)),
                          n = +!c.reverseRows;
                        if (e[n] > e[1 - n] + o) continue;
                      }
                      for (let i of [
                        ...h.flatMap((t) => ((0, Q.Lf)(r, ...t) <= o ? [r] : [])),
                        ...h.map((t) => ee(n, t)),
                        u,
                      ].filter((t, e, n) => n.findIndex((e) => (0, Q.Io)(t, e) <= o) === e))
                        for (let l of (p.add(i), O(a, n, i))) {
                          let n = [t, ...l];
                          if (l.slice(1).every((t, e) => P(l[e], t)))
                            try {
                              let t = (0, Q.Io)(i, r) <= o && y.includes(s) ? [i, r] : (0, t1.A)(v, i, r, [s], y, f),
                                l = [...n, ...t.slice(1), e];
                              S.push({ points: l, cost: et(l) + 2 * et(n) });
                            } catch (t) {
                              if (!(t instanceof t1.X)) throw t;
                            }
                        }
                    }
                }
              if (!S.length) throw new t1.X("No midpoint departure into the remaining satin.");
              return S.sort((t, e) => t.cost - e.cost)[0];
            };
          try {
            var G, B, X, j, W, q, Y, U;
            let n;
            for (let e of r) {
              let n = [];
              for (let t of b[e]) {
                let i, l;
                if (e !== r.at(-1) || !1 !== t.terminal) {
                  try {
                    i =
                      t.underlay.length && t.top.length
                        ? c(
                            t.underlay.at(-1).position,
                            t.start,
                            t.underlay.at(-1).position,
                            t.startAnchor,
                            e,
                            void 0,
                            !0,
                          ).points
                        : [];
                  } catch (t) {
                    if (!(t instanceof t1.X)) throw t;
                    continue;
                  }
                  for (let n of h.length ? h : [void 0])
                    try {
                      let r = null != (X = null == (G = t.underlay[0]) ? void 0 : G.position) ? X : t.start,
                        s = c(
                          null != (j = null == n ? void 0 : n.step.candidate.end) ? j : P,
                          r,
                          null != (W = null == n ? void 0 : n.step.candidate.endAnchor) ? W : P,
                          null != (q = null == (B = t.underlay[0]) ? void 0 : B.position) ? q : t.startAnchor,
                          e,
                          null == n ? void 0 : n.step.column,
                          !1,
                          null == n ? void 0 : n.step.candidate,
                        ),
                        a = (null != (Y = null == n ? void 0 : n.cost) ? Y : 0) + s.cost + et(i);
                      (!l || a < l.cost - o) &&
                        (l = {
                          step: { column: e, candidate: t, approach: s.points, link: i },
                          previous: n,
                          cost: a,
                        });
                    } catch (t) {
                      if (!(t instanceof t1.X)) throw t;
                    }
                  l && n.push(l);
                }
              }
              if (!n.length) throw new t1.X("No valid satin midpoint schedule.");
              ((h = n), t.cover && t.avoidCompleted && l.add(e), s.clear());
            }
            for (let e of h) {
              let { column: r, candidate: s } = e.step,
                h =
                  !R &&
                  t.cover &&
                  a &&
                  [i[r].sections[0], i[r].sections.at(-1)].some(
                    (t) =>
                      (0, z.Pz)(C, { start: t.left, end: t.right }, o) &&
                      (0, Q.Io)(C, t.left) > o &&
                      (0, Q.Io)(C, t.right) > o,
                  ),
                f = h && (0, Q.Io)(s.end, C) > o ? C : void 0,
                d = [[]];
              if (a && !h && !R)
                if (l.has(r)) {
                  let t = new Set(l);
                  t.delete(r);
                  let e = u(t);
                  d = O(r, s.endAnchor, C)
                    .filter((t) => t.slice(1).every((n, i) => e(t[i], n)))
                    .map((t) => [s.end, ...t]);
                } else
                  try {
                    d = [c(s.end, C, s.endAnchor, C, r).points];
                  } catch (t) {
                    if (!(t instanceof t1.X)) throw t;
                    d = [];
                  }
              for (let t of d) {
                let i = e.cost + (f ? (0, Q.Io)(s.end, f) : (l.has(r) ? 3 : 1) * et(t)),
                  a = R ? (null != (U = s.endDistance) ? U : (0, Q.Io)(s.end, C)) : 0;
                (!n || a < n.endDistance - o || (Math.abs(a - n.endDistance) <= o && i < n.cost - o)) &&
                  (n = { state: e, exitPath: t, exitJump: f, cost: i, endDistance: a });
              }
            }
            if (!n) throw new t1.X("No midpoint exit from the final satin column.");
            let f = [];
            for (let t = n.state; t; t = t.previous) f.push(t.step);
            return { steps: f.reverse(), exitPath: n.exitPath, exitJump: n.exitJump, corridor: e };
          } catch (t) {
            if (!(t instanceof t1.X)) throw t;
            n = t;
          }
        }
        throw null != n ? n : new t1.X("No satin midpoint schedule reaches the exit.");
      })({
        polygon: $,
        columns: tt,
        authoredRows: e,
        rows: te,
        sharedCenter: n,
        entry: null != (w = this.options.startPosition) ? w : e[0][0].left,
        exit: this.options.endPosition,
        tolerance: this.tolerance,
        snapEndToRow: this.options.snapEndToRow,
        cover: "underlay" !== K,
        avoidCompleted: !1 !== this.options.avoidCompletedSatin,
        candidates: (n) => {
          let i,
            r = tt[n],
            s = [],
            a = [r.sections[0], r.sections.at(-1)],
            h = (t) =>
              Math.min((0, Q.Io)(t.left, this.options.endPosition), (0, Q.Io)(t.right, this.options.endPosition)),
            u =
              this.options.endPosition &&
              a.some((t) => (0, z.Pz)(this.options.endPosition, { start: t.left, end: t.right }, this.tolerance));
          for (let m of [!1, !0])
            for (let y of !1 === this.options.optimizeRailOrder ? [!1] : [!1, !0])
              try {
                let i = new eS(r, this.tolerance, this.options, y, te[n]);
                tn && (i.featherContext = { sampler: tn, source: e[n], direction: tl });
                let x = tm(i, n, y, m);
                if (i.closesCover && this.options.snapEndToRow && u && "underlay" !== K) {
                  let t = 0,
                    e = 1 / 0;
                  for (let n = 0; n < x.length - 1; n++) {
                    if (!tu.has(x[n])) continue;
                    let i = (0, Q.Io)(tM(x[n]), this.options.endPosition);
                    i < e - this.tolerance && ((t = n), (e = i));
                  }
                  let n = new l.w(x[t].position, o.s.NORMAL);
                  tu.set(n, tu.get(x[t]));
                  let i = td.get(t ? x[t] : x.at(-1));
                  i && td.set(n, i);
                  let r = td.get(x.at(-1));
                  (t && r && td.set(x[0], r), (x = [...x.slice(t, -1), ...x.slice(0, t), n]));
                }
                let M = (t) => {
                  let n = tu.get(t);
                  return e[n.column][n.row][n.side];
                };
                if (!x.every((t) => Number.isFinite(t.position.x) && Number.isFinite(t.position.y)))
                  throw new ey("invalid-stitches", "Sweep Satin produced a non-finite covering stitch");
                if (tn) {
                  let i = new eS(r, this.tolerance, this.options, y, e[n]).getCoverData(t).authored.getCoordinates();
                  (m && i.reverse(),
                    this.containedStitches(
                      i.map((t) => new l.w(c.Mi.fromObject(t), o.s.NORMAL)),
                      r,
                      t,
                    ));
                } else this.containedStitches(x, r, t);
                let v = x[0].position,
                  w = x.at(-1).position,
                  b = M(x[0]),
                  P = M(x.at(-1)),
                  S = "cover" === K ? [] : this.containedStitches(i.getUnderlayStitches(c.Mi.fromObject(b), t), r, t);
                if ("underlay" === K) {
                  var f, d, p, g;
                  ((v = null != (p = null == (f = S[0]) ? void 0 : f.position) ? p : v),
                    (w = null != (g = null == (d = S.at(-1)) ? void 0 : d.position) ? g : v),
                    (b = v),
                    (P = w),
                    (x.length = 0));
                }
                s.push({
                  start: v,
                  end: w,
                  startAnchor: b,
                  endAnchor: P,
                  underlay: S,
                  top: x,
                  reverseRows: m,
                  endDistance:
                    this.options.endPosition && "underlay" !== K
                      ? (0, Q.Io)(tM(x.at(-1)), this.options.endPosition)
                      : void 0,
                  terminal:
                    !u ||
                    "underlay" === K ||
                    Math.abs(h(a[0]) - h(a[1])) <= this.tolerance ||
                    m === h(a[0]) < h(a[1]),
                });
              } catch (t) {
                if (!(t instanceof ey)) throw t;
                i = t;
              }
          if (!s.length && i) throw i;
          return s;
        },
      }),
      s = new Map();
    if ("underlay" !== K && !1 !== this.options.jointRowSampling) {
      let n = new Map(),
        r = (t, e, r) => {
          let l = i.steps[r].column,
            o = n.get(l);
          return (
            o || ((o = (0, z._n)(tt[l].polygon, this.tolerance)), n.set(l, o)),
            o.containsSegment({ start: t, end: e })
          );
        };
      for (let n of (function (t) {
        let { steps: e, columns: n, rows: i, rowEnds: r, guides: l, polygon: o, spacing: s, tolerance: a } = t,
          h = (t, e) =>
            ((0, Q.Io)(t.left, e.left) <= a && (0, Q.Io)(t.right, e.right) <= a) ||
            ((0, Q.Io)(t.left, e.right) <= a && (0, Q.Io)(t.right, e.left) <= a),
          u = (t, e) => {
            let i = n[t.column].sections;
            return i[e !== t.candidate.reverseRows ? i.length - 1 : 0];
          },
          f = (t) => {
            let n = e[t - 1],
              i = e[t];
            if (n.candidate.underlay.length || i.candidate.underlay.length || i.link.length) return !1;
            let o = u(n, !0),
              c = u(i, !1);
            return (
              !((0, Q.Io)(o.left, o.right) <= a) &&
              !!h(o, c) &&
              !!l.some((t) => h(o, { left: t.start, right: t.end })) &&
              i.approach.reduce((t, e, n) => t + (n ? (0, Q.Io)(i.approach[n - 1], e) : 0), 0) <= 2 * s + a &&
              !!r.get(n.candidate.top.at(-1)) &&
              !!r.get(i.candidate.top[0])
            );
          },
          d = [];
        for (let t = 0; t < e.length;) {
          let l = t;
          for (; l + 1 < e.length && f(l + 1);) l++;
          if (l > t) {
            let s = r.get(e[t].candidate.top[0]),
              h = r.get(e[l].candidate.top.at(-1));
            if (s && h) {
              let r = [],
                f = [],
                g = [],
                m = [];
              for (let i = t; i <= l; i++) {
                var p;
                let t = e[i],
                  l = n[t.column],
                  o = u(t, !1),
                  a = null == (p = r.at(-1)) ? void 0 : p.sections.at(-1),
                  h = a ? (0, Q.Io)(a.left, o.right) < (0, Q.Io)(a.left, o.left) : "right" === s.side;
                for (let e of (g.push(h),
                a && m.push({ start: a.left, end: a.right }),
                t.candidate.reverseRows ? l.parts.slice().reverse() : l.parts))
                  (r.push({
                    ...e,
                    sections: (t.candidate.reverseRows ? e.sections.slice().reverse() : e.sections).map((t) =>
                      h ? { ...t, left: t.right, right: t.left } : t,
                    ),
                  }),
                    f.push(i));
              }
              let y = (t, e) => (e ? { left: t.right, right: t.left } : t),
                x = [y(i[s.column][s.row], g[0]), y(i[h.column][h.row], g.at(-1))];
              if (
                (0, Q.Io)(x[0].left, e[t].candidate.start) <= a &&
                (0, Q.Io)(i[h.column][h.row][h.side], e[l].candidate.end) <= a
              ) {
                let e = r.flatMap((t, e) => (e ? t.sections.slice(1) : t.sections));
                d.push({
                  first: t,
                  last: l,
                  bounds: x,
                  partVisits: f,
                  caps: m,
                  endSide: ("right" === h.side) !== g.at(-1) ? "right" : "left",
                  column: {
                    id: r.map((t) => t.facet.id).join("+"),
                    parts: r,
                    sections: e,
                    polygon: o,
                    quadStripVertices: e.flatMap((t) => [c.Mi.fromObject(t.left), c.Mi.fromObject(t.right)]),
                  },
                });
              }
            }
          }
          t = l + 1;
        }
        return d;
      })({
        steps: i.steps,
        columns: tt,
        rows: e,
        rowEnds: tu,
        polygon: $,
        guides: this.input.guideLines.flatMap((t) => ("components" in t ? t.components : [t])),
        spacing: (null != (b = this.options.densityMm) ? b : 0.4) * t,
        tolerance: this.tolerance,
      }))
        try {
          let e = new eS(n.column, this.tolerance, this.options, !1, void 0, [], !1, n.bounds, "left" === n.endSide),
            a = e.getSatinRows(t);
          tn && (e.featherContext = { sampler: tn, source: a, direction: tl });
          let h = e.getCoverData(t, a, !th),
            u = h.line.getCoordinates(),
            f = "left" === n.endSide ? h.rowEnds.indexOf((a.length - 1) * 2) + 1 : u.length;
          if (f < 2) continue;
          let d = h.rowEnds
            .slice(0, f)
            .flatMap((t, i) =>
              void 0 === t ? [] : [{ point: u[i], visit: n.partVisits[e.sampledParts[Math.floor(t / 2)]] }],
            );
          if (
            d.some(
              (t, e) =>
                e &&
                !(function (t, e, n, i, r, l, o, s) {
                  let a =
                    arguments.length > 8 && void 0 !== arguments[8]
                      ? arguments[8]
                      : (t, e, n) => (0, z.gk)({ start: t, end: e }, o[l[n].column].polygon, s);
                  if (i < n) return !1;
                  let h = t;
                  for (let l = n; l < i; l++) {
                    let n = (0, z.$6)({ start: t, end: e }, r.caps[l - r.first], s);
                    if (!n || !a(h, n.point, l)) return !1;
                    h = n.point;
                  }
                  return a(h, e, i);
                })(d[e - 1].point, t.point, d[e - 1].visit, t.visit, n, i.steps, tt, this.tolerance, r),
            )
          )
            continue;
          let p = i.steps[n.first].candidate.top[0],
            g = i.steps[n.last].candidate.top.at(-1);
          if ((0, Q.Io)(u[0], p.position) > this.tolerance || (0, Q.Io)(u[f - 1], g.position) > this.tolerance)
            continue;
          let m = u.slice(0, f).map((t, e) => {
            if (0 === e) return p;
            if (e === f - 1) return g;
            let n = new l.w(c.Mi.fromObject(t), o.s.NORMAL),
              i = h.rowEnds[e];
            return (void 0 !== i && tc.set(n, { row: a[Math.floor(i / 2)], side: i % 2 ? "right" : "left" }), n);
          });
          (tg(m, h, e), s.set(n.first, { last: n.last, stitches: m }));
        } catch (t) {
          if (!(t instanceof ey)) throw t;
        }
    }
    let a = [],
      h = [],
      u = (0, z._n)($, this.tolerance),
      p = (t) => {
        let e = t[0],
          n = a.at(-1),
          i = e && n && (0, Q.Io)(e.position, n.position) <= this.tolerance && ty(e, n, 1 === a.length);
        (0, ta.u2)(a, i ? t.slice(1) : t);
      },
      g = (e) => {
        var s;
        let a = (e, s) => {
          var a;
          return p(
            tZ(
              e,
              (null != (a = this.options.travelLengthMm) ? a : r.Jn) * t,
              s,
              (t, e) =>
                u.containsSegment({ start: t, end: e }) && (0, t4.Ns)([t, e], h, this.tolerance) <= this.tolerance,
              n,
              i.corridor.containsSegment,
            ).map((t) => new l.w(t, o.s.TRAVEL)),
          );
        };
        if (e.length < 3) return void a(e, 0);
        (a(e.slice(0, 2), 0),
          a(e.slice(1, -1), (null != (s = this.options.travelToleranceMm) ? s : r.m5) * t),
          a(e.slice(-2), 0));
      };
    for (let t = 0; t < i.steps.length; t++) {
      let e = i.steps[t],
        n = s.get(t);
      if (n) {
        if ((g(e.approach), p(n.stitches), !1 !== this.options.avoidCompletedSatin))
          for (let e = t; e <= n.last; e++) h.push(tt[i.steps[e].column].polygon);
        t = n.last;
        continue;
      }
      (g(e.approach),
        p(e.candidate.underlay),
        g(e.link),
        p(e.candidate.top),
        "underlay" !== K && !1 !== this.options.avoidCompletedSatin && h.push(tt[e.column].polygon));
    }
    return (
      g(i.exitPath),
      i.exitJump && p([new l.w(c.Mi.fromObject(i.exitJump), o.s.JUMP)]),
      a.length && (a[0].stitchType = o.s.START),
      tv(a)
    );
  } catch (t) {
    if (!(t instanceof t1.X)) throw t;
    throw new ey("routing-failed", t.message);
  }
}
```

## 37. Satin routing: mudne wala satin, doosra tareeka

`travelRouting` ki setting `row-midpoints` na ho tab yeh chalta hai. Har column ki direction travel cost se chunta hai.

File `8255`, line 15976-16327

```js
  let tw = (t) => {
      var e;
      let n = (t) => [...t, t[0]].map(c.Mi.fromObject);
      return (0, f.N6)(n(t.shell), null == (e = t.holes) ? void 0 : e.map(n));
    },
    tb = tt.map((t) => {
      let e = new tY(t.quadStripVertices, {
          ...this.options,
          pullCompensationMm: 0,
          pullCompensationMethod: "keep-rows",
        }),
        n = tw(t.polygon);
      return ((e.getShape = () => n), e);
    });
  try {
    let e,
      n,
      i,
      s,
      a,
      h,
      u = [];
    if (1 === tb.length) {
      let t = new eS(tt[0], this.tolerance, this.options, !1, te[0]);
      ((e = t.startPosition), (n = t.endPosition), (i = [{ index: 0, exit: n }]));
    } else {
      let t = new tN(tb, {
        freeSpace: tw(this.polygon),
        boundaryTolerance: this.tolerance,
        entry: this.options.startPosition,
        exit: this.options.endPosition,
        travelLengthMm: this.options.travelLengthMm,
        travelToleranceMm: this.options.travelToleranceMm,
      });
      if (
        ((e = t.entry.point.getCoordinate()),
        (n = t.exit.point.getCoordinate()),
        "facet-walk" === this.options.routingStrategy)
      ) {
        if (1 !== t.graph.nodes().length) throw Error("Facet walk requires one connected sweep");
        let e = t.graph.node(t.graph.nodes()[0]);
        for (let t of e.spanningTree.edges()) {
          let n = e.spanningTree.edge(t),
            i = tb.indexOf(e.runs[Number(t.v)].run),
            r = tb.indexOf(e.runs[Number(t.w)].run),
            l = n.path.getCoordinates();
          u.push({ a: i, b: r, path: n.fromNode === t.v ? l : [...l].reverse() });
        }
      }
      i = t.travelPlan
        .filter((t) => "runIndex" in t)
        .map((e) => {
          let n = t.graph.node(e.nodeId).runs[e.runIndex].run;
          return { index: tb.indexOf(n), exit: e.exit };
        });
    }
    let p =
      "facet-walk" === this.options.routingStrategy
        ? ((q = tt.map((t) => t.polygon)),
          (Y = e),
          (U = n),
          (V = this.tolerance),
          (0, t$.j)(
            q,
            u.map((t) => {
              var e;
              return { ...t, segments: null != (e = t.segments) ? e : (0, t$.O)(q[t.a], q[t.b], V) };
            }),
            Y,
            U,
            V,
          ))
        : void 0;
    p && (i = p.visits);
    let y = 0;
    if (i.length !== tt.length || new Set(i.map((t) => t.index)).size !== tt.length || i.some((t) => t.index < 0))
      throw new ey("routing-failed", "Sweep Satin route does not visit every column exactly once");
    let x =
        p || "mat" === this.options.travelRouting
          ? void 0
          : new eu(
              $,
              tt.map((t) => t.polygon),
              this.tolerance,
              (null != (P = this.options.travelClearanceMm) ? P : 0.5) * t,
              {
                triangulation: "navmesh" === this.options.travelRouting ? "per-column" : "conforming",
                clearanceRetention: null != (S = this.options.travelClearanceRetention) ? S : 0.95,
                minimumShortcutClearance: (null != (C = this.options.travelMinimumShortcutClearanceMm) ? C : 0.5) * t,
              },
            ),
      M = x || p ? void 0 : new t4.WC($, this.tolerance),
      v = !1 !== this.options.avoidCompletedSatin ? M : void 0,
      w = 0,
      b = new Map(),
      J = (t) => (v ? v.cost(t) : t.reduce((e, n, i) => e + (i ? (0, Q.Io)(t[i - 1], n) : 0), 0)),
      H = p ? 0 : (null != (A = this.options.travelToleranceMm) ? A : r.m5) * t,
      _ = (e, n, i) => {
        var a, h, u, P, S, C;
        let A;
        if (p) {
          let l = i ? p.within(tt.indexOf(i), e, n) : p.travel(y, e, n, "underlay" !== K);
          if (!l) throw new ey("routing-failed", "No path in the planned facet corridor");
          return (0, g.f6)(l, (null != (a = this.options.travelLengthMm) ? a : r.Jn) * t, H);
        }
        if ((0, Q.Io)(e, n) <= this.tolerance) return [];
        if (x) {
          let s = x.route(
            e,
            n,
            (null != (h = this.options.travelLengthMm) ? h : r.Jn) * t,
            i ? tt.indexOf(i) : void 0,
            H,
          );
          if (s) return s.map((t) => new l.w(c.Mi.fromObject(t), o.s.TRAVEL));
          throw new ey(
            "routing-failed",
            "No continuous sewn travel path through the remaining satin and its boundaries",
          );
        }
        if (
          M.canConnectDirectly(
            e,
            n,
            (null != (u = this.options.travelLengthMm) ? u : r.Jn) * t,
            null == i ? void 0 : i.polygon,
          )
        )
          return [e, n].map((t) => new l.w(c.Mi.fromObject(t), o.s.TRAVEL));
        if (v && w && !i)
          return v
            .travel(e, n, (null != (P = this.options.travelLengthMm) ? P : r.Jn) * t, H)
            .map((t) => new l.w(c.Mi.fromObject(t), o.s.TRAVEL));
        i
          ? ((A = null != (S = b.get(i)) ? S : new tI.A(tw(i.polygon))), b.set(i, A))
          : (A = null != s ? s : (s = new tI.A(tw($))));
        let I = A.findPath(f.Pl.createPoint(new d.xp(e.x, e.y)), f.Pl.createPoint(new d.xp(n.x, n.y)));
        if (I.isEmpty() && i) {
          let t = (0, Q.xM)(i.polygon, e, n, this.tolerance);
          t && (I = f.Pl.createLineString(t.map((t) => new d.xp(t.x, t.y))));
        }
        if (I.isEmpty()) throw new ey("routing-failed", "No MAT travel path to the next satin endpoint");
        let T = [e, ...I.getCoordinates(), n].map((t) => new l.w(c.Mi.fromObject(t), o.s.TRAVEL)),
          k = this.containedStitches(T, i, t, $, !0);
        return (0, m._)(
          k.map((t) => t.position),
          (null != (C = this.options.travelLengthMm) ? C : r.Jn) * t,
          H,
        ).map((t) => new l.w(t, o.s.TRAVEL));
      },
      Z = p || tn ? new t6.Mo($, this.tolerance) : void 0,
      ti = [],
      tr = (e, n, i, s, a) => {
        var h, u, f;
        if (!Z) return _(e, n, i);
        let d = null != s ? s : e,
          g = null != a ? a : n,
          m = (null != (h = this.options.travelLengthMm) ? h : r.Jn) * t;
        if (p && !i) {
          let i = p.travel(
              y,
              d,
              g,
              "underlay" !== K,
              (t, i) => !!Z.path(e, i ? n : t.at(-1), d, i ? g : t.at(-1), m, ti, t, !0, !0),
            ),
            s = i && Z.path(e, n, d, g, m, ti, i, !0, !0);
          return s
            ? (0, t6.cx)(s, m, (null != (u = this.options.travelToleranceMm) ? u : r.m5) * t, [d, g])
            : [new l.w(c.Mi.fromObject(n), o.s.JUMP)];
        }
        let x = Z.path(
          e,
          n,
          d,
          g,
          m,
          ti,
          () => {
            try {
              return _(d, g, i).map((t) => t.position);
            } catch (t) {
              return [];
            }
          },
          !!i || !!p,
          !!p,
        );
        return x
          ? (0, t6.cx)(x, m, (null != (f = this.options.travelToleranceMm) ? f : r.m5) * t, [d, g], Z.canShortcut)
          : [new l.w(c.Mi.fromObject(n), o.s.JUMP)];
      },
      to = [];
    for (let n of i) {
      let r,
        s = tt[n.index],
        a = s.sections,
        h = (t) => Math.min((0, Q.Io)(t.left, n.exit), (0, Q.Io)(t.right, n.exit)),
        u = h(a[0]) < h(a[a.length - 1]),
        f = [];
      for (let a of this.options.endPosition && n === i.at(-1) ? [u] : [u, !u])
        for (let i of !1 === this.options.optimizeRailOrder ? [!1] : [!1, !0])
          try {
            let h,
              u = new eS(s, this.tolerance, this.options, i, te[n.index]),
              d = this.plannedColumnRows(t)[n.index];
            tn && (u.featherContext = { sampler: tn, source: d, direction: tl });
            let p = tm(u, n.index, i, a);
            if (!p.every((t) => Number.isFinite(t.position.x) && Number.isFinite(t.position.y)))
              throw new ey("invalid-stitches", "Sweep Satin produced a non-finite compensated stitch");
            tn || this.containedStitches(p, s, t);
            let g = p[0].position,
              m = p[p.length - 1].position,
              y = d.flatMap((t) => (i ? [t.right, t.left] : [t.left, t.right]));
            if (tn) {
              let e = new eS(s, this.tolerance, this.options, i, d).getFullSatin(t).getCoordinates();
              (a && e.reverse(),
                this.containedStitches(
                  e.map((t) => new l.w(c.Mi.fromObject(t), o.s.NORMAL)),
                  s,
                  t,
                ));
            }
            a && y.reverse();
            let x = tn ? y[0] : g,
              M = tn ? y[y.length - 1] : m,
              v = "cover" === K ? [] : this.containedStitches(u.getUnderlayStitches(c.Mi.fromObject(x), t), s, t);
            "underlay" === K &&
              ((g = null != (k = null == (I = v[0]) ? void 0 : I.position) ? k : g),
              (m = null != (R = null == (T = v.at(-1)) ? void 0 : T.position) ? R : g),
              (x = g),
              (M = m),
              (p.length = 0));
            let w = "underlay" !== K && v.length ? tr(v[v.length - 1].position, g, s, void 0, x) : [],
              b = { start: g, end: m, startAnchor: x, endAnchor: M, underlay: v, link: w, top: p },
              P =
                J(v.map((t) => t.position)) +
                J(w.map((t) => t.position)) +
                1e9 * !!w.some((t) => t.stitchType === o.s.JUMP);
            for (let t of to.length ? to : [void 0])
              try {
                let n = tr(
                    null != (L = null == t ? void 0 : t.candidate.end) ? L : e,
                    null != (O = null == (E = v[0]) ? void 0 : E.position) ? O : g,
                    void 0,
                    null != (F = null == t ? void 0 : t.candidate.endAnchor) ? F : e,
                    null != (D = null == (N = v[0]) ? void 0 : N.position) ? D : x,
                  ),
                  i =
                    (null != (G = null == t ? void 0 : t.cost) ? G : 0) +
                    P +
                    J(n.map((t) => t.position)) +
                    1e9 * !!n.some((t) => t.stitchType === o.s.JUMP);
                (!h || i < h.cost - this.tolerance) && (h = { candidate: b, cost: i, approach: n, previous: t });
              } catch (t) {
                r = t;
              }
            h && f.push(h);
          } catch (t) {
            r = t;
          }
      if (!f.length) throw null != r ? r : new ey("routing-failed", "No valid satin orientation");
      ((to = f),
        "underlay" !== K &&
          (Z && !1 !== this.options.avoidCompletedSatin && (Z.complete(ti), (ti = [s.polygon])),
          x ? !1 !== this.options.avoidCompletedSatin && x.complete(n.index) : null == M || M.complete(s.polygon),
          w++),
        y++);
    }
    let ts = tt[i[i.length - 1].index],
      ta = [ts.sections[0], ts.sections[ts.sections.length - 1]].find((t) => eb(n, t) <= this.tolerance);
    for (let e of to)
      try {
        let i = [];
        if (this.options.endPosition && !(this.options.snapEndToRow && "underlay" !== K)) {
          let s = [];
          if (ta && !x && !p && !tn)
            for (let i of [ta.left, ta.right]) {
              let a = [e.candidate.end, i, n];
              if (!a.slice(1).every((t, e) => (0, z.gk)({ start: a[e], end: t }, ts.polygon, this.tolerance))) continue;
              let h = (0, m._)(
                a,
                (null != (B = this.options.travelLengthMm) ? B : r.Jn) * t,
                (null != (X = this.options.travelToleranceMm) ? X : r.m5) * t,
              );
              s.push(h.map((t) => new l.w(c.Mi.fromObject(t), o.s.TRAVEL)));
            }
          try {
            s.push(tr(e.candidate.end, n, void 0, e.candidate.endAnchor, n));
          } catch (t) {
            if (!s.length) throw t;
          }
          i = s.reduce((t, e) => (J(e.map((t) => t.position)) < J(t.map((t) => t.position)) - this.tolerance ? e : t));
        }
        let s = e.cost + J(i.map((t) => t.position)) + 1e9 * !!i.some((t) => t.stitchType === o.s.JUMP),
          h =
            this.options.snapEndToRow && this.options.endPosition && "underlay" !== K
              ? (0, Q.Io)(tM(e.candidate.top.at(-1)), this.options.endPosition)
              : 0;
        (!a ||
          h < a.endDistance - this.tolerance ||
          (Math.abs(h - a.endDistance) <= this.tolerance && s < a.cost - this.tolerance)) &&
          (a = { state: e, exitTravel: i, cost: s, endDistance: h });
      } catch (t) {
        h = t;
      }
    if (!a) throw null != h ? h : new ey("routing-failed", "No travel exit from the final satin");
    let th = [];
    for (let t = a.state; t; t = t.previous) th.push(t);
    th.reverse();
    let tu = [],
      tc = (t) => {
        for (let e = 0; e < t.length; e++) {
          let n = t[e];
          (n.stitchType === o.s.TRIM ||
            n.stitchType === o.s.JUMP ||
            !tu.length ||
            (0, Q.Io)(tu[tu.length - 1].position, n.position) > (e === t.length - 1 ? 0 : this.tolerance)) &&
            tu.push(n);
        }
      },
      tf = (t) => {
        let e = !0;
        for (let n of t) {
          let t = [o.s.START, o.s.NORMAL, o.s.UNDERLAY, o.s.TRAVEL].includes(n.stitchType),
            i = tu.at(-1),
            r = i && [o.s.START, o.s.NORMAL, o.s.UNDERLAY, o.s.TRAVEL].includes(i.stitchType);
          (e && t && r && (0, Q.Io)(i.position, n.position) <= this.tolerance && ty(n, i, 1 === tu.length)) ||
            (tu.push(n), (e = !1));
        }
      };
    for (let { candidate: t, approach: e } of th)
      (tc(e),
        tf([
          new l.w(
            null != (W = null == (j = t.underlay[0]) ? void 0 : j.position) ? W : t.start,
            tu.length ? o.s.TRAVEL : o.s.START,
          ),
        ]),
        tf(t.underlay),
        tc(t.link),
        tf(t.top));
    return (
      tc(a.exitTravel),
      tu.length && (tu[0].stitchType = o.s.START),
      tv(tn ? tu : this.containedStitches(tu, void 0, t, $))
    );
  } catch (t) {
    if (t instanceof ey) throw t;
    throw new ey("routing-failed", "Sweep Satin routing failed: ".concat(t instanceof Error ? t.message : String(t)));
  }
}
```

## 38. Font: size aur font file load karna

Teen size: 70, 140, 210 (7, 14, 21 mm). `sy` font ki JSON file ek baar laakar yaad rakhta hai.

File `editor_page`, line 11988-12008

```js
  sg = { "0.25in": 70, "0.5in": 140, "0.75in": 210 },
  sb = new Map(),
  sw = new Map();
function sv(e) {
  return sm.has(e);
}
async function sy(e) {
  let t = sb.get(e);
  if (t) return t;
  let n = sw.get(e);
  if (n) return n;
  let r = (async () => {
    let t = await fetch("/embroidery_block_fonts/".concat(encodeURIComponent(e), ".json"));
    if (!t.ok) throw Error('Failed to load digitized font "'.concat(e, '": ').concat(t.status));
    let n = await t.json();
    return (sb.set(e, n), sw.delete(e), n);
  })().catch((t) => {
    throw (sw.delete(e), t);
  });
  return (sw.set(e, r), r);
}
```

## 39. Text: letters ko line mein lagana (ready fonts)

Har letter ka scale, jagah, space, tab aur nayi line. Isme kerning nahi hai.

File `editor_page`, line 12009-12055

```js
async function sj(e, t, n) {
  var r, i;
  let l = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : { x: 0, y: 0 },
    { metrics: a, glyphs: s } = await sy(t),
    o = Number(a.emHeight) || Number(a.unitsPerEm) || Number(a.ascent) - Number(a.descent) || 100,
    c = (null != (r = sg[n]) ? r : sg["0.5in"]) / o,
    d = Number(a.spaceAdvance) || 0.35 * o,
    u = (Number(a.ascent) || 0.8 * o) - (Number(a.descent) || -(0.2 * o)),
    h = [],
    p = 0,
    m = 0;
  for (let n of e) {
    if ("\n" === n || "\r" === n) {
      ((p = 0), (m += u));
      continue;
    }
    if ("	" === n) {
      p += 4 * d;
      continue;
    }
    if (" " === n) {
      p += d;
      continue;
    }
    let e = s[sf.has(t) && /^[a-z]$/.test(n) ? n.toUpperCase() : n];
    if (!(null == e || null == (i = e.strokes) ? void 0 : i.length)) {
      console.warn("No digitized glyph for '".concat(n, "' in ").concat(t));
      continue;
    }
    let r = l.x + p * c,
      a = l.y + m * c,
      o = (e, t) => ({ x: r + e * c, y: a + t * c });
    (h.push({
      character: n,
      strokes: e.strokes.map((e) =>
        e.map((e) =>
          (function (e, t) {
            let n = t(e.x, e.y);
            return { ...e, x: n.x, y: n.y };
          })(e, o),
        ),
      ),
    }),
      (p += Number(e.advance) || d));
  }
  return h;
}
```

## 40. Text: letters ko satin shapes banana

Letter ka har stroke ek satin column (`blocks`) ban jaata hai.

File `editor_page`, line 13113-13143

```js
async function s1(e) {
  let { text: t, font: n, size: r, color: i, center: l } = e,
    a = await sJ(t, n, r, { x: 0, y: 0 });
  if (!a.length) throw Error('Could not generate letters for "'.concat(n, '". Try a different font.'));
  let s = (0, sL.z_)(a, l),
    o = await sK(n),
    c = [],
    d = {};
  for (let e of s) {
    if (!e.strokes.length) continue;
    let t = e.strokes.length > 1,
      l = t ? (0, tX.A)() : null;
    for (let a of (l && (d[l] = e.character), e.strokes)) {
      var u;
      let s = new tS.f(!1, i);
      (s.setStitchType("blocks"),
        s.setSplineType(null != (u = e.splineType) ? u : o.splineType),
        s.setOutlineParameters((0, sG.iq)(o.outlineParameters)),
        s.setControlPoints(a),
        l && s.setGroupId(l),
        s.setName(t ? null : e.character),
        s.setTextRole("letter"),
        s.setTextStyle({ italic: !1, bold: !1, underline: !1, underlineShapeId: null }),
        s.setTextFont(n),
        s.setTextSize(r),
        c.push(s));
    }
  }
  if (!c.length) throw Error('Could not generate letters for "'.concat(n, '". Try a different font.'));
  return { shapes: c, groupNames: d };
}
```

## 41. Purane fonts: pehle se sile hue letters

`sV` har letter ki stitch file laata hai, `sq` left se right lagata hai, `sQ` upar-neeche set karta hai (y, g, p, q, j neeche).

File `editor_page`, line 12992-13064

```js
let sV = async (e, t) => {
    let { font: n, size: r } = t;
    if (sF(n)) return [];
    let i = [];
    for (let t of e)
      if (" " !== t && "\n" !== t && "\r" !== t && "	" !== t) {
        let e = t in sX ? sX[t] : sY(t) || (sf.has(n) && /^[a-z]$/.test(t)) ? "".concat(t.toUpperCase(), "_upper") : t,
          l = fetch("/embroidery_fonts/".concat(n, "/").concat(r, "/").concat(e, ".json"))
            .then((t) => {
              if (!t.ok) throw Error("Error fetching ".concat(e, ": ").concat(t.status));
              return t.json();
            })
            .catch((t) => console.log("err", t, "/embroidery_fonts/".concat(n, "/").concat(r, "/").concat(e, ".json")));
        i.push(l);
      }
    return await Promise.all(i);
  },
  sq = function (e, t) {
    let n = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : 0,
      r = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : { x: 0, y: 0 },
      i = 0,
      l = 0;
    for (let a of e)
      if (" " === a) i += 20;
      else if ("	" === a) i += 80;
      else if ("\n" === a || "\r" === a) {
        i = 0;
        continue;
      } else {
        let e = t[l];
        if (!e) {
          console.warn("No shape found for character '".concat(a, "' at shape index ").concat(l));
          continue;
        }
        let s = [...e.stitchPoints.toPoints()],
          { width: o } = e.bounds;
        (s.forEach((e, t) => {
          s[t] = { x: e.x + i + r.x, y: e.y + r.y, type: n2.hi.NORMAL };
        }),
          e.setStitchPoints(new n2.Tv(s)),
          (i += o + n + 2),
          l++);
      }
  },
  sQ = (e, t) => {
    let n = 0;
    t.forEach((e) => {
      let { height: t } = e.bounds;
      t > n && (n = t);
    });
    let r = 0,
      i = 0;
    for (let l of e)
      if ("\n" === l || "\r" === l) r += n;
      else if (" " !== l) {
        let { height: e } = t[i].bounds,
          a = r + (n - e);
        (["y", "g", "p", "q", "j"].includes(l) && (a += e / 3),
          "'" === l || "*" === l
            ? (a = r - e / 6)
            : "," === l
              ? (a = r + (n - e / 1.5))
              : "." === l
                ? (a = r + (n - e))
                : "-" === l && (a = r + (n - e) / 2));
        let s = new n2.Tv([...t[i].stitchPoints]);
        (s.toPoints().forEach((e, t) => {
          s.setPoint(t, { x: e.x, y: e.y + a });
        }),
          t[i].setStitchPoints(s),
          i++);
      }
  };
```

## 42. Custom font: upload aur glyph mangna

Font ki file yaad rakhna, aur sirf naye letters server se mangna.

File `9573`, line 25243-25334

```js
class s {
  get names() {
    return this.fonts.map((t) => t.name);
  }
  getFont(t) {
    return this.fonts.find((e) => e.name === t);
  }
  isCustomFont(t) {
    return this.fonts.some((e) => e.name === t);
  }
  getSizesForFont(t) {
    return [...l.bc];
  }
  getFontMetrics(t) {
    var e, n;
    return null != (n = null == (e = this.getFont(t)) ? void 0 : e.fontMetrics) ? n : null;
  }
  setUploading(t) {
    this.uploading = t;
  }
  setError(t) {
    this.error = t;
  }
  addFontFromUpload(t, e) {
    let n = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : new Set(),
      i = t.replace(/\.[^.]+$/, "").trim() || "Custom Font",
      r = i,
      l = 2;
    for (; this.fonts.some((t) => t.name === r) || n.has(r);) ((r = "".concat(i, " (").concat(l, ")")), (l += 1));
    let s = {
      id: "custom-".concat(Date.now(), "-").concat(Math.random().toString(36).slice(2, 8)),
      name: r,
      fontBase64: e,
      fontSuffix: (function (t) {
        var e;
        let n = t.match(/(\.[^.]+)$/);
        return (null != (e = null == n ? void 0 : n[1]) ? e : ".ttf").toLowerCase();
      })(t),
      glyphs: new Map(),
      fontMetrics: null,
    };
    return ((this.fonts = [...this.fonts, s]), (this.error = null), r);
  }
  async ensureGlyphs(t, e) {
    var n, i, l, s, o, a, h;
    let u = this.getFont(t);
    if (!u) throw Error("Unknown custom font: ".concat(t));
    let c = Array.from(new Set(Array.from(e).filter((t) => " " !== t && "\n" !== t && "\r" !== t && "	" !== t))),
      d = c.filter((t) => {
        let e = u.glyphs.get(t);
        return !e || !e.metrics;
      });
    if (0 === d.length && u.fontMetrics) return;
    let p = await (0, r.iU)({
        font_base64: u.fontBase64,
        characters: (d.length ? d : c).join("") || "A",
        settings: { method: "columns" },
        kerning_characters: c.join("") || "A",
        font_suffix: u.fontSuffix,
      }),
      f = new Map(u.glyphs);
    for (let t of null != (i = p.glyphs) ? i : []) t.character && f.set(t.character, t);
    (null == (n = p.skipped) ? void 0 : n.length) && console.warn("fontstroke skipped characters:", p.skipped);
    let g =
      ((l = u.fontMetrics),
      (s = p.font_metrics)
        ? l
          ? { ...l, ...s, kerning: { ...(null != (a = l.kerning) ? a : {}), ...(null != (h = s.kerning) ? h : {}) } }
          : { ...s, kerning: { ...(null != (o = s.kerning) ? o : {}) } }
        : l);
    this.fonts = this.fonts.map((t) => (t.id === u.id ? { ...t, glyphs: f, fontMetrics: g } : t));
  }
  getGlyph(t, e) {
    var n;
    return null == (n = this.getFont(t)) ? void 0 : n.glyphs.get(e);
  }
  constructor() {
    ((this.fonts = []),
      (this.uploading = !1),
      (this.error = null),
      (0, i.Gn)(this, {
        fonts: i.sH,
        uploading: i.sH,
        error: i.sH,
        names: i.EW,
        addFontFromUpload: i.XI,
        setUploading: i.XI,
        setError: i.XI,
        ensureGlyphs: i.XI,
      }));
  }
}
```

## 43. Custom font: server request `/fontstroke`

Poori font file server ko jaati hai. Letter ko strokes mein todna server karta hai, woh code yahan nahi aata.

File `4364`, line 5534-5553

```js
async function z(t) {
  let e = await fetch("".concat(f, "/fontstroke"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...y() },
    body: JSON.stringify(t),
  });
  if (401 === e.status) {
    {
      let t = "".concat(window.location.pathname).concat(window.location.search);
      window.location.href = "/?redirect=".concat(encodeURIComponent(t));
    }
    throw Error("Unauthenticated");
  }
  if (403 === e.status) throw Error("Custom fonts require an active subscription");
  if (!e.ok) {
    let t = await e.text().catch(() => "");
    throw Error("Fontstroke failed: ".concat(e.statusText).concat(t ? " — ".concat(t) : ""));
  }
  return e.json();
}
```

## 44. Custom font: server ke jawab se letters, aur layout

`u` server ka glyph padhta hai, `c` letters lagata hai (kerning ke saath), `d` text ko center karta hai.

File `9573`, line 24906-25021

```js
77789: (t, e, n) => {
  n.d(e, { Nl: () => u, bc: () => s, su: () => c, z_: () => d });
  var i = n(60298),
    r = n(50368);
  let l = { "0.25in": 70, "0.5in": 140, "0.75in": 210 },
    s = ["0.25in", "0.5in", "0.75in"];
  function o(t, e) {
    if ("object" == typeof t && null !== t && "x" in t) {
      var n;
      return ((n = t.x), e(n, t.y));
    }
    return t;
  }
  function a(t, e) {
    let n = e(t.x, t.y),
      i = { ...t, x: n.x, y: n.y };
    return (void 0 !== t.lTh && (i.lTh = o(t.lTh, e)), void 0 !== t.rTh && (i.rTh = o(t.rTh, e)), i);
  }
  function h(t) {
    let e = (Number(t.ascent) || 0) - (Number(t.descent) || 0);
    return e > 0 ? e : Number(t.units_per_em) || 1e3;
  }
  function u(t) {
    var e;
    let n = t.metrics;
    if (!n) return null;
    let l = null != (e = t.strokes) ? e : [];
    if (!l.length) return null;
    let s = Number(n.units_per_em) || 1e3,
      o = (Number(n.font_size) || Number(t.font_size) || 1) / s,
      h = Number(n.pen_x) || 0,
      u = Number(n.baseline_y) || 0,
      c = (t, e) => ({ x: (t - h) / o, y: (e - u) / o }),
      d = [];
    for (let t of l) {
      if (!t.rails) continue;
      let e = (0, r.k)(t.rails, 2);
      e.length < 4 || d.push(e.map((t) => a(t, c)));
    }
    if (d.length) return { character: t.character, strokesFu: d, metrics: n, splineType: "spiral" };
    let p = [];
    for (let t of l) {
      let e = t.quadstrip;
      if (!e) continue;
      let n = (function (t) {
        var e;
        let n = null != (e = t.points) ? e : [];
        return n.length < 4 ? [] : (0, i.j)(n, 1.5);
      })(e);
      n.length < 4 || p.push(n.map((t) => a(t, c)));
    }
    return p.length ? { character: t.character, strokesFu: p, metrics: n, splineType: "bezier" } : null;
  }
  function c(t, e, n, i) {
    var r, s;
    let o = arguments.length > 4 && void 0 !== arguments[4] ? arguments[4] : { x: 0, y: 0 };
    if (!e.length) return [];
    let u = null != i ? i : e[0].metrics,
      c = (null != (s = l[n]) ? s : l["0.25in"]) / h(u),
      d = null != (r = null == i ? void 0 : i.kerning) ? r : {},
      p = Number(null == i ? void 0 : i.space_advance) || 0.25 * Number(u.units_per_em) || 250,
      f = Number(u.ascent) || 0.8 * h(u),
      g = f - (Number(u.descent) || -(0.2 * h(u))) + (Number(null == i ? void 0 : i.line_gap) || 0),
      m = new Map(e.map((t) => [t.character, t])),
      y = [],
      x = 0,
      M = 0,
      v = null;
    for (let e of t) {
      if ("\n" === e || "\r" === e) {
        ((x = 0), (M += g), (v = null));
        continue;
      }
      if ("	" === e) {
        ((x += 4 * p), (v = null));
        continue;
      }
      if (" " === e) {
        ((x += p), (v = null));
        continue;
      }
      let t = m.get(e);
      if (!t) {
        v = null;
        continue;
      }
      if (v) {
        let t = d["".concat(v).concat(e)];
        "number" == typeof t && (x += t);
      }
      let n = o.x + x * c,
        i = o.y + M * c,
        r = (t, e) => ({ x: n + t * c, y: i + e * c });
      (y.push({ character: e, strokes: t.strokesFu.map((t) => t.map((t) => a(t, r))), splineType: t.splineType }),
        (x += Number(t.metrics.advance) || p),
        (v = e));
    }
    return y;
  }
  function d(t, e) {
    let n = 1 / 0,
      i = 1 / 0,
      r = -1 / 0,
      l = -1 / 0;
    for (let e of t)
      for (let t of e.strokes)
        for (let e of t) ((n = Math.min(n, e.x)), (i = Math.min(i, e.y)), (r = Math.max(r, e.x)), (l = Math.max(l, e.y)));
    if (!Number.isFinite(n)) return t;
    let s = (n + r) / 2,
      o = (i + l) / 2,
      h = e.x - s,
      u = e.y - o,
      c = (t, e) => ({ x: t + h, y: e + u });
    return t.map((t) => ({ ...t, strokes: t.strokes.map((t) => t.map((t) => a(t, c))) }));
  }
},
```

## 45. Custom font: rails se satin ke points

Left aur right kinare se kam points chunna. Galti zyada ho to naya point jodta hai, max 6 baar.

File `9573`, line 10286-10454

```js
50368: (t, e, n) => {
  n.d(e, { k: () => h, o: () => r });
  var i = n(90443);
  function r(t, e) {
    let n = Array.from({ length: Math.max(e - 1, 0) }, () => []),
      i = -1,
      r = null,
      l = (t) => {
        i >= 0 && i < n.length && n[i].push(t);
      };
    for (let e of t) {
      if ("mark" === e.type) {
        ((i = Math.min(e.index, n.length - 1)), r && l(r));
        continue;
      }
      if ("moveTo" === e.type) {
        l((r = { x: e.x, y: e.y }));
        continue;
      }
      if (r) {
        if ("lineTo" === e.type) l((r = { x: e.x, y: e.y }));
        else if ("bezierCurveTo" === e.type) {
          let t = r;
          for (let n = 1; n <= 16; n++) {
            let i = n / 16,
              r = 1 - i;
            l({
              x: r * r * r * t.x + 3 * r * r * i * e.cp1x + 3 * r * i * i * e.cp2x + i * i * i * e.x,
              y: r * r * r * t.y + 3 * r * r * i * e.cp1y + 3 * r * i * i * e.cp2y + i * i * i * e.y,
            });
          }
          r = { x: e.x, y: e.y };
        }
      }
    }
    return n;
  }
  function l(t) {
    let e = Array(t.length);
    e[0] = 0;
    for (let n = 1; n < t.length; n++) e[n] = e[n - 1] + Math.hypot(t[n].x - t[n - 1].x, t[n].y - t[n - 1].y);
    return e;
  }
  function s(t, e, n, i) {
    let r = n,
      l = 1 / 0;
    for (let s = n; s <= i; s++) {
      let n = Math.abs(t[s] - e);
      n < l && ((l = n), (r = s));
    }
    return r;
  }
  function o(t, e, n) {
    let i = [];
    for (let r of n) {
      let n = t[r.l],
        l = e[r.r];
      (i.push({ x: n.x, y: n.y, curve: !r.cornerL }), i.push({ x: l.x, y: l.y, curve: !r.cornerR }));
    }
    return i;
  }
  function a(t, e, n, l) {
    let s = o(t, e, n),
      a = [
        { side: "left", rail: t, key: "l" },
        { side: "right", rail: e, key: "r" },
      ],
      h = new Map();
    for (let { side: t, rail: e, key: o } of a) {
      let a = r((0, i.RO)(s, t), n.length);
      for (let i = 0; i + 1 < n.length; i++) {
        let r = n[i][o],
          s = n[i + 1][o],
          d = Math.min(r, s),
          p = Math.max(r, s);
        if (p - d < 2) continue;
        let f = a[i];
        if (!(f.length < 2))
          for (let n = d + 1; n < p; n++) {
            var u, c;
            let r = (function (t, e) {
              if (0 === e.length) return 1 / 0;
              if (1 === e.length) return Math.hypot(t.x - e[0].x, t.y - e[0].y);
              let n = 1 / 0;
              for (let i = 0; i + 1 < e.length; i++) {
                let r = (function (t, e, n) {
                  let i = n.x - e.x,
                    r = n.y - e.y,
                    l = i * i + r * r;
                  if (l < 1e-12) return Math.hypot(t.x - e.x, t.y - e.y);
                  let s = ((t.x - e.x) * i + (t.y - e.y) * r) / l;
                  return ((s = Math.max(0, Math.min(1, s))), Math.hypot(t.x - (e.x + s * i), t.y - (e.y + s * r)));
                })(t, e[i], e[i + 1]);
                r < n && (n = r);
              }
              return n;
            })(e[n], f);
            r > l &&
              r > (null != (c = null == (u = h.get(i)) ? void 0 : u.dist) ? c : 0) &&
              h.set(i, { span: i, side: t, index: n, dist: r });
          }
      }
    }
    return h;
  }
  function h(t) {
    var e, n, i, r;
    let h = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : 2,
      u = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : 6,
      c = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : 0,
      d = (null != (e = t.left) ? e : []).map((t) => {
        let [e, n] = t;
        return { x: e, y: n };
      }),
      p = (null != (n = t.right) ? n : []).map((t) => {
        let [e, n] = t;
        return { x: e, y: n };
      });
    if (d.length < 2 || p.length < 2) return [];
    let f = [];
    for (let e of null != (i = t.knots) ? i : []) {
      if (!Number.isInteger(e.l) || !Number.isInteger(e.r) || e.l < 0 || e.r < 0 || e.l >= d.length || e.r >= p.length)
        continue;
      let t = f[f.length - 1];
      (t && t.l === e.l && t.r === e.r) || f.push({ l: e.l, r: e.r, cornerL: !!e.corner_l, cornerR: !!e.corner_r });
    }
    if (f.length < 2) return [];
    let g = l(d),
      m = l(p),
      y = f.map((t) => Math.hypot(d[t.l].x - p[t.r].x, d[t.l].y - p[t.r].y)).sort((t, e) => t - e),
      x = Math.max(h, 0.06 * (null != (r = y[Math.floor(y.length / 2)]) ? r : 0)),
      M = (t) => {
        let e,
          n,
          i = f[t.span],
          r = f[t.span + 1];
        if ("left" === t.side) {
          let l = (g[(e = t.index)] - g[i.l]) / (g[r.l] - g[i.l] || 1);
          n = s(m, m[i.r] + l * (m[r.r] - m[i.r]), Math.min(i.r, r.r), Math.max(i.r, r.r));
        } else {
          let l = (m[(n = t.index)] - m[i.r]) / (m[r.r] - m[i.r] || 1);
          e = s(g, g[i.l] + l * (g[r.l] - g[i.l]), Math.min(i.l, r.l), Math.max(i.l, r.l));
        }
        return (
          (e !== i.l || n !== i.r) &&
          (e !== r.l || n !== r.r) &&
          (f.splice(t.span + 1, 0, { l: e, r: n, cornerL: !1, cornerR: !1 }), !0)
        );
      },
      v = !1;
    for (let t = 0; t < u && !v; t++) {
      let t = (function (t, e, n, i) {
        let r = null;
        for (let l of a(t, e, n, i).values()) (!r || l.dist > r.dist) && (r = l);
        return r;
      })(d, p, f, x);
      if (t) {
        if (!M(t)) break;
      } else v = !0;
    }
    for (let t = 0; t < c && !v; t++) {
      let t = [...a(d, p, f, x).values()].sort((t, e) => e.span - t.span),
        e = 0;
      for (let n of t) M(n) && e++;
      0 === e && (v = !0);
    }
    return o(d, p, f);
  }
},
```

## 46. Custom font: strip se satin ke points

Rails na milein tab yeh chalta hai. Line saaf karna, 60 degree par todna, curve banana.

File `9573`, line 12875-12995

```js
60298: (t, e, n) => {
  n.d(e, { j: () => l });
  let i = (60 * Math.PI) / 180;
  function r(t, e) {
    if (0 === t.length) return [];
    let n = [{ type: "moveTo", curve: !1, lTh: { x: 0, y: 0 }, rTh: { x: 0, y: 0 }, x: t[0].x, y: t[0].y }];
    if (1 === t.length) return n;
    let i = 0;
    for (let r of e)
      (!(function (t, e, n, i) {
        let r = i - n + 1;
        if (!(r <= 1)) {
          if (2 === r)
            return t.push({ type: "lineTo", curve: !1, lTh: { x: 0, y: 0 }, rTh: { x: 0, y: 0 }, x: e[i].x, y: e[i].y });
          for (let r = n; r < i; r++) {
            let l = e[Math.max(n, r - 1)],
              s = e[r],
              o = e[r + 1],
              a = e[Math.min(i, r + 2)];
            t.push({
              type: "bezierCurveTo",
              curve: !0,
              lTh: { x: s.x + (o.x - l.x) / 6, y: s.y + (o.y - l.y) / 6 },
              rTh: { x: o.x - (a.x - s.x) / 6, y: o.y - (a.y - s.y) / 6 },
              x: o.x,
              y: o.y,
            });
          }
        }
      })(n, t, i, r),
        (i = r));
    return n;
  }
  function l(t) {
    let e = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : 1.5,
      n = [],
      l = [];
    for (let e = 0; e + 1 < t.length; e += 2) {
      let i = t[e],
        r = t[e + 1],
        s = Array.isArray(i) ? Number(i[0]) : i.x,
        o = Array.isArray(i) ? Number(i[1]) : i.y,
        a = Array.isArray(r) ? Number(r[0]) : r.x,
        h = Array.isArray(r) ? Number(r[1]) : r.y;
      [s, o, a, h].every(Number.isFinite) && (n.push({ x: s, y: o }), l.push({ x: a, y: h }));
    }
    if (n.length < 2) return [];
    let s = n.map((t, e) => ({ x: (t.x + l[e].x) * 0.5, y: (t.y + l[e].y) * 0.5 })),
      o = Math.max(0.06, Math.min(0.15 * e, 0.28)),
      a = (function (t, e, n) {
        if (0 === e.length) return [];
        let i = [e[0]];
        for (let r = 1; r < e.length; r++) {
          let l = e[r],
            s = t[i[i.length - 1]],
            o = t[l];
          Math.hypot(o.x - s.x, o.y - s.y) > n && i.push(l);
        }
        let r = e[e.length - 1];
        return (i[i.length - 1] !== r && i.push(r), i);
      })(
        s,
        (function (t, e) {
          let n = t.length;
          if (n <= 2) return Array.from({ length: n }, (t, e) => e);
          let i = new Uint8Array(n);
          ((i[0] = 1), (i[n - 1] = 1));
          let r = (t, e, n) => {
              let i = n.x - e.x,
                r = n.y - e.y,
                l = i * i + r * r;
              if (l < 1e-12) return Math.hypot(t.x - e.x, t.y - e.y);
              let s = ((t.x - e.x) * i + (t.y - e.y) * r) / l;
              return ((s = Math.max(0, Math.min(1, s))), Math.hypot(t.x - (e.x + s * i), t.y - (e.y + s * r)));
            },
            l = (n, s) => {
              let o = 0,
                a = -1,
                h = t[n],
                u = t[s];
              for (let e = n + 1; e < s; e++) {
                let n = r(t[e], h, u);
                n > o && ((o = n), (a = e));
              }
              a >= 0 && o > e && ((i[a] = 1), l(n, a), l(a, s));
            };
          l(0, n - 1);
          let s = [];
          for (let t = 0; t < n; t++) i[t] && s.push(t);
          return s;
        })(s, e),
        o,
      );
    if (a.length < 2)
      return [
        { type: "moveTo", curve: !1, lTh: { x: 0, y: 0 }, rTh: { x: 0, y: 0 }, x: n[0].x, y: n[0].y },
        { type: "moveTo", curve: !1, lTh: { x: 0, y: 0 }, rTh: { x: 0, y: 0 }, x: l[0].x, y: l[0].y },
      ];
    let h = a.map((t) => n[t]),
      u = a.map((t) => l[t]),
      c = a.map((t) => s[t]),
      d = [];
    for (let t = 1; t < c.length - 1; t++)
      (function (t, e, n) {
        let r = e.x - t.x,
          l = e.y - t.y,
          s = n.x - e.x,
          o = n.y - e.y,
          a = Math.hypot(r, l),
          h = Math.hypot(s, o);
        return 0 !== a && 0 !== h && Math.acos(Math.max(-1, Math.min(1, (r * s + l * o) / (a * h)))) >= i;
      })(c[t - 1], c[t], c[t + 1]) && d.push(t);
    d.push(c.length - 1);
    let p = r(h, d),
      f = r(u, d),
      g = Math.min(p.length, f.length),
      m = [];
    for (let t = 0; t < g; t++) (m.push(p[t]), m.push(f[t]));
    return m;
  }
},
```

## 47. Arc text

Text ke liye gol raasta banana.

File `2723`, line 9746-9812

```js
87503: (e, t, r) => {
  r.d(t, {
    Jr: () => o,
    Mo: () => p,
    Vo: () => a,
    Vq: () => h,
    Xz: () => s,
    hd: () => u,
    jO: () => i,
    oR: () => l,
    uD: () => n,
  });
  let n = 15,
    l = 330,
    o = 120,
    i = "Arc Text";
  function s(e) {
    return Number.isFinite(e) ? Math.min(l, Math.max(n, e)) : o;
  }
  function a(e) {
    let { mid: t, direction: r } = e,
      n = (s(e.degrees) * Math.PI) / 180,
      l = Math.max(0.001, e.arcLength) / n,
      o = "up" === r ? 1 : -1,
      i = { x: t.x, y: t.y + o * l },
      a = 2 * Math.max(1, Math.ceil((180 * n) / Math.PI / 30 / 2)),
      h = [];
    for (let e = 0; e <= a; e++) {
      let t = -n / 2 + (n * e) / a;
      h.push({ x: i.x + l * Math.sin(t), y: i.y - o * l * Math.cos(t), curve: !0 });
    }
    return h;
  }
  function h(e) {
    return 1.1 * Math.max(1, e);
  }
  function u(e) {
    if (e.controlPoints.length > 0) return;
    let t = e.stitchPoints.toFloat32Array();
    if (t.length < 3) return;
    let r = 1 / 0,
      n = 1 / 0,
      l = -1 / 0,
      o = -1 / 0;
    for (let e = 0; e + 1 < t.length; e += 3)
      ((r = Math.min(r, t[e])), (n = Math.min(n, t[e + 1])), (l = Math.max(l, t[e])), (o = Math.max(o, t[e + 1])));
    e.setControlPoints([
      { x: r, y: n, curve: !1 },
      { x: l, y: n, curve: !1 },
      { x: l, y: o, curve: !1 },
      { x: r, y: o, curve: !1 },
    ]);
  }
  function p() {
    return {
      startT: 0,
      endT: 1,
      align: "center",
      offsetNormal: 0,
      rotateToPath: !0,
      reverse: !1,
      repeat: !1,
      keepSpacing: !0,
      hideReference: !0,
    };
  }
},
```

## 48. Text ko kisi bhi raaste par lagana

Har letter raaste ke angle par ghoomta hai, par mudta nahi.

File `9573`, line 23183-23655

```js
63692: (t, e, n) => {
  n.d(e, {
    Dx: () => E,
    Hh: () => k,
    Jg: () => p,
    LM: () => m,
    Ph: () => d,
    QL: () => L,
    Ri: () => N,
    UT: () => h,
    Zh: () => o,
    Zx: () => S,
    _j: () => M,
    cd: () => T,
    cj: () => P,
    cu: () => g,
    e5: () => b,
    gO: () => f,
    ly: () => a,
    oJ: () => x,
    rG: () => R,
    rK: () => c,
    wP: () => u,
    xm: () => w,
  });
  var i = n(25675),
    r = n(29296),
    l = n(26131);
  let s = { deltaT: 0, offsetNormal: 0, rotation: 0 },
    o = 64,
    a = {
      startT: 0,
      endT: 1,
      align: "center",
      offsetNormal: 0,
      rotateToPath: !0,
      reverse: !1,
      repeat: !1,
      spacingMode: "fill",
      keepSpacing: !1,
      count: 3,
      distance: 0,
      hideReference: !1,
    };
  function h(t) {
    return t.map((t) => {
      let e = { ...t };
      return (
        t.lTh && "object" == typeof t.lTh && (e.lTh = { x: t.lTh.x, y: t.lTh.y }),
        t.rTh && "object" == typeof t.rTh && (e.rTh = { x: t.rTh.x, y: t.rTh.y }),
        e
      );
    });
  }
  function u(t) {
    return { ...t };
  }
  function c(t) {
    var e;
    return {
      pathShapeId: t.pathShapeId,
      prototypes: t.prototypes.map((t) => ({
        primaryShapeId: t.primaryShapeId,
        controlPoints: h(t.controlPoints),
        holesControlPoints: t.holesControlPoints.map(h),
        splineType: t.splineType,
        isClosed: t.isClosed,
        shapeJson: JSON.parse(JSON.stringify(t.shapeJson)),
      })),
      units: t.units.map((t) => [...t]),
      instanceShapeIds: [...t.instanceShapeIds],
      params: u(t.params),
      instanceOffsets: d(t.instanceOffsets),
      pathStitchTypeBeforeHide: null != (e = t.pathStitchTypeBeforeHide) ? e : null,
    };
  }
  function d(t, e) {
    let n = Array.isArray(t)
      ? t.map((t) => ({
          deltaT: Number.isFinite(Number(null == t ? void 0 : t.deltaT)) ? Number(t.deltaT) : 0,
          offsetNormal: Number.isFinite(Number(null == t ? void 0 : t.offsetNormal)) ? Number(t.offsetNormal) : 0,
          rotation: Number.isFinite(Number(null == t ? void 0 : t.rotation)) ? Number(t.rotation) : 0,
        }))
      : [];
    if (null == e) return n;
    let i = n.slice(0, e);
    for (; i.length < e;) i.push({ ...s });
    return i;
  }
  function p(t, e, n) {
    let i = 0;
    for (let l = 0; l < e.length; l++) {
      var r;
      let s = null != (r = e[l]) ? r : 0;
      for (let e = 0; e < s; e++) if (t[i + e] === n) return l;
      i += s;
    }
    return null;
  }
  function f(t, e, n) {
    var i, r;
    let l = 0;
    for (let t = 0; t < n; t++) l += null != (i = e[t]) ? i : 0;
    let s = null != (r = e[n]) ? r : 0;
    return t.slice(l, l + s);
  }
  function g(t) {
    let e = { ...a, ...(null != t ? t : {}) },
      n = Math.max(0, Math.min(1, e.startT)),
      i = Math.max(0, Math.min(1, e.endT));
    return {
      ...e,
      startT: n,
      endT: i,
      reverse: !!e.reverse,
      rotateToPath: !1 !== e.rotateToPath,
      count: Math.min(o, Math.max(1, Math.round(Number.isFinite(e.count) ? e.count : a.count))),
      distance: Math.max(0, Number.isFinite(e.distance) ? e.distance : 0),
      hideReference: !!e.hideReference,
      keepSpacing: !!e.keepSpacing,
      align: "baseline" === e.align || "top" === e.align ? e.align : "center",
      offsetNormal: Number.isFinite(e.offsetNormal) ? e.offsetNormal : 0,
      spacingMode: "count" === e.spacingMode ? "count" : "fill",
    };
  }
  function m(t) {
    return ((t % 1) + 1) % 1;
  }
  function y(t, e, n) {
    if (!n) return Math.max(1e-9, e - t);
    let i = e - t;
    return (i <= 1e-9 && (i += 1), i);
  }
  function x(t, e, n, i) {
    let r = y(t, e, i),
      l = t + r * Math.max(0, Math.min(1, n));
    return i ? m(l) : Math.max(t, Math.min(e, l));
  }
  function M(t) {
    let e = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : 4,
      n = arguments.length > 2 && void 0 !== arguments[2] && arguments[2],
      r = (0, i.YT)(t, e, Math.min(1, e), 4 * e);
    if (0 === r.length) return { points: [], cumulative: [], totalLength: 0, isClosed: !1 };
    if (1 === r.length) return { points: [...r], cumulative: [0], totalLength: 0, isClosed: !1 };
    let l = [0],
      s = 0;
    for (let t = 1; t < r.length; t++) {
      let e = r[t - 1],
        n = r[t];
      ((s += Math.hypot(n.x - e.x, n.y - e.y)), l.push(s));
    }
    let o = r[0],
      a = r[r.length - 1],
      h = Math.hypot(o.x - a.x, o.y - a.y),
      u = !!n;
    if (u && h > 0.5) {
      let t = Math.max(1, Math.ceil(h / e));
      for (let e = 1; e <= t; e++) {
        let n = e / t;
        (r.push({ x: a.x + (o.x - a.x) * n, y: a.y + (o.y - a.y) * n }), (s += h / t), l.push(s));
      }
    }
    return { points: r, cumulative: l, totalLength: s, isClosed: u };
  }
  function v(t, e) {
    let { points: n, cumulative: i, totalLength: r } = t;
    if (0 === n.length) return { x: 0, y: 0 };
    if (1 === n.length || r <= 1e-9) return { ...n[0] };
    let l = Math.max(0, Math.min(r, e)),
      s = 1;
    for (; s < i.length && i[s] < l;) s++;
    let o = Math.min(s, n.length - 1),
      a = Math.max(0, o - 1),
      h = i[a],
      u = Math.max(1e-9, i[o] - h),
      c = (l - h) / u,
      d = n[a],
      p = n[o];
    return { x: d.x + (p.x - d.x) * c, y: d.y + (p.y - d.y) * c };
  }
  function w(t, e) {
    let n = t.isClosed ? m(e) : Math.max(0, Math.min(1, e));
    return (function (t, e) {
      let { points: n, cumulative: i, totalLength: r } = t;
      if (0 === n.length) return { point: { x: 0, y: 0 }, tangent: { x: 1, y: 0 }, normal: { x: 0, y: -1 }, angle: 0 };
      if (1 === n.length || r <= 1e-9)
        return { point: { ...n[0] }, tangent: { x: 1, y: 0 }, normal: { x: 0, y: -1 }, angle: 0 };
      let l = Math.max(0, Math.min(r, e)),
        s = 1;
      for (; s < i.length && i[s] < l;) s++;
      let o = Math.min(s, n.length - 1),
        a = Math.max(0, o - 1),
        h = i[a],
        u = Math.max(1e-9, i[o] - h),
        c = (l - h) / u,
        d = n[a],
        p = n[o],
        f = { x: d.x + (p.x - d.x) * c, y: d.y + (p.y - d.y) * c },
        g = Math.max(0, l - Math.min(8, 0.02 * r)),
        m = Math.min(r, l + Math.min(8, 0.02 * r)),
        y = v(t, g),
        x = v(t, m),
        M = x.x - y.x,
        w = x.y - y.y,
        P = Math.hypot(M, w) || 1;
      M /= P;
      let b = Math.atan2((w /= P), M);
      return { point: f, tangent: { x: M, y: w }, normal: { x: -w, y: M }, angle: b };
    })(t, n * t.totalLength);
  }
  function P(t, e) {
    if (0 === t.points.length || t.totalLength <= 1e-9 || 1 === t.points.length) return 0;
    let n = 0,
      i = 1 / 0;
    for (let l = 1; l < t.points.length; l++) {
      let s = t.points[l - 1],
        o = t.points[l],
        a = (0, r.tw)(e.x, e.y, s, o),
        h = s.x + (o.x - s.x) * a,
        u = s.y + (o.y - s.y) * a,
        c = (h - e.x) ** 2 + (u - e.y) ** 2;
      c < i && ((i = c), (n = t.cumulative[l - 1] + (t.cumulative[l] - t.cumulative[l - 1]) * a));
    }
    return n / t.totalLength;
  }
  function b(t) {
    if (0 === t.length) return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 1, height: 1 };
    let e = (0, l.UX)(t),
      n = Math.max(1e-6, e.width),
      i = Math.max(1e-6, e.height);
    return { minX: e.topLeft.x, minY: e.topLeft.y, maxX: e.topLeft.x + n, maxY: e.topLeft.y + i, width: n, height: i };
  }
  function S(t, e) {
    let n = t.minX + t.width / 2;
    return "top" === e ? { x: n, y: t.minY } : "baseline" === e ? { x: n, y: t.maxY } : { x: n, y: t.minY + t.height / 2 };
  }
  function T(t, e, n) {
    let i = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : 0,
      r = e.rotateToPath ? w(t, n).angle : 0;
    return (e.reverse && (r += Math.PI), r + i);
  }
  function I(t, e, n, i) {
    let r = { x: t.x - e.x + n.x, y: t.y - e.y + n.y };
    if (1e-12 > Math.abs(i)) return r;
    let l = Math.cos(i),
      s = Math.sin(i),
      o = r.x - n.x,
      a = r.y - n.y;
    return { x: n.x + o * l - a * s, y: n.y + o * s + a * l };
  }
  function C(t, e, n, i, r) {
    var l;
    let s = arguments.length > 5 && void 0 !== arguments[5] ? arguments[5] : 0,
      o = S(e, i.align),
      a = w(n, r),
      h = T(n, i, r, s),
      u = null != (l = i.offsetNormal) ? l : 0,
      c = { x: a.point.x + a.normal.x * u, y: a.point.y + a.normal.y * u };
    return t.map((t) =>
      (function (t, e, n, i) {
        let r = I(t, e, n, i),
          l = { ...t, x: r.x, y: r.y };
        return (
          "object" == typeof t.lTh && t.lTh ? (l.lTh = I(t.lTh, e, n, i)) : "number" == typeof t.lTh && (l.lTh = t.lTh + i),
          "object" == typeof t.rTh && t.rTh ? (l.rTh = I(t.rTh, e, n, i)) : "number" == typeof t.rTh && (l.rTh = t.rTh + i),
          l
        );
      })(t, o, c, h),
    );
  }
  function A(t, e, n) {
    let i = Math.max(1, n);
    return e.repeat ? t % i : Math.min(t, i - 1);
  }
  function R(t, e) {
    let n = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : 1,
      i = arguments.length > 3 && void 0 !== arguments[3] && arguments[3],
      r = arguments.length > 4 ? arguments[4] : void 0,
      l = Math.max(1, n);
    if (!t.repeat) return l;
    if ("count" === t.spacingMode) return Math.min(o, Math.max(1, t.count));
    let s = Math.max(0, e * y(t.startT, t.endT, i)),
      a = null != r ? r : (t) => 0,
      h = 0,
      u = 0;
    for (; h < o;) {
      let t = Math.max(0, a(h)),
        e = u + (t > 1e-6 ? t : s > 1e-6 ? 0.05 * s : 1),
        n = h + 1;
      if (e > s + 1e-6) break;
      ((u = e), (h = n));
    }
    return Math.max(1, h);
  }
  function N(t, e) {
    let n,
      i,
      r = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : 1,
      l = arguments.length > 3 && void 0 !== arguments[3] && arguments[3],
      s = t.startT,
      o = t.endT,
      a = Math.max(0, e * y(s, o, l)),
      h = (n = Array.isArray(r) ? r : Array.from({ length: R(t, e, r, l) }, () => 0)).length;
    if (0 === h) return [];
    if (1 === h) return [{ centerT: x(s, o, 0.5, l) }];
    let u = n.reduce((t, e) => t + Math.max(0, e), 0),
      c = l && y(s, o, !0) > 1 - 1e-6,
      d = c ? h : h - 1;
    if (d > 0 && a >= u) i = (a - u) / d;
    else {
      let e = c ? h : Math.max(1, h - 1),
        n = [];
      for (let i = 0; i < h; i++) {
        let r = i / e;
        (t.reverse && (r = 1 - r), n.push(x(s, o, r, l)));
      }
      return n.map((t) => ({ centerT: t }));
    }
    let p = [],
      f = 0;
    for (let e = 0; e < h; e++) {
      let r = Math.max(0, n[e]);
      f += r / 2;
      let h = a > 1e-9 ? f / a : 0.5;
      ((h = Math.max(0, Math.min(1, h))), t.reverse && (h = 1 - h), p.push(x(s, o, h, l)), (f += r / 2 + i));
    }
    return p.map((t) => ({ centerT: t }));
  }
  function E(t, e, n, i, r) {
    if (0 === t.length || 0 === e.length) return [];
    let l = e
        .map((t, e) => ({ unit: t, i: e }))
        .sort((e, n) => {
          let i = (e) => {
            let n = 1 / 0;
            for (let l of e) {
              var i, r;
              for (let e of null != (r = null == (i = t[l]) ? void 0 : i.controlPoints) ? r : []) n = Math.min(n, e.x);
            }
            return n;
          };
          return i(e.unit) - i(n.unit);
        }),
      o = l.map((t) => e[t.i]),
      a = o.map((e, n) =>
        (function (t, e, n) {
          let i = e[n];
          return i && 0 !== i.length
            ? Math.max(
                0,
                b(
                  i.flatMap((e) => {
                    var n, i;
                    return null != (i = null == (n = t[e]) ? void 0 : n.controlPoints) ? i : [];
                  }),
                ).width,
              )
            : 0;
        })(t, o, n),
      ),
      h = Array.from(
        {
          length: R(i, n.totalLength, o.length, n.isClosed, (t) => {
            var e;
            return null != (e = a[A(t, i, o.length)]) ? e : 0;
          }),
        },
        (t, e) => {
          var n;
          return null != (n = a[A(e, i, o.length)]) ? n : 0;
        },
      ),
      u = i.keepSpacing && !i.repeat,
      c = (e) => o[e].flatMap((e) => t[e].controlPoints),
      p = u
        ? (function (t, e, n) {
            let i = arguments.length > 3 && void 0 !== arguments[3] && arguments[3];
            if (0 === n.length) return [];
            let r = t.startT,
              l = t.endT,
              s = Math.max(0, e * y(r, l, i)),
              o = 1 / 0,
              a = -1 / 0;
            for (let t of n) ((o = Math.min(o, t.minX)), (a = Math.max(a, t.maxX)));
            let h = Math.max(0, a - o),
              u = h > s && h > 1e-9 ? s / h : 1,
              c = (s - h * u) / 2;
            return n.map((e) => {
              let n = (e.minX + e.maxX) / 2 - o,
                a = s > 1e-9 ? (c + n * u) / s : 0.5;
              return ((a = Math.max(0, Math.min(1, a))), t.reverse && (a = 1 - a), { centerT: x(r, l, a, i) });
            });
          })(
            i,
            n.totalLength,
            o.map((t, e) => b(c(e))),
            n.isClosed,
          )
        : N(i, n.totalLength, h, n.isClosed),
      f = d(r, p.length),
      g = u ? b(t.flatMap((t) => t.controlPoints)) : null;
    return p.map((e, r) => {
      var a, h, u;
      let d = A(r, i, o.length),
        p = l[d].i,
        y = o[d],
        x = b(c(d)),
        M = g ? { ...x, minY: g.minY, maxY: g.maxY, height: g.height } : x,
        v = null != (a = f[r]) ? a : s,
        w = (function (t, e, n) {
          let i = t + e;
          return n ? m(i) : Math.max(0, Math.min(1, i));
        })(e.centerT, v.deltaT, n.isClosed),
        P = (null != (h = i.offsetNormal) ? h : 0) + v.offsetNormal,
        S = null != (u = v.rotation) ? u : 0,
        T = { ...i, offsetNormal: P };
      return {
        unitIndex: p,
        centerT: w,
        offsetNormal: P,
        rotation: S,
        members: y.map((e) => {
          let i = t[e];
          return {
            protoIndex: e,
            controlPoints: C(i.controlPoints, M, n, T, w, S),
            holesControlPoints: i.holesControlPoints.map((t) => C(t, M, n, T, w, S)),
          };
        }),
      };
    });
  }
  function L(t) {
    return t.points.length >= 2 && t.totalLength > 0.001;
  }
  function k(t) {
    let e;
    if (
      !t ||
      "object" != typeof t ||
      "string" != typeof t.pathShapeId ||
      !Array.isArray(t.prototypes) ||
      !Array.isArray(t.instanceShapeIds)
    )
      return null;
    let n = t.prototypes.map((t) => {
      var e, n;
      return {
        primaryShapeId: String(t.primaryShapeId),
        controlPoints: h(null != (e = t.controlPoints) ? e : []),
        holesControlPoints: Array.isArray(t.holesControlPoints) ? t.holesControlPoints.map((t) => h(null != t ? t : [])) : [],
        splineType: "bezier" === t.splineType || "catmull" === t.splineType ? t.splineType : "spiral",
        isClosed: !!t.isClosed,
        shapeJson: null != (n = t.shapeJson) ? n : {},
      };
    });
    return (
      (e =
        Array.isArray(t.units) && t.units.length > 0
          ? t.units.map((t) => (Array.isArray(t) ? t : []).map((t) => Number(t)))
          : Array.from({ length: n.length }, (t, e) => [e])),
      {
        pathShapeId: t.pathShapeId,
        prototypes: n,
        units: e,
        instanceShapeIds: t.instanceShapeIds.map(String),
        params: g(t.params),
        instanceOffsets: d(t.instanceOffsets),
        pathStitchTypeBeforeHide: "string" == typeof t.pathStitchTypeBeforeHide ? t.pathStitchTypeBeforeHide : null,
      }
    );
  }
},
```

## 49. Bold, italic, underline: formulas

`_Y` italic ka jhukaav, `Tf` bold ki chaudai, `bg` underline ki patti. Upar numbers hain: 0.25, 0.3, 0.12, 0.06.

File `2723`, line 6023-6104

```js
66440: (e, t, r) => {
  r.d(t, {
    JU: () => i,
    Ks: () => h,
    LE: () => c,
    Rn: () => n,
    Tf: () => f,
    Xn: () => l,
    _Y: () => u,
    bg: () => p,
    jU: () => o,
  });
  let n = 0.25,
    l = 0.3,
    o = 0.12,
    i = 0.06;
  function s(e, t) {
    return "object" == typeof e && null !== e && "x" in e ? t(e.x, e.y) : e;
  }
  function a(e, t) {
    let r = t(e.x, e.y);
    return { ...e, x: r.x, y: r.y, lTh: s(e.lTh, t), rTh: s(e.rTh, t) };
  }
  function h(e) {
    let t = 1 / 0,
      r = 1 / 0,
      n = -1 / 0,
      l = -1 / 0;
    for (let o of e)
      for (let e of o.transformedControlPoints)
        ((t = Math.min(t, e.x)), (r = Math.min(r, e.y)), (n = Math.max(n, e.x)), (l = Math.max(l, e.y)));
    return Number.isFinite(t)
      ? { minX: t, minY: r, maxX: n, maxY: l, midY: (r + l) / 2 }
      : { minX: 0, minY: 0, maxX: 0, maxY: 0, midY: 0 };
  }
  function u(e, t, r) {
    return e.map((e) => a(e, (e, n) => ({ x: e + r * (n - t), y: n })));
  }
  function p(e, t, r, n) {
    let l = Math.min(e, t),
      o = Math.max(e, t) - l,
      i = [];
    for (let e of o < 1e-6 ? [0] : [0, 0.5, 1]) {
      let t = l + o * e;
      (i.push({ x: t, y: r - n, curve: !1 }), i.push({ x: t, y: r + n, curve: !1 }));
    }
    return i;
  }
  function f(e, t) {
    if (e.length < 4 || e.length % 2 != 0) {
      let r = 0,
        n = 0;
      for (let t of e) ((r += t.x), (n += t.y));
      ((r /= e.length || 1), (n /= e.length || 1));
      let l = 1 + t;
      return e.map((e) => a(e, (e, t) => ({ x: r + (e - r) * l, y: n + (t - n) * l })));
    }
    let r = e.map((e) => ({ ...e }));
    for (let e = 0; e < r.length; e += 2) {
      let n = r[e],
        l = r[e + 1],
        o = l.x - n.x,
        i = l.y - n.y,
        s = o * t * 0.5,
        h = i * t * 0.5,
        u = (e, t) => ({ x: e - s, y: t - h }),
        p = (e, t) => ({ x: e + s, y: t + h });
      ((r[e] = a(n, u)), (r[e + 1] = a(l, p)));
    }
    return r;
  }
  function c(e) {
    let t = new Map();
    for (let n of e) {
      var r;
      let e = null != (r = n.groupId) ? r : n.id,
        l = t.get(e);
      l ? l.push(n) : t.set(e, [n]);
    }
    return Array.from(t.values());
  }
},
```

## 50. Bold, italic, underline: lagana

Upar wale formulas ko chune hue letters par lagana.

File `2723`, line 5147-5248

```js
class t_ {
  execute() {
    if (!this.snapshots.length) return;
    let e = this.snapshots.map((e) => e.shape),
      t = (0, tA.LE)(e),
      r = "italic" === this.kind ? (this.enable ? -tA.Rn : tA.Rn) : this.enable ? tA.Xn : -tA.Xn;
    for (let e of t) {
      let { midY: t } = (0, tA.Ks)(e);
      for (let n of e) {
        let e = n.transformedControlPoints.map((e) => ({ ...e })),
          l = "italic" === this.kind ? (0, tA._Y)(e, t, r) : (0, tA.Tf)(e, r);
        (n.setControlPoints(l), n.resetTransform(), n.setPixiRef(null));
        let o = { ...n.textStyle };
        ("italic" === this.kind ? (o.italic = this.enable) : (o.bold = this.enable),
          n.setTextStyle(o),
          n.computeStitchPoints());
      }
    }
  }
  undo() {
    this.snapshots.forEach((e) => {
      let { shape: t, oldControlPoints: r, oldTextStyle: n } = e;
      (t.setControlPoints(r.map((e) => ({ ...e }))),
        t.setTextStyle({ ...n }),
        t.resetTransform(),
        t.setPixiRef(null),
        t.computeStitchPoints());
    });
  }
  redo() {
    this.execute();
  }
  getDescription() {
    let e = this.snapshots.length,
      t = this.enable ? "Apply" : "Remove",
      r = "italic" === this.kind ? "italic" : "bold";
    return 1 === e ? "".concat(t, " ").concat(r) : "".concat(t, " ").concat(r, " (").concat(e, " shapes)");
  }
  constructor(e, t) {
    let r = e.filter((e) => "letter" === e.textRole);
    this.kind = t;
    let n = r.length > 0 && r.every((e) => ("italic" === t ? e.textStyle.italic : e.textStyle.bold));
    ((this.enable = !n),
      (this.snapshots = r.map((e) => ({
        shape: e,
        oldControlPoints: e.transformedControlPoints.map((e) => ({ ...e })),
        oldTextStyle: { ...e.textStyle },
      }))));
  }
}
var tF = r(83084),
  tE = r(88522);
class tD {
  execute() {
    if (!this.letterShapes.length) return;
    let e = new Set(this.letterShapes.map((e) => e.textStyle.underlineShapeId).filter((e) => !!e));
    for (let t of ((this.removedUnderlines = []), [...n.projectStore.shapes]))
      "letter-underline" === t.textRole && e.has(t.id) && (this.removedUnderlines.push(t), n.projectStore.removeShape(t));
    if (!this.enable) {
      for (let e of this.letterShapes) e.setTextStyle({ ...e.textStyle, underline: !1, underlineShapeId: null });
      return;
    }
    let { minX: t, maxX: r, minY: o, maxY: i } = (0, tA.Ks)(this.letterShapes),
      s = Math.max(1, i - o),
      a = s * tA.jU,
      h = Math.max(1.2, s * tA.JU),
      u = this.letterShapes[0].color,
      p = new l.f(!1, u);
    for (let e of (p.setStitchType("blocks"),
    p.setSplineType("spiral"),
    p.setOutlineParameters((0, tE.$)(tF.j.defaults)),
    p.setControlPoints((0, tA.bg)(t, r, i + a + h, h)),
    p.setTextRole("letter-underline"),
    p.setName("underline"),
    p.setSelected(!1),
    n.projectStore.addShape(p, { computeStitches: !0 }),
    (this.createdUnderline = p),
    this.letterShapes))
      e.setTextStyle({ ...e.textStyle, underline: !0, underlineShapeId: p.id });
  }
  undo() {
    for (let e of (this.createdUnderline &&
      (n.projectStore.removeShape(this.createdUnderline), (this.createdUnderline = null)),
    this.removedUnderlines))
      n.projectStore.shapes.includes(e) || n.projectStore.addShape(e, { computeStitches: !0 });
    for (let { shape: e, textStyle: t } of this.previousStyles) e.setTextStyle({ ...t });
  }
  redo() {
    this.execute();
  }
  getDescription() {
    return this.enable ? "Underline letters" : "Remove underline";
  }
  constructor(e) {
    ((this.createdUnderline = null),
      (this.removedUnderlines = []),
      (this.letterShapes = e.filter((e) => "letter" === e.textRole)));
    let t = this.letterShapes.length > 0 && this.letterShapes.every((e) => e.textStyle.underline);
    ((this.enable = !t),
      (this.previousStyles = this.letterShapes.map((e) => ({ shape: e, textStyle: { ...e.textStyle } }))));
  }
}
```

## 51. Picture mein text pehchanna

Shapes ko letters mein jodna, size ki jaanch, line banana, ML score, phir accept ya reject.

File `2723`, line 7597-7940

```js
function j(e) {
  let t = { minX: 1 / 0, minY: 1 / 0, maxX: -1 / 0, maxY: -1 / 0 };
  for (let r of e)
    for (let e of r)
      (e.x < t.minX && (t.minX = e.x),
        e.y < t.minY && (t.minY = e.y),
        e.x > t.maxX && (t.maxX = e.x),
        e.y > t.maxY && (t.maxY = e.y));
  return t;
}
function G(e, t, r) {
  return e.minX <= t.maxX + r && t.minX <= e.maxX + r && e.minY <= t.maxY + r && t.minY <= e.maxY + r;
}
function k(e, t, r) {
  let n = r.x - t.x,
    l = r.y - t.y,
    o = n * n + l * l,
    i = o > 0 ? Math.max(0, Math.min(1, ((e.x - t.x) * n + (e.y - t.y) * l) / o)) : 0;
  return Math.hypot(e.x - (t.x + n * i), e.y - (t.y + l * i));
}
function R(e) {
  return [e.shell, ...e.holes];
}
function O(e, t, r) {
  let n = R(t);
  for (let l of R(e))
    for (let e of l) {
      if ((0, M.s3)(e, t, r)) return !0;
      for (let t of n) for (let n = 0; n < t.length; n++) if (k(e, t[n], t[(n + 1) % t.length]) <= r) return !0;
    }
  return !1;
}
function A(e) {
  let t = [...e].sort((e, t) => e - t),
    r = t.length >> 1;
  return t.length % 2 == 1 ? t[r] : (t[r - 1] + t[r]) / 2;
}
function _(e, t) {
  let r = e.map((e, t) => t),
    n = (e) => {
      for (; r[e] !== e;) ((r[e] = r[r[e]]), (e = r[e]));
      return e;
    },
    l = e.map((e) => j(R(e.polygon)));
  for (let s = 0; s < e.length; s++)
    for (let a = s + 1; a < e.length; a++)
      if (n(s) !== n(a) && G(l[s], l[a], t)) {
        var o, i;
        ((o = e[s].polygon), (i = e[a].polygon), G(j(R(o)), j(R(i)), t) && (O(o, i, t) || O(i, o, t)) && (r[n(s)] = n(a)));
      }
  let s = new Map();
  return (
    e.forEach((e, t) => {
      let r = n(t),
        l = s.get(r);
      l ? l.push(e) : s.set(r, [e]);
    }),
    [...s.values()]
  );
}
function F(e, t) {
  let r = j(e.flatMap((e) => R(e.polygon))),
    n = (r.maxY - r.minY) / t,
    l = (r.maxX - r.minX) / t;
  if (!(n >= 3 && n <= 80) || l > 2.5 * n || l < 0.08 * n) return;
  let o = (function (e) {
    let t,
      r = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : w.gy;
    try {
      t = (0, b.mg)(e, [], "union");
    } catch (e) {
      return;
    }
    let n = 0.3 * r * r;
    return t
      .filter((e) => e.shell.length >= 3)
      .map((e) => ({ shell: e.shell, holes: e.holes.filter((e) => e.length >= 3 && Math.abs((0, M.Ab)(e)) >= n) }));
  })(
    e.map((e) => e.polygon),
    t,
  );
  if (!o || 0 === o.length) return;
  let i = o.reduce((e, t) => e + (0, M.Ab)(t.shell, t.holes), 0),
    s = (function (e) {
      let t = 0;
      for (let r of e)
        for (let e of R(r))
          for (let r = 0; r < e.length; r++) {
            let n = e[r],
              l = e[(r + 1) % e.length];
            t += Math.hypot(l.x - n.x, l.y - n.y);
          }
      return t;
    })(o);
  if (i > 0 && s > 0)
    return { members: e, box: r, silhouette: o, heightMm: n, widthMm: l, areaMm2: i / (t * t), strokeMm: (2 * i) / s / t };
}
function E(e) {
  return e.strokeMm >= 0.4 && e.strokeMm <= 0.45 * e.heightMm;
}
function D(e, t, r) {
  let n,
    l = new Map();
  for (let n = 0; n < 5; n++) {
    var o;
    let i = (n + 0.5) / 5,
      s = { x: e.x + (t.x - e.x) * i, y: e.y + (t.y - e.y) * i },
      a = r.find((e) => (0, M.s3)(s, e.polygon, 0));
    a && l.set(a.colorKey, (null != (o = l.get(a.colorKey)) ? o : 0) + 1);
  }
  let i = 0;
  for (let [e, t] of l) t > i && ((n = e), (i = t));
  return n;
}
function L(e, t, r) {
  return { ...e, x: e.x + (t.x - e.x) * r, y: e.y + (t.y - e.y) * r, curve: !1 };
}
async function N(e) {
  var t;
  let r = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {},
    n = null != (t = r.scale) ? t : w.gy,
    l = { outcomes: new Map(), rows: 0, glyphs: 0, served: 0 };
  if (!r.request && !(0, T.nC)()) return l;
  let o = (function (e) {
    var t;
    let r = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : w.gy,
      n = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {},
      l = (function (e) {
        let t = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : w.gy;
        return _(e, 0.15 * t)
          .flatMap((e) =>
            (function e(t, r, n) {
              let l = (function (e, t) {
                let r = new Set(),
                  n = 0.6 * t;
                for (let l of e) {
                  let o = (0, M.Ab)(l.polygon.shell, l.polygon.holes);
                  for (let i of e)
                    if (!(i === l || r.has(l)))
                      for (let e of i.polygon.holes) {
                        if (
                          e.length < 3 ||
                          !(function (e, t, r) {
                            return (
                              2 * e.shell.filter((e) => (0, M.s3)(e, { shell: t, holes: [] }, r)).length > e.shell.length
                            );
                          })(l.polygon, e, 0.15 * t) ||
                          o < 0.5 * Math.abs((0, M.Ab)(e)) ||
                          (function (e, t) {
                            let r = e.map((e) => {
                              let r = 1 / 0;
                              for (let n = 0; n < t.length; n++) {
                                let l = k(e, t[n], t[(n + 1) % t.length]);
                                l < r && (r = l);
                              }
                              return r;
                            });
                            return r.length > 0 ? A(r) : 1 / 0;
                          })(e, i.polygon.shell) < n
                        )
                          continue;
                        let s = F([l], t);
                        if (!(s && E(s))) {
                          r.add(l);
                          break;
                        }
                      }
                }
                return r;
              })(t, r);
              if (l.size > 0) {
                let o = _(
                  t.filter((e) => !l.has(e)),
                  0.15 * r,
                ).flatMap((t) => e(t, r, n));
                if (o.length > 0) return o;
              }
              let o = F(t, r);
              if (o && E(o)) return [o];
              if (n >= 2 || t.length < 2) return [];
              let i = t.map((e) => (0, M.Ab)(e.polygon.shell, e.polygon.holes)),
                s = i.indexOf(Math.max(...i));
              return _(
                t.filter((e, t) => t !== s),
                0.15 * r,
              ).flatMap((t) => e(t, r, n + 1));
            })(e, t, 0),
          )
          .sort((e, t) => e.box.minX - t.box.minX);
      })(e, r),
      o = void 0 === n.letterProbability ? C : n.letterProbability,
      i = null != (t = n.minRowLetterProbability) ? t : 0.5,
      s = new Map(),
      a = (e) => {
        let t = s.get(e);
        return (void 0 === t && s.set(e, (t = o(e.silhouette))), t);
      },
      h = new Set(),
      u = [];
    for (let e of l) {
      if (h.has(e)) continue;
      let t = [e];
      for (;;) {
        let e = l.find(
          (e) =>
            !h.has(e) &&
            !t.includes(e) &&
            e.box.minX >= t[t.length - 1].box.minX &&
            (function (e, t, r) {
              var n, l, o, i;
              let s = e[e.length - 1],
                a = A(e.map((e) => e.heightMm)) * r,
                h = A(e.map((e) => e.strokeMm));
              if (
                ((n = s.box),
                (l = t.box),
                Math.min(n.maxY, l.maxY) - Math.max(n.minY, l.minY) <
                  0.5 * Math.min(s.box.maxY - s.box.minY, t.box.maxY - t.box.minY) ||
                  ((o = t.heightMm * r), !(o <= 1.6 * a) || !(o >= a / 1.6)) ||
                  ((i = t.strokeMm), !(i <= 2 * h) || !(i >= h / 2)))
              )
                return !1;
              let u = t.box.minX - s.box.maxX;
              return u >= -0.3 * a && u <= 1.2 * a;
            })(t, e, r),
        );
        if (!e) break;
        t.push(e);
      }
      let n =
        t.length >= 3
          ? (function (e, t) {
              let r = 0.25 * A(e.map((e) => e.heightMm)) * t,
                n = A(e.map((e) => e.box.minY)),
                l = A(e.map((e) => e.box.maxY));
              return e.filter((e) => Math.abs(e.box.minY - n) <= r || Math.abs(e.box.maxY - l) <= r);
            })(t, r)
          : t;
      if (n.length < 3) {
        h.add(e);
        continue;
      }
      let s = o ? n.map(a) : [],
        p = n;
      if (o) {
        if (s.reduce((e, t) => e + t, 0) / n.length < i) {
          h.add(e);
          continue;
        }
        let t = 0,
          r = n.length;
        for (; r - t > 3 && s[t] < 0.05;) t++;
        for (; r - t > 3 && s[r - 1] < 0.05;) r--;
        ((p = n.slice(t, r)), (s = s.slice(t, r)));
      }
      for (let e of p) h.add(e);
      u.push({ glyphs: p, heightMm: A(p.map((e) => e.heightMm)), letterProbabilities: s });
    }
    return u;
  })(
    e.map((e) => {
      let { shape: t, polygon: r } = e;
      return { id: t, polygon: r, colorKey: t.color.id };
    }),
    n,
    { letterProbability: r.letterProbability, minRowLetterProbability: r.minRowLetterProbability },
  );
  if (0 === o.length) return l;
  l.rows = o.length;
  let i = [];
  if (
    (o.forEach((e, t) => {
      e.glyphs.forEach((e, r) => {
        (l.glyphs++,
          e.silhouette.forEach((l, o) => {
            let s = (0, T.oN)(l, n);
            s && i.push({ id: "r".concat(t, "g").concat(r, "p").concat(o), glyph: e, piece: l, raster: s });
          }));
      });
    }),
    0 === i.length)
  )
    return l;
  let s = await (0, T.QH)(
    i.map((e) => (0, T.cQ)(e.id, e.piece, e.raster)),
    { signal: r.signal, request: r.request },
  );
  if (!s) return l;
  let a = new Map();
  for (let e of i) {
    let t = s.get(e.id),
      r = t ? (0, T.NX)(t, e.raster, n, { minCoverage: 0.6 }) : void 0;
    if (!r) {
      a.set(e.glyph, []);
      continue;
    }
    let l = a.get(e.glyph);
    void 0 === l ? a.set(e.glyph, [...r]) : l.length > 0 && l.push(...r);
  }
  let h = 0;
  for (let e of o) {
    let t =
      e.letterProbabilities.length > 0
        ? e.letterProbabilities.reduce((e, t) => e + t, 0) / e.letterProbabilities.length
        : void 0;
    for (let [r, i] of e.glyphs.entries()) {
      h++;
      let s = a.get(i);
      if (!s || 0 === s.length) continue;
      let u = await z(i, s, n);
      if (!u) continue;
      l.served++;
      let p = e.letterProbabilities[r],
        f = {
          kind: "text",
          stitchClass: "satin",
          rule: "text-glyph",
          classificationReasons: [
            "letter "
              .concat(h, " of ")
              .concat(l.glyphs, " in ")
              .concat(o.length, " text row(s): ")
              .concat(i.heightMm.toFixed(1), "mm tall, ")
              .concat(i.strokeMm.toFixed(2), "mm stroke; ")
              .concat(s.length, " column(s) from the font pipeline in ")
              .concat(new Set(u.satins.map((e) => e.color.id)).size, " colour(s)"),
            ...(void 0 !== p && void 0 !== t
              ? ["lettering probability ".concat(p.toFixed(2), ", row mean ").concat(t.toFixed(2))]
              : []),
          ],
          attempts: [],
        };
      i.members.forEach((e, t) => {
        l.outcomes.set(e.id, {
          plan: f,
          applied: !0,
          needsStitches: !1,
          replacement: 0 === t ? u : { shapes: [], satins: [], runs: [], fills: [], groupId: null },
        });
      });
    }
  }
  return l;
}
```

## 52. Picture ke letters: columns se shapes banana

Server ke satin columns ko colour ke hisaab se kaatna. Jo hissa chhoot jaaye woh fill banta hai.

File `2723`, line 7941-8102

```js
async function z(e, t, r) {
  let n = e.members,
    o = (e) => {
      var t, r;
      return null != (r = null == (t = n.find((t) => t.colorKey === e)) ? void 0 : t.id) ? r : n[0].id;
    },
    i = t.flatMap((e) =>
      (function (e, t) {
        let r = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : w.gy,
          n = t.reduce((e, t) =>
            (0, M.Ab)(t.polygon.shell, t.polygon.holes) > (0, M.Ab)(e.polygon.shell, e.polygon.holes) ? t : e,
          ).colorKey;
        if (e.controlPoints.length < 4) return [{ colorKey: n, column: e }];
        let l = (function (e, t, r) {
            let n = [],
              l = e.length >> 1;
            for (let o = 0; o < l; o++) {
              let i = e[2 * o],
                s = e[2 * o + 1];
              if ((n.push(i, s), o + 1 >= l)) break;
              let a = e[2 * o + 2],
                h = e[2 * o + 3],
                u = Math.ceil(Math.hypot((a.x + h.x - i.x - s.x) / 2, (a.y + h.y - i.y - s.y) / 2) / (0.5 * r));
              if (u < 2) continue;
              let p = D(i, s, t);
              for (let e = 1; e < u; e++) {
                let r = e / u,
                  l = D(L(i, a, r), L(s, h, r), t);
                if (l && p && l !== p) {
                  let t = (e - 0.5) / u;
                  n.push(L(i, a, t), L(s, h, t));
                }
                l && (p = l);
              }
            }
            return n;
          })(e.controlPoints, t, r),
          o = l.length >> 1,
          i = o - 1,
          s = [];
        for (let e = 0; e < i; e++)
          s.push(
            (function (e, t, r, n, l, o) {
              let i,
                s = Math.max(
                  1,
                  Math.ceil(Math.hypot((r.x + n.x - e.x - t.x) / 2, (r.y + n.y - e.y - t.y) / 2) / (0.5 * o)),
                ),
                a = new Map();
              for (let o = 0; o < s; o++) {
                var h;
                let i = (o + 0.5) / s,
                  u = D(L(e, r, i), L(t, n, i), l);
                u && a.set(u, (null != (h = a.get(u)) ? h : 0) + 1);
              }
              let u = 0;
              for (let [e, t] of a) t > u && ((i = e), (u = t));
              return i;
            })(l[2 * e], l[2 * e + 1], l[2 * e + 2], l[2 * e + 3], t, r),
          );
        for (let e = 0; e < i; e++) {
          if (s[e]) continue;
          let t = e - 1;
          for (; t >= 0 && !s[t];) t--;
          let r = e + 1;
          for (; r < i && !s[r];) r++;
          let l = t >= 0 && (r >= i || e - t <= r - e) ? s[t] : r < i ? s[r] : void 0;
          s[e] = null != l ? l : n;
        }
        let a = [0];
        for (let e = 1; e < o; e++) {
          let t = { x: (l[2 * e - 2].x + l[2 * e - 1].x) / 2, y: (l[2 * e - 2].y + l[2 * e - 1].y) / 2 },
            r = { x: (l[2 * e].x + l[2 * e + 1].x) / 2, y: (l[2 * e].y + l[2 * e + 1].y) / 2 };
          a.push(a[e - 1] + Math.hypot(r.x - t.x, r.y - t.y));
        }
        let h = [];
        for (let e = 0; e < i; e++) {
          let t = h[h.length - 1];
          (t && t.colorKey === s[e]) || h.push({ colorKey: s[e], from: e });
        }
        let u = (e) => (e + 1 < h.length ? h[e + 1].from : o - 1),
          p = (e) => a[u(e)] - a[h[e].from],
          f = +r;
        for (; h.length > 1;) {
          let e = -1;
          for (let t = 0; t < h.length; t++) !(p(t) >= f) && (e < 0 || p(t) < p(e)) && (e = t);
          if (e < 0) break;
          ((e > 0 && (e + 1 >= h.length || p(e - 1) >= p(e + 1))) || (h[e + 1].from = h[e].from), h.splice(e, 1));
          for (let e = h.length - 1; e > 0; e--) h[e].colorKey === h[e - 1].colorKey && h.splice(e, 1);
        }
        return 1 === h.length
          ? [{ colorKey: h[0].colorKey, column: e }]
          : h.map((e, t) => {
              let n = l.slice(2 * e.from, 2 * u(t) + 2);
              return {
                colorKey: e.colorKey,
                column: {
                  controlPoints: n,
                  closed: !1,
                  areaMm2: (function (e, t) {
                    let r = [],
                      n = [];
                    return (
                      e.forEach((e, t) => (t % 2 == 0 ? r : n).push({ x: e.x, y: e.y })),
                      Math.abs((0, M.Ab)([...r, ...n.reverse()])) / (t * t)
                    );
                  })(n, r),
                },
              };
            });
      })(e, n, r),
    ),
    s = (0, l.A)(),
    a = i.map((e) => {
      let { colorKey: t, column: r } = e;
      return (0, I.XO)(o(t), "spiral", r.controlPoints, s);
    });
  if (
    (await Promise.all(a.map((e) => e.computeStitchPoints())),
    !a.every((e) => !e.error && e.transformedStitchPoints.length > 0))
  )
    return null;
  let h = [];
  for (let l of (function (e, t, r) {
    let n,
      l = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : w.gy,
      o = t.flatMap(T.yh);
    try {
      n = (0, b.mg)(e, o, "difference");
    } catch (e) {
      return [];
    }
    let i = 0.4 * l,
      s = l * l,
      a = [];
    for (let e of n) {
      let t;
      if (e.shell.length < 3 || (0, M.Ab)(e.shell, e.holes) < s) continue;
      try {
        if (0 === (0, b.Kw)([e], -i).length) continue;
      } catch (e) {
        continue;
      }
      let n = 0;
      for (let l of r) {
        let r = 0;
        try {
          r = (0, b.Y8)((0, b.mg)([e], [l.polygon], "intersection"));
        } catch (e) {
          continue;
        }
        r > n && ((n = r), (t = l.colorKey));
      }
      t && a.push({ polygon: e, colorKey: t });
    }
    return a;
  })(e.silhouette, t, n, r)) {
    let e = (0, I.Nb)(o(l.colorKey), l.polygon);
    e && h.push(e);
  }
  return { shapes: [...h, ...a], satins: a, runs: [], fills: h, groupId: s, groupLabel: "Letter" };
}
```

## 53. Picture ke letters: server request aur jaanch

Letter ko 512 px par bhejna (`/satin-columns`), 28 second ki limit, aur jawab ki jaanch (coverage 60%).

File `2723`, line 9043-9238

```js
function S(e, t) {
  return e.map((e) => [
    Number(((e.x - t.origin.x) * t.pixelsPerUnit + 8).toFixed(3)),
    Number(((e.y - t.origin.y) * t.pixelsPerUnit + 8).toFixed(3)),
  ]);
}
function P(e, t, r) {
  return { id: e, image_size: r.imageSize, shell: S(t.shell, r), holes: t.holes.map((e) => S(e, r)) };
}
function w(e) {
  let t = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : o.gy,
    r = (0, a.Ab)(e.shell, e.holes),
    n = v({ polygon: e, areaMm2: r / (t * t), strokes: [] }, t);
  if (!(n > 0)) return;
  let l = x([e.shell, ...e.holes]),
    i = Math.max(l.maxX - l.minX, l.maxY - l.minY);
  if (!(i > 0)) return;
  let s = 496 / i,
    h = n * t * s;
  if (!(h < 4)) return { imageSize: 512, pixelsPerUnit: s, origin: { x: l.minX, y: l.minY }, strokePx: h, widestPx: 2 * h };
}
function b(e) {
  let t = 0;
  for (let r = 0; r < e.length; r++) {
    let n = e[r],
      l = e[(r + 1) % e.length];
    t += n.x * l.y - l.x * n.y;
  }
  return Math.abs(t) / 2;
}
function M(e) {
  let t = 0;
  for (let r = 1; r < e.length; r++) t += Math.hypot(e[r].x - e[r - 1].x, e[r].y - e[r - 1].y);
  return t;
}
function T(e, t, r) {
  return (t.x - e.x) * (r.y - e.y) - (t.y - e.y) * (r.x - e.x);
}
function I(e, t, r, n) {
  return T(e, t, r) * T(e, t, n) < 0 && T(r, n, e) * T(r, n, t) < 0;
}
function C(e) {
  let t = e.length;
  for (let r = 0; r < t; r++) {
    let n = e[r],
      l = e[(r + 1) % t];
    for (let o = r + 2; o < t; o++) if ((0 !== r || o !== t - 1) && I(n, l, e[o], e[(o + 1) % t])) return !0;
  }
  return !1;
}
function j(e, t) {
  var r, n;
  let l = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : o.gy,
    i = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : {},
    s = null != (r = i.minCoverage) ? r : 0.6;
  if (e.error || !e.strokes || 0 === e.strokes.length) return;
  let a = t.pixelsPerUnit * l,
    h = Math.max(0.75, 0.1 * a),
    p = 0.3 * a * a,
    f = [],
    c = 0;
  for (let r of e.strokes) {
    if (!r.rails) continue;
    let {
      areaPx: e,
      widthPx: n,
      railRatio: l,
    } = (function (e, t) {
      var r, n, l;
      let o = (null != (r = e.left) ? r : []).map((e) => {
          let [t, r] = e;
          return { x: t, y: r };
        }),
        i = (null != (n = e.right) ? n : []).map((e) => {
          let [t, r] = e;
          return { x: t, y: r };
        });
      if (o.length < 2 || i.length < 2) return { areaPx: 0, widthPx: 0, railRatio: 1 / 0 };
      let s = [M(o), M(i)],
        a = (s[0] + s[1]) / 2,
        h = t
          ? Math.abs(b(o) - b(i))
          : null !=
              (l = (function (e, t, r) {
                if (!r || r.length < 2) return;
                let n = 0;
                for (let l = 1; l < r.length; l++) {
                  let o = r[l - 1],
                    i = r[l];
                  if (!(o.l >= 0 && o.l <= i.l && i.l < e.length && o.r >= 0 && o.r <= i.r && i.r < t.length)) return;
                  n += b([...e.slice(o.l, i.l + 1), ...t.slice(o.r, i.r + 1).reverse()]);
                }
                return n;
              })(o, i, e.knots))
            ? l
            : b([...o, ...[...i].reverse()]);
      return { areaPx: h, widthPx: a > 0 ? h / a : 1 / 0, railRatio: Math.max(...s) / Math.max(1e-9, Math.min(...s)) };
    })(r.rails, !!r.closed);
    if (e < p) continue;
    if (n > 2 * t.widestPx || l > 5) return;
    let o = (0, u.k)(r.rails, h, 48, 8);
    if (!(o.length < 4 || o.some((e) => !Number.isFinite(e.x) || !Number.isFinite(e.y)))) {
      if (
        (function (e) {
          let t = e.length >> 1,
            r = 0;
          for (let n = 0; n < t; n++)
            for (let l = n + 1; l < t; l++) I(e[2 * n], e[2 * n + 1], e[2 * l], e[2 * l + 1]) && r++;
          return r;
        })(o) > +(o.length >> 1)
      )
        return;
      ((c += e),
        f.push({
          controlPoints: o.map((e) => {
            var r, n;
            return {
              ...e,
              ...((r = e.x),
              (n = e.y),
              { x: (r - 8) / t.pixelsPerUnit + t.origin.x, y: (n - 8) / t.pixelsPerUnit + t.origin.y }),
            };
          }),
          closed: !!r.closed,
          areaMm2: e / (a * a),
        }));
    }
  }
  if (0 === f.length) return;
  let d = null != (n = e.ink_area) ? n : 0;
  if (!(d > 0) || !(c / d < s)) return f;
}
async function G(e) {
  var t, r;
  let l,
    o = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {},
    i = null != (r = null != (t = o.request) ? t : n) ? r : h.Yx;
  if (!o.request && !c()) return;
  if (0 === e.length) return new Map();
  let s = i === h.Yx,
    a = (function (e) {
      let t = [...e].sort((e, t) => t.image_size - e.image_size),
        r = [];
      for (let e of t) {
        let t = e.image_size ** 2,
          n = r.find((e) => e.cost + t <= 1048576);
        n ? ((n.cost += t), n.regions.push(e)) : r.push({ cost: t, regions: [e] });
      }
      return r.map((e) => e.regions);
    })(e),
    u = new Map(),
    p = async (e) => {
      var t, r;
      let n = (function (e) {
        let t = new AbortController(),
          r = setTimeout(() => t.abort(Error("satin columns request timed out")), 28e3),
          n = () => t.abort(null == e ? void 0 : e.reason);
        return (
          null == e || e.addEventListener("abort", n, { once: !0 }),
          {
            signal: t.signal,
            done: () => {
              (clearTimeout(r), null == e || e.removeEventListener("abort", n));
            },
          }
        );
      })(o.signal);
      try {
        for (let r of null != (t = (await i({ regions: e }, { signal: n.signal })).regions) ? t : [])
          r.id && u.set(r.id, r);
      } catch (e) {
        e instanceof h.M1 && e.permanent
          ? (l = e)
          : (null == (r = o.signal) ? void 0 : r.aborted) ||
            console.warn("[auto-digitize] satin columns request failed; using planner columns", e);
      } finally {
        n.done();
      }
    },
    d = 0;
  return (
    await Promise.all(
      Array.from({ length: Math.min(6, a.length) }, async () => {
        for (; d < a.length;) {
          let e = a[d++];
          await p(e);
        }
      }),
    ),
    l &&
      s &&
      ((f = l.message),
      console.info("[auto-digitize] satin columns service disabled for this session: ".concat(l.message))),
    u
  );
}
```
