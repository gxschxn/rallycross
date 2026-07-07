// src/models/Car.js
// Класс машины

export class Car {
  constructor(model, driveType, power, wear, reliability) {
    this.id = Date.now() + Math.random() * 1000;
    this.model = model;
    this.driveType = driveType; // "FWD", "RWD", "AWD"
    this.power = Math.max(500, Math.min(650, power)); // 500-650 л.с.
    this.wear = Math.max(0, Math.min(100, wear)); // износ 0-100%
    this.reliability = Math.max(70, Math.min(100, reliability)); // надежность 70-100%
    this.broken = false; // сломана?
    this.damageType = null; // тип поломки
    this.currentSpeed = 0; // текущая скорость
    this.tireCondition = 100; // состояние шин 0-100%
  }

  // Починить машину
  repair() {
    this.broken = false;
    this.damageType = null;
    this.wear = Math.max(0, this.wear - 15);
    this.tireCondition = Math.min(100, this.tireCondition + 20);
  }

  // Проверить, можно ли ехать
  isOperational() {
    return !this.broken && this.wear < 100 && this.tireCondition > 0;
  }

  // Получить описание состояния
  getCondition() {
    if (this.broken) return `💥 ${this.damageType}`;
    if (this.wear > 80) return '⚠️ Сильный износ';
    if (this.wear > 50) return '🔧 Средний износ';
    if (this.wear > 20) return '✅ Хорошее состояние';
    return '🌟 Отличное состояние';
  }

  // Клонировать машину
  clone() {
    const car = new Car(this.model, this.driveType, this.power, this.wear, this.reliability);
    car.tireCondition = this.tireCondition;
    car.broken = this.broken;
    car.damageType = this.damageType;
    return car;
  }
}