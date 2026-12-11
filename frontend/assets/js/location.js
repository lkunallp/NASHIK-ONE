/**
 * Nashik One — Reusable Browser Geolocation, Coordinate & Distance Utility
 * Requests geolocation ONLY on explicit user action.
 */
(function (global) {
  'use strict';

  const EARTH_RADIUS_KM = 6371;

  const NASHIK_PRESETS = [
    { id: 'cbs', label: 'Nashik CBS (Central Bus Stand)', lat: 19.9975, lng: 73.7898 },
    { id: 'panchavati', label: 'Panchavati / Ramkund', lat: 20.0085, lng: 73.7921 },
    { id: 'nashik_road', label: 'Nashik Road Railway Zone', lat: 19.9478, lng: 73.8414 },
    { id: 'gangapur', label: 'Gangapur Road', lat: 20.0156, lng: 73.7582 },
    { id: 'indira_nagar', label: 'Indira Nagar', lat: 19.9754, lng: 73.7809 },
  ];

  function validateCoordinates(lat, lng) {
    const numLat = Number(lat);
    const numLng = Number(lng);
    return (
      Number.isFinite(numLat) &&
      Number.isFinite(numLng) &&
      numLat >= -90 &&
      numLat <= 90 &&
      numLng >= -180 &&
      numLng <= 180
    );
  }

  function toRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function calculateDistance(lat1, lng1, lat2, lng2) {
    if (!validateCoordinates(lat1, lng1) || !validateCoordinates(lat2, lng2)) {
      return null;
    }
    const a1 = Number(lat1);
    const o1 = Number(lng1);
    const a2 = Number(lat2);
    const o2 = Number(lng2);
    const dLat = toRad(a2 - a1);
    const dLng = toRad(o2 - o1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(a1)) * Math.cos(toRad(a2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((EARTH_RADIUS_KM * c).toFixed(3));
  }

  function formatDistance(distanceKm) {
    if (distanceKm === null || distanceKm === undefined || !Number.isFinite(Number(distanceKm))) {
      return 'Distance unavailable';
    }
    const km = Number(distanceKm);
    if (km < 1) {
      return `${Math.round(km * 1000)} m`;
    }
    return `${km.toFixed(2)} km`;
  }

  function buildDirectionsUrl(target = {}) {
    if (validateCoordinates(target.lat, target.lng)) {
      return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        `${Number(target.lat)},${Number(target.lng)}`
      )}`;
    }
    const q = [target.name || target.title, target.address, target.area, 'Nashik, Maharashtra']
      .filter(Boolean)
      .join(', ');
    return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
  }

  function openDirections(target) {
    const url = buildDirectionsUrl(target);
    if (url) {
      global.open(url, '_blank', 'noopener,noreferrer');
    }
    return url;
  }

  function getCurrentPosition(options = {}) {
    return new Promise((resolve, reject) => {
      if (!global.navigator || !global.navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser. Please select a location manually.'));
        return;
      }
      global.navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
            accuracy: pos.coords.accuracy,
          });
        },
        (err) => {
          let message = 'Unable to determine your current location.';
          if (err && err.code === 1) {
            message = 'Location permission was denied. You can select a Nashik area manually instead.';
          } else if (err && err.code === 2) {
            message = 'Location information is currently unavailable. Please choose an area manually.';
          } else if (err && err.code === 3) {
            message = 'Location request timed out. Please try again or pick an area manually.';
          }
          const customErr = new Error(message);
          customErr.code = err ? err.code : 'UNKNOWN';
          reject(customErr);
        },
        {
          enableHighAccuracy: false,
          timeout: options.timeout || 8000,
          maximumAge: options.maximumAge || 60000,
        }
      );
    });
  }

  global.NashikLocation = {
    NASHIK_PRESETS,
    validateCoordinates,
    calculateDistance,
    formatDistance,
    buildDirectionsUrl,
    openDirections,
    getCurrentPosition,
  };
})(window);
