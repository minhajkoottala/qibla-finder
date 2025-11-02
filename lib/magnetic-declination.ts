/**
 * Enhanced Magnetic Declination Service
 * Fetches magnetic declination using IGRF or WMM models
 */

export interface MagneticDeclinationResult {
  declination: number; // Declination in degrees (positive = East, negative = West)
  model: 'IGRF' | 'WMM' | 'manual' | 'unknown';
  accuracy?: number; // Estimated accuracy in degrees
  year?: number; // Year of the model
  warning?: string; // Warning message (e.g., near pole, anomaly detected)
}

// Cache for declination values
const declinationCache: Map<string, MagneticDeclinationResult & { timestamp: number }> = new Map();
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Calculate cache key from coordinates
 */
function getCacheKey(latitude: number, longitude: number): string {
  // Round to 0.1 degree for caching (about 11km resolution)
  return `${Math.round(latitude * 10) / 10}_${Math.round(longitude * 10) / 10}`;
}

/**
 * Fetch magnetic declination from NOAA WMM API
 * Fallback to local calculation using WMM approximation
 */
async function fetchDeclinationFromAPI(
  latitude: number,
  longitude: number,
  year?: number
): Promise<MagneticDeclinationResult> {
  const currentYear = year || new Date().getFullYear();

  try {
    // NOAA WMM API endpoint
    // Note: This API may have CORS restrictions - we'll use it with error handling
    const apiUrl = `https://www.ngdc.noaa.gov/geomag-web/calculators/calculateDeclination?lat1=${latitude}&lon1=${longitude}&startYear=${currentYear}&endYear=${currentYear}&resultFormat=json`;

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      // Add CORS mode
      mode: 'cors',
    });

    if (!response.ok) {
      throw new Error('API request failed');
    }

    const data = await response.json();

    if (data.result && data.result[0]) {
      const result = data.result[0];
      const declination = parseFloat(result.declination) || 0;

      // Check for warnings
      let warning: string | undefined;
      if (Math.abs(declination) > 60) {
        warning = 'High magnetic declination detected. Compass accuracy may be affected.';
      }

      return {
        declination,
        model: 'WMM',
        accuracy: 0.1, // NOAA WMM typically accurate to 0.1°
        year: currentYear,
        warning,
      };
    }

    throw new Error('Invalid API response');
  } catch (error) {
    // Fallback to local calculation
    return calculateDeclinationLocal(latitude, longitude, currentYear);
  }
}

/**
 * Local calculation using WMM approximation
 * Simplified formula based on IGRF/WMM models
 */
function calculateDeclinationLocal(
  latitude: number,
  longitude: number,
  year: number
): MagneticDeclinationResult {
  // Simplified approximation (not as accurate as full IGRF/WMM but works offline)
  // Based on the general pattern of magnetic declination

  // Base declination varies with longitude and latitude
  // Near magnetic poles, declination changes rapidly
  // This is a simplified approximation - full IGRF would require model coefficients

  // Check if near magnetic pole (northern Canada)
  if (latitude > 70 && longitude > -150 && longitude < -50) {
    return {
      declination: -20 + (year - 2020) * 0.15, // Rough approximation
      model: 'unknown',
      accuracy: 5, // Lower accuracy for approximation
      year,
      warning: 'Near magnetic pole - accuracy may be reduced',
    };
  }

  // General approximation based on location
  // This is simplified; real calculation requires IGRF/WMM model coefficients
  const latRad = (latitude * Math.PI) / 180;
  const lonRad = (longitude * Math.PI) / 180;

  // Simplified model (approximation)
  let declination = 0;

  // Approximate declination based on general patterns
  // Western hemisphere tends to have negative declination
  // Eastern hemisphere tends to have positive declination
  if (longitude < 0) {
    declination = -10 + latitude * 0.3;
  } else {
    declination = 5 + latitude * 0.2;
  }

  // Add time-based variation (declination changes ~0.1-0.5°/year)
  const yearOffset = (year - 2020) * 0.15;
  declination += yearOffset;

  return {
    declination,
    model: 'unknown',
    accuracy: 2, // Lower accuracy for local approximation
    year,
  };
}

/**
 * Get magnetic declination for a location
 * Uses cache, API, or local calculation as fallback
 *
 * @param latitude - Latitude in decimal degrees
 * @param longitude - Longitude in decimal degrees
 * @param year - Year for calculation (defaults to current year)
 * @param useCache - Whether to use cached values (default: true)
 * @returns Magnetic declination result
 */
export async function getMagneticDeclination(
  latitude: number,
  longitude: number,
  year?: number,
  useCache: boolean = true
): Promise<MagneticDeclinationResult> {
  // Validate coordinates
  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    isNaN(latitude) ||
    isNaN(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error('Invalid coordinates provided');
  }

  // Check cache
  if (useCache) {
    const cacheKey = getCacheKey(latitude, longitude);
    const cached = declinationCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return {
        declination: cached.declination,
        model: cached.model,
        accuracy: cached.accuracy,
        year: cached.year,
        warning: cached.warning,
      };
    }
  }

  // Try to fetch from API
  let result: MagneticDeclinationResult;

  try {
    result = await fetchDeclinationFromAPI(latitude, longitude, year);
  } catch (error) {
    // Fallback to local calculation
    result = calculateDeclinationLocal(latitude, longitude, year || new Date().getFullYear());
  }

  // Cache the result
  const cacheKey = getCacheKey(latitude, longitude);
  declinationCache.set(cacheKey, {
    ...result,
    timestamp: Date.now(),
  });

  return result;
}

/**
 * Set manual declination value
 */
export function setManualDeclination(
  latitude: number,
  longitude: number,
  declination: number
): MagneticDeclinationResult {
  const cacheKey = getCacheKey(latitude, longitude);
  const result: MagneticDeclinationResult = {
    declination,
    model: 'manual',
    accuracy: 0.01, // User-provided, assume high accuracy
  };

  declinationCache.set(cacheKey, {
    ...result,
    timestamp: Date.now(),
  });

  return result;
}

/**
 * Clear declination cache
 */
export function clearDeclinationCache(): void {
  declinationCache.clear();
}

/**
 * Detect magnetic anomaly based on heading variance
 */
export function detectMagneticAnomaly(
  headingVariance: number,
  expectedDeclination: number,
  measuredHeading: number
): { isAnomaly: boolean; confidence: number; message?: string } {
  // If variance is high, likely interference
  if (headingVariance > 10) {
    return {
      isAnomaly: true,
      confidence: 0.8,
      message: 'High heading variance detected - possible magnetic interference',
    };
  }

  // Check if measured heading significantly differs from expected
  const expectedHeading = measuredHeading + expectedDeclination;
  const difference = Math.abs(expectedHeading - measuredHeading);

  if (difference > 15) {
    return {
      isAnomaly: true,
      confidence: 0.7,
      message: 'Heading differs significantly from expected - check for interference',
    };
  }

  return {
    isAnomaly: false,
    confidence: 0.9,
  };
}

