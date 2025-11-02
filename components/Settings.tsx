/**
 * Settings/Configuration Component
 * Manual declination entry, location override, sensor selection
 */

'use client';

import React, { useState } from 'react';

export interface SettingsProps {
  currentLocation?: { latitude: number; longitude: number };
  currentDeclination?: number;
  onLocationChange?: (lat: number, lon: number) => void;
  onDeclinationChange?: (declination: number) => void;
  onClose: () => void;
}

export function Settings({
  currentLocation,
  currentDeclination,
  onLocationChange,
  onDeclinationChange,
  onClose,
}: SettingsProps) {
  const [manualLat, setManualLat] = useState(
    currentLocation?.latitude?.toString() || ''
  );
  const [manualLon, setManualLon] = useState(
    currentLocation?.longitude?.toString() || ''
  );
  const [manualDeclination, setManualDeclination] = useState(
    currentDeclination?.toString() || ''
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateCoordinates = (lat: string, lon: string): boolean => {
    const newErrors: Record<string, string> = {};

    const latNum = parseFloat(lat);
    const lonNum = parseFloat(lon);

    if (isNaN(latNum) || latNum < -90 || latNum > 90) {
      newErrors.latitude = 'Latitude must be between -90 and 90';
    }

    if (isNaN(lonNum) || lonNum < -180 || lonNum > 180) {
      newErrors.longitude = 'Longitude must be between -180 and 180';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateDeclination = (dec: string): boolean => {
    const newErrors: Record<string, string> = {};

    const decNum = parseFloat(dec);
    if (dec !== '' && (isNaN(decNum) || decNum < -90 || decNum > 90)) {
      newErrors.declination = 'Declination must be between -90 and 90 degrees';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLocationSave = () => {
    if (validateCoordinates(manualLat, manualLon)) {
      onLocationChange?.(parseFloat(manualLat), parseFloat(manualLon));
    }
  };

  const handleDeclinationSave = () => {
    if (manualDeclination === '' || validateDeclination(manualDeclination)) {
      onDeclinationChange?.(parseFloat(manualDeclination) || 0);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Settings</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            ✕
          </button>
        </div>

        {/* Manual Location Entry */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Manual Location</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">
                Latitude
              </label>
              <input
                type="number"
                step="any"
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                placeholder="e.g., 21.4225"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
              />
              {errors.latitude && (
                <p className="text-red-600 text-xs mt-1">{errors.latitude}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Longitude
              </label>
              <input
                type="number"
                step="any"
                value={manualLon}
                onChange={(e) => setManualLon(e.target.value)}
                placeholder="e.g., 39.8262"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
              />
              {errors.longitude && (
                <p className="text-red-600 text-xs mt-1">{errors.longitude}</p>
              )}
            </div>
            <button
              onClick={handleLocationSave}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Save Location
            </button>
          </div>
        </div>

        {/* Manual Declination Entry */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Manual Declination</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">
                Declination (degrees)
              </label>
              <input
                type="number"
                step="any"
                value={manualDeclination}
                onChange={(e) => setManualDeclination(e.target.value)}
                placeholder="e.g., 5.5 (East) or -10.2 (West)"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
              />
              {errors.declination && (
                <p className="text-red-600 text-xs mt-1">
                  {errors.declination}
                </p>
              )}
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Positive = East, Negative = West. Leave empty for automatic.
              </p>
            </div>
            <button
              onClick={handleDeclinationSave}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Save Declination
            </button>
          </div>
        </div>

        {/* Current Values Display */}
        {currentLocation && (
          <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            <p>Current Location: {currentLocation.latitude.toFixed(4)}°,{' '}
              {currentLocation.longitude.toFixed(4)}°</p>
            {currentDeclination !== undefined && (
              <p>Current Declination: {currentDeclination.toFixed(2)}°</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

