// src/components/Leaderboard.jsx
// Таблица результатов гонки

import React from 'react';
import { formatTime, getStatusEmoji } from '../utils/formulas';

const getDriveLabel = (driveType) => {
  if (driveType === 'AWD') return 'Полный';
  if (driveType === 'FWD') return 'Передний';
  return 'Задний';
};

const getDamageLabel = (damageType) => {
  if (damageType === 'tires') return 'Шины';
  if (damageType === 'suspension') return 'Подвеска';
  return 'Двигатель';
};

const Leaderboard = ({ participants, lapsCount }) => {
  const sorted = [...participants].sort((a, b) => {
    if (a.finished && !b.finished) return -1;
    if (!a.finished && b.finished) return 1;
    return a.raceTime - b.raceTime;
  });

  return (
    <div className="leaderboard">
      <h2>📊 Таблица результатов</h2>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Гонщик</th>
              <th>Машина</th>
              <th>Круг</th>
              <th>Износ</th>
              <th>Усталость</th>
              <th>Джокер</th>
              <th>Ошибки</th>
              <th>Время</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p, index) => {
              const position = index + 1;

              // Проверяем, использовал ли джокер
              const hasJoker = p.jokerCompleted || p.jokerUsed;

              return (
                <tr key={p.id} className={p.finished ? 'finished' : ''}>
                  <td className="pos-cell">{position}</td>
                  <td>
                    <strong>{p.driver.name}</strong>
                    <br />
                    <small className="row-subtext">
                      Мастерство: {p.driver.skill} | Агрессия: {p.driver.aggression}
                    </small>
                  </td>
                  <td>
                    {p.car.model}
                    <br />
                    <small className="row-subtext">
                      {getDriveLabel(p.car.driveType)} | {p.car.power} л.с.
                    </small>
                  </td>
                  <td>{p.lap}/{lapsCount}</td>
                  <td>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(p.car.wear, 100)}%`,
                          backgroundColor: p.car.wear > 80 ? 'var(--red)' : p.car.wear > 50 ? 'var(--amber)' : 'var(--green)'
                        }}
                      />
                      <span className="progress-label">{Math.round(p.car.wear)}%</span>
                    </div>
                  </td>
                  <td>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(p.driver.fatigue, 100)}%`,
                          backgroundColor: p.driver.fatigue > 80 ? 'var(--red)' : p.driver.fatigue > 50 ? 'var(--amber)' : 'var(--green)'
                        }}
                      />
                      <span className="progress-label">{Math.round(p.driver.fatigue)}%</span>
                    </div>
                  </td>
                  <td>{hasJoker ? '✅' : '❌'}</td>
                  <td>{p.errors}</td>
                  <td className="time-cell">
                    {p.finished ? formatTime(p.raceTime) :
                     p.isWaiting ? `⏸️ ${p.waitTime.toFixed(1)}с` :
                     formatTime(p.raceTime)}
                  </td>
                  <td className="status-cell">
                    {getStatusEmoji(p)}
                    {p.car.broken && (
                      <span className="damage-label">{getDamageLabel(p.car.damageType)}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Leaderboard;