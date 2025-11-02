/**
 * Advanced Calibration System Component
 * Guides users through compass calibration with figure-8 motion
 */

'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Compass, AlertCircle, MapPin } from 'lucide-react';

export interface CalibrationGuideProps {
  onCalibrate: () => void;
  onComplete: () => void;
  calibrationQuality?: number; // 0-100, calibration quality score
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CalibrationGuide({
  onCalibrate,
  onComplete,
  calibrationQuality = 0,
  open,
  onOpenChange,
}: CalibrationGuideProps) {
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [progress, setProgress] = useState(0);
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
  const qualityVariant =
    calibrationQuality >= MIN_QUALITY
      ? 'default'
      : calibrationQuality >= 50
      ? 'secondary'
      : 'destructive';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Compass className="h-5 w-5" />
            Compass Calibration
          </DialogTitle>
          <DialogDescription>
            Improve compass accuracy by calibrating your device
          </DialogDescription>
        </DialogHeader>

        {/* Instructions */}
        {!isCalibrating && (
          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Move your device in a figure-8 motion to calibrate the compass.
                This helps reduce magnetic interference and improves accuracy.
              </AlertDescription>
            </Alert>

            {/* Figure-8 Animation */}
            <div className="relative w-full h-32 mx-auto">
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
                  className="text-primary"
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
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-start gap-2">
                <span>•</span>
                <span>Hold your device flat</span>
              </div>
              <div className="flex items-start gap-2">
                <span>•</span>
                <span>Move in a smooth figure-8 pattern</span>
              </div>
              <div className="flex items-start gap-2">
                <span>•</span>
                <span>Keep device away from metal objects</span>
              </div>
              <div className="flex items-start gap-2">
                <span>•</span>
                <span>Do this outdoors if possible</span>
              </div>
            </div>

            {/* Calibration Quality Indicator */}
            {calibrationQuality > 0 && (
              <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/50">
                <span className="text-sm font-medium">Current Quality:</span>
                <Badge variant={qualityVariant}>
                  {Math.round(calibrationQuality)}%
                </Badge>
                {calibrationQuality < MIN_QUALITY && (
                  <span className="text-xs text-destructive ml-2">
                    Needs calibration
                  </span>
                )}
              </div>
            )}

            <Button onClick={startCalibration} className="w-full" size="lg">
              Start Calibration
            </Button>
          </div>
        )}

        {/* Calibration In Progress */}
        {isCalibrating && (
          <div className="space-y-4">
            <div className="text-center space-y-2">
              <h4 className="text-lg font-semibold">Calibrating...</h4>
              <p className="text-sm text-muted-foreground">
                Keep moving your device in a figure-8 pattern
              </p>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <Progress value={progress} className="h-2" />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{Math.round(progress)}%</span>
                <span>Keep moving...</span>
              </div>
            </div>

            <Button
              onClick={cancelCalibration}
              variant="outline"
              className="w-full"
            >
              Cancel
            </Button>
          </div>
        )}

        {/* Environmental Warnings */}
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="space-y-1">
            <p className="text-xs">⚠️ Avoid metal objects and electronic devices</p>
            <p className="text-xs flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              Move to an open area if possible
            </p>
          </AlertDescription>
        </Alert>
      </DialogContent>
    </Dialog>
  );
}
