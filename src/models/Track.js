export class Track {
  // Единая точка правды для доли круга, на которой начинается и заканчивается
  // петля джокера. Используется и в логике гонки (Race.js), и в отрисовке
  // трассы (RaceTrack.jsx) — чтобы машины физически заезжали туда же, куда
  // нарисован вход на петлю.
  static JOKER_ENTRY = 0.08;
  static JOKER_EXIT = 0.52;

  constructor(name, length, jokerLength, surface, difficulty, layoutId = 'classic') {
    this.id = Date.now() + Math.random() * 1000;
    this.name = name;
    this.length = length;
    this.jokerLength = jokerLength || length * 1.15;
    this.surface = surface;
    this.difficulty = Math.max(1, Math.min(5, difficulty));
    this.currentLap = 0;
    // Какая визуальная карта (форма трассы) используется в RaceTrack.jsx
    this.layoutId = layoutId;
  }
  getLapLength(isJoker) { return isJoker ? this.jokerLength : this.length; }
  getDifficultyStars() { return '⭐'.repeat(this.difficulty) + '☆'.repeat(5 - this.difficulty); }
  getSurfaceDescription() {
    const descriptions = { 'Asphalt': 'Асфальт 🛣️', 'Gravel': 'Гравий 🪨', 'Mixed': 'Смешанное 🌍' };
    return descriptions[this.surface] || this.surface;
  }
  clone() { return new Track(this.name, this.length, this.jokerLength, this.surface, this.difficulty, this.layoutId); }
}