/**
 * Qibla Compass UI Component
 * Visual compass display with Qibla direction indicator
 */

'use client';

import React, { useMemo } from 'react';

export interface QiblaCompassProps {
  currentHeading: number; // Device heading in degrees (0-360)
  qiblaBearing: number; // Qibla bearing in degrees (0-360)
  accuracy?: number; // Accuracy in degrees (±X)
  isMagnetic?: boolean; // True if using magnetic compass
  hasInterference?: boolean; // True if interference detected
  sensorType?: string; // Type of sensor being used
}

export function QiblaCompass({
  currentHeading,
  qiblaBearing,
  accuracy = 2,
  isMagnetic = false,
  hasInterference = false,
  sensorType = 'unknown',
}: QiblaCompassProps) {
  // Calculate relative angle to Qibla
  const relativeAngle = useMemo(() => {
    let angle = qiblaBearing - currentHeading;
    // Normalize to -180 to 180
    while (angle > 180) angle -= 360;
    while (angle < -180) angle += 360;
    return angle;
  }, [currentHeading, qiblaBearing]);

  // Get accuracy color
  const accuracyColor = useMemo(() => {
    if (accuracy <= 2) return 'text-green-600';
    if (accuracy <= 5) return 'text-yellow-600';
    return 'text-red-600';
  }, [accuracy]);

  // Rotate compass based on current heading
  const compassRotation = -currentHeading;

  // Rotate Qibla arrow relative to compass
  const qiblaArrowRotation = relativeAngle;

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Compass Display */}
      <div className="relative w-64 h-64 sm:w-80 sm:h-80">
        {/* Compass Background */}
        <div
          className="absolute inset-0 rounded-full border-4 border-gray-800 dark:border-gray-200 shadow-lg"
          style={{
            transform: `rotate(${compassRotation}deg)`,
            transition: 'transform 0.1s ease-out',
          }}
        >
          {/* Compass Rose */}
          <div className="absolute inset-0 flex items-center justify-center">
            {/* North Marker */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="w-0 h-0 border-l-4 border-r-4 border-b-8 border-transparent border-b-red-600"></div>
              <span className="absolute top-2 left-1/2 -translate-x-1/2 text-sm font-bold">
                N
              </span>
            </div>
            {/* East, South, West Markers */}
            <div className="absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2">
              <span className="text-sm font-semibold">E</span>
            </div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">
              <span className="text-sm font-semibold">S</span>
            </div>
            <div className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <span className="text-sm font-semibold">W</span>
            </div>

            {/* Degree Markers */}
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(
              (deg) => (
                <div
                  key={deg}
                  className="absolute inset-0"
                  style={{
                    transform: `rotate(${deg}deg)`,
                  }}
                >
                  <div className="absolute top-0 left-1/2 w-0.5 h-4 bg-gray-600 -translate-x-1/2"></div>
                </div>
              )
            )}
          </div>

          {/* Center Point */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-gray-800 dark:bg-gray-200 rounded-full z-10"></div>
        </div>

        {/* Qibla Arrow */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{
            transform: `rotate(${qiblaArrowRotation}deg)`,
            transition: 'transform 0.1s ease-out',
          }}
        >
          <div className="flex flex-col items-center">
            {/* Arrow */}
            <svg
              width="40"
              height="60"
              viewBox="0 0 40 60"
              className="text-green-600"
            >
              <path
                d="M20 0 L30 20 L25 20 L25 50 L15 50 L15 20 L10 20 Z"
                fill="currentColor"
              />
            </svg>
            {/* Qibla Label */}
            <span className="mt-1 text-xs font-semibold text-green-600">
              QIBLA
            </span>
          </div>
        </div>

        {/* Device Direction Indicator */}
        <div className="absolute top-0 left-1/2 w-1 h-8 bg-blue-500 -translate-x-1/2 z-20"></div>
      </div>

      {/* Information Display */}
      <div className="flex flex-col items-center gap-2 text-center">
        {/* Qibla Direction */}
        <div className="text-lg font-semibold">
          Qibla: {Math.round(qiblaBearing)}°
        </div>

        {/* Accuracy Indicator */}
        <div className={`text-sm ${accuracyColor}`}>
          Accuracy: ±{accuracy}°
        </div>

        {/* Sensor Type */}
        {sensorType !== 'unknown' && (
          <div className="text-xs text-gray-600 dark:text-gray-400">
            Sensor: {sensorType}
            {isMagnetic && ' (Magnetic)'}
          </div>
        )}

        {/* Interference Warning */}
        {hasInterference && (
          <div className="text-xs text-red-600 bg-red-50 dark:bg-red-900/20 px-3 py-1 rounded-full">
            ⚠️ Magnetic interference detected
          </div>
        )}

        {/* Magnetic Warning */}
        {isMagnetic && (
          <div className="text-xs text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 px-3 py-1 rounded-full">
            Using magnetic compass - declination correction applied
          </div>
        )}
      </div>
    </div>
  );
}

