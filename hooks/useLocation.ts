/**
 * Location Management Hook
 * Auto-detects location via geolocation API with manual entry option
 */

'use client';

import { useState, useEffect, useCallback } from 'react';

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number; // GPS accuracy in meters
  altitude?: number;
  timestamp: number;
}

export interface LocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}

/**
 * Custom hook for geolocation
 */
export function useLocation(
  options: LocationOptions = {}
): {
  location: LocationData | null;
  error: string | null;
  isLoading: boolean;
  updateLocation: () => void;
  setManualLocation: (lat: number, lon: number) => void;
  isSupported: boolean;
} {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSupported, setIsSupported] = useState(false);

  const {
    enableHighAccuracy = true,
    timeout = 10000,
    maximumAge = 60000, // 1 minute
  } = options;

  // Check geolocation support
  useEffect(() => {
    setIsSupported('geolocation' in navigator);
  }, []);

  // Update location function
  const updateLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setIsLoading(true);
    setError(null);

    const geoOptions: PositionOptions = {
      enableHighAccuracy,
      timeout,
      maximumAge,
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const locationData: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy || 0,
          altitude: position.coords.altitude || undefined,
          timestamp: position.timestamp,
        };

        setLocation(locationData);
        setIsLoading(false);
      },
      (geoError) => {
        let errorMessage = 'Failed to get location';

        switch (geoError.code) {
          case geoError.PERMISSION_DENIED:
            errorMessage = 'Location permission denied';
            break;
          case geoError.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable';
            break;
          case geoError.TIMEOUT:
            errorMessage = 'Location request timed out';
            break;
          default:
            errorMessage = 'Unknown geolocation error';
            break;
        }

        setError(errorMessage);
        setIsLoading(false);
      },
      geoOptions
    );
  }, [enableHighAccuracy, timeout, maximumAge]);

  // Auto-fetch location on mount
  useEffect(() => {
    updateLocation();
  }, [updateLocation]);

  // Set manual location
  const setManualLocation = useCallback((lat: number, lon: number) => {
    if (
      typeof lat !== 'number' ||
      typeof lon !== 'number' ||
      isNaN(lat) ||
      isNaN(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      setError('Invalid coordinates');
      return;
    }

    setLocation({
      latitude: lat,
      longitude: lon,
      accuracy: 0, // Manual entry, assume perfect accuracy
      timestamp: Date.now(),
    });
    setError(null);
  }, []);

  return {
    location,
    error,
    isLoading,
    updateLocation,
    setManualLocation,
    isSupported,
  };
}

