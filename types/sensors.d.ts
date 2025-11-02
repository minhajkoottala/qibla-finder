/**
 * Type definitions for sensor APIs
 */

// AbsoluteOrientationSensor (Generic Sensor API)
interface AbsoluteOrientationSensor extends Sensor {
  readonly quaternion: ReadonlyArray<number> | null;
  start(): void;
  stop(): void;
  addEventListener(
    type: 'reading' | 'error',
    listener: EventListener | EventListenerObject,
    options?: boolean | AddEventListenerOptions
  ): void;
}

interface AbsoluteOrientationSensorConstructor {
  new (options?: SensorOptions): AbsoluteOrientationSensor;
}

interface SensorOptions {
  frequency?: number;
}

interface Sensor extends EventTarget {
  readonly activated: boolean;
  readonly hasReading: boolean;
  readonly timestamp: number | null;
  start(): void;
  stop(): void;
  addEventListener(
    type: 'reading' | 'error' | 'activate',
    listener: EventListener | EventListenerObject,
    options?: boolean | AddEventListenerOptions
  ): void;
}

// DeviceOrientationEvent extensions
interface DeviceOrientationEvent {
  absolute?: boolean;
}

// Declare global types
declare var AbsoluteOrientationSensor: AbsoluteOrientationSensorConstructor | undefined;

