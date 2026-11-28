'use client';

import React, { useState } from 'react';
import { Fuel, ArrowLeft, ArrowRight, Thermometer, Bluetooth, Compass } from 'lucide-react';
import { DashboardMetrics } from '@/types/fuel';

interface N250DigitalMeterProps {
  metrics: DashboardMetrics;
  latestOdometer: number;
}

export const N250DigitalMeter: React.FC<N250DigitalMeterProps> = ({ metrics, latestOdometer }) => {
  const [displayMode, setDisplayMode] = useState<'ODO' | 'TRIP_A' | 'TRIP_B' | 'AFE' | 'DTE'>('ODO');
  const [ridingMode, setRidingMode] = useState<'ROAD' | 'RAIN' | 'OFFROAD'>('ROAD');

  const currentOdo = latestOdometer || 1779.7;
  const currentTrip = metrics.currentTripKm || 239.7;
  const avgMileage = metrics.avgMileage || 38.64;

  // Calculate Fuel Tank Bars (out of 8 bars for Pulsar N250 14L fuel tank)
  const estimatedFuelLitres = 6.5;
  const fuelPercentage = Math.min(100, Math.max(0, (estimatedFuelLitres / 14) * 100));
  const barsLit = Math.min(8, Math.max(1, Math.round((fuelPercentage / 100) * 8)));
  const dteKm = Math.round(estimatedFuelLitres * avgMileage);

  return (
    <div className="relative w-full max-w-5xl mx-auto my-4 select-none">
      {/* OUTER HEXAGONAL ANGLED SHIELD BEZEL (MATCHING USER'S DIAGRAM EXACTLY) */}
      <div className="relative bg-gradient-to-b from-[#121418] via-[#121418] to-black p-4 sm:p-6 rounded-[2.5rem] border-4 border-white/10 shadow-2xl shadow-black overflow-hidden clip-hexagon">
        
        {/* Subtle Outer Bezel Accent Lighting */}
        <div className="absolute top-0 left-1/4 right-1/4 h-1 bg-gradient-to-r from-transparent via-accent/40 to-transparent" />

        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          
          {/* LEFT TELL-TALE LED LIGHTS STACK */}
          <div className="flex flex-row lg:flex-col items-center justify-center gap-3 bg-black/60 p-3 rounded-2xl border border-white/10/80 min-w-[70px]">
            {/* Left Turn Indicator Arrow */}
            <div className="h-7 w-7 rounded-full bg-accent/15 border border-accent/50 flex items-center justify-center text-[var(--lamp-info)] shadow-sm shadow-accent/30">
              <ArrowLeft className="h-4 w-4 animate-pulse" />
            </div>

            {/* Neutral Indicator 'N' */}
            <div className="h-7 w-7 rounded-full bg-accent/15 border border-accent/80 flex items-center justify-center text-[var(--lamp-info)] font-semibold text-xs shadow-md shadow-accent/40">
              N
            </div>

            {/* Oil / Engine Warning */}
            <div className="h-7 w-7 rounded-full bg-danger-bg/60 border border-danger/40 flex items-center justify-center text-danger-fg text-xs">
              🛢️
            </div>

            {/* High Beam Headlight */}
            <div className="h-7 w-7 rounded-full bg-accent/15/80 border border-accent/50 flex items-center justify-center text-[var(--lamp-info)] text-xs">
              💡
            </div>
          </div>

          {/* CENTER LCD DIGITAL SEGMENT DISPLAY (MATCHING PULSAR N250 GRAPHIC) */}
          <div className="flex-1 w-full bg-black border-2 border-white/10/90 rounded-2xl p-4 sm:p-5 relative shadow-inner space-y-4">
            
            {/* 1. TOP SWEEPING TACHOMETER BAR (x1000 RPM) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-ink-3 font-bold tracking-normal px-1">
                <span>x1000 rpm</span>
                <div className="flex space-x-2 sm:space-x-4">
                  <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span>
                  <span>6</span><span>7</span><span>8</span><span>9</span><span className="text-danger-fg">10</span>
                  <span className="text-danger-fg">11</span><span className="text-danger-fg font-semibold">12</span>
                </div>
                <span className="text-danger-fg font-bold">REDLINE</span>
              </div>

              {/* Tachometer Bar Segments */}
              <div className="flex items-center space-x-1 h-3 bg-[#0c0e12] p-0.5 rounded border border-white/10">
                {Array.from({ length: 18 }).map((_, i) => (
                  <div
                    key={i}
                    className={`flex-1 h-full rounded-xs transition-all ${
                      i < 6
                        ? 'bg-accent shadow-xs shadow-accent/40'
                        : i < 14
                        ? 'bg-white/5'
                        : 'bg-danger-bg border border-danger/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* 2. TOP STATUS ROW: CLOCK | SIDE STAND | MTC */}
            <div className="flex items-center justify-between text-xs text-ink-3 font-bold border-b border-white/10/80 pb-2">
              <div className="flex items-center space-x-3">
                <span className="text-ink-3">TIME <strong className="text-white">08:30 PM</strong></span>
                <span className="text-danger-fg bg-danger-bg/60 px-1.5 py-0.5 rounded border border-danger/50">
                  SIDE STAND
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[var(--lamp-info)]">MTC ON</span>
                <span className="text-xs text-ink-3">•</span>
                <span className="text-ink-3 font-bold uppercase">{ridingMode} MODE</span>
              </div>
            </div>

            {/* 3. MAIN CENTER GRID: FUEL BAR | GEAR | BIG SPEEDOMETER | NAVIGATION WHEEL */}
            <div className="grid grid-cols-12 gap-3 items-center py-2">
              
              {/* Left: Vertical Fuel Gauge */}
              <div className="col-span-3 sm:col-span-2 flex flex-col items-center space-y-1 bg-[#0c0e12] p-2 rounded-xl border border-white/10/80">
                <div className="flex items-center space-x-1 text-xs text-danger-fg font-bold">
                  <Fuel className="h-3 w-3" />
                  <span>FUEL</span>
                </div>

                <div className="flex flex-col-reverse space-y-reverse space-y-1 h-24 w-4">
                  {Array.from({ length: 8 }).map((_, idx) => {
                    const isLit = idx < barsLit;
                    const isLow = idx < 2;
                    return (
                      <div
                        key={idx}
                        className={`w-full flex-1 rounded-xs transition-all ${
                          isLit
                            ? isLow
                              ? 'bg-danger shadow-xs shadow-danger/50'
                              : 'bg-accent shadow-xs shadow-accent/50'
                            : 'bg-white/5/60'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="text-xs text-ink-3 font-bold">{fuelPercentage.toFixed(0)}%</span>
              </div>

              {/* Center Left: Boxed Gear Indicator */}
              <div className="col-span-2 flex flex-col items-center justify-center">
                <div className="text-xs text-ink-3 font-bold mb-1">GEAR</div>
                <div className="h-14 w-12 rounded-xl bg-[#0c0e12] border-2 border-accent/50 flex items-center justify-center text-2xl font-semibold text-[var(--lamp-info)] shadow-md shadow-accent/20">
                  N
                </div>
              </div>

              {/* Center Right: HUGE SLANTED DIGITAL SPEEDOMETER */}
              <div className="col-span-4 flex flex-col items-center justify-center">
                <div className="text-4xl sm:text-6xl font-semibold tracking-tight text-white drop-shadow-lg">
                  00
                </div>
                <span className="text-xs font-medium text-ink-2 font-sans">
                  km/h
                </span>
              </div>

              {/* Right: TFT Navigation Wheel & Bluetooth Status */}
              <div className="col-span-3 flex flex-col items-center justify-center bg-[#0c0e12] p-2 rounded-xl border border-white/10/80 text-ink-3 space-y-1">
                <div className="flex items-center space-x-1 text-xs text-[var(--lamp-info)] font-bold">
                  <Bluetooth className="h-3 w-3" />
                  <span>CONNECTED</span>
                </div>
                <div className="h-10 w-10 rounded-full border border-accent/40 flex items-center justify-center text-[var(--lamp-info)] bg-[var(--color-text-1)] shadow-sm">
                  <Compass className="h-5 w-5 animate-spin-slow" />
                </div>
                <span className="text-xs text-ink-3">TURN BY TURN</span>
              </div>
            </div>

            {/* 4. BOTTOM LCD SEGMENT: ODO / TRIP A / AFE / DTE / RIDING MODES */}
            <div className="bg-[#0c0e12] p-3 rounded-xl border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="flex items-center space-x-3">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-accent/15 text-[var(--lamp-info)] border border-accent/60">
                  {displayMode}
                </span>
                <span className="text-base font-semibold text-white tracking-wider">
                  {displayMode === 'ODO' && `${currentOdo.toLocaleString()} km`}
                  {displayMode === 'TRIP_A' && `${currentTrip} km`}
                  {displayMode === 'TRIP_B' && `142.0 km`}
                  {displayMode === 'AFE' && `${avgMileage} km/L`}
                  {displayMode === 'DTE' && `${dteKm} km (DTE)`}
                </span>
              </div>

              {/* Mode Switchers */}
              <div className="flex items-center space-x-2 text-xs">
                {(['ROAD', 'RAIN', 'OFFROAD'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setRidingMode(m)}
                    className={`px-2 py-1 rounded font-bold transition ${
                      ridingMode === m
                        ? 'bg-white/5 text-white border border-white/10'
                        : 'text-ink-2 hover:text-ink-3'
                    }`}
                  >
                    {m}
                  </button>
                ))}
                <button
                  onClick={() => {
                    const modes: ('ODO' | 'TRIP_A' | 'TRIP_B' | 'AFE' | 'DTE')[] = ['ODO', 'TRIP_A', 'TRIP_B', 'AFE', 'DTE'];
                    const next = modes[(modes.indexOf(displayMode) + 1) % modes.length];
                    setDisplayMode(next);
                  }}
                  className="ml-2 px-2.5 py-1 rounded bg-accent hover:bg-accent text-white font-bold transition shadow-sm"
                >
                  MODE ⟳
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT TELL-TALE LED LIGHTS STACK */}
          <div className="flex flex-row lg:flex-col items-center justify-center gap-3 bg-black/60 p-3 rounded-2xl border border-white/10/80 min-w-[70px]">
            {/* Right Turn Indicator Arrow */}
            <div className="h-7 w-7 rounded-full bg-accent/15 border border-accent/50 flex items-center justify-center text-[var(--lamp-info)] shadow-sm shadow-accent/30">
              <ArrowRight className="h-4 w-4 animate-pulse" />
            </div>

            {/* ABS Warning Light */}
            <div className="h-7 w-7 rounded-full bg-danger-bg/80 border border-danger/60 flex items-center justify-center text-danger-fg font-bold text-xs">
              (ABS)
            </div>

            {/* Check Engine Light */}
            <div className="h-7 w-7 rounded-full bg-danger-bg/60 border border-danger/40 flex items-center justify-center text-danger-fg text-xs">
              🛠️
            </div>

            {/* Coolant High Temp Warning */}
            <div className="h-7 w-7 rounded-full bg-danger-bg/60 border border-danger/40 flex items-center justify-center text-danger-fg text-xs">
              <Thermometer className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>

        {/* Bajaj Emblem Logo at Bottom Center */}
        <div className="flex items-center justify-center pt-3 opacity-60">
          <div className="flex items-center space-x-1.5 text-xs text-ink-2 font-sans">
            <span>BAJAJ</span>
            <span>•</span>
            <span>PULSAR N250</span>
          </div>
        </div>
      </div>
    </div>
  );
};
