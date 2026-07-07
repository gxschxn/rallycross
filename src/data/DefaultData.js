// src/data/DefaultData.js
// Данные по умолчанию

import { Driver } from '../models/Driver';
import { Car } from '../models/Car';
import { Track } from '../models/Track';

// Стандартные гонщики
export const defaultDrivers = [
  new Driver('Дмитрий Брагин', 85, 45),
  new Driver('Илья Родькин', 70, 70),
  new Driver('Виталий Козлов', 60, 30),
  new Driver('Иван Журавлев', 90, 55),
  new Driver('Андрей Утцов', 75, 60),
  new Driver('Роман Квасников', 65, 40),
  new Driver('Илья Баландин', 55, 20),
  new Driver('Колин Макрей', 80, 50)
];

// Стандартные машины
export const defaultCars = [
  new Car('Subaru Impreza', 'AWD', 580, 3, 95),
  new Car('Toyota Yaris GR', 'AWD', 550, 7, 85),
  new Car('Lancia Stratos HF', 'RWD', 520, 1, 75),
  new Car('Lancia 037', 'AWD', 560, 5, 90),
  new Car('Lada 2108', 'FWD', 590, 8, 80),
  new Car('Lada Kalina', 'FWD', 540, 4, 88),
  new Car('Ford Fiesta', 'FWD', 510, 2, 82),
  new Car('Renault Clio', 'FWD', 570, 6, 78)
];

// Цвета для машин
export const carColors = [
  '#ff1744', // красный - Subaru
  '#2979ff', // синий - Toyota
  '#ff6d00', // оранжевый - Lancia Stratos
  '#00c853', // зеленый - Lancia 037
  '#ffea00', // желтый - Lada 2108
  '#d500f9', // фиолетовый - Lada Kalina
  '#00bcd4', // голубой - Ford Fiesta
  '#ff4081'  // розовый - Renault Clio
];

// 🔥 2 ТРАССЫ — у второй своя, визуально другая карта (не только другое имя)
export const tracks = [
  new Track('Höljes (Швеция)', 1200, 1400, 'Gravel', 4, 'classic'),
  new Track('Lydden Hill (Великобритания)', 1000, 1180, 'Asphalt', 3, 'lydden')
];

// Погода
export const weatherOptions = ['Sunny', 'Cloudy', 'Rainy'];

// Количество кругов
export const lapOptions = [3, 4, 5, 6];