/**
 * Main Qibla Direction Application
 * Integrates all components for accurate Qibla direction
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from '@/hooks/useLocation';
import { useSensors } from '@/hooks/useSensors';
import { calculateQiblaBearing } from '@/lib/qibla-calculator';
import { getMagneticDeclination, setManualDeclination } from '@/lib/magnetic-declination';
import { QiblaCompass } from '@/components/QiblaCompass';
import { CalibrationGuide } from '@/components/CalibrationGuide';
import { Settings } from '@/components/Settings';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Compass,
  Settings as SettingsIcon,
  RefreshCw,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Navigation
} from 'lucide-react';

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

  const { toast } = useToast();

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
      toast({
        title: 'Calculation Error',
        description: 'Failed to calculate Qibla direction',
        variant: 'destructive',
      });
    }
  }, [location, toast]);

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
        toast({
          title: 'Declination Error',
          description: 'Failed to fetch magnetic declination. Using fallback.',
          variant: 'destructive',
        });
      }
    };

    fetchDeclination();
  }, [location, manualDeclination, toast]);

  // Calculate final Qibla bearing with declination
  const finalQiblaBearing = useMemo(() => {
    if (!qiblaBearing || magneticDeclination === null) return null;
    return qiblaBearing;
  }, [qiblaBearing, magneticDeclination]);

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
    toast({
      title: 'Calibration Complete',
      description: 'Compass has been calibrated successfully',
    });
  };

  // Handle manual declination
  const handleDeclinationChange = (declination: number) => {
    setManualDeclinationValue(declination);
    setMagneticDeclination(declination);
    if (location) {
      setManualDeclination(location.latitude, location.longitude, declination);
    }
    toast({
      title: 'Settings Saved',
      description: 'Magnetic declination has been updated',
    });
  };

  // Handle location update
  const handleLocationUpdate = () => {
    updateLocation();
    toast({
      title: 'Updating Location',
      description: 'Fetching your current location...',
    });
  };

  // Handle manual location
  const handleLocationChange = (lat: number, lon: number) => {
    setManualLocation(lat, lon);
    toast({
      title: 'Location Updated',
      description: `Location set to ${lat.toFixed(4)}°, ${lon.toFixed(4)}°`,
    });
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
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20 flex flex-col items-center justify-center p-4">
      <main className="w-full max-w-4xl flex flex-col items-center gap-6">
        {/* Header */}
        <div className="text-center space-y-2 mb-4">
          <h1 className="text-4xl font-bold tracking-tight flex items-center justify-center gap-2">
            <Navigation className="h-8 w-8" />
            Qibla Direction
          </h1>
          <p className="text-muted-foreground">
            Accurate direction to the Kaaba with professional-grade accuracy
          </p>
        </div>

        {/* Error Messages */}
        {locationError && (
          <Alert variant="destructive" className="w-full max-w-2xl">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Location Error</AlertTitle>
            <AlertDescription className="space-y-2">
              <p>{locationError}</p>
              <Button onClick={handleLocationUpdate} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {sensorError && !sensorData && (
          <Alert variant="destructive" className="w-full max-w-2xl">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Sensor Warning</AlertTitle>
            <AlertDescription>
              {sensorError}. The app will still work using location-based Qibla direction.
            </AlertDescription>
          </Alert>
        )}

        {/* Loading State */}
        {locationLoading && (
          <Card className="w-full max-w-2xl">
            <CardContent className="pt-6">
              <div className="flex items-center justify-center gap-3">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-muted-foreground">Getting location...</span>
              </div>
            </CardContent>
          </Card>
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

        {/* Empty State - No sensor data */}
        {!sensorData && !locationLoading && location && (
          <Card className="w-full max-w-2xl">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <Compass className="h-12 w-12 mx-auto text-muted-foreground" />
                <div>
                  <h3 className="text-lg font-semibold">Waiting for Compass</h3>
                  <p className="text-sm text-muted-foreground">
                    Please grant permission for device orientation to enable the compass.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Location and Status Info */}
        {location && (
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Location Information
              </CardTitle>
              <CardDescription>Current position and accuracy data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="space-y-1">
                  <span className="text-muted-foreground">Latitude:</span>
                  <div className="font-semibold">{location.latitude.toFixed(4)}°</div>
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground">Longitude:</span>
                  <div className="font-semibold">{location.longitude.toFixed(4)}°</div>
                </div>
                {location.accuracy && (
                  <div className="space-y-1">
                    <span className="text-muted-foreground">GPS Accuracy:</span>
                    <div className="font-semibold">±{Math.round(location.accuracy)}m</div>
                  </div>
                )}
                {magneticDeclination !== null && (
                  <div className="space-y-1">
                    <span className="text-muted-foreground">Declination:</span>
                    <div className="font-semibold">
                      {magneticDeclination > 0 ? '+' : ''}
                      {magneticDeclination.toFixed(2)}°
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 flex-wrap justify-center">
          <Button
            onClick={() => setShowCalibration(true)}
            variant="default"
            size="lg"
          >
            <Compass className="h-4 w-4 mr-2" />
            Calibrate Compass
          </Button>
          <Button
            onClick={() => setShowSettings(true)}
            variant="outline"
            size="lg"
          >
            <SettingsIcon className="h-4 w-4 mr-2" />
            Settings
          </Button>
          <Button
            onClick={handleLocationUpdate}
            variant="secondary"
            size="lg"
            disabled={locationLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${locationLoading ? 'animate-spin' : ''}`} />
            Refresh Location
          </Button>
        </div>

        {/* Support Messages */}
        {!sensorSupported && (
          <Alert className="w-full max-w-2xl">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Device Orientation Not Available</AlertTitle>
            <AlertDescription>
              Please enable location services and grant permission for device orientation.
            </AlertDescription>
          </Alert>
        )}

        {!locationSupported && (
          <Alert className="w-full max-w-2xl">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Geolocation Not Supported</AlertTitle>
            <AlertDescription>
              Geolocation is not supported by your browser. You can manually enter your location in settings.
            </AlertDescription>
          </Alert>
        )}

        {/* Calibration Dialog */}
        <CalibrationGuide
          open={showCalibration}
          onOpenChange={setShowCalibration}
          onCalibrate={handleCalibrate}
          onComplete={handleCalibrationComplete}
          calibrationQuality={sensorData?.accuracy ? 100 - sensorData.accuracy * 10 : 50}
        />

        {/* Settings Dialog */}
        <Settings
          open={showSettings}
          onOpenChange={setShowSettings}
          currentLocation={location ? { latitude: location.latitude, longitude: location.longitude } : undefined}
          currentDeclination={magneticDeclination || undefined}
          onLocationChange={handleLocationChange}
          onDeclinationChange={handleDeclinationChange}
        />
      </main>
    </div>
  );
}
