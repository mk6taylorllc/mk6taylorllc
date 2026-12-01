import React, { useState } from 'react';
import { DiagnosticRig } from '../types/diagnostic';

interface ThermalsViewProps {
  rig: DiagnosticRig;
  onOpenRemoteBooking: () => void;
}

export const ThermalsView: React.FC<ThermalsViewProps> = ({
  rig,
  onOpenRemoteBooking,
}) => {
  const [selectedSensorId, setSelectedSensorId] = useState<string>(
    rig.thermals[0]?.id ?? ''
  );

  const selectedSensor =
    rig.thermals.find((t) => t.id === selectedSensorId) ?? rig.thermals[0];

  // Build SVG polyline points for 60s thermal stress trace
  const chartWidth = 640;
  const chartHeight = 190;
  const padX = 36;
  const padY = 18;
  const plotW = chartWidth - padX * 2;
  const plotH = chartHeight - padY * 2;

  const tempToY = (c: number) => {
    const clamped = Math.max(30, Math.min(105, c));
    const ratio = (clamped - 30) / (105 - 30);
    return padY + plotH - ratio * plotH;
  };

  const secToX = (sec: number) => padX + (sec / 60) * plotW;

  const buildPath = (key: 'cpuC' | 'gpuHotspotC' | 'nvmeC') =>
    rig.thermalTrace
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${secToX(pt.second)} ${tempToY(pt[key])}`)
      .join(' ');

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">
            Thermal & Cooling Diagnostics
          </h1>
          <p className="text-sm text-slate-400">
            Idle vs sustained gaming load sensors, throttle headroom, and fan/pump telemetry for {rig.specs.machineName}.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenRemoteBooking}
          className="px-4 py-2 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Need Custom Fan Curves? Book Taylor ($79)
        </button>
      </div>

      {/* Thermal Sensor Table */}
      <section className="border border-[#1F2937] rounded-lg bg-[#121721] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1F2937] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            Hardware Sensor Readings
          </h2>
          <span className="text-xs text-slate-400">
            Click a sensor row to inspect thermal mitigation guidance
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1F2937] text-xs text-slate-400 bg-[#0F141E]">
                <th className="py-3 px-6 font-medium">Component</th>
                <th className="py-3 px-4 font-medium text-right">Idle</th>
                <th className="py-3 px-4 font-medium text-right">Load Peak</th>
                <th className="py-3 px-4 font-medium text-right">Throttle Limit</th>
                <th className="py-3 px-4 font-medium">Thermal Margin</th>
                <th className="py-3 px-6 font-medium text-right">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2937] text-sm">
              {rig.thermals.map((sensor) => {
                const margin = sensor.throttleC - sensor.loadC;
                const fillPct = Math.min(100, Math.round((sensor.loadC / sensor.throttleC) * 100));
                const isSelected = selectedSensor?.id === sensor.id;

                return (
                  <tr
                    key={sensor.id}
                    onClick={() => setSelectedSensorId(sensor.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#182234]' : 'hover:bg-[#161D2B]'
                    }`}
                  >
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-slate-100">{sensor.component}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {sensor.sensorName} · {sensor.rpmOrFlow}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-300">
                      {sensor.idleC}°C
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-100">
                      {sensor.loadC}°C
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-400">
                      {sensor.throttleC}°C
                    </td>
                    <td className="py-3.5 px-4 min-w-[180px]">
                      <div className="space-y-1.5">
                        <div className="w-full h-1.5 bg-[#1F2937] rounded-full overflow-hidden">
                          <div
                            className={`h-full ${
                              sensor.status === 'critical'
                                ? 'bg-red-500'
                                : sensor.status === 'warning'
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                        <p className="text-xs font-mono tabular-nums text-slate-400">
                          {margin}°C headroom remaining
                        </p>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-right text-xs font-semibold whitespace-nowrap">
                      {sensor.status === 'critical' ? (
                        <span className="text-red-400">Critical · Throttling Risk</span>
                      ) : sensor.status === 'warning' ? (
                        <span className="text-amber-400">Warning · Warm</span>
                      ) : (
                        <span className="text-emerald-400">Optimal</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Split: 60-Second Thermal Load Trace + Selected Sensor Engineering Notes */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 border border-[#1F2937] rounded-lg bg-[#121721] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                60-Second Sustained Load Thermal Trace
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Temperature soak behavior from idle (0s) to sustained load (60s)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="text-blue-400 font-medium">CPU Package</span>
              <span className="text-amber-400 font-medium">GPU Hotspot</span>
              <span className="text-slate-400 font-medium">NVMe SSD</span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-auto min-w-[460px]"
              role="img"
              aria-label="60-second thermal soak temperature trace for CPU, GPU Hotspot, and NVMe SSD"
            >
              {/* Horizontal reference lines */}
              {[40, 60, 80, 95].map((temp) => {
                const y = tempToY(temp);
                return (
                  <g key={temp}>
                    <line
                      x1={padX}
                      x2={chartWidth - padX}
                      y1={y}
                      y2={y}
                      stroke={temp === 95 ? '#7F1D1D' : '#1F2937'}
                      strokeDasharray={temp === 95 ? '4 4' : undefined}
                      strokeWidth="1"
                    />
                    <text
                      x={padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill={temp === 95 ? '#F87171' : '#64748B'}
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {temp}°
                    </text>
                  </g>
                );
              })}

              {/* X-axis second ticks */}
              {[0, 20, 40, 60].map((sec) => (
                <text
                  key={sec}
                  x={secToX(sec)}
                  y={chartHeight - 2}
                  textAnchor="middle"
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {sec}s
                </text>
              ))}

              {/* Traces */}
              <path
                d={buildPath('nvmeC')}
                fill="none"
                stroke="#64748B"
                strokeWidth="2"
              />
              <path
                d={buildPath('gpuHotspotC')}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.25"
              />
              <path
                d={buildPath('cpuC')}
                fill="none"
                stroke="#3B82F6"
                strokeWidth="2.25"
              />

              {/* End points */}
              {rig.thermalTrace.length > 0 && (
                <>
                  <circle
                    cx={secToX(60)}
                    cy={tempToY(rig.thermalTrace[rig.thermalTrace.length - 1].cpuC)}
                    r="3.5"
                    fill="#3B82F6"
                  />
                  <circle
                    cx={secToX(60)}
                    cy={tempToY(rig.thermalTrace[rig.thermalTrace.length - 1].gpuHotspotC)}
                    r="3.5"
                    fill="#F59E0B"
                  />
                </>
              )}
            </svg>
          </div>
        </div>

        <div className="lg:col-span-5 border border-[#1F2937] rounded-lg bg-[#121721] p-6 flex flex-col justify-between gap-5">
          {selectedSensor && (
            <>
              <div className="space-y-3">
                <p className="text-xs text-slate-400">
                  Selected Sensor Diagnosis · {selectedSensor.sensorName}
                </p>
                <h3 className="text-lg font-semibold text-slate-100">
                  {selectedSensor.component}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {selectedSensor.note}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#1F2937]">
                <div>
                  <p className="text-xs text-slate-500">Idle</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-slate-100 mt-0.5">
                    {selectedSensor.idleC}°C
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Load Peak</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-slate-100 mt-0.5">
                    {selectedSensor.loadC}°C
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">TjMax</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-slate-400 mt-0.5">
                    {selectedSensor.throttleC}°C
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-400">
                <p className="font-medium text-slate-200">Recommended Cooling Checklist</p>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>Confirm positive front-to-back intake airflow and clean dust filters.</li>
                  <li>Set custom PWM fan curve to reach 75% duty cycle by 72°C load.</li>
                  <li>Apply conservative undervolt (Curve Optimizer / MSI Afterburner V-F curve) to recover 4–8°C.</li>
                </ul>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
