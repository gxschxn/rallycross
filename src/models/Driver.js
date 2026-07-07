// src/models/Driver.js
// Класс гонщика

export class Driver {
  constructor(name, skill, aggression) {
    this.id = Date.now() + Math.random() * 1000; // уникальный ID
    this.name = name;
    this.skill = Math.max(50, Math.min(100, skill)); // 50-100
    this.aggression = Math.max(0, Math.min(100, aggression)); // 0-100
    this.fatigue = 0; // усталость 0-100%
    this.experience = 0; // опыт (растет с каждым кругом)
  }

  // Отдых - сбрасывает усталость
  rest() {
    this.fatigue = 0;
  }

  // Получить уровень опыта
  getExperienceLevel() {
    if (this.experience < 10) return 'Новичок';
    if (this.experience < 30) return 'Опытный';
    if (this.experience < 60) return 'Профессионал';
    return 'Ветеран';
  }

  // Клонировать гонщика
  clone() {
    const driver = new Driver(this.name, this.skill, this.aggression);
    driver.fatigue = this.fatigue;
    driver.experience = this.experience;
    return driver;
  }
}