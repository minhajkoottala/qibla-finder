/**
 * Advanced Sensor Management System
 * Detects and prioritizes sensor APIs with fusion and filtering
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface SensorData {
  heading: number; // Heading in degrees (0-360, 0 = North)
  accuracy: number; // Estimated accuracy in degrees
  isMagnetic: boolean; // True if using magnetic compass (not true heading)
  sensorType: "absolute" | "absolute-event" | "magnetic" | "none";
  pitch?: number;
  roll?: number;
  hasInterference?: boolean;
}

export interface SensorOptions {
  smoothingFactor?: number; // 0-1, higher = more smoothing
  jitterThreshold?: number; // Degrees, filter changes smaller than this
}

/**
 * Custom hook for device sensors
 * Prioritizes: AbsoluteOrientationSensor > deviceorientationabsolute > deviceorientation
 */
export function useSensors(options: SensorOptions = {}): {
  data: SensorData | null;
  error: string | null;
  calibrate: () => void;
  isSupported: boolean;
} {
  const [data, setData] = useState<SensorData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isSupported = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      "AbsoluteOrientationSensor" in window ||
      "DeviceOrientationEvent" in window
    );
  })[0];

  const sensorRef = useRef<AbsoluteOrientationSensor | null>(null);
  const smoothingRef = useRef<number | null>(null);
  const lastHeadingRef = useRef<number | null>(null);
  const headingHistoryRef = useRef<number[]>([]);
  const varianceRef = useRef<number>(0);

  const { smoothingFactor = 0.7, jitterThreshold = 2 } = options;

  // Process heading with smoothing and jitter reduction
  const processHeading = useCallback(
    (heading: number, smoothing: number, threshold: number): number => {
      // Apply exponential moving average for smoothing
      if (smoothingRef.current === null) {
        smoothingRef.current = heading;
      } else {
        smoothingRef.current =
          smoothing * smoothingRef.current + (1 - smoothing) * heading;
      }

      // Track heading history for variance calculation
      headingHistoryRef.current.push(smoothingRef.current);
      if (headingHistoryRef.current.length > 10) {
        headingHistoryRef.current.shift();
      }

      // Calculate variance
      if (headingHistoryRef.current.length > 3) {
        const mean =
          headingHistoryRef.current.reduce((a, b) => a + b, 0) /
          headingHistoryRef.current.length;
        const variance =
          headingHistoryRef.current.reduce(
            (sum, val) => sum + Math.pow(val - mean, 2),
            0
          ) / headingHistoryRef.current.length;
        varianceRef.current = variance;
      }

      // Filter jitter (small rapid changes)
      if (lastHeadingRef.current !== null) {
        const change = Math.abs(
          normalizeAngle(smoothingRef.current - lastHeadingRef.current)
        );

        // If change is small, might be jitter
        if (change < threshold && Math.abs(change) < 5) {
          // Keep previous heading for small changes
          return lastHeadingRef.current;
        }
      }

      lastHeadingRef.current = smoothingRef.current;
      return smoothingRef.current;
    },
    []
  );

  // Fallback: DeviceOrientationEvent
  const initDeviceOrientation = useCallback(() => {
    if (!("DeviceOrientationEvent" in window)) {
      setError("No orientation sensors available");
      return;
    }

    const handleOrientation = (event: DeviceOrientationEvent) => {
      let heading: number | null = null;
      let isMagnetic = true;
      let sensorType: "absolute-event" | "magnetic" = "magnetic";

      // Try deviceorientationabsolute first (true heading)
      if (event.absolute !== undefined && typeof event.alpha === "number") {
        // deviceorientationabsolute provides true heading
        heading = normalizeHeading(event.alpha);
        isMagnetic = false;
        sensorType = "absolute-event";
      } else if (typeof event.alpha === "number") {
        // deviceorientation provides magnetic heading
        heading = normalizeHeading(event.alpha);
        isMagnetic = true;
        sensorType = "magnetic";
      }

      if (heading !== null) {
        const processedHeading = processHeading(
          heading,
          smoothingFactor,
          jitterThreshold
        );

        setData({
          heading: processedHeading,
          accuracy: isMagnetic ? 5 : 3, // Magnetic less accurate
          isMagnetic,
          sensorType,
          hasInterference: varianceRef.current > 10,
        });

        // Clear error when we successfully get data from fallback
        setError(null);
      }
    };

    // Request permission for iOS
    if (
      typeof DeviceOrientationEvent !== "undefined" &&
      // @ts-expect-error - requestPermission may not be in types
      typeof DeviceOrientationEvent.requestPermission === "function"
    ) {
      // @ts-expect-error - requestPermission may not be in types
      DeviceOrientationEvent.requestPermission()
        .then((permission: string) => {
          if (permission === "granted") {
            window.addEventListener("deviceorientation", handleOrientation);
            // Clear error when permission is granted
            setError(null);
          } else {
            setError("Permission denied for device orientation");
          }
        })
        .catch(() => {
          setError("Failed to request device orientation permission");
        });
    } else {
      window.addEventListener("deviceorientation", handleOrientation);
    }

    return () => {
      window.removeEventListener("deviceorientation", handleOrientation);
    };
  }, [smoothingFactor, jitterThreshold, processHeading]);

  // Initialize AbsoluteOrientationSensor (best option)
  useEffect(() => {
    if (!("AbsoluteOrientationSensor" in window)) {
      // Try fallback
      // Use setTimeout to avoid synchronous setState warning
      setTimeout(() => {
        initDeviceOrientation();
      }, 0);
      return;
    }

    try {
      // @ts-expect-error - AbsoluteOrientationSensor may not be in types
      const sensor = new AbsoluteOrientationSensor({
        frequency: 60, // 60 Hz
      });

      sensor.addEventListener("reading", () => {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const quaternion = (sensor as any).quaternion as
            | readonly number[]
            | null
            | undefined;

          if (!quaternion || quaternion.length !== 4) {
            return;
          }

          // Convert readonly array to mutable array and ensure it's number[]
          const quatArray = Array.from(quaternion) as number[];
          const heading = quaternionToHeading(quatArray);

          // Apply smoothing and filtering
          const processedHeading = processHeading(
            heading,
            smoothingFactor,
            jitterThreshold
          );

          setData({
            heading: processedHeading,
            accuracy: 2, // AbsoluteOrientationSensor typically accurate to ~2°
            isMagnetic: false,
            sensorType: "absolute",
            pitch: quaternionToPitch(quatArray),
            roll: quaternionToRoll(quatArray),
            hasInterference: varianceRef.current > 10,
          });
        } catch (err) {
          console.error("Error reading sensor:", err);
        }
      });

      sensor.addEventListener("error", (event: Event) => {
        const errorEvent = event as ErrorEvent;
        console.warn(
          "AbsoluteOrientationSensor error, trying fallback:",
          errorEvent.error || errorEvent.message
        );
        // Don't set error here - let fallback try first
        sensor.stop();
        initDeviceOrientation();
      });

      sensor.start();
      sensorRef.current = sensor;

      return () => {
        sensor.stop();
      };
    } catch (err) {
      const error = err as Error;
      console.warn("AbsoluteOrientationSensor not available:", error);
      // Use setTimeout to avoid synchronous setState warning
      setTimeout(() => {
        initDeviceOrientation();
      }, 0);
    }
  }, [smoothingFactor, jitterThreshold, initDeviceOrientation, processHeading]);

  // Calibration function (user-triggered)
  const calibrate = useCallback(() => {
    // Reset smoothing and history
    smoothingRef.current = null;
    lastHeadingRef.current = null;
    headingHistoryRef.current = [];
    varianceRef.current = 0;

    // For deviceorientation, calibration is done by user moving device
    // We just reset our tracking
    setData((prev) => (prev ? { ...prev } : null));
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      if (sensorRef.current) {
        sensorRef.current.stop();
      }
    };
  }, []);

  return { data, error, calibrate, isSupported };
}

// Helper functions

function quaternionToHeading(quaternion: number[]): number {
  const [w, x, y, z] = quaternion;

  // Convert quaternion to heading (yaw) in degrees
  // Using quaternion to Euler angles conversion for yaw
  const siny_cosp = 2 * (w * z + x * y);
  const cosy_cosp = 1 - 2 * (y * y + z * z);
  const yaw = Math.atan2(siny_cosp, cosy_cosp);

  return normalizeHeading((yaw * 180) / Math.PI);
}

function quaternionToPitch(quaternion: number[]): number {
  const [w, x, y, z] = quaternion;
  const sinp = 2 * (w * y - z * x);
  const pitch =
    Math.abs(sinp) >= 1
      ? (Math.PI / 2) * (sinp >= 0 ? 1 : -1)
      : Math.asin(sinp);
  return (pitch * 180) / Math.PI;
}

function quaternionToRoll(quaternion: number[]): number {
  const [w, x, y, z] = quaternion;
  const sinr_cosp = 2 * (w * x + y * z);
  const cosr_cosp = 1 - 2 * (x * x + y * y);
  const roll = Math.atan2(sinr_cosp, cosr_cosp);
  return (roll * 180) / Math.PI;
}

function normalizeHeading(heading: number): number {
  let normalized = heading % 360;
  if (normalized < 0) {
    normalized += 360;
  }
  return normalized;
}

function normalizeAngle(angle: number): number {
  while (angle > 180) angle -= 360;
  while (angle < -180) angle += 360;
  return angle;
}
