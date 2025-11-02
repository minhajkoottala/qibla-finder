/**
 * Advanced Calibration System Component
 * Guides users through compass calibration with figure-8 motion
 */

'use client';

import React, { useState, useEffect, useRef } from 'react';

export interface CalibrationGuideProps {
  onCalibrate: () => void;
  onComplete: () => void;
  calibrationQuality?: number; // 0-100, calibration quality score
}

export function CalibrationGuide({
  onCalibrate,
  onComplete,
  calibrationQuality = 0,
}: CalibrationGuideProps) {
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showInstructions, setShowInstructions] = useState(false);
  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const CALIBRATION_DURATION = 10000; // 10 seconds
  const MIN_QUALITY = 70; // Minimum quality score

  useEffect(() => {
    if (isCalibrating && startTimeRef.current) {
      const animate = () => {
        const elapsed = Date.now() - startTimeRef.current!;
        const newProgress = Math.min((elapsed / CALIBRATION_DURATION) * 100, 100);
        setProgress(newProgress);

        if (newProgress < 100) {
          animationRef.current = requestAnimationFrame(animate);
        } else {
          // Calibration complete
          setIsCalibrating(false);
          onComplete();
        }
      };

      animationRef.current = requestAnimationFrame(animate);
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isCalibrating, onComplete]);

  const startCalibration = () => {
    setIsCalibrating(true);
    setProgress(0);
    startTimeRef.current = Date.now();
    onCalibrate();
  };

  const cancelCalibration = () => {
    setIsCalibrating(false);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    startTimeRef.current = null;
    setProgress(0);
  };

  // Determine quality color
  const qualityColor =
    calibrationQuality >= MIN_QUALITY
      ? 'text-green-600'
      : calibrationQuality >= 50
      ? 'text-yellow-600'
      : 'text-red-600';

  return (
    <div className="flex flex-col items-center gap-4 p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
      <h3 className="text-xl font-semibold">Compass Calibration</h3>

      {/* Instructions */}
      {!isCalibrating && (
        <div className="flex flex-col gap-4">
          <div className="text-center">
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              Calibrate your compass to improve accuracy. Move your device in a
              figure-8 motion.
            </p>

            {/* Figure-8 Animation */}
            <div className="relative w-64 h-32 mx-auto mb-4">
              <svg
                viewBox="0 0 200 100"
                className="w-full h-full"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Figure-8 path */}
                <path
                  d="M 100 50 Q 150 20, 150 50 Q 150 80, 100 50 Q 50 20, 50 50 Q 50 80, 100 50"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeDasharray="0 1000"
                  className="text-blue-600"
                >
                  <animate
                    attributeName="stroke-dasharray"
                    values="0 1000; 500 1000; 0 1000"
                    dur="3s"
                    repeatCount="indefinite"
                  />
                </path>
              </svg>
            </div>

            {/* Instructions List */}
            <ul className="text-left text-sm text-gray-600 dark:text-gray-400 space-y-2 mb-4">
              <li>• Hold your device flat</li>
              <li>• Move in a smooth figure-8 pattern</li>
              <li>• Keep device away from metal objects</li>
              <li>• Do this outdoors if possible</li>
            </ul>
          </div>

          {/* Calibration Quality Indicator */}
          {calibrationQuality > 0 && (
            <div className="text-center">
              <div className={`text-sm font-semibold ${qualityColor}`}>
                Current Quality: {Math.round(calibrationQuality)}%
              </div>
              {calibrationQuality < MIN_QUALITY && (
                <div className="text-xs text-red-600 mt-1">
                  Calibration needed for better accuracy
                </div>
              )}
            </div>
          )}

          {/* Start Button */}
          <button
            onClick={startCalibration}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Start Calibration
          </button>
        </div>
      )}

      {/* Calibration In Progress */}
      {isCalibrating && (
        <div className="flex flex-col items-center gap-4 w-full">
          <div className="text-lg font-semibold">Calibrating...</div>

          {/* Progress Bar */}
          <div className="w-full max-w-xs bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-100 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="text-sm text-gray-600 dark:text-gray-400">
            {Math.round(progress)}% - Keep moving your device in a figure-8
          </div>

          {/* Cancel Button */}
          <button
            onClick={cancelCalibration}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Environmental Warnings */}
      <div className="w-full text-xs text-gray-500 dark:text-gray-400 space-y-1">
        <div className="flex items-center gap-2">
          <span>⚠️</span>
          <span>Avoid metal objects and electronic devices</span>
        </div>
        <div className="flex items-center gap-2">
          <span>📍</span>
          <span>Move to an open area if possible</span>
        </div>
      </div>
    </div>
  );
}

