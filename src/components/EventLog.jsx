// src/components/EventLog.jsx
// Лента событий гонки

import React from 'react';

const EventLog = ({ events }) => {
  return (
    <div className="event-log">
      <h3>📋 Лог событий</h3>
      <div className="event-list">
        {events.length === 0 ? (
          <div className="event-empty">Ожидание начала гонки...</div>
        ) : (
          events.slice(-30).map((event, index) => (
            <div key={index} className={`event-item event-${event.type}`}>
              <span className="event-time">{event.time.toFixed(1)}с</span>
              <span className="event-message">{event.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default EventLog;
