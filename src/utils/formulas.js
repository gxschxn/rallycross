// src/utils/formulas.js
// Вспомогательные функции для расчетов

// Рассчитать скорость
export function calculateSpeed(driver, car, weather, track) {
  let speed = (car.power * 0.15) + (driver.skill * 0.5) + 50;
  speed -= car.wear * 0.5;
  speed -= driver.fatigue * 0.3;
  
  if (weather === 'Rainy') speed *= 0.80;
  if (weather === 'Cloudy') speed *= 0.92;
  if (track.surface === 'Gravel') speed *= 0.92;
  
  if (car.broken) {
    if (car.damageType === 'tires') speed *= 0.95;
    else if (car.damageType === 'suspension') speed *= 0.90;
    else if (car.damageType === 'engine') speed *= 0.75;
  }
  
  return Math.max(30, Math.min(250, speed));
}

// Рассчитать износ за круг
export function calculateWearIncrease(aggression, weather, surface) {
  let increase = 2;
  
  if (aggression < 40) increase += 1;
  else if (aggression < 70) increase += 2.5;
  else increase += 5;
  
  if (weather === 'Rainy') increase += 2;
  if (surface === 'Gravel') increase += 1.5;
  
  return increase;
}

// Рассчитать усталость за круг
export function calculateFatigueIncrease(skill, weather, difficulty) {
  let increase = 5 - (skill / 25);
  
  if (weather === 'Rainy') increase += 0.5;
  if (weather === 'Cloudy') increase += 0.2;
  increase += difficulty * 0.2;
  
  return Math.max(0.5, increase);
}

// Рассчитать вероятность ошибки
export function calculateErrorChance(driver, car, weather, difficulty) {
  let chance = 0.01;
  chance += (driver.aggression / 100) * 0.04;
  chance += (driver.fatigue / 100) * 0.025;
  
  if (car.driveType === 'FWD') chance += 0.02;
  if (car.driveType === 'RWD') chance += 0.04;
  if (car.driveType === 'AWD') chance -= 0.005;
  
  if (weather === 'Rainy') chance += 0.04;
  if (weather === 'Cloudy') chance += 0.01;
  chance += difficulty * 0.005;
  chance = chance * (1 - driver.skill / 200);
  
  return Math.min(0.30, Math.max(0.001, chance));
}

// Рассчитать вероятность поломки
export function calculateBreakdownChance(wear, reliability) {
  let chance = 0;
  
  if (wear >= 90) chance = 0.10;
  else if (wear >= 70) chance = 0.05;
  else if (wear >= 50) chance = 0.015;
  else chance = 0.001;
  
  chance *= (100 - reliability) / 100;
  chance *= (0.8 + Math.random() * 0.4);
  
  return Math.min(0.25, chance);
}

// Получить случайный тип поломки
export function getRandomDamageType() {
  const types = [
    { name: 'tires', label: 'Шины' },
    { name: 'suspension', label: 'Подвеска' },
    { name: 'engine', label: 'Двигатель' }
  ];
  return types[Math.floor(Math.random() * types.length)];
}

// Форматировать время
export function formatTime(seconds) {
  if (seconds < 60) {
    return `${seconds.toFixed(1)} сек`;
  }
  const mins = Math.floor(seconds / 60);
  const secs = (seconds % 60).toFixed(1);
  return `${mins}:${secs.padStart(4, '0')}`;
}

// 🔥 ДОБАВЛЯЕМ getStatusEmoji
export function getStatusEmoji(participant) {
  if (participant.finished) return '🏁';
  if (participant.car.broken) return '💥';
  if (participant.isWaiting) return '⏸️';
  if (participant.driver.fatigue > 80) return '😫';
  if (participant.car.wear > 80) return '⚠️';
  return '🏎️';
}