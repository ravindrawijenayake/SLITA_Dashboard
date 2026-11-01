import React, { useState, useEffect } from 'react';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip
} from 'recharts';

export default function StrategicRadarChart() {
  const [strategicData, setStrategicData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/analytics/strategic')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        setStrategicData(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching strategic data:', err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-700">
          Strategic Alignment (Resource Allocation)
        </h3>
        <span className="text-xs font-medium bg-blue-100 text-blue-800 px-2 py-1 rounded">
          Hours Invested
        </span>
      </div>

      <div className="h-72 w-full">
        {loading ? (
          <div className="h-full flex items-center justify-center text-gray-400 text-sm">
            Loading strategic data…
          </div>
        ) : error ? (
          <div className="h-full flex items-center justify-center text-red-400 text-sm">
            Failed to load data
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="75%" data={strategicData}>
              <PolarGrid />
              <PolarAngleAxis
                dataKey="pillar"
                tick={{ fill: '#4B5563', fontSize: 11, fontWeight: 500 }}
              />
              <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={{ fontSize: 10 }} />
              <Radar
                name="Invested Hours"
                dataKey="total_hours"
                stroke="#2563EB"
                fill="#3B82F6"
                fillOpacity={0.45}
              />
              <Tooltip
                formatter={(value) => [`${value} Hrs`, 'Invested Effort']}
                contentStyle={{
                  borderRadius: '8px',
                  border: 'none',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }}
              />
            </RadarChart>
          </ResponsiveContainer>
        )}
      </div>

      <p className="text-sm text-gray-500 mt-4 text-center">
        Visualizes the distribution of active workforce hours across the four institutional pillars.
      </p>
    </div>
  );
}
