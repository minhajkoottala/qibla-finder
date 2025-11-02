/**
 * Settings/Configuration Component
 * Manual declination entry, location override, sensor selection
 */

'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MapPin } from 'lucide-react';

export interface SettingsProps {
  currentLocation?: { latitude: number; longitude: number };
  currentDeclination?: number;
  onLocationChange?: (lat: number, lon: number) => void;
  onDeclinationChange?: (declination: number) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function Settings({
  currentLocation,
  currentDeclination,
  onLocationChange,
  onDeclinationChange,
  open,
  onOpenChange,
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

    if (!lat || isNaN(latNum) || latNum < -90 || latNum > 90) {
      newErrors.latitude = 'Latitude must be between -90 and 90';
    }

    if (!lon || isNaN(lonNum) || lonNum < -180 || lonNum > 180) {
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
      onOpenChange(false);
    }
  };

  const handleDeclinationSave = () => {
    if (manualDeclination === '' || validateDeclination(manualDeclination)) {
      onDeclinationChange?.(parseFloat(manualDeclination) || 0);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Manually configure location and magnetic declination if needed
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Manual Location Entry */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Manual Location
              </CardTitle>
              <CardDescription>
                Enter your coordinates manually
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="latitude">Latitude</Label>
                <Input
                  id="latitude"
                  type="number"
                  step="any"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  placeholder="e.g., 21.4225"
                  className={errors.latitude ? 'border-destructive' : ''}
                />
                {errors.latitude && (
                  <p className="text-sm text-destructive">{errors.latitude}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="longitude">Longitude</Label>
                <Input
                  id="longitude"
                  type="number"
                  step="any"
                  value={manualLon}
                  onChange={(e) => setManualLon(e.target.value)}
                  placeholder="e.g., 39.8262"
                  className={errors.longitude ? 'border-destructive' : ''}
                />
                {errors.longitude && (
                  <p className="text-sm text-destructive">{errors.longitude}</p>
                )}
              </div>
              <Button onClick={handleLocationSave} className="w-full">
                Save Location
              </Button>
            </CardContent>
          </Card>

          {/* Manual Declination Entry */}
          <Card>
            <CardHeader>
              <CardTitle>Manual Declination</CardTitle>
              <CardDescription>
                Override automatic declination calculation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="declination">Declination (degrees)</Label>
                <Input
                  id="declination"
                  type="number"
                  step="any"
                  value={manualDeclination}
                  onChange={(e) => setManualDeclination(e.target.value)}
                  placeholder="e.g., 5.5 (East) or -10.2 (West)"
                  className={errors.declination ? 'border-destructive' : ''}
                />
                {errors.declination && (
                  <p className="text-sm text-destructive">
                    {errors.declination}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Positive = East, Negative = West. Leave empty for automatic.
                </p>
              </div>
              <Button onClick={handleDeclinationSave} className="w-full">
                Save Declination
              </Button>
            </CardContent>
          </Card>

          {/* Current Values Display */}
          {currentLocation && (
            <Alert>
              <AlertDescription className="space-y-1">
                <p className="text-sm">
                  <span className="font-semibold">Current Location:</span>{' '}
                  {currentLocation.latitude.toFixed(4)}°,{' '}
                  {currentLocation.longitude.toFixed(4)}°
                </p>
                {currentDeclination !== undefined && (
                  <p className="text-sm">
                    <span className="font-semibold">Current Declination:</span>{' '}
                    {currentDeclination.toFixed(2)}°
                  </p>
                )}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
