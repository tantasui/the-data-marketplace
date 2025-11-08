/**
 * Seed script for generating demo IoT data
 * This script creates sample data feeds for demonstration purposes
 */

import logger from '../utils/logger';
import { IoTDataPoint } from '../types';

// Sample weather data generator
function generateWeatherData(): IoTDataPoint[] {
  const now = Date.now();
  const data: IoTDataPoint[] = [];

  // Generate temperature data
  for (let i = 0; i < 24; i++) {
    data.push({
      timestamp: now - (23 - i) * 3600000, // Past 24 hours
      sensorId: 'temp-001',
      type: 'temperature',
      value: 20 + Math.sin(i * Math.PI / 12) * 5 + Math.random() * 2,
      unit: 'celsius',
      metadata: {
        location: 'Seattle, WA',
        elevation: 50,
      },
    });
  }

  // Generate humidity data
  for (let i = 0; i < 24; i++) {
    data.push({
      timestamp: now - (23 - i) * 3600000,
      sensorId: 'humid-001',
      type: 'humidity',
      value: 60 + Math.cos(i * Math.PI / 12) * 15 + Math.random() * 5,
      unit: 'percent',
      metadata: {
        location: 'Seattle, WA',
      },
    });
  }

  // Generate pressure data
  for (let i = 0; i < 24; i++) {
    data.push({
      timestamp: now - (23 - i) * 3600000,
      sensorId: 'pressure-001',
      type: 'pressure',
      value: 1013 + Math.sin(i * Math.PI / 6) * 5 + Math.random() * 2,
      unit: 'hPa',
      metadata: {
        location: 'Seattle, WA',
      },
    });
  }

  return data;
}

// Sample air quality data generator
function generateAirQualityData(): IoTDataPoint[] {
  const now = Date.now();
  const data: IoTDataPoint[] = [];

  for (let i = 0; i < 24; i++) {
    data.push(
      {
        timestamp: now - (23 - i) * 3600000,
        sensorId: 'aqi-001',
        type: 'air_quality_index',
        value: 50 + Math.random() * 50,
        unit: 'AQI',
        metadata: {
          location: 'San Francisco, CA',
        },
      },
      {
        timestamp: now - (23 - i) * 3600000,
        sensorId: 'pm25-001',
        type: 'pm2.5',
        value: 10 + Math.random() * 20,
        unit: 'µg/m³',
        metadata: {
          location: 'San Francisco, CA',
        },
      },
      {
        timestamp: now - (23 - i) * 3600000,
        sensorId: 'co2-001',
        type: 'co2',
        value: 400 + Math.random() * 100,
        unit: 'ppm',
        metadata: {
          location: 'San Francisco, CA',
        },
      }
    );
  }

  return data;
}

// Sample energy consumption data generator
function generateEnergyData(): IoTDataPoint[] {
  const now = Date.now();
  const data: IoTDataPoint[] = [];

  for (let i = 0; i < 24; i++) {
    const hourOfDay = i;
    let baseLoad = 500; // Base load in watts

    // Simulate daily usage pattern
    if (hourOfDay >= 6 && hourOfDay <= 9) {
      baseLoad = 1500; // Morning peak
    } else if (hourOfDay >= 17 && hourOfDay <= 22) {
      baseLoad = 2000; // Evening peak
    }

    data.push(
      {
        timestamp: now - (23 - i) * 3600000,
        sensorId: 'power-001',
        type: 'power_consumption',
        value: baseLoad + Math.random() * 200,
        unit: 'watts',
        metadata: {
          building: 'Office Complex A',
          floor: 3,
        },
      },
      {
        timestamp: now - (23 - i) * 3600000,
        sensorId: 'voltage-001',
        type: 'voltage',
        value: 220 + Math.random() * 10 - 5,
        unit: 'volts',
        metadata: {
          building: 'Office Complex A',
        },
      }
    );
  }

  return data;
}

// Sample agriculture/soil data generator
function generateAgricultureData(): IoTDataPoint[] {
  const now = Date.now();
  const data: IoTDataPoint[] = [];

  for (let i = 0; i < 24; i++) {
    data.push(
      {
        timestamp: now - (23 - i) * 3600000,
        sensorId: 'soil-moisture-001',
        type: 'soil_moisture',
        value: 35 + Math.random() * 10,
        unit: 'percent',
        metadata: {
          farm: 'Green Valley Farm',
          crop: 'Wheat',
          depth: 30,
        },
      },
      {
        timestamp: now - (23 - i) * 3600000,
        sensorId: 'soil-temp-001',
        type: 'soil_temperature',
        value: 18 + Math.random() * 4,
        unit: 'celsius',
        metadata: {
          farm: 'Green Valley Farm',
          depth: 30,
        },
      },
      {
        timestamp: now - (23 - i) * 3600000,
        sensorId: 'ph-001',
        type: 'soil_ph',
        value: 6.5 + Math.random() * 0.5,
        unit: 'pH',
        metadata: {
          farm: 'Green Valley Farm',
        },
      }
    );
  }

  return data;
}

// Demo feed configurations
const demoFeeds = [
  {
    name: 'Seattle Weather Station #1',
    description: 'Real-time weather data including temperature, humidity, and pressure from Seattle',
    category: 'Weather',
    generator: generateWeatherData,
  },
  {
    name: 'San Francisco Air Quality Monitor',
    description: 'Air quality index, PM2.5, and CO2 measurements from San Francisco Bay Area',
    category: 'Environmental',
    generator: generateAirQualityData,
  },
  {
    name: 'Smart Building Energy Meter',
    description: 'Power consumption and voltage monitoring for commercial office building',
    category: 'Energy',
    generator: generateEnergyData,
  },
  {
    name: 'Smart Farm Soil Sensors',
    description: 'Soil moisture, temperature, and pH monitoring for precision agriculture',
    category: 'Agriculture',
    generator: generateAgricultureData,
  },
];

async function seed() {
  logger.info('Starting data seeding...');

  for (const feed of demoFeeds) {
    logger.info(`Generating demo data for: ${feed.name}`);
    const data = feed.generator();
    logger.info(`Generated ${data.length} data points for ${feed.name}`);

    // In a real scenario, this would:
    // 1. Create a SEAL encryption context
    // 2. Encrypt the data
    // 3. Upload to Walrus
    // 4. Create the feed on Sui blockchain

    // For demo purposes, we'll just log the data structure
    logger.info(`Sample data point:`, data[0]);
  }

  logger.info('✅ Seeding complete!');
  logger.info(`Generated ${demoFeeds.length} demo feeds with sample data`);
}

// Run if executed directly
if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch(error => {
      logger.error('Seeding failed:', error);
      process.exit(1);
    });
}

export { seed, demoFeeds };
