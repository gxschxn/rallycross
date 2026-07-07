// src/App.jsx
// Главный компонент

import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { Driver } from './models/Driver';
import { Car } from './models/Car';
import { Race } from './models/Race';
import { defaultDrivers, defaultCars, tracks, weatherOptions, lapOptions, carColors } from './data/DefaultData';
import { formatTime } from './utils/formulas';
import RaceTrack from './components/RaceTrack';
import Leaderboard from './components/Leaderboard';
import EventLog from './components/EventLog';

function App() {
  // Состояние
  const [race, setRace] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const [winner, setWinner] = useState(null);
  const [events, setEvents] = useState([]);
  const [selectedTrack, setSelectedTrack] = useState(tracks[0]);
  const [selectedLaps, setSelectedLaps] = useState(6);
  const [selectedWeather, setSelectedWeather] = useState('Sunny');
  const [raceTime, setRaceTime] = useState(0);

  const intervalRef = useRef(null);
  const raceRef = useRef(null);

  // Инициализация гонки
  const initRace = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    const track = selectedTrack.clone();
    const newRace = new Race(track, selectedLaps, selectedWeather);

    const count = Math.min(defaultDrivers.length, defaultCars.length);
    for (let i = 0; i < count; i++) {
      const driver = defaultDrivers[i].clone();
      const car = defaultCars[i].clone();
      newRace.addParticipant(driver, car);
    }

    setRace(newRace);
    raceRef.current = newRace;
    setParticipants(newRace.participants);
    setWinner(null);
    setEvents([]);
    setRaceTime(0);
    setIsRunning(false);
  };

  // Запуск гонки
  const startRace = () => {
    const currentRace = raceRef.current;
    if (!currentRace) return;

    try {
      if (currentRace.hasStarted) {
        currentRace.resume();
      } else {
        currentRace.start();
      }
      setIsRunning(true);
      setWinner(null);
      setEvents([...currentRace.events]);

      if (intervalRef.current) clearInterval(intervalRef.current);

      intervalRef.current = setInterval(() => {
        const raceInstance = raceRef.current;
        if (!raceInstance) return;

        raceInstance.update();
        setParticipants([...raceInstance.participants]);
        setEvents([...raceInstance.events]);
        setRaceTime(raceInstance.time);

        if (!raceInstance.isRunning) {
          setIsRunning(false);
          setWinner(raceInstance.winner);
          clearInterval(intervalRef.current);
        }
      }, 50);
    } catch (error) {
      alert(error.message);
    }
  };

  // Остановка гонки
  const stopRace = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    const currentRace = raceRef.current;
    if (currentRace) {
      currentRace.stop();
      setIsRunning(false);
      setEvents([...currentRace.events]);
    }
  };

  // Сброс гонки
  const resetRace = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    initRace();
  };

  // Инициализация при загрузке
  useEffect(() => {
    initRace();
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // Обновление при изменении настроек
  useEffect(() => {
    if (!isRunning) {
      initRace();
    }
  }, [selectedTrack, selectedLaps, selectedWeather]);

  // Функции для перевода
  const getWeatherLabel = (weather) => {
    if (weather === 'Sunny') return '☀️ Солнечно';
    if (weather === 'Cloudy') return '⛅ Облачно';
    return '🌧️ Дождливо';
  };

  const getSurfaceLabel = (surface) => {
    if (surface === 'Asphalt') return 'Асфальт';
    if (surface === 'Gravel') return 'Гравий';
    return 'Смешанное';
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-title">
          <span className="header-badge">RX</span>
          <div>
            <h1>Ралли-Кросс Симулятор</h1>
            <span className="header-subtitle">{selectedTrack.name} · {getSurfaceLabel(selectedTrack.surface)}</span>
          </div>
        </div>
        <div className="header-stats">
          <div className="stat">
            <span className="stat-label">Время</span>
            <span className="stat-value">{raceTime.toFixed(1)}с</span>
          </div>
          <div className="stat">
            <span className="stat-label">Погода</span>
            <span className="stat-value">{getWeatherLabel(selectedWeather)}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Круги</span>
            <span className="stat-value">{selectedLaps}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Участники</span>
            <span className="stat-value">{participants.length}</span>
          </div>
        </div>
      </header>

      <div className="flag-divider" aria-hidden="true" />

      <div className="controls">
        <button className="btn btn-start" onClick={startRace} disabled={isRunning}>
          {raceRef.current?.hasStarted ? '▶️ Продолжить' : '🏎️ Старт'}
        </button>
        <button className="btn btn-stop" onClick={stopRace} disabled={!isRunning}>
          ⏹️ Стоп
        </button>
        <button className="btn btn-reset" onClick={resetRace} disabled={isRunning}>
          🔄 Сброс
        </button>
      </div>

      <div className="settings">
        <div className="setting-group">
          <label>Трасса</label>
          <select
            value={selectedTrack.id}
            onChange={(e) => {
              const track = tracks.find(t => t.id === Number(e.target.value));
              if (track) setSelectedTrack(track);
            }}
            disabled={isRunning}
          >
            {tracks.map(track => (
              <option key={track.id} value={track.id}>
                {track.name} ({getSurfaceLabel(track.surface)})
              </option>
            ))}
          </select>
        </div>

        <div className="setting-group">
          <label>Круги</label>
          <select
            value={selectedLaps}
            onChange={(e) => setSelectedLaps(Number(e.target.value))}
            disabled={isRunning}
          >
            {lapOptions.map(n => (
              <option key={n} value={n}>{n} круга</option>
            ))}
          </select>
        </div>

        <div className="setting-group">
          <label>Погода</label>
          <select
            value={selectedWeather}
            onChange={(e) => setSelectedWeather(e.target.value)}
            disabled={isRunning}
          >
            {weatherOptions.map(option => (
              <option key={option} value={option}>
                {getWeatherLabel(option)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {winner && (
        <div className="winner-announce">
          <div className="winner-flag-strip" aria-hidden="true" />
          <div className="winner-content">
            🏆 Победитель: {winner.driver.name} ({winner.car.model})
            <br />
            <small>Время: {formatTime(winner.raceTime)}</small>
          </div>
          <div className="winner-flag-strip" aria-hidden="true" />
        </div>
      )}

      <div className="track-panel">
        <RaceTrack
          participants={participants}
          track={selectedTrack}
          carColors={carColors}
        />
      </div>

      <Leaderboard participants={participants} lapsCount={selectedLaps} />

      <EventLog events={events} />
    </div>
  );
}

export default App;
