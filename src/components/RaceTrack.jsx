// src/components/RaceTrack.jsx
// Компонент визуализации трассы

import React, { useMemo } from 'react';
import { Track } from '../models/Track';

// ===== Геометрия трассы =====
// Форма трассы задаётся полярной функцией радиуса shapeFactor(theta): к базовому
// эллипсу добавляются локальные "черты" (шпилька, шикана, расширение) только
// в узких угловых окнах. Между чертами radius === 1, то есть трасса идёт по
// чистому эллипсу — без паразитной "волнистости" на прямых.
//
// Раньше окно каждой черты обрезалось по cos^2(t·π/2): значение и первая
// производная на границе окна равны нулю, но ВТОРАЯ производная — нет, то
// есть кривизна дороги дёргалась скачком ровно на входе и выходе поворота.
// Это и была причина "неровности" в поворотах. cos^4 обнуляет ещё и вторую
// производную на границе — кривизна входит и выходит из поворота гладко.

const angleDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
};

const featureBump = (theta, feature) => {
  const d = angleDiff(theta, feature.center);
  if (Math.abs(d) >= feature.halfWidth) return 0;
  const t = d / feature.halfWidth;
  const window = Math.pow(Math.cos((t * Math.PI) / 2), 4); // C2-непрерывное окно
  return feature.depth * window * (feature.kind === 'bulge' ? 1 : -1);
};

const makeShapeFactor = (features) => (theta) => {
  let r = 1;
  for (const feature of features) {
    r += featureBump(theta, feature);
  }
  return Math.max(r, 0.4);
};

// ===== Каталог визуальных карт =====
// Каждая трасса (Track.layoutId) выбирает свой набор черт — поэтому разные
// названия в выпадающем списке дают действительно разные карты, а не один
// и тот же контур с другими цифрами длины круга.
const TRACK_LAYOUTS = {
  // Технический контур: одна крутая шпилька + лёгкая шикана
  classic: {
    rx: 240,
    ry: 112,
    roadWidth: 32,
    features: [
      { center: 3.65, halfWidth: 1.15, depth: 0.3, kind: 'dip' },
      { center: 1.05, halfWidth: 0.4, depth: 0.055, kind: 'dip' },
    ],
  },
  // Заметно другая карта: та же безопасная (проверенная по кривизне) шпилька,
  // но развёрнутая на другую сторону, плюс широкий скоростной вираж вместо
  // маленькой шиканы — силуэт получается ощутимо другим, а не тем же
  // контуром с другим именем.
  lydden: {
    rx: 240,
    ry: 112,
    roadWidth: 32,
    features: [
      { center: 1.2, halfWidth: 1.15, depth: 0.3, kind: 'dip' },
      { center: 4.5, halfWidth: 1.3, depth: 0.2, kind: 'bulge' },
    ],
  },
};

const getLayout = (layoutId) => {
  if (!TRACK_LAYOUTS[layoutId] && typeof console !== 'undefined') {
    // Если это предупреждение появляется в консоли — значит track.layoutId
    // не доходит до компонента (не обновлён Track.js/trackData.js, или в
    // проекте остался старый дублирующий файл с трассами), и все трассы
    // рисуются одной и той же картой по умолчанию.
    console.warn(
      `RaceTrack: layoutId "${layoutId}" не найден в TRACK_LAYOUTS, использую 'classic'. ` +
      'Проверьте, что Track.js и trackData.js обновлены — иначе все трассы будут выглядеть одинаково.'
    );
  }
  return TRACK_LAYOUTS[layoutId] || TRACK_LAYOUTS.classic;
};

const trackPointAt = (theta, cx, cy, rx, ry, shapeFactor) => {
  const s = shapeFactor(theta);
  return {
    x: cx + rx * s * Math.cos(theta),
    y: cy + ry * s * Math.sin(theta),
  };
};

// ===== Таблица длины дуги: нужна, чтобы машины двигались по трассе
//        с одинаковой "скоростью отрисовки" независимо от кривизны =====

const buildArcTable = (points) => {
  let total = 0;
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    total += Math.hypot(dx, dy);
    cum.push(total);
  }
  return { points, cum, total };
};

const pointOnTable = (table, progress) => {
  const p = Math.min(Math.max(progress, 0), 1);
  const targetLen = p * table.total;
  const { points, cum } = table;
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] < targetLen) lo = mid + 1;
    else hi = mid;
  }
  const i = Math.max(lo, 1);
  const segLen = cum[i] - cum[i - 1] || 1;
  const localT = (targetLen - cum[i - 1]) / segLen;
  const p1 = points[i - 1];
  const p2 = points[i];
  return {
    x: p1.x + (p2.x - p1.x) * localT,
    y: p1.y + (p2.y - p1.y) * localT,
  };
};

const tangentOnTable = (table, progress) => {
  const eps = 0.003;
  const p1 = pointOnTable(table, progress - eps);
  const p2 = pointOnTable(table, progress + eps);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
};

const normalOnTable = (table, progress) => {
  const t = tangentOnTable(table, progress);
  return { x: -t.y, y: t.x };
};

// Полотно трассы (лента постоянной ширины вдоль кривой)
const buildRibbon = (table, width, steps = 220) => {
  const outer = [];
  const inner = [];
  for (let i = 0; i <= steps; i++) {
    const progress = i / steps;
    const p = pointOnTable(table, progress);
    const n = normalOnTable(table, progress);
    outer.push({ x: p.x + (n.x * width) / 2, y: p.y + (n.y * width) / 2 });
    inner.push({ x: p.x - (n.x * width) / 2, y: p.y - (n.y * width) / 2 });
  }
  return { outer, inner };
};

const polylineD = (pts) =>
  pts.map((p, i) => (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');

const ribbonD = (ribbon) => {
  const { outer, inner } = ribbon;
  let d = polylineD(outer);
  d += ' L' + inner[inner.length - 1].x.toFixed(1) + ' ' + inner[inner.length - 1].y.toFixed(1);
  for (let i = inner.length - 2; i >= 0; i--) {
    d += ' L' + inner[i].x.toFixed(1) + ' ' + inner[i].y.toFixed(1);
  }
  return d + ' Z';
};

// ===== Сплайн Катмулла-Рома — для гладкой петли джокера =====

const catmullRomPoint = (p0, p1, p2, p3, t) => {
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 *
    (2 * p1.x +
      (-p0.x + p2.x) * t +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  const y =
    0.5 *
    (2 * p1.y +
      (-p0.y + p2.y) * t +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
  return { x, y };
};

const buildOpenSpline = (controlPoints, samples = 90) => {
  const pts = [controlPoints[0], ...controlPoints, controlPoints[controlPoints.length - 1]];
  const segments = controlPoints.length - 1;
  const out = [];
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * segments;
    const segIndex = Math.min(Math.floor(t), segments - 1);
    const localT = t - segIndex;
    out.push(
      catmullRomPoint(pts[segIndex], pts[segIndex + 1], pts[segIndex + 2], pts[segIndex + 3], localT)
    );
  }
  return out;
};

// Точки входа/выхода петли джокера на основной трассе (доля круга).
// Берутся из Track, чтобы совпадать с тем, где Race.js реально переключает
// участника на джокер-круг.
const JOKER_ENTRY = Track.JOKER_ENTRY;
const JOKER_EXIT = Track.JOKER_EXIT;

const RaceTrack = ({ participants, track, carColors }) => {
  const width = 700;
  const height = 380;
  const cx = width / 2;
  const cy = height / 2;

  const layout = useMemo(() => getLayout(track.layoutId), [track.layoutId]);
  const { rx, ry, roadWidth } = layout;
  const shapeFactor = useMemo(() => makeShapeFactor(layout.features), [layout]);

  // Основная трасса — считаем один раз на карту (геометрия не зависит от участников гонки)
  const mainTable = useMemo(() => {
    const SAMPLES = 480;
    const pts = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const theta = (i / SAMPLES) * Math.PI * 2;
      pts.push(trackPointAt(theta, cx, cy, rx, ry, shapeFactor));
    }
    return buildArcTable(pts);
  }, [cx, cy, rx, ry, shapeFactor]);

  const mainRibbon = useMemo(() => buildRibbon(mainTable, roadWidth), [mainTable, roadWidth]);
  const mainOuterEdge = useMemo(() => buildRibbon(mainTable, roadWidth + 10), [mainTable, roadWidth]);

  const entryPoint = useMemo(() => pointOnTable(mainTable, JOKER_ENTRY), [mainTable]);
  const exitPoint = useMemo(() => pointOnTable(mainTable, JOKER_EXIT), [mainTable]);

  // Направление "наружу" не может быть просто "от центра холста": если точки
  // входа/выхода джокера лежат почти на разных сторонах трассы (как у нас —
  // это ~44% круга), направление "от центра" на середине дуги нередко смотрит
  // ПРЯМО СКВОЗЬ трассу, а не наружу от неё — отсюда и наложение петли на
  // саму трассу. Вместо этого берём локальную нормаль трассы (она обязана
  // указывать в одну и ту же сторону — внутрь или наружу — на всём
  // протяжении простого замкнутого контура) и один раз, в начале круга,
  // определяем какая сторона на самом деле "наружная".
  const outwardSign = useMemo(() => {
    const refPoint = pointOnTable(mainTable, 0);
    const refNormal = normalOnTable(mainTable, 0);
    const refRadial = { x: refPoint.x - cx, y: refPoint.y - cy };
    const dot = refNormal.x * refRadial.x + refNormal.y * refRadial.y;
    return dot >= 0 ? 1 : -1;
  }, [mainTable, cx, cy]);

  // Петля джокера строится не как одна дуга "на глаз", а точка за точкой вдоль
  // самой трассы между входом и выходом, с нарастающим и затем убывающим
  // отступом наружу (синусоидальная огибающая: 0 на входе/выходе, максимум
  // в середине). Так петля повторяет кривизну трассы (включая шпильку) с
  // постоянным запасом и физически не может пересечь дорогу, от которой
  // она же и отступает.
  const jokerTable = useMemo(() => {
    const loopDepth = 90;
    const steps = 14;
    const controlPoints = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const progress = JOKER_ENTRY + t * (JOKER_EXIT - JOKER_ENTRY);
      const p = pointOnTable(mainTable, progress);
      const n = normalOnTable(mainTable, progress);
      const envelope = Math.sin(Math.PI * t); // 0 на концах, 1 в середине
      const offset = envelope * loopDepth * outwardSign;
      controlPoints.push({ x: p.x + n.x * offset, y: p.y + n.y * offset });
    }
    const pts = buildOpenSpline(controlPoints, 220);
    return buildArcTable(pts);
  }, [mainTable, outwardSign]);

  const jokerRibbon = useMemo(() => buildRibbon(jokerTable, roadWidth * 0.85), [jokerTable, roadWidth]);

  // Старт/финиш — перпендикулярная линия через точку progress = 0
  const startCenter = useMemo(() => pointOnTable(mainTable, 0), [mainTable]);
  const startNormal = useMemo(() => normalOnTable(mainTable, 0), [mainTable]);
  const startTangent = useMemo(() => tangentOnTable(mainTable, 0), [mainTable]);
  const startAngleDeg = (Math.atan2(startTangent.y, startTangent.x) * 180) / Math.PI;

  const getCarColor = (index) => carColors[index % carColors.length];

  const getPosition = (progress, isJoker) => {
    if (isJoker && progress >= JOKER_ENTRY && progress <= JOKER_EXIT) {
      const t = (progress - JOKER_ENTRY) / (JOKER_EXIT - JOKER_ENTRY);
      return pointOnTable(jokerTable, t);
    }
    return pointOnTable(mainTable, progress);
  };

  return (
    <div className="race-track-oval">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <pattern id="checkerPattern" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#111" />
            <rect width="4" height="4" fill="#fff" />
            <rect x="4" y="4" width="4" height="4" fill="#fff" />
          </pattern>
          <radialGradient id="grassGradient" cx="50%" cy="50%" r="75%">
            <stop offset="0%" stopColor="#173a17" />
            <stop offset="100%" stopColor="#0c220c" />
          </radialGradient>
        </defs>

        {/* Фон-трава */}
        <rect x="0" y="0" width={width} height={height} rx="15" fill="url(#grassGradient)" />

        {/* Внешний зелёный "run-off" вокруг полотна */}
        <path d={ribbonD(mainOuterEdge)} fill="#173a17" stroke="#254e25" strokeWidth="1" />

        {/* Асфальт основной трассы */}
        <path d={ribbonD(mainRibbon)} fill="#33363b" stroke="#1c1e21" strokeWidth="2" />

        {/* Бордюры (красно-белые) по внешней и внутренней кромке */}
        <path
          d={polylineD(mainRibbon.outer)}
          fill="none"
          stroke="#e0e0e0"
          strokeWidth="5"
          strokeDasharray="9,9"
        />
        <path
          d={polylineD(mainRibbon.outer)}
          fill="none"
          stroke="#c62828"
          strokeWidth="5"
          strokeDasharray="9,9"
          strokeDashoffset="9"
        />
        <path
          d={polylineD(mainRibbon.inner)}
          fill="none"
          stroke="#e0e0e0"
          strokeWidth="5"
          strokeDasharray="9,9"
        />
        <path
          d={polylineD(mainRibbon.inner)}
          fill="none"
          stroke="#c62828"
          strokeWidth="5"
          strokeDasharray="9,9"
          strokeDashoffset="9"
        />

        {/* Асфальт петли джокера */}
        <path d={ribbonD(jokerRibbon)} fill="#3a2f2f" stroke="#cc0000" strokeWidth="2" strokeDasharray="1,0" opacity="0.95" />
        <path
          d={polylineD(jokerRibbon.outer)}
          fill="none"
          stroke="#ff5252"
          strokeWidth="2.5"
          strokeDasharray="6,5"
          opacity="0.9"
        />
        <path
          d={polylineD(jokerRibbon.inner)}
          fill="none"
          stroke="#ff5252"
          strokeWidth="2.5"
          strokeDasharray="6,5"
          opacity="0.9"
        />

        {/* Точки входа и выхода джокера */}
        <circle cx={entryPoint.x} cy={entryPoint.y} r="6" fill="#ff6b00" opacity="0.9" />
        <circle cx={exitPoint.x} cy={exitPoint.y} r="6" fill="#ff6b00" opacity="0.9" />

        {/* 🔥 ПОДПИСИ ДЖОКЕРА УБРАНЫ */}

        {/* Линия старт/финиш — с клетчатым узором, перпендикулярна трассе */}
        <g
          transform={`translate(${startCenter.x}, ${startCenter.y}) rotate(${startAngleDeg})`}
        >
          <rect
            x={-4}
            y={-(roadWidth / 2 + 9)}
            width="8"
            height={roadWidth + 18}
            fill="url(#checkerPattern)"
            stroke="#ffd93d"
            strokeWidth="1.5"
          />
        </g>
        <text
          x={startCenter.x + startNormal.x * (roadWidth / 2 + 26)}
          y={startCenter.y + startNormal.y * (roadWidth / 2 + 26) - 6}
          textAnchor="middle"
          fill="#ffd93d"
          fontSize="11"
          fontWeight="bold"
        >
          🏁 СТАРТ/ФИНИШ
        </text>

        {/* Информация */}
        <g transform="translate(15, 15)">
          <rect x="0" y="0" width="170" height="85" rx="8" fill="rgba(0,0,0,0.75)" />
          <text x="10" y="20" fill="#e0e0e0" fontSize="11" fontWeight="bold">📊 Трасса</text>
          <text x="10" y="37" fill="#8a8a8a" fontSize="10">📏 Круг: {track.length}м</text>
          <text x="10" y="53" fill="#8a8a8a" fontSize="10">🔄 Джокер: {track.jokerLength}м</text>
          <text x="10" y="69" fill="#ff6b6b" fontSize="10">🔴 Длиннее на {track.jokerLength - track.length}м</text>
        </g>

        {/* Легенда */}
        <g transform={`translate(${width - 170}, 15)`}>
          <rect x="0" y="0" width="160" height="95" rx="8" fill="rgba(0,0,0,0.75)" />
          <text x="10" y="20" fill="#fff" fontSize="11" fontWeight="bold">📋 Легенда</text>
          <text x="10" y="37" fill="#cfcfcf" fontSize="10">⬜ Обычный круг</text>
          <text x="10" y="53" fill="#ff6b6b" fontSize="10">🔴 Джокер-круг</text>
          <text x="10" y="69" fill="#ffd93d" fontSize="10">⏸️ Остановка</text>
          <text x="10" y="85" fill="#ffd93d" fontSize="10">🏁 Финиш</text>
        </g>

        {/* МАШИНЫ */}
        {participants.map((p, index) => {
          const lapLength = p.jokerUsed ? track.jokerLength : track.length;
          const progress = Math.min(p.distance / lapLength, 1);

          const pos = getPosition(progress, p.jokerUsed);

          const color = getCarColor(index);
          let size = 18;
          let opacity = 1;

          if (p.finished) { opacity = 0.5; size = 14; }
          else if (p.car.broken) { opacity = 0.4; size = 16; }
          else if (p.isWaiting) { opacity = 0.7; size = 18; }

          const isOnJoker = p.jokerUsed && progress >= JOKER_ENTRY && progress <= JOKER_EXIT;
          const borderColor = isOnJoker ? '#ff0000' : 'rgba(255,255,255,0.3)';
          const borderWidth = isOnJoker ? '4px' : '2px';

          return (
            <g key={p.id}>
              <circle cx={pos.x + 2} cy={pos.y + 2} r={size} fill="rgba(0,0,0,0.3)" opacity={0.5} />

              <circle
                cx={pos.x}
                cy={pos.y}
                r={size}
                fill={color}
                opacity={opacity}
                stroke={borderColor}
                strokeWidth={borderWidth}
                style={{
                  transition: 'all 0.1s ease',
                  filter: p.isWaiting ? 'drop-shadow(0 0 25px rgba(255, 217, 61, 0.9))' :
                          isOnJoker ? 'drop-shadow(0 0 25px rgba(255, 0, 0, 0.5))' :
                          p.finished ? 'drop-shadow(0 0 15px rgba(255, 215, 0, 0.4))' :
                          'drop-shadow(0 2px 8px rgba(0,0,0,0.5))'
                }}
              />

              <text x={pos.x} y={pos.y + 4} textAnchor="middle" fill="white" fontSize="9" fontWeight="bold" style={{ textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
                {index + 1}
              </text>

              <text x={pos.x} y={pos.y + size + 14} textAnchor="middle" fill="#e0e0e0" fontSize="8" opacity="0.8" style={{ textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
                {p.driver.name}
              </text>

              {isOnJoker && !p.finished && (
                <text x={pos.x} y={pos.y - size - 10} textAnchor="middle" fill="#ff0000" fontSize="9" fontWeight="bold">
                  🔄 JOKER
                </text>
              )}

              {p.isWaiting && (
                <text x={pos.x} y={pos.y - size - 10} textAnchor="middle" fill="#ffd93d" fontSize="10" fontWeight="bold">
                  ⏸️ {p.waitTime.toFixed(1)}с
                </text>
              )}
              {p.finished && (
                <text x={pos.x} y={pos.y - size - 10} textAnchor="middle" fill="#ffd93d" fontSize="14">
                  🏁
                </text>
              )}
              {p.car.broken && !p.finished && (
                <text x={pos.x} y={pos.y - size - 10} textAnchor="middle" fill="#ef5350" fontSize="14">
                  💥
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default RaceTrack;
