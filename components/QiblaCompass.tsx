/**
 * Qibla Compass UI Component
 * Visual compass display with Qibla direction indicator
 */

'use client';

import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, Compass as CompassIcon } from 'lucide-react';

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
  const accuracyVariant = useMemo(() => {
    if (accuracy <= 2) return 'default';
    if (accuracy <= 5) return 'secondary';
    return 'destructive';
  }, [accuracy]);

  // Rotate compass based on current heading
  const compassRotation = -currentHeading;

  // Rotate Qibla arrow relative to compass
  const qiblaArrowRotation = relativeAngle;

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CompassIcon className="h-5 w-5" />
            <h3 className="text-lg font-semibold">Qibla Direction</h3>
          </div>
          <Badge variant={accuracyVariant}>
            ±{accuracy}°
          </Badge>
        </div>
        <CardDescription>
          Bearing: {Math.round(qiblaBearing)}°
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Compass Display */}
        <div className="relative w-full max-w-md mx-auto aspect-square">
          {/* Compass Background */}
          <div
            className="absolute inset-0 rounded-full border-4 border-primary/20 shadow-lg"
            style={{
              transform: `rotate(${compassRotation}deg)`,
              transition: 'transform 0.1s ease-out',
            }}
          >
            {/* Compass Rose */}
            <div className="absolute inset-0 flex items-center justify-center">
              {/* North Marker */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="w-0 h-0 border-l-4 border-r-4 border-b-8 border-transparent border-b-destructive"></div>
                <span className="absolute top-2 left-1/2 -translate-x-1/2 text-sm font-bold text-destructive">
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
                    <div className="absolute top-0 left-1/2 w-0.5 h-4 bg-muted-foreground/50 -translate-x-1/2"></div>
                  </div>
                )
              )}
            </div>

            {/* Center Point */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full z-10"></div>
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
                className="text-primary"
              >
                <path
                  d="M20 0 L30 20 L25 20 L25 50 L15 50 L15 20 L10 20 Z"
                  fill="currentColor"
                />
              </svg>
              {/* Qibla Label */}
              <Badge variant="default" className="mt-1">
                QIBLA
              </Badge>
            </div>
          </div>

          {/* Device Direction Indicator */}
          <div className="absolute top-0 left-1/2 w-1 h-8 bg-primary -translate-x-1/2 z-20 rounded-full"></div>
        </div>

        {/* Information Display */}
        <div className="space-y-2">
          {/* Sensor Type */}
          {sensorType !== 'unknown' && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Sensor:</span>
              <Badge variant="outline">
                {sensorType}
                {isMagnetic && ' (Magnetic)'}
              </Badge>
            </div>
          )}

          {/* Interference Warning */}
          {hasInterference && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Magnetic interference detected. Move away from metal objects and electronic devices.
              </AlertDescription>
            </Alert>
          )}

          {/* Magnetic Warning */}
          {isMagnetic && !hasInterference && (
            <Alert>
              <AlertDescription>
                Using magnetic compass - declination correction applied
              </AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
