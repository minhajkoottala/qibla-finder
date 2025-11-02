/**
 * Main Qibla Direction Application
 * Integrates all components for accurate Qibla direction
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from '@/hooks/useLocation';
import { useSensors } from '@/hooks/useSensors';
import { calculateQiblaBearing, calculateQiblaWithDeclination } from '@/lib/qibla-calculator';
import { getMagneticDeclination, setManualDeclination } from '@/lib/magnetic-declination';
import { QiblaCompass } from '@/components/QiblaCompass';
import { CalibrationGuide } from '@/components/CalibrationGuide';
import { Settings } from '@/components/Settings';

export default function Home() {
  // Hooks
  const {
    location,
    error: locationError,
    isLoading: locationLoading,
    updateLocation,
    setManualLocation,
    isSupported: locationSupported,
  } = useLocation({ enableHighAccuracy: true });

  const {
    data: sensorData,
    error: sensorError,
    calibrate: sensorCalibrate,
    isSupported: sensorSupported,
  } = useSensors({ smoothingFactor: 0.7, jitterThreshold: 2 });

  // State
  const [qiblaBearing, setQiblaBearing] = useState<number | null>(null);
  const [magneticDeclination, setMagneticDeclination] = useState<number | null>(null);
  const [declinationData, setDeclinationData] = useState<any>(null);
  const [showCalibration, setShowCalibration] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [manualDeclination, setManualDeclinationValue] = useState<number | null>(null);

  // Calculate Qibla bearing when location changes
  useEffect(() => {
    if (!location) return;

    try {
      const result = calculateQiblaBearing(location.latitude, location.longitude);
      setQiblaBearing(result.bearing);
    } catch (error) {
      console.error('Error calculating Qibla bearing:', error);
    }
  }, [location]);

  // Fetch magnetic declination when location changes
  useEffect(() => {
    if (!location || manualDeclination !== null) return;

    const fetchDeclination = async () => {
      try {
        const declinationResult = await getMagneticDeclination(
          location.latitude,
          location.longitude
        );
        setMagneticDeclination(declinationResult.declination);
        setDeclinationData(declinationResult);
      } catch (error) {
        console.error('Error fetching magnetic declination:', error);
      }
    };

    fetchDeclination();
  }, [location, manualDeclination]);

  // Calculate final Qibla bearing with declination
  const finalQiblaBearing = useMemo(() => {
    if (!qiblaBearing || magneticDeclination === null) return null;

    // If using magnetic compass, need to correct
    if (sensorData?.isMagnetic) {
      // For magnetic compass: true_bearing = magnetic_bearing + declination
      // But since we have true Qibla bearing, we subtract declination for display
      // Actually, if sensor is magnetic, we need to add declination to get true heading
      // Let's keep it simple: show Qibla as is, sensor heading will be corrected
      return qiblaBearing;
    }

    return qiblaBearing;
  }, [qiblaBearing, magneticDeclination, sensorData]);

  // Calculate accuracy estimate
  const accuracy = useMemo(() => {
    let acc = 5; // Default accuracy

    if (sensorData) {
      acc = sensorData.accuracy || 5;
    }

    // Factor in GPS accuracy (convert meters to approximate degrees at equator)
    if (location?.accuracy) {
      // Rough conversion: 1 degree ≈ 111km at equator
      const gpsAccuracyDegrees = location.accuracy / 111000;
      acc = Math.max(acc, gpsAccuracyDegrees * 360); // Convert to degrees
    }

    // Add declination uncertainty
    if (declinationData?.accuracy) {
      acc = Math.max(acc, declinationData.accuracy);
    }

    return Math.round(acc * 10) / 10; // Round to 1 decimal
  }, [sensorData, location, declinationData]);

  // Handle calibration
  const handleCalibrate = () => {
    sensorCalibrate();
  };

  const handleCalibrationComplete = () => {
    setShowCalibration(false);
  };

  // Handle manual declination
  const handleDeclinationChange = (declination: number) => {
    setManualDeclinationValue(declination);
    setMagneticDeclination(declination);
    if (location) {
      setManualDeclination(location.latitude, location.longitude, declination);
    }
    setShowSettings(false);
  };

  // Get current heading from sensor
  const currentHeading = useMemo(() => {
    if (!sensorData) return null;

    // If using magnetic compass and have declination, correct it
    if (sensorData.isMagnetic && magneticDeclination !== null) {
      // Magnetic heading + declination = true heading
      return (sensorData.heading + magneticDeclination) % 360;
    }

    return sensorData.heading;
  }, [sensorData, magneticDeclination]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex flex-col items-center justify-center p-4">
      <main className="w-full max-w-2xl flex flex-col items-center gap-6">
        {/* Header */}
        <div className="text-center mb-4">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Qibla Direction
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Accurate direction to the Kaaba
          </p>
        </div>

        {/* Error Messages */}
        {locationError && (
          <div className="w-full bg-red-100 dark:bg-red-900/20 border border-red-400 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
            <p className="font-semibold">Location Error:</p>
            <p>{locationError}</p>
            <button
              onClick={updateLocation}
              className="mt-2 text-sm underline"
            >
              Try Again
            </button>
          </div>
        )}

        {sensorError && !sensorData && (
          <div className="w-full bg-yellow-100 dark:bg-yellow-900/20 border border-yellow-400 text-yellow-700 dark:text-yellow-400 px-4 py-3 rounded-lg">
            <p className="font-semibold">Sensor Warning:</p>
            <p>{sensorError}</p>
            <p className="text-sm mt-2 text-gray-600 dark:text-gray-400">
              The app will still work using location-based Qibla direction.
            </p>
          </div>
        )}

        {/* Loading State */}
        {locationLoading && (
          <div className="text-center text-gray-600 dark:text-gray-400">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p>Getting location...</p>
          </div>
        )}

        {/* Main Compass Display */}
        {currentHeading !== null && finalQiblaBearing !== null && (
          <QiblaCompass
            currentHeading={currentHeading}
            qiblaBearing={finalQiblaBearing}
            accuracy={accuracy}
            isMagnetic={sensorData?.isMagnetic || false}
            hasInterference={sensorData?.hasInterference || false}
            sensorType={sensorData?.sensorType || 'unknown'}
          />
        )}

        {/* Location and Status Info */}
        {location && (
          <div className="w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600 dark:text-gray-400">Latitude:</span>
                <span className="ml-2 font-semibold">{location.latitude.toFixed(4)}°</span>
              </div>
              <div>
                <span className="text-gray-600 dark:text-gray-400">Longitude:</span>
                <span className="ml-2 font-semibold">{location.longitude.toFixed(4)}°</span>
              </div>
              {location.accuracy && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">GPS Accuracy:</span>
                  <span className="ml-2 font-semibold">±{Math.round(location.accuracy)}m</span>
                </div>
              )}
              {magneticDeclination !== null && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Declination:</span>
                  <span className="ml-2 font-semibold">
                    {magneticDeclination > 0 ? '+' : ''}
                    {magneticDeclination.toFixed(2)}°
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-4 flex-wrap justify-center">
          <button
            onClick={() => setShowCalibration(true)}
            className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
          >
            Calibrate Compass
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className="px-6 py-3 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition-colors"
          >
            Settings
          </button>
          <button
            onClick={updateLocation}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Refresh Location
          </button>
        </div>

        {/* Support Messages */}
        {!sensorSupported && (
          <div className="w-full bg-blue-100 dark:bg-blue-900/20 border border-blue-400 text-blue-700 dark:text-blue-400 px-4 py-3 rounded-lg text-sm">
            <p>
              ⚠️ Device orientation sensors not available. Please enable location services
              and grant permission for device orientation.
            </p>
          </div>
        )}

        {!locationSupported && (
          <div className="w-full bg-blue-100 dark:bg-blue-900/20 border border-blue-400 text-blue-700 dark:text-blue-400 px-4 py-3 rounded-lg text-sm">
            <p>
              ⚠️ Geolocation not supported. You can manually enter your location in
              settings.
            </p>
          </div>
        )}

        {/* Calibration Modal */}
        {showCalibration && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
              <CalibrationGuide
                onCalibrate={handleCalibrate}
                onComplete={handleCalibrationComplete}
                calibrationQuality={sensorData?.accuracy ? 100 - sensorData.accuracy * 10 : 50}
              />
              <div className="p-4">
                <button
                  onClick={() => setShowCalibration(false)}
                  className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Settings Modal */}
        {showSettings && (
          <Settings
            currentLocation={location ? { latitude: location.latitude, longitude: location.longitude } : undefined}
            currentDeclination={magneticDeclination || undefined}
            onLocationChange={setManualLocation}
            onDeclinationChange={handleDeclinationChange}
            onClose={() => setShowSettings(false)}
          />
        )}
      </main>
    </div>
  );
}
