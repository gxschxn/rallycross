// src/models/Race.js
// Класс гонки - УМЕРЕННЫЕ СОБЫТИЯ

import { Track } from './Track';

export class Race {
  constructor(track, lapsCount = 6, weather = 'Sunny') {
    this.track = track;
    this.lapsCount = lapsCount;
    this.weather = weather;
    this.participants = [];
    this.isRunning = false;
    this.time = 0;
    this.winner = null;
    this.events = [];
    this.startTime = null;
    this.finishTime = null;
    this.lastUpdateTime = null;
    this.rainTurns = 0;
    this.brokenThisLap = false;
    this.errorThisLap = false;
    this.eventThisLap = false;
    this.hasStarted = false;
  }

  addParticipant(driver, car) {
    this.participants.push({
      id: Date.now() + Math.random() * 1000,
      driver: driver,
      car: car,
      lap: 0,
      distance: 0,
      jokerUsed: false,
      jokerScheduled: false,
      raceTime: 0,
      finished: false,
      position: this.participants.length + 1,
      errors: 0,
      breakdowns: 0,
      speedLimit: null,
      eventsCount: 0,
      waitTime: 0,
      isWaiting: false
    });
  }

  removeParticipant(id) {
    this.participants = this.participants.filter(p => p.id !== id);
  }

  clearParticipants() {
    this.participants = [];
    this.winner = null;
    this.events = [];
  }

  addEvent(message, type = 'info') {
    this.events.push({
      time: this.time,
      message: message,
      type: type,
      timestamp: Date.now()
    });
  }

  start() {
    if (this.participants.length < 2) {
      throw new Error('Нужно минимум 2 участника!');
    }

    this.isRunning = true;
    this.hasStarted = true;
    this.time = 0;
    this.startTime = Date.now();
    this.lastUpdateTime = Date.now();
    this.events = [];
    this.rainTurns = 0;
    this.brokenThisLap = false;
    this.errorThisLap = false;
    this.eventThisLap = false;
    
    this.participants.forEach(p => {
      p.lap = 0;
      p.distance = 0;
      p.jokerUsed = false;
      p.jokerScheduled = false;
      p.raceTime = 0;
      p.finished = false;
      p.errors = 0;
      p.breakdowns = 0;
      p.eventsCount = 0;
      p.speedLimit = null;
      p.waitTime = 0;
      p.isWaiting = false;
      p.car.broken = false;
      p.car.damageType = null;
      p.driver.fatigue = 0;
    });
    
    this.winner = null;
    this.finishTime = null;
    
    this.addEvent('🏁 Гонка началась!', 'success');
    this.addEvent(`📊 Участников: ${this.participants.length}`, 'info');
    this.addEvent(`🌤️ Погода: ${this.weather}`, 'info');
    this.addEvent(`🔄 Кругов: ${this.lapsCount}`, 'info');
  }

  stop() {
    this.isRunning = false;
    this.addEvent('⏹️ Гонка остановлена', 'warning');
  }

  // Продолжить ранее начатую гонку с того же места (после паузы).
  // В отличие от start(), НЕ сбрасывает время, дистанции и состояние участников.
  resume() {
    if (!this.hasStarted) {
      this.start();
      return;
    }
    this.isRunning = true;
    // Иначе dt в следующем update() посчитает всю паузу как один гигантский тик
    this.lastUpdateTime = Date.now();
    this.addEvent('▶️ Гонка продолжается', 'info');
  }

  calculateSpeed(participant) {
    const driver = participant.driver;
    const car = participant.car;
    
    let speed = (car.power * 0.15) + (driver.skill * 0.5) + 50;
    speed -= car.wear * 0.5;
    speed -= driver.fatigue * 0.3;
    
    if (this.weather === 'Rainy') {
      speed *= 0.75;
    } else if (this.weather === 'Cloudy') {
      speed *= 0.92;
    }
    
    if (this.track.surface === 'Gravel') {
      speed *= 0.9;
    } else if (this.track.surface === 'Mixed') {
      speed *= 0.95;
    }
    
    speed *= (0.5 + (car.tireCondition / 200));
    
    if (car.broken) {
      if (car.damageType === 'tires') speed *= 0.95;
      else if (car.damageType === 'suspension') speed *= 0.90;
      else if (car.damageType === 'engine') speed *= 0.75;
    }
    
    if (participant.speedLimit) {
      speed *= participant.speedLimit;
    }
    
    return Math.max(30, Math.min(250, speed));
  }

  updateWear(participant) {
    const driver = participant.driver;
    const car = participant.car;
    
    let increase = 2;
    
    if (driver.aggression < 40) increase += 1;
    else if (driver.aggression < 70) increase += 2.5;
    else increase += 5;
    
    if (this.weather === 'Rainy') increase += 2;
    if (this.track.surface === 'Gravel') increase += 1.5;
    else if (this.track.surface === 'Mixed') increase += 0.8;
    
    car.wear = Math.min(100, car.wear + increase);
    car.tireCondition = Math.max(0, car.tireCondition - increase * 0.5);
  }

  updateFatigue(participant) {
    const driver = participant.driver;
    
    let increase = 5 - (driver.skill / 25);
    
    if (this.weather === 'Rainy') increase += 0.5;
    if (this.weather === 'Cloudy') increase += 0.2;
    increase += this.track.difficulty * 0.2;
    
    driver.fatigue = Math.min(100, driver.fatigue + Math.max(0.5, increase));
  }

  scheduleJoker(participant) {
    if (participant.jokerUsed || participant.jokerScheduled) return;
    
    if (participant.lap >= this.lapsCount) {
      participant.jokerScheduled = true;
      return;
    }
    
    if (participant.lap === 1) {
      if (Math.random() < 0.2) {
        participant.jokerScheduled = true;
        return;
      }
    }
    
    if (participant.lap === 2) {
      if (Math.random() < 0.4) {
        participant.jokerScheduled = true;
        return;
      }
    }
    
    if (participant.lap >= 3) {
      if (Math.random() < 0.3) {
        participant.jokerScheduled = true;
        return;
      }
    }
    
    if (this.lapsCount - participant.lap <= 2) {
      participant.jokerScheduled = true;
    }
  }

  // ОШИБКИ — погода и покрытие теперь ощутимо влияют на срыв управления
  checkError(participant) {
    const driver = participant.driver;
    const car = participant.car;
    
    let chance = 0.001;
    chance += (driver.aggression / 100) * 0.002;
    chance += (driver.fatigue / 100) * 0.003;
    
    if (car.driveType === 'RWD') chance += 0.001;
    if (car.driveType === 'AWD') chance -= 0.0005;

    if (this.weather === 'Rainy') {
      // Мокрая трасса — базовая прибавка к риску срыва управления...
      chance += 0.012;
      // ...и агрессивные гонщики теряют управление в дождь заметно чаще,
      // чем аккуратные — агрессия сама по себе становится опаснее
      chance += (driver.aggression / 100) * 0.014;
    } else if (this.weather === 'Cloudy') {
      chance += 0.002;
    }

    if (this.track.surface === 'Gravel') chance += 0.003;
    else if (this.track.surface === 'Mixed') chance += 0.0015;
    
    chance = chance * (1 - driver.skill / 300);
    
    if (this.errorThisLap) return;
    
    if (Math.random() < chance) {
      const timeLoss = 2 + Math.random() * 4;
      participant.isWaiting = true;
      participant.waitTime = timeLoss;
      participant.errors++;
      this.errorThisLap = true;
      this.addEvent(`⚠️ ${driver.name} ошибся! Остановка на ${timeLoss.toFixed(1)} сек`, 'warning');
    }
  }

  // ПОЛОМКИ — дождь и грязь/гравий увеличивают шанс поломки поверх износа
  checkBreakdown(participant) {
    const car = participant.car;
    
    if (car.broken) return;
    if (this.brokenThisLap) return;
    
    let chance = 0;
    if (car.wear >= 90) chance = 0.015;
    else if (car.wear >= 70) chance = 0.008;
    else if (car.wear >= 50) chance = 0.003;
    else chance = 0.0005;
    
    const reliabilityMultiplier = (100 - car.reliability) / 100;
    let finalChance = chance * reliabilityMultiplier * 0.5;

    if (this.weather === 'Rainy') finalChance *= 1.5;
    if (this.track.surface === 'Gravel') finalChance *= 1.3;
    else if (this.track.surface === 'Mixed') finalChance *= 1.15;
    
    if (Math.random() < finalChance) {
      car.broken = true;
      this.brokenThisLap = true;
      
      const types = [
        { name: 'tires', label: 'Шины' },
        { name: 'suspension', label: 'Подвеска' },
        { name: 'engine', label: 'Двигатель' }
      ];
      const damage = types[Math.floor(Math.random() * types.length)];
      car.damageType = damage.name;
      participant.breakdowns++;
      this.addEvent(`🔧 ${participant.driver.name}: сломалась ${damage.label}!`, 'error');
    }
  }

  // 🔥 СОБЫТИЯ - ЧАЩЕ
  checkRandomEvents(participant) {
    if (this.eventThisLap) return;
    
    const EVENTS = [
      {
        id: 'accident',
        name: 'Авария на трассе',
        probability: 0.02,
        severity: 'medium',
        effect: (p) => {
          const timeLoss = 3 + Math.random() * 4;
          p.isWaiting = true;
          p.waitTime = timeLoss;
          return `🚗 Авария! Остановка на ${timeLoss.toFixed(1)} сек`;
        }
      },
      {
        id: 'animal',
        name: 'Животное на трассе',
        probability: 0.015,
        severity: 'low',
        effect: (p) => {
          const timeLoss = 1 + Math.random() * 2;
          p.isWaiting = true;
          p.waitTime = timeLoss;
          return `🐕 Животное на трассе! Остановка на ${timeLoss.toFixed(1)} сек`;
        }
      },
      {
        id: 'yellow_flags',
        name: 'Желтые флаги',
        probability: 0.025,
        severity: 'medium',
        effect: (p) => {
          p.speedLimit = 0.7;
          return `⚠️ Желтые флаги! Ограничение скорости`;
        }
      },
      {
        id: 'rubber_off',
        name: 'Сход с трассы',
        probability: 0.012,
        severity: 'high',
        effect: (p) => {
          const timeLoss = 5 + Math.random() * 8;
          p.isWaiting = true;
          p.waitTime = timeLoss;
          p.car.wear = Math.min(100, p.car.wear + 5);
          return `💨 Сход с трассы! Остановка на ${timeLoss.toFixed(1)} сек`;
        }
      },
      {
        id: 'spin',
        name: 'Разворот на трассе',
        probability: 0.018,
        severity: 'medium',
        effect: (p) => {
          const timeLoss = 2 + Math.random() * 3;
          p.isWaiting = true;
          p.waitTime = timeLoss;
          return `🔄 Разворот! Остановка на ${timeLoss.toFixed(1)} сек`;
        }
      },
      {
        id: 'rain',
        name: 'Внезапный дождь',
        probability: 0.005,
        severity: 'high',
        effect: (p, race) => {
          if (!race.rainTurns) race.rainTurns = 0;
          race.rainTurns = 2;
          race.weather = 'Rainy';
          return `🌧️ Внезапный дождь! Все теряют сцепление`;
        }
      },
      {
        id: 'fire',
        name: 'Возгорание машины',
        probability: 0.002,
        severity: 'critical',
        effect: (p) => {
          p.finished = true;
          p.car.broken = true;
          p.car.damageType = 'engine';
          return `🔥 ${p.driver.name} выбывает из-за возгорания!`;
        }
      }
    ];

    const shuffled = [...EVENTS].sort(() => Math.random() - 0.5);
    
    for (const event of shuffled) {
      let probability = event.probability;
      
      if (this.track.difficulty >= 4) probability *= 1.3;
      if (this.weather === 'Rainy') probability *= 1.2;
      if (participant.driver.aggression > 70) probability *= 1.2;
      
      if (Math.random() < probability) {
        const message = event.effect(participant, this);
        this.addEvent(`🎲 ${message}`, event.severity);
        participant.eventsCount++;
        this.eventThisLap = true;
        
        if (event.severity === 'critical') {
          this.addEvent(`🚨 КРИТИЧЕСКОЕ СОБЫТИЕ: ${event.name}!`, 'error');
        }
        break;
      }
    }
  }

  resetWeather() {
    if (this.rainTurns > 0) {
      this.rainTurns--;
      if (this.rainTurns === 0) {
        this.weather = 'Sunny';
        this.addEvent('☀️ Дождь закончился', 'info');
      }
    }
  }

  update() {
    if (!this.isRunning) return;
    
    const now = Date.now();
    const deltaTime = (now - (this.lastUpdateTime || this.startTime)) / 1000;
    this.lastUpdateTime = now;
    const dt = Math.min(deltaTime, 0.2);
    
    this.time += dt;
    
    this.participants.forEach(p => {
      if (p.finished) return;
      
      if (p.jokerScheduled && !p.jokerUsed) {
        const entryPoint = this.track.length * Track.JOKER_ENTRY;

        // Без верхней границы: на высокой скорости дистанция за один тик
        // может перепрыгнуть узкое окно и авто вообще не свернёт на джокер.
        if (p.distance >= entryPoint) {
          p.jokerUsed = true;
          p.jokerScheduled = false;
          // Дистанция на джокер-круге считается относительно jokerLength,
          // а не length — пересчитываем её так, чтобы доля пути (progress)
          // осталась той же самой точкой входа, что нарисована на трассе,
          // а не скакнула назад/вперёд из-за смены знаменателя.
          p.distance = Track.JOKER_ENTRY * this.track.jokerLength;
          this.addEvent(`🔄 ${p.driver.name} заезжает на джокер!`, 'info');
        }
      }
      
      const lapLength = p.jokerUsed ? this.track.jokerLength : this.track.length;
      
      if (p.isWaiting) {
        p.waitTime -= dt;
        p.raceTime += dt;
        if (p.waitTime <= 0) {
          p.isWaiting = false;
          p.waitTime = 0;
          this.addEvent(`▶️ ${p.driver.name} продолжает гонку`, 'info');
        }
        return;
      }
      
      const speed = this.calculateSpeed(p);
      p.car.currentSpeed = speed;
      
      const distancePerTick = speed * dt;
      p.distance += distancePerTick;
      p.raceTime += dt;
      
      this.checkError(p);
      this.checkBreakdown(p);
      
      if (p.distance >= lapLength) {
        p.distance = 0;
        p.lap++;
        
        this.brokenThisLap = false;
        this.errorThisLap = false;
        this.eventThisLap = false;
        
        if (p.jokerUsed) {
          p.jokerUsed = false;
          this.addEvent(`✅ ${p.driver.name} завершил джокер-круг`, 'info');
        }
        
        this.updateWear(p);
        this.updateFatigue(p);
        
        if (p.lap < this.lapsCount) {
          this.scheduleJoker(p);
        }
        
        if (!p.finished) {
          this.checkRandomEvents(p);
        }
        
        this.resetWeather();
        
        if (p.lap >= this.lapsCount) {
          p.finished = true;
          if (!p.jokerUsed) {
            this.addEvent(`⚠️ ${p.driver.name} не использовал джокер! Штраф +5 сек`, 'warning');
            p.raceTime += 5;
          }
          this.addEvent(`🏁 ${p.driver.name} финишировал!`, 'success');
        }
      }
    });
    
    const allFinished = this.participants.every(p => p.finished);
    if (allFinished) {
      this.isRunning = false;
      this.finishTime = Date.now();
      this.participants.sort((a, b) => a.raceTime - b.raceTime);
      this.winner = this.participants[0];
      this.addEvent(`🏆 Победитель: ${this.winner.driver.name}!`, 'success');
    }
  }

  getState() {
    return {
      isRunning: this.isRunning,
      time: this.time,
      participants: this.participants,
      winner: this.winner,
      events: this.events,
      lapsCount: this.lapsCount,
      weather: this.weather,
      track: this.track
    };
  }

  getParticipantStats(participant) {
    return {
      name: participant.driver.name,
      car: participant.car.model,
      laps: participant.lap,
      time: participant.raceTime,
      wear: Math.round(participant.car.wear),
      fatigue: Math.round(participant.driver.fatigue),
      errors: participant.errors,
      breakdowns: participant.breakdowns,
      events: participant.eventsCount,
      joker: participant.jokerUsed,
      finished: participant.finished
    };
  }
}