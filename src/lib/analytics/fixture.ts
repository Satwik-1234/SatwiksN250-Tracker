// Test fixture: the owner's real fills (data/fuel-logs.json, 12 Nov backup) and rides.
import type { FuelIn } from './core.ts';

export const REAL: FuelIn[] = [
 {
  "date": "2026-05-23T18:30:00.000Z",
  "odometer": 20,
  "fuelAmount": 8.52,
  "totalCost": 1000,
  "pricePerLitre": 114,
  "isFullTank": false,
  "brand": "Jio-BP"
 },
 {
  "date": "2026-05-24T00:00:00.000Z",
  "odometer": 20,
  "fuelAmount": 2,
  "totalCost": 200,
  "pricePerLitre": 114,
  "isFullTank": true,
  "brand": "Jio-BP"
 },
 {
  "date": "2026-06-04T00:00:00.000Z",
  "odometer": 268,
  "fuelAmount": 5.26,
  "totalCost": 600,
  "pricePerLitre": 114.5,
  "isFullTank": true,
  "brand": "Jio-BP"
 },
 {
  "date": "2026-06-04T18:30:00.000Z",
  "odometer": 410,
  "fuelAmount": 1,
  "totalCost": 112,
  "pricePerLitre": 112,
  "isFullTank": false,
  "brand": "IOCL"
 },
 {
  "date": "2026-06-07T18:30:00.000Z",
  "odometer": 502,
  "fuelAmount": 3.87,
  "totalCost": 450,
  "pricePerLitre": 116,
  "isFullTank": true,
  "brand": "Nayara"
 },
 {
  "date": "2026-06-11T18:30:00.000Z",
  "odometer": 610,
  "fuelAmount": 3.5,
  "totalCost": 400,
  "pricePerLitre": 114.12,
  "isFullTank": false,
  "brand": "Jio-BP"
 },
 {
  "date": "2026-06-12T18:30:00.000Z",
  "odometer": 780,
  "fuelAmount": 5.69,
  "totalCost": 650,
  "pricePerLitre": 114.1,
  "isFullTank": true,
  "brand": "HPCL"
 },
 {
  "date": "2026-06-21T18:30:00.000Z",
  "odometer": 1210,
  "fuelAmount": 11.27,
  "totalCost": 1269.87,
  "pricePerLitre": 112.71,
  "isFullTank": true,
  "brand": "Jio-BP"
 },
 {
  "date": "2026-06-29T00:00:00.000Z",
  "odometer": 1479.7,
  "fuelAmount": 5.34,
  "totalCost": 600,
  "pricePerLitre": 112.18,
  "isFullTank": false,
  "brand": "IOCL"
 },
 {
  "date": "2026-07-13T00:00:00.000Z",
  "odometer": 1540,
  "fuelAmount": 1.07,
  "totalCost": 120,
  "pricePerLitre": 112.13,
  "isFullTank": false,
  "brand": "BPCL"
 },
 {
  "date": "2026-07-15T18:30:00.000Z",
  "odometer": 1779.7,
  "fuelAmount": 12.82,
  "totalCost": 1438.14,
  "pricePerLitre": 112.13,
  "isFullTank": true,
  "brand": "IOCL"
 },
 {
  "date": "2026-08-01T13:13:00.000Z",
  "odometer": 2328,
  "fuelAmount": 12.09,
  "totalCost": 1359.16,
  "pricePerLitre": 112.42,
  "isFullTank": true,
  "brand": "Nayara"
 },
 {
  "date": "2026-08-14T13:00:00.000Z",
  "odometer": 2846,
  "fuelAmount": 13.86,
  "totalCost": 1559,
  "pricePerLitre": 112.48,
  "isFullTank": true,
  "brand": "Nayara"
 },
 {
  "date": "2026-08-28T03:40:00.000Z",
  "odometer": 3376,
  "fuelAmount": 13.87,
  "totalCost": 1559.95,
  "pricePerLitre": 112.47,
  "isFullTank": true,
  "brand": "Jio-BP"
 },
 {
  "date": "2026-09-07T04:22:00.000Z",
  "odometer": 3793,
  "fuelAmount": 4.46,
  "totalCost": 500,
  "pricePerLitre": 112.11,
  "isFullTank": false,
  "brand": "Jio-BP"
 },
 {
  "date": "2026-09-16T04:03:00.000Z",
  "odometer": 4180,
  "fuelAmount": 10,
  "totalCost": 1123,
  "pricePerLitre": 112.3,
  "isFullTank": true,
  "brand": "Jio-BP"
 },
 {
  "date": "2026-09-28T04:20:00.000Z",
  "odometer": 4395,
  "fuelAmount": 3.57,
  "totalCost": 400,
  "pricePerLitre": 112.04,
  "isFullTank": false,
  "brand": "Jio-BP",
  "fuelBars": 5
 },
 {
  "date": "2026-10-03T03:43:00.000Z",
  "odometer": 4589,
  "fuelAmount": 8.92,
  "totalCost": 1000,
  "pricePerLitre": 112.11,
  "isFullTank": true,
  "brand": "Jio-BP",
  "fuelBars": 8
 },
 {
  "date": "2026-10-17T01:24:00.000Z",
  "odometer": 5021,
  "fuelAmount": 13.15,
  "totalCost": 1545,
  "pricePerLitre": 117.49,
  "isFullTank": true,
  "brand": "HPCL",
  "fuelBars": 8
 },
 {
  "date": "2026-11-02T12:38:00.000Z",
  "odometer": 5565,
  "fuelAmount": 5.12,
  "totalCost": 600,
  "pricePerLitre": 117.19,
  "isFullTank": false,
  "brand": "Jio-BP",
  "fuelBars": 4
 },
 {
  "date": "2026-11-12T12:46:00.000Z",
  "odometer": 5768,
  "fuelAmount": 4.45,
  "totalCost": 500,
  "pricePerLitre": 112.36,
  "isFullTank": false,
  "brand": "IOCL",
  "fuelBars": 4
 }
];

export const RIDES = [
 {
  "date": "2026-05-24",
  "tripType": "Commute",
  "km": 248,
  "kmpl": 47.15,
  "mid": 48
 },
 {
  "date": "2026-06-04",
  "tripType": "Highway",
  "km": 234,
  "kmpl": 48.05,
  "mid": 49.2
 },
 {
  "date": "2026-06-13",
  "tripType": "Tour",
  "km": 430,
  "kmpl": 38.17,
  "mid": 39.5
 },
 {
  "date": "2026-06-22",
  "tripType": "City",
  "km": 569.7,
  "kmpl": 29.63,
  "mid": 31
 },
 {
  "date": "2026-07-16",
  "tripType": "Commute",
  "km": 548.3,
  "kmpl": 45.35,
  "mid": 46.8
 },
 {
  "date": "2026-09-21",
  "tripType": "Highway",
  "km": 80,
  "kmpl": 47.06,
  "mid": 45
 },
 {
  "date": "2026-11-25T06:00:00.000Z",
  "tripType": "Highway",
  "km": 24.6,
  "kmpl": 61.5,
  "mid": 61
 }
];
